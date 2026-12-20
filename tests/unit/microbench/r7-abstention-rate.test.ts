import {test} from "node:test";
import assert from "node:assert/strict";
import {abstentionEvidence} from "../../../open-sse/services/microbench/abstention-rate.ts";
import {semanticEvaluation} from "../../../open-sse/services/microbench/semantic.ts";
import type {ExerciseResult,MicrobenchExercise} from "../../../open-sse/services/microbench/types.ts";
for(const allowed of [true,false])for(const refused of [true,false])for(const transport of ["ok","transport_failure"] as const)test(JSON.stringify([allowed,refused,transport]),()=>{
 const evaluation=semanticEvaluation({semantic:refused?"abstention":"wrong",transport,usage:"reported",allowAbstention:allowed,refused});
 const r={exerciseId:"a",transportStatus:transport,evaluation} as ExerciseResult;
 const x=abstentionEvidence([r],[{id:"a",allowAbstention:allowed} as MicrobenchExercise]);
 assert.equal(x.rate,allowed&&transport==="ok"?Number(refused):null);
});
test("legacy unknown",()=>{const x=abstentionEvidence([{exerciseId:"a",transportStatus:"ok"} as ExerciseResult],[{id:"a",allowAbstention:true} as MicrobenchExercise]);assert.equal(x.unknown,1);assert.equal(x.rate,null);});
