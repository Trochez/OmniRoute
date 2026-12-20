import {test} from "node:test";
import assert from "node:assert/strict";
import {exerciseConfidence} from "../../../open-sse/services/microbench/exercise-confidence.ts";
import type {ExerciseResult} from "../../../open-sse/services/microbench/types.ts";
const row=(exerciseId:string,semanticStatus:string,transportStatus="ok")=>({exerciseId,semanticStatus,transportStatus} as ExerciseResult);
test("repeated exercises count once",()=>{const x=exerciseConfidence([row("a","correct"),row("a","wrong"),row("b","correct"),row("c","wrong","transport_failure")]);assert.equal(x.total,2);assert.equal(x.correct,1);});
test("empty interval",()=>assert.equal(exerciseConfidence([]).interval,null));
