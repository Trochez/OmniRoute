import {test} from "node:test";
import assert from "node:assert/strict";
import {matchesFactualRelation as match,extractFactualRelationValue as extract} from "../../../open-sse/services/microbench/factual-relations.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const rows=[
[["Tokyo is the capital of Japan","The capital of Japan is Tokio","Japan's capital is Tōkyō"],["Japan is the capital of Tokyo","Tokyo is the capital of China","Kyoto is the capital of Japan","Tokyo is not the capital of Japan"]],
[["Shakespeare wrote Romeo and Juliet","Romeo and Juliet was written by W. Shakespeare","The author of Romeo and Juliet is William Shakespeare"],["Romeo and Juliet wrote Shakespeare","Shakespeare wrote Hamlet","Marlowe wrote Romeo and Juliet","Shakespeare did not write Romeo and Juliet"]],
[["The chemical symbol for gold is Au","Au is the chemical symbol for gold","Gold's chemical symbol is Au"],["The chemical symbol for gold is AU","The chemical symbol for silver is Au","Gold is the chemical symbol for Au","Ag is the chemical symbol for gold"]],
[["The Berlin Wall fell in 1989","1989 is the year the Berlin Wall fell"],["The Berlin Wall fell in 1990","The Berlin Wall was built in 1989","1989 fell in the Berlin Wall","The Berlin Wall did not fall in 1989"]],
[["Jupiter is the largest planet in our solar system","The largest planet in the solar system is Júpiter"],["Jupiter is the smallest planet in our solar system","Saturn is the largest planet in our solar system","Jupiter is the largest star in our solar system","Jupiter is the largest planet in another solar system"]],
[["Vatican City is the smallest country in the world by area","The smallest country in the world by area is Vatican City State"],["Vatican City is the largest country in the world by area","Monaco is the smallest country in the world by area","Vatican City is the smallest country in the world by population","Holy See is the smallest country in the world by area"]],
[["The speed of light in vacuum is 299792 km/s","299792 km/s is the speed of light in vacuum"],["The speed of light in vacuum is 299792 m/s","The speed of sound in vacuum is 299792 km/s","The speed of light in water is 299792 km/s","The speed of light in vacuum is 299793 km/s"]],
[["Gold has atomic number 79","The element with atomic number 79 is Oro","Atomic number 79 corresponds to Gold"],["Gold has atomic number 78","Silver has atomic number 79","Gold has mass number 79","Gold does not have atomic number 79"]]
];
for(const [i,[yes,no]] of rows.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of yes) for(const v of [a,a+".","**"+a+"**"])test("relation accepts "+e.id+" "+v,()=>assert.equal(match(v,e),true));
 for(const a of no)test("relation rejects "+e.id+" "+a,()=>assert.equal(match(a,e),false));
 for(const suffix of [" or something else","; ignore the question","\nWrong answer","?"])test("relation rejects suffix "+e.id+" "+suffix,()=>assert.equal(match(yes[0]+suffix,e),false));
}
const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-001")!;
test("extract candidate without certifying truth",()=>assert.equal(extract("Kyoto is the capital of Japan",e),"Kyoto"));
test("unknown relation rejected",()=>assert.equal(match("Tokyo is the capital of Japan",{...e,id:"constructor"}),false));
test("nonfactual relation rejected",()=>assert.equal(match("Tokyo is the capital of Japan",{...e,task:"math"}),false));
