import {test} from "node:test";
import assert from "node:assert/strict";
import {schedule,startRun,advance} from "../../../open-sse/services/microbench/session.ts";
test("v3 extended cannot dispatch below minimum reservation",async()=>{const run=startRun({profile:"extended",seed:"c0909",budgetUsd:0.05,tokenBudget:1,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});assert.equal(schedule(run.plan).length,300);let calls=0;await advance(run,()=>{},async()=>{calls++;throw new Error("unexpected dispatch");},new AbortController().signal);assert.equal(calls,0);});
