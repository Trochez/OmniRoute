import {test} from "node:test";
import assert from "node:assert/strict";
import {schedule,startRun} from "../../../open-sse/services/microbench/session.ts";
const plan={profile:"extended" as const,seed:"r7-seed-a",budgetUsd:0.05,tokenBudget:200000,stream:false,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
test("v3 seed changes parameterized prompts without changing their identity",()=>{const a=schedule(startRun(plan).plan),b=schedule(startRun({...plan,seed:"r7-seed-b"}).plan);const m=new Map(b.map(e=>[e.id,e]));const common=a.filter(e=>e.parameterized&&m.has(e.id));assert.ok(common.length>100);assert.ok(common.some(e=>e.prompt!==m.get(e.id)?.prompt));assert.deepEqual(a,schedule(startRun(plan).plan));});
test("v3 covers all seven scheduling buckets in Nano",()=>{const rows=schedule(startRun({...plan,profile:"nano"}).plan);assert.equal(new Set(rows.map(e=>e.parameterized?.templateId??e.task)).size,7);});
