import {test} from "node:test";
import assert from "node:assert/strict";
import {factualNegationScope as scope} from "../../../open-sse/services/microbench/factual-negation.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const rows=[["Tokyo","Tokyo is not the capital of Japan"],["William Shakespeare","Shakespeare did not write Romeo and Juliet"],["Au","Gold's chemical symbol is not Au"],["1989","The Berlin Wall did not fall in 1989"],["Jupiter","Jupiter is not the largest planet in our solar system"],["Vatican City","Vatican City is not the smallest country in the world by area"],["299792","The speed of light in vacuum is not 299792 km/s"],["Gold","Gold does not have atomic number 79"]];
for(const [i,[v,negative]] of rows.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const [a,want] of [[v,"none"],["**"+v+"**","none"],["not "+v,"relevant"],["Never "+v,"relevant"],[negative,"relevant"],["not not "+v,"ambiguous"],["neither "+v+" nor another","ambiguous"],["not only "+v,"ambiguous"],[v+"; no citation provided","irrelevant"],["no source is provided\n"+v,"irrelevant"],[v+"; not sure","ambiguous"],["not "+v+"\u200b","ambiguous"]])test("negation "+e.id+" "+a,()=>assert.equal(scope(a,e),want));
}
const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-001")!;
test("contracted negation",()=>assert.equal(scope("Tokyo isn't the capital of Japan",e),"relevant"));
test("unknown negation scope",()=>assert.equal(scope("Kyoto is not the capital of Japan",e),"ambiguous"));
