import {test} from "node:test";
import assert from "node:assert/strict";
import {diagnoseCodeOperation as diagnose} from "../../../open-sse/services/microbench/code-diagnosis.ts";
for(const op of ["+","-","*","/","%"]){
 const ref="function sum(a,b){return a"+op+"b}";
 for(const [a,b] of [["x","y"],["A","B"],["$x","_y"]]){
 const prefix="const sum=("+a+","+b+")=>";
 const cases=[ [prefix+a+op+b,"correct"],[prefix+b+op+a,"operands"],[prefix+a+op+a,"operands"],[prefix+"missing"+op+b,"unbound"],[prefix+a+op+b+"; alert(1)","structure"],[prefix.replace("sum","Sum")+a+op+b,"name"],...["+","-","*","/","%"].filter(x=>x!==op).map(x=>[prefix+a+x+b,"operator"])];
 for(const [code,expected] of cases)test(op+" "+code,()=>assert.equal(diagnose(code,ref),expected));
 }
}
test("invalid reference",()=>assert.equal(diagnose("bad","bad"),"invalid_reference"));
