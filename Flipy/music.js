// Background music made by the browser as the film plays: soft chords and a slow melody. No audio files.
const SETS={calm:[[45,57,60,64,71],[41,53,60,64,69],[48,55,60,64,67],[43,55,59,62,69]],bright:[[48,55,64,67,74],[53,60,65,69,76],[45,57,64,67,72],[43,55,62,67,71]],wonder:[[50,57,62,66,69],[47,54,62,66,73],[43,55,59,66,69],[45,57,61,64,71]],tense:[[38,50,53,57,64],[39,51,55,58,62],[36,48,55,60,63],[37,49,56,61,64]]};
export class Music{
  constructor(m){this.off=m=='none';this.c=SETS[m]||SETS.calm;this.n=0}
  start(){if(this.off)return;if(this.x){this.x.resume();return}const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;const x=this.x=new A();this.out=x.createGain();this.out.gain.value=0;this.dk=x.createGain();const lp=x.createBiquadFilter();lp.frequency.value=2600;this.out.connect(this.dk);this.dk.connect(lp);lp.connect(x.destination);
    const d=x.createDelay(1);d.delayTime.value=.42;const f=x.createGain();f.gain.value=.38;this.out.connect(d);d.connect(f);f.connect(d);f.connect(this.dk);this.next=x.currentTime+.1;this.id=setInterval(()=>this.fill(),400)}
  tone(m,t,d,v,ty,a){const x=this.x,o=x.createOscillator(),g=x.createGain();o.type=ty;o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+d+.05)}
  fill(){while(this.next<this.x.currentTime+1.5){const c=this.c[this.n++%4],t=this.next;c.forEach((m,i)=>{this.tone(m,t,7.4,i?.03:.06,i?'triangle':'sine',1.6)});[1,3,2,4,3,1,4,2].forEach((k,i)=>this.tone(c[k]+12,t+i*.75,1.8,.032,'sine',.01));this.next+=6}}
  set(on){if(!this.x)return;this.out.gain.setTargetAtTime(on?1:0,this.x.currentTime,.35)}
  duck(on){if(this.dk)this.dk.gain.setTargetAtTime(on?.35:1,this.x.currentTime,.25)}
  stop(){clearInterval(this.id);this.x?.close();this.x=null}
}
