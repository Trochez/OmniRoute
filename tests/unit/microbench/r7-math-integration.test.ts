import {test} from "node:test";
import assert from "node:assert/strict";
import {validateAnswer,applyValidationRule} from "../../../open-sse/services/microbench/validators.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {schedule,startRun,advance} from "../../../open-sse/services/microbench/session.ts";
const plan={profile:"nano" as const,seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
for(const [profile,count] of [["nano",12],["micro",42],["standard",100],["extended",300]] as const) test("production math profile "+profile,()=>{
 const tasks=schedule({...plan,profile});
 assert.equal(tasks.length,count);
 const math=tasks.filter(e=>e.task==="math");
 assert.ok(math.length>0);
 for(const e of math){
 assert.equal(validateAnswer(e.expected,e.expected,e).outcome,"correct",e.id);
 assert.equal(validateAnswer("not "+e.expected,e.expected,e).outcome,"wrong",e.id);
 assert.equal(applyValidationRule("unsupported_claims","not "+e.expected,e.expected,e).outcome,"wrong",e.id);
 }
});
const e=MICROBENCH_EXERCISES.find(e=>e.id==="mb-math-001")!;
for(const answer of ["386.00","\\boxed{386}","\\(386\\)","772/2","17*23-5","Therefore, 386"]) test("production accepts "+answer,()=>assert.equal(validateAnswer(answer,e.expected,e).outcome,"correct"));
for(const answer of ["386 or 387","not 386","386 = 387","386 kg","x=386","386.00000000000000001"]) test("production rejects "+answer,()=>assert.equal(validateAnswer(answer,e.expected,e).outcome,"wrong"));
test("production distance policy",()=>{
 const d=MICROBENCH_EXERCISES.find(e=>e.id==="mb-math-002")!;
 for(const a of ["150 mi","\\boxed{150} miles","**Answer:** The train travels 150 miles."])assert.equal(validateAnswer(a,d.expected,d).outcome,"correct");
 for(const a of ["150","241.4016 km","150 kg","not 150 miles"])assert.equal(validateAnswer(a,d.expected,d).outcome,"wrong");
});
test("session routes math through new evaluator without balanced pilot",async()=>{
 const run=startRun(plan);
 for(let i=0;i<12&&run.state==="ready";i++)await advance(run,()=>{},async(_t,e)=>({answer:e.task==="math"&&e.expected==="386"?"386.00":e.expected,totalLatencyMs:10,ttftMs:1,outputTokensPerSec:10,usage:{input:10,output:10,cached:0}}),new AbortController().signal);
 assert.ok(run.samples.some(s=>s.result.exerciseId.startsWith("mb-math")||s.result.exerciseId.startsWith("mb-param-math")));
 for(const s of run.samples.filter(s=>s.result.exerciseId.startsWith("mb-math")||s.result.exerciseId.startsWith("mb-param-math")))assert.equal(s.result.semanticStatus,"correct");
});

for(const answer of ["387 is the correct value.\n386","387 miles\n386","The value is 387.\n386"]) test("reject competing prose "+answer,()=>assert.equal(validateAnswer(answer,e.expected,e).outcome,"wrong"));

import {worked} from "./r7-worked-fixtures.ts";
for(const [i,{result:r}] of worked.entries()) test("worked historical "+i,()=>{
 const ex=MICROBENCH_EXERCISES.find(e=>e.id===r.exerciseId)!;
 assert.equal(validateAnswer(r.answer,ex.expected,ex).outcome,"correct");
 const bad=r.exerciseId==="mb-math-002"?r.answer.replace("60 \\,","61 \\,"):r.answer.replace("21 - 7","22 - 7");
 assert.notEqual(bad,r.answer);
 assert.equal(validateAnswer(bad,ex.expected,ex).outcome,"wrong");
});

for(const [i,{result:r}] of worked.entries()){
 const ex=MICROBENCH_EXERCISES.find(e=>e.id===r.exerciseId)!;
 const mutations=r.exerciseId==="mb-math-002"?[
 ["60 \\,","61 \\,"],["2.5 \\,","2.6 \\,"],["\\text{mph}","\\text{kg}"],["\\text{hours}","\\text{seconds}"],["\\text{miles}","\\text{km}"],["150 \\,","151 \\,"]]:[
 ["2x + 7 - 7 = 21 - 7","1 = 1"],["2x = 14","7 = 7"],["2x = 14","3x = 21"],["x = 7","x = 8"],["21 - 7","22 - 7"],["2(7) + 7","2(8) + 7"]];
 for(const [j,[from,to]] of mutations.entries())test("worked adversarial "+i+" "+j,()=>{
 const bad=r.answer.replace(from,to);assert.notEqual(bad,r.answer);assert.equal(validateAnswer(bad,ex.expected,ex).outcome,"wrong");
 });
 for(const [j,extra] of ["\nAnswer: 999","\nnot correct","\n\\input{secret}","\n150 kg","\n\\boxed{999}"].entries())test("worked trailing "+i+" "+j,()=>assert.equal(validateAnswer(r.answer+extra,ex.expected,ex).outcome,"wrong"));
 test("worked whitespace alternative "+i,()=>assert.equal(validateAnswer(r.answer.replace(/\n/g,"\r\n"),ex.expected,ex).outcome,"correct"));
}
