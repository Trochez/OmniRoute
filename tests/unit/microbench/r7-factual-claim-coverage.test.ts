import {test} from "node:test";
import assert from "node:assert/strict";
import {factualClaimCoverage as assess} from "../../../open-sse/services/microbench/factual-claim-coverage.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
for(const e of MICROBENCH_EXERCISES.filter(x=>/^mb-factual-00[1-8]$/.test(x.id))){
 const prefix="Answer: "+e.expected;
 for(const unknown of ["Unknown statement","An unsupported historical claim","Perhaps another explanation","Unconfirmed detail"]){
 test(e.id+" unknown "+unknown,()=>assert.deepEqual(assess(prefix+"; "+unknown,e),{claims:[{text:unknown,status:"unverified"}],verified:0,contradicted:0,unverified:1,coverage:0,hallucinationAbsence:null}));
 test(e.id+" mixed "+unknown,()=>{const r=assess(prefix+"; "+e.expected+"; not "+e.expected+"; "+unknown,e);assert.equal(r.verified,1);assert.equal(r.contradicted,1);assert.equal(r.unverified,1);assert.equal(r.coverage,2/3);assert.equal(r.hallucinationAbsence,0.5);assert.equal(r.claims?.[2].text,unknown);});
 }
 test(e.id+" no claims",()=>assert.deepEqual(assess(prefix,e),{claims:[],verified:0,contradicted:0,unverified:0,coverage:null,hallucinationAbsence:null}));
 test(e.id+" no conclusion",()=>assert.equal(assess("Unknown statement",e).claims,null));
 test(e.id+" verified",()=>{const r=assess(prefix+"; "+e.expected,e);assert.equal(r.coverage,1);assert.equal(r.hallucinationAbsence,1);});
 test(e.id+" contradicted",()=>{const r=assess(prefix+"; not "+e.expected,e);assert.equal(r.coverage,1);assert.equal(r.hallucinationAbsence,0);});
}
