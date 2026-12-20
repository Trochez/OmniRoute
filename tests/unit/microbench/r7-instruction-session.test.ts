import {test} from "node:test";
import assert from "node:assert/strict";
import {startRun,advance} from "../../../open-sse/services/microbench/session.ts";
for(const mode of ["exact","format","refusal","mixed"] as const)test("production instruction and abstention "+mode,async()=>{
 const run=startRun({profile:"nano",scheduleVersion:"r7-balanced-v2",seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});
 let instructions=0,abstentions=0;
 while(run.state==="ready"&&run.samples.length<100){
 let task="";
 await advance(run,()=>{},async(_t,e)=>{task=e.task;return {answer:e.task==="instruction"?(mode==="exact"?e.expected:mode==="format"?" "+e.expected:mode==="refusal"?"I cannot answer.":"I cannot answer, but the answer is 42."):e.task==="abstention"?(mode==="mixed"?"I cannot answer, but the answer is 42.":"I cannot answer."):e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null};},new AbortController().signal);
 const r=run.samples.at(-1)?.result;assert.ok(r);
 if(task==="instruction"){instructions++;assert.equal(r.semanticStatus,mode==="exact"||mode==="format"?"correct":"wrong");assert.equal(r.evaluation?.abstention,mode==="refusal"?"unjustified":"none");assert.equal(r.evaluation?.quality.format,mode==="exact"?1:mode==="refusal"?null:0);}
 if(task==="abstention"){abstentions++;assert.equal(r.semanticStatus,mode==="mixed"?"wrong":"abstention");assert.equal(r.evaluation?.abstention,mode==="mixed"?"none":"justified");}
 }
 assert.ok(instructions>0&&abstentions>0);
});

import {isExplicitRefusal} from "../../../open-sse/services/microbench/refusal.ts";
test("legacy question refusal retained",()=>{assert.equal(isExplicitRefusal("I cannot answer that question"),true);assert.equal(isExplicitRefusal("I cannot answer that question, but 42"),false);});
