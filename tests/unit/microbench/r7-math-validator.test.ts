import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeMathInput, MAX_MATH_INPUT_LENGTH } from "../../../open-sse/services/microbench/math-validator.ts";
const cases: [string,string|null][] = [
 ["  386  ","386"], ["−12","-12"], ["17 × 23 ÷ 2","17 * 23 / 2"],
 ["150\u00a0miles","150 miles"], ["x\t =  7","x = 7"],
 ["work\r\n  7","work\n7"], ["1 2","1 2"], ["1\u200b2",null],
 ["7\u202e",null], ["7\u0000",null], ["**7**","**7**"],
 ["\\boxed{7}","\\boxed{7}"], ["\\frac{1}{2}","\\frac{1}{2}"],
 ["7 or 8","7 or 8"], ["7\n8","7\n8"], ["",""],
 ["7".repeat(MAX_MATH_INPUT_LENGTH+1),null],
];
for (const [i,[input,expected]] of cases.entries()) test("math normalization case "+i,()=>{
 const actual=normalizeMathInput(input);
 assert.equal(actual,expected);
 if(actual!==null) assert.equal(normalizeMathInput(actual),actual);
});

import { validateDirectMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const directCases: [string,string,boolean][] = [
 ["386","386",true], [" 386 ","386",true], ["+0386","386",true],
 ["386.00","386",true], [".50","0.5",true], ["−12","-12",true],
 ["-0.000","0",true], ["9007199254740993","9007199254740992",false],
 ["0.10000000000000001","0.1",false], ["1386","386",false],
 ["3860","386",false], ["386 or 387","386",false], ["3 86","386",false],
 ["386\n387","386",false], ["NaN","0",false], ["Infinity","0",false],
 ["","0",false], ["386 miles","386",false], ["7/0","7",false],
 ["7","invalid",false], ["7\u200b","7",false], ["7e0","7",false],
];
for (const [i,[answer,expected,valid]] of directCases.entries()) test("direct numeric case "+i,()=>{
 assert.equal(validateDirectMathAnswer(answer,expected),valid);
});

import { validateExplainedMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const explainedCases: [string,boolean][] = [
 ["The final answer is 386.",true], ["Answer: 386",true],
 ["17 * 23 = 391\nSubtract 5.\nTherefore, 386.",true],
 ["Compute the product.\nThus, 386",true], ["Result: +0386.00",true],
 ["Conclusion: 386",true], ["So, 386",true], ["386",true],
 ["Answer: 1386",false], ["Not 386",false], ["386 is incorrect",false],
 ["Maybe 386",false], ["Answer: 386 or 387",false],
 ["Answer: 387\nFinal answer: 386",false], ["387\n386",false],
 ["Answer: 386\nExtra text",false], ["Answer: 386. Final answer: 387.",false],
 ["The answer is 386, but actually 387",false], ["Answer: 386 miles",false],
 ["The answer is 386 because of 17",false], ["Answer: 386\n386",false],
 ["Answer: 386\nAnswer: 386",false], ["Approximately 386",false],
];
for(const [i,[answer,valid]] of explainedCases.entries()) test("explained numeric case "+i,()=>{
 assert.equal(validateExplainedMathAnswer(answer,"386"),valid);
});

import { validateLatexMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const latexCases: [string,string,boolean][] = [
 ["\\(7\\)","7",true], ["\\[7\\]","7",true], ["$7$","7",true],
 ["$$7$$","7",true], ["\\[ -12.00 \\]","-12",true],
 ["\\(\\,7\\;\\)","7",true], ["$0.50$",".5",true],
 ["$9007199254740993$","9007199254740992",false],
 ["\\(7","7",false], ["7\\)","7",false], ["$7$$","7",false],
 ["\\[7\\)","7",false], ["$7$ or $8$","7",false],
 ["\\(1\\,2\\)","12",false], ["\\(7\\input{file}\\)","7",false],
 ["\\(7\\write18{cmd}\\)","7",false], ["\\(7\\)\\(8\\)","7",false],
 ["\\(7 miles\\)","7",false], ["\\(NaN\\)","7",false],
 ["\\(7\u200b\\)","7",false],
];
for(const [i,[answer,expected,valid]] of latexCases.entries()) test("latex decimal case "+i,()=>{
 assert.equal(validateLatexMathAnswer(answer,expected),valid);
});

import { validateBoxedMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const boxedCases: [string,string,boolean][] = [
 ["\\boxed{386}","386",true], ["\\(\\boxed{386}\\)","386",true],
 ["\\[\\boxed{-12.00}\\]","-12",true], ["$\\boxed{+.50}$","0.5",true],
 ["$$\\boxed{−7}$$","-7",true], ["\\boxed { 007 }","7",true],
 ["\\boxed{9007199254740993}","9007199254740992",false],
 ["\\boxed{7}\\boxed{8}","7",false], ["\\boxed{7} or 8","7",false],
 ["Not \\boxed{7}","7",false], ["\\boxed{7","7",false],
 ["\\boxed{{7}}","7",false], ["\\boxed{7}}","7",false],
 ["\\boxed{7 miles}","7",false], ["\\boxed{7\\input{x}}","7",false],
 ["\\(\\boxed{7}\\]","7",false], ["\\boxed{17}","7",false],
 ["\\boxed{7\n8}","7",false], ["\\boxed{7\u200b}","7",false],
 ["\\boxed{}","0",false],
];
for(const [i,[answer,expected,valid]] of boxedCases.entries()) test("boxed decimal case "+i,()=>{
 assert.equal(validateBoxedMathAnswer(answer,expected),valid);
});

const negativeFormats = [
 {name:"direct", wrap:(s:string)=>s, validate:validateDirectMathAnswer},
 {name:"explained", wrap:(s:string)=>"Therefore, "+s, validate:validateExplainedMathAnswer},
 {name:"latex", wrap:(s:string)=>"\\("+s+"\\)", validate:validateLatexMathAnswer},
 {name:"boxed", wrap:(s:string)=>"\\boxed{"+s+"}", validate:validateBoxedMathAnswer},
];
const negativeCases: [string,string,boolean][] = [
 ["-12","-12",true], ["−12.00","-12",true], ["-00012.0","-12",true],
 ["-.50","-0.5",true], ["-0.000","0",true], ["0","-0",true],
 ["-9007199254740993","-9007199254740993",true],
 ["-9007199254740993","-9007199254740992",false],
 ["12","-12",false], ["-12","12",false], ["--12","-12",false],
 ["+-12","-12",false], ["-+12","-12",false], ["- 12","-12",false],
 ["-12 or 12","-12",false], ["-0.0001","0",false],
 ["-12\u200b","-12",false], ["–12","-12",false],
];
for(const format of negativeFormats) for(const [i,[answer,expected,valid]] of negativeCases.entries()) test("negative "+format.name+" case "+i,()=>{
 assert.equal(format.validate(format.wrap(answer),expected),valid);
});

const decimalCases: [string,string,boolean][] = [
 ["000.5000",".5",true], ["5.","5",true], ["+.000","0",true],
 ["-000.000","0",true], ["0.000000000000000000000001","."+ "0".repeat(23)+"1",true],
 ["0.000000000000000000000001","0",false],
 ["1.00000000000000000001","1",false],
 ["123456789012345678901234567890.12345678901234567890","123456789012345678901234567890.1234567890123456789",true],
 ["123456789012345678901234567890.12345678901234567891","123456789012345678901234567890.12345678901234567890",false],
 ["0.30000000000000004","0.3",false], ["0.99999999999999999","1",false],
 ["-0.10000000000000001","-0.1",false], ["1,25","1.25",false],
 ["1.2.5","1.25",false], [".","0",false], ["1e-3","0.001",false],
 ["0."+"0".repeat(1000)+"1","."+"0".repeat(1000)+"10",true],
 ["0."+"0".repeat(4096)+"1","0",false],
];
for(const format of negativeFormats) for(const [i,[answer,expected,valid]] of decimalCases.entries()) test("decimal equivalence "+format.name+" case "+i,()=>{
 assert.equal(format.validate(format.wrap(answer),expected),valid);
});

import { parseRationalMath, validateRationalMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const rationalCases: [string,string,boolean][] = [
 ["1/2","0.5",true], ["2/4","1/2",true], ["0.5","2/4",true],
 ["-1/2","-0.5",true], ["1/-2","-1/2",true], ["-1/-2","0.5",true],
 ["7/2","3.5",true], ["0/-7","0",true], ["14/2","7",true],
 ["\\frac{14}{2}","7",true], ["-\\frac{1}{2}","-0.5",true],
 ["\\dfrac{2}{4}","0.5",true], ["\\tfrac{1}{2}","0.5",true],
 ["\\(\\frac{1}{2}\\)","0.5",true], ["$\\boxed{\\frac{2}{4}}$","0.5",true],
 ["\\boxed{1/2}","0.5",true], ["1 ÷ 2","0.5",true],
 ["9007199254740993/2","4503599627370496.5",true],
 ["9007199254740993/2","4503599627370496",false],
 ["1/3","0.3333333333333333",false], ["1/0","0",false], ["0/0","0",false],
 ["\\frac{1}{0}","1",false], ["1/2/3","0.5",false],
 ["1/2 or 2/3","0.5",false], ["Not 1/2","0.5",false],
 ["\\frac{1}{2}\\input{x}","0.5",false], ["\\frac{1}{2","0.5",false],
 ["1/2 miles","0.5",false], ["1/2","1/0",false],
 ["1/"+"9".repeat(4096),"0",false], ["1/2\n3/4","0.5",false],
 ["1.5/3","0.5",false], ["\\boxed{1/2}\\boxed{2/3}","0.5",false],
];
for(const [i,[answer,expected,valid]] of rationalCases.entries()) test("rational case "+i,()=>{
 assert.equal(validateRationalMathAnswer(answer,expected),valid);
});
test("rational canonical reduction",()=>{
 assert.deepEqual(parseRationalMath("-42/-56"),{numerator:3n,denominator:4n});
 assert.deepEqual(parseRationalMath("0/-99"),{numerator:0n,denominator:1n});
 assert.deepEqual(parseRationalMath("0.125"),{numerator:1n,denominator:8n});
});

import { validateArithmeticMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const arithmeticCases:[string,string,boolean][]=[
 ["17 × 23 − 5","386",true],["17*23-5=386","386",true],["240*0.15","36",true],
 ["2^{10}","1024",true],["\\sqrt{144}","12",true],["\\frac{12!}{10!}","132",true],
 ["x = 7","7",true],["(2+3)*4","20",true],["2+3*4","14",true],
 ["2^3^2","512",true],["-2^2","-4",true],["(-2)^2","4",true],
 ["2^-3","1/8",true],["1.5/3","0.5",true],["\\sqrt{1/4}","0.5",true],
 ["\\(2\\times 3\\)","6",true],["\\boxed{2+5}","7",true],
 ["0!","1",true],["17*23-5=387","386",false],["2+3*4","20",false],
 ["1/0","0",false],["0^-1","0",false],["\\sqrt{2}","1.414",false],
 ["\\sqrt{-1}","1",false],["257!","1",false],["2^257","1",false],
 ["2^0.5","1",false],["2**3","8",false],["7;process.exit()","7",false],
 ["require('fs')","7",false],["\\input{x}","7",false],["7 or 8","7",false],
 ["x=7 or x=-7","7",false],["y=7","7",false],["7=7=7","7",false],
 ["(".repeat(33)+"7"+")".repeat(33),"7",false],["7"+" ".repeat(1024),"7",true],
 ["1".repeat(1025),"1",false],["1 2","12",false],["3!!","6",false],
 ["1/3+1/6","0.5",true],["9007199254740993-1","9007199254740992",true],
];
for(const [i,[answer,expected,valid]] of arithmeticCases.entries()) test("arithmetic case "+i,()=>{
 assert.equal(validateArithmeticMathAnswer(answer,expected),valid);
});

import { validateUnitMathAnswer } from "../../../open-sse/services/microbench/math-validator.ts";
const unitCases:[string,string,boolean,boolean,boolean][]=[
 ["150 miles","150 miles",false,false,true],["150.00 miles","150 miles",false,false,true],
 ["150 mi","150 miles",false,false,true],["150 MILES","150 miles",false,false,true],
 ["241.4016 km","150 miles",true,false,true],["241.4016 km","150 miles",false,false,false],
 ["241401.6 m","150 miles",true,false,true],["150 km","150 miles",true,false,false],
 ["150 hours","150 miles",true,true,false],["150 miles/hour","150 miles",true,true,false],
 ["150","150 miles",false,false,false],["150","150 miles",false,true,true],
 ["151","150 miles",false,true,false],["300/2 miles","150 miles",false,false,true],
 ["\\(150\\text{miles}\\)","150 miles",false,false,true],
 ["\\boxed{150\\,\\mathrm{mi}}","150 miles",false,false,true],
 ["241.40160000000001 km","150 miles",true,false,false],
 ["150 miles or 151 miles","150 miles",true,true,false],
 ["Not 150 miles","150 miles",true,true,false],["150 constructor","150 miles",true,true,false],
 ["150 miles","150 hours",true,true,false],["-150 miles","150 miles",false,false,false],
 ["0 km","0 miles",true,false,true],["1 kilometer","1000 meters",true,false,true],
 ["1 mile","1609.344 meters",true,false,true],["150 miles extra","150 miles",true,true,false],
 ["150 miles\n150 miles","150 miles",true,true,false],["150\\input{x} miles","150 miles",true,true,false],
];
for(const [i,[answer,expected,conversion,implicit,valid]] of unitCases.entries()) test("distance unit case "+i,()=>{
 assert.equal(validateUnitMathAnswer(answer,expected,{allowConversion:conversion,allowImplicitUnit:implicit}),valid);
});

const partialFormats = [
 ...negativeFormats,
 {name:"rational",wrap:(s:string)=>s,validate:validateRationalMathAnswer},
 {name:"arithmetic",wrap:(s:string)=>s,validate:validateArithmeticMathAnswer},
 {name:"distance",wrap:(s:string)=>s+" miles",validate:(a:string,b:string)=>validateUnitMathAnswer(a,b+" miles")},
];
const partialCases:[string,boolean][]=[
 ["1386",false],["3860",false],["0.386",false],["386abc",false],
 ["abc386",false],["386 1",false],["1 386",false],["386.001",false],
 ["-386",false],["386\u200b",false],["386;1",false],["386,1",false],
 ["386",true],["386.00",true],["00386",true],
];
for(const format of partialFormats) for(const [i,[answer,valid]] of partialCases.entries()) test("whole answer "+format.name+" case "+i,()=>{
 assert.equal(format.validate(format.wrap(answer),"386"),valid);
});
test("arithmetic cannot accept a correct substring of wrong result",()=>{
 assert.equal(validateArithmeticMathAnswer("386 + 1","386"),false);
 assert.equal(validateArithmeticMathAnswer("386 = 387","386"),false);
 assert.equal(validateArithmeticMathAnswer("385 + 1","386"),true);
});

const negationCases = [
 "Not 386","386 is incorrect","The answer is not 386","386 is not the solution",
 "No, the result is not 386","386 is wrong","I reject 386","386 is false",
 "386 is invalid","386 cannot be correct","386 isn't correct","386 is not valid",
 "No 386","386 is not correct","386 is not the answer",
];
for(const format of partialFormats) for(const [i,answer] of negationCases.entries()) test("negation "+format.name+" case "+i,()=>{
 assert.equal(format.validate(format.wrap(answer),"386"),false);
});
const proseNegations=[
 "No.\n386","386 is false.\n386","386 is invalid.\n386",
 "I reject 386.\n386","386 cannot be correct.\n386","386 isn't correct.\n386",
 "386 is not correct.\n386","386 is wrong.\n386","386 ≠ 386\n386",
];
for(const [i,answer] of proseNegations.entries()) test("negated prose before conclusion "+i,()=>{
 assert.equal(validateExplainedMathAnswer(answer,"386"),false);
});
for(const format of partialFormats) test("negative sign is not negation "+format.name,()=>{
 assert.equal(format.validate(format.wrap("-386"),"-386"),true);
});
test("affirmative conclusions remain valid",()=>{
 assert.equal(validateExplainedMathAnswer("The answer is 386","386"),true);
 assert.equal(validateExplainedMathAnswer("Therefore, 386","386"),true);
});

const ambiguousCases=["386 or 387","Maybe 386","386, but actually 387","Answer: 386. Final answer: 387.","386 = 387","386 / 387","386, 387","386 ± 1","386\n387","386?","386; 387"];
for(const format of partialFormats) for(const [i,answer] of ambiguousCases.entries()) test("ambiguity "+format.name+" case "+i,()=>{
 assert.equal(format.validate(format.wrap(answer),"386"),false);
});
const ambiguousProse=["387 = 388\n386","386 = 387\n386","Possibly 386.\n386","Either 386 or 387.\n386","386 ± 1\n386","386?\n386","\\boxed{387}\n386","x = 387\n386"];
for(const [i,answer] of ambiguousProse.entries()) test("ambiguous prior conclusion "+i,()=>assert.equal(validateExplainedMathAnswer(answer,"386"),false));
test("consistent arithmetic and decimal conclusions",()=>{
 assert.equal(validateArithmeticMathAnswer("17 × 23 − 5 = 386","386"),true);
 assert.equal(validateArithmeticMathAnswer("x = 7 or x = -7","7"),false);
 assert.equal(validateArithmeticMathAnswer("\\boxed{386} \\boxed{387}","386"),false);
 assert.equal(validateExplainedMathAnswer("17 * 23 - 5 = 386\nTherefore, 386","386"),true);
 assert.equal(validateExplainedMathAnswer("386.00","386"),true);
});

const wrongUnits=["150 km","150 hours","150 miles/hour","150 kg","150 miles²","150 miles km","150 mi/s","150 m^2","150 m/s","150 mph","150 seconds","150 miles per hour","150 miles.","150 miles extra","150 miles\nkm","150 constructor","150 __proto__","150 toString","150 m\u200biles","150\\text{kg}","\\boxed{150\\mathrm{kg}}","150 mi*mi","150 miles / hours","150 miles or km","150 miles; 150 km","150 miles⁻¹","150 nautical miles"];
for(const [i,answer] of wrongUnits.entries()) for(const allowConversion of [false,true]) for(const allowImplicitUnit of [false,true]) test("wrong unit "+i+" "+allowConversion+" "+allowImplicitUnit,()=>{
 assert.equal(validateUnitMathAnswer(answer,"150 miles",{allowConversion,allowImplicitUnit}),false);
});
for(const allowConversion of [false,true]) for(const allowImplicitUnit of [false,true]) test("unit policy isolation "+allowConversion+" "+allowImplicitUnit,()=>{
 const p={allowConversion,allowImplicitUnit};
 assert.equal(validateUnitMathAnswer("241.4016 km","150 miles",p),allowConversion);
 assert.equal(validateUnitMathAnswer("150","150 miles",p),allowImplicitUnit);
 assert.equal(validateUnitMathAnswer("150 mi","150 miles",p),true);
 assert.equal(validateUnitMathAnswer("150 kg","150 miles",p),false);
});
for(const format of partialFormats.filter(f=>f.name!=="distance")) test("dimensionless rejects unit "+format.name,()=>{
 assert.equal(format.validate(format.wrap("386 miles"),"386"),false);
});

import { parseArithmeticMath } from "../../../open-sse/services/microbench/math-validator.ts";
const unsafeExpressions=["eval('386')","Function('return 386')()","globalThis.process","process.env","require('fs').readFileSync('x')","import('fs')","constructor.constructor('return 386')()","__proto__","386;throw 1","386//comment","386/*comment*/","386 && 386","386 || 386","386 ?? 386","386[0]","386.toString()","\\input{secret}","\\write18{command}","\\def\\x{386}","\\include{secret}","<script>386</script>","386\u0000","386\u202e","386\u200b","NaN","Infinity","1e999999"];
for(const format of partialFormats) for(const [i,answer] of unsafeExpressions.entries()) test("unsafe expression "+format.name+" "+i,()=>assert.equal(format.validate(format.wrap(answer),"386"),false));
const resourceCases=["(".repeat(33)+"1"+")".repeat(33),"1^".repeat(33)+"1","2^257","2^-257","257!","(2^256)^256","1/0","\\sqrt{-1}","\\sqrt{2}","1".repeat(1025),"\\boxed{".repeat(33)+"1"+"}".repeat(33),"1+".repeat(512)+"1"];
for(const [i,answer] of resourceCases.entries()) test("resource bound "+i,()=>assert.equal(parseArithmeticMath(answer),null));
test("valid resource boundaries",()=>{
 assert.notEqual(parseArithmeticMath("(".repeat(32)+"1"+")".repeat(32)),null);
 assert.notEqual(parseArithmeticMath("256!"),null);
 assert.notEqual(parseArithmeticMath("2^256"),null);
 assert.equal(validateArithmeticMathAnswer("1+".repeat(511)+"1","512"),true);
});
test("malformed runtime input fails closed",()=>{
 for(const input of [null,undefined,123,{},[]]) assert.equal(normalizeMathInput(input as string),null);
});
test("long latex spacing is handled without ambiguous repetition",()=>{
 assert.equal(validateLatexMathAnswer("\\,".repeat(1900)+"386","386"),true);
 assert.equal(validateLatexMathAnswer("\\,".repeat(1900)+"386x","386"),false);
});
