import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizeCodeAnswer as normalize} from "../../../open-sse/services/microbench/code-normalization.ts";
import {parseCodeFunction as parse} from "../../../open-sse/services/microbench/code-structure.ts";
import {classifyCodeCompleteness as classify} from "../../../open-sse/services/microbench/code-completeness.ts";
import {diagnoseCodeOperation as diagnose} from "../../../open-sse/services/microbench/code-diagnosis.ts";
const ref="function sum(a,b){return a+b}";
for(const payload of ["; globalThis.__mbProbe=1","; eval('1')","; require('fs')","; import('fs')","; process.exit()","; new Function('return 1')","\u202e","\u200b","\u0000","\ud800","; // extra","; /* extra */"]){
 test("reject suffix "+JSON.stringify(payload),()=>{assert.equal(parse(ref+payload),null);assert.notEqual(diagnose(ref+payload,ref),"correct");assert.notEqual(classify(ref+payload),"complete");});
}
for(const n of [64,128,256,512,1024,4096,8192]){
 test("bounded whitespace "+n,()=>{const x="function sum(a,b){return "+ " ".repeat(n)+"!";assert.equal(parse(x),null);assert.equal(classify(x),"invalid");assert.equal(normalize(" ".repeat(n)),null);});
}
test("line limit",()=>{assert.equal(normalize("x\n".repeat(256)),null);assert.notEqual(normalize("x\n".repeat(255)+"x"),null);});
test("determinism",()=>{for(let i=0;i<100;i++)assert.equal(diagnose(ref,ref),"correct");});
test("no side effects",()=>{const g=globalThis as typeof globalThis & {__mbProbe?:number};assert.equal(g.__mbProbe,undefined);diagnose(ref+"; globalThis.__mbProbe=1",ref);assert.equal(g.__mbProbe,undefined);});
