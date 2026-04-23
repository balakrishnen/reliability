"""
ReliaSuite Python Computation Engine
Powered by pylife (Bosch Research) + scipy

Endpoints:
  POST /compute/weibull-mle        — Weibull MLE with proper censored-data handling
  POST /compute/sn-curve           — Wöhler / S-N curve fitting via pylife MaxLikeFull MLE
  POST /compute/failure-probability — Load-strength interference (pylife FailureProbability)
  GET  /health                     — Health check
"""

import math
import warnings
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from scipy.optimize import minimize, brentq
from scipy.stats import norm

import pylife
import pylife.materialdata.woehler as woehler
from pylife.materialdata.woehler import FatigueData, MaxLikeFull, MaxLikeInf, Elementary
from pylife.strength import FailureProbability
from scipy.stats import beta as beta_dist

app = FastAPI(title="ReliaSuite Python Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Health ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "engine": "pylife", "pylife_version": pylife.__version__}


# ─── Weibull MLE with Censored Data ──────────────────────────────────────────

class DataPoint(BaseModel):
    time: float
    suspended: bool = False
    quantity: int = 1


class WeibullMleRequest(BaseModel):
    points: list[DataPoint]
    num_curve_points: int = 100


def _gamma(n: float) -> float:
    return math.gamma(n)


def _weibull_neg_log_likelihood(params, times, suspended_flags):
    beta, log_eta = params
    if beta <= 0:
        return 1e12
    eta = math.exp(log_eta)
    ll = 0.0
    for t, s in zip(times, suspended_flags):
        if t <= 0:
            continue
        ratio = t / eta
        if not s:
            ll += math.log(beta / eta) + (beta - 1) * math.log(ratio) - ratio ** beta
        else:
            ll += -(ratio ** beta)
    return -ll


def _weibull_reliability(t: float, beta: float, eta: float) -> float:
    if t <= 0:
        return 1.0
    return math.exp(-((t / eta) ** beta))


def _weibull_mttf(beta: float, eta: float) -> float:
    return eta * _gamma(1 + 1 / beta)


def _weibull_blife(beta: float, eta: float, percentile: float) -> float:
    target = 1 - percentile / 100
    mttf = _weibull_mttf(beta, eta)
    lo, hi = 1e-6, mttf * 20
    for _ in range(100):
        mid = (lo + hi) / 2
        if _weibull_reliability(mid, beta, eta) > target:
            lo = mid
        else:
            hi = mid
        if hi - lo < 0.01:
            break
    return (lo + hi) / 2


@app.post("/compute/weibull-mle")
def compute_weibull_mle(req: WeibullMleRequest):
    # Expand quantity into repeated entries
    times, suspended_flags = [], []
    for p in req.points:
        for _ in range(max(1, p.quantity)):
            times.append(p.time)
            suspended_flags.append(p.suspended)

    failures = [t for t, s in zip(times, suspended_flags) if not s]
    if len(failures) < 2:
        raise HTTPException(status_code=422, detail="Need at least 2 failure observations for Weibull MLE")

    # Initial guess via log-linear regression on failures only
    n = len(failures)
    sorted_f = sorted(failures)
    median_ranks = [(i + 1 - 0.3) / (n + 0.4) for i in range(n)]
    x = [math.log(t) for t in sorted_f]
    y = [math.log(-math.log(1 - mr)) for mr in median_ranks]
    xm, ym = sum(x) / n, sum(y) / n
    beta0 = sum((xi - xm) * (yi - ym) for xi, yi in zip(x, y)) / sum((xi - xm) ** 2 for xi in x)
    eta0 = math.exp(-(ym - beta0 * xm) / beta0)
    beta0 = max(0.1, beta0)

    # MLE optimisation with censored data handled correctly
    result = minimize(
        _weibull_neg_log_likelihood,
        [beta0, math.log(eta0)],
        args=(times, suspended_flags),
        method="Nelder-Mead",
        options={"xatol": 1e-6, "fatol": 1e-8, "maxiter": 5000},
    )

    beta, log_eta = result.x
    beta = max(0.01, beta)
    eta = math.exp(log_eta)

    mttf = _weibull_mttf(beta, eta)
    b1  = _weibull_blife(beta, eta, 1)
    b5  = _weibull_blife(beta, eta, 5)
    b10 = _weibull_blife(beta, eta, 10)
    b20 = _weibull_blife(beta, eta, 20)
    b50 = _weibull_blife(beta, eta, 50)
    b90 = _weibull_blife(beta, eta, 90)

    t_max = mttf * 3
    n_pts = req.num_curve_points
    reliability_curve = []
    failure_rate_curve = []
    pdf_curve = []
    for i in range(n_pts + 1):
        t = (i / n_pts) * t_max
        if t <= 0:
            continue
        r = _weibull_reliability(t, beta, eta)
        dt = 0.001 * t
        r2 = _weibull_reliability(t + dt, beta, eta)
        h = (r - r2) / (r * dt) if r > 0 and dt > 0 else 0.0
        pdf = h * r
        reliability_curve.append({"time": round(t, 4), "reliability": round(r, 6)})
        failure_rate_curve.append({"time": round(t, 4), "hazard": round(h, 8)})
        pdf_curve.append({"time": round(t, 4), "pdf": round(pdf, 8)})

    # Probability plot for data points
    sorted_failures = sorted(failures)
    prob_plot = []
    for i, t in enumerate(sorted_failures):
        mr = (i + 1 - 0.3) / (n + 0.4)
        prob_plot.append({
            "time": t,
            "unreliability": round(1 - _weibull_reliability(t, beta, eta), 6),
            "medianRank": round(mr, 6),
        })

    t_min = max(0.01, b1 * 0.5)
    t_hi  = b90 * 1.5
    fitted_line = []
    for i in range(60):
        t = t_min * (t_hi / t_min) ** (i / 59)
        fitted_line.append({
            "time": round(t, 4),
            "unreliability": round(1 - _weibull_reliability(t, beta, eta), 6),
        })

    return {
        "method": "mle_censored",
        "beta": round(beta, 6),
        "eta": round(eta, 4),
        "mttf": round(mttf, 4),
        "b1Life": round(b1, 4),
        "b5Life": round(b5, 4),
        "b10Life": round(b10, 4),
        "b20Life": round(b20, 4),
        "b50Life": round(b50, 4),
        "b90Life": round(b90, 4),
        "converged": bool(result.success),
        "numFailures": len(failures),
        "numSuspended": len(times) - len(failures),
        "reliabilityCurve": reliability_curve,
        "failureRateCurve": failure_rate_curve,
        "pdfCurve": pdf_curve,
        "probabilityPlotPoints": prob_plot,
        "fittedLine": fitted_line,
    }


# ─── S-N / Wöhler Curve via pylife ───────────────────────────────────────────

class SnDataPoint(BaseModel):
    load: float
    cycles: float
    runout: bool = False


class SnCurveRequest(BaseModel):
    data_points: list[SnDataPoint]
    method: str = "maxlike_full"
    fixed_parameters: Optional[dict] = None


@app.post("/compute/sn-curve")
def compute_sn_curve(req: SnCurveRequest):
    if len(req.data_points) < 3:
        raise HTTPException(status_code=422, detail="Need at least 3 data points for S-N curve fitting")

    df = pd.DataFrame([
        {"load": p.load, "cycles": p.cycles, "fracture": not p.runout}
        for p in req.data_points
    ])

    fd = FatigueData(df)

    with warnings.catch_warnings(record=True) as caught_warnings:
        warnings.simplefilter("always")
        if req.method == "maxlike_full":
            estimator = MaxLikeFull(fd)
        elif req.method == "maxlike_inf":
            estimator = MaxLikeInf(fd)
        elif req.method == "elementary":
            estimator = Elementary(fd)
        else:
            estimator = MaxLikeFull(fd)

        fixed = req.fixed_parameters or {}
        result = estimator.analyze(**fixed)
        warn_msgs = [str(w.message) for w in caught_warnings]

    params = result.to_dict()

    k   = float(params.get("k_1", params.get("k", 5.0)))
    nd  = float(params.get("ND", 1e6))
    sd  = float(params.get("SD", 200.0))
    ts  = float(params.get("TS", 1.0))
    tn  = float(params.get("TN", 1.0))
    fp  = float(params.get("failure_probability", 0.5))

    # Generate S-N curve points for plotting
    # The Wöhler equation: N * S^k = ND * SD^k  =>  N = ND * (SD/S)^k
    loads = np.logspace(np.log10(sd * 0.5), np.log10(sd * 2.5), 60)
    sn_curve_points = []
    for s in loads:
        if s <= sd:
            n = nd * (sd / s) ** k
        else:
            n = nd * (sd / s) ** k
        sn_curve_points.append({"load": round(float(s), 4), "cycles": round(float(n), 2)})

    # 10% and 90% survival curves (using TS scatter)
    ts_lower = math.sqrt(ts)
    ts_upper = 1 / math.sqrt(ts)
    sn_curve_10 = []
    sn_curve_90 = []
    for s in loads:
        n_med = nd * (sd / s) ** k
        sn_curve_10.append({"load": round(float(s), 4), "cycles": round(float(n_med / ts_lower), 2)})
        sn_curve_90.append({"load": round(float(s), 4), "cycles": round(float(n_med * ts_lower), 2)})

    # BIC (model quality)
    try:
        bic = estimator.bayesian_information_criterion()
    except Exception:
        bic = None

    return {
        "method": req.method,
        "k": round(k, 4),
        "nd": round(nd, 0),
        "sd": round(sd, 4),
        "ts": round(ts, 6),
        "tn": round(tn, 6),
        "failureProbability": round(fp, 4),
        "bic": round(bic, 4) if bic is not None else None,
        "snCurveMedian": sn_curve_points,
        "snCurve10pct": sn_curve_10,
        "snCurve90pct": sn_curve_90,
        "warnings": warn_msgs,
        "numPoints": len(req.data_points),
        "numRunouts": sum(1 for p in req.data_points if p.runout),
        "numFractures": sum(1 for p in req.data_points if not p.runout),
    }


# ─── Failure Probability (Load-Strength Interference) ─────────────────────────

class FailureProbabilityRequest(BaseModel):
    strength_median: float
    strength_std: float
    load_values: list[float]
    load_std: Optional[float] = None


@app.post("/compute/failure-probability")
def compute_failure_probability(req: FailureProbabilityRequest):
    if req.strength_median <= 0:
        raise HTTPException(status_code=422, detail="strength_median must be positive")
    if req.strength_std <= 0:
        raise HTTPException(status_code=422, detail="strength_std must be positive")

    fp = FailureProbability(
        strength_median=np.array([req.strength_median]),
        strength_std=np.array([req.strength_std]),
    )

    results = []
    for load in req.load_values:
        if req.load_std and req.load_std > 0:
            pf = float(fp.failure_probability_for_normal_load(load, req.load_std)[0])
        else:
            pf = float(fp.failure_probability(load)[0])
        results.append({
            "load": load,
            "failureProbability": round(max(0.0, min(1.0, pf)), 8),
            "reliability": round(max(0.0, min(1.0, 1 - pf)), 8),
        })

    # Safety factor at 50% failure probability
    median_fp_load = req.strength_median
    safety_factor = req.strength_median / max(req.load_values) if req.load_values else None

    return {
        "strengthMedian": req.strength_median,
        "strengthStd": req.strength_std,
        "results": results,
        "safetyFactor": round(safety_factor, 4) if safety_factor else None,
    }


# ─── RBD Monte Carlo Simulation ──────────────────────────────────────────────
#
# Implements the simulation methodology described in "Mathematical Foundations
# for Reliability Block Diagrams" (Relyence, 2026):
#   - Inverse-transform sampling for Weibull / Exponential failure & repair times
#   - Path-set evaluation of system state at every event time
#   - Clopper-Pearson binomial confidence bounds on availability
#   - Steady-state availability, MTBF, MTTR, hazard rate
#   - Hot / Cold / Warm standby k-out-of-n configurations (perfect switching)
# ─────────────────────────────────────────────────────────────────────────────

class RbdBlock(BaseModel):
    id: int
    name: str
    blockType: str  # 'component' | 'source' | 'sink'
    mttf: Optional[float] = None
    failureRate: Optional[float] = None
    failureDistribution: Optional[str] = "exponential"  # 'exponential' | 'weibull'
    weibullBeta: Optional[float] = None
    weibullEta: Optional[float] = None
    mttr: Optional[float] = None  # If set, block is repairable
    repairDistribution: Optional[str] = "exponential"
    repairBeta: Optional[float] = None
    repairEta: Optional[float] = None
    redundancyType: Optional[str] = "none"  # 'none' | 'k-out-of-n' | 'standby'
    kValue: Optional[int] = None
    nValue: Optional[int] = None
    standbyType: Optional[str] = None  # 'hot' | 'cold' | 'warm'
    standbyFailureRate: Optional[float] = None


class RbdConnection(BaseModel):
    fromBlockId: int
    toBlockId: int


class RbdMonteCarloRequest(BaseModel):
    blocks: list[RbdBlock]
    connections: list[RbdConnection]
    timeHorizon: float = 1000.0
    numIterations: int = 5000
    confidenceLevel: float = 0.95
    numTimePoints: int = 50
    steadyStateFailures: int = 5  # Burn-in failures to skip per iteration before collecting steady-state cycles
    seed: Optional[int] = None


# ── Distribution sampling (inverse-transform) ─────────────────────────────────

def _block_failure_dist(b: RbdBlock) -> tuple[str, dict]:
    """Resolve a block's failure distribution to (type, params)."""
    if b.failureDistribution == "weibull" and b.weibullBeta and b.weibullEta:
        return "weibull", {"beta": float(b.weibullBeta), "eta": float(b.weibullEta)}
    if b.mttf and b.mttf > 0:
        return "exponential", {"rate": 1.0 / float(b.mttf)}
    if b.failureRate and b.failureRate > 0:
        return "exponential", {"rate": float(b.failureRate)}
    return "exponential", {"rate": 1e-12}  # Effectively never fails


def _block_repair_dist(b: RbdBlock) -> Optional[tuple[str, dict]]:
    """Resolve a block's repair distribution. Returns None if non-repairable."""
    if not b.mttr or b.mttr <= 0:
        return None
    if b.repairDistribution == "weibull" and b.repairBeta and b.repairEta:
        return "weibull", {"beta": float(b.repairBeta), "eta": float(b.repairEta)}
    return "exponential", {"rate": 1.0 / float(b.mttr)}


def _sample_time(dist_type: str, params: dict, rng: np.random.Generator) -> float:
    """Generate a time via inverse-transform sampling."""
    u = rng.random()
    # Avoid u = 0 → log(0)
    if u <= 0.0:
        u = 1e-12
    if dist_type == "exponential":
        rate = params["rate"]
        if rate <= 0:
            return float("inf")
        return -math.log(u) / rate
    if dist_type == "weibull":
        beta_p = params["beta"]
        eta = params["eta"]
        if beta_p <= 0 or eta <= 0:
            return float("inf")
        return eta * ((-math.log(u)) ** (1.0 / beta_p))
    return float("inf")


def _simulate_simple_block(b: RbdBlock, t_max: float, rng: np.random.Generator) -> list[tuple[float, float]]:
    """Simulate up/down cycles for a single (non-standby) block.
    Returns a list of (start, end) tuples — the time periods when the block is UP."""
    f_type, f_params = _block_failure_dist(b)
    repair = _block_repair_dist(b)
    ups: list[tuple[float, float]] = []
    t = 0.0
    while t < t_max:
        ttf = _sample_time(f_type, f_params, rng)
        end = min(t + ttf, t_max)
        ups.append((t, end))
        t = t + ttf
        if t >= t_max or repair is None:
            break
        ttr = _sample_time(repair[0], repair[1], rng)
        t = t + ttr
    return ups


def _simulate_standby_group(b: RbdBlock, t_max: float, rng: np.random.Generator) -> list[tuple[float, float]]:
    """Simulate a k-out-of-n standby group with hot/cold/warm semantics.
    Perfect switching (no delay, no switch failures) — schema fields reserved for future.
    Returns up periods for the GROUP treated as a single super-block."""
    n = max(int(b.nValue or 2), 1)
    k = max(int(b.kValue or 1), 1)
    standby_type = (b.standbyType or "hot").lower()
    f_type, f_params = _block_failure_dist(b)
    repair = _block_repair_dist(b)

    # Standby distribution selection per the article (p. 21–24):
    #   cold → cannot fail (rate ≈ 0)
    #   hot  → fails at active rate
    #   warm → fails at user-specified standbyFailureRate
    if standby_type == "cold":
        s_type, s_params = "exponential", {"rate": 1e-12}
    elif standby_type == "warm":
        rate = float(b.standbyFailureRate or 0.0)
        s_type, s_params = "exponential", {"rate": rate if rate > 0 else 1e-12}
    else:  # hot (default)
        s_type, s_params = f_type, dict(f_params)

    # Component pool: each entry is {"state", "next_event_t"}
    # state ∈ {"active", "standby", "failed"}
    pool: list[dict] = []
    for i in range(n):
        if i < k:
            pool.append({"state": "active", "next": _sample_time(f_type, f_params, rng)})
        else:
            pool.append({"state": "standby", "next": _sample_time(s_type, s_params, rng)})

    def active_count() -> int:
        return sum(1 for c in pool if c["state"] == "active")

    ups: list[tuple[float, float]] = []
    t = 0.0
    up_start = 0.0 if active_count() >= k else None

    while t < t_max:
        # Find next event across all components
        next_t = float("inf")
        next_idx = -1
        for i, c in enumerate(pool):
            if c["state"] != "failed" or repair is not None:
                if c["next"] < next_t:
                    next_t = c["next"]
                    next_idx = i
        if next_idx < 0 or next_t >= t_max:
            break
        t = next_t
        c = pool[next_idx]

        if c["state"] == "active":
            # Active component fails — try to switch in a standby
            c["state"] = "failed"
            if repair is not None:
                c["next"] = t + _sample_time(repair[0], repair[1], rng)
            standby_idx = next((i for i, x in enumerate(pool) if x["state"] == "standby"), -1)
            if standby_idx >= 0:
                # Perfect, instantaneous switch.
                # For exponential active distribution, the memoryless property means a freshly-switched
                # standby effectively gets a new active TTF — correct for hot, cold, and warm cases.
                # The article's age-projection (p. 25) matters only for non-exponential active dists,
                # which is a future enhancement.
                pool[standby_idx]["state"] = "active"
                pool[standby_idx]["next"] = t + _sample_time(f_type, f_params, rng)
        elif c["state"] == "standby":
            c["state"] = "failed"
            if repair is not None:
                c["next"] = t + _sample_time(repair[0], repair[1], rng)
        elif c["state"] == "failed" and repair is not None:
            # Repaired → return to standby (as good as new)
            c["state"] = "standby"
            c["next"] = t + _sample_time(s_type, s_params, rng)

        # Re-evaluate group state
        is_up_now = active_count() >= k
        if up_start is not None and not is_up_now:
            ups.append((up_start, t))
            up_start = None
        elif up_start is None and is_up_now:
            up_start = t

    if up_start is not None:
        ups.append((up_start, t_max))
    return ups


# ── Path-set evaluator ────────────────────────────────────────────────────────

def _find_paths(blocks: list[RbdBlock], connections: list[RbdConnection]) -> list[list[int]]:
    """Find all source→sink paths via DFS. Returns lists of component-block IDs (excluding source/sink)."""
    adjacency: dict[int, list[int]] = {b.id: [] for b in blocks}
    for c in connections:
        adjacency[c.fromBlockId].append(c.toBlockId)

    sources = [b.id for b in blocks if b.blockType == "source"]
    sinks = set(b.id for b in blocks if b.blockType == "sink")
    component_ids = set(b.id for b in blocks if b.blockType not in ("source", "sink"))

    if not sources or not sinks:
        # No source/sink — treat every component as in series
        return [list(component_ids)] if component_ids else []

    paths: list[list[int]] = []
    def dfs(node: int, path: list[int], visited: set[int]):
        if node in sinks:
            paths.append([n for n in path if n in component_ids])
            return
        for nxt in adjacency.get(node, []):
            if nxt not in visited:
                visited.add(nxt)
                path.append(nxt)
                dfs(nxt, path, visited)
                path.pop()
                visited.remove(nxt)

    for src in sources:
        dfs(src, [], {src})
    return paths


def _is_system_up(component_states: dict[int, bool], paths: list[list[int]]) -> bool:
    """System is up if any path has all of its components up."""
    if not paths:
        return all(component_states.values())
    for path in paths:
        if all(component_states.get(bid, False) for bid in path):
            return True
    return False


def _state_at_time(ups: list[tuple[float, float]], t: float) -> bool:
    """Check if a block was up at time t given its up-period list.
    Inclusive at the endpoint so t == t_max is properly counted."""
    for s, e in ups:
        if s <= t <= e:
            return True
        if s > t:
            return False
    return False


def _build_event_times(per_block_ups: dict[int, list[tuple[float, float]]], t_max: float) -> list[float]:
    """Collect all distinct state-change times (sorted)."""
    times = {0.0, t_max}
    for ups in per_block_ups.values():
        for s, e in ups:
            times.add(s)
            times.add(e)
    return sorted(t for t in times if 0 <= t <= t_max)


def _clopper_pearson(x: int, n: int, conf_level: float) -> tuple[float, float]:
    """Clopper-Pearson binomial confidence bounds (Article p. 13).
    x = number of successes, n = number of trials."""
    if n <= 0:
        return 0.0, 1.0
    alpha = 1.0 - conf_level
    if x == 0:
        lower = 0.0
    else:
        lower = float(beta_dist.ppf(alpha / 2, x, n - x + 1))
    if x == n:
        upper = 1.0
    else:
        upper = float(beta_dist.ppf(1 - alpha / 2, x + 1, n - x))
    return lower, upper


@app.post("/compute/rbd-monte-carlo")
def compute_rbd_monte_carlo(req: RbdMonteCarloRequest):
    if not req.blocks:
        raise HTTPException(status_code=422, detail="At least one block is required")
    if req.numIterations < 10:
        raise HTTPException(status_code=422, detail="numIterations must be at least 10")
    if not (0.5 < req.confidenceLevel < 1.0):
        raise HTTPException(status_code=422, detail="confidenceLevel must be in (0.5, 1.0)")

    rng = np.random.default_rng(req.seed)
    component_blocks = [b for b in req.blocks if b.blockType not in ("source", "sink")]
    paths = _find_paths(req.blocks, req.connections)

    t_max = float(req.timeHorizon)
    grid = np.linspace(0.0, t_max, req.numTimePoints + 1)[1:]  # skip t=0
    # Counters for availability
    sys_up_at_grid = np.zeros(len(grid), dtype=np.int64)
    # For hazard rate: count cumulative system failures up to each grid point
    sys_failures_at_grid = np.zeros(len(grid), dtype=np.int64)
    # For reliability (no-failures-yet): count iterations where system never failed up to t
    sys_never_failed_at_grid = np.zeros(len(grid), dtype=np.int64)
    # For steady-state metrics
    ss_up_durations: list[float] = []
    ss_down_durations: list[float] = []
    # Per-block contribution to system failures (for repairable Birnbaum)
    block_failure_contrib: dict[int, int] = {b.id: 0 for b in component_blocks}

    is_repairable_system = any(b.mttr and b.mttr > 0 for b in component_blocks)

    for _ in range(req.numIterations):
        # 1. Simulate per-block timelines
        per_block_ups: dict[int, list[tuple[float, float]]] = {}
        for b in component_blocks:
            if b.redundancyType == "standby" and b.standbyType:
                per_block_ups[b.id] = _simulate_standby_group(b, t_max, rng)
            else:
                per_block_ups[b.id] = _simulate_simple_block(b, t_max, rng)

        # 2. Walk all event times to compute system state transitions
        event_times = _build_event_times(per_block_ups, t_max)
        sys_failed_first_time: Optional[float] = None
        prev_sys_state = True  # assume up at t=0
        # Track up/down cycles for steady-state
        cycle_starts: list[tuple[float, bool]] = [(0.0, True)]
        sys_state_at_event: list[tuple[float, bool]] = []
        sys_failure_count = 0
        # Track previous system failure time for cycle bookkeeping
        last_state_change = 0.0

        # Initialize state at t=0+ε
        state_t0 = {b.id: _state_at_time(per_block_ups[b.id], 0.0) for b in component_blocks}
        prev_sys_state = _is_system_up(state_t0, paths)
        sys_state_at_event.append((0.0, prev_sys_state))

        # Track which block caused the most recent system failure (Birnbaum-style)
        last_failed_block_id: Optional[int] = None
        cycle_log: list[tuple[float, float, bool]] = []  # (start, end, is_up)

        for t in event_times:
            states = {b.id: _state_at_time(per_block_ups[b.id], t) for b in component_blocks}
            sys_now = _is_system_up(states, paths)
            if sys_now != prev_sys_state:
                cycle_log.append((last_state_change, t, prev_sys_state))
                last_state_change = t
                if not sys_now:
                    sys_failure_count += 1
                    if sys_failed_first_time is None:
                        sys_failed_first_time = t
                    # Find the block that just went from up→down
                    for b in component_blocks:
                        prev_b = _state_at_time(per_block_ups[b.id], max(0.0, t - 1e-9))
                        cur_b = states[b.id]
                        if prev_b and not cur_b:
                            block_failure_contrib[b.id] += 1
                            last_failed_block_id = b.id
                            break
                prev_sys_state = sys_now
        # Final cycle
        cycle_log.append((last_state_change, t_max, prev_sys_state))

        # 3. Sample at grid points
        for gi, gt in enumerate(grid):
            # System state at gt
            states = {b.id: _state_at_time(per_block_ups[b.id], float(gt)) for b in component_blocks}
            if _is_system_up(states, paths):
                sys_up_at_grid[gi] += 1
            # Reliability: system never failed up to gt
            if sys_failed_first_time is None or sys_failed_first_time > gt:
                sys_never_failed_at_grid[gi] += 1
            # Cumulative failure count up to gt
            n_fail = sum(1 for (s, _e, up) in cycle_log if not up and s <= gt)
            sys_failures_at_grid[gi] += n_fail

        # 4. Steady-state: collect cycles after the Nth failure
        if is_repairable_system and sys_failure_count > req.steadyStateFailures:
            # Find the time at which we crossed steadyStateFailures failures
            failure_idx = 0
            ss_start = 0.0
            for s, _e, up in cycle_log:
                if not up:
                    failure_idx += 1
                    if failure_idx == req.steadyStateFailures:
                        ss_start = _e if False else s  # start collecting from this failure onward
                        break
            for s, e, up in cycle_log:
                if e <= ss_start:
                    continue
                duration = e - max(s, ss_start)
                if duration <= 0:
                    continue
                if up:
                    ss_up_durations.append(duration)
                else:
                    ss_down_durations.append(duration)

    # ── Aggregate results ─────────────────────────────────────────────────────
    n = req.numIterations
    availability_curve = []
    reliability_curve = []
    hazard_curve = []

    for gi, gt in enumerate(grid):
        x_up = int(sys_up_at_grid[gi])
        x_alive = int(sys_never_failed_at_grid[gi])
        a_est = x_up / n
        a_lo, a_hi = _clopper_pearson(x_up, n, req.confidenceLevel)
        r_est = x_alive / n
        r_lo, r_hi = _clopper_pearson(x_alive, n, req.confidenceLevel)

        # Hazard rate via finite difference: h(t) = w(t)/A(t)
        if gi >= 1 and a_est > 0:
            dt = float(grid[gi] - grid[gi - 1])
            dW = (sys_failures_at_grid[gi] - sys_failures_at_grid[gi - 1]) / n
            w = dW / dt if dt > 0 else 0.0
            h = w / a_est if a_est > 0 else 0.0
        else:
            h = 0.0

        availability_curve.append({
            "time": round(float(gt), 4),
            "availability": round(a_est, 6),
            "availabilityLower": round(a_lo, 6),
            "availabilityUpper": round(a_hi, 6),
        })
        reliability_curve.append({
            "time": round(float(gt), 4),
            "reliability": round(r_est, 6),
            "reliabilityLower": round(r_lo, 6),
            "reliabilityUpper": round(r_hi, 6),
        })
        hazard_curve.append({
            "time": round(float(gt), 4),
            "hazard": round(h, 8),
        })

    # Steady-state metrics from up/down cycle averages (article p. 17-19)
    ss_avail = None
    ss_mtbf = None
    ss_mttr = None
    if ss_up_durations and ss_down_durations:
        mean_up = float(np.mean(ss_up_durations))
        mean_down = float(np.mean(ss_down_durations))
        ss_mttr = mean_down
        ss_mtbf = mean_up + mean_down  # Time between consecutive failures
        if ss_mtbf > 0:
            ss_avail = (ss_mtbf - ss_mttr) / ss_mtbf
    # MTTF (non-repairable): trapezoidal integral of reliability curve
    # np.trapezoid replaces deprecated np.trapz in numpy 2.x
    _trapz = getattr(np, "trapezoid", None) or getattr(np, "trapz")
    mttf = float(_trapz([p["reliability"] for p in reliability_curve], [p["time"] for p in reliability_curve]))

    # Importance: rank by per-block contribution to system failures
    total_contrib = sum(block_failure_contrib.values()) or 1
    importance = sorted(
        [
            {
                "blockId": bid,
                "blockName": next((b.name for b in component_blocks if b.id == bid), str(bid)),
                "failureContribution": cnt,
                "relativeImportance": round(cnt / total_contrib, 6),
            }
            for bid, cnt in block_failure_contrib.items()
        ],
        key=lambda x: x["failureContribution"],
        reverse=True,
    )

    weakest = importance[0]["blockName"] if importance and importance[0]["failureContribution"] > 0 else None

    return {
        "method": "monte_carlo",
        "numIterations": n,
        "timeHorizon": t_max,
        "confidenceLevel": req.confidenceLevel,
        "isRepairable": is_repairable_system,
        "numPaths": len(paths),
        "availabilityCurve": availability_curve,
        "reliabilityCurve": reliability_curve,
        "hazardCurve": hazard_curve,
        "systemMttf": round(mttf, 4),
        "steadyStateAvailability": round(ss_avail, 6) if ss_avail is not None else None,
        "systemMtbf": round(ss_mtbf, 4) if ss_mtbf is not None else None,
        "systemMttr": round(ss_mttr, 4) if ss_mttr is not None else None,
        "importanceRanking": importance,
        "weakestBlock": weakest,
        # Final-time summary (most useful single number for repairable systems)
        "finalAvailability": availability_curve[-1] if availability_curve else None,
        "finalReliability": reliability_curve[-1] if reliability_curve else None,
    }


# ─── Entry point ─────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import os
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
