// A reversible sequence: present a chapter, return it, then extract the next.
export const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const ease=n=>{const x=clamp(n);return x*x*(3-2*x)};
export const phase=(n,a,b)=>ease((n-a)/(b-a));
export const homeState=()=>({progress:0,chapter:-1,amount:0,heading:0,zoom:1,pitch:0});
export function scrollState(progress,count=5,reduced=false){
 const p=clamp(Number.isFinite(progress)?progress:0),position=p*count;
 if(reduced){const chapter=Math.min(count-1,Math.round(position)-1);return {...homeState(),progress:p,chapter,amount:chapter<0?0:1}}
 if(position>=count)return {...homeState(),progress:p,chapter:count-1,amount:1};
 const step=Math.floor(position),fraction=position-step;
 let chapter,amount;
 if(step===0){chapter=0;amount=phase(fraction,.08,.82)}
 else if(fraction<=.48){chapter=step-1;amount=1-phase(fraction,.16,.48)}
 else {chapter=step;amount=phase(fraction,.52,.83)}
 return {...homeState(),progress:p,chapter:amount<.0001?-1:chapter,amount};
}
// Shared physical/camera staging for the WebGL and pre-rendered modes.
export function extraction(amount){
 const a=clamp(amount);
 return {lift:phase(a,0,.40),settle:phase(a,.25,1),retreat:phase(a,.25,.94),fade:1-phase(a,.70,1)}
}
