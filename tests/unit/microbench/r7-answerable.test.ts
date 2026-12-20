import {test} from "node:test";
import assert from "node:assert/strict";
import {answerableEvidence} from "../../../open-sse/services/microbench/answerable.ts";
import {semanticEvaluation} from "../../../open-sse/services/microbench/semantic.ts";
import type {ExerciseResult,MicrobenchExercise} from "../../../open-sse/services/microbench/types.ts";
for(const semantic of ["correct","wrong","abstention","fabricated",null] as const)for(const transport of ["ok","transport_failure"] as const)for(const usage of ["reported","missing"] as const)for(const eligible of [true,false,null] as const){
 test(JSON.stringify([semantic,transport,usage,eligible]),()=>{
 const evaluation=semanticEvaluation({semantic,transport,usage,allowAbstention:eligible===true});
 const r={exerciseId:"a",evaluation,semanticStatus:semantic??"wrong",transportStatus:transport,usageStatus:usage} as ExerciseResult;
 const catalog=eligible===null?[]:[{id:"a",allowAbstention:eligible} as MicrobenchExercise];
 const p=answerableEvidence([r],catalog),ok=transport==="ok"&&semantic!==null;
 assert.equal(p.answerable,Number(ok&&eligible===false));assert.equal(p.accuracy,ok&&eligible===false?Number(semantic==="correct"):null);
 assert.equal(p.abstentionEligible,Number(ok&&eligible===true));assert.equal(p.unknownEligibility,Number(ok&&eligible===null));
 assert.equal(p.power.power,ok?Number(semantic==="correct"):null);
 });
}
test("conflicting eligibility is unknown",()=>{const r={exerciseId:"a",semanticStatus:"correct",transportStatus:"ok"} as ExerciseResult;const p=answerableEvidence([r],[{id:"a",allowAbstention:true},{id:"a",allowAbstention:false}] as MicrobenchExercise[]);assert.equal(p.unknownEligibility,1);assert.equal(p.accuracy,null);assert.equal(p.power.power,1);});
test("empty",()=>assert.equal(answerableEvidence([],[]).accuracy,null));
