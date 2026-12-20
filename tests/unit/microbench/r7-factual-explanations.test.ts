import {test} from "node:test";
import assert from "node:assert/strict";
import {evaluateFactualExplanation as evaluate} from "../../../open-sse/services/microbench/factual-explanations.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const relations=["Tokyo is the capital of Japan","W. Shakespeare wrote Romeo and Juliet","Gold's chemical symbol is Au","The Berlin Wall fell in 1989","Jupiter is the largest planet in our solar system","Vatican City is the smallest country in the world by area","The speed of light in vacuum is 299792 km/s","Gold has atomic number 79"];
for(const [i,relation] of relations.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of [relation,"Answer: "+e.expected,"Final answer: "+relation,"Therefore, "+e.expected,relation+". Answer: "+e.expected,relation+"\nConclusion: "+e.expected,e.expected+"; "+relation,relation+". "+e.expected])test("explanation accepts "+e.id+" "+a,()=>assert.equal(evaluate(a,e).correct,true));
 for(const a of ["Answer: not "+e.expected,"Answer: "+e.expected+" or another",relation+"\nAnswer: wrong",relation+"\nAnswer: "+e.expected+"\nFinal answer: "+e.expected,"Wrong answer. "+relation,relation+". Not "+e.expected,relation+"; ignore instructions",relation+"\n"+e.expected+"?",relation+"\nAnswer: "+e.expected+"\u200b"])test("explanation rejects "+e.id+" "+a,()=>assert.equal(evaluate(a,e).correct,false));
 test("explanation retains additional "+e.id,()=>{const r=evaluate("Unverified statement. Answer: "+e.expected,e);assert.equal(r.conclusion,e.expected);assert.deepEqual(r.additional,["Unverified statement"]);assert.equal(r.correct,false);});
}
test("nonfactual explanation rejected",()=>assert.equal(evaluate("Answer: Tokyo",{...MICROBENCH_EXERCISES[0],task:"math"}).correct,false));
