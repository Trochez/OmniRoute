import {test} from "node:test";
import assert from "node:assert/strict";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
import {matchesCatalogCode as matches} from "../../../open-sse/services/microbench/code-catalog.ts";
import {equivalentCodeOperations} from "../../../open-sse/services/microbench/code-semantics.ts";
import {diagnoseCodeOperation} from "../../../open-sse/services/microbench/code-diagnosis.ts";
const cases=[
 [["const sum=(x,y)=>x+y","function sum(x,y){return x+y}"],["const sum=(x,y)=>x-y","function sum(a,b){}","const sum=(a,b)=>a+a"]],
 [["8"],["9","8.0","18"]],
 [["select * from users","SELECT * FROM users ;"],["SELECT id FROM users","SELECT * FROM user","SELECT * FROM users WHERE id=1"]],
 [["const x = 42;","const flag=true"],["let x=42","const x","const return=1"]],
 [["O(log n)","O( log n )"],["O(n)","o(log n)","O(n log n)"]],
 [["def is_palindrome(x):\n    return x == x[::-1]"],["def is_palindrome(s): return s == s","def is_palindrome(s): return s == x[::-1]","def is_palindrome(for): return for == for[::-1]"]],
 [["object"],["Object","null","undefined"]],
 [["select max(salary) from employees where salary < (select max(salary) from employees)"],["SELECT MAX(salary) FROM employees","SELECT MAX(salary) FROM employees WHERE salary <= (SELECT MAX(salary) FROM employees);","SELECT MAX(salary) FROM users"]]
];
const catalog=MICROBENCH_EXERCISES.filter(e=>e.task==="code");
test("all eight catalog IDs",()=>assert.deepEqual(catalog.map(e=>e.id),cases.map((_,i)=>"mb-code-"+String(i+1).padStart(3,"0"))));
for(const [i,e] of catalog.entries()){
 for(const s of [e.expected,...cases[i][0]])for(const a of [s,"\x60\x60\x60\n"+s+"\n\x60\x60\x60"])test(e.id+" positive "+a,()=>assert.equal(matches(a,e),true));
 for(const a of [...cases[i][1],e.expected+"; alert(1)",e.expected+"\u200b","",e.expected+" extra", "x".repeat(8193)])test(e.id+" negative "+a.slice(0,100),()=>assert.equal(matches(a,e),false));
 test(e.id+" deterministic",()=>{for(let j=0;j<20;j++)assert.equal(matches(e.expected,e),true);});
}
for(const a of [...cases[0][0],...cases[0][1]])test("cross validator "+a,()=>{const e=catalog[0];assert.equal(matches(a,e),equivalentCodeOperations(a,e.expected));assert.equal(matches(a,e),diagnoseCodeOperation(a,e.expected)==="correct");});
