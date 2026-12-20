import {test} from "node:test";
import assert from "node:assert/strict";
import {metricEvidence} from "../../../open-sse/services/microbench/metrics.ts";
test("empty evidence is invalid",()=>{const x=metricEvidence("m","p",[],[]);assert.equal(x.global.global,null);assert.equal(x.global.missing.length,5);});
