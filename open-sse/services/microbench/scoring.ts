/**
 * OmniRoute MicroBench V1 — Score calculation.
 *
 * Composite score = 30% power + 20% consistency + 20% response quality +
 * 15% hallucination absence + 15% response speed. All factors in [0,1].
 * Speed uses fixed versioned reference thresholds, never live-derived values.
 */

import type {
  ExerciseOutcome,
  ModelScore,
  MICROBENCH_V1_WEIGHTS,
  SpeedReferenceThresholds,
} from "./types.ts";

export { MICROBENCH_V1_WEIGHTS } from "./types.ts";

/** Compute a single factor in [0,1], clamping defensively. */
function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

/** Power: share of correct outcomes among scorable exercises. */
function computePower(results: ExerciseResult[]): number {
  const scorable = results.filter((r) => r.outcome !== "transport_failure");
  if (scorable.length === 0) return 0;
  const correct = scorable.filter((r) => r.outcome === "correct").length;
  return correct / scorable.length;
}

/** Consistency: agreement of outcomes across repeated seeds for the same model.
 *
 * For Phase 1, consistency is measured as the share of exercises whose outcome
 * matches the modal outcome for that exercise across the model's runs. A model
 * that always gives the same outcome scores 1; a model that flip-flops scores 0.
 */
function computeConsistency(results: ExerciseResult[]): number {
  if (results.length === 0) return 0;
  // Group by exerciseId, compute modal outcome share.
  const byExercise = new Map<string, ExerciseResult[]>();
  for (const r of results) {
    const arr = byExercise.get(r.exerciseId) ?? [];
    arr.push(r);
    byExercise.set(r.exerciseId, arr);
  }

  let totalAgreement = 0;
  let totalCases = 0;
  for (const [, group] of byExercise) {
    const counts = new Map<ExerciseOutcome, number>();
    for (const r of group) {
      counts.set(r.outcome, (counts.get(r.outcome) ?? 0) + 1);
    }
    const modal = Math.max(...counts.values());
    totalAgreement += modal;
    totalCases += group.length;
  }
  return totalCases > 0 ? totalAgreement / totalCases : 0;
}

/** Response quality: share of correct + abstention (acceptable) outcomes. */
function computeResponseQuality(results: ExerciseResult[]): number {
  if (results.length === 0) return 0;
  const acceptable = results.filter(
    (r) => r.outcome === "correct" || r.outcome === "abstention",
  ).length;
  return acceptable / results.length;
}

/** Hallucination absence: 1 - fabricated rate among substantive answers. */
function computeHallucinationAbsence(results: ExerciseResult[]): number {
  const substantive = results.filter(
    (r) => r.outcome !== "transport_failure" && r.outcome !== "missing_usage",
  );
  if (substantive.length === 0) return 1;
  const fabricated = substantive.filter((r) => r.outcome === "fabricated").length;
  return 1 - fabricated / substantive.length;
}

/** Response speed: against fixed reference thresholds. */
function computeResponseSpeed(
  results: ExerciseResult[],
  thresholds: SpeedReferenceThresholds,
): number {
  if (results.length === 0) return 0;

  let scoreSum = 0;
  let count = 0;
  for (const r of results) {
    if (r.outcome === "transport_failure") continue; // cannot measure speed
    count++;

    // TTFT component: 1 if within threshold, linear decay to 0 at 2x threshold.
    let ttftScore = 1;
    if (r.ttftMs !== null) {
      if (r.ttftMs <= thresholds.ttftMs) ttftScore = 1;
      else if (r.ttftMs >= thresholds.ttftMs * 2) ttftScore = 0;
      else ttftScore = 1 - (r.ttftMs - thresholds.ttftMs) / thresholds.ttftMs;
    }

    // Output tokens/sec component.
    let tpsScore = 1;
    if (r.outputTokensPerSec !== null) {
      if (r.outputTokensPerSec >= thresholds.outputTokensPerSec) tpsScore = 1;
      else if (r.outputTokensPerSec <= thresholds.outputTokensPerSec / 2) tpsScore = 0;
      else tpsScore = (r.outputTokensPerSec - thresholds.outputTokensPerSec / 2) / (thresholds.outputTokensPerSec / 2);
    }

    // Total latency component.
    let totalScore = 1;
    if (r.totalLatencyMs <= thresholds.totalLatencyMs) totalScore = 1;
    else if (r.totalLatencyMs >= thresholds.totalLatencyMs * 2) totalScore = 0;
    else totalScore = 1 - (r.totalLatencyMs - thresholds.totalLatencyMs) / thresholds.totalLatencyMs;

    scoreSum += (ttftScore + tpsScore + totalScore) / 3;
  }

  if (count === 0) return 0;
  return clamp01(scoreSum / count);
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
  const responseQuality = computeResponseQuality(results);
  const hallucinationAbsence = computeHallucinationAbsence(results);
  const responseSpeed = computeResponseSpeed(results, thresholds);

  const composite =
    MICROBENCH_V1_WEIGHTS.power * power +
    MICROBENCH_V1_WEIGHTS.consistency * consistency +
    MICROBENCH_V1_WEIGHTS.responseQuality * responseQuality +
    MICROBENCH_V1_WEIGHTS.hallucinationAbsence * hallucinationAbsence +
    MICROBENCH_V1_WEIGHTS.responseSpeed * responseSpeed;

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
    composite: clamp01(composite),
    power: clamp01(power),
    consistency: clamp01(consistency),
    responseQuality: clamp01(responseQuality),
    hallucinationAbsence: clamp01(hallucinationAbsence),
    responseSpeed: clamp01(responseSpeed),
    outcomes,
    exercisesRun: results.length,
    exercisesMissingUsage,
    avgLatencyMs,
    avgTtftMs,
    avgOutputTokensPerSec,
    totalInputTokens,
    totalOutputTokens,
  };
}

/** Rank models by composite score (descending), then by power (descending). */
export function rankModels(scores: ModelScore[]): ModelScore[] {
  return [...scores].sort((a, b) => {
    if (b.composite !== a.composite) return b.composite - a.composite;
    if (b.power !== a.power) return b.power - a.power;
    return a.modelId.localeCompare(b.modelId);
  });
}
