import {test} from "node:test";
import assert from "node:assert/strict";
import {isVerifiedFactualClaim as verify,assessVerifiedAdditionalClaims as assess} from "../../../open-sse/services/microbench/factual-verified-claims.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const facts=["Tokyo is a city in Japan","William Shakespeare was an English playwright","Gold has atomic number 79","The Berlin Wall fell on November 9, 1989","Jupiter is a gas giant","Vatican City is located in Rome","The speed of light in vacuum is 299792458 m/s","The chemical symbol for gold is Au"];
for(const [i,fact] of facts.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of [fact,fact+".","**"+fact+"**",e.expected])test("verified claim "+e.id+" "+a,()=>assert.equal(verify(a,e),true));
 for(const a of ["not "+fact,fact+" or unknown",fact+"?",fact+"; false",fact.slice(0,-1),"x"+fact,fact+"\u200b"])test("not verified "+e.id+" "+a,()=>assert.equal(verify(a,e),false));
 test("separate verified "+e.id,()=>assert.deepEqual(assess("Answer: "+e.expected+"; "+fact,e),[{text:fact,status:"verified"}]));
 test("separate unknown "+e.id,()=>assert.deepEqual(assess("Answer: "+e.expected+"; Unknown statement",e),[{text:"Unknown statement",status:"unverified"}]));
 test("reference binding "+e.id,()=>assert.equal(verify(fact,{...e,expected:"different"}),false));
}
