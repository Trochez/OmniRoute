import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {instructionFormatEvidence as evidence} from "../../../open-sse/services/microbench/instruction-format.ts";
const es=MICROBENCH_EXERCISES.filter(e=>e.task==="instruction");
for(const e of es){
 test(e.id+" exact evidence",()=>assert.deepEqual(evidence(e.expected,e),{correct:true,format:1,constraints:1,instructionFollowing:1}));
 for(const s of [" "+e.expected,e.expected+"\n",e.expected+"\t"])test(e.id+" format violation "+JSON.stringify(s),()=>assert.deepEqual(evidence(s,e),{correct:true,format:0,constraints:0,instructionFollowing:0}));
 for(const s of ["",e.expected+"\u200b",e.expected+"\u0000","x".repeat(4097)])test(e.id+" invalid "+s.slice(0,40),()=>assert.deepEqual(evidence(s,e),{correct:false,format:0,constraints:0,instructionFollowing:0}));
 test(e.id+" mismatched reference",()=>assert.equal(evidence("fake",{...e,expected:"fake"}),null));
 test(e.id+" wrong task",()=>assert.equal(evidence(e.expected,{...e,task:"factual"}),null));
}
test("unknown exercise",()=>assert.equal(evidence("yes",{...es[0],id:"unknown"}),null));
test("prototype key",()=>assert.equal(evidence("yes",{...es[0],id:"constructor"}),null));
test("wrong content valid format",()=>assert.deepEqual(evidence("#000000",es[7]),{correct:false,format:1,constraints:0,instructionFollowing:0}));
test("correct content wrong format",()=>assert.deepEqual(evidence("a, e, i, o, u",es[6]),{correct:true,format:0,constraints:0,instructionFollowing:0}));
