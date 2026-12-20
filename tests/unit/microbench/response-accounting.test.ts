import test from "node:test";
import assert from "node:assert/strict";
import { MeasurementFailure, readMeasurement } from "../../../open-sse/services/microbench/telemetry.ts";
import { advance, startRun, type Plan } from "../../../open-sse/services/microbench/session.ts";

const signal = new AbortController().signal;
const usage = { prompt_tokens: 10, completion_tokens: 3, total_tokens: 13, prompt_tokens_details: { cached_tokens: 2 } };
const row = { model: "a", choices: [{ index: 0, message: { content: "42" }, finish_reason: "stop" }], usage };
const plan: Plan = {
  targets: [{ modelId: "a", provider: "openai", connectionId: "one", price: { input: 1, output: 2, cached: 0.5, source: "user" } }],
  profile: "nano", budgetUsd: 1, tokenBudget: 1000, seed: "response-accounting", stream: false,
};
const noSave = () => {};
const parse = (v: unknown) => readMeasurement(Response.json(v), "a", 0, signal);
test("valid response unchanged", async () => {
  const data = await parse(row);
  assert.equal(data.answer, "42");
  assert.deepEqual(data.usage, { input: 10, output: 3, cached: 2 });
});
for (const [name, choices] of [
  ["truncated", [{ index: 0, message: { content: "42" }, finish_reason: "length" }]],
  ["null content", [{ index: 0, message: { content: null, reasoning_content: "x" }, finish_reason: "stop" }]],
  ["empty content", [{ index: 0, message: { content: "" }, finish_reason: "stop" }]],
  ["no choices", []],
] as const) {
  test(name + " is rejected but authentic usage is retained", async () => {
    const run = startRun(plan);
    await advance(run, noSave, async () => parse({ ...row, choices }), signal);
    assert.equal(run.state, "blocked");
    assert.match(run.reason, /^response_rejected_usage_recorded:/);
    assert.equal(run.samples.length, 0);
    assert.equal(run.ledger.entries[0].settled, true);
    assert.equal(run.ledger.totalActualTokens, 13);
    assert.equal(run.ledger.totalActualUsd, 15 / 1e6);
    await assert.rejects(advance(run, noSave, async () => parse(row), signal));
  });
}
test("wrong model cannot supply accounting identity", async () => {
  const run = startRun(plan);
  await advance(run, noSave, async () => parse({ ...row, model: "alias" }), signal);
  assert.equal(run.state, "blocked");
  assert.equal(run.ledger.entries[0].settled, false);
  assert.equal(run.samples.length, 0);
});
test("invalid total or cache cannot settle", async () => {
  for (const u of [{ ...usage, total_tokens: 99 }, { ...usage, prompt_tokens_details: { cached_tokens: 99 } }]) {
    const run = startRun(plan);
    await advance(run, noSave, async () => parse({ ...row, choices: [], usage: u }), signal);
    assert.equal(run.ledger.entries[0].settled, false);
    assert.equal(run.samples.length, 0);
  }
});
test("zero output can be accounted for but not ranked", async () => {
  const run = startRun(plan);
  await advance(run, noSave, async () => parse({ ...row, choices: [], usage: { prompt_tokens: 10, completion_tokens: 0, total_tokens: 10 } }), signal);
  assert.equal(run.ledger.totalActualTokens, 10);
  assert.equal(run.ledger.entries[0].settled, true);
  assert.equal(run.samples.length, 0);
  assert.equal(run.state, "blocked");
});
test("response rejected with overrun remains blocked and records real totals", async () => {
  const run = startRun(plan);
  await advance(run, noSave, async () => parse({ ...row, choices: [], usage: { prompt_tokens: 300, completion_tokens: 3, total_tokens: 303 } }), signal);
  assert.equal(run.reason, "overrun");
  assert.equal(run.ledger.totalActualTokens, 303);
  assert.equal(run.samples.length, 0);
});
test("unknown cached pricing cannot settle even when usage is known", async () => {
  const run = startRun({ ...plan, targets: [{ ...plan.targets[0], price: { ...plan.targets[0].price, cached: null } }] });
  await advance(run, noSave, async () => parse({ ...row, choices: [] }), signal);
  assert.equal(run.ledger.entries[0].settled, false);
});
test("partial streaming failure is not treated as proven accounting", async () => {
  const response = new Response("data: " + JSON.stringify(row) + "\n\n", { headers: { "content-type": "text/event-stream" } });
  await assert.rejects(readMeasurement(response, "a", 0, signal), (err) => !(err instanceof MeasurementFailure));
});
test("pipeline rejection carries usage without scoring", async () => {
  const run = startRun(plan);
  await advance(run, noSave, async () => {
    throw new MeasurementFailure("pipeline_rejected_response", { input: 10, output: 3, cached: 2 });
  }, signal);
  assert.equal(run.ledger.totalActualTokens, 13);
  assert.equal(run.samples.length, 0);
  assert.equal(run.state, "blocked");
});
