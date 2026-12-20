import {test} from "node:test";
import assert from "node:assert/strict";
import {buildSamplePlan,MICROBENCH_PROFILES} from "../../../open-sse/services/microbench/index.ts";
import {schedule,startRun} from "../../../open-sse/services/microbench/session.ts";
for(const seed of ["r7-integration","seed-42","c0906"])test("public sample plan matches production "+seed,()=>{let prior:string[]=[];for(const profile of ["nano","micro","standard","extended"] as const){const p=buildSamplePlan(MICROBENCH_PROFILES[profile],seed);const run=startRun({profile,seed,budgetUsd:0.05,tokenBudget:200000,stream:false,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});assert.deepEqual(p.exerciseIds,schedule(run.plan).map(e=>e.id));assert.equal(p.exerciseIds.length,p.targetExerciseCount);assert.deepEqual(p.exerciseIds.slice(0,prior.length),prior);prior=p.exerciseIds;}});
