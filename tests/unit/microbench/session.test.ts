import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  advance,
  startRun,
  ranking,
  type Plan,
  type Dispatch,
} from "../../../open-sse/services/microbench/session.ts";
import { journal } from "../../../open-sse/services/microbench/journal.ts";
import { readMeasurement } from "../../../open-sse/services/microbench/telemetry.ts";
import {
  DEFAULT_ADAPTIVE_CONFIG,
  runAdaptiveSampling,
} from "../../../open-sse/services/microbench/index.ts";

import { schedule } from "../../../open-sse/services/microbench/session.ts";
test("profiles share an ordered prefix of unique tasks and all prompts fit the reservation", () => {
  let previous: string[] = [];
  for (const profile of ["nano", "micro", "standard", "extended"] as const) {
    const tasks = schedule({ ...plan, profile });
    const ids = tasks.map((e) => e.id);
    assert.equal(new Set(ids).size, { nano: 12, micro: 42, standard: 100, extended: 300 }[profile]);
    assert.deepEqual(ids.slice(0, previous.length), previous);
    assert.ok(tasks.every((e) => Buffer.byteLength(e.prompt) <= 160));
    previous = ids;
  }
});
test("two targets finish a complete Nano run with distinct accounting and ranking", async () => {
  const run = startRun({
    ...plan,
    targets: [...plan.targets, { ...plan.targets[0], modelId: "b" }],
    tokenBudget: 2000,
  });
  while (run.state === "ready" && run.samples.length < 200) await advance(run, save, send, signal);
  assert.equal(run.state, "done");
  const rows = ranking(run);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.n >= 36 && row.cost !== null && row.global === null && row.r7Metrics?.consistencyEligibility === "provider_independence_unverified" && row.scorePerUsd === null));
  assert.equal(run.ledger.totalActualTokens, run.samples.length * 13);
  assert.equal(new Set(run.ledger.entries.map((e) => e.requestId)).size, run.samples.length);
});
const plan: Plan = {
  targets: [
    {
      modelId: "a",
      provider: "openai",
      connectionId: "one",
      price: { input: 1, output: 2, cached: 0.5, source: "user" },
    },
  ],
  profile: "nano",
  budgetUsd: 1,
  tokenBudget: 1000,
  seed: "test",
  stream: false,
};
const signal = new AbortController().signal;
const reading = {
  answer: "42",
  usage: { input: 10, output: 3, cached: 2 },
  ttftMs: null,
  totalLatencyMs: 50,
  outputTokensPerSec: null,
};
const send: Dispatch = async (_t, e) => ({ ...reading, answer: e.expected || "unknown" });
const save = () => {};
test("zero and invalid limits cannot start", () => {
  for (const budgetUsd of [0, -1, NaN, Infinity])
    assert.throws(() => startRun({ ...plan, budgetUsd }));
  assert.throws(() => startRun({ ...plan, targets: [...plan.targets, ...plan.targets] }));
});
test("no dispatch if tokens or cost cannot be reserved", async () => {
  for (const p of [
    { ...plan, tokenBudget: 1 },
    { ...plan, budgetUsd: 1e-8 },
  ]) {
    const run = startRun(p);
    let called = false;
    await advance(
      run,
      save,
      async () => {
        called = true;
        return reading;
      },
      signal
    );
    assert.equal(run.state, "budget");
    assert.equal(called, false);
    assert.equal(run.ledger.entries.length, 0);
  }
});
test("reservation is durable before dispatch and actual cache cost is settled", async () => {
  const run = startRun(plan);
  const saved: string[] = [];
  await advance(
    run,
    (r) => saved.push(r.state),
    async () => {
      assert.deepEqual(saved, ["pending"]);
      return reading;
    },
    signal
  );
  assert.equal(run.ledger.totalActualUsd, 15 / 1e6);
  assert.equal(run.ledger.totalActualTokens, 13);
  assert.equal(ranking(run)[0].cached, 2);
});
test("unknown usage, transport errors and overruns freeze the run", async () => {
  for (const response of [
    null,
    { ...reading, usage: null },
    { ...reading, usage: { input: 300, output: 1, cached: null } },
  ]) {
    const run = startRun(plan);
    await advance(
      run,
      save,
      async () => {
        if (!response) throw Error("network");
        return response;
      },
      signal
    );
    assert.equal(run.state, "blocked");
    assert.equal(run.ledger.entries[0].settled, !!response?.usage);
    await assert.rejects(advance(run, save, send, signal));
  }
});
test("fixed first checkpoint distinguishes unanimous from mixed", () => {
  assert.equal(runAdaptiveSampling("m", [1, 1, 1], DEFAULT_ADAPTIVE_CONFIG).stoppedEarly, true);
  assert.equal(runAdaptiveSampling("m", [1, 1, 0], DEFAULT_ADAPTIVE_CONFIG).stoppedEarly, false);
});
test("independent stores cannot replay pending or stale steps; reload and resume", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "mb-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const a = journal(root),
    id = a.create(plan),
    b = journal(root);
  a.pause(id, 1);
  assert.equal(b.read(id).run.state, "cancelled");
  await assert.rejects(b.step(id, 1, send, signal));
  let calls = 0;
  await b.step(
    id,
    2,
    async (...args) => {
      calls++;
      assert.equal(a.read(id).run.state, "pending");
      await assert.rejects(a.step(id, 3, send, signal));
      return send(...args);
    },
    signal
  );
  assert.equal(calls, 1);
  assert.equal(a.read(id).version, 4);
  assert.equal(statSync(join(root, id, "00000002.json")).size, 0);
  await a.step(id, 4, send, signal);
  assert.equal(b.read(id).run.samples.length, 2);
  assert.equal(a.list()[0].id, id);
  assert.throws(() => a.read("../"));
});
test("cancellation before reservation and after dispatch", async () => {
  const c = new AbortController();
  c.abort();
  const run = startRun(plan);
  await assert.rejects(advance(run, save, send, c.signal));
  assert.equal(run.ledger.entries.length, 0);
  const d = new AbortController();
  await advance(
    run,
    save,
    async () => {
      d.abort();
      return reading;
    },
    d.signal
  );
  assert.equal(run.state, "cancelled");
});
const usage = {
  prompt_tokens: 10,
  completion_tokens: 3,
  total_tokens: 13,
  prompt_tokens_details: { cached_tokens: 2 },
};
const json = {
  model: "a",
  choices: [{ index: 0, message: { content: "42" }, finish_reason: "stop" }],
  usage,
};
test("JSON has no invented TTFT or rate", async () => {
  const data = await readMeasurement(Response.json(json), "a", 0, signal, () => 30);
  assert.deepEqual(data, { ...reading, totalLatencyMs: 30 });
  for (const u of [undefined, { ...usage, total_tokens: 1 }, { ...usage, prompt_tokens: -1 }])
    assert.equal(
      (await readMeasurement(Response.json({ ...json, usage: u }), "a", 0, signal)).usage,
      null
    );
  await assert.rejects(readMeasurement(Response.json(json), "b", 0, signal));
  await assert.rejects(
    readMeasurement(Response.json({ ...json, model: undefined }), "a", 0, signal)
  );
});
test("fragmented SSE includes usage-only tail and requires DONE", async () => {
  const data = [
    { choices: [{ delta: { role: "assistant" } }] },
    { choices: [{ delta: { content: "4" } }] },
    { choices: [{ delta: { content: "2" }, finish_reason: "stop" }] },
    { choices: [], usage },
  ]
    .map((x) => "data: " + JSON.stringify({ model: "a", ...x }) + "\r\n\r\n")
    .join("");
  const response = (s: string) =>
    new Response(
      new ReadableStream({
        start(c) {
          for (const part of [s.slice(0, 6), s.slice(6)]) c.enqueue(new TextEncoder().encode(part));
          c.close();
        },
      }),
      { headers: { "content-type": "text/event-stream" } }
    );
  let now = 0;
  const out = await readMeasurement(
    response(data + "data: [DONE]\n\n"),
    "a",
    0,
    signal,
    () => (now += 100)
  );
  assert.equal(out.ttftMs, 100);
  assert.equal(out.outputTokensPerSec, 20);
  assert.equal(out.answer, "42");
  assert.deepEqual(out.usage, reading.usage);
  await assert.rejects(readMeasurement(response(data), "a", 0, signal));
});

test("production session distinguishes justified and unjustified refusal from empty answer", async () => {
 for (const answer of ["I cannot answer that question", ""]) {
  const run = startRun({ ...plan, balancedPilot: true, adaptiveGeneration: true, tokenBudget: 20000, targets: [...plan.targets, { ...plan.targets[0], modelId: "b" }] });
  let justified = 0, unjustified = 0;
  while (run.state === "ready" && run.samples.length < 100) {
   let allowed = false;
   await advance(run, save, async (_t,e) => { allowed=e.allowAbstention; return {...reading,answer}; }, signal);
   const result=run.samples.at(-1)?.result;
   assert.ok(result?.evaluation);
   assert.equal(result.evaluation.abstention, answer ? allowed ? "justified" : "unjustified" : "none");
   if(allowed) justified++; else unjustified++;
  }
  assert.ok(justified>0 && unjustified>0);
 }
});

test("production session persists factual claim evidence", async () => {
 const run=startRun({...plan,balancedPilot:true,adaptiveGeneration:true,tokenBudget:20000,targets:[...plan.targets,{...plan.targets[0],modelId:"b"}]});
 let seen=0;
 while(run.state==="ready" && run.samples.length<100){
  await advance(run,save,async (_t,e)=>({...reading,answer:e.id==="mb-factual-001"?"Tokyo. Tokyo is the capital of Japan. Tokyo is not the capital of Japan. Tokyo has 20 million residents.":e.expected}),signal);
  const r=run.samples.at(-1)?.result;
  if(r?.exerciseId==="mb-factual-001"){assert.deepEqual(r.evaluation?.claims?.map(c=>c.status),["verified","contradicted","unverified"]);seen++;}
 }
 assert.ok(seen>0);
});
