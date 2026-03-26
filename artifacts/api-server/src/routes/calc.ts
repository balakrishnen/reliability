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

router.post("/calc/fta", (req, res) => {
  const { topEvent, gateType, kValue, events } = req.body as {
    topEvent: string;
    gateType: "AND" | "OR" | "KofN";
    kValue?: number;
    events: Array<{ name: string; probability: number }>;
  };

  if (!events || events.length === 0) {
    return res.status(400).json({ message: "At least one basic event is required." });
  }

  const probs = events.map((e) => Math.min(1, Math.max(0, parseFloat(String(e.probability)))));
  const n = probs.length;

  let topProbability = 0;
  let minimalCutSets: string[][] = [];

  if (gateType === "AND") {
    topProbability = probs.reduce((acc, p) => acc * p, 1);
    minimalCutSets = [events.map((e) => e.name)];
  } else if (gateType === "OR") {
    topProbability = 1 - probs.reduce((acc, p) => acc * (1 - p), 1);
    minimalCutSets = events.map((e) => [e.name]);
  } else if (gateType === "KofN") {
    const k = Math.max(1, Math.min(n, parseInt(String(kValue ?? 1))));
    topProbability = 0;
    for (let j = k; j <= n; j++) {
      let term = combinations(n, j);
      for (let i = 0; i < j; i++) term *= probs[i] || probs[0];
      for (let i = j; i < n; i++) term *= 1 - (probs[i] || probs[0]);
      topProbability += term;
    }
    minimalCutSets = [];
    for (let j = k; j <= n; j++) {
      const combo = events.slice(0, j).map((e) => e.name);
      minimalCutSets.push(combo);
    }
  }

  const importanceMeasures = events.map((e, idx) => {
    let birnbaum = 0;
    const otherProbs = probs.filter((_, i) => i !== idx);
    if (gateType === "AND") {
      birnbaum = otherProbs.reduce((acc, p) => acc * p, 1);
    } else if (gateType === "OR") {
      birnbaum = otherProbs.reduce((acc, p) => acc * (1 - p), 1);
    } else {
      birnbaum = topProbability / probs[idx] || 0;
    }
    const criticality = probs[idx] > 0 ? (birnbaum * probs[idx]) / topProbability : 0;
    return { name: e.name, probability: probs[idx], birnbaum, criticality };
  });

  importanceMeasures.sort((a, b) => b.criticality - a.criticality);

  return res.json({
    topEvent: topEvent || "Top Event",
    topProbability,
    topReliability: 1 - topProbability,
    gateType,
    minimalCutSets,
    importanceMeasures,
    eventCount: n,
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

export default router;
