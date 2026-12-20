import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { startRun, schedule, nextTask, advance } from "../../../open-sse/services/microbench/session.ts";
import { validateNumericMathAnswer } from "../../../open-sse/services/microbench/validators.ts";
import { MeasurementFailure } from "../../../open-sse/services/microbench/telemetry.ts";
const excluded = ["mb-factual-001", "mb-instruction-001", "mb-abstention-001", "mb-math-001", "mb-math-002", "mb-math-003"];
const plan = {profile:"nano" as const,seed:"nano-pilot-r6-20261219",budgetUsd:0.05,tokenBudget:20000,stream:false,adaptiveGeneration:true,balancedPilot:true,excludedExerciseIds:excluded,targets:["a","b"].map(modelId=>({provider:"fixture",modelId,connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}))};
test("R6 deterministic distinct diversified schedule", () => {
  const tasks=schedule(plan);
  assert.equal(tasks.length,12);
  assert.deepEqual(tasks,schedule(plan));
  assert.equal(new Set(tasks.map(x=>x.id)).size,12);
  assert.ok(tasks.every(x=>!excluded.includes(x.id)));
  assert.ok(new Set(tasks.map(x=>x.id.split("-")[1])).size>=5);
});
test("R6 paired attempts, no repeat, settled incomplete consumes budget",async()=>{
  const run=startRun(plan), attempts:string[]=[];
  const signal=new AbortController().signal;
  for(let n=0;n<30&&run.state==="ready";n++){
    await advance(run,()=>{},async(t,e,_stream,_signal,limit)=>{
      assert.equal(limit,768);
      attempts.push(t.modelId+":"+e.id);
      throw new MeasurementFailure("incomplete",{input:20,output:100,cached:0});
    },signal);
  }
  assert.equal(run.state,"done");
  assert.equal(attempts.length,24);
  assert.equal(new Set(attempts).size,24);
  for(let i=0;i<24;i+=2){
    assert.equal(attempts[i].slice(2),attempts[i+1].slice(2));
    assert.ok(attempts[i].startsWith("a:")&&attempts[i+1].startsWith("b:"));
  }
  assert.equal(run.ledger.totalActualTokens,2880);
  assert.equal(run.samples.length,0);
  assert.ok(run.ledger.entries.every(e=>e.settled));
});
test("R6 never starts a pair without both reservations available",()=>{
  const run=startRun({...plan,tokenBudget:1000});
  assert.equal(nextTask(run),null);
});
test("R6 blocks unknown usage and overrun",async()=>{
  for(const usage of [null,{input:100000,output:1,cached:0}]){
    const run=startRun(plan);
    await advance(run,()=>{},async()=>{throw new MeasurementFailure("incomplete",usage);},new AbortController().signal);
    assert.equal(run.state,"blocked");
  }
});
test("R6 replays exactly five immutable R5 mathematical answers",()=>{
  const p="_artifacts/mbv1/pilot-nano-r5-recovery-20261219/checkpoints/733f4b54-11a8-4290-a8fd-80cb65919d80/00000016.json";
  const bytes=readFileSync(p);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),"c02a7f545c8fbcf1b86b0d7a13c0f8279c66bc74d6ef7914129c90cde5bc06e1");
  const checkpoint=JSON.parse(bytes.toString("utf8"));
  assert.equal(checkpoint.samples.length,5);
  for(const sample of checkpoint.samples){
    const result=sample.result;
    const expected=result.exerciseId==="mb-math-002"?"150 miles":result.exerciseId==="mb-math-003"?"7":null;
    assert.ok(expected);
    assert.ok(validateNumericMathAnswer(result.answer,expected),result.exerciseId);
  }
});
test("R6 exact terminal numbers, reject ambiguous or wrong values and units",()=>{
  for(const answer of ["**Answer:** 7","**Answer:** \\(x = 7\\)","\\boxed{7}"]) assert.equal(validateNumericMathAnswer(answer,"7"),true);
  for(const answer of ["17","7 or 8","not 7","**Answer:** 7\n**Answer:** 8","7 kg","The answer is 7 or 8","7.1","**Answer:** 7\nadditional text"]) assert.equal(validateNumericMathAnswer(answer,"7"),false);
  for(const answer of ["150 km","150","\\boxed{150}","**Answer:** The train travels 151 miles."]) assert.equal(validateNumericMathAnswer(answer,"150 miles"),false);
});
