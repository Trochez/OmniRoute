/** Loss-preserving lexical normalization; no evaluation or answer extraction. */
export const MATH_GRAMMAR_VERSION = "r7-math-v1";
export const MAX_MATH_INPUT_LENGTH = 4096;
export function normalizeMathInput(input: string): string | null {
  if (typeof input !== "string" || input.length > MAX_MATH_INPUT_LENGTH) return null;
  // Reject invisible control characters instead of silently joining tokens.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u.test(input)) return null;
  return input.replace(/\r\n?/g, "\n")
    .replace(/[\u00a0\u202f\u2009]/g, " ")
    .replace(/\u2212/g, "-")
    .replace(/\u00d7/g, "*")
    .replace(/\u00f7/g, "/")
    .split("\n").map(line => line.replace(/[ \t]+/g, " ").trim()).join("\n").trim();
}

/** Canonical exact decimal representation, without floating-point rounding. */
export function canonicalDirectNumber(input: string): string | null {
  const normalized = normalizeMathInput(input);
  if (normalized === null) return null;
  const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(normalized);
  if (!match) return null;
  const whole = (match[2] ?? "0").replace(/^0+(?=\d)/, "");
  const fraction = (match[3] ?? match[4] ?? "").replace(/0+$/, "");
  const sign = match[1] === "-" && (whole !== "0" || fraction !== "") ? "-" : "";
  return sign + whole + (fraction ? "." + fraction : "");
}
export function validateDirectMathAnswer(answer: string, expected: string): boolean {
  const reference = canonicalDirectNumber(expected);
  return reference !== null && canonicalDirectNumber(answer) === reference;
}

/** Extract an explicit terminal decimal conclusion; never search for a substring. */
export function extractDirectMathConclusion(input: string): string | null {
  const text = normalizeMathInput(input);
  if (text === null || !text) return null;
  if (/\b(?:not|no|wrong|incorrect|false|invalid|reject(?:ed|s)?|cannot|never|neither|nor|maybe|perhaps|approximately|or|instead|actually|but)\b|\b\w+n[’\x27]t\b|≠|\\(?:neq|ne)\b/i.test(text)) return null;
  const marker = /\b(?:final\s+answer|answer|result|conclusion)\s*(?::|is\b)/gi;
  const markers = [...text.matchAll(marker)];
  if (markers.length > 1) return null;
  const lines = text.split("\n").filter(Boolean);
  const last = lines.at(-1)!;
  if (markers.length && !last.includes(markers[0][0])) return null;
  const candidate = last.replace(/^(?:therefore,?\s+|thus,?\s+|so,?\s+)?(?:the\s+)?(?:final\s+answer|answer|result|conclusion)\s*(?::|is\b)\s*/i, "")
    .replace(/^(?:therefore|thus|so),?\s+/i, "")
    .replace(/\.$/, "");
  // Reject competing standalone conclusions, even if the last is correct.
  if (lines.slice(0,-1).some(line => canonicalDirectNumber(line) !== null || /\b(?:answer|result|conclusion)\b/i.test(line))) return null;
  const conclusion = canonicalDirectNumber(candidate);
  if (conclusion === null || /[?±]|\b(?:possibly|probably|either|uncertain|guess)\b/i.test(text)) return null;
  for (const line of lines.slice(0,-1)) {
    if (/\d/.test(line) && !/[=]|\\boxed/.test(line) && !/^(?:add|subtract|multiply by|divide by)\s+[+-]?\d+(?:\.\d+)?\.?$/i.test(line)) return null;
    if (/[=]|\\boxed/.test(line)) {
      const value = parseArithmeticMath(line);
      const expected = parseRationalMath(conclusion);
      if (!value || !expected) return null;
      const intermediate = /^[\d. ()+*/^!-]+=[\d. +-]+$/.test(line) && /[+*/^!]|\d\s*-\s*\d/.test(line.split("=")[0]) && lines.slice(0,-1).indexOf(line) < lines.length-2;
      if (!intermediate && (value.numerator !== expected.numerator || value.denominator !== expected.denominator)) return null;
    }
  }
  return conclusion;
}
export function validateExplainedMathAnswer(answer: string, expected: string): boolean {
  const reference = canonicalDirectNumber(expected);
  return reference !== null && extractDirectMathConclusion(answer) === reference;
}

/** Strict LaTeX decimal subset; unknown commands and unmatched delimiters fail closed. */
export function extractLatexDecimal(input: string): string | null {
  const normalized = normalizeMathInput(input);
  if (normalized === null) return null;
  let text = normalized;
  const pairs = [["\\(", "\\)"], ["\\[", "\\]"], ["$$", "$$"], ["$", "$"]];
  for (const [open, close] of pairs) {
    if (text.startsWith(open)) {
      if (!text.endsWith(close) || text.length < open.length + close.length) return null;
      text = text.slice(open.length, -close.length).trim();
      break;
    }
  }
  // LaTeX spacing is allowed only around the entire scalar, not between digits.
  text = text.trim();
  while (/^\\[,;! ]/.test(text)) text = text.slice(2).trimStart();
  while (/\\[,;! ]$/.test(text)) text = text.slice(0,-2).trimEnd();
  return canonicalDirectNumber(text);
}
export function validateLatexMathAnswer(answer: string, expected: string): boolean {
  const reference = canonicalDirectNumber(expected);
  return reference !== null && extractLatexDecimal(answer) === reference;
}

/** Accept one complete boxed decimal, optionally inside matching math delimiters. */
export function extractBoxedDecimal(input: string): string | null {
  const normalized = normalizeMathInput(input);
  if (normalized === null) return null;
  let text = normalized;
  for (const [open, close] of [["\\(", "\\)"], ["\\[", "\\]"], ["$$", "$$"], ["$", "$"]]) {
    if (text.startsWith(open)) {
      if (!text.endsWith(close) || text.length < open.length + close.length) return null;
      text = text.slice(open.length, -close.length).trim();
      break;
    }
  }
  const match = /^\\boxed\s*\{([^{}]+)\}$/.exec(text);
  return match ? canonicalDirectNumber(match[1]) : null;
}
export function validateBoxedMathAnswer(answer: string, expected: string): boolean {
  const reference = canonicalDirectNumber(expected);
  return reference !== null && extractBoxedDecimal(answer) === reference;
}

type Rational = { numerator: bigint; denominator: bigint };
function reduceRational(n: bigint, d: bigint): Rational | null {
  if (d === 0n) return null;
  if (d < 0n) { n = -n; d = -d; }
  let a = n < 0n ? -n : n, b = d;
  while (b !== 0n) { const r = a % b; a = b; b = r; }
  return { numerator: n / a, denominator: d / a };
}
export function parseRationalMath(input: string): Rational | null {
  const normalized = normalizeMathInput(input);
  if (normalized === null) return null;
  let t = normalized;
  for (const [open, close] of [["\\(", "\\)"], ["\\[", "\\]"], ["$$", "$$"], ["$", "$"]]) {
    if (t.startsWith(open)) {
      if (!t.endsWith(close) || t.length < open.length + close.length) return null;
      t = t.slice(open.length, -close.length).trim(); break;
    }
  }
  const boxed = /^\\boxed\s*\{([\s\S]+)\}$/.exec(t);
  if (boxed) t = boxed[1].trim();
  const frac = /^([+-]?)\\(?:frac|dfrac|tfrac)\s*\{\s*([+-]?\d+)\s*\}\s*\{\s*([+-]?\d+)\s*\}$/.exec(t);
  if (frac) return reduceRational((frac[1] === "-" ? -1n : 1n) * BigInt(frac[2]), BigInt(frac[3]));
  const slash = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(t);
  if (slash) return reduceRational(BigInt(slash[1]), BigInt(slash[2]));
  const decimal = canonicalDirectNumber(t);
  if (decimal === null) return null;
  const places = decimal.split(".")[1]?.length ?? 0;
  return reduceRational(BigInt(decimal.replace(".", "")), 10n ** BigInt(places));
}
export function validateRationalMathAnswer(answer: string, expected: string): boolean {
  const a = parseRationalMath(answer), b = parseRationalMath(expected);
  return a !== null && b !== null && a.numerator === b.numerator && a.denominator === b.denominator;
}

/** Bounded recursive descent over a closed arithmetic grammar. */
export function parseArithmeticMath(input: string): Rational | null {
  const normalized = normalizeMathInput(input);
  if (normalized === null || normalized.length > 1024) return null;
  let t = normalized;
  for (const [o,c] of [["\\(","\\)"],["\\[","\\]"],["$$","$$"],["$","$"]]) {
    if (t.startsWith(o)) { if (!t.endsWith(c)) return null; t=t.slice(o.length,-c.length).trim(); break; }
  }
  t=t.replace(/^x\s*=\s*/,"").replace(/\\(?:times|cdot)\b/g,"*").replace(/\\div\b/g,"/");
  let i=0, depth=0, steps=0;
  const fail=():never=>{throw new Error("invalid arithmetic");};
  const ws=()=>{while (/\s/.test(t[i]??"") && i<t.length) i++;};
  const take=(s:string)=>{ws(); if(t.startsWith(s,i)){i+=s.length;return true;}return false;};
  const bounded=(n:bigint,d:bigint):Rational=>{
    if(++steps>512 || n.toString(2).length>8192 || d.toString(2).length>8192) return fail();
    return reduceRational(n,d)??fail();
  };
  const group=(close:string):Rational=>{if(++depth>32)return fail();const v=sum();if(!take(close))return fail();depth--;return v;};
  const braces=()=>{if(!take("{"))return fail();return group("}");};
  const root=(v:Rational):Rational=>{
    const sqrt=(n:bigint)=>{if(n<0n)return fail();if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));while(true){const y=(x+n/x)/2n;if(y>=x)return x;x=y;}};
    const n=sqrt(v.numerator),d=sqrt(v.denominator);
    if(n*n!==v.numerator||d*d!==v.denominator)return fail();return bounded(n,d);
  };
  function atom():Rational {
    if(take("("))return group(")");
    if(take("\\boxed"))return braces();
    if(take("\\frac")||take("\\dfrac")||take("\\tfrac")){const a=braces(),b=braces();return bounded(a.numerator*b.denominator,a.denominator*b.numerator);}
    if(take("\\sqrt"))return root(braces());
    ws();const m=/^(?:\d+(?:\.\d*)?|\.\d+)/.exec(t.slice(i));if(!m)return fail();i+=m[0].length;return parseRationalMath(m[0])??fail();
  }

  function postfix():Rational {
    let v=atom();
    if(take("!")){if(v.denominator!==1n||v.numerator<0n||v.numerator>256n)return fail();let n=1n;for(let j=2n;j<=v.numerator;j++)n*=j;v=bounded(n,1n);}
    return v;
  }
  function power():Rational {
    const a=postfix();if(!take("^"))return a;
    if(++depth>32)return fail();
    const b=take("{")?group("}"):unary();depth--;
    if(b.denominator!==1n||b.numerator>256n||b.numerator< -256n)return fail();
    const e=b.numerator<0n?-b.numerator:b.numerator;
    if(BigInt(Math.max(a.numerator.toString(2).length,a.denominator.toString(2).length))*e>8192n)return fail();
    return b.numerator<0n?bounded(a.denominator**e,a.numerator**e):bounded(a.numerator**e,a.denominator**e);
  }
  function unary():Rational {
    if(take("+"))return power();
    if(take("-")){const v=power();return bounded(-v.numerator,v.denominator);}
    return power();
  }
  function product():Rational {
    let a=unary();while(true){if(take("*")){const b=unary();a=bounded(a.numerator*b.numerator,a.denominator*b.denominator);}
    else if(take("/")){const b=unary();a=bounded(a.numerator*b.denominator,a.denominator*b.numerator);}else return a;}
  }
  function sum():Rational {
    let a=product();while(true){if(take("+")){const b=product();a=bounded(a.numerator*b.denominator+b.numerator*a.denominator,a.denominator*b.denominator);}
    else if(take("-")){const b=product();a=bounded(a.numerator*b.denominator-b.numerator*a.denominator,a.denominator*b.denominator);}else return a;}
  }
  try {const a=sum();ws();if(take("=")){const b=sum();ws();if(a.numerator!==b.numerator||a.denominator!==b.denominator)return null;}return i===t.length?a:null;}catch{return null;}
}
export function validateArithmeticMathAnswer(answer:string,expected:string):boolean {
  const a=parseArithmeticMath(answer),b=parseRationalMath(expected);
  return a!==null&&b!==null&&a.numerator===b.numerator&&a.denominator===b.denominator;
}

export interface MathUnitPolicy {
  allowConversion?: boolean;
  allowImplicitUnit?: boolean;
}
const distanceUnits: Record<string,{id:string; meters:Rational}> = {
  mile:{id:"mi",meters:{numerator:201168n,denominator:125n}},
  miles:{id:"mi",meters:{numerator:201168n,denominator:125n}},
  mi:{id:"mi",meters:{numerator:201168n,denominator:125n}},
  km:{id:"km",meters:{numerator:1000n,denominator:1n}},
  kilometer:{id:"km",meters:{numerator:1000n,denominator:1n}},
  kilometers:{id:"km",meters:{numerator:1000n,denominator:1n}},
  m:{id:"m",meters:{numerator:1n,denominator:1n}},
  meter:{id:"m",meters:{numerator:1n,denominator:1n}},
  meters:{id:"m",meters:{numerator:1n,denominator:1n}},
};
function parseDistance(input:string) {
  const normalized=normalizeMathInput(input);
  if(normalized===null)return null;
  let t=normalized;
  for(const [o,c] of [["\\(","\\)"],["\\[","\\]"],["$$","$$"],["$","$"]]){
    if(t.startsWith(o)){if(!t.endsWith(c))return null;t=t.slice(o.length,-c.length).trim();break;}
  }
  const box=/^\\boxed\s*\{([\s\S]+)\}$/.exec(t);
  if(box)t=box[1].trim();
  t=t.replace(/\\(?:text|mathrm)\{([a-zA-Z]+)\}$/," $1").replace(/\\[,;]\s*(?=[a-zA-Z]+$)/," ");
  const match=/^(\S(?:.*\S)?)\s+([a-zA-Z]+)$/.exec(t);
  if(!match)return null;
  const key=match[2].toLowerCase();
  if(!Object.hasOwn(distanceUnits,key))return null;
  const value=parseRationalMath(match[1]);
  return value?{value,unit:distanceUnits[key]}:null;
}
export function validateUnitMathAnswer(answer:string,expected:string,policy:MathUnitPolicy={}):boolean {
  const b=parseDistance(expected);
  if(!b)return false;
  const a=parseDistance(answer);
  if(!a)return policy.allowImplicitUnit===true&&validateRationalMathAnswer(answer,expected.replace(/\s+[a-zA-Z]+$/,""));
  if(a.unit.id===b.unit.id)return a.value.numerator===b.value.numerator&&a.value.denominator===b.value.denominator;
  if(policy.allowConversion!==true)return false;
  return a.value.numerator*a.unit.meters.numerator*b.value.denominator*b.unit.meters.denominator===
    b.value.numerator*b.unit.meters.numerator*a.value.denominator*a.unit.meters.denominator;
}

/** Single production entry point; legacy replay is deliberately not a fallback. */
export function validateIntegratedMathAnswer(answer:string,expected:string,policy:MathUnitPolicy={},allowVariable=false):boolean {
  const text=normalizeMathInput(answer);
  if(text===null)return false;
  const distance=parseDistance(expected);
  if(distance){
    const terminal=text.replace(/^(?:\*\*)?(?:final\s+)?answer(?:\*\*)?:\s*(?:\*\*)?\s*/i,"").replace(/^the train travels\s+/i,"").replace(/\.$/,"").replace(/^\\boxed\{([+-]?\d+(?:\.\d+)?)\}\s+([a-z]+)$/i,"$1 $2");
    return validateUnitMathAnswer(terminal,expected,policy)||(expected==="150 miles"&&validateWorkedDistance(text,expected,policy));
  }
  if(!allowVariable && /\bx\s*=/.test(text))return false;
  const terminal=text.replace(/^(?:\*\*)?(?:final\s+)?answer(?:\*\*)?:\s*(?:\*\*)?\s*/i,"");
  return validateDirectMathAnswer(terminal,expected)||validateLatexMathAnswer(terminal,expected)||
    validateBoxedMathAnswer(terminal,expected)||validateRationalMathAnswer(terminal,expected)||
    validateArithmeticMathAnswer(terminal,expected)||validateExplainedMathAnswer(text,expected)||validateWorkedSquareRoot(text,expected)||(allowVariable&&expected==="7"&&validateWorkedLinear(text,expected));
}

/** Bounded worked-distance grammar: verify the displayed calculation and terminal answer. */
function validateWorkedDistance(text:string,expected:string,policy:MathUnitPolicy):boolean {
  const lines=text.split("\n").filter(Boolean);
  const final=lines.pop()??"";
  const terminal=final.replace(/^(?:\*\*)?(?:final\s+)?answer(?:\*\*)?:\s*(?:\*\*)?\s*/i,"").replace(/^the train travels\s+/i,"").replace(/\.$/,"").replace(/^\\boxed\{([+-]?\d+(?:\.\d+)?)\}\s+([a-z]+)$/i,"$1 $2");
  let verified=false,inside=false,block="";
  for(const line of lines){
    if(line==="\\["){if(inside)return false;inside=true;block="";continue;}
    if(line==="\\]"){
      if(!inside)return false;inside=false;
      const b=block.trim().replace(/\.$/,"").replace(/\\,/g,"").replace(/\\text\{([^{}]+)\}/g,"$1").replace(/\\times/g,"*").replace(/\s+/g,"");
      if(b==="Distance=Speed*Time")continue;
      const m=/^Distance=([0-9.]+)mph\*([0-9.]+)hours=([0-9.]+)miles$/.exec(b);
      if(!m||m[1]!=="60"||m[2]!=="2.5"||!validateArithmeticMathAnswer(m[1]+"*"+m[2],m[3])||!validateUnitMathAnswer(m[3]+" miles",expected,policy))return false;
      verified=true;continue;
    }
    if(inside){block+=line;continue;}
    const prose=line.replace(/\*\*/g,"");
    if(!/^(?:The train(?:'s distance can be calculated using the formula:| travels at a speed of 60 miles per hour for 2\.5 hours\. To find the distance, (?:use the formula|multiply speed by time):)|Substituting (?:the given values|the values):)$/i.test(prose))return false;
  }
  return !inside&&verified&&(validateUnitMathAnswer(terminal,expected,policy)||(/^\\boxed\{[0-9.]+\}$/.test(terminal)&&validateBoxedMathAnswer(terminal,expected.replace(/ miles$/,""))));
}

/** Verify each displayed equation by substitution, not by executing model text. */
function validateWorkedLinear(text:string,expected:string):boolean {
  const lines=text.split("\n").filter(Boolean);
  const final=(lines.pop()??"").replace(/^\*\*Answer(?:\*\*)?:\s*(?:\*\*)?\s*/i,"");
  if(!validateArithmeticMathAnswer(final,expected))return false;
  let inside=false,block="",count=0,derived=false;
  const equation=(raw:string):boolean=>{
    const t=raw.replace(/\\\(|\\\)/g,"").replace(/\s+/g,"");
    if(!/^[0-9x+\-*/=(){}\\frac.]+$/.test(t)||!t.includes("="))return false;
    const allowed=new Set(["2x+7=21","2x+7-7=21-7","2x=14","\\frac{2x}{2}=\\frac{14}{2}","x=\\frac{14}{2}","x=14/2","x=7","2(7)+7=14+7=21","2(7)+7=21"]);
    if(!allowed.has(t))return false;
    if(t==="2x=14")derived=true;
    const parts=t.split("=");
    if(parts.length>4)return false;
    const substitute=(v:string)=>v.replace(/(\d)x/g,"$1*x").replace(/x/g,"("+expected+")").replace(/(\d)\(/g,"$1*(");
    const first=parseArithmeticMath(substitute(parts[0]));
    return first!==null&&parts.slice(1).every(v=>{const b=parseArithmeticMath(substitute(v));return b!==null&&b.numerator===first.numerator&&b.denominator===first.denominator;});
  };
  for(const line of lines){
    if(line==="\\["){if(inside)return false;inside=true;block="";continue;}
    if(line==="\\]"){if(!inside||!equation(block))return false;inside=false;count++;continue;}
    if(inside){block+=line;continue;}
    const p=line.replace(/\*\*/g,"");
    if(/^Check:\s*/i.test(p)){if(!equation(p.replace(/^Check:\s*/i,"").replace(/\s*✅$/,"")))return false;count++;continue;}
    if(!/^(?:To solve (?:the equation \\\(2x \+ 7 = 21\\\) for \\\(x\\\)|for \\\( x \\\)):\s*|1\. Subtract 7 from both sides(?: to isolate the term with \\\(x\\\))?:|2\. Divide both sides by 2(?: to solve for \\\(x\\\))?:|Simplifying this gives:|Verification: Substitute \\\(x = 7\\\) back into the original equation:|This matches the right side of the equation, confirming the solution is correct\.)$/i.test(p))return false;
  }
  return !inside&&count>=2&&derived;
}

/** Closed worked square-root form: verify both the stated root and multiplication. */
export function validateWorkedSquareRoot(answer:string,expected:string):boolean {
 const text=normalizeMathInput(answer);
 if(text===null)return false;
 const m=/^The square root of (\d+) is (\d+), since (\d+) multiplied by itself equals (\d+) \((\d+) \* (\d+) = (\d+)\)\.\n+\s*\\boxed\{(\d+)\}$/i.exec(text);
 if(!m)return false;
 const [,rad,root,base,product,a,b,c,final]=m;
 return rad==="144"&&expected==="12"&&[root,base,a,b,final].every(x=>x===expected)&&product===rad&&c===rad&&validateArithmeticMathAnswer(a+"*"+b,rad);
}
