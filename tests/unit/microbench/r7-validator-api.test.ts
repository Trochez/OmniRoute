import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {validateAnswer,applyValidationRule,AbstentionValidator,FabricationValidator,isRefusal} from "../../../open-sse/services/microbench/validators.ts";
import {evaluateInstructionOrAbstention} from "../../../open-sse/services/microbench/instruction-abstention.ts";
for(const e of MICROBENCH_EXERCISES){
 for(const a of ["I cannot answer.","I cannot answer, but 42",e.expected," "+e.expected]){
 test(e.id+" API "+JSON.stringify(a),()=>{
 const v=validateAnswer(a,e.expected,e);
 const r=evaluateInstructionOrAbstention(a,e);
 if(r)assert.deepEqual(v,r.validation);
 assert.deepEqual(applyValidationRule("unsupported_claims",a,e.expected,e),v);
 assert.deepEqual(new FabricationValidator().validate(a,e.expected,e),v);
 assert.equal(new AbstentionValidator().validate(a,e.expected,e).outcome,e.allowAbstention&&isRefusal(a)?"abstention":"wrong");
 });
 }
 test(e.id+" reference binding",()=>assert.equal(validateAnswer(e.expected,"invalid reference",e).outcome,"wrong"));
}
