import {test} from "node:test";
import assert from "node:assert/strict";
import {validateAnswer,applyValidationRule,validatorForExercise} from "../../../open-sse/services/microbench/validators.ts";
import {factualClaimCoverage} from "../../../open-sse/services/microbench/factual-claim-coverage.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {schedule,startRun} from "../../../open-sse/services/microbench/session.ts";
for(const e of MICROBENCH_EXERCISES.filter(x=>/^mb-factual-00[1-8]$/.test(x.id))){
 for(const [answer,outcome] of [[e.expected,"correct"],["Answer: "+e.expected,"correct"],[e.expected+"; Unknown statement","correct"],[e.expected+"; not "+e.expected,"wrong"],["not "+e.expected,"wrong"],[e.expected+" or something","wrong"],["Answer: "+e.expected+"; Answer: other","wrong"]])test(e.id+" production "+answer,()=>{assert.equal(validatorForExercise(e).name,"r7-factual");assert.equal(validateAnswer(answer,e.expected,e).outcome,outcome);assert.equal(applyValidationRule("unsupported_claims",answer,e.expected,e).outcome,outcome);});
 test(e.id+" unknown evidence",()=>{const r=factualClaimCoverage(e.expected+"; Unknown statement",e);assert.equal(r.unverified,1);assert.equal(r.hallucinationAbsence,null);});
}
const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-007")!;
test("numeric explanatory conclusion",()=>assert.equal(validateAnswer("Answer: 299,792 km/s; The speed of light in vacuum is 299792458 m/s",e.expected,e).outcome,"correct"));
const plan={profile:"micro" as const,seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
test("parameterized production route",()=>{const rows=schedule(startRun(plan).plan).filter(e=>e.parameterized?.templateId==="mb-param-factual");assert.ok(rows.length);for(const e of rows){assert.equal(validateAnswer(e.expected,e.expected,e).outcome,"correct");assert.equal(validateAnswer(e.expected+"0",e.expected,e).outcome,"wrong");}});
