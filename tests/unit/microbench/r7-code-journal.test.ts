import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {journal} from "../../../open-sse/services/microbench/journal.ts";
test("code evaluation survives journal reload",async t=>{
 const root=mkdtempSync(join(tmpdir(),"mb-code-"));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const id=journal(root).create({profile:"nano",seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});
 let seen=0;
 for(let i=0;i<100;i++){
 const j=journal(root),before=j.read(id);
 if(before.run.state!=="ready")break;
 await j.step(id,before.version,async(_t,e)=>({answer:e.id==="mb-code-001"?"const sum=(x,y)=>x+y":e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null}),new AbortController().signal);
 const after=journal(root).read(id);
 const r=after.run.samples.at(-1)?.result;
 if(r?.exerciseId==="mb-code-001"){assert.equal(r.evaluation?.semantic,"correct");assert.equal(r.evaluation?.quality.completeness,1);assert.equal(r.detail,"code match");seen++;}
 assert.deepEqual(after,j.read(id));
 }
 assert.ok(seen>0);
});
