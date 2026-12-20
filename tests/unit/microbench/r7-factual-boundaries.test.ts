import {test} from "node:test";
import assert from "node:assert/strict";
import {matchesCompleteFactualCandidate as match} from "../../../open-sse/services/microbench/factual-boundaries.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const valid=["Tokyo","William Shakespeare","Au","1989","Jupiter","Vatican City","299792","Gold"];
for(const [i,v] of valid.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of [v,"**"+v+"**",v+"."])test("complete accepts "+e.id+" "+a,()=>assert.equal(match(a,e),true));
 for(const a of ["x"+v,v+"x",v.slice(0,-1),v.slice(1),"not "+v,v+" or unknown",v+"?",v+"; wrong",v+"\\nwrong","("+v+")x",v+"0","0"+v])test("partial rejects "+e.id+" "+a,()=>assert.equal(match(a,e),false));
}
const light=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-007")!;
for(const a of ["299,792 km/s","The speed of light in vacuum is 299792.458 km/s"])test("complete numeric "+a,()=>assert.equal(match(a,light),true));
for(const a of ["The speed of light in vacuum is 2997920 km/s","The speed of light in vacuum is 299792 m/s","The speed of light in vacuum is 299792 km/s km/s"])test("partial numeric "+a,()=>assert.equal(match(a,light),false));
