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
    semanticStatus: "correct",
    transportStatus: "ok",
    usageStatus: "reported",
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
    assert.deepEqual(
      a.map((e) => e.id),
      b.map((e) => e.id)
    );
  });

  it("larger profile selects at least as many exercises", () => {
    const nano = selectExercisesForProfile(MICROBENCH_PROFILES.nano, "s");
    const extended = selectExercisesForProfile(MICROBENCH_PROFILES.extended, "s");
    assert.ok(extended.length >= nano.length);
  });
});
describe("answer validators", () => {
  const ex = {
    id: "mb-math-001",
    task: "math",
    prompt: "p",
    expected: "386",
    allowAbstention: false,
    difficulty: "easy" as const,
    parameterized: null,
    seedVariant: "v",
    approxTokens: 5,
  };
  it("ExactMatch: different answer is classified wrong", () => {
    const w = new ExactMatchValidator().validate("999", "386", ex);
    assert.equal(w.outcome, "wrong");
    assert.ok(w.detail.includes("386"));
  });
});

// Additional tests for scoring and ranking
describe("model scoring and ranking", () => {
  it("computes composite score with mixed outcomes", () => {
    const mixed = [
      result({ outcome: "correct" }),
      result({ outcome: "fabricated", semanticStatus: "fabricated" }),
      result({ outcome: "transport_failure", transportStatus: "transport_failure" }),
      result({
        outcome: "missing_usage",
        usageStatus: "missing",
        usageMissing: true,
        inputTokens: null,
        outputTokens: null,
        ttftMs: null,
        outputTokensPerSec: null,
        totalLatencyMs: null,
        latencyMs: 0,
        answer: "",
      }),
    ];
    const score = computeModelScore("gpt-4o-mini", "openai", mixed, DEFAULT_SPEED_THRESHOLDS);
    // composite should be within [0,1]
    assert.ok(score.composite >= 0 && score.composite <= 1);
    assert.equal(score.outcomes.correct, 1);
    assert.equal(score.outcomes.fabricated, 1);
    assert.equal(score.outcomes.transport_failure, 1);
    assert.equal(score.outcomes.missing_usage, 1);
  });

  it("ranks models by composite then power", () => {
    // Offline fixtures: two distinct seeds for each model; never a repeated observation.
    const observations = (modelId: string, correct: boolean) =>
      ["seed-1", "seed-2"].map((seed) => {
        const base = result({});
        return result({
          modelId,
          providerId: "prov",
          outcome: correct ? "correct" : "wrong",
          semanticStatus: correct ? "correct" : "wrong",
          transportStatus: "ok",
          usageStatus: "reported",
          answer: correct ? "386" : "999",
          conditions: { ...base.conditions, seed, providerId: "prov", modelId },
        });
      });
    const r1 = computeModelScore(
      "modelA",
      "prov",
      observations("modelA", true),
      DEFAULT_SPEED_THRESHOLDS
    );
    const r2 = computeModelScore(
      "modelB",
      "prov",
      observations("modelB", false),
      DEFAULT_SPEED_THRESHOLDS
    );
    assert.ok(r1.composite !== null && r2.composite !== null);
    assert.ok(r1.composite > r2.composite);
    assert.equal(r1.power, 1);
    assert.equal(r2.power, 0);
    assert.equal(rankModels([r2, r1])[0].modelId, "modelA");
    // Unit test of the power tie-breaker, not a measured composite.
    assert.equal(rankModels([{ ...r2, composite: r1.composite }, r1])[0].modelId, "modelA");
  });
});
