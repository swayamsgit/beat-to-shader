'use strict';
const KIN={
 font:'Syncopate, "Archivo Black", Impact, sans-serif',
 words:[],idx:0,lineIdx:0,age:9,lines:[],mode:'slam',seed:0,
 setText(t){this.lines=t.split(/\s*[\/\n]\s*/).map(s=>s.trim()).filter(Boolean);if(!this.lines.length)this.lines=['BEAT TO SHADER'];this.words=this.lines.join(' ').split(/\s+/);this.idx=0;this.lineIdx=0;this.age=9},
 beat(n,bar){this.age=0;this.bar=Math.floor(n/4);this.bi=n%4;if(this.mode==='stack'||this.mode==='glitch'||this.mode==='wave'){if(n%4===0){this.lineIdx=(this.lineIdx+1)%this.lines.length}}else{this.idx=(this.idx+1)%this.words.length}this.seed=Math.random()},
 fit(ctx,txt,maxW,maxH,weight){ctx.font=`${weight||700} 100px ${this.font}`;const w=ctx.measureText(txt).width||1;return Math.min(maxH,100*maxW/w)},
 draw(ctx,W,H,f,t,dprScale,alphaMode){
  ctx.clearRect(0,0,W,H);if(this.mode==='off')return;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const pulse=f.beat,drop=f.drop,m=this.mode,age=this.age;
  const col='#ffffff';
  ctx.shadowColor='rgba(150,225,255,'+(.35+pulse*.5)+')';ctx.shadowBlur=(18+pulse*40)*dprScale;
  const split=(fn)=>{ // RGB split on beats
   const o=(pulse*10+drop*18)*dprScale;
   if(o>1.5){ctx.globalCompositeOperation='lighter';ctx.save();ctx.translate(-o,0);ctx.fillStyle='rgba(255,40,90,.8)';ctx.strokeStyle='rgba(255,40,90,.8)';ctx.shadowBlur=0;fn();ctx.restore();ctx.save();ctx.translate(o,0);ctx.fillStyle='rgba(60,210,255,.8)';ctx.strokeStyle='rgba(60,210,255,.8)';ctx.shadowBlur=0;fn();ctx.restore();ctx.globalCompositeOperation='source-over'}
   ctx.fillStyle=col;ctx.strokeStyle=col;fn()};
  if(m==='slam'){
   const w=this.words[this.idx]||'',sz=this.fit(ctx,w,W*.86,H*.34,800)*(1+pulse*.22+drop*.25)*(age<.12?1.12-age*.8:1);
   const outline=this.idx%2===1;
   split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.lineWidth=Math.max(2,sz*.018);ctx.lineJoin='round';
    if(outline){ctx.fillStyle='rgba(0,0,0,0)';ctx.strokeText(w,W/2,H*.44)}else ctx.fillText(w,W/2,H*.44)});
  }else if(m==='stack'){
   const ws=(this.lines[this.lineIdx%this.lines.length]||'').split(/\s+/),n=ws.length,gap=H*.012,avail=H*.5,lh=Math.min(avail/n-gap,H*.17);
   const act=Math.floor(t*(f.bpm||108)/60)%n;
   ws.forEach((w,i)=>{const y=H*.15+i*(lh+gap)+lh/2,sz=this.fit(ctx,w,W*.88,lh*1.02,800),on=i===act;
    split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.lineWidth=Math.max(1.5,sz*.016);if(!on){ctx.fillStyle='rgba(0,0,0,0)';ctx.strokeText(w,W/2+(i%2?1:-1)*pulse*18*dprScale,y)}else ctx.fillText(w,W/2,y)})});
  }else if(m==='wave'){
   const line=this.lines[this.lineIdx%this.lines.length],sz=this.fit(ctx,line,W*.88,H*.2,800),amp=H*(.02+f.bass*.1+drop*.06);
   ctx.font=`800 ${sz}px ${this.font}`;const full=ctx.measureText(line).width;let x=W/2-full/2;
   split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.textAlign='left';let xx=W/2-full/2;[...line].forEach((ch,i)=>{const w=ctx.measureText(ch).width;const y=H*.44+Math.sin(i*.55+t*(2.4+f.mid*3))*amp;ctx.save();ctx.translate(xx+w/2,y);ctx.rotate(Math.sin(i*.4+t*2)*.08*(.3+pulse));ctx.textAlign='center';ctx.fillText(ch,0,0);ctx.restore();xx+=w});ctx.textAlign='center'});
  }else if(m==='marquee'){
   const line=(this.lines.join('  ·  ')+'  ·  '),sz=H*.16;ctx.font=`800 ${sz}px ${this.font}`;const w=ctx.measureText(line).width,sp=(f.bpm||108)/60*sz*.55;
   for(let r=0;r<3;r++){const y=H*(.2+r*.2),dir=r%2?1:-1,off=((t*sp*dir)%w+w)%w;
    split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.lineWidth=Math.max(2,sz*.02);ctx.textAlign='left';for(let x=-off-w;x<W+w;x+=w){if(r===1){ctx.fillStyle='rgba(0,0,0,0)';ctx.strokeText(line,x,y)}else ctx.fillText(line,x,y)}ctx.textAlign='center'})}
  }else if(m==='lyric'){
   const line=this.lines[(this.bar||0)%this.lines.length]||'',ws=line.split(/\s+/),bi=this.bi||0,shown=Math.max(1,Math.ceil(ws.length*(bi+1)/4));
   const sz=this.fit(ctx,line,W*.9,H*.2,800);ctx.font=`800 ${sz}px ${this.font}`;
   const sp=ctx.measureText(' ').width,wd=ws.map(w=>ctx.measureText(w).width),full=wd.reduce((q,b)=>q+b,0)+sp*(ws.length-1);
   split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.textAlign='left';let x=W/2-full/2;ws.forEach((w,i)=>{const on=i<shown,cur=i===shown-1;
    if(!on){ctx.save();ctx.fillStyle='rgba(0,0,0,0)';ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=Math.max(1.5,sz*.014);ctx.strokeText(w,x,H*.44);ctx.restore()}
    else ctx.fillText(w,x,H*.44-(cur?pulse*sz*.07:0));x+=wd[i]+sp})});
   if(this.meta!==false){ctx.save();ctx.shadowBlur=0;ctx.textAlign='center';ctx.fillStyle='rgba(159,228,255,.8)';ctx.font=`600 ${12*dprScale}px "JetBrains Mono",monospace`;ctx.fillText('BAR '+((this.bar||0)+1)+'  ·  LINE '+(((this.bar||0)%this.lines.length)+1)+'/'+this.lines.length,W/2,H*.44+sz*.75);ctx.restore()}
  }else if(m==='glitch'){
   const line=this.lines[this.lineIdx%this.lines.length],sz=this.fit(ctx,line,W*.88,H*.22,800),prog=Math.min(1,age*4.2),CH='#$%&*+=?/<>01ABCDEFXZ';
   const txt=[...line].map((c,i)=>c===' '?' ':(i/line.length<prog?c:CH[(Math.random()*CH.length)|0])).join('');
   split(()=>{ctx.font=`800 ${sz}px ${this.font}`;ctx.fillText(txt,W/2,H*.44)});
   if(pulse>.3){ctx.save();ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;for(let i=0;i<4;i++){const y=H*(.3+Math.random()*.28),h=H*(.01+Math.random()*.03);ctx.clearRect(0,y,W,h)}ctx.restore()}
  }
  ctx.restore();
 }
};
