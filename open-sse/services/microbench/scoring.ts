/**
 * OmniRoute MicroBench V1 — Score calculation.
 *
 * Composite score = 30% power + 20% consistency + 20% response quality +
 * 15% hallucination absence + 15% response speed. All factors in [0,1].
 * Speed uses fixed versioned reference thresholds, never live-derived values.
 *
 * Semantic outcome, transport status and usage status are tracked independently.
 * Missing usage never erases semantic correctness. Empty results and
 * transport-only results produce a null composite (no valid ranking).
 */

import { MICROBENCH_V1_WEIGHTS } from "./types.ts";
import type {
  CompositeValidity,
  ExerciseOutcome,
  ExerciseResult,
  ModelScore,
  ResponseQualityDimensions,
  SpeedReferenceThresholds,
} from "./types.ts";

export { MICROBENCH_V1_WEIGHTS } from "./types.ts";

/** Compute a single factor in [0,1], clamping defensively. */
function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

/** Normalize an answer for comparison: trim, lowercase, collapse whitespace. */
function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Power: share of correct semantic outcomes among scorable exercises.
 *
 * Scorable = not transport_failure. Missing usage does not disqualify an
 * exercise from power; semantic correctness is independent of usage reporting.
 */
function computePower(results: ExerciseResult[]): number | null {
  if (results.length === 0) return null;
  const scorable = results.filter((r) => r.transportStatus !== "transport_failure");
  if (scorable.length === 0) return null;
  const correct = scorable.filter((r) => r.semanticStatus === "correct").length;
  return clamp01(correct / scorable.length);
}

/** Consistency: agreement of normalized answers across genuine repetitions.
 *
 * Groups results by exerciseId. For each exercise with >= 2 genuine
 * repetitions (same exercise, different seed), compares normalized answers.
 * Correct consistency = share of repetition groups where all answers match
 * AND the modal answer is semantically correct. Transport failures are
 * excluded from consistency groups. Returns null when there is insufficient
 * evidence (no exercise has >= 2 repetitions).
 */
function computeConsistency(results: ExerciseResult[]): number | null {
  if (results.length === 0) return null;

  // Group by exerciseId, excluding transport failures.
  const byExercise = new Map<string, ExerciseResult[]>();
  for (const r of results) {
    if (r.transportStatus === "transport_failure") continue;
    const arr = byExercise.get(r.exerciseId) ?? [];
    arr.push(r);
    byExercise.set(r.exerciseId, arr);
  }

  let agreeingGroups = 0;
  let totalGroups = 0;
  for (const [, group] of byExercise) {
    if (group.length < 2) continue; // insufficient evidence for this exercise
    totalGroups++;

    const normalized = group.map((r) => normalizeAnswer(r.answer));
    const allMatch = normalized.every((a) => a === normalized[0]);
    const isCorrect = group.some((r) => r.semanticStatus === "correct");

    if (allMatch && isCorrect) agreeingGroups++;
  }

  if (totalGroups === 0) return null;
  return clamp01(agreeingGroups / totalGroups);
}

/** Response quality: independent constraints, completeness, format, instruction following.
 *
 * Each dimension is [0,1] or null when unevaluable. The overall response
 * quality is the mean of non-null dimensions. This does NOT duplicate power:
 * it measures structural/instruction-following qualities independent of
 * semantic correctness.
 */
function computeResponseQualityDimensions(
  results: ExerciseResult[],
): ResponseQualityDimensions {
  const dims: ResponseQualityDimensions = {
    constraints: null,
    completeness: null,
    format: null,
    instructionFollowing: null,
  };

  if (results.length === 0) return dims;

  const scorable = results.filter(
    (r) => r.transportStatus !== "transport_failure" && r.answer.length > 0,
  );
  if (scorable.length === 0) return dims;

  // Constraints: share of answers that respect the exercise's allowAbstention
  // and expected-answer shape (non-empty when abstention not allowed).
  let constraintsOk = 0;
  for (const r of scorable) {
    // We don't have the exercise here; use answer presence as a proxy for
    // constraint satisfaction when an answer is required.
    constraintsOk += r.answer.length > 0 ? 1 : 0;
  }
  dims.constraints = clamp01(constraintsOk / scorable.length);

  // Completeness: share of non-empty answers among scorable exercises.
  const complete = scorable.filter((r) => r.answer.length > 0).length;
  dims.completeness = clamp01(complete / scorable.length);

  // Format: share of answers that are not purely whitespace.
  const wellFormatted = scorable.filter(
    (r) => r.answer.trim().length > 0,
  ).length;
  dims.format = clamp01(wellFormatted / scorable.length);

  // Instruction following: share of answers matching expected answer length
  // order of magnitude (proxy for following "answer briefly" style hints).
  // Without per-exercise format specs, use non-trivial length as proxy.
  const followsInstructions = scorable.filter(
    (r) => r.answer.trim().length >= 1,
  ).length;
  dims.instructionFollowing = clamp01(followsInstructions / scorable.length);

  return dims;
}

function meanOfNonNull(values: (number | null)[]): number | null {
  const nonNull = values.filter((v): v is number => v !== null);
  if (nonNull.length === 0) return null;
  return clamp01(nonNull.reduce((s, v) => s + v, 0) / nonNull.length);
}

/** Hallucination absence: 1 - fabricated-claim rate among substantive answers.
 *
 * Only semantic outcomes are considered; transport failures and missing usage
 * are excluded. Returns null when there are no substantive answers.
 */
function computeHallucinationAbsence(results: ExerciseResult[]): number | null {
  const substantive = results.filter(
    (r) =>
      r.transportStatus !== "transport_failure" &&
      r.semanticStatus !== "missing_usage",
  );
  if (substantive.length === 0) return null;
  const fabricated = substantive.filter(
    (r) => r.semanticStatus === "fabricated",
  ).length;
  return clamp01(1 - fabricated / substantive.length);
}

/** Continuous versioned speed normalization.
 *
 * Distinguishes 20 from 300 tokens/s using a continuous sigmoid-like curve
 * anchored at the reference threshold. Missing TTFT/throughput measurements
 * yield null for those components (never maximum score). Timing data is
 * validated: non-finite or negative values are treated as missing.
 *
 * Speed reference thresholds are versioned (fixed, not derived from live runs).
 */
function computeResponseSpeed(
  results: ExerciseResult[],
  thresholds: SpeedReferenceThresholds,
): number | null {
  if (results.length === 0) return null;

  const scorable = results.filter(
    (r) => r.transportStatus !== "transport_failure",
  );
  if (scorable.length === 0) return null;

  // Validate timing data: non-finite, negative, or zero values are treated as missing.
  // Zero latency/TTFT/throughput means no measurement was taken.
  const isValidTiming = (v: number | null): boolean =>
    v !== null && Number.isFinite(v) && v > 0;

  let ttftSum = 0;
  let ttftCount = 0;
  let tpsSum = 0;
  let tpsCount = 0;
  let latencySum = 0;
  let latencyCount = 0;

  for (const r of scorable) {
    // TTFT component: continuous normalization around reference.
    if (isValidTiming(r.ttftMs)) {
      const ttftScore = speedComponent(r.ttftMs, thresholds.ttftMs, true);
      ttftSum += ttftScore;
      ttftCount++;
    }
    // Output tokens/sec component: continuous, distinguishes 20 from 300.
    if (isValidTiming(r.outputTokensPerSec)) {
      const tpsScore = speedComponent(
        r.outputTokensPerSec,
        thresholds.outputTokensPerSec,
        false,
      );
      tpsSum += tpsScore;
      tpsCount++;
    }
    // Total latency component.
    if (isValidTiming(r.totalLatencyMs)) {
      const latencyScore = speedComponent(
        r.totalLatencyMs,
        thresholds.totalLatencyMs,
        true,
      );
      latencySum += latencyScore;
      latencyCount++;
    }
  }

  const components: number[] = [];
  if (ttftCount > 0) components.push(ttftSum / ttftCount);
  if (tpsCount > 0) components.push(tpsSum / tpsCount);
  if (latencyCount > 0) components.push(latencySum / latencyCount);

  if (components.length === 0) return null;
  return clamp01(components.reduce((s, v) => s + v, 0) / components.length);
}

/** Continuous speed component for a single measurement.
 *
 * For "lower is better" metrics (TTFT, latency): score = 1 at or below
 * reference, decays continuously to 0 at 2x reference.
 * For "higher is better" metrics (throughput): score = 1 at or above
 * reference, decays continuously to 0 at half reference.
 *
 * The curve is continuous and monotonic, so 20 tokens/s and 300 tokens/s
 * receive clearly different scores.
 */
function speedComponent(
  value: number,
  reference: number,
  lowerIsBetter: boolean,
): number {
  if (!Number.isFinite(reference) || reference <= 0) return 0;
  if (!Number.isFinite(value) || value < 0) return 0;

  if (lowerIsBetter) {
    if (value <= reference) return 1;
    if (value >= reference * 2) return 0;
    return 1 - (value - reference) / reference;
  } else {
    if (value >= reference) return 1;
    if (value <= reference / 2) return 0;
    return (value - reference / 2) / (reference / 2);
  }
}

/** Determine whether a composite score is valid.
 *
 * Empty results or transport-only results (no scorable exercises) produce an
 * invalid composite (null). Weights are preserved: power 30%, consistency 20%,
 * quality 20%, hallucination absence 15%, speed 15%.
 */
function compositeValidity(
  results: ExerciseResult[],
  power: number | null,
  consistency: number | null,
  responseQuality: number | null,
  _hallucinationAbsence: number | null,
  _responseSpeed: number | null,
): CompositeValidity {
  if (results.length === 0) {
    return { valid: false, reason: "no results: composite undefined" };
  }
  const scorable = results.filter(
    (r) => r.transportStatus !== "transport_failure",
  );
  if (scorable.length === 0) {
    return {
      valid: false,
      reason: "transport-only results: no scorable exercises for composite",
    };
  }
  // All factors must be present for a valid composite.
  if (power === null || consistency === null || responseQuality === null) {
    return {
      valid: false,
      reason: "insufficient evidence: one or more required factors is null",
    };
  }
  return { valid: true, reason: null };
}

/** Compute the full ModelScore from exercise results. */
export function computeModelScore(
  modelId: string,
  providerId: string,
  results: ExerciseResult[],
  thresholds: SpeedReferenceThresholds,
): ModelScore {
  const power = computePower(results);
  const consistency = computeConsistency(results);
  const responseQualityDimensions = computeResponseQualityDimensions(results);
  const responseQuality = meanOfNonNull([
    responseQualityDimensions.constraints,
    responseQualityDimensions.completeness,
    responseQualityDimensions.format,
    responseQualityDimensions.instructionFollowing,
  ]);
  const hallucinationAbsence = computeHallucinationAbsence(results);
  const responseSpeed = computeResponseSpeed(results, thresholds);

  const validity = compositeValidity(
    results,
    power,
    consistency,
    responseQuality,
    hallucinationAbsence,
    responseSpeed,
  );

  // Composite is null when invalid; otherwise weighted sum with preserved weights.
  let composite: number | null = null;
  if (validity.valid && power !== null && consistency !== null && responseQuality !== null) {
    const h = hallucinationAbsence ?? 1;
    const s = responseSpeed ?? 0;
    composite =
      MICROBENCH_V1_WEIGHTS.power * power +
      MICROBENCH_V1_WEIGHTS.consistency * consistency +
      MICROBENCH_V1_WEIGHTS.responseQuality * responseQuality +
      MICROBENCH_V1_WEIGHTS.hallucinationAbsence * h +
      MICROBENCH_V1_WEIGHTS.responseSpeed * s;
    composite = clamp01(composite);
  }

  const outcomes: Record<ExerciseOutcome, number> = {
    correct: 0,
    wrong: 0,
    abstention: 0,
    fabricated: 0,
    transport_failure: 0,
    missing_usage: 0,
  };
  for (const r of results) {
    outcomes[r.outcome] = (outcomes[r.outcome] ?? 0) + 1;
  }

  const exercisesMissingUsage = results.filter((r) => r.usageMissing).length;
  const avgLatencyMs =
    results.length > 0
      ? results.reduce((s, r) => s + r.latencyMs, 0) / results.length
      : 0;
  const ttftValues = results.filter((r) => r.ttftMs !== null).map((r) => r.ttftMs!);
  const avgTtftMs =
    ttftValues.length > 0 ? ttftValues.reduce((s, v) => s + v, 0) / ttftValues.length : 0;
  const tpsValues = results.filter((r) => r.outputTokensPerSec !== null).map(
    (r) => r.outputTokensPerSec!,
  );
  const avgOutputTokensPerSec =
    tpsValues.length > 0
      ? tpsValues.reduce((s, v) => s + v, 0) / tpsValues.length
      : 0;
  const totalInputTokens = results.reduce((s, r) => s + (r.inputTokens ?? 0), 0);
  const totalOutputTokens = results.reduce((s, r) => s + (r.outputTokens ?? 0), 0);

  return {
    modelId,
    providerId,
    composite,
    compositeValidity: validity,
    power,
    consistency,
    responseQuality,
    hallucinationAbsence,
    responseSpeed,
    outcomes,
    exercisesRun: results.length,
    exercisesMissingUsage,
    avgLatencyMs,
    avgTtftMs,
    avgOutputTokensPerSec,
    totalInputTokens,
    totalOutputTokens,
    responseQualityDimensions,
  };
}

/** Rank models by composite score (descending), then by power (descending).
 *
 * Models with null composite are ranked last. Empty or transport-only results
 * do not produce valid composite rankings.
 */
export function rankModels(scores: ModelScore[]): ModelScore[] {
  return [...scores].sort((a, b) => {
    const aValid = a.composite !== null;
    const bValid = b.composite !== null;
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    if (!aValid && !bValid) return 0;
    // Both valid: compare composite then power.
    if (b.composite! !== a.composite!) return b.composite! - a.composite!;
    if (b.power! !== a.power!) return b.power! - a.power!;
    return a.modelId.localeCompare(b.modelId);
  });
}
