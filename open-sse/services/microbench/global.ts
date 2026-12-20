export type GlobalFactors={power:number|null;consistency:number|null;quality:number|null;hallucination:number|null;speed:number|null};
export function globalEvidence(f:GlobalFactors){
 const weights={power:.30,consistency:.20,quality:.20,hallucination:.15,speed:.15} as const;
 const keys=Object.keys(weights) as (keyof GlobalFactors)[];
 const missing=keys.filter(k=>typeof f[k]!=="number"||!Number.isFinite(f[k])||f[k]!<0||f[k]!>1);
 return {version:"r7-global-v1",missing,global:missing.length?null:keys.reduce((s,k)=>s+weights[k]*f[k]!,0),valid:missing.length===0};
}
