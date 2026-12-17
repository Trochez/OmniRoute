import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ExactMatchValidator,
  selectExercisesForProfile,
  computeModelScore,
  rankModels,
  MICROBENCH_PROFILES,
  DEFAULT_SPEED_THRESHOLDS,
  type ExerciseResult,
} from "../../../open-sse/services/microbench/index.ts";
function cond(seed: string, providerId: string, modelId: string) {
  return {
    seed,
    speedThresholdVersion: "v1-2026-12",
    providerId,
    modelId,
    timingSource: "performance.now",
    cacheReused: false,
    retries: 0,
    measuredAt: "2026-12-16T00:00:00.000Z",
  };
}
function result(o: Partial<ExerciseResult>): ExerciseResult {
  return {
    exerciseId: "mb-math-001",
    modelId: "gpt-4o-mini",
    providerId: "openai",
    outcome: "correct",
    answer: "386",
    detail: "exact match",
    latencyMs: 100,
    ttftMs: 50,
    outputTokensPerSec: 30,
    totalLatencyMs: 120,
    inputTokens: 10,
    outputTokens: 5,
    usageMissing: false,
    conditions: cond("seed-1", "openai", "gpt-4o-mini"),
    streamTiming: null,
    ...o,
  };
}
describe("seeded reproducible exercise selection", () => {
  it("same seed + profile selects the same exercise sequence", () => {
    const a = selectExercisesForProfile(MICROBENCH_PROFILES.nano, "seed-42");
    const b = selectExercisesForProfile(MICROBENCH_PROFILES.nano, "seed-42");
    assert.deepEqual(a.map((e) => e.id), b.map((e) => e.id));
  });

  it("larger profile selects at least as many exercises", () => {
    const nano = selectExercisesForProfile(MICROBENCH_PROFILES.nano, "s");
    const extended = selectExercisesForProfile(MICROBENCH_PROFILES.extended, "s");
    assert.ok(extended.length >= nano.length);
  });
});
describe("answer validators", () => {
  const ex = { id: "mb-math-001", task: "math", prompt: "p", expected: "386", allowAbstention: false, seedVariant: "v", approxTokens: 5 };
  it("ExactMatch: different answer is classified wrong", () => {
    const w = new ExactMatchValidator().validate("999", "386", ex);
    assert.equal(w.outcome, "wrong");
    assert.ok(w.detail.includes("386"));
  });
});

// Additional tests for scoring and ranking
describe('model scoring and ranking', () => {
  it('computes composite score with mixed outcomes', () => {
    const mixed = [
      result({ outcome: 'correct' }),
      result({ outcome: 'fabricated' }),
      result({ outcome: 'transport_failure' }),
      result({ outcome: 'missing_usage', usageMissing: true, inputTokens: null, outputTokens: null, ttftMs: null, outputTokensPerSec: null, totalLatencyMs: null, latencyMs: 0, answer: '' }),
    ];
    const score = computeModelScore('gpt-4o-mini', 'openai', mixed, DEFAULT_SPEED_THRESHOLDS);
    // composite should be within [0,1]
    assert.ok(score.composite >= 0 && score.composite <= 1);
    assert.equal(score.outcomes.correct, 1);
    assert.equal(score.outcomes.fabricated, 1);
    assert.equal(score.outcomes.transport_failure, 1);
    assert.equal(score.outcomes.missing_usage, 1);
  });

  it('ranks models by composite then power', () => {
    const r1 = computeModelScore('modelA', 'prov', [result({ outcome: 'correct' })], DEFAULT_SPEED_THRESHOLDS);
    const r2 = computeModelScore('modelB', 'prov', [result({ outcome: 'wrong' })], DEFAULT_SPEED_THRESHOLDS);
    const ranked = rankModels([r2, r1]);
    assert.equal(ranked[0].modelId, 'modelA');
  });
});
