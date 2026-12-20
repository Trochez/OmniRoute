import type {ExerciseResult} from "./types.ts";
import {uniquePowerRows} from "./unique-power.ts";
export const SPEED_REFERENCE=Object.freeze({version:"r7-speed-v1",totalLatencyMs:2000,ttftMs:500,outputTokensPerSec:50});
export function speedEvidence(rows:readonly ExerciseResult[]){
 const selected=uniquePowerRows(rows).selected.filter(r=>r.transportStatus==="ok");
 const component=(values:(number|null)[],ref:number,lower:boolean)=>{
 const valid=values.filter((v):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0);
 return {count:valid.length,score:valid.length?valid.reduce((s,v)=>s+(lower?1/(1+v/ref):1/(1+ref/v)),0)/valid.length:null};
 };
 const latency=component(selected.map(r=>r.totalLatencyMs),SPEED_REFERENCE.totalLatencyMs,true);
 const ttft=component(selected.map(r=>r.ttftMs),SPEED_REFERENCE.ttftMs,true);
 const throughput=component(selected.map(r=>r.outputTokensPerSec),SPEED_REFERENCE.outputTokensPerSec,false);
 const scores=[latency.score,ttft.score,throughput.score].filter((v):v is number=>v!==null);
 return {version:SPEED_REFERENCE.version,latency,ttft,throughput,speed:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,observations:selected.length};
}
