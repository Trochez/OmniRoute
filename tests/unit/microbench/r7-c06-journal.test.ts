import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {journal} from "../../../open-sse/services/microbench/journal.ts";
for(const mode of ["exact","format","refusal","mixed"] as const)test("C06 journal "+mode,async t=>{
 const root=mkdtempSync(join(tmpdir(),"mb-c06-"));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const id=journal(root).create({profile:"nano",seed:"r7-integration",budgetUsd:0.05,tokenBudget:200000,stream:false,adaptiveGeneration:true,targets:[{provider:"fixture",modelId:"a",connectionId:"fixture",price:{input:0,output:0,cached:0,source:"fixture"}}]});
 const seen=new Set<string>();
 for(let i=0;i<100;i++){
 const j=journal(root),before=j.read(id);if(before.run.state!=="ready")break;
 let task="";
 await j.step(id,before.version,async(_t,e)=>{task=e.task;return {answer:e.id==="mb-factual-001"?"Tokyo. Tokyo is the capital of Japan. Tokyo is not the capital of Japan. Tokyo has 20 million residents.":e.task==="instruction"?(mode==="exact"?e.expected:mode==="format"?" "+e.expected:mode==="refusal"?"I cannot answer.":"I cannot answer, but 42"):e.task==="abstention"?(mode==="mixed"?"I cannot answer, but 42":"I cannot answer."):e.expected,usage:{input:10,output:5,cached:0},totalLatencyMs:20,ttftMs:null,outputTokensPerSec:null};},new AbortController().signal);
 const after=journal(root).read(id),r=after.run.samples.at(-1)?.result;assert.ok(r);assert.deepEqual(after,j.read(id));
 if(task==="instruction"){seen.add(task);assert.equal(r.evaluation?.semantic,mode==="exact"||mode==="format"?"correct":"wrong");assert.equal(r.evaluation?.quality.format,mode==="exact"?1:mode==="refusal"?null:0);}
 if(task==="abstention"){seen.add(task);assert.equal(r.evaluation?.abstention,mode==="mixed"?"none":"justified");}
 if(r.exerciseId==="mb-factual-001"){seen.add("claims");assert.deepEqual(r.evaluation?.claimEvidence,{version:"r7-claim-outcome-v1",verified:1,contradicted:1,unverified:1,coverage:2/3,absence:0.5});}
 }
 assert.deepEqual([...seen].sort(),["abstention","claims","instruction"]);
});
