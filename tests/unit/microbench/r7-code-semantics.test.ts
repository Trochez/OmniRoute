import {test} from "node:test";
import assert from "node:assert/strict";
import {canonicalCodeOperation as canonical,equivalentCodeOperations as equivalent} from "../../../open-sse/services/microbench/code-semantics.ts";
for(const op of ["+","-","*","/","%"]){
 const ref="function sum(a,b){return a"+op+"b}";
 for(const [a,b] of [["x","y"],["A","B"],["$x","_y"]]){
 for(const code of ["function sum("+a+","+b+"){return "+a+op+b+"}","const sum=("+a+","+b+")=>"+a+op+b,"const sum=("+a+","+b+")=>{return "+a+op+b+";}"]){
 test("canonical "+code,()=>assert.deepEqual(canonical(code),{name:"sum",arity:2,operator:op,operands:[0,1]}));
 test("equivalent "+code,()=>{assert.equal(equivalent(code,ref),true);assert.equal(equivalent(ref,code),true);});
 }
 }
 for(const other of ["+","-","*","/","%"].filter(x=>x!==op))test("operator "+op+" vs "+other,()=>assert.equal(equivalent("const sum=(a,b)=>a"+other+"b",ref),false));
 for(const code of ["const sum=(a,b)=>b"+op+"a","const sum=(a,b)=>a"+op+"a","const sum=(a,b)=>A"+op+"b","const Sum=(a,b)=>a"+op+"b","const sum=(a,b)=>a"+op+"b; alert(1)"])test("reject "+code,()=>assert.equal(equivalent(code,ref),false));
}
test("unbound",()=>assert.equal(canonical("function sum(a,b){return A+B}"),null));
test("invalid pair not equivalent",()=>assert.equal(equivalent("bad","bad"),false));
test("repeated operand preserved",()=>assert.deepEqual(canonical("const sum=(a,b)=>b+b")?.operands,[1,1]));
