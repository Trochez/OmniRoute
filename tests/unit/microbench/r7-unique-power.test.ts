import {test} from "node:test";
import assert from "node:assert/strict";
import {uniquePowerRows} from "../../../open-sse/services/microbench/unique-power.ts";
import type {ExerciseResult} from "../../../open-sse/services/microbench/types.ts";
const r={requestIdentity:{version:"r7-request-v1",runId:"r",ledgerKey:"k"},answer:"42"} as ExerciseResult;
test("duplicate",()=>{const x=uniquePowerRows([r,{...r}]);assert.equal(x.selected.length,1);assert.equal(x.duplicates,1);});
test("conflict",()=>{const x=uniquePowerRows([r,{...r,answer:"0"}]);assert.equal(x.selected.length,0);assert.equal(x.conflicts,1);});
test("legacy retained explicitly",()=>{const x=uniquePowerRows([{...r,requestIdentity:undefined},{...r,requestIdentity:undefined}]);assert.equal(x.selected.length,2);assert.equal(x.unidentified,2);});
