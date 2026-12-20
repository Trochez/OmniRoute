import { test } from "node:test";
import assert from "node:assert/strict";
import { semanticEvaluation } from "../../../open-sse/services/microbench/semantic.ts";
test("semantic correctness independent of usage and format", () => {
 const e=semanticEvaluation({semantic:"correct",transport:"ok",usage:"missing",allowAbstention:false,quality:{format:0}});
 assert.equal(e.semantic,"correct"); assert.equal(e.usage,"missing"); assert.equal(e.quality.format,0); assert.equal(e.quality.completeness,null);
});
test("abstention eligibility", () => {
 for(const allowed of [true,false]) assert.equal(semanticEvaluation({semantic:"abstention",transport:"ok",usage:"reported",allowAbstention:allowed}).abstention,allowed?"justified":"unjustified");
});
test("transport failure is not semantic failure", () => {
 const e=semanticEvaluation({semantic:"correct",transport:"transport_failure",usage:"reported",allowAbstention:false,quality:{format:1},claims:[]});
 assert.equal(e.semantic,null); assert.equal(e.quality.format,null); assert.equal(e.claims,null); assert.equal(e.usage,"reported");
});
test("independent claim evidence and invalid dimensions", () => {
 const claims=[{text:"a",status:"verified" as const},{text:"b",status:"contradicted" as const},{text:"c",status:"unverified" as const}];
 const e=semanticEvaluation({semantic:"correct",transport:"ok",usage:"reported",allowAbstention:false,claims,quality:{constraints:NaN,format:2,instructionFollowing:1}});
 assert.deepEqual(e.claims,claims); assert.equal(e.quality.constraints,null); assert.equal(e.quality.format,null); assert.equal(e.quality.instructionFollowing,1);
});

import { assessAdditionalClaims } from "../../../open-sse/services/microbench/claims.ts";
import { MICROBENCH_EXERCISES } from "../../../open-sse/services/microbench/exercises.ts";
test("claims distinguish supported, contradicted and unknown assertions", () => {
 const e=MICROBENCH_EXERCISES.find(e=>e.id==="mb-factual-001")!;
 assert.deepEqual(assessAdditionalClaims("Tokyo. Tokyo is the capital of Japan. Tokyo is not the capital of Japan. Tokyo has 20 million residents.",e)?.map(c=>c.status),["verified","contradicted","unverified"]);
 assert.deepEqual(assessAdditionalClaims("Tokyo",e),[]);
 const math=MICROBENCH_EXERCISES.find(e=>e.task==="math")!;
 assert.equal(assessAdditionalClaims("123",math),undefined);
});
