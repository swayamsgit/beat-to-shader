'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const Q=new URLSearchParams(location.search),OBS=Q.has('obs');
const E=new Engine();
const glc=$('#gl'),tyc=$('#type'),spc=$('#spec');
const gl=glc.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})||glc.getContext('experimental-webgl');
const tx=tyc.getContext('2d'),sx=spc.getContext('2d');
const KNOBS=[['react','REACT'],['speed','SPEED'],['warp','WARP'],['grain','GRAIN'],['hue','HUE']];
const MODES=[['slam','SLAM','Q'],['stack','STACK','W'],['wave','WAVE','E'],['marquee','MARQ','R'],['glitch','GLITCH','T'],['lyric','LYRIC','U'],['off','OFF','Y']];
const S={look:0,prev:-1,wipe:2,P:{react:.7,speed:.5,warp:.35,grain:.25,hue:0},T:{react:.7,speed:.5,warp:.35,grain:.25,hue:0},crt:0,crtT:0,glitch:0,glitchT:0,mode:'slam',alpha:false,cues:[],hud:true,beatInBar:0,quality:1};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2400)};
if(!gl){document.body.innerHTML='<div style="padding:40px;font:14px monospace">WebGL is not available in this browser.</div>';throw 0}

/* ---------- GL ---------- */
const progs=[];let quad,tex;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(s));return null}return s}
function build(i){
 if(progs[i])return progs[i];
 const v=compile(gl.VERTEX_SHADER,VERT),f=compile(gl.FRAGMENT_SHADER,HEAD+LOOKS[i].body+MAIN);if(!v||!f)return null;
 const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(p));return null}
 const U={};['uRes','uTime','uAcc','uBass','uMid','uHigh','uBeat','uEnergy','uBuild','uDrop','uCent','uReact','uSpeed','uWarp','uGrain','uHue','uCRT','uGlitch','uAlpha','uWipe','uTex','uCam','uCamOn','uCamAsp','uFold','uPunch'].forEach(n=>U[n]=gl.getUniformLocation(p,n));
 return progs[i]={p,U};
}
quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,512,2,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,E.tex);
[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
let W=0,H=0,dpr=1;
function resize(){dpr=Math.min(window.devicePixelRatio||1,2);const w=innerWidth,h=innerHeight,sc=dpr*S.quality;W=Math.max(2,Math.round(w*sc));H=Math.max(2,Math.round(h*sc));
 glc.width=W;glc.height=H;tyc.width=Math.round(w*dpr);tyc.height=Math.round(h*dpr);spc.width=Math.round(w*dpr);spc.height=Math.round(56*dpr);gl.viewport(0,0,W,H)}
addEventListener('resize',resize);
function draw(i,t,wipe){
 const pr=build(i);if(!pr)return;const u=pr.U,f=E.f;gl.useProgram(pr.p);
 gl.uniform2f(u.uRes,W,H);gl.uniform1f(u.uTime,t);gl.uniform1f(u.uAcc,f.acc);gl.uniform1f(u.uBass,f.bass);gl.uniform1f(u.uMid,f.mid);gl.uniform1f(u.uHigh,f.high);gl.uniform1f(u.uBeat,f.beat);gl.uniform1f(u.uEnergy,f.energy);gl.uniform1f(u.uBuild,f.build);gl.uniform1f(u.uDrop,f.drop);gl.uniform1f(u.uCent,f.cent);
 const P=S.P;gl.uniform1f(u.uReact,P.react);gl.uniform1f(u.uSpeed,.2+P.speed*1.6);gl.uniform1f(u.uWarp,P.warp);gl.uniform1f(u.uGrain,P.grain);gl.uniform1f(u.uHue,P.hue);gl.uniform1f(u.uCRT,S.crt);gl.uniform1f(u.uGlitch,S.glitch);gl.uniform1f(u.uAlpha,S.alpha?1:0);gl.uniform1f(u.uWipe,wipe);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,S.camTex||tex);gl.uniform1i(u.uCam,1);gl.uniform1f(u.uCamOn,S.camOn?1:0);gl.uniform1f(u.uCamAsp,S.camAsp||1.78);gl.uniform1f(u.uFold,S.fold?1:0);gl.uniform1f(u.uPunch,S.punch||0);gl.activeTexture(gl.TEXTURE0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}

/* ---------- UI build ---------- */
LOOKS.forEach((l,i)=>{const b=document.createElement('button');b.innerHTML=`<small>${i+1}</small>${l.name}`;b.onclick=()=>setLook(i);$('#pads').appendChild(b)});
MODES.forEach(([id,name,k])=>{const b=document.createElement('button');b.textContent=name;b.dataset.m=id;b.title=k;b.onclick=()=>setMode(id);$('#modes').appendChild(b)});
KNOBS.forEach(([k,n])=>{const d=document.createElement('div');d.className='knob';d.dataset.k=k;d.innerHTML=`<div class="dial"></div><div class="cap"></div><span>${n}</span>`;$('#knobs').appendChild(d);
 let y0,v0;d.addEventListener('pointerdown',e=>{y0=e.clientY;v0=S.T[k];d.setPointerCapture(e.pointerId)});
 d.addEventListener('pointermove',e=>{if(y0==null)return;S.T[k]=Math.max(0,Math.min(1,v0+(y0-e.clientY)/140));syncKnobs()});d.addEventListener('pointerup',()=>y0=null);
 d.addEventListener('wheel',e=>{e.preventDefault();S.T[k]=Math.max(0,Math.min(1,S.T[k]-e.deltaY*.001));syncKnobs()},{passive:false});d.addEventListener('dblclick',()=>{S.T[k]={react:.7,speed:.5,warp:.35,grain:.25,hue:0}[k];syncKnobs()})});
function syncKnobs(){$$('.knob').forEach(d=>{const v=S.T[d.dataset.k];d.querySelector('.dial').style.setProperty('--v',v);d.querySelector('.cap').textContent=Math.round(v*100)})}
function syncUI(){$$('#pads button').forEach((b,i)=>b.classList.toggle('on',i===S.look));$$('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.mode));$('#bCrt').classList.toggle('on',S.crtT>.5);$('#bAlpha').classList.toggle('on',S.alpha);syncKnobs()}
function setLook(i,quiet){if(i===S.look)return;S.prev=S.look;S.look=i;S.wipe=0;wipeT0=performance.now();S.glitch=Math.max(S.glitchT,.9);if(!quiet)toast(LOOKS[i].name);syncUI()}
function setMode(m){S.mode=m;KIN.mode=m;syncUI()}
$('#txt').addEventListener('input',e=>KIN.setText(e.target.value));
$('#bCrt').onclick=()=>{S.crtT=S.crtT>.5?0:1;syncUI()};
$('#bAlpha').onclick=()=>{S.alpha=!S.alpha;document.body.classList.toggle('alpha',S.alpha);syncUI();toast(S.alpha?'TRANSPARENT BACKGROUND':'SOLID BACKGROUND')};
function stateStr(){return JSON.stringify({look:LOOKS[S.look].id,react:+S.T.react.toFixed(2),speed:+S.T.speed.toFixed(2),warp:+S.T.warp.toFixed(2),grain:+S.T.grain.toFixed(2),hue:+S.T.hue.toFixed(2),crt:S.crtT>.5,mode:S.mode})}

/* ---------- command bar + cues ---------- */
function applyCfg(c,instant){
 if(c.look){setLook(LOOKS.findIndex(l=>l.id===c.look),true)}
 ['react','speed','warp','grain','hue'].forEach(k=>{if(c[k]!==null&&c[k]!==undefined)S.T[k]=Math.max(0,Math.min(1,c[k]))});
 if(c.crt!==null&&c.crt!==undefined)S.crtT=c.crt?1:0;if(c.glitch!==null&&c.glitch!==undefined){S.glitch=Math.max(S.glitch,c.glitch);S.glitchT=0}
 if(c.mode)setMode(c.mode);if(c.text){$('#txt').value=c.text;KIN.setText(c.text)}
 S.glitch=Math.max(S.glitch,.7);syncUI();
}
function addCue(c){S.cues=S.cues.filter(x=>x.when!==c.when);S.cues.push(c);renderCues()}
function whenLabel(w){return w==='drop'?'ON DROP':w==='build'?'ON BUILD':w.startsWith('bar:')?'EVERY '+w.slice(4)+' BARS':w.startsWith('beat:')?'EVERY '+w.slice(5)+' BEATS':w.startsWith('at:')?'BAR '+w.slice(3):'NOW'}
function renderCues(){const el=$('#cues');el.innerHTML='';S.cues.forEach((c,i)=>{const d=document.createElement('div');d.className='cue armed';d.innerHTML=`<span>${whenLabel(c.when)}</span><b>${c.note||'LOOK'}</b><button title="Remove">✕</button>`;d.querySelector('button').onclick=()=>{S.cues.splice(i,1);renderCues()};el.appendChild(d)})}
$('#barm').addEventListener('submit',e=>{e.preventDefault();const n=parseInt($('#barmin').value,10);if(!n||n<1||n>999)return;const o=JSON.parse(stateStr());o.text=o.t;delete o.t;o.when='at:'+n;o.note=LOOKS[S.look].name+' @ BAR '+n;addCue(o);toast('ARMED \u00b7 BAR '+n+' \u00b7 '+LOOKS[S.look].name);$('#barmin').value=''});
$('#cmd').addEventListener('submit',async e=>{e.preventDefault();const v=$('#cmdin').value.trim();if(!v)return;const f=$('#cmd');f.classList.add('busy');
 const cfg=await NL.resolve(v,stateStr());f.classList.remove('busy');
 if(!cfg){toast("COULDN'T READ THAT. TRY A LOOK, COLOR OR MOOD");return}
 if(cfg.when==='now'){applyCfg(cfg);toast((cfg.ai?'✦ ':'')+(cfg.note||'APPLIED'))}
 else{addCue(cfg);toast('ARMED · '+whenLabel(cfg.when)+' · '+(cfg.note||''))}
 $('#cmdin').value='';$('#cmdin').blur()});
E.on((t,f)=>{
 if(t==='beat'){S.beatInBar=(S.beatInBar+1)%4;KIN.beat(E.f.beats,Math.floor(E.f.beats/4));S.glitch=Math.max(S.glitch,S.glitchT+(f.beat>.9?.22:0));
  S.cues.forEach(c=>{const m=c.when.match(/^(bar|beat):(\d+)/);if(m){const n=+m[2]*(m[1]==='bar'?4:1);if(E.f.beats%n===0)applyCfg(c)}})
  let absFire=false;
  S.cues=S.cues.filter(c=>{const a=c.when.match(/^at:(\d+)$/);if(a&&E.f.beats>=+a[1]*4){applyCfg(c);toast('BAR '+a[1]+' \u00b7 '+(c.note||''));absFire=true;return false}return true});
  if(absFire)renderCues()}
 if(t==='drop'){$('#state').textContent='▼ DROP';setTimeout(()=>{if($('#state').textContent==='▼ DROP')$('#state').textContent=''},1800);flash(.5);S.glitch=1;
  S.cues.filter(c=>c.when==='drop').forEach(c=>{applyCfg(c);toast('DROP · '+(c.note||''))})}
});
let wasBuild=false;
/* ---------- sources ---------- */
async function start(kind){
 try{
  if(kind==='demo')await E.demo();else if(kind==='mic')await E.mic();else if(kind==='file'){$('#file').click();return}
  begin();
 }catch(err){console.error(err);toast(kind==='mic'?'MIC BLOCKED. ALLOW IT IN THE ADDRESS BAR':'COULD NOT START AUDIO')}
}
function begin(){$('#intro').classList.add('gone');document.body.classList.remove('intro');$('#srcname').textContent=E.name;S.cues.forEach(c=>c.when==='now');}
$$('[data-src]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.src)));
$('#file').onchange=async e=>{const f=e.target.files[0];if(f)loadFile(f);e.target.value=''};
async function loadFile(f){try{await E.file(f);begin()}catch(err){toast('COULD NOT PLAY THAT FILE')}}
['dragenter','dragover'].forEach(n=>addEventListener(n,e=>{e.preventDefault();document.body.classList.add('dragging')}));
['dragleave','drop'].forEach(n=>addEventListener(n,e=>{e.preventDefault();document.body.classList.remove('dragging')}));
addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f&&/audio|video/.test(f.type))loadFile(f)});
function flash(a){const f=$('#flash');f.style.transition='none';f.style.opacity=a;requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0})}

/* ---------- share / OBS / record ---------- */
function hashState(extra){const o=JSON.parse(stateStr());o.t=$('#txt').value;return '#'+encodeURIComponent(JSON.stringify(o))+(extra||'')}
function loadHash(){try{const h=decodeURIComponent(location.hash.slice(1));if(!h||h[0]!=='{')return;const o=JSON.parse(h);const i=LOOKS.findIndex(l=>l.id===o.look);if(i>=0){S.look=i}['react','speed','warp','grain','hue'].forEach(k=>{if(typeof o[k]==='number'){S.T[k]=o[k];S.P[k]=o[k]}});S.crtT=o.crt?1:0;S.crt=S.crtT;if(o.mode&&NL.modes[o.mode]||o.mode==='off'||o.mode==='lyric'){S.mode=o.mode;KIN.mode=o.mode}if(o.t){$('#txt').value=o.t;KIN.setText(o.t)}}catch(e){}}
function copy(txt,msg){(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast(msg),()=>{prompt('Copy this link',txt)})}
$('#bShare').onclick=()=>copy(location.origin+location.pathname+hashState(),'LOOK LINK COPIED');
$('#bObs').onclick=()=>copy(location.origin+location.pathname+'?obs=1&src=mic'+hashState(),'OBS URL COPIED · ADD AS BROWSER SOURCE');
let rec=null,chunks=[],xc,xx;
$('#bRec').onclick=()=>{
 if(rec){rec.stop();return}
 if(!E.ctx||E.kind==='none'){toast('START A SOURCE FIRST');return}
 if(E.ctx.state!=='running'){try{E.ctx.resume()}catch(e){}}
 xc=document.createElement('canvas');xc.width=glc.width;xc.height=glc.height;xx=xc.getContext('2d');
 const vs=xc.captureStream(30),mix=new MediaStream([...vs.getVideoTracks(),...E.rec.stream.getAudioTracks()]);
 const types=S.alpha?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 const mt=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
 rec=new MediaRecorder(mix,{mimeType:mt,videoBitsPerSecond:12e6});chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 rec.onstop=()=>{const b=new Blob(chunks,{type:'video/webm'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='beat-to-shader'+(S.alpha?'-alpha':'')+'.webm';a.click();rec=null;xc=null;$('#bRec').classList.remove('rec');$('#bRec').textContent='● REC';toast('SAVED '+(b.size/1048576).toFixed(1)+' MB WEBM')};
 rec.start(500);$('#bRec').classList.add('rec');$('#bRec').textContent='■ STOP';toast(S.alpha?'RECORDING WITH TRANSPARENCY':'RECORDING');
};
window.__rec=()=>rec;

/* ---------- keys ---------- */
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();
 if(k>='1'&&k<='9'&&k.length===1)setLook(+k-1);if((typeof EXT!=='undefined'&&EXT)&&EXT.key(k,e))return;const mm={q:'slam',w:'stack',e:'wave',r:'marquee',t:'glitch',u:'lyric',y:'off'};if(mm[k])setMode(mm[k]);
 if(k==='h'){S.hud=!S.hud;document.body.classList.toggle('nohud',!S.hud)}if(k==='f'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}
 if(k==='c'){S.crtT=S.crtT>.5?0:1;syncUI()}if(k===' '){e.preventDefault();E.toggle()}if(k==='/'||k==='enter'){e.preventDefault();$('#cmdin').focus()}});

/* ---------- loop ---------- */
let last=performance.now(),t0=performance.now(),slow=0,frames=0,wipeT0=0;
const ledEls=$$('#leds i');let lastB=-1;
function loop(now){
 requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const t=(now-t0)/1000;
 // adaptive resolution
 slow+=(dt*1000-slow)*.05;frames++;if(frames>90&&frames%60===0){if(slow>26&&S.quality>.5){S.quality=Math.max(.5,S.quality*.85);resize()}else if(slow<15&&S.quality<1&&frames%300===0){S.quality=Math.min(1,S.quality*1.1);resize()}}
 const f=E.update(t,dt);if((typeof EXT!=='undefined'&&EXT))EXT.frame(f,dt,t);
 // param smoothing
 for(const k in S.P)S.P[k]+=(S.T[k]-S.P[k])*Math.min(1,dt*6);
 S.crt+=(S.crtT-S.crt)*Math.min(1,dt*5);S.glitch=Math.max(S.glitchT,S.glitch*Math.pow(.02,dt));
 if(S.wipe<1.5){S.wipe=(performance.now()-wipeT0)/380;if(S.wipe>=1){S.wipe=2;S.prev=-1}}
 // build cue
 if(f.build>.5&&!wasBuild){wasBuild=true;$('#state').textContent='▲ BUILD';S.cues.filter(c=>c.when==='build').forEach(c=>{applyCfg(c);toast('BUILD · '+(c.note||''))})}
 if(f.build<.2&&wasBuild){wasBuild=false;if($('#state').textContent==='▲ BUILD')$('#state').textContent=''}
 // texture
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,2,gl.LUMINANCE,gl.UNSIGNED_BYTE,E.tex);
 gl.disable(gl.BLEND);
 if(!Q.has('nogl')){if(S.prev>=0&&S.wipe<1.5)draw(S.prev,t,2);
 draw(S.look,t,S.wipe<1.5?S.wipe:2);}
 // type
 const kd=tyc.width/innerWidth;KIN.age+=dt;
 if(document.body.classList.contains('intro'))tx.clearRect(0,0,tyc.width,tyc.height);else KIN.draw(tx,tyc.width,tyc.height,f,t,kd,S.alpha);
 // hud
 if(S.hud&&!OBS){
  $('#bpm').textContent=f.bpm?Math.round(f.bpm):'···';$('#bpm').classList.toggle('idle',!f.bpm);$('#mood').textContent=f.mood;
  if(f.beats!==lastB){lastB=f.beats;ledEls.forEach((l,i)=>l.classList.toggle('on',i===S.beatInBar))}
  drawSpec(f);if(E.name&&$('#srcname').textContent!==E.name)$('#srcname').textContent=E.name;
 }
 if(rec&&xc){xx.clearRect(0,0,xc.width,xc.height);xx.drawImage(glc,0,0);if(typeof EXT!=='undefined'&&EXT.parts)xx.drawImage(EXT.fxc,0,0,xc.width,xc.height);xx.drawImage(tyc,0,0,xc.width,xc.height)}
}
function drawSpec(f){
 const w=spc.width,h=spc.height;sx.clearRect(0,0,w,h);const n=72,bw=w/n,T=E.tex;
 for(let i=0;i<n;i++){const k=Math.pow(i/n,1.7),v=T[512+Math.min(511,(k*480)|0)]/255,bh=Math.max(2,v*h*.95);const hot=i<8?'255,45,85':'159,228,255';sx.fillStyle=`rgba(${hot},${.25+v*.6})`;sx.fillRect(i*bw+1,h-bh,bw-2,bh)}
}
/* ---------- boot ---------- */
resize();KIN.setText($('#txt').value);KIN.mode='slam';loadHash();syncUI();
if(Q.get('look')){const i=LOOKS.findIndex(l=>l.id===Q.get('look'));if(i>=0)S.look=i;syncUI()}
if(Q.get('mode')){setMode(Q.get('mode'))}
if(OBS){document.body.classList.remove('intro');document.body.classList.add('obs','alpha');S.alpha=true;if(Q.get('t')){}
 const src=Q.get('src')||'mic';start(src==='demo'?'demo':'mic')}
if(Q.has('crt')){S.crtT=S.crt=1;syncUI()}
// precompile shaders one per idle frame
let ci=0;(function pre(){if(ci<LOOKS.length){build(ci++);setTimeout(pre,60)}})();
if(document.fonts&&document.fonts.load){document.fonts.load('800 40px Syncopate').catch(()=>{})}
requestAnimationFrame(loop);
window.__b2s={S,E,setLook,start};
if(Q.has('autostart')){E.demo().then(begin).catch(()=>{})}
