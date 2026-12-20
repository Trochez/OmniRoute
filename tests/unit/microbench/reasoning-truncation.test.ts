import {test} from "node:test";
import assert from "node:assert/strict";
import {readMeasurement,MeasurementFailure} from "../../../open-sse/services/microbench/telemetry.ts";
for(const content of [null,undefined]) test("reasoning truncation "+String(content),async()=>{const response=new Response(JSON.stringify({model:"fixture",choices:[{index:0,finish_reason:"length",message:{content,reasoning_content:"partial"}}],usage:{prompt_tokens:39,completion_tokens:256,total_tokens:295,prompt_tokens_details:{cached_tokens:0}}}),{headers:{"content-type":"application/json"}});await assert.rejects(readMeasurement(response,"fixture",performance.now(),new AbortController().signal),e=>e instanceof MeasurementFailure&&e.message==="incomplete"&&e.usage?.input===39&&e.usage?.output===256);});
