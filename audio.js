'use strict';
/* Audio engine: sources (demo synth, mic, file), live analysis (bands, onsets, BPM, drop/build, mood). */
class Engine{
 constructor(){
  this.ctx=null;this.src=null;this.name='';this.kind='none';
  this.f={bass:0,mid:0,high:0,beat:0,drop:0,energy:0,cent:.4,build:0,bpm:0,beats:0,acc:0,mood:'—',level:0,onsets:0};
  this.freq=null;this.time=null;this.prev=null;this.fluxHist=[];this.lastOn=-9;this.gaps=[];
  this.bassSlow=0;this.bassFast=0;this.maxB=.3;this.breakAt=-1;this.lastDrop=-99;this.listeners=[];this.hiSlow=0;this.eFast=0;this.eSlow=0;
  this.tex=new Uint8Array(512*2);this._bpmShown=0;
 }
 on(fn){this.listeners.push(fn)}
 emit(t,d){this.listeners.forEach(l=>l(t,d))}
 async init(){
  if(this.ctx)return;
  const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C({latencyHint:'interactive'});
  this.an=this.ctx.createAnalyser();this.an.fftSize=2048;this.an.smoothingTimeConstant=.55;this.an.minDecibels=-90;this.an.maxDecibels=-18;
  this.master=this.ctx.createGain();this.master.gain.value=.9;
  this.comp=this.ctx.createDynamicsCompressor();
  this.master.connect(this.comp);this.comp.connect(this.an);this.comp.connect(this.ctx.destination);
  this.rec=this.ctx.createMediaStreamDestination();this.comp.connect(this.rec);
  this.freq=new Uint8Array(this.an.frequencyBinCount);this.time=new Uint8Array(this.an.fftSize);this.prev=new Uint8Array(this.an.frequencyBinCount);
  const L=this.ctx.sampleRate*1,b=this.ctx.createBuffer(1,L,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;this.noise=b;
 }
 stop(){
  if(this.sched){clearInterval(this.sched);this.sched=null}
  if(this.stream){this.stream.getTracks().forEach(t=>t.stop());this.stream=null}
  if(this.el){this.el.pause();this.el=null}
  if(this.node){try{this.node.disconnect()}catch(e){}this.node=null}
  this.kind='none';this.reset();
 }
 reset(){this.gaps=[];this.fluxHist=[];this.f.bpm=0;this._bpmShown=0;this.breakAt=-1;this.maxB=.3}
 async demo(){
  await this.init();await this.ctx.resume();this.stop();this.kind='demo';this.name='DEMO TRACK · 124 BPM';
  this.bpm=124;this.step=0;this.next=this.ctx.currentTime+.12;
  this.dg=this.ctx.createGain();this.dg.gain.value=.85;this.dg.connect(this.master);
  this.pump=this.ctx.createGain();this.pump.gain.value=1;this.pump.connect(this.dg);
  this.sched=setInterval(()=>this.tick(),25);this.tick();
 }
 tick(){
  const spb=60/this.bpm/4;
  while(this.next<this.ctx.currentTime+.18){this.play(this.step,this.next);this.next+=spb;this.step++}
 }
 env(g,t,a,d,peak){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
 play(step,t){
  const s=step%16,bar=Math.floor(step/16)%16,beat=Math.floor(s/4),c=this.ctx,spb=60/this.bpm;
  const sec=bar<4?'intro':bar<8?'break':'drop';
  const kick=(sec==='intro'||sec==='drop')&&s%4===0;
  if(kick)this.kick(t);
  if(sec==='drop'||(sec==='intro'&&bar>=2)){if(s%4===2)this.hat(t,.9);} 
  if(sec!=='break'&&s%2===1&&sec==='drop')this.hat(t,.35);
  if(sec==='drop'&&(s===4||s===12))this.clap(t);
  if(sec==='break'&&bar===7&&s>=8){this.clap(t,.35+(s-8)*.08)}
  if(sec==='drop'||(sec==='intro'&&bar>=2)){ if(s%4!==0||sec==='drop'){const notes=[55,55,82.4,55,65.4,55,98,55,55,82.4,55,73.4,55,65.4,49,55];if(s%2===0||sec==='drop')this.bass(t,notes[s],sec==='drop'?1:.7)} }
  if(sec==='break'&&s===0&&bar%2===0)this.pad(t,bar===4||bar===6?[220,261.6,329.6]:[196,233.1,293.7],spb*8);
  if(sec==='drop'&&s===0&&bar%4===0)this.pad(t,bar===8||bar===12?[220,261.6,329.6]:[174.6,220,261.6],spb*16);
  if(sec==='break'&&bar===6&&s===0)this.riser(t,spb*8);
  if(sec==='drop'&&s%2===0){const arp=[440,523.3,659.3,784,659.3,523.3,587.3,698.5];this.lead(t,arp[(s/2+bar)%8]*(bar%8>=4?.75:1))}
  if(kick){this.pump.gain.cancelScheduledValues(t);this.pump.gain.setValueAtTime(.45,t);this.pump.gain.linearRampToValueAtTime(1,t+spb*.85)}
 }
 kick(t){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);g.gain.setValueAtTime(1.0,t);g.gain.exponentialRampToValueAtTime(.001,t+.34);o.connect(g);g.connect(this.dg);o.start(t);o.stop(t+.36)}
 nz(t,dur,type,freq,q,peak,dest){const c=this.ctx,s=c.createBufferSource();s.buffer=this.noise;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=c.createGain();this.env(g,t,.002,dur,peak);s.connect(f);f.connect(g);g.connect(dest||this.dg);s.start(t,Math.random());s.stop(t+dur+.05)}
 hat(t,v){this.nz(t,.05,'highpass',7500,.7,.22*v)}
 clap(t,v=1){this.nz(t,.16,'bandpass',1500,.8,.55*v);this.nz(t+.012,.12,'bandpass',2400,.8,.35*v)}
 bass(t,fr,v){const c=this.ctx,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=fr;f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(140,t+.18);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.42*v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(f);f.connect(g);g.connect(this.pump);o.start(t);o.stop(t+.22)}
 pad(t,notes,dur){const c=this.ctx;notes.forEach(n=>[-6,6].forEach(dt=>{const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=n;o.detune.value=dt;f.type='lowpass';f.frequency.value=1400;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+dur*.4);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(f);f.connect(g);g.connect(this.pump);o.start(t);o.stop(t+dur+.05)}))}
 riser(t,dur){const c=this.ctx,s=c.createBufferSource();s.buffer=this.noise;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=2.5;f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(9000,t+dur);const g=c.createGain();g.gain.setValueAtTime(.01,t);g.gain.exponentialRampToValueAtTime(.45,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.02);s.connect(f);f.connect(g);g.connect(this.dg);s.start(t);s.stop(t+dur+.05);
  const o=c.createOscillator(),og=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(1760,t+dur);og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(.08,t+dur);og.gain.linearRampToValueAtTime(0,t+dur+.02);o.connect(og);og.connect(this.dg);o.start(t);o.stop(t+dur+.05)}
 lead(t,fr){const c=this.ctx,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='square';o.frequency.value=fr;f.type='lowpass';f.frequency.value=3200;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(f);f.connect(g);g.connect(this.dg);o.start(t);o.stop(t+.18)}
 async mic(){
  await this.init();await this.ctx.resume();this.stop();
  this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  this.node=this.ctx.createMediaStreamSource(this.stream);const g=this.ctx.createGain();g.gain.value=2.2;this.node.connect(g);g.connect(this.an);this.node.connect(this.rec);this.kind='mic';this.name='LIVE MIC';
 }
 async file(file){
  await this.init();await this.ctx.resume();this.stop();
  const el=new Audio();el.src=URL.createObjectURL(file);el.crossOrigin='anonymous';el.loop=true;this.el=el;
  this.node=this.ctx.createMediaElementSource(el);this.node.connect(this.master);await el.play();this.kind='file';this.name=file.name.replace(/\.[^.]+$/,'').toUpperCase().slice(0,32);
 }
 toggle(){if(this.kind==='file'&&this.el){this.el.paused?this.el.play():this.el.pause()}else if(this.ctx){this.ctx.state==='running'?this.ctx.suspend():this.ctx.resume()}}
 /* per-frame analysis; returns features */
 update(now,dt){
  const f=this.f;
  if(!this.ctx||this.kind==='none'||this.ctx.state!=='running'){this.idle(now,dt);return f}
  const an=this.an;an.getByteFrequencyData(this.freq);an.getByteTimeDomainData(this.time);
  const F=this.freq,n=F.length,hz=this.ctx.sampleRate/an.fftSize;
  const avg=(a,b)=>{let s=0,k=0;for(let i=Math.max(1,a|0);i<Math.min(n,b|0);i++){s+=F[i];k++}return k?s/k/255:0};
  const bass=avg(30/hz,150/hz),mid=avg(150/hz,2000/hz),high=avg(2000/hz,10000/hz);
  // flux in low/mid range
  let flux=0;for(let i=1;i<70;i++){const d=F[i]-this.prev[i];if(d>0)flux+=d*(i<12?1.6:1)}flux/=70*255;
  this.prev.set(F);
  this.fluxHist.push(flux);if(this.fluxHist.length>50)this.fluxHist.shift();
  let m=0;for(const v of this.fluxHist)m+=v;m/=this.fluxHist.length;let sd=0;for(const v of this.fluxHist)sd+=(v-m)*(v-m);sd=Math.sqrt(sd/this.fluxHist.length);
  const thr=m+1.35*sd+.012;
  let onset=false;
  if(flux>thr&&now-this.lastOn>.2&&this.fluxHist.length>12){onset=true;const gap=now-this.lastOn;this.lastOn=now;if(gap<2.2){this.gaps.push(gap);if(this.gaps.length>28)this.gaps.shift()}
   f.beat=Math.min(1,.7+flux*6);f.beats++;f.onsets++;this.emit('beat',f)}
  const att=(a,b,r)=>a+(b-a)*(b>a?r:r*.35);
  f.bass=att(f.bass,bass,.6);f.mid=att(f.mid,mid,.5);f.high=att(f.high,high,.5);
  f.beat*=Math.pow(.0016,dt);
  f.drop*=Math.pow(.05,dt);
  let rms=0;for(let i=0;i<this.time.length;i+=4){const v=(this.time[i]-128)/128;rms+=v*v}rms=Math.sqrt(rms/(this.time.length/4));f.level=rms;
  f.energy=att(f.energy,Math.min(1,rms*3),.3);
  // centroid
  let num=0,den=0;for(let i=1;i<n;i++){num+=i*F[i];den+=F[i]}f.cent+=(((den?num/den:0)/n*6)-f.cent)*.05;f.cent=Math.max(0,Math.min(1,f.cent));
  // drop / build
  const kb=this.ctx.sampleRate>0?bass:0;
  this.bassFast+=(kb-this.bassFast)*Math.min(1,dt*9);this.bassSlow+=(kb-this.bassSlow)*Math.min(1,dt*.7);
  this.maxB=Math.max(this.maxB*Math.pow(.97,dt),this.bassFast,.18);
  this.hiSlow+=(high-this.hiSlow)*Math.min(1,dt*.8);
  const quiet=this.bassFast<this.maxB*.38;
  if(quiet){if(this.breakAt<0)this.breakAt=now;this.ambAt=0}
  else if(this.breakAt>0){
   const armed=now-this.breakAt>1.4;
   if(armed&&this.bassFast>this.maxB*.55&&now-this.lastDrop>6){f.drop=1;this.lastDrop=now;this.emit('drop',f);this.breakAt=-1}
   else if(!armed)this.breakAt=-1;
   else{if(!this.ambAt)this.ambAt=now;if(now-this.ambAt>.8){this.breakAt=-1;this.ambAt=0}}
  }
  f.build+=(((this.breakAt>0&&now-this.breakAt>1.2)?Math.min(1,(now-this.breakAt-1.2)/6):0)-f.build)*Math.min(1,dt*3);
  // bpm
  if(this.gaps.length>=6){const H=new Float32Array(200);for(const g of this.gaps){let b=60/g;while(b<80)b*=2;while(b>168)b/=2;for(let k=-3;k<=3;k++){const i=Math.round(b)+k;if(i>=0&&i<200)H[i]+=Math.exp(-k*k/4)}}
   let bi=0;for(let i=70;i<180;i++)if(H[i]>H[bi])bi=i;
   this._bpmShown=this._bpmShown?this._bpmShown+(bi-this._bpmShown)*.08:bi;f.bpm=this._bpmShown}
  f.acc+=dt*(.35+f.bass*1.6+f.beat*.8);
  // mood
  const e=f.energy,br=f.cent;f.mood=e<.12?'STILL':f.bpm&&f.bpm>135&&e>.4?'DRIVING':br>.55&&e>.25?'BRIGHT':e>.45?'HEAVY':br<.35?'WARM':'FLOWING';
  this.texFill(F);
  return f;
 }
 texFill(F){
  const T=this.tex,n=this.time.length;for(let i=0;i<512;i++){T[i]=this.time[(i*(n/512))|0]}
  const nn=F.length;for(let i=0;i<512;i++){const k=Math.pow(i/512,2.2)*nn*.38;T[512+i]=F[Math.min(nn-1,k|0)]}
 }
 idle(now,dt){
  const f=this.f,ph=(now*108/60)%1;
  const pulse=Math.exp(-ph*6);
  if(ph<this._ph){f.beats++;this.emit('beat',f)}this._ph=ph;
  f.beat=pulse*.8;f.bass=.2+.42*pulse;f.mid=.25+.12*Math.sin(now*.7);f.high=.18+.1*Math.sin(now*1.9);f.energy=.3;f.drop*=Math.pow(.05,dt);f.build*=.98;f.cent=.5+.2*Math.sin(now*.2);f.bpm=0;f.acc+=dt*(.35+f.bass);f.mood='—';
  const T=this.tex;for(let i=0;i<512;i++){const x=i/512;T[i]=128+110*(.5*Math.sin(x*50+now*3)+.3*Math.sin(x*130-now*5))*(.4+pulse*.6);T[512+i]=Math.min(255,255*Math.exp(-x*3.5)*(.55+.4*Math.sin(x*40+now*2)+pulse*.4))}
 }
}
