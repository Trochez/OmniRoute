import type {ExerciseResult,ResponseQualityDimensions} from "./types.ts";
import {uniquePowerRows} from "./unique-power.ts";
export function qualityEvidence(rows:readonly ExerciseResult[]){
 const selected=uniquePowerRows(rows).selected.filter(r=>r.transportStatus==="ok");
 const keys=["constraints","completeness","format","instructionFollowing"] as const;
 const dimensions={} as Record<keyof ResponseQualityDimensions,{count:number;mean:number|null;coverage:number|null}>;
 let sum=0,count=0;
 for(const key of keys){
 const values=selected.map(r=>r.evaluation?.quality[key]).filter((v):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1);
 const total=values.reduce((a,b)=>a+b,0);sum+=total;count+=values.length;
 dimensions[key]={count:values.length,mean:values.length?total/values.length:null,coverage:selected.length?values.length/selected.length:null};
 }
 return {version:"r7-quality-v1",dimensions,count,possible:selected.length*keys.length,quality:count?sum/count:null,coverage:selected.length?count/(selected.length*keys.length):null};
}
