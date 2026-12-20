import {test} from "node:test";
import assert from "node:assert/strict";
import {factualContradiction as check} from "../../../open-sse/services/microbench/factual-contradiction.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const rows=[["Kyoto","Kyoto is the capital of Japan"],["Christopher Marlowe","Christopher Marlowe wrote Romeo and Juliet"],["Ag","Gold's chemical symbol is Ag"],["1990","The Berlin Wall fell in 1990"],["Saturn","Saturn is the largest planet in our solar system"],["Monaco","Monaco is the smallest country in the world by area"],["299793","The speed of light in vacuum is 299793 km/s"],["Silver","Silver has atomic number 79"]];
for(const [i,[wrong,relation]] of rows.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of [wrong,relation,"not "+e.expected,e.expected+"; "+relation,relation+"\nAnswer: "+e.expected])test("contradicted "+e.id+" "+a,()=>assert.equal(check(a,e),"contradicted"));
 for(const a of [e.expected,"**"+e.expected+"**",e.expected+"; "+e.expected])test("compatible "+e.id+" "+a,()=>assert.equal(check(a,e),"compatible"));
 for(const a of ["Unknown statement",e.expected+"; Unknown statement","not not "+e.expected])test("unverified "+e.id+" "+a,()=>assert.equal(check(a,e),"unverified"));
}
