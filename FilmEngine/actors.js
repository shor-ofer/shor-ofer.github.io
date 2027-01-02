// Everything a film can put on stage. An actor has: root (a Group), R (its radius), update(state, clock), anchor(name parts).
import * as T from './vendor/three.js';
import {clamp,mix,ease,rng,formula} from './util.js';
import * as N from './nature.js';
import {COL,RAD,guessBonds,ligandBonds,centred,loadMolecule,loadPDB} from './molecules.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0),M=new T.Matrix4(),Q=new T.Quaternion(),C=new T.Color();
const std=(o={})=>new T.MeshStandardMaterial({roughness:.38,metalness:.04,...o});
function fade(m,o){m.opacity=o;const t=o<.985;if(m.transparent!==t){m.transparent=t;m.needsUpdate=true}m.depthWrite=o>.55}

// ---------- atoms and bonds
const SPH=new T.SphereGeometry(1,28,20),CYL=new T.CylinderGeometry(1,1,1,14);
class Balls{
  constructor(atoms,bonds,o={}){this.atoms=atoms;this.bonds=bonds;this.o=o;this.g=new T.Group();this.mat=std();const n=atoms.length;
    this.s=new T.InstancedMesh(SPH,this.mat,n);this.b=new T.InstancedMesh(CYL,this.mat,Math.max(1,bonds.length*2));this.b.count=bonds.length*2;this.s.frustumCulled=this.b.frustumCulled=false;this.g.add(this.s,this.b);
    this.pos=atoms.map(a=>V(...a.p));this.col=atoms.map(a=>o.color&&a.el=='C'?o.color:COL[a.el]||'#d07be0');
    atoms.forEach((a,i)=>this.s.setColorAt(i,C.set(this.col[i])));bonds.forEach(([i,j,m],k)=>{this.b.setColorAt(2*k,C.set(m?'#ffc247':this.col[i]));this.b.setColorAt(2*k+1,C.set(m?'#ffc247':this.col[j]))});
    this.R=Math.max(1,...this.pos.map(p=>p.length()));this.key='';this.lay({},'sticks')}
  lay(move,style){const key=style+JSON.stringify(move);if(key===this.key)return;this.key=key;const k=style=='space'?1.75:1,base=this.o.ball||.42;
    this.cur=this.atoms.map((a,i)=>{const v=this.pos[i].clone(),d=move[a.n];if(d)v.add(V(...d));return v});
    this.atoms.forEach((a,i)=>{const r=style=='space'?(RAD[a.el]||.8)*k+.35:base*(.55+.6*(RAD[a.el]||.8));this.s.setMatrixAt(i,M.compose(this.cur[i],Q.identity(),V(r,r,r)))});
    this.bonds.forEach(([i,j,m],n)=>{const a=this.cur[i],b=this.cur[j],mid=a.clone().lerp(b,.5),w=(this.o.stick||.13)*(m?.75:1)*(style=='space'?.01:1);for(const[h,p,q]of[[0,a,mid],[1,mid,b]]){const d=q.clone().sub(p),l=d.length()||1e-4;this.b.setMatrixAt(2*n+h,M.compose(p.clone().lerp(q,.5),Q.setFromUnitVectors(UP,d.divideScalar(l)),V(w,l,w)))}});
    this.s.instanceMatrix.needsUpdate=this.b.instanceMatrix.needsUpdate=true}
  show(o){this.g.visible=o>.01;fade(this.mat,o)}
  find(n){const i=this.atoms.findIndex(a=>a.n.toUpperCase()===String(n).toUpperCase());return i<0?null:this.cur[i]}
}
async function molecule(s){let{atoms,bonds}=await loadMolecule(s.molecule);
  if(s.crowd){const r=rng(s.seed||7),one=atoms,ob=bonds,n=clamp(s.crowd,2,160),gap=s.gap||3.1,L=Math.cbrt(n)*gap*.62,at=[];atoms=[];bonds=[];
    for(let k=0,tries=0;k<n&&tries<n*300;tries++){const p=V(r()*2-1,r()*2-1,r()*2-1).multiplyScalar(L);if(at.some(q=>q.distanceTo(p)<gap*.85))continue;at.push(p);const q=new T.Quaternion().setFromEuler(new T.Euler(r()*6,r()*6,r()*6)),o=atoms.length;one.forEach(a=>{const v=V(...a.p).applyQuaternion(q).add(p);atoms.push({el:a.el,n:k?a.n+'_'+(k+1):a.n,p:v.toArray()})});ob.forEach(b=>bonds.push([b[0]+o,b[1]+o,b[2]]));k++}}
  const b=new Balls(atoms,bonds,{color:s.color}),R=b.R+.8;
  return{root:b.g,R,update(st){b.lay(st.move||{},st.style||s.style||'sticks');b.show(st.opacity)},anchor:p=>p.length?b.find(p[0]):V()}}

// ---------- proteins: a ribbon per chain, ligands, and side chains on request
const CHC=['#ff6a5a','#5aa8ff','#ffb057','#67d6c0','#c58bff','#ffd84f','#7ddc74','#ff8fc2'];
function ribbon(res){const P=[],N=[],W=[];const val=res.map(r=>{const g=n=>r.atoms.find(a=>a.n==n)?.p;return{r,ca:g('CA'),c:g('C'),o:g('O')}}).filter(q=>q.ca);if(val.length<4)return null;
  let pn=null;for(const q of val){P.push(V(...q.ca));let n=q.o&&q.c?V(...q.o).sub(V(...q.c)).normalize():V(0,1,0);if(pn&&n.dot(pn)<0)n.negate();pn=n;N.push(n);W.push(q.r.ss=='H'?[1.45,.26]:q.r.ss=='E'?[1.25,.24]:[.34,.34])}
  // break the strand where residues are missing
  const geo=new T.BufferGeometry(),vp=[],ix=[],SUB=6,K=12;let base=0;const runs=[];let st=0;for(let i=1;i<=P.length;i++)if(i==P.length||P[i].distanceTo(P[i-1])>5.5){if(i-st>3)runs.push([st,i]);st=i}
  for(const[a,b]of runs){const cv=new T.CatmullRomCurve3(P.slice(a,b),false,'centripetal'),n=(b-a-1)*SUB;
    for(let i=0;i<=n;i++){const u=i/SUB,j=Math.min(b-a-2,Math.floor(u)),f=u-j,p=cv.getPoint(u/(b-a-1)),t=cv.getTangent(u/(b-a-1)),sm=q=>{const c=V();for(let h=-1;h<=1;h++)c.add(N[clamp(a+q+h,a,b-1)]);return c};
      let nn=sm(j).lerp(sm(j+1),f);nn.addScaledVector(t,-nn.dot(t)).normalize();const bi=t.clone().cross(nn),k=ease(f),w=mix(W[a+j][0],W[a+j+1][0],k),h=mix(W[a+j][1],W[a+j+1][1],k);
      for(let s=0;s<K;s++){const g=s/K*2*Math.PI,v=p.clone().addScaledVector(nn,Math.cos(g)*w).addScaledVector(bi,Math.sin(g)*h);vp.push(v.x,v.y,v.z)}
      if(i<n)for(let s=0;s<K;s++){const A=base+i*K+s,B=base+i*K+(s+1)%K;ix.push(A,B,A+K,B,B+K,A+K)}}
    base+=(n+1)*K}
  geo.setAttribute('position',new T.Float32BufferAttribute(vp,3));geo.setIndex(ix);geo.computeVertexNormals();return geo}
// A frame for a ligand: origin at the ring centre, y across the ring (for heme: toward the open side).
function frameOf(l,chain){const g=n=>l.atoms.find(a=>a.n==n),n4=['NA','NB','NC','ND'].map(g),m=new T.Matrix4(),c=V();
  if(n4.every(Boolean)){n4.forEach(a=>c.addScaledVector(V(...a.p),.25));const x=V(...n4[0].p).sub(V(...n4[2].p)).normalize(),z0=V(...n4[1].p).sub(V(...n4[3].p)).normalize();let y=z0.clone().cross(x).normalize();
    let best=null,bd=3;const fe=g('FE');if(fe)for(const r of chain.res.values())for(const a of r.atoms)if(a.el=='N'){const d=V(...a.p).distanceTo(V(...fe.p));if(d<bd){bd=d;best=a}}
    if(best&&V(...best.p).sub(c).dot(y)>0)y.negate();const z=x.clone().cross(y).normalize();return m.makeBasis(x,y,z).setPosition(c)}
  l.atoms.forEach(a=>c.addScaledVector(V(...a.p),1/l.atoms.length));return m.makeTranslation(c.x,c.y,c.z)}
async function protein(s,use){const chains=await loadPDB(s.protein),root=new T.Group(),mid=V(),cs=new Map();let n=0,i=0;
  for(const c of chains.values())for(const r of c.res.values()){const a=r.atoms.find(a=>a.n=='CA');if(a){mid.add(V(...a.p));n++}}mid.divideScalar(n||1);let R=5;
  for(const[id,c]of chains){const res=[...c.res.values()].sort((a,b)=>a.num-b.num),geo=ribbon(res);if(!geo&&!c.ligs.length)continue;const g=new T.Group(),inner=new T.Group();inner.position.copy(mid).negate();g.add(inner);root.add(g);
    const col=s.colors?.[id]||CHC[i%CHC.length],mat=std({color:col,roughness:.45}),cen=V();let k=0;res.forEach(r=>{const a=r.atoms.find(a=>a.n=='CA');if(a){const v=V(...a.p).sub(mid);R=Math.max(R,v.length());cen.add(v);k++}});cen.divideScalar(k||1);
    if(geo)inner.add(new T.Mesh(geo,mat));
    const ligs=c.ligs.filter(l=>l.atoms.length>1).map(l=>{const b=new Balls(l.atoms,ligandBonds(l),{color:s.ligandColor||'#d3c9dc',ball:.5,stick:.17});inner.add(b.g);return{...l,b,f:frameOf(l,c)}});
    cs.set(id,{g,inner,mat,cen,c,ligs,st:new Map()});i++}
  for(const k of use){const m=/^([A-Za-z0-9])(\d+)$/.exec(k),c=m&&cs.get(m[1]),r=c?.c.res.get(+m[2]);if(!r)continue;const at=r.atoms.filter(a=>!['C','O','N'].includes(a.n)),b=new Balls(at,guessBonds(at),{color:'#9fe8c0',ball:.45,stick:.17});c.inner.add(b.g);c.st.set(k,b)}
  const spot=p=>{let c=cs.get(p[0]),r=p.slice(1);if(!c){const m=/^([A-Za-z0-9])(\d+)$/.exec(p[0]||'');c=m&&cs.get(m[1]);if(!c)return null;const b=c.st.get(p[0]);let v=b&&p[1]?b.find(p[1]):null;if(!v){const q=c.c.res.get(+m[2]),a=q?.atoms.find(a=>a.n==(p[1]||'CA'))||q?.atoms[0];if(!a)return null;v=V(...a.p)}return[c,v.clone()]}
    if(!r.length)return[c,c.cen.clone().add(mid)];const l=c.ligs.find(l=>l.name==r[0]);if(!l)return null;if(r[1]){const v=l.b.find(r[1]);return v?[c,v.clone()]:null}return[c,V().setFromMatrixPosition(l.f),l.f]};
  return{root,R:R+2,chains:[...cs.keys()],
    update(st){const fx=st.twist,ax=V();let a=V(),b=V(),na=0,nb=0;if(fx?.chains){for(const[id,c]of cs)if(fx.chains.includes(id)){b.add(c.cen);nb++}else{a.add(c.cen);na++}ax.copy(b.divideScalar(nb||1)).sub(a.divideScalar(na||1)).normalize()}
      for(const[id,c]of cs){const o=st.opacity,foc=st.focus&&Object.keys(st.focus).length?mix(1,mix(.1,1,st.focus[id]||0),Math.max(...Object.values(st.focus))):1;
        c.g.position.copy(c.cen).multiplyScalar(st.explode||0);c.g.quaternion.identity();if(fx?.chains?.includes(id))c.g.quaternion.setFromAxisAngle(ax,(fx.deg||0)*Math.PI/180);
        const ro=o*(st.ribbon??1)*foc;fade(c.mat,ro);c.inner.children[0].visible=ro>.01||c.inner.children[0].isGroup;
        for(const l of c.ligs){const mv={};for(const[k,d]of Object.entries(st.move||{})){const q=k.split('.');if(q[0]==id&&q[1]==l.name)for(const at of q[2]?[q[2]]:l.atoms.map(a=>a.n))mv[at]=V(...d).transformDirection(l.f).multiplyScalar(Math.hypot(...d)).toArray()}l.b.lay(mv,'sticks');l.b.show(o*(st.ligands??1)*foc)}
        for(const[k,b]of c.st){const d=st.move?.[k],f=c.ligs[0]?.f;const v=d&&f?V(...d).transformDirection(f).multiplyScalar(Math.hypot(...d)).toArray():d;b.lay(v?Object.fromEntries(b.atoms.map(a=>[a.n,v])):{},'sticks');b.show(o*(st.sticks?.[k]||0))}}},
    anchor(p){if(!p.length)return V();const q=spot(p);return q?q[1].sub(mid).applyMatrix4(M.copy(q[0].g.matrix.compose(q[0].g.position,q[0].g.quaternion,q[0].g.scale))):null},
    frame(p){const q=spot(p);if(!q)return null;const m=new T.Matrix4().compose(q[0].g.position,q[0].g.quaternion,V(1,1,1)).multiply(new T.Matrix4().makeTranslation(-mid.x,-mid.y,-mid.z));return q[2]?m.multiply(q[2]):m.multiply(new T.Matrix4().makeTranslation(...q[1].toArray()))}}}

// ---------- DNA, with open (0..1, unzips from the left) and copy (0..1, builds the new strands)
function dna(s){const n=clamp(s.pairs||36,8,90),seq=(s.sequence||'ATGCGTACCTGA').toUpperCase(),CO={A:'T',T:'A',G:'C',C:'G'},BC={A:'#ff6464',T:'#45b8ff',G:'#ffd23f',C:'#b07cff'},root=new T.Group(),mat=std(),
  back=new T.InstancedMesh(SPH,mat,n*4),rung=new T.InstancedMesh(CYL,mat,n*4),RR=5,DX=1.9;back.frustumCulled=rung.frustumCulled=false;root.add(back,rung);
  for(let i=0;i<n;i++){const b=seq[i%seq.length]in CO?seq[i%seq.length]:'A',q=CO[b];['#ffb765','#ffb765','#4ff0b4','#4ff0b4'].forEach((c,k)=>back.setColorAt(4*i+k,C.set(c)));[b,q,q,b].forEach((c,k)=>rung.setColorAt(4*i+k,C.set(BC[c])))}
  let key;const P=[];const put=(i,k,p,to,on)=>{const r=on?.95:0;back.setMatrixAt(4*i+k,M.compose(p,Q.identity(),V(r,r,r)));const d=to.clone().sub(p),l=d.length()||1e-4;rung.setMatrixAt(4*i+k,M.compose(p.clone().lerp(to,.5),Q.setFromUnitVectors(UP,d.divideScalar(l)),V(on?.42:0,l,on?.42:0)));P[4*i+k]=p};
  return{root,R:n*DX/2+4,update(st,ck){fade(mat,st.opacity);const op=st.open||0,cp=st.copy||0,tw=st.twist??1,k2=[op,cp,tw].map(v=>v.toFixed(4)).join();if(k2!==key){key=k2;let a=0;
      for(let i=n-1;i>=0;i--){const u=i/n,o=ease((op*1.35-u)/.3);a+=.6*tw*(1-o);const x=(i-(n-1)/2)*DX,s2=mix(RR,RR*3.1,o),dir=V(0,Math.cos(a),Math.sin(a)),c=V(x,0,0),p1=c.clone().addScaledVector(dir,s2),p2=c.clone().addScaledVector(dir,-s2),m1=p1.clone().addScaledVector(dir,-RR*.96),m2=p2.clone().addScaledVector(dir,RR*.96),nw=o>.75&&u<cp;
        put(i,0,p1,m1,true);put(i,1,p2,m2,true);put(i,2,p1.clone().addScaledVector(dir,-2*RR+.5),m1,nw);put(i,3,p2.clone().addScaledVector(dir,2*RR-.5),m2,nw)}
      back.instanceMatrix.needsUpdate=rung.instanceMatrix.needsUpdate=true}},
    anchor:p=>p.length?(P[4*clamp(Math.round(+p[0]*(n-1)),0,n-1)+(+p[1]||0)]||V()).clone():V()}}

// ---------- blood cells drifting along a vessel
function cells(s){const n=clamp(s.count||46,1,160),pr=[];for(let i=0;i<=40;i++){const r=i/40,z=.5*Math.sqrt(Math.max(0,1-r*r))*(.2+2*r*r-1.12*r**4);pr.push([r,z])}
  const prof=[...pr.map(([r,z])=>new T.Vector2(Math.max(r,1e-4),-z)),...pr.slice(0,-1).reverse().map(([r,z])=>new T.Vector2(Math.max(r,1e-4),z))],geo=new T.LatheGeometry(prof,36);geo.computeVertexNormals();
  const mat=std({color:s.color||'#e0262f',roughness:.5,side:T.DoubleSide}),me=new T.InstancedMesh(geo,mat,n),r=rng(5),sz=s.size||9,L=130,it=Array.from({length:n},()=>({x:r()*L,a:r()*6.3,d:Math.sqrt(r())*34,w:.6+r()*.8,q:new T.Euler(r()*6,r()*6,r()*6)}));me.frustumCulled=false;const e=new T.Euler();
  return{root:new T.Group().add(me),R:36,ambient:true,update(st,ck){fade(mat,st.opacity);it.forEach((o,i)=>{const x=((o.x+ck*6*o.w*(st.speed??1))%L)-L/2;e.set(o.q.x+ck*.25*o.w,o.q.y+ck*.18,o.q.z);me.setMatrixAt(i,M.compose(V(x,Math.cos(o.a)*o.d,Math.sin(o.a)*o.d-6),Q.setFromEuler(e),V(sz,sz,sz)))});me.instanceMatrix.needsUpdate=true},anchor:()=>V()}}

// ---------- planets
const LAND=[[-168,66,-140,70,-95,72,-80,62,-64,60,-56,52,-66,45,-75,38,-81,26,-90,30,-97,26,-97,18,-87,14,-83,9,-105,20,-114,30,-124,40,-130,54,-150,60],[-80,8,-62,10,-50,0,-35,-7,-40,-22,-57,-37,-68,-54,-74,-46,-71,-20,-81,-4],[-10,36,10,37,32,31,43,12,51,11,40,-5,40,-16,32,-28,19,-34,12,-17,9,4,-8,5,-17,14],[-9,43,-1,48,8,54,20,60,10,62,28,71,70,73,110,76,178,68,160,60,142,53,122,40,121,30,108,20,105,9,98,16,90,22,80,8,73,20,60,25,57,16,43,13,35,30,36,36,27,37,20,40,12,45],[114,-22,130,-12,142,-11,153,-26,147,-38,131,-32,115,-34],[-52,60,-22,70,-20,82,-60,82],[95,5,105,-5,119,-3,118,5,109,2],[130,32,141,36,145,44,139,38],[-5,50,1,52,-4,58],[44,-16,50,-15,46,-25]];
function skin(look,col){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),r=rng(look.length*97+5),spots=(n,a,b,cols,al)=>{for(let i=0;i<n;i++){g.globalAlpha=al*(.4+.6*r());g.fillStyle=cols[Math.floor(r()*cols.length)];const x=r()*1024,y=40+r()*432,w=a+r()*b;for(const o of[-1024,0,1024]){g.beginPath();g.ellipse(x+o,y,w,w*.7,0,0,7);g.fill()}}g.globalAlpha=1};
  const bands=cs=>{let y=0;while(y<512){const h=10+r()*38;g.fillStyle=cs[Math.floor(r()*cs.length)];g.fillRect(0,y,1024,h+1);y+=h}g.globalAlpha=.25;for(let i=0;i<90;i++){g.fillStyle=cs[i%cs.length];g.beginPath();g.ellipse(r()*1024,r()*512,60+r()*120,3+r()*4,0,0,7);g.fill()}g.globalAlpha=1};
  if(look=='earth'){const q=g.createLinearGradient(0,0,0,512);q.addColorStop(0,'#3a78b8');q.addColorStop(.5,'#1a62b8');q.addColorStop(1,'#3a78b8');g.fillStyle=q;g.fillRect(0,0,1024,512);const X=l=>(l+180)/360*1024,Y=l=>(90-l)/180*512;g.fillStyle='#4f9a4a';g.strokeStyle='#4f9a4a';g.lineJoin='round';g.lineWidth=9;for(const p of LAND){g.beginPath();for(let i=0;i<p.length;i+=2)g[i?'lineTo':'moveTo'](X(p[i]),Y(p[i+1]));g.closePath();g.fill();g.stroke()}
    g.fillStyle='#d6b36a';for(const[x,y,w,h]of[[12,23,24,8],[48,24,9,7],[133,-25,11,6]]){g.globalAlpha=.85;g.beginPath();g.ellipse(X(x),Y(y),w*2.8,h*2.8,0,0,7);g.fill()}g.globalAlpha=1;g.fillStyle='#f4f8fb';g.fillRect(0,0,1024,26);g.fillRect(0,462,1024,50);g.beginPath();g.ellipse(X(-42),Y(73),44,26,0,0,7);g.fill();spots(60,14,42,['#fff'],.15)}
  else if(look=='sun'){g.fillStyle='#ffb52e';g.fillRect(0,0,1024,512);spots(420,6,26,['#ffd65c','#ff9a1a','#ffe694','#ff8310'],.4)}
  else if(look=='gas'||look=='jupiter')bands(['#d9b48a','#b98258','#f0dcc0','#c99a6c','#a86a45']);else if(look=='saturn')bands(['#e6cf9c','#d8bd84','#f3e4bd']);else if(look=='ice'||look=='neptune'||look=='uranus')bands(['#5b8ff0','#4a7de0','#6fa4f7']);
  else if(look=='mars'){g.fillStyle='#c4572f';g.fillRect(0,0,1024,512);spots(160,8,50,['#a8431f','#d9774a','#8f3a1d'],.35);g.fillStyle='#fff';g.fillRect(0,0,1024,14)}
  else if(look=='venus'){bands(['#e8c987','#dcb268','#f2dcaa'])}
  else if(look=='moon'||look=='mercury'||look=='rock'){g.fillStyle='#a9a7a3';g.fillRect(0,0,1024,512);spots(60,20,60,['#8b8985','#77756f'],.45);spots(240,2,11,['#d0cecb','#6f6d69'],.5)}
  else{g.fillStyle=col||'#7aa7ff';g.fillRect(0,0,1024,512)}
  const t=new T.CanvasTexture(c);t.colorSpace='srgb';return t}
let glowT;export function glowTex(){if(!glowT){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);glowT=new T.CanvasTexture(c)}return glowT}
function planet(s){const look=String(s.planet).toLowerCase(),r=s.size||3,sun=look=='sun',map=skin(look,s.color),mat=sun?(s.light===false?std({color:'#ffcf4d',emissive:'#ffc23a',emissiveIntensity:1,roughness:1}):std({map,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.95,roughness:1})):std({map,roughness:.85}),root=new T.Group(),tilt=new T.Group(),b=new T.Mesh(new T.SphereGeometry(r,56,36),mat),mats=[mat];tilt.add(b);root.add(tilt);tilt.rotation.z=-(s.tilt||0)*Math.PI/180;
  if(s.axis){const m=std({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.5}),a=new T.Mesh(CYL,m);a.scale.set(r*.025,r*2.9,r*.025);tilt.add(a);mats.push(m)}
  if(look=='saturn'||s.ring){const m=std({color:'#e3cfa2',side:T.DoubleSide,roughness:.9}),a=new T.Mesh(new T.TorusGeometry(r*1.75,r*.38,2,90),m);a.rotation.x=Math.PI/2;a.scale.z=.02;tilt.add(a);mats.push(m)}
  let halo;if(sun){halo=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:'#ffab3d',blending:T.AdditiveBlending,depthWrite:false}));halo.scale.setScalar(r*6);root.add(halo)}
  return{root,R:r*(look=='saturn'?2.2:sun?1.5:1.1),sun:sun&&s.light!==false,update(st,ck){mats.forEach(m=>fade(m,st.opacity));b.rotation.y=ck*(st.turn??s.turn??.35);if(halo)halo.material.opacity=.8*st.opacity;if(st.tilt!==undefined)tilt.rotation.z=-st.tilt*Math.PI/180},anchor:p=>p[0]=='north'?V(0,r*1.45,0).applyAxisAngle(V(0,0,1),tilt.rotation.z):p[0]=='south'?V(0,-r*1.45,0).applyAxisAngle(V(0,0,1),tilt.rotation.z):V()}}

// ---------- plain shapes, pictures, words
function shape(s){const z=s.size||2,k=String(s.shape).toLowerCase(),G={sphere:()=>new T.SphereGeometry(z,44,28),ball:()=>new T.SphereGeometry(z,44,28),box:()=>new T.BoxGeometry(...(Array.isArray(s.size)?s.size:[z*1.6,z*1.6,z*1.6])),cube:()=>new T.BoxGeometry(z*1.6,z*1.6,z*1.6),ring:()=>new T.TorusGeometry(z,z*.16,20,80),cylinder:()=>new T.CylinderGeometry(z*.7,z*.7,z*2,40),cone:()=>new T.ConeGeometry(z,z*2,44),plate:()=>new T.CylinderGeometry(z,z,z*.12,60)}[k]||(()=>new T.SphereGeometry(z,40,26)),mat=std({color:s.color||'#5aa8ff'}),me=new T.Mesh(G(),mat),root=new T.Group().add(me);
  return{root,R:(Array.isArray(s.size)?Math.hypot(...s.size)/2:z*1.2),update(st){fade(mat,st.opacity);if(st.color)mat.color.set(st.color)},anchor:p=>({top:V(0,z,0),bottom:V(0,-z,0),left:V(-z,0,0),right:V(z,0,0)})[p[0]]||V()}}
function card(draw,w,h,size,lit){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace='srgb';const m=new T.SpriteMaterial({map:t,depthWrite:false,toneMapped:false}),sp=new T.Sprite(m);sp.scale.set(size*w/h,size,1);return sp}
const isRTL=t=>/[\u0590-\u07ff]/.test(t);
function icon(s){const z=s.size||4,sp=card((g,w,h)=>{g.font='190px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(s.icon,w/2,h/2+10)},256,256,z);return{root:new T.Group().add(sp),R:z*.55,flat:true,update(st){sp.material.opacity=st.opacity;sp.material.rotation=(st.tilt||0)*Math.PI/180},anchor:p=>({top:V(0,z*.45,0),bottom:V(0,-z*.45,0),left:V(-z*.45,0,0),right:V(z*.45,0,0)})[p[0]]||V()}}
function text(s,use,tr){const t=tr(s.text),z=s.size||2,probe=document.createElement('canvas').getContext('2d'),F='700 120px Rubik,Arial,sans-serif';probe.font=F;const w=Math.ceil(probe.measureText(t).width)+50,sp=card((g,W,H)=>{g.font=F;g.direction=isRTL(t)?'rtl':'ltr';g.textAlign='center';g.textBaseline='middle';g.fillStyle=s.color||'#fff';g.fillText(t,W/2,H/2+6)},w,170,z*1.4);return{root:new T.Group().add(sp),R:Math.max(z,sp.scale.x/2),flat:true,update(st){sp.material.opacity=st.opacity},anchor:()=>V()}}
// boxes joined by arrows; step says how many are revealed, and the last one is lit
function flow(s,use,tr,env){const it=s.flow.map(tr),n=it.length,circ=s.layout=='circle',col=s.layout=='column'||(!circ&&env.portrait),root=new T.Group(),z=s.size||2.2,F='700 84px Rubik,Arial,sans-serif',pr=document.createElement('canvas').getContext('2d');pr.font=F;const ws=it.map(t=>Math.ceil(pr.measureText(t).width)+110),bw=Math.max(...ws)/170*z;
  const rad=Math.max(bw*.95,n*bw*.24),pos=it.map((_,i)=>circ?V(Math.sin(i/n*6.283)*rad,Math.cos(i/n*6.283)*rad*.72,0):col?V(0,((n-1)/2-i)*z*1.9,0):V((i-(n-1)/2)*(bw+z*1.5)*(isRTL(it[0])?-1:1),0,0));
  const mk=(t,w,on)=>card((g,W,H)=>{g.beginPath();g.roundRect(6,10,W-12,H-20,44);g.fillStyle=on?(s.color||'#ffcf4a'):'#ffffff1f';g.fill();g.lineWidth=5;g.strokeStyle=on?'#fff':'#ffffff77';g.stroke();g.font=F;g.direction=isRTL(t)?'rtl':'ltr';g.textAlign='center';g.textBaseline='middle';g.fillStyle=on?'#1b1430':'#fff';g.fillText(t,W/2,H/2+5)},w,170,z);
  const a=it.map((t,i)=>{const off=mk(t,ws[i],false),on=mk(t,ws[i],true);off.position.copy(pos[i]);on.position.copy(pos[i]).setZ(.05);root.add(off,on);return[off,on]});
  const am=std({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.35}),ar=[];for(let i=0;i<(circ?n:n-1);i++){const p=pos[i],q=pos[(i+1)%n],d=q.clone().sub(p),l=d.length(),u=d.clone().divideScalar(l),trim=j=>{const hw=ws[j]/170*z/2+.25,hh=z/2+.2;return Math.min(Math.abs(u.x)>1e-3?hw/Math.abs(u.x):1e9,Math.abs(u.y)>1e-3?hh/Math.abs(u.y):1e9)},t0=trim(i),t1=trim((i+1)%n),g=new T.Group(),len=Math.max(.4,l-t0-t1),b=new T.Mesh(CYL,am),h=new T.Mesh(new T.ConeGeometry(z*.17,z*.34,20),am);b.scale.set(z*.045,Math.max(.1,len-z*.3),z*.045);b.position.y=(len-z*.3)/2;h.position.y=len-z*.17;g.add(b,h);g.position.copy(p).addScaledVector(u,t0);g.quaternion.setFromUnitVectors(UP,u);root.add(g);ar.push(g)}
  const R=Math.max(...pos.map(p=>p.length()))+bw*.55;return{root,R,flat:true,box:circ?null:col?[bw/2,n*z*.95]:[R,z],update(st){const k=st.step??n;a.forEach(([x,y],i)=>{x.material.opacity=st.opacity*clamp(k-i,.0,1);y.material.opacity=st.opacity*clamp(1-Math.abs(k-1-i));x.position.z=y.position.z-.1});fade(am,Math.max(.001,st.opacity*.99));ar.forEach((g,i)=>{const v=ease(clamp(k-i-(i==n-1?0:1)+.0,0,1));g.visible=v>.02;g.scale.y=Math.max(.01,i==n-1&&circ?clamp(k-n+1):v)})},anchor:p=>(pos[(+p[0]||1)-1]||V()).clone()}}
// z = f(x, y, t)
function surface(s){const f=formula(s.surface),N=s.detail||70,L=s.range||6,sz=14,g=new T.BufferGeometry(),p=new Float32Array((N+1)**2*3),c=new Float32Array((N+1)**2*3),ix=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);const mat=std({vertexColors:true,color:'#9a9a9a',side:T.DoubleSide,roughness:.45}),me=new T.Mesh(g,mat),pal=(s.palette||['#2a3fb8','#27c2c9','#ffe066','#ff6a4d']).map(q=>new T.Color(q));me.frustumCulled=false;const h=(x,y,t)=>{const v=f({x,y,t});return Number.isFinite(v)?clamp(v,-6,6):0};let amp=1,ck0=0;
  return{root:new T.Group().add(me),R:sz*.72,update(st,ck){fade(mat,st.opacity);amp=st.height??1;ck0=ck*(st.speed??1);const P=g.attributes.position.array,K=g.attributes.color.array;let q=0;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const u=(j/N-.5)*2,v=(i/N-.5)*2,z=h(u*L,v*L,ck0);P[q]=u*sz/2;P[q+1]=z*amp*(s.scale||1);P[q+2]=v*sz/2;const e=clamp((z+1.1)/2.2)*(pal.length-1),n=Math.min(pal.length-2,Math.floor(e));C.copy(pal[n]).lerp(pal[n+1],e-n);K[q]=C.r;K[q+1]=C.g;K[q+2]=C.b;q+=3}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals()},
    anchor:a=>a.length?V(+a[0]/L*sz/2,h(+a[0],+a[1]||0,ck0)*amp*(s.scale||1),(+a[1]||0)/L*sz/2):V()}}
const PK={rain:['#9fd4ff',.22,[0,-16,0],500],snow:['#ffffff',.34,[.6,-2.4,0],380],steam:['#dff4ff',1.1,[.1,1.7,0],90],bubbles:['#a8ecff',.4,[0,2.2,0],170],stars:['#ffffff',.5,[0,0,0],700],dust:['#ffe2b0',.28,[.5,.1,0],200],sparks:['#ffc14d',.34,[0,5,0],170],photons:['#ffe45c',.5,[9,0,0],110]};
function particles(s){const k=PK[s.particles]||PK.dust,n=clamp(s.count||k[3],1,3000),A=s.area||[20,14,10],r=rng(9),b=Array.from({length:n},()=>[r(),r(),r(),.6+r()*.8]),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));const m=new T.PointsMaterial({map:glowTex(),color:s.color||k[0],size:s.size||k[1]*2,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),me=new T.Points(g,m),v=s.velocity||k[2];me.frustumCulled=false;
  return{root:new T.Group().add(me),R:Math.hypot(...A)/2*.7,ambient:s.particles=='stars'||s.particles=='dust',update(st,ck){m.opacity=st.opacity*(s.particles=='steam'?.45:1);const P=g.attributes.position.array;b.forEach((q,i)=>{for(let c=0;c<3;c++){let u=q[c]+ck*(st.speed??1)*v[c]*q[3]/A[c];u-=Math.floor(u);P[3*i+c]=(u-.5)*A[c]}});g.attributes.position.needsUpdate=true},anchor:()=>V()}}

// ---------- reusable drawings and models
const texts=new Map();
async function svg(s,use,tr,env){const src=String(s.svg).trim();if(!texts.has(src))texts.set(src,(async()=>{let t=src;if(!t.startsWith('<')){const r=await fetch(new URL(t,env.base));if(!r.ok)throw Error('cannot load '+t);t=await r.text()}
    const d=new DOMParser().parseFromString(t,'image/svg+xml').documentElement;if(d.nodeName!='svg')throw Error('not an SVG: '+src.slice(0,40));const vb=(d.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),w=vb[2]||parseFloat(d.getAttribute('width'))||100,h=vb[3]||parseFloat(d.getAttribute('height'))||100,k=768/Math.max(w,h);
    d.setAttribute('xmlns','http://www.w3.org/2000/svg');d.setAttribute('width',Math.round(w*k));d.setAttribute('height',Math.round(h*k));const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(d));await im.decode();const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(im,0,0);const tx=new T.CanvasTexture(c);tx.colorSpace='srgb';return{tx,ar:w/h}})().catch(e=>{texts.delete(src);throw e}));
  const{tx,ar}=await texts.get(src),z=s.size||4,m=new T.SpriteMaterial({map:tx,depthWrite:false,toneMapped:false}),sp=new T.Sprite(m);sp.scale.set(z*ar,z,1);return{root:new T.Group().add(sp),R:z*Math.max(1,ar)*.55,flat:true,update(st){m.opacity=st.opacity;m.rotation=(st.tilt||0)*Math.PI/180},anchor:p=>({top:V(0,z/2,0),bottom:V(0,-z/2,0),left:V(-z*ar/2,0,0),right:V(z*ar/2,0,0)})[p[0]]||V()}}
// a model made of other actors: {"group":[{"shape":"box","at":[0,1,0]},...]}; a part may carry an id, used in anchors
async function group(s,use,tr,env){const root=new T.Group(),kids=[];let R=1;for(const p of s.group){const a=await build(p,use,tr,env),h=new T.Group();h.add(a.root);h.position.set(...(p.at||[0,0,0]));if(p.rot)h.rotation.set(...p.rot.map(v=>v*Math.PI/180));h.scale.setScalar(p.scale||1);root.add(h);kids.push({a,h,p});R=Math.max(R,h.position.length()+a.R*(p.scale||1))}
  return{root,R,update(st,ck){for(const k of kids)k.a.update({...k.p,...st,tilt:k.p.tilt,color:k.p.color,opacity:st.opacity*(k.p.opacity??1)},ck)},anchor(p){const k=kids.find(k=>k.p.id==p[0]);if(!k)return V();const v=k.a.anchor(p.slice(1));return v&&v.multiplyScalar(k.p.scale||1).applyQuaternion(k.h.quaternion).add(k.h.position)}}}

const KIND={molecule,protein,dna,cells,planet,terrain:N.terrain,cloud:N.cloud,rain:N.rain,stream:N.stream,arrow:N.arrow,shape,icon,text,flow,surface,particles,svg,group};
export const kinds=Object.keys(KIND);
export async function build(spec,use,tr,env){let n=0;while(spec.use){const r=env.resources?.[spec.use];if(!r)throw Error('unknown resource: '+spec.use);if(++n>8)throw Error('resources refer to each other');const{use:_,...o}=spec;spec={...r,...o}}
  const k=kinds.find(k=>k in spec);if(!k)throw Error('unknown actor: '+JSON.stringify(spec).slice(0,80));const a={kind:k,spec,...await KIND[k](spec,use,tr,env)};
  // copies: [[x,y,z,scale],...] or {count,area,seed}. Clones share geometry, textures and materials, so they cost almost nothing.
  if(spec.copies){const r=rng(spec.copies.seed||3),A=spec.copies.area||[20,0,10],L=Array.isArray(spec.copies)?spec.copies:Array.from({length:clamp(spec.copies.count||10,1,400)},()=>[(r()-.5)*A[0],(r()-.5)*A[1],(r()-.5)*A[2],.7+r()*.6]),one=a.root,root=new T.Group(),base=a.anchor;
    L.forEach((c,i)=>{const h=new T.Group();h.add(i?one.clone():one);h.position.set(c[0]||0,c[1]||0,c[2]||0);h.scale.setScalar(c[3]||1);root.add(h)});a.root=root;a.R=Math.max(...L.map(c=>Math.hypot(c[0]||0,c[1]||0,c[2]||0)+a.R*(c[3]||1)));a.box=null;
    a.anchor=p=>{const c=L[+p[0]-1],v=base(c?p.slice(1):p);return v&&(c?v.multiplyScalar(c[3]||1).add(V(c[0]||0,c[1]||0,c[2]||0)):v)}}
  return a}
