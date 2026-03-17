/**
 * Reliability math utilities: distribution fitting and reliability calculations
 */

export interface DataPoint {
  time: number;
  suspended: boolean;
  quantity: number;
}

export interface WeibullParams { beta: number; eta: number; }
export interface ExponentialParams { lambda: number; }
export interface NormalParams { mu: number; sigma: number; }
export interface LognormalParams { mu: number; sigma: number; }

export type DistributionParams =
  | ({ type: "weibull" } & WeibullParams)
  | ({ type: "exponential" } & ExponentialParams)
  | ({ type: "normal" } & NormalParams)
  | ({ type: "lognormal" } & LognormalParams);

function medianRank(i: number, n: number): number {
  return (i - 0.3) / (n + 0.4);
}

function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422820 * Math.exp(-x * x / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
  return x > 0 ? 1 - p : p;
}

function normalInvCDF(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [0, -3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [0, -5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [0, -7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d2 = [0, 7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[1] * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) * q + c[6]) /
      ((((d2[1] * q + d2[2]) * q + d2[3]) * q + d2[4]) * q + 1);
  } else if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (((((a[1] * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * r + a[6]) * q /
      (((((b[1] * r + b[2]) * r + b[3]) * r + b[4]) * r + b[5]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[1] * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) * q + c[6]) /
      ((((d2[1] * q + d2[2]) * q + d2[3]) * q + d2[4]) * q + 1);
  }
}

export function fitWeibull(points: DataPoint[]): WeibullParams {
  const failures = points.filter(p => !p.suspended).sort((a, b) => a.time - b.time);
  if (failures.length < 2) {
    return { beta: 1.5, eta: failures[0]?.time || 1000 };
  }
  const n = failures.length;

  const plotPoints = failures.map((f, i) => ({
    x: Math.log(f.time),
    y: Math.log(-Math.log(1 - medianRank(i + 1, n))),
  }));

  const xMean = plotPoints.reduce((s, p) => s + p.x, 0) / n;
  const yMean = plotPoints.reduce((s, p) => s + p.y, 0) / n;
  const num = plotPoints.reduce((s, p) => s + (p.x - xMean) * (p.y - yMean), 0);
  const den = plotPoints.reduce((s, p) => s + (p.x - xMean) ** 2, 0);

  const beta = num / den;
  const intercept = yMean - beta * xMean;
  const eta = Math.exp(-intercept / beta);

  return { beta: Math.max(0.01, beta), eta: Math.max(0.01, eta) };
}

export function fitExponential(points: DataPoint[]): ExponentialParams {
  const failures = points.filter(p => !p.suspended);
  const totalTime = points.reduce((s, p) => s + p.time * p.quantity, 0);
  const failureCount = failures.reduce((s, p) => s + p.quantity, 0);
  return { lambda: failureCount / totalTime || 0.001 };
}

export function fitNormal(points: DataPoint[]): NormalParams {
  const failures = points.filter(p => !p.suspended).flatMap(p => Array(p.quantity).fill(p.time));
  if (failures.length === 0) return { mu: 1000, sigma: 100 };
  const mu = failures.reduce((s, v) => s + v, 0) / failures.length;
  const sigma = Math.sqrt(failures.reduce((s, v) => s + (v - mu) ** 2, 0) / (failures.length - 1 || 1));
  return { mu, sigma: Math.max(1, sigma) };
}

export function fitLognormal(points: DataPoint[]): LognormalParams {
  const logTimes = points.filter(p => !p.suspended).flatMap(p => Array(p.quantity).fill(Math.log(p.time)));
  if (logTimes.length === 0) return { mu: 6, sigma: 0.5 };
  const mu = logTimes.reduce((s, v) => s + v, 0) / logTimes.length;
  const sigma = Math.sqrt(logTimes.reduce((s, v) => s + (v - mu) ** 2, 0) / (logTimes.length - 1 || 1));
  return { mu, sigma: Math.max(0.01, sigma) };
}

export function computeReliability(params: DistributionParams, t: number): number {
  if (t <= 0) return 1;
  switch (params.type) {
    case "weibull":
      return Math.exp(-Math.pow(t / params.eta, params.beta));
    case "exponential":
      return Math.exp(-params.lambda * t);
    case "normal":
      return 1 - normalCDF((t - params.mu) / params.sigma);
    case "lognormal":
      return 1 - normalCDF((Math.log(t) - params.mu) / params.sigma);
  }
}

export function computeFailureRate(params: DistributionParams, t: number): number {
  const dt = 0.001 * t;
  const r1 = computeReliability(params, t);
  const r2 = computeReliability(params, t + dt);
  if (r1 <= 0 || dt <= 0) return 0;
  return (r1 - r2) / (r1 * dt);
}

export function computeMTTF(params: DistributionParams): number {
  switch (params.type) {
    case "weibull":
      return params.eta * gamma(1 + 1 / params.beta);
    case "exponential":
      return 1 / params.lambda;
    case "normal":
      return params.mu;
    case "lognormal":
      return Math.exp(params.mu + params.sigma ** 2 / 2);
  }
}

function gamma(n: number): number {
  if (n < 0.5) return Math.PI / (Math.sin(Math.PI * n) * gamma(1 - n));
  n -= 1;
  let x = 0.99999999999980993;
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  for (let i = 0; i < 8; i++) x += c[i] / (n + i + 1);
  const t = n + 7.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, n + 0.5) * Math.exp(-t) * x;
}

export function computeBLife(params: DistributionParams, pctile: number): number {
  const target = 1 - pctile / 100;
  let lo = 0.001, hi = computeMTTF(params) * 10;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (computeReliability(params, mid) > target) lo = mid;
    else hi = mid;
    if (hi - lo < 0.0001) break;
  }
  return (lo + hi) / 2;
}

export function buildReliabilityCurve(params: DistributionParams, numPoints = 50) {
  const mttf = computeMTTF(params);
  const tMax = mttf * 3;
  const points = [];
  for (let i = 0; i <= numPoints; i++) {
    const t = (i / numPoints) * tMax;
    if (t === 0) continue;
    points.push({
      time: parseFloat(t.toFixed(4)),
      reliability: parseFloat(computeReliability(params, t).toFixed(6)),
      failureRate: parseFloat(computeFailureRate(params, t).toFixed(8)),
    });
  }
  return points;
}

export function buildProbabilityPlot(points: DataPoint[], params: DistributionParams) {
  const failures = points.filter(p => !p.suspended).sort((a, b) => a.time - b.time);
  const n = failures.length;
  return failures.map((f, i) => ({
    time: f.time,
    unreliability: parseFloat((1 - computeReliability(params, f.time)).toFixed(6)),
    medianRank: parseFloat(medianRank(i + 1, n).toFixed(6)),
  }));
}
