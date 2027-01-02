// A whole film inside a link: JSON, compressed, in the address after #s=
const pipe=(b,s)=>new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer();
export async function pack(o){const b=new Uint8Array(await pipe(JSON.stringify(o),new CompressionStream('deflate-raw')));let s='';for(const c of b)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export async function unpack(t){const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')),b=Uint8Array.from(s,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await pipe(b,new DecompressionStream('deflate-raw'))))}
