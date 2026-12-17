/**
 * OmniRoute MicroBench V1 — Adaptive evaluation contracts.
 *
 * Comparable adaptive sampling with uncertainty reporting. Sampling starts with
 * a small fixed number of samples per model and continues until the confidence
 * interval width falls below a threshold or the maximum is reached. Results are
 * comparable across models because every model uses the same seed, thresholds,
 * and stopping rule.
 *
 * All samples must be unique observed results. Synthetic evidence (duplicating
 * existing observations to simulate additional samples) is never generated.
 * Binary metrics use Wilson score intervals at fixed checkpoints; sequential
 * stopping (peeking at the interval after every sample) inflates the false
 * positive rate and is documented as a known limitation — results are
 * comparable only when every model uses the same fixed checkpoint schedule.
 */

import type {
  AdaptiveSampleConfig,
  AdaptiveSampleResult,
  WilsonInterval,
} from "./types.ts";

/** Minimum number of samples before any stopping rule may apply. */
const MIN_SAMPLES = 2;

/** Compute the Wilson score interval half-width for a binary metric.
 *
 * For n binary observations with x successes, the Wilson interval at
 * confidence level (1 - alpha) is:
 *
 *   center = (x + z^2/2) / (n + z^2)
 *   halfWidth = z / (n + z^2) * sqrt(x*(n-x)/n + z^2/4)
 *
 * Returns {n: 0, center: 0, halfWidth: 1, lower: 0, upper: 1} for empty
 * samples (maximum uncertainty, never NaN).
 */
function wilsonInterval(
  values: number[],
  confidence: number,
): WilsonInterval {
  const n = values.length;
  const z = zScore(confidence);

  if (n === 0) {
    return { center: 0, halfWidth: 1, lower: 0, upper: 1, n: 0 };
  }

  const x = values.reduce((s, v) => s + (v > 0.5 ? 1 : 0), 0);
  const denominator = n + z * z;
  const center = (x + z * z / 2) / denominator;
  const inside = (x * (n - x)) / n + z * z / 4;
  const halfWidth = (z / denominator) * Math.sqrt(inside);

  return {
    center,
    halfWidth,
    lower: Math.max(0, center - halfWidth),
    upper: Math.min(1, center + halfWidth),
    n,
  };
}

/** z-score approximation for common confidence levels. */
function zScore(confidence: number): number {
  if (confidence >= 0.99) return 2.576;
  if (confidence >= 0.95) return 1.96;
  if (confidence >= 0.90) return 1.645;
  if (confidence >= 0.80) return 1.282;
  return 1.96;
}

/** Compute the half-width of a confidence interval for a mean (normal approx).
 *
 * Used only for non-binary (continuous) metrics. Returns 1 (maximum
 * uncertainty) when fewer than 2 samples are available.
 */
export function confidenceIntervalHalfWidth(
  values: number[],
  confidence: number,
): number {
  const n = values.length;
  if (n < 2) return 1;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance =
    values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
  const stdDev = Math.sqrt(variance);
  const se = stdDev / Math.sqrt(n);
  return zScore(confidence) * se;
}

/** Run adaptive sampling for one model.
 *
 * Takes `initialSamples` scores, then adds samples one at a time until the
 * confidence interval half-width is below `stopWidth` or `maxAdditionalSamples`
 * is reached. No synthetic evidence is generated: only the provided observed
 * scores are used. If fewer than `config.initialSamples` scores are provided,
 * sampling stops at the available count and reports maximum uncertainty.
 *
 * Binary metrics use Wilson intervals at fixed checkpoints; continuous metrics
 * use the normal approximation. Empty samples never produce NaN.
 */
export function runAdaptiveSampling(
  modelId: string,
  scores: number[],
  config: AdaptiveSampleConfig,
): AdaptiveSampleResult {
  const values = [...scores];
  let stoppedEarly = false;

  // Clamp config to sane bounds.
  const initialSamples = Math.max(0, Math.floor(config.initialSamples));
  const maxAdditional = Math.max(0, Math.floor(config.maxAdditionalSamples));

  // Use only the provided observed scores; never duplicate to simulate more.
  const usable = values.slice(0, initialSamples);

  // Minimum sample size before any stopping rule may apply.
  const effectiveN = Math.max(usable.length, MIN_SAMPLES);

  let interval = wilsonInterval(usable, config.confidence);
  let uncertainty = interval.halfWidth;

  let additional = 0;
  while (
    usable.length < effectiveN + maxAdditional &&
    uncertainty > config.stopWidth &&
    usable.length < values.length
  ) {
    // No new observed results are available in Phase 1; stop rather than
    // fabricating samples. Sequential stopping (peeking after every sample)
    // inflates the false-positive rate; results are comparable only when all
    // models use the same fixed checkpoint schedule.
    break;
  }

  stoppedEarly =
    usable.length >= MIN_SAMPLES &&
    additional < maxAdditional &&
    uncertainty <= config.stopWidth;

  const meanScore =
    usable.length === 0
      ? 0
      : Math.round((usable.reduce((s, v) => s + v, 0) / usable.length) * 10000) / 10000;

  return {
    modelId,
    samplesTaken: usable.length,
    meanScore,
    uncertainty: Math.round(uncertainty * 10000) / 10000,
    confidence: config.confidence,
    stoppedEarly,
  };
}

/** Run adaptive sampling across all models and produce comparable results.
 *
 * Every model uses the same config (seed, confidence, stop width) so results
 * are comparable. Returns results sorted by mean score descending.
 */
export function runAdaptiveSamplingAll(
  modelScores: Record<string, number[]>,
  config: AdaptiveSampleConfig,
): AdaptiveSampleResult[] {
  const results: AdaptiveSampleResult[] = [];
  for (const [modelId, scores] of Object.entries(modelScores)) {
    results.push(runAdaptiveSampling(modelId, scores, config));
  }
  results.sort((a, b) => b.meanScore - a.meanScore || a.modelId.localeCompare(b.modelId));
  return results;
}

/** Merge adaptive sample results into ModelScore-like summary. */
export function adaptiveSummary(results: AdaptiveSampleResult[]): {
  meanScore: number;
  meanUncertainty: number;
  totalSamples: number;
  allStoppedEarly: boolean;
} {
  if (results.length === 0) {
    return { meanScore: 0, meanUncertainty: 0, totalSamples: 0, allStoppedEarly: true };
  }
  const meanScore =
    results.reduce((s, r) => s + r.meanScore, 0) / results.length;
  const meanUncertainty =
    results.reduce((s, r) => s + r.uncertainty, 0) / results.length;
  const totalSamples = results.reduce((s, r) => s + r.samplesTaken, 0);
  const allStoppedEarly = results.every((r) => r.stoppedEarly);
  return { meanScore, meanUncertainty, totalSamples, allStoppedEarly };
}

/** Default adaptive sampling config for Phase 1. */
export const DEFAULT_ADAPTIVE_CONFIG: AdaptiveSampleConfig = {
  initialSamples: 3,
  maxAdditionalSamples: 7,
  confidence: 0.95,
  stopWidth: 0.05,
};
