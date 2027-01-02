// Molecules the engine knows without the network, and loaders for the rest:
// any molecule name from PubChem, any protein by its four-letter PDB id.
const R=Math.PI/180;
const bent=(c,h,d,ang)=>[[c,0,0,0],[h,d*Math.sin(ang/2*R),-d*Math.cos(ang/2*R),0],[h,-d*Math.sin(ang/2*R),-d*Math.cos(ang/2*R),0]];
const tetra=(c,h,d)=>{const q=d/Math.sqrt(3);return[[c,0,0,0],[h,q,q,q],[h,-q,-q,q],[h,-q,q,-q],[h,q,-q,-q]]};
export const LIB={
  water:bent('O','H',.96,104.5),h2o:0,
  o2:[['O',-.6,0,0],['O',.6,0,0]],h2:[['H',-.37,0,0],['H',.37,0,0]],n2:[['N',-.55,0,0],['N',.55,0,0]],co:[['C',-.56,0,0],['O',.56,0,0]],
  co2:[['C',0,0,0],['O',-1.16,0,0],['O',1.16,0,0]],ch4:tetra('C','H',1.09),methane:0,
  nh3:[['N',0,0,0],['H',.94,-.38,0],['H',-.47,-.38,.81],['H',-.47,-.38,-.81]],ammonia:0,
  salt:(()=>{const a=[];for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let z=0;z<4;z++)a.push([(x+y+z)%2?'Cl':'Na',(x-1.5)*2.82,(y-1.5)*2.82,(z-1.5)*2.82]);return a})(),nacl:0,
};
LIB.h2o=LIB.water;LIB.methane=LIB.ch4;LIB.ammonia=LIB.nh3;LIB.nacl=LIB.salt;LIB.oxygen=LIB.o2;LIB.hydrogen=LIB.h2;LIB.nitrogen=LIB.n2;
export const COL={H:'#eef6ff',C:'#6d7683',N:'#4a7dff',O:'#ff4d43',S:'#ffcf3a',P:'#ff9a3c',FE:'#ff8a1f',F:'#7fe08a',CL:'#4fd66a',BR:'#b5522f',I:'#8b3fc4',NA:'#a98bff',K:'#8f5bd8',MG:'#5fc46a',CA:'#5fc46a',ZN:'#8d93c4',CU:'#d98a4a'};
export const RAD={H:.31,C:.76,N:.71,O:.66,S:1.05,P:1.07,FE:1.32,F:.57,CL:1.02,BR:1.2,I:1.39,NA:1.66,K:2.03,MG:1.41,CA:1.76,ZN:1.22,CU:1.32};
const METAL=new Set(['FE','NA','K','MG','CA','ZN','CU']);
export const isMetal=e=>METAL.has(e);
// Heme bonds by atom name: old crystal files place the side-chain atoms too loosely for guessing by distance.
const HEME='NA-C1A NA-C4A C1A-C2A C2A-C3A C3A-C4A NB-C1B NB-C4B C1B-C2B C2B-C3B C3B-C4B NC-C1C NC-C4C C1C-C2C C2C-C3C C3C-C4C ND-C1D ND-C4D C1D-C2D C2D-C3D C3D-C4D CHA-C1A CHA-C4D CHB-C4A CHB-C1B CHC-C4B CHC-C1C CHD-C4C CHD-C1D C2A-CAA CAA-CBA CBA-CGA CGA-O1A CGA-O2A C3A-CMA C2B-CMB C3B-CAB CAB-CBB C2C-CMC C3C-CAC CAC-CBC C2D-CMD C3D-CAD CAD-CBD CBD-CGD CGD-O1D CGD-O2D FE-NA FE-NB FE-NC FE-ND'.split(' ').map(x=>x.split('-'));
export function ligandBonds(l){if(l.name!='HEM')return guessBonds(l.atoms);const i=Object.fromEntries(l.atoms.map((a,k)=>[a.n,k]));return HEME.filter(([a,b])=>a in i&&b in i).map(([a,b])=>[i[a],i[b],a=='FE'?1:0])}
// atoms: [{n,el,p:[x,y,z]}]. Returns [i,j,metal?]
export function guessBonds(a){const b=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const m=isMetal(a[i].el)||isMetal(a[j].el),d=Math.hypot(...a[i].p.map((v,k)=>v-a[j].p[k]));
  if(m){if(d<2.45&&(a[i].el=='N'||a[j].el=='N'||a[i].el=='O'||a[j].el=='O'))b.push([i,j,1])}else if(d>.3&&d<(RAD[a[i].el]||.8)+(RAD[a[j].el]||.8)+.35)b.push([i,j,0])}return b}
export function named(list){const c={};return list.map(([el,x,y,z,n])=>{const E=String(el).toUpperCase();c[E]=(c[E]||0)+1;return{el:E,n:n||E+c[E],p:[x,y,z]}})}
export function centred(atoms){const m=[0,1,2].map(k=>atoms.reduce((s,a)=>s+a.p[k],0)/atoms.length);return atoms.map(a=>({...a,p:a.p.map((v,k)=>v-m[k])}))}
export function parseSDF(t){const L=t.split(/\r?\n/),n=+L[3].slice(0,3),m=+L[3].slice(3,6);if(!n)throw Error('empty molecule');
  const atoms=centred(named(L.slice(4,4+n).map(l=>[l.slice(31,34).trim(),+l.slice(0,10),+l.slice(10,20),+l.slice(20,30)])));
  return{atoms,bonds:L.slice(4+n,4+n+m).map(l=>[+l.slice(0,3)-1,+l.slice(3,6)-1,0])}}
const cache=new Map();
const get=(u,why)=>{if(!cache.has(u))cache.set(u,fetch(u).then(r=>{if(!r.ok)throw Error(why+' ('+r.status+')');return r.text()}).catch(e=>{cache.delete(u);throw e}));return cache.get(u)};
export async function loadMolecule(spec){
  if(Array.isArray(spec)){const atoms=named(spec);return{atoms,bonds:guessBonds(atoms)}}
  const key=String(spec).trim().toLowerCase();
  if(Object.hasOwn(LIB,key)){const atoms=named(LIB[key]);return{atoms,bonds:/^(salt|nacl)$/.test(key)?[]:guessBonds(atoms)}}
  const u='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+encodeURIComponent(key)+'/SDF',w='PubChem does not have "'+spec+'"';
  return parseSDF(await get(u+'?record_type=3d',w).catch(()=>get(u,w)));
}
export const BUNDLED={'4hhb':new URL('./data/4hhb.txt',import.meta.url).href};
export async function loadPDB(id){id=String(id).trim().toLowerCase();if(!/^[a-z0-9]{4,8}$/.test(id))throw Error('"'+id+'" is not a PDB id');
  return parsePDB(await get(BUNDLED[id]||'https://files.rcsb.org/download/'+id.toUpperCase()+'.pdb','The Protein Data Bank does not have "'+id+'"'))}
export function parsePDB(t){const chains=new Map(),ss=[],ch=c=>{if(!chains.has(c))chains.set(c,{res:new Map(),ligs:[]});return chains.get(c)};
  for(const l of t.split(/\r?\n/)){const r=l.slice(0,6).trim();if(r=='ENDMDL')break;
    if(r=='HELIX')ss.push([l[19],+l.slice(21,25),+l.slice(33,37),'H']);else if(r=='SHEET')ss.push([l[21],+l.slice(22,26),+l.slice(33,37),'E']);
    else if(r=='ATOM'||r=='HETATM'){if(l[16]!=' '&&l[16]!='A')continue;const rn=l.slice(17,20).trim(),num=+l.slice(22,26),n=l.slice(12,16).trim();if(rn=='HOH')continue;
      const el=(l.slice(76,78).trim()||(r=='ATOM'?n.replace(/\d/g,'')[0]:n.replace(/\d.*/,''))).toUpperCase(),a={n,el,p:[+l.slice(30,38),+l.slice(38,46),+l.slice(46,54)]},c=ch(l[21]);
      if(r=='ATOM'||rn=='MSE'){if(!c.res.has(num))c.res.set(num,{num,name:rn,atoms:[]});c.res.get(num).atoms.push(a)}
      else{let g=c.ligs.find(q=>q.num==num&&q.name==rn);if(!g)c.ligs.push(g={num,name:rn,atoms:[]});g.atoms.push(a)}}}
  for(const[c,a,b,k]of ss)for(let i=a;i<=b;i++){const q=chains.get(c)?.res.get(i);if(q)q.ss=k}
  if(![...chains.values()].some(c=>c.res.size))throw Error('no protein in this file');return chains}
