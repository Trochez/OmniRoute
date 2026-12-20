import {test} from "node:test";
import assert from "node:assert/strict";
import {matchesSumFunction as matches} from "../../../open-sse/services/microbench/code-equivalence.ts";
for(const [a,b] of [["a","b"],["x","y"],["A","B"],["$x","_y"],["first","second"],["a1","b2"]]){
 const good="function sum("+a+","+b+") { return "+a+" + "+b+"; }";
 for(const code of [good,good.replace(" {","\n{"),"\x60\x60\x60js\n"+good+"\n\x60\x60\x60",good.replace(";","")])test("accept "+code,()=>assert.equal(matches(code),true));
 for(const code of [good.replace("sum(","Sum("),good.replace("sum(","add("),good.replace(" + "," - "),good.replace(" + "," * "),good.replace("return "+a,"return missing"),good.replace(" + "+b," + "+a),good.replace("return "+a,"return "+a.toLowerCase()+"Z"),good.replace(" + "+b," + missing"),good+"; alert(1)",good.replace("return "+a,"return\n"+a)])test("reject "+code,()=>assert.equal(matches(code),false));
}
test("arrow deferred",()=>assert.equal(matches("const sum=(a,b)=>a+b"),false));
test("operand order preserved",()=>assert.equal(matches("function sum(a,b){return b+a}"),false));
test("case mismatch",()=>assert.equal(matches("function sum(a,b){return A+B}"),false));
