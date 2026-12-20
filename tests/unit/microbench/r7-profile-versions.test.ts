import {test} from "node:test";
import assert from "node:assert/strict";
import {schedule,startRun} from "../../../open-sse/services/microbench/session.ts";
const plan={profile:"extended" as const,seed:"c0910",budgetUsd:0.05,tokenBudget:200000,stream:false,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]};
for(const version of ["legacy-v1","r7-balanced-v2","r7-balanced-v3"] as const)test("persisted schedule version reproducible "+version,()=>{const p=startRun({...plan,scheduleVersion:version}).plan;assert.equal(p.scheduleVersion,version);const rows=schedule(p);assert.equal(rows.length,300);assert.equal(new Set(rows.map(e=>e.id)).size,300);assert.deepEqual(rows,schedule(JSON.parse(JSON.stringify(p))));});
