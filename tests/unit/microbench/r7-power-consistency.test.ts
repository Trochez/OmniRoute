import {test} from "node:test";
import assert from "node:assert/strict";
import {powerConsistencyEvidence} from "../../../open-sse/services/microbench/power-consistency.ts";
import type {ExerciseResult,MicrobenchExercise} from "../../../open-sse/services/microbench/types.ts";
const row=(key:string,modelId="m",providerId="p")=>({requestIdentity:{version:"r7-request-v1",runId:"r",ledgerKey:key},comparisonKey:"c",providerId,modelId,exerciseId:"e",transportStatus:"ok",semanticStatus:"correct",usageStatus:"reported",answer:"42"} as ExerciseResult);
test("target isolation and denominators",()=>{const r=powerConsistencyEvidence("m","p",[row("1"),row("2"),row("3","other"),row("4","m","other")],[{id:"e",allowAbstention:false} as MicrobenchExercise]);assert.equal(r.excludedOtherTargets,2);assert.equal(r.answerable.power.evaluable,2);assert.equal(r.answerable.accuracy,1);assert.equal(r.consistency.consistency,1);});
test("empty target",()=>{const r=powerConsistencyEvidence("m","p",[row("1","other")],[]);assert.equal(r.answerable.power.power,null);assert.equal(r.consistency.consistency,null);});
