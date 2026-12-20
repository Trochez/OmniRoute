import {test} from "node:test";
import assert from "node:assert/strict";
import {consistencyEvidence} from "../../../open-sse/services/microbench/consistency.ts";
import type {ExerciseResult,SemanticStatus} from "../../../open-sse/services/microbench/types.ts";
const row=(key:string,semanticStatus:SemanticStatus,answer:string,exerciseId="e")=>({requestIdentity:{version:"r7-request-v1",runId:"r",ledgerKey:key},comparisonKey:"c",providerId:"p",modelId:"m",exerciseId,transportStatus:"ok",semanticStatus,answer} as ExerciseResult);
for(const a of ["correct","wrong","abstention","fabricated"] as const)for(const b of ["correct","wrong","abstention","fabricated"] as const)test(a+" "+b,()=>{const r=consistencyEvidence([row("1",a,"42"),row("2",b,"forty two")]);assert.equal(r.evaluable,1);assert.equal(r.consistency,Number(a==="correct"&&b==="correct"));});
test("duplicate is insufficient",()=>{const r=row("1","correct","42");assert.equal(consistencyEvidence([r,r]).consistency,null);});
test("group denominator",()=>{const r=consistencyEvidence([row("1","correct","42"),row("2","correct","42"),row("3","wrong","0","f"),row("4","wrong","0","f"),row("5","correct","42","g")]);assert.equal(r.consistency,0.5);assert.equal(r.insufficient,1);});
