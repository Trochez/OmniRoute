import {test} from "node:test";
import assert from "node:assert/strict";
import {wilson95} from "../../../open-sse/services/microbench/confidence.ts";
test("empty and invalid",()=>{for(const [x,n] of [[0,0],[2,1],[-1,2],[1,NaN],[.5,2]])assert.equal(wilson95(x,n),null);});
test("known interval",()=>{const r=wilson95(5,10)!;assert.ok(Math.abs(r.low-.23659)<.0001);assert.ok(Math.abs(r.high-.76341)<.0001);});
test("boundaries",()=>{assert.equal(wilson95(0,10)!.low,0);assert.equal(wilson95(10,10)!.high,1);});
