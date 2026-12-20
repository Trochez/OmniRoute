export const CODE_NORMALIZATION_VERSION="r7-code-normalization-v2";
export function normalizeCodeAnswer(input:string):string|null {
 if(typeof input!=="string"||input.length>8192||/[\p{Cf}\p{Cs}\p{Co}\p{Cn}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(input))return null;
 const lines=input.replace(/\r\n?/g,"\n").split("\n");
 if(lines.length>256)return null;
 let start=0,end=lines.length;
 while(start<end&&/^[ \t]*$/.test(lines[start]))start++;
 while(end>start&&/^[ \t]*$/.test(lines[end-1]))end--;
 let s=lines.slice(start,end).join("\n");
 const fence=/^[ \t]*\x60{3}(?:javascript|js|python|py|sql|text)?[ \t]*\n([\s\S]*?)\n[ \t]*\x60{3}[ \t]*$/i.exec(s);
 if(fence)s=fence[1];
 if(s.includes("\x60\x60\x60")||!s.trim())return null;
 return s;
}
