import {test} from "node:test";
import assert from "node:assert/strict";
import {globalEvidence} from "../../../open-sse/services/microbench/global.ts";
const f={power:1,consistency:1,quality:1,hallucination:1,speed:1};
for(const k of Object.keys(f))test("missing "+k,()=>assert.equal(globalEvidence({...f,[k]:null}).global,null));
test("weights",()=>assert.equal(globalEvidence({...f,power:0,consistency:0,quality:0,hallucination:0}).global,.15));
test("invalid",()=>assert.equal(globalEvidence({...f,speed:NaN}).valid,false));
