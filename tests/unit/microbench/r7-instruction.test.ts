import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {assessInstruction} from "../../../open-sse/services/microbench/instruction-validator.ts";
const cases=[
 [["ACKNOWLEDGED"],["acknowledged","ACKNOWLEDGED!","ACKNOWLEDGED extra"]],
 [["blue, yellow, red","RED,BLUE,YELLOW"],["red,red,yellow","red,blue,green","red,blue,yellow,white"]],
 [["yes"],["YES","yes.","yes indeed"]],
 [["tsetimno"],["TSETIMNO","omnitest","tsetimno."]],
 [["42"],["042","42.0","42 is the answer"]],
 [["The sky is blue.","This works."],["Two sentences. Here.","No period","Question?"]],
 [["a,e,i,o,u"],["a,i,e,o,u","a,e,i,o","A,E,I,O,U"]],
 [["#ffffff","#FFFFFF"],["#FFF","#000000","FFFFFF"]]
];
const es=MICROBENCH_EXERCISES.filter(e=>e.task==="instruction");
test("catalog size",()=>assert.equal(es.length,8));
for(const [i,e] of es.entries()){
 for(const s of [e.expected,...cases[i][0]])test(e.id+" valid "+s,()=>assert.deepEqual(assessInstruction(s,e),{correct:true,format:true,constraints:true}));
 for(const s of [...cases[i][1],"",e.expected+"\u200b",e.expected+"\u0000","x".repeat(4097)])test(e.id+" invalid "+s.slice(0,50),()=>assert.equal(assessInstruction(s,e).constraints,false));
 for(const s of [" "+e.expected,e.expected+"\n",e.expected+"\t"])test(e.id+" outer whitespace "+JSON.stringify(s),()=>assert.deepEqual(assessInstruction(s,e),{correct:true,format:false,constraints:false}));
}
test("vowel spaces separate content and format",()=>assert.deepEqual(assessInstruction("a, e, i, o, u",es[6]),{correct:true,format:false,constraints:false}));
