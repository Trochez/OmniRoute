import {test} from "node:test";
import assert from "node:assert/strict";
import {parseCodeFunction as parse} from "../../../open-sse/services/microbench/code-structure.ts";
for(const op of ["+","-","*","/","%"])for(const [a,b] of [["a","b"],["X","Y"],["$a","_b"]])for(const [form,code] of [["function","function sum("+a+","+b+") { return "+a+op+b+"; }"],["arrow","const sum = ("+a+","+b+") => "+a+op+b],["arrow","const sum = ("+a+","+b+") => { return "+a+op+b+"; }"]]){
 test("structure "+code,()=>assert.deepEqual(parse(code),{name:"sum",parameters:[a,b],left:a,operator:op,right:b,form}));
 test("fenced "+code,()=>assert.equal(parse("\x60\x60\x60js\n"+code+"\n\x60\x60\x60")?.operator,op));
}
for(const code of ["function sum(a,a){return a+a}","function sum(a,b){return\n a+b}","function sum(a,b){return a+b; alert(1)}","function sum(a,b){return a+b} alert(1)","const sum=(a,b)=>a+b+c","const sum=(a,b)=>a.b+b","const sum=(a,b)=>a**b","const sum=(a,b)=>a+b; process.exit()","function return(a,b){return a+b}","function sum(if,b){return if+b}","function sum(a,b){return a+b","const sum=(a,b)=>eval(a)+b","const sum=(a,b)=>a+b\u200b","x".repeat(1025),"function sum(a,b,c){return a+b}","function sum(a,b){return a+b; return a-b}"])test("reject "+code.slice(0,80),()=>assert.equal(parse(code),null));
test("structural only does not certify binding",()=>assert.equal(parse("function sum(a,b){return A+B}")?.left,"A"));
