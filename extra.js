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
 const _flash=flash;flash=a=>_flash(X.safe?a*.15:X.show?a*.4:a);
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
 // scene packs: export all four slots as a file, import one back
 $('#bExport').onclick=()=>{const pack={app:'beat-to-shader',kind:'scene-pack',v:1,scenes:[0,1,2,3].map(i=>slotData(i))};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(pack,null,1)],{type:'application/json'}));a.download='beat-to-shader-scenes.json';document.body.appendChild(a);a.click();a.remove();toast('SCENE PACK SAVED · SHARE THE FILE')};
 $('#bImport').onclick=()=>$('#packfile').click();
 $('#packfile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const j=JSON.parse(r.result);const arr=j&&(j.scenes||j);if(!Array.isArray(arr))throw 0;let n=0;arr.slice(0,4).forEach((d,i)=>{if(d&&d.look&&LOOKS.some(l=>l.id===d.look)){saved[i]=d;n++}});if(!n)throw 0;try{localStorage.setItem('b2s.scenes',JSON.stringify(saved))}catch(e){}drawSlots();toast('IMPORTED '+n+' SCENE'+(n>1?'S':''))}catch(err){toast('NOT A SCENE PACK FILE')}};
  r.readAsText(f)});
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
 // particles
 const fxc=document.createElement('canvas');fxc.id='fxc';glc.after(fxc);X.fxc=fxc;const fx=fxc.getContext('2d');X.parts=false;
 const P=[];
 function fxResize(){fxc.width=tyc.width;fxc.height=tyc.height}
 addEventListener('resize',fxResize);fxResize();
 function emit(n,drop){const w=fxc.width,h=fxc.height,cap=S.quality<.75?260:700;for(let i=0;i<n&&P.length<cap;i++){
  const a=Math.random()*6.283,sp=(drop?260:70)*(.4+Math.random()),cx=drop?w/2:Math.random()*w,cy=drop?h*.45:h*(.55+Math.random()*.4);
  P.push({x:cx,y:cy,vx:drop?Math.cos(a)*sp:(Math.random()-.5)*30,vy:drop?Math.sin(a)*sp:-sp*(.6+Math.random()),l:1,d:.35+Math.random()*.5,s:(1+Math.random()*2.6),h:Math.random()})}}
 function drawParts(f,dt){
  if(!X.parts)return;const w=fxc.width,h=fxc.height,k=w/innerWidth;fx.clearRect(0,0,w,h);fx.globalCompositeOperation='lighter';
  if(!X.show&&f.high>.3&&Math.random()<.5)emit(2);
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.l-=dt*p.d;if(p.l<=0){P.splice(i,1);continue}
   p.vy-=dt*20*(1+f.bass);p.x+=p.vx*dt*k*(1+f.mid);p.y+=p.vy*dt*k;p.vx*=1-dt*.4;
   const hue=((S.P.hue*360+190+p.h*90+f.cent*60)%360),r=p.s*k*(1+f.beat*1.4);
   fx.fillStyle=`hsla(${hue},95%,${62+f.beat*20}%,${p.l*.9})`;fx.beginPath();fx.arc(p.x,p.y,r,0,6.283);fx.fill()}
 }
 function parts(){X.parts=!X.parts;$('#bParts').classList.toggle('on',X.parts);fxc.style.display=X.parts?'block':'none';if(!X.parts)fx.clearRect(0,0,fxc.width,fxc.height);toast(X.parts?'PARTICLES ON':'PARTICLES OFF')}
 E.on((t,f)=>{if(!X.parts)return;if(X.show){if(t==='drop')emit(X.safe?20:70,true);return}if(t==='beat')emit(X.safe?4:14);if(t==='drop')emit(X.safe?30:170,true)});
 function fold(){S.fold=!S.fold;$('#bFold').classList.toggle('on',S.fold);toast(S.fold?'KALEIDOSCOPE FOLD':'FOLD OFF')}
 const help=$('#help');function toggleHelp(){help.classList.toggle('on')}
 $('#bHelp').onclick=toggleHelp;$('#hx').onclick=toggleHelp;help.addEventListener('click',e=>{if(e.target===help)toggleHelp()});
 $('#bParts').onclick=parts;$('#bFold').onclick=fold;
 // the show: one tap, the engine performs
 // the show: a directed set (open, build, drop, release), not everything at once
 const BUILD_LOOKS=['frost','void','pulse','nebula','ember','mosaic'],DROP_LOOKS=['grid','chrome','laser','terrain','storm','tunnel','dots','vinyl','comet'];
 const D=X.D={n:0,act:'',at:0,beatAt:0,wasBuild:false,bi:0,di:0,dropAt:-99};
 const COPY={
  build:['LISTEN CLOSER / IT IS CHARGING / HOLD YOUR BREATH','THE ROOM GOES QUIET / EVERY BEAT STACKS / HERE IT COMES','LOWER THE LIGHTS / FEEL THE FLOOR TIGHTEN / ALMOST'],
  drop:['LET / IT / BREAK','ALL / IN / NOW','HANDS / UP / LOUD'],
  release:['THE SOUND BECOMES LIGHT / EVERY FREQUENCY GETS A COLOR / NOTHING IS KEYFRAMED','DESCRIBE A LOOK / IT ARRIVES ON THE BEAT / NO TIMELINE NEEDED','RUNS IN YOUR BROWSER / NOTHING IS UPLOADED / BUILT FOR LIVE'],
  outro:'BEAT TO SHADER / FREE AND OPEN SOURCE / PLAY IT YOURSELF'};
 const REL_LOOKS=['bloom','pulse','void','silk','vinyl'],cp=(arr,n)=>arr[Math.max(0,n-1)%arr.length];
 const lk=id=>LOOKS.findIndex(l=>l.id===id);
 function act(name,o){D.act=name;D.at=performance.now();D.beatAt=E.f.beats;
  if(o.look)setLook(lk(o.look),true);
  if(o.mode)setMode(o.mode);if(o.text){$('#txt').value=o.text;KIN.setText(o.text)}
  ['react','speed','warp','grain','hue'].forEach(k=>{if(o[k]!=null)S.T[k]=o[k]});
  S.crtT=o.crt?1:0;S.fold=!!o.fold;$('#bFold').classList.toggle('on',S.fold);syncUI()}
 X.act=act;X.COPY=COPY;
 function director(f,t){
  const bs=E.f.beats-D.beatAt;
  S.T.hue=.12+.4*(.5+.5*Math.sin(t*.035+D.n));
  if(f.build>.55&&!D.wasBuild&&D.act!=='build'&&performance.now()-D.at>4000){D.wasBuild=true;
   act('build',{look:BUILD_LOOKS[D.bi++%BUILD_LOOKS.length],mode:'lyric',text:cp(COPY.build,D.n+1),react:.5,speed:.3,grain:.3,crt:0});S.glitch=Math.max(S.glitch,.5)}
  if(f.build<.2)D.wasBuild=false;
  if(D.act==='build'){S.T.react=Math.min(.85,.5+f.build*.4);S.T.speed=.3+f.build*.3}
  if(D.act==='drop'){
   if(bs>=8&&D.step<8){D.step=8;setMode('off')}
   if(bs>=16&&D.step<16){D.step=16;act('drop',{look:REL_LOOKS[(D.n-1)%REL_LOOKS.length],mode:'lyric',text:cp(COPY.release,D.n),react:.55,speed:.4,grain:.25,crt:0});D.act='drop';D.beatAt=E.f.beats-17;D.step=16}
   if(bs>=40&&D.step<40&&D.n>=1){D.step=40;act('drop',{look:'aurora',mode:'lyric',text:COPY.outro,react:.4,speed:.3,grain:.3,crt:0});D.act='drop';D.beatAt=E.f.beats-41;D.step=40}
  }
  if(D.act==='open'&&performance.now()-D.at>24000&&!D.wasBuild){} 
 }
 E.on((t,f)=>{if(!X.show||t!=='drop'||performance.now()-D.t0<11000)return;D.n++;D.dropAt=performance.now();D.step=0;
  act('drop',{look:DROP_LOOKS[D.di++%DROP_LOOKS.length],mode:'slam',text:cp(COPY.drop,D.n),react:.85,speed:.6,warp:.4,grain:.2,crt:0});S.glitch=Math.max(S.glitch,.7)});
 async function show(){
  try{await E.demo()}catch(e){toast('COULD NOT START AUDIO');return}
  begin();X.show=true;D.t0=performance.now();D.n=0;KIN.meta=false;if(X.auto)auto();if(X.parts)parts();if(!X.parts)parts();
  act('open',{look:'aurora',mode:'lyric',text:'AUDIO IN / LIGHT OUT / BEAT TO SHADER',react:.45,speed:.35,warp:.3,grain:.3,crt:0});
  S.hud=false;document.body.classList.add('nohud');toast('THE SHOW · H BRINGS THE CONTROLS BACK');
 }
 $('#bShow').onclick=show;if(Q.has('show'))setTimeout(show,300);
 X.frame=(f,dt,t)=>{
  S.punch=(f.beat*.6+f.drop*.8)*(X.safe?.2:1);if(X.show){director(f,t);const near=performance.now()-D.dropAt<3500;S.punch*=near?.7:.15;if(!near&&performance.now()-D.at>1500)S.glitch=Math.min(S.glitch,.06)}drawParts(f,dt);

  X.hit*=Math.pow(.004,dt);if(X.hit>.02)f.beat=Math.max(f.beat,X.hit);
  if(X.safe){f.drop*=.35;f.beat*=.7;S.glitch=Math.min(S.glitch,.18);S.wipe=Math.max(S.wipe,0)}
  if(S.camOn&&vid.readyState>=2){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ct);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vid);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0);S.camAsp=vid.videoWidth/vid.videoHeight||1.33}
  drawTL(f,performance.now());
 };
 X.key=(k,e)=>{
  if(X.show&&k!=='h'&&k!=='f'&&k!==' '&&k!=='?')X.show=false;
  if(e.metaKey||e.ctrlKey)return false;
  if('asdf'.includes(k)&&k.length===1){doHit(k);return true}
  if(k==='p'){parts();return true}if(k==='k'){fold();return true}if(k==='?'){toggleHelp();return true}if(k==='escape'){help.classList.remove('on')}
  if(k==='0'){setLook(9);return true}if(k==='-'){setLook(10);return true}if(k==='='){setLook(11);return true}
  if(k==='v'){auto();return true}if(k==='b'){cam();return true}if(k==='n'){safe();return true}
  if(k==='['||k===']'){X.sel=(X.sel+(k===']'?1:3))%4;recall(X.sel);drawSlots();return true}
  return false;
 };
 return X;
})();
