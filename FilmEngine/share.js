// A whole film inside a link: JSON, compressed, in the address after #s=
const pipe=(b,s)=>new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer();
export async function pack(o){const b=new Uint8Array(await pipe(JSON.stringify(o),new CompressionStream('deflate-raw')));let s='';for(const c of b)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export async function unpack(t){const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')),b=Uint8Array.from(s,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await pipe(b,new DecompressionStream('deflate-raw'))))}

// A link an AI can write by hand, after #j= : the JSON itself on one line, with ~ for every double quote and _ for every space.
// Forgiving: percent-encoding, real quotes and a cut-off ending are all accepted.
export function unwrap(h){let s=h;try{s=decodeURIComponent(h)}catch{s=h.replace(/(%[0-9a-f]{2})+/gi,m=>{try{return decodeURIComponent(m)}catch{return m}})}
  s=s.replace(/[\u200e\u200f\u2066-\u2069]/g,'').trim();if(s.includes('~'))s=s.replace(/_/g,' ').replace(/"/g,'\\"').replace(/~/g,'"');else s=s.replace(/[\u201c\u201d]/g,'"');
  try{return JSON.parse(s)}catch(e){for(let p=s.length,n=0;n<80&&(p=s.lastIndexOf('}',p-1))>0;n++)for(const end of['',']}','}]}','}']){try{const o=JSON.parse(s.slice(0,p+1)+end);if(o?.scenes?.length)return o}catch{}}throw Error('The film link is damaged: '+e.message)}}
export const wrap=o=>JSON.stringify(o).replace(/%/g,'%25').replace(/_/g,'%5F').replace(/"/g,'~').replace(/ /g,'_');
// reads a film out of a link of either kind, or returns null
export async function fromLink(t){const m=String(t).match(/#(s|j)=(.+)$/s);if(!m)return null;return m[1]=='s'?unpack(m[2].trim()):unwrap(m[2])}
