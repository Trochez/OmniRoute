import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {validateAnswer,applyValidationRule,validatorForExercise} from "../../../open-sse/services/microbench/validators.ts";
import {startRun,advance} from "../../../open-sse/services/microbench/session.ts";
const catalog=MICROBENCH_EXERCISES.filter(e=>e.task==="code");
for(const e of catalog){
 test(e.id+" routing",()=>assert.equal(validatorForExercise(e).name,"r7-code"));
 for(const rule of ["factual_correctness","unsupported_claims"] as const){
 test(e.id+" "+rule,()=>{assert.equal(applyValidationRule(rule,e.expected,e.expected,e).outcome,"correct");assert.equal(applyValidationRule(rule,e.expected+"; alert(1)",e.expected,e).outcome,"wrong");});
 }
 test(e.id+" reference mismatch",()=>assert.equal(validateAnswer(e.expected,"bad",e).outcome,"wrong"));
}
for(const [answer,outcome,detail] of [["const sum=(x,y)=>x+y","correct","code match"],["const sum=(a,b)=>a-b","wrong","code mismatch"],["function sum(a,b){}","wrong","partial code"]]){
 test("production "+answer,async()=>{
 const run=startRun({profile:"nano",seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});
 let seen=0;
 while(run.state==="ready"&&run.samples.length<100){
 await advance(run,()=>{},async(_t,e)=>({answer:e.id==="mb-code-001"?answer:e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null}),new AbortController().signal);
 const r=run.samples.at(-1)?.result;
 if(r?.exerciseId==="mb-code-001"){assert.equal(r.semanticStatus,outcome);assert.equal(r.detail,detail);assert.equal(r.evaluation?.quality.completeness,detail==="partial code"?0:1);assert.equal(JSON.parse(JSON.stringify(r)).evaluation.semantic,outcome);seen++;}
 }
 assert.ok(seen>0);
 });
}
