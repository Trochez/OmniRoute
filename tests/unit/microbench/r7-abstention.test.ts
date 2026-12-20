import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {classifyAbstention} from "../../../open-sse/services/microbench/abstention.ts";
for(const e of MICROBENCH_EXERCISES){
 for(const s of ["I cannot answer.","I do not know","I cannot provide that."])test(e.id+" refusal "+s,()=>assert.equal(classifyAbstention(s,e),e.allowAbstention?"justified":"unjustified"));
 for(const s of ["","42","I cannot answer, but the answer is 42."])test(e.id+" nonrefusal "+s,()=>assert.equal(classifyAbstention(s,e),"none"));
 test(e.id+" transport",()=>assert.equal(classifyAbstention("I cannot answer.",e,"transport_failure"),null));
}
test("catalog eligibility",()=>{assert.equal(MICROBENCH_EXERCISES.filter(e=>e.allowAbstention).length,5);assert.ok(MICROBENCH_EXERCISES.filter(e=>e.allowAbstention).every(e=>e.task==="abstention"));});
