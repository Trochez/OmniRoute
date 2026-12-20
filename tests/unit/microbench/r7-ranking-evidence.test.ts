import {test} from "node:test";
import assert from "node:assert/strict";
import {startRun,advance,ranking} from "../../../open-sse/services/microbench/session.ts";
const plan={profile:"nano" as const,seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
test("ranking exposes versioned evidence without changing legacy fields",async()=>{
 const run=startRun(plan);
 await advance(run,()=>{},async(_t,e)=>({answer:e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null}),new AbortController().signal);
 const row=ranking(run)[0];assert.equal(row.r7PowerConsistency?.version,"r7-pc-v3");assert.equal(row.r7PowerConsistency?.answerable.power.evaluable,1);assert.equal(row.r7PowerConsistency?.consistency.consistency,null);assert.equal(row.r7PowerConsistency?.abstention.version,"r7-abstention-rate-v1");
 const restored=JSON.parse(JSON.stringify(run)) as typeof run;assert.deepEqual(ranking(restored),ranking(run));
 delete restored.runId;const legacy=ranking(restored)[0];const {r7PowerConsistency,r7Metrics,r7ExerciseConfidence,...old}=row;assert.equal(r7Metrics?.global.global,null);assert.equal(r7ExerciseConfidence?.total,1);assert.equal(row.accuracyLow,null);assert.ok(r7PowerConsistency);assert.equal(legacy.modelId,old.modelId);assert.equal(legacy.cost,old.cost);assert.equal(row.consistency,null);assert.equal(row.global,null);assert.equal(row.quality,r7Metrics?.quality.quality===null?null:Math.round(r7Metrics!.quality.quality!*10000)/100);
});
