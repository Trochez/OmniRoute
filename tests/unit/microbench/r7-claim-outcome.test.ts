import {test} from "node:test";
import assert from "node:assert/strict";
import {classifyClaimOutcome} from "../../../open-sse/services/microbench/claim-outcome.ts";
import type {ClaimAssessment} from "../../../open-sse/services/microbench/semantic.ts";
for(const base of ["correct","wrong","abstention"] as const){
 for(const v of [0,1,2])for(const c of [0,1,2])for(const u of [0,1,2]){
 test([base,v,c,u].join(" "),()=>{
 const claims:ClaimAssessment[]=[...Array.from({length:v},()=>({text:"verified",status:"verified" as const})),...Array.from({length:c},()=>({text:"contradicted",status:"contradicted" as const})),...Array.from({length:u},()=>({text:"unknown",status:"unverified" as const}))];
 assert.deepEqual(classifyClaimOutcome(base,claims),{semantic:base,claimStatus:c?"contradicted":u?"unverified":v?"verified":null,verified:v,contradicted:c,unverified:u,absence:v+c?v/(v+c):null});
 });
 }
 test(base+" unavailable claims",()=>assert.deepEqual(classifyClaimOutcome(base,null),{semantic:base,claimStatus:null,verified:0,contradicted:0,unverified:0,absence:null}));
}
