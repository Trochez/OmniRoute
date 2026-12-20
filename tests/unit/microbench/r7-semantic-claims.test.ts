import {test} from "node:test";
import assert from "node:assert/strict";
import {semanticEvaluation} from "../../../open-sse/services/microbench/semantic.ts";
import type {ClaimAssessment} from "../../../open-sse/services/microbench/semantic.ts";
for(const semantic of ["correct","wrong","abstention","fabricated",null] as const)for(const transport of ["ok","transport_failure"] as const)for(const usage of ["reported","missing"] as const)for(const claims of [undefined,[],[{text:"a",status:"unverified"}],[{text:"a",status:"verified"},{text:"b",status:"contradicted"},{text:"c",status:"unverified"}]] as (ClaimAssessment[]|undefined)[]){
 test(JSON.stringify([semantic,transport,usage,claims]),()=>{
 const e=semanticEvaluation({semantic,transport,usage,allowAbstention:false,claims});
 assert.equal(e.semantic,transport==="ok"?semantic:null);
 const available=transport==="ok"&&semantic!==null&&semantic!=="fabricated"&&claims!==undefined;
 if(!available){assert.equal(e.claimEvidence,null);return;}
 const v=claims.filter(c=>c.status==="verified").length,c=claims.filter(c=>c.status==="contradicted").length,u=claims.filter(c=>c.status==="unverified").length;
 assert.deepEqual(e.claimEvidence,{version:"r7-claim-outcome-v1",verified:v,contradicted:c,unverified:u,coverage:v+c+u?(v+c)/(v+c+u):null,absence:v+c?v/(v+c):null});
 assert.deepEqual(JSON.parse(JSON.stringify(e)),e);
 });
}
