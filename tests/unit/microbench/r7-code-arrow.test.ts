import {test} from "node:test";
import assert from "node:assert/strict";
import {matchesSumArrow as matches} from "../../../open-sse/services/microbench/code-arrow.ts";
import {matchesSumFunction} from "../../../open-sse/services/microbench/code-equivalence.ts";
for(const [a,b] of [["a","b"],["x","y"],["A","B"],["$x","_y"],["first","second"]]){
 for(const body of [a+" + "+b,"{ return "+a+" + "+b+"; }"]){
 const good="const sum = ("+a+","+b+") => "+body;
 for(const code of [good,good+";","\x60\x60\x60js\n"+good+"\n\x60\x60\x60"])test("accept "+code,()=>{assert.equal(matches(code),true);assert.equal(matchesSumFunction("function sum("+a+","+b+"){return "+a+"+"+b+"}"),true);});
 for(const code of [good.replace("sum","Sum"),good.replace("sum","add"),good.replace(" + "," - "),good.replace(" + "," * "),good.replace(" + "+b," + "+a),good.replace(" + "+b," + missing"),good+"; alert(1)",good.replace(body,b+" + "+a),good.replace(body,"{ return\n"+a+"+"+b+" }")])test("reject "+code,()=>assert.equal(matches(code),false));
 }}
test("traditional route separate",()=>assert.equal(matches("function sum(a,b){return a+b}"),false));
test("case mismatch",()=>assert.equal(matches("const sum=(a,b)=>A+B"),false));
