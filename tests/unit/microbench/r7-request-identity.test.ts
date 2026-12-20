import {test} from "node:test";
import assert from "node:assert/strict";
import {startRun,advance} from "../../../open-sse/services/microbench/session.ts";
const plan={profile:"nano" as const,seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
for(const legacy of [false,true])test("request identity legacy="+legacy,async()=>{
 const run=startRun(plan);if(legacy)delete run.runId;
 const other=startRun(plan);if(!legacy)assert.notEqual(run.runId,other.runId);
 for(let i=0;i<3;i++){
 const restored=JSON.parse(JSON.stringify(run)) as typeof run;
 await advance(restored,()=>{},async(_t,e)=>({answer:e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null}),new AbortController().signal);
 const r=restored.samples.at(-1)?.result;assert.ok(r);
 if(legacy)assert.equal(r.requestIdentity,undefined);
 else {assert.deepEqual(r.requestIdentity,{version:"r7-request-v1",runId:run.runId,ledgerKey:restored.ledger.entries.at(-1)?.requestId});assert.equal(new Set(restored.samples.map(s=>JSON.stringify(s.result.requestIdentity))).size,restored.samples.length);}
 Object.assign(run,restored);
 }
});
