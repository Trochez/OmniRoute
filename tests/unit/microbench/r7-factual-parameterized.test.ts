import {test} from "node:test";
import assert from "node:assert/strict";
import {deriveParameterizedFactual as derive,matchesParameterizedFactual as match} from "../../../open-sse/services/microbench/factual-parameterized.ts";
import {generateParameterizedExercises,PARAMETERIZED_EXERCISE_TEMPLATES} from "../../../open-sse/services/microbench/exercises.ts";
import {schedule} from "../../../open-sse/services/microbench/session.ts";
const templates=PARAMETERIZED_EXERCISE_TEMPLATES.filter(t=>t.templateId==="mb-param-factual");
for(const seed of ["r7-a","r7-b","r7-c","r7-d"]){
 const rows=generateParameterizedExercises(templates,seed);
 test("deterministic "+seed,()=>{assert.deepEqual(rows,generateParameterizedExercises(templates,seed));assert.equal(rows.length,9);assert.equal(new Set(rows.map(e=>e.id)).size,9);});
 for(const e of rows)test(seed+" "+e.id,()=>{assert.equal(derive(e),e.expected);assert.equal(match(e.expected,e),true);for(const a of ["not "+e.expected,e.expected+"0","0"+e.expected,e.expected+".0","Answer: "+e.expected,e.expected+" or 0",e.expected+"\u200b"])assert.equal(match(a,e),false);assert.equal(match(e.expected,{...e,expected:"999"}),false);assert.equal(derive({...e,prompt:e.prompt.replace("Record A=","Record X=")}),null);});
}
const plan={profile:"nano" as const,seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
for(const [profile,count] of [["nano",12],["micro",42],["standard",100],["extended",300]] as const)test("profile audit "+profile,()=>{const rows=schedule({...plan,profile});assert.equal(rows.length,count);assert.deepEqual(rows,schedule({...plan,profile}));for(const e of rows.filter(e=>e.parameterized?.templateId==="mb-param-factual"))assert.equal(derive(e),e.expected);console.log("PARAM_FACTUAL_COVERAGE",profile,rows.filter(e=>e.parameterized?.templateId==="mb-param-factual").length);});
