import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  reserveBudget,
  DEFAULT_BUDGET_USD as _DEFAULT_BUDGET_USD,
  DEFAULT_KNOWN_MODELS,
  DEFAULT_KNOWN_PROVIDERS,
  TransportFailureValidator,
  ContainsValidator,
  MICROBENCH_PROFILES,
  selectExercisesForProfile,
} from "../../../open-sse/services/microbench/index.ts";

/** Helper to create a minimal ExerciseResult for scoring tests */
function _dummyResult(
  overrides: Partial<import("../../../open-sse/services/microbench/index.ts").ExerciseResult> = {}
): import("../../../open-sse/services/microbench/index.ts").ExerciseResult {
  return {
    exerciseId: "mb-math-001",
    modelId: "gpt-4o-mini",
    providerId: "openai",
    outcome: "correct",
    semanticStatus: "correct",
    transportStatus: "ok",
    usageStatus: "reported",
    answer: "42",
    detail: "ok",
    latencyMs: 10,
    ttftMs: 5,
    outputTokensPerSec: 20,
    totalLatencyMs: 15,
    inputTokens: 5,
    outputTokens: 2,
    usageMissing: false,
    conditions: {
      seed: "seed",
      speedThresholdVersion: "v1-2026-12",
      providerId: "openai",
      modelId: "gpt-4o-mini",
      timingSource: "performance.now",
      cacheReused: false,
      retries: 0,
      measuredAt: new Date().toISOString(),
    },
    streamTiming: null,
    ...overrides,
  };
}

describe("mock based edge cases", () => {
  it("budget exhaustion returns exhausted decision", () => {
    // Explicit fixture prices ensure exhaustion is not caused by unknown pricing.
    const reservation = reserveBudget(
      "openai",
      "gpt-4o-mini",
      MICROBENCH_PROFILES.nano,
      DEFAULT_KNOWN_PROVIDERS,
      DEFAULT_KNOWN_MODELS,
      0.0000005, // below the explicit offline fixture cost
      { inputUsdPer1M: 0.15, outputUsdPer1M: 0.6 }
    );
    assert.equal(reservation.decision, "exhausted");
  });

  it("transport failure validator classifies empty answer", () => {
    const v = new TransportFailureValidator();
    const res = v.validate("", "ignored", {
      id: "",
      task: "",
      prompt: "",
      expected: "",
      allowAbstention: false,
      difficulty: "easy" as const,
      parameterized: null,
      seedVariant: "",
      approxTokens: 0,
    });
    assert.equal(res.outcome, "transport_failure");
  });

  it("contains validator flags wrong answer", () => {
    const v = new ContainsValidator();
    const ex = {
      id: "ex",
      task: "t",
      prompt: "p",
      expected: "hello",
      allowAbstention: false,
      difficulty: "easy" as const,
      parameterized: null,
      seedVariant: "",
      approxTokens: 0,
    };
    const res = v.validate("goodbye", "hello", ex);
    assert.equal(res.outcome, "wrong");
  });

  it("exercise selection is deterministic across seeds", () => {
    const a = selectExercisesForProfile(MICROBENCH_PROFILES.micro, "seed-xyz");
    const b = selectExercisesForProfile(MICROBENCH_PROFILES.micro, "seed-xyz");
    assert.deepEqual(
      a.map((e) => e.id),
      b.map((e) => e.id)
    );
  });
});
