import {test} from "node:test";
import assert from "node:assert/strict";
import {classifyCodeCompleteness as classify} from "../../../open-sse/services/microbench/code-completeness.ts";
for(const [a,b] of [["a","b"],["x","y"],["A","B"],["$x","_y"]]){
 for(const code of ["function sum","function sum(","function sum("+a,"function sum("+a+",","function sum("+a+"){}","function sum("+a+","+b+")","function sum("+a+","+b+"){","function sum("+a+","+b+"){}","function sum("+a+","+b+"){return}","function sum("+a+","+b+"){return "+a+"+","function sum("+a+","+b+"){return "+a+"+"+b,"const sum=("+a+","+b+")=>","const sum=("+a+","+b+")=>"+a+"+","const sum=("+a+","+b+")=>{}","return "+a+"+"+b,a+"+"+b])test("partial "+code,()=>assert.equal(classify(code),"partial"));
 for(const code of ["function sum("+a+","+b+"){return "+a+"+"+b+"}","const sum=("+a+","+b+")=>"+a+"-"+b,"const sum=("+a+","+b+")=>missing+"+b])test("complete "+code,()=>assert.equal(classify(code),"complete"));
}
for(const code of ["","garbage","alert(1)","function sum(a,b){return a+b; alert(1)}","const sum=(a,b)=>a+b; alert(1)","\u200b","x".repeat(8193)])test("invalid "+code.slice(0,80),()=>assert.equal(classify(code),"invalid"));
