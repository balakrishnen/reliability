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


# ─── Entry point ─────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import os
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
