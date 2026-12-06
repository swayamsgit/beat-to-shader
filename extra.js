'use strict';
/* Performance extras: camera layer, Auto-VJ, scenes, timeline, hits, MIDI, safe mode. */
const EXT=(()=>{
 const X={hit:0,auto:false,safe:false,sel:0,hist:[],marks:[],lastAuto:0,midi:null};
 // camera texture
 const ct=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ct);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(p=>gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR));
 [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(p=>gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE));
 gl.activeTexture(gl.TEXTURE0);S.camTex=ct;S.camOn=false;
 const vid=document.createElement('video');vid.muted=true;vid.playsInline=true;let camStream=null;
 async function cam(){
  if(S.camOn){S.camOn=false;if(camStream)camStream.getTracks().forEach(t=>t.stop());camStream=null;$('#bCam').classList.remove('on');toast('CAMERA OFF');return}
  try{camStream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'}});vid.srcObject=camStream;await vid.play();S.camOn=true;$('#bCam').classList.add('on');toast('CAMERA LAYER · EDGES TINTED BY THE LOOK')}
  catch(e){toast('CAMERA BLOCKED OR MISSING')}
 }
 // safe mode
 const _flash=flash;flash=a=>_flash(X.safe?a*.15:a);
 function safe(){X.safe=!X.safe;$('#bSafe').classList.toggle('on',X.safe);toast(X.safe?'SAFE MODE · NO FLASHES, SOFTER GLITCH':'SAFE MODE OFF')}
 // scenes
 const BUILT=[
  {n:'NEON NIGHT',look:'grid',react:.75,speed:.55,warp:.3,grain:.2,hue:.05,crt:0,mode:'slam'},
  {n:'LAB SCOPE',look:'scope',react:.8,speed:.5,warp:.2,grain:.45,hue:.55,crt:1,mode:'glitch'},
  {n:'ICE COLD',look:'frost',react:.6,speed:.35,warp:.4,grain:.15,hue:.3,crt:0,mode:'wave'},
  {n:'SONAR RUN',look:'pulse',react:.85,speed:.6,warp:.3,grain:.25,hue:.75,crt:0,mode:'stack'}];
 let saved={};try{saved=JSON.parse(localStorage.getItem('b2s.scenes')||'{}')}catch(e){}
 const slots=$('#slots');
 function slotData(i){return saved[i]||BUILT[i]}
 function drawSlots(){slots.innerHTML='';for(let i=0;i<4;i++){const b=document.createElement('button');b.textContent=i+1;b.title=slotData(i).n||'Saved scene';b.className=(i===X.sel?'sel ':'')+(saved[i]?'user':'');b.onclick=()=>{X.sel=i;recall(i);drawSlots()};slots.appendChild(b)}}
 function recall(i){const d=slotData(i);applyCfg({look:d.look,react:d.react,speed:d.speed,warp:d.warp,grain:d.grain,hue:d.hue,crt:!!d.crt,mode:d.mode,text:d.t||null});toast('SCENE '+(i+1)+' · '+(d.n||'SAVED'))}
 $('#bSave').onclick=()=>{const o=JSON.parse(stateStr());o.t=$('#txt').value;o.n='MY SCENE '+(X.sel+1);saved[X.sel]=o;try{localStorage.setItem('b2s.scenes',JSON.stringify(saved))}catch(e){}drawSlots();toast('SAVED TO SLOT '+(X.sel+1))};
 drawSlots();
 // hits
 function doHit(k){
  if(k==='a')X.hit=1;
  if(k==='s'){S.glitch=Math.max(S.glitch,X.safe?.2:1);X.hit=Math.max(X.hit,.6)}
  if(k==='d'){KIN.beat(E.f.beats+1,0);X.hit=Math.max(X.hit,.8)}
  if(k==='f'){S.T.hue=(S.T.hue+.25)%1;syncKnobs();X.hit=Math.max(X.hit,.5)}
 }
 $$('[data-hit]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();doHit(b.dataset.hit)}));
 // auto vj
 function auto(){X.auto=!X.auto;$('#bAuto').classList.toggle('on',X.auto);toast(X.auto?'AUTO-VJ · THE ENGINE NOW PLAYS THE SHOW':'AUTO-VJ OFF')}
 const modes=['slam','stack','wave','marquee','glitch'];
 function pickLook(){let i;do{i=Math.floor(Math.random()*LOOKS.length)}while(i===S.look);setLook(i,true);$('#state').textContent='AUTO · '+LOOKS[i].name;setTimeout(()=>{if($('#state').textContent.startsWith('AUTO'))$('#state').textContent=''},1600)}
 E.on((t,f)=>{
  X.marks.push({t:performance.now(),k:t});
  if(!X.auto)return;
  if(t==='drop'){pickLook();setMode(modes[Math.floor(Math.random()*modes.length)]);S.T.hue=Math.random();S.T.react=Math.min(1,S.T.react+.1);syncKnobs();S.crtT=Math.random()<.4?1:0;syncUI()}
  if(t==='beat'&&E.f.beats%32===0&&E.f.beats>0)pickLook();
  if(t==='beat'&&E.f.beats%16===8)setMode(modes[Math.floor(Math.random()*modes.length)]);
 });
 // timeline
 const tc=$('#tlc'),tcx=tc.getContext('2d');let tlast=0;
 function drawTL(f,now){
  if(now-tlast<100)return;tlast=now;X.hist.push(f.energy*.6+f.bass*.4+f.drop*.4);if(X.hist.length>240)X.hist.shift();
  const w=tc.width,h=tc.height,n=240;tcx.clearRect(0,0,w,h);
  tcx.fillStyle='rgba(8,10,16,.55)';tcx.fillRect(0,0,w,h);
  tcx.fillStyle='rgba(159,228,255,.55)';
  X.hist.forEach((v,i)=>{const x=(i+n-X.hist.length)/n*w,bh=Math.min(h-6,v*(h-6)*1.4)+2;tcx.fillRect(x,h-bh,w/n-.5,bh)});
  X.marks=X.marks.filter(m=>now-m.t<24000);
  X.marks.forEach(m=>{if(m.k!=='drop'&&m.k!=='build')return;const x=w-(now-m.t)/24000*w;tcx.fillStyle=m.k==='drop'?'#ff2d55':'#9fe4ff';tcx.fillRect(x,0,2,h)});
  tcx.fillStyle='rgba(255,255,255,.7)';tcx.fillRect(w-2,0,2,h);
 }
 // MIDI
 async function midi(){
  if(X.midi){toast('MIDI ALREADY CONNECTED');return}
  if(!navigator.requestMIDIAccess){toast('MIDI NEEDS CHROME, EDGE OR OPERA');return}
  try{const acc=await navigator.requestMIDIAccess();X.midi=acc;
   const hook=()=>{let n=0;acc.inputs.forEach(inp=>{n++;inp.onmidimessage=m=>{const [s,a,b]=m.data,c=s&240;
    if(c===144&&b>0){if(a>=36&&a<45)setLook(a-36);else doHit('asdf'[a%4]);X.hit=Math.max(X.hit,b/127)}
    if(c===176&&a>=1&&a<=5){S.T[['react','speed','warp','grain','hue'][a-1]]=b/127;syncKnobs()}}});return n};
   acc.onstatechange=hook;const n=hook();$('#bMidi').classList.add('on');toast(n?'MIDI · '+n+' DEVICE'+(n>1?'S':'')+' · NOTES 36–44 = LOOKS, CC 1–5 = KNOBS':'MIDI READY · PLUG A CONTROLLER IN')}
  catch(e){toast('MIDI BLOCKED')}
 }
 $('#bCam').onclick=cam;$('#bAuto').onclick=auto;$('#bSafe').onclick=safe;$('#bMidi').onclick=midi;
 X.frame=(f,dt,t)=>{
  X.hit*=Math.pow(.004,dt);if(X.hit>.02)f.beat=Math.max(f.beat,X.hit);
  if(X.safe){f.drop*=.35;f.beat*=.7;S.glitch=Math.min(S.glitch,.18);S.wipe=Math.max(S.wipe,0)}
  if(S.camOn&&vid.readyState>=2){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ct);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vid);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0);S.camAsp=vid.videoWidth/vid.videoHeight||1.33}
  drawTL(f,performance.now());
 };
 X.key=(k,e)=>{
  if(e.metaKey||e.ctrlKey)return false;
  if('asdf'.includes(k)&&k.length===1){doHit(k);return true}
  if(k==='v'){auto();return true}if(k==='b'){cam();return true}if(k==='n'){safe();return true}
  if(k==='['||k===']'){X.sel=(X.sel+(k===']'?1:3))%4;recall(X.sel);drawSlots();return true}
  return false;
 };
 return X;
})();
