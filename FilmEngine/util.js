// Small helpers: easing, tweening of any JSON-like value, seeded random, and a safe formula parser.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,k)=>a+(b-a)*k;
export const ease=k=>{k=clamp(k);return k*k*k*(k*(k*6-15)+10)};
export const pop=k=>{k=clamp(k);if(k===0)return 0;const u=k-1;return 1+2.4*u*u*u+1.4*u*u};
export const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
// Tween two values of the same shape. A missing number counts as 0, a missing key as 0 or zeros.
export function tween(a,b,k){
  if(k<=0&&a!==undefined)return a; if(k>=1&&b!==undefined)return b;
  if(typeof a=='number'||typeof b=='number'){if((typeof a=='number'||a===undefined)&&(typeof b=='number'||b===undefined))return mix(a||0,b||0,k)}
  if(Array.isArray(a)||Array.isArray(b)){const n=(b||a).length;return Array.from({length:n},(_,i)=>tween(a?.[i],b?.[i],k))}
  if((a&&typeof a=='object')||(b&&typeof b=='object')){const o={};for(const q of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))o[q]=tween(a?.[q],b?.[q],k);return o}
  return k>.5?b:a;
}
// Formula parser, so films can carry maths without running code. Knows x y t pi e, + - * / ^ and the functions below.
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs,log:Math.log,min:Math.min,max:Math.max,floor:Math.floor,sign:Math.sign,atan:Math.atan};
export function formula(src){
  const tk=String(src).toLowerCase().match(/\d+\.?\d*|\.\d+|[a-z]+|[-+*/^(),]/g)||[];let i=0;
  const eat=c=>tk[i]===c&&(i++,true),need=c=>{if(!eat(c))throw Error('formula: expected '+c+' in '+src)};
  const sum=()=>{let a=mul();for(;;){if(eat('+')){const l=a,r=mul();a=v=>l(v)+r(v)}else if(eat('-')){const l=a,r=mul();a=v=>l(v)-r(v)}else return a}};
  const mul=()=>{let a=un();for(;;){if(eat('*')){const l=a,r=un();a=v=>l(v)*r(v)}else if(eat('/')){const l=a,r=un();a=v=>l(v)/r(v)}else if(tk[i]&&/^[a-z(\d.]/.test(tk[i])){const l=a,r=un();a=v=>l(v)*r(v)}else return a}};
  const un=()=>{if(eat('-')){const r=un();return v=>-r(v)}if(eat('+'))return un();const b=atom();if(eat('^')){const r=un();return v=>Math.pow(b(v),r(v))}return b};
  const atom=()=>{const c=tk[i++];if(c===undefined)throw Error('formula ends too soon: '+src);
    if(c==='('){const r=sum();need(')');return r}
    if(/^[\d.]/.test(c)){const n=+c;return()=>n}
    if(c==='pi')return()=>Math.PI; if(c==='e')return()=>Math.E; if(c==='x'||c==='y'||c==='t')return v=>v[c];
    if(Object.hasOwn(FN,c)){need('(');const a=[sum()];while(eat(','))a.push(sum());need(')');return v=>FN[c](...a.map(f=>f(v)))}
    throw Error('formula: unknown "'+c+'" in '+src)};
  const f=sum();if(i<tk.length)throw Error('formula: unexpected "'+tk[i]+'" in '+src);return f;
}
