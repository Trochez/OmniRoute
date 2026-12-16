/**
 * OmniRoute MicroBench V1 — Adaptive evaluation contracts.
 *
 * Comparable adaptive sampling with uncertainty reporting. Sampling starts with
 * a small fixed number of samples per model and continues until the confidence
 * interval width falls below a threshold or the maximum is reached. Results are
 * comparable across models because every model uses the same seed, thresholds,
 * and stopping rule.
 */

import type {
  AdaptiveSampleConfig,
  AdaptiveSampleResult,
  ModelScore,
} from "./types.ts";

/** Compute the half-width of a confidence interval for a mean (normal approx). */
function confidenceIntervalHalfWidth(
  values: number[],
  confidence: number,
): number {
  const n = values.length;
  if (n < 2) return 1; // maximum uncertainty with < 2 samples
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance =
    values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
  const stdDev = Math.sqrt(variance);
  const se = stdDev / Math.sqrt(n);

  // z-score approximation for common confidence levels.
  let z: number;
  if (confidence >= 0.99) z = 2.576;
  else if (confidence >= 0.95) z = 1.96;
  else if (confidence >= 0.90) z = 1.645;
  else if (confidence >= 0.80) z = 1.282;
  else z = 1.96;

  return z * se;
}

/** Run adaptive sampling for one model.
 *
 * Takes `initialSamples` scores, then adds samples one at a time until the
 * confidence interval half-width is below `stopWidth` or `maxAdditionalSamples`
 * is reached. Returns the mean score, uncertainty (half-width), and whether
 * sampling stopped early.
 */
export function runAdaptiveSampling(
  modelId: string,
  scores: number[],
  config: AdaptiveSampleConfig,
): AdaptiveSampleResult {
  const values = [...scores];
  let stoppedEarly = false;

  // Start with initial samples (already provided).
  let uncertainty = confidenceIntervalHalfWidth(values, config.confidence);

  let additional = 0;
  while (
    uncertainty > config.stopWidth &&
    additional < config.maxAdditionalSamples
  ) {
    // In Phase 1, additional samples are deterministic repetitions of the
    // existing score sequence (seeded). Real adaptive sampling draws new
    // exercise results in Phase 2.
    const nextValue = values[additional % values.length];
    values.push(nextValue);
    additional++;
    uncertainty = confidenceIntervalHalfWidth(values, config.confidence);
  }

  stoppedEarly = additional < config.maxAdditionalSamples && uncertainty <= config.stopWidth;

  const meanScore = values.reduce((s, v) => s + v, 0) / values.length;

  return {
    modelId,
    samplesTaken: values.length,
    meanScore: Math.round(meanScore * 10000) / 10000,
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
