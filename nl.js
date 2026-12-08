'use strict';
/* Natural-language look commands: Gemini (via /api/look) first, local parser as the always-on fallback. */
const NL={
 looks:{aurora:['aurora','northern','ribbon','ribbons','borealis','sky'],scope:['scope','oscilloscope','waveform','phosphor','crt','trace'],grid:['grid','synthwave','outrun','retrowave','sunset','sun'],chrome:['chrome','liquid','metal','mercury','melt','silver','fluid'],tunnel:['tunnel','prism','kaleidoscope','vortex','portal','warp tunnel'],frost:['frost','ice','icy','crystal','snow','winter','cells'],pulse:['pulse','sonar','radar','rings','echo'],storm:['storm','lightning','thunder','electric','bolt'],bloom:['bloom','flower','petal','petals','neon garden'],laser:['laser','lasers','beam','beams','rave'],terrain:['terrain','mountain','mountains','landscape','flyover'],void:['void','black hole','abyss','darkness'],silk:['silk','satin','waveform ribbons'],nebula:['nebula','galaxy','cosmos','starfield','deep space','stars'],dots:['dots','dot matrix','pixel','pixels','equalizer grid','led wall','8bit','8-bit'],ember:['ember','embers','fire','flames','sparks','campfire','bonfire'],vinyl:['vinyl','record','turntable','grooves','dj deck','retro record'],mosaic:['mosaic','stained glass','glass','tiles','voronoi','church window'],comet:['comet','comets','meteor','meteors','meteor shower','shooting star','shooting stars']},
 hues:{red:.97,crimson:.97,orange:.06,amber:.1,gold:.12,yellow:.15,lime:.22,green:.3,emerald:.33,teal:.45,cyan:.5,aqua:.5,blue:.6,indigo:.68,purple:.76,violet:.78,magenta:.88,pink:.92,white:null},
 modes:{slam:['slam','punch','pop','single word','one word'],stack:['stack','poster','justified','lines'],wave:['wave','bounce','ripple','wavy'],marquee:['marquee','scroll','ticker','crawl'],glitch:['glitch','scramble','decode','datamosh']},
 parse(cmd){
  const s=' '+cmd.toLowerCase().replace(/[^a-z0-9 ,.\-"']/g,' ')+' ';
  const q=cmd.match(/["“'‘]([^"”'’]{2,60})["”'']/);
  const sq=q?s.replace(q[1].toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),' '):s;
  const has=w=>new RegExp('\\b'+w+'\\b').test(sq);
  const o={look:null,react:null,speed:null,warp:null,grain:null,hue:null,crt:null,glitch:null,mode:null,text:null,when:'now'};const tags=[];
  for(const k in NL.looks){if(NL.looks[k].some(has)){o.look=k;tags.push(k.toUpperCase());break}}
  if(/\b(1980s|80s|eighties|vhs|retro tv|old tv|tube|crt)\b/.test(sq)){o.crt=true;tags.push('CRT')}
  if(/\b(clean|crisp|smooth|no grain)\b/.test(sq)){o.grain=0;o.crt=false;tags.push('CLEAN')}
  if(/\b(grainy|grain|film|noisy|gritty|dirty|analog)\b/.test(sq)){o.grain=.8;tags.push('GRAIN')}
  if(/\b(glitch|glitchy|broken|corrupt|datamosh)\b/.test(sq)){o.glitch=.7;tags.push('GLITCH')}
  if(/\b(slow|slower|dreamy|calm|gentle|chill)\b/.test(sq)){o.speed=.2;o.react=.45;tags.push('CALM')}
  if(/\b(fast|faster|frantic|hyper|crazy|wild|speed up|speed it up|speed this up)\b/.test(sq)){o.speed=.95;tags.push('FAST')}
  if(/\b(intense|aggressive|hard|harder|punchy|violent|heavy|explosive)\b/.test(sq)){o.react=1;o.warp=.7;tags.push('INTENSE')}
  if(/\b(brighter|more energy|energetic|pump it up|turn it up)\b/.test(sq)){if(o.react===null)o.react=.85;tags.push('ENERGY')}
  if(/\b(subtle|soft|minimal|quiet)\b/.test(sq)){o.react=.3;o.warp=.15;tags.push('SUBTLE')}
  if(/\b(warp|warped|melting|distort|trippy|psychedelic)\b/.test(sq)){o.warp=.9;tags.push('WARP')}
  for(const h in NL.hues){if(has(h)){if(NL.hues[h]!==null)o.hue=NL.hues[h];tags.push(h.toUpperCase());break}}
  for(const m in NL.modes){if(NL.modes[m].some(has)){o.mode=m;tags.push(m.toUpperCase());break}}
  if(q){o.text=q[1].toUpperCase();tags.push('TEXT')}
  if(/\b(drop|chorus|hook|bass drop|beat drop)\b/.test(sq)){o.when='drop'}
  else if(/\b(build|build up|buildup|riser|rise)\b/.test(sq)){o.when='build'}
  const m2=sq.match(/every (\d+) (bars?|beats?)/);if(m2){o.when=(m2[2][0]==='b'&&m2[2][1]==='a'?'bar:':'beat:')+m2[1]}
  if(!m2){const m3=sq.match(/\bat bar (\d{1,3})\b/)||sq.match(/\bbar (\d{1,3})\b/);if(m3){o.when='at:'+m3[1];tags.push('BAR '+m3[1])}}
  o.note=tags.slice(0,5).join(' · ')||'NO CHANGE';o.local=true;
  const any=tags.length>0;return{cfg:o,any};
 },
 async resolve(cmd,state){
  const loc=NL.parse(cmd);
  try{
   const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4500);
   const r=await fetch('/api/look',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({command:cmd,state}),signal:ctl.signal});clearTimeout(to);
   if(r.ok){const j=await r.json();if(j&&j.cfg){const c=j.cfg;const ok=v=>v===null||v===undefined?null:v;
     const cfg={look:NL.looks[c.look]?c.look:null,react:ok(c.react),speed:ok(c.speed),warp:ok(c.warp),grain:ok(c.grain),hue:ok(c.hue),crt:c.crt===undefined?null:c.crt,glitch:ok(c.glitch),mode:NL.modes[c.mode]?c.mode:null,text:c.text?String(c.text).toUpperCase().slice(0,80):null,when:/^(now|drop|build|bar:\d+|beat:\d+|at:\d+)$/.test(c.when)?c.when:'now',note:String(c.note||'').toUpperCase().slice(0,40)||loc.cfg.note,ai:true};
     return cfg}}
  }catch(e){}
  return loc.any?loc.cfg:null;
 }
};
