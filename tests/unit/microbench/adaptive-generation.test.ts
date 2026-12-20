import { test } from "node:test";
import assert from "node:assert/strict";
import { generationBudget, startRun, advance, nextTask } from "../../../open-sse/services/microbench/session.ts";
import { MeasurementFailure } from "../../../open-sse/services/microbench/telemetry.ts";
const target = { provider: "nvidia", modelId: "fixture", connectionId: "fixture", price: { input: 0, output: 0, cached: 0, source: "fixture" } };
const plan = { profile: "nano" as const, seed: "adaptive-test", budgetUsd: 0.05, tokenBudget: 2000, targets: [target], stream: false, adaptiveGeneration: true };
test("adaptive bounds and fallback", () => {
  assert.deepEqual(generationBudget("abc", 1000, false), { outputLimit: 256, reservationSize: 291 });
  assert.deepEqual(generationBudget("abc", 1000, true), { outputLimit: 512, reservationSize: 547 });
  assert.deepEqual(generationBudget("abc", 256, true), { outputLimit: 128, reservationSize: 256 });
  assert.equal(generationBudget("abc", 255, false), null);
});
test("legacy limit stays 64", () => { assert.equal(nextTask(startRun({...plan, adaptiveGeneration: false}))?.outputLimit, 64); });
test("settled truncation advances without sample or duplicate", async () => {
  const run = startRun(plan); const first = nextTask(run)!;
  await advance(run, () => {}, async (_t, _e, _stream, _signal, limit) => {
    assert.equal(limit, first.outputLimit);
    assert.equal(run.ledger.entries[0].reservedTokens, first.reservationSize);
    throw new MeasurementFailure("incomplete", { input: 20, output: 128, cached: 0 });
  }, new AbortController().signal);
  assert.equal(run.state, "ready"); assert.equal(run.samples.length, 0);
  assert.equal(run.ledger.totalActualTokens, 148); assert.equal(run.ledger.entries[0].settled, true);
  const next = nextTask(run)!; assert.notEqual(next.exercise.id, first.exercise.id); assert.equal(next.outputLimit, 512);
});
test("unknown usage remains blocked", async () => {
  const run = startRun(plan);
  await advance(run, () => {}, async () => { throw new MeasurementFailure("incomplete", null); }, new AbortController().signal);
  assert.equal(run.state, "blocked"); assert.equal(run.ledger.entries[0].settled, false);
});
test("overrun remains blocked", async () => {
  const run = startRun(plan);
  await advance(run, () => {}, async () => { throw new MeasurementFailure("incomplete", { input: 1000, output: 1000, cached: 0 }); }, new AbortController().signal);
  assert.equal(run.state, "blocked"); assert.equal(run.reason, "overrun");
});
