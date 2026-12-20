import {test} from "node:test";
import assert from "node:assert/strict";
import {schedule, startRun, nextTask} from "../../../open-sse/services/microbench/session.ts";
const base={profile:"nano" as const,seed:"nano-pilot-r5-20261219-corrected",budgetUsd:0.05,tokenBudget:2000,stream:false,adaptiveGeneration:true,targets:[{provider:"nvidia",modelId:"fixture",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
test("explicit exclusions preserve full schedule and deterministic selection",()=>{const excludedExerciseIds=["mb-factual-001","mb-instruction-001","mb-abstention-001","mb-math-001"];const plan={...base,excludedExerciseIds};const tasks=schedule(plan);assert.equal(tasks.length,12);assert.equal(new Set(tasks.map(e=>e.id)).size,12);assert.ok(tasks.every(e=>!excludedExerciseIds.includes(e.id)));assert.deepEqual(tasks,schedule(plan));assert.ok(!excludedExerciseIds.includes(nextTask(startRun(plan))!.exercise.id));});
test("legacy schedule unchanged without exclusions",()=>assert.deepEqual(schedule(base),schedule({...base,excludedExerciseIds:[]})));
