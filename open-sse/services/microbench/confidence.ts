export function wilson95(correct:number,total:number){
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(correct)||total<=0||correct<0||correct>total)return null;
 const z=1.96,p=correct/total,d=1+z*z/total,c=(p+z*z/(2*total))/d,h=z*Math.sqrt(p*(1-p)/total+z*z/(4*total*total))/d;
 return {low:Math.max(0,c-h),high:Math.min(1,c+h),correct,total};
}
