import {test} from "node:test";
import assert from "node:assert/strict";
import {isContradictedFactualClaim as contradict,assessContradictedAdditionalClaims as assess} from "../../../open-sse/services/microbench/factual-contradicted-claims.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const rows=[["Tokyo is in China","Tokyo is in Japan","Kyoto is the capital of Japan"],["William Shakespeare was not a playwright","William Shakespeare was a playwright","Christopher Marlowe wrote Romeo and Juliet"],["Gold has atomic number 78","Gold has atomic number 79","Gold's chemical symbol is Ag"],["The Berlin Wall fell on November 10, 1989","The Berlin Wall fell on November 9, 1989","The Berlin Wall fell in 1990"],["Jupiter is a terrestrial planet","Jupiter is a gas giant","Saturn is the largest planet in our solar system"],["Vatican City is located in Paris","Vatican City is located in Rome","Monaco is the smallest country in the world by area"],["The speed of light in vacuum is 299792459 m/s","The speed of light in vacuum is 299792458 m/s","The speed of light in vacuum is 299793 km/s"],["The chemical symbol for gold is Ag","The chemical symbol for gold is Au","Silver has atomic number 79"]];
for(const [i,[bad,good,wrong]] of rows.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of [bad,bad+".","**"+bad+"**",wrong,"not "+e.expected])test("contradicted "+e.id+" "+a,()=>assert.equal(contradict(a,e),true));
 for(const a of [good,e.expected,"Unknown statement",bad+"?",bad+" or unknown","not not "+e.expected,bad+"\u200b"])test("not proven false "+e.id+" "+a,()=>assert.equal(contradict(a,e),false));
 test("mixed claims "+e.id,()=>assert.deepEqual(assess("Answer: "+e.expected+"; "+good+"; "+bad+"; Unknown statement",e),[{text:good,status:"verified"},{text:bad,status:"contradicted"},{text:"Unknown statement",status:"unverified"}]));
 test("reference binding "+e.id,()=>assert.equal(contradict(bad,{...e,expected:"different"}),false));
}
