import { Router } from "express";

const router = Router();

function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2315419 * Math.abs(x));
  const d = 0.3989422820 * Math.exp((-x * x) / 2);
  const poly =
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
  const phi = 1 - d * poly;
  return x >= 0 ? phi : 1 - phi;
}

function combinations(n: number, k: number): number {
  if (k > n || k < 0) return 0;
  if (k === 0 || k === n) return 1;
  let result = 1;
  for (let i = 0; i < Math.min(k, n - k); i++) {
    result = (result * (n - i)) / (i + 1);
  }
  return Math.round(result);
}

// ─── FTA Tree Types ────────────────────────────────────────────────────────
interface FtaTreeNode {
  id: string;
  name: string;
  type: "topEvent" | "intermediate" | "basic";
  gateType?: "AND" | "OR" | "KofN";
  k?: number;
  probability?: number;
  children: FtaTreeNode[];
}
interface FtaAnnotated extends FtaTreeNode {
  computedProb: number;
  children: FtaAnnotated[];
}

function countBits(n: number): number {
  let c = 0;
  while (n) { c += n & 1; n >>>= 1; }
  return c;
}

function annotateTree(node: FtaTreeNode): FtaAnnotated {
  if (node.type === "basic" || node.children.length === 0) {
    const p = Math.min(1, Math.max(0, node.probability ?? 0));
    return { ...node, probability: p, computedProb: p, children: [] };
  }
  const annotatedChildren = node.children.map(annotateTree);
  const cps = annotatedChildren.map((c) => c.computedProb);
  let prob = 0;
  if (node.gateType === "AND") {
    prob = cps.reduce((a, p) => a * p, 1);
  } else if (node.gateType === "KofN") {
    const k = Math.max(1, node.k ?? 1);
    const n = cps.length;
    if (n <= 20) {
      for (let mask = 0; mask < (1 << n); mask++) {
        if (countBits(mask) >= k) {
          let term = 1;
          for (let i = 0; i < n; i++) term *= (mask >> i) & 1 ? cps[i] : 1 - cps[i];
          prob += term;
        }
      }
      prob = Math.min(1, prob);
    }
  } else {
    prob = cps.length > 0 ? 1 - cps.reduce((a, p) => a * (1 - p), 1) : 0;
  }
  return { ...node, children: annotatedChildren, computedProb: prob };
}

function getBasicEvents(node: FtaAnnotated): Array<{ id: string; name: string; probability: number }> {
  if (node.type === "basic" || node.children.length === 0) {
    return [{ id: node.id, name: node.name, probability: node.computedProb }];
  }
  return node.children.flatMap(getBasicEvents);
}

function computeWithOverride(node: FtaTreeNode, evId: string, overrideP: number): number {
  if (node.type === "basic" || node.children.length === 0) {
    const p = node.id === evId ? overrideP : Math.min(1, Math.max(0, node.probability ?? 0));
    return p;
  }
  const cps = node.children.map((c) => computeWithOverride(c, evId, overrideP));
  if (node.gateType === "AND") return cps.reduce((a, p) => a * p, 1);
  if (node.gateType === "KofN") {
    const k = Math.max(1, node.k ?? 1);
    const n = cps.length;
    let prob = 0;
    if (n <= 20) {
      for (let mask = 0; mask < (1 << n); mask++) {
        if (countBits(mask) >= k) {
          let term = 1;
          for (let i = 0; i < n; i++) term *= (mask >> i) & 1 ? cps[i] : 1 - cps[i];
          prob += term;
        }
      }
    }
    return Math.min(1, prob);
  }
  return cps.length > 0 ? 1 - cps.reduce((a, p) => a * (1 - p), 1) : 0;
}

function getMCS(node: FtaAnnotated): string[][] {
  if (node.type === "basic" || node.children.length === 0) return [[node.name]];
  const childMCS = node.children.map(getMCS);
  if (node.gateType === "AND") {
    return crossProductMCS(childMCS);
  }
  return childMCS.flat();
}

function crossProductMCS(sets: string[][][]): string[][] {
  if (sets.length === 0) return [[]];
  const [first, ...rest] = sets;
  const restProd = crossProductMCS(rest);
  const out: string[][] = [];
  for (const a of first) {
    for (const b of restProd) {
      out.push([...new Set([...a, ...b])]);
    }
  }
  return out;
}

router.post("/calc/fta", (req, res) => {
  const { tree } = req.body as { tree: FtaTreeNode };
  if (!tree) return res.status(400).json({ message: "tree is required." });

  const annotated = annotateTree(tree);
  const topProb = annotated.computedProb;
  const basicEvents = getBasicEvents(annotated);
  const mcs = getMCS(annotated).slice(0, 50);

  const importanceMeasures = basicEvents.map((ev) => {
    const p1 = computeWithOverride(tree, ev.id, 1);
    const p0 = computeWithOverride(tree, ev.id, 0);
    const birnbaum = p1 - p0;
    const criticality = topProb > 0 ? (birnbaum * ev.probability) / topProb : 0;
    return { id: ev.id, name: ev.name, probability: ev.probability, birnbaum, criticality };
  });
  importanceMeasures.sort((a, b) => b.criticality - a.criticality);

  return res.json({
    annotatedTree: annotated,
    topProbability: topProb,
    topReliability: 1 - topProb,
    minimalCutSets: mcs,
    importanceMeasures,
    basicEventCount: basicEvents.length,
  });
});

router.post("/calc/alt", (req, res) => {
  const { activationEnergy, testTemp, useTemp, testLife, failureCount, sampleSize, model } =
    req.body as {
      activationEnergy: number;
      testTemp: number;
      useTemp: number;
      testLife: number;
      failureCount: number;
      sampleSize: number;
      model?: "arrhenius" | "inverse-power";
    };

  const Ea = parseFloat(String(activationEnergy));
  const T_test_C = parseFloat(String(testTemp));
  const T_use_C = parseFloat(String(useTemp));
  const L_test = parseFloat(String(testLife));
  const f = parseInt(String(failureCount ?? 0));
  const n = parseInt(String(sampleSize ?? 1));

  if (isNaN(Ea) || isNaN(T_test_C) || isNaN(T_use_C) || isNaN(L_test)) {
    return res.status(400).json({ message: "Invalid input parameters." });
  }
  if (T_test_C <= T_use_C) {
    return res.status(400).json({ message: "Test temperature must be higher than use temperature." });
  }
  if (L_test <= 0) {
    return res.status(400).json({ message: "Test life must be positive." });
  }

  const k = 8.617333e-5;
  const T_test_K = T_test_C + 273.15;
  const T_use_K = T_use_C + 273.15;

  const AF = Math.exp((Ea / k) * (1 / T_use_K - 1 / T_test_K));
  const lifeAtUse = L_test * AF;

  let mtbfAtUse: number | null = null;
  let b10AtUse: number | null = null;
  let b50AtUse: number | null = null;
  let reliability1000h: number | null = null;

  if (f > 0 && n > 0) {
    const totalTestTime = L_test * n;
    const lambdaTest = f / totalTestTime;
    const lambdaUse = lambdaTest / AF;
    mtbfAtUse = 1 / lambdaUse;
    b10AtUse = -Math.log(0.9) / lambdaUse;
    b50AtUse = -Math.log(0.5) / lambdaUse;
    reliability1000h = Math.exp(-lambdaUse * 1000);
  }

  const temperaturePoints = [-20, 0, 20, 40, 60, 80, 100, 120, 150].map((t) => {
    const tK = t + 273.15;
    const af = Math.exp((Ea / k) * (1 / tK - 1 / T_test_K));
    return { temp: t, af, life: L_test * af };
  });

  return res.json({
    accelerationFactor: AF,
    lifeAtUse,
    mtbfAtUse,
    b10AtUse,
    b50AtUse,
    reliability1000h,
    testTemp: T_test_C,
    useTemp: T_use_C,
    activationEnergy: Ea,
    temperaturePoints,
  });
});

router.post("/calc/stress-strength", (req, res) => {
  const { stressMean, stressStd, strengthMean, strengthStd, distributionType, monteCarlo } =
    req.body as {
      stressMean: number;
      stressStd: number;
      strengthMean: number;
      strengthStd: number;
      distributionType: "normal" | "lognormal";
      monteCarlo?: boolean;
    };

  const mu_s = parseFloat(String(stressMean));
  const sigma_s = parseFloat(String(stressStd));
  const mu_S = parseFloat(String(strengthMean));
  const sigma_S = parseFloat(String(strengthStd));

  if ([mu_s, sigma_s, mu_S, sigma_S].some(isNaN)) {
    return res.status(400).json({ message: "All distribution parameters are required." });
  }
  if (sigma_s <= 0 || sigma_S <= 0) {
    return res.status(400).json({ message: "Standard deviations must be positive." });
  }
  if (distributionType === "lognormal" && (mu_s <= 0 || mu_S <= 0)) {
    return res.status(400).json({ message: "Lognormal means must be positive." });
  }

  let reliability = 0;
  let z = 0;

  if (distributionType === "lognormal") {
    const ln_mu_S = Math.log(mu_S ** 2 / Math.sqrt(sigma_S ** 2 + mu_S ** 2));
    const ln_sig_S = Math.sqrt(Math.log(1 + (sigma_S / mu_S) ** 2));
    const ln_mu_s = Math.log(mu_s ** 2 / Math.sqrt(sigma_s ** 2 + mu_s ** 2));
    const ln_sig_s = Math.sqrt(Math.log(1 + (sigma_s / mu_s) ** 2));
    z = (ln_mu_S - ln_mu_s) / Math.sqrt(ln_sig_S ** 2 + ln_sig_s ** 2);
  } else {
    z = (mu_S - mu_s) / Math.sqrt(sigma_S ** 2 + sigma_s ** 2);
  }

  reliability = normalCDF(z);

  const safetyMargin = mu_S - mu_s;
  const safetyFactor = mu_S / mu_s;
  const combinedStd = Math.sqrt(sigma_S ** 2 + sigma_s ** 2);
  const coupleCoefficient = safetyMargin / combinedStd;

  const safetyIndex =
    distributionType === "lognormal"
      ? Math.log(safetyFactor) / Math.sqrt(Math.log(1 + (sigma_S / mu_S) ** 2) + Math.log(1 + (sigma_s / mu_s) ** 2))
      : z;

  const distributionPoints: Array<{ x: number; stressPdf: number; strengthPdf: number }> = [];
  const xMin = Math.min(mu_s - 4 * sigma_s, mu_S - 4 * sigma_S);
  const xMax = Math.max(mu_s + 4 * sigma_s, mu_S + 4 * sigma_S);
  const step = (xMax - xMin) / 60;
  for (let x = xMin; x <= xMax; x += step) {
    const stressPdf =
      (1 / (sigma_s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu_s) / sigma_s) ** 2);
    const strengthPdf =
      (1 / (sigma_S * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu_S) / sigma_S) ** 2);
    distributionPoints.push({ x: parseFloat(x.toFixed(4)), stressPdf, strengthPdf });
  }

  return res.json({
    reliability,
    unreliability: 1 - reliability,
    safetyMargin,
    safetyFactor,
    coupleCoefficient,
    safetyIndex,
    zScore: z,
    distributionType,
    distributionPoints,
  });
});

router.post("/calc/maintainability", (req, res) => {
  const { components, systemType } = req.body as {
    components: Array<{ name: string; failureRate: number; mttr: number; quantity?: number }>;
    systemType?: "series" | "parallel";
  };

  if (!components || components.length === 0) {
    return res.status(400).json({ message: "At least one component is required." });
  }

  const items = components.map((c) => ({
    name: c.name,
    lambda: parseFloat(String(c.failureRate)),
    mttr: parseFloat(String(c.mttr)),
    quantity: parseInt(String(c.quantity ?? 1)),
  }));

  if (items.some((c) => isNaN(c.lambda) || isNaN(c.mttr) || c.lambda < 0 || c.mttr < 0)) {
    return res.status(400).json({ message: "Invalid component parameters." });
  }

  const totalLambda = items.reduce((acc, c) => acc + c.lambda * c.quantity, 0);
  const mtbf = totalLambda > 0 ? 1 / totalLambda : Infinity;
  const mttf = mtbf;

  const weightedMttr = items.reduce((acc, c) => acc + c.lambda * c.quantity * c.mttr, 0);
  const systemMttr = totalLambda > 0 ? weightedMttr / totalLambda : 0;
  const availability = mtbf / (mtbf + systemMttr);

  const componentDetails = items.map((c) => {
    const totalRate = c.lambda * c.quantity;
    const contribution = totalLambda > 0 ? (totalRate / totalLambda) * 100 : 0;
    const compAvailability = c.lambda > 0 ? (1 / c.lambda) / (1 / c.lambda + c.mttr) : 1;
    const inherentAvailability = c.mttr > 0 ? (1 / c.lambda) / (1 / c.lambda + c.mttr) : 1;
    return {
      name: c.name,
      quantity: c.quantity,
      lambda: c.lambda,
      mttr: c.mttr,
      mtbf: c.lambda > 0 ? 1 / c.lambda : Infinity,
      contribution,
      availability: compAvailability,
      inherentAvailability,
    };
  });

  componentDetails.sort((a, b) => b.contribution - a.contribution);

  const hourlyLambda = totalLambda;
  const annualFailures = hourlyLambda * 8760;
  const downtimePerYear = systemMttr * annualFailures;
  const uptimePerYear = 8760 - downtimePerYear;

  return res.json({
    systemMtbf: mtbf,
    systemMttf: mttf,
    systemMttr,
    systemAvailability: availability,
    systemUnavailability: 1 - availability,
    totalFailureRate: totalLambda,
    annualFailures,
    downtimePerYear,
    uptimePerYear,
    componentDetails,
  });
});

// ─── Chi-squared and normal quantile helpers ──────────────────────────────────

function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [2.515517, 0.802853, 0.010328];
  const b = [1.432788, 0.189269, 0.001308];
  const q = p < 0.5 ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(q));
  const z = t - (a[0] + t * (a[1] + t * a[2])) / (1 + t * (b[0] + t * (b[1] + t * b[2])));
  return p < 0.5 ? -z : z;
}

function chiSquaredQuantile(p: number, dof: number): number {
  const z = normalQuantile(p);
  const h = 2 / (9 * dof);
  return dof * Math.pow(1 - h + z * Math.sqrt(h), 3);
}

// ─── Reliability Growth — Crow-AMSAA ─────────────────────────────────────────

router.post("/calc/reliability-growth", (req, res) => {
  const { failureTimes, totalTestTime, mtbfGoal } = req.body as {
    failureTimes: number[];
    totalTestTime: number;
    mtbfGoal?: number;
  };

  if (!failureTimes || failureTimes.length < 2)
    return res.status(400).json({ message: "At least 2 failure times are required." });

  const times = [...failureTimes].map(t => parseFloat(String(t))).sort((a, b) => a - b);
  const T = parseFloat(String(totalTestTime));
  const n = times.length;

  if (isNaN(T) || T <= 0)
    return res.status(400).json({ message: "Total test time must be positive." });
  if (times.some(t => isNaN(t) || t <= 0 || t > T))
    return res.status(400).json({ message: "All failure times must be > 0 and ≤ total test time." });

  // MLE for time-terminated Crow-AMSAA: E[N(t)] = λ·t^β
  const sumLnRatio = times.reduce((sum, t) => sum + Math.log(T / t), 0);
  const beta = n / sumLnRatio;
  const lambda = n / Math.pow(T, beta);

  const mtbfInstantaneous = T / (beta * n);
  const mtbfCumulative = T / n;
  const growthOccurring = beta < 1;

  // Fitted curve: 50 evenly spaced time points
  const fittedPoints = Array.from({ length: 50 }, (_, i) => {
    const t = (T * (i + 1)) / 50;
    const ef = lambda * Math.pow(t, beta);
    return { t: parseFloat(t.toFixed(2)), expectedFailures: parseFloat(ef.toFixed(4)), mtbfInstantaneous: parseFloat((t / (beta * ef)).toFixed(2)) };
  });

  const observedData = times.map((t, i) => ({ t, failures: i + 1 }));

  // Project time to reach MTBF goal (only if reliability is growing, beta < 1)
  let timeToGoal: number | null = null;
  if (mtbfGoal && beta < 1) {
    const goal = parseFloat(String(mtbfGoal));
    if (goal > 0) {
      // MTBFi(t) = 1/(λ·β·t^(β-1)) = goal → t = (1/(goal·λ·β))^(1/(β-1))
      timeToGoal = Math.pow(1 / (goal * lambda * beta), 1 / (beta - 1));
    }
  }

  const interpretation =
    beta < 0.8 ? `Strong growth (β=${beta.toFixed(3)}) — reliability improving rapidly`
    : beta < 1.0 ? `Moderate growth (β=${beta.toFixed(3)}) — reliability improving`
    : beta === 1.0 ? `No growth (β=1.0) — failure rate is constant`
    : `Reliability degrading (β=${beta.toFixed(3)}) — design worsening`;

  return res.json({ beta, lambda, mtbfInstantaneous, mtbfCumulative, growthOccurring, interpretation, fittedPoints, observedData, timeToGoal, testTime: T, failureCount: n });
});

// ─── Reliability Prediction — Parts Count (MIL-HDBK-217 style) ───────────────

const PART_CATEGORIES: Record<string, { lambdaBase: number; description: string }> = {
  "Resistor":         { lambdaBase: 0.001, description: "Fixed resistors, all types" },
  "Capacitor":        { lambdaBase: 0.010, description: "Fixed capacitors, all types" },
  "IC — Digital":     { lambdaBase: 0.020, description: "Digital integrated circuits" },
  "IC — Analog":      { lambdaBase: 0.030, description: "Analog/linear ICs, op-amps" },
  "Microprocessor":   { lambdaBase: 0.050, description: "Microprocessors, MCUs, DSPs" },
  "Transistor":       { lambdaBase: 0.004, description: "Bipolar and FET transistors" },
  "Diode":            { lambdaBase: 0.002, description: "Signal and power diodes" },
  "Transformer":      { lambdaBase: 0.005, description: "Transformers and inductors" },
  "Relay":            { lambdaBase: 0.050, description: "Mechanical and solid-state relays" },
  "Connector":        { lambdaBase: 0.020, description: "Electrical connectors" },
  "Switch / Button":  { lambdaBase: 0.030, description: "Mechanical switches and push-buttons" },
  "Motor":            { lambdaBase: 0.100, description: "AC and DC motors" },
  "Bearing":          { lambdaBase: 0.050, description: "Ball, roller, and plain bearings" },
  "Seal / Gasket":    { lambdaBase: 0.020, description: "Dynamic and static seals" },
  "Pump":             { lambdaBase: 0.100, description: "Centrifugal and positive-displacement pumps" },
  "Valve":            { lambdaBase: 0.050, description: "Solenoid, check, and ball valves" },
  "Heating Element":  { lambdaBase: 0.020, description: "Resistive heating elements" },
  "Fan / Blower":     { lambdaBase: 0.030, description: "Fans and small blowers" },
  "Sensor":           { lambdaBase: 0.020, description: "Temperature, pressure, position sensors" },
  "PCB Assembly":     { lambdaBase: 0.010, description: "Printed circuit board assembly" },
  "Belt / Drive":     { lambdaBase: 0.040, description: "Belts, pulleys, and drive mechanisms" },
  "Control Board":    { lambdaBase: 0.040, description: "Electronic control modules" },
};

const ENV_FACTORS: Record<string, number> = {
  "GB — Ground Benign (lab/office)": 1.0,
  "GF — Ground Fixed (permanent install)": 2.0,
  "GM — Ground Mobile (vehicle)": 5.0,
  "NS — Naval Sheltered": 3.0,
  "AIC — Airborne Inhabited Cargo": 4.0,
};

const QUALITY_FACTORS: Record<string, number> = {
  "Military / Space (highest)": 0.5,
  "Industrial / Automotive": 1.0,
  "Commercial / Consumer": 2.0,
  "Lower Commercial (cost-driven)": 5.0,
};

router.get("/calc/reliability-prediction/categories", (_req, res) => {
  return res.json({ partCategories: PART_CATEGORIES, environmentFactors: ENV_FACTORS, qualityFactors: QUALITY_FACTORS });
});

router.post("/calc/reliability-prediction", (req, res) => {
  const { parts, environment, quality } = req.body as {
    parts: Array<{ id: string; name: string; partType: string; quantity: number; lambdaOverride?: number }>;
    environment: string;
    quality: string;
  };

  if (!parts || parts.length === 0)
    return res.status(400).json({ message: "At least one part is required." });

  const piE = ENV_FACTORS[environment] ?? 1.0;
  const piQ = QUALITY_FACTORS[quality] ?? 1.0;

  let totalLambdaPer10e6 = 0;
  const partContributions = parts.map(part => {
    const category = PART_CATEGORIES[part.partType];
    const lambdaBase = (part.lambdaOverride != null && !isNaN(parseFloat(String(part.lambdaOverride))))
      ? parseFloat(String(part.lambdaOverride))
      : (category?.lambdaBase ?? 0.01);
    const qty = Math.max(1, parseInt(String(part.quantity)) || 1);
    const partLambda = lambdaBase * piQ * piE * qty;
    totalLambdaPer10e6 += partLambda;
    return { id: part.id, name: part.name, partType: part.partType, quantity: qty, lambdaBase, lambdaTotal: partLambda, piE, piQ };
  });

  partContributions.sort((a, b) => b.lambdaTotal - a.lambdaTotal);

  const withPcts = partContributions.map(p => ({
    ...p,
    contributionPct: totalLambdaPer10e6 > 0 ? (p.lambdaTotal / totalLambdaPer10e6) * 100 : 0,
  }));

  const lambdaPerHour = totalLambdaPer10e6 / 1e6;
  const mtbfHours = lambdaPerHour > 0 ? 1 / lambdaPerHour : Infinity;
  const mtbfYears = mtbfHours / 8760;

  return res.json({ totalLambdaPer10e6h: totalLambdaPer10e6, lambdaPerHour, mtbfHours, mtbfYears, environment, quality, piE, piQ, partContributions: withPcts });
});

// ─── Reliability Demonstration — Test Time / Binomial / Sequential ────────────

router.post("/calc/reliability-demo", (req, res) => {
  const { mode, mtbfGoal, confidence, maxAllowedFailures, reliabilityGoal, discriminationRatio, producerRisk, consumerRisk } = req.body as {
    mode: "time-terminated" | "binomial" | "sequential";
    mtbfGoal?: number;
    confidence?: number;
    maxAllowedFailures?: number;
    reliabilityGoal?: number;
    discriminationRatio?: number;
    producerRisk?: number;
    consumerRisk?: number;
  };

  const C = parseFloat(String(confidence ?? 0.90));
  if (isNaN(C) || C <= 0 || C >= 1)
    return res.status(400).json({ message: "Confidence must be between 0 and 1." });

  // ── Time-terminated: T = χ²(C, 2r+2) × MTBF / 2
  if (mode === "time-terminated") {
    const MTBF = parseFloat(String(mtbfGoal));
    if (isNaN(MTBF) || MTBF <= 0)
      return res.status(400).json({ message: "MTBF goal must be positive." });

    const rows = Array.from({ length: 6 }, (_, r) => {
      const dof = 2 * r + 2;
      const chi2 = chiSquaredQuantile(C, dof);
      const testTime = (chi2 * MTBF) / 2;
      return { maxFailures: r, chiSquared: parseFloat(chi2.toFixed(3)), testTime: parseFloat(testTime.toFixed(1)), testTimeYears: parseFloat((testTime / 8760).toFixed(3)) };
    });

    return res.json({ mode, mtbfGoal: MTBF, confidence: C, rows });
  }

  // ── Binomial success/failure test: sample size for r allowed failures
  if (mode === "binomial") {
    const R = parseFloat(String(reliabilityGoal ?? 0.9));
    if (isNaN(R) || R <= 0 || R >= 1)
      return res.status(400).json({ message: "Reliability goal must be between 0 and 1." });

    const rows = Array.from({ length: 4 }, (_, r) => {
      let n: number;
      if (r === 0) {
        n = Math.ceil(Math.log(1 - C) / Math.log(R));
      } else {
        // Binary search
        let lo = r + 1, hi = 100000;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          let prob = 0;
          for (let k = 0; k <= r; k++) {
            prob += combinations(mid, k) * Math.pow(1 - R, k) * Math.pow(R, mid - k);
          }
          if (prob <= 1 - C) hi = mid;
          else lo = mid + 1;
        }
        n = lo;
      }
      return { allowedFailures: r, sampleSize: n };
    });

    return res.json({ mode, reliabilityGoal: R, confidence: C, rows });
  }

  // ── Sequential SPRT: accept/reject boundary lines vs cumulative test time
  if (mode === "sequential") {
    const MTBF0 = parseFloat(String(mtbfGoal));
    if (isNaN(MTBF0) || MTBF0 <= 0)
      return res.status(400).json({ message: "MTBF goal (H₀) must be positive." });

    const dr = parseFloat(String(discriminationRatio ?? 2.0));
    const alpha = parseFloat(String(producerRisk ?? 0.1));
    const beta = parseFloat(String(consumerRisk ?? 0.1));

    const MTBF1 = MTBF0 / dr; // MTBF to reject (H₁)
    const lambda0 = 1 / MTBF0;
    const lambda1 = 1 / MTBF1;

    const A = Math.log((1 - beta) / alpha);
    const B = Math.log(beta / (1 - alpha));
    const logRatio = Math.log(lambda1 / lambda0);
    const denom = lambda1 - lambda0;

    const boundaryPoints = Array.from({ length: 11 }, (_, r) => ({
      failures: r,
      acceptTime: parseFloat(Math.max(0, (B + r * logRatio) / denom).toFixed(1)),
      rejectTime: parseFloat(Math.max(0, (A + r * logRatio) / denom).toFixed(1)),
    }));

    const expectedTestTimeAccept = Math.max(0, B / denom);
    const expectedTestTimeReject = Math.max(0, A / denom);

    return res.json({ mode, mtbfGoal: MTBF0, mtbfReject: MTBF1, discriminationRatio: dr, producerRisk: alpha, consumerRisk: beta, A, B, boundaryPoints, expectedTestTimeAccept, expectedTestTimeReject });
  }

  return res.status(400).json({ message: "mode must be time-terminated, binomial, or sequential." });
});

export default router;
