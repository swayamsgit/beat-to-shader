'use strict';
const VERT=`attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const HEAD=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime,uAcc,uBass,uMid,uHigh,uBeat,uEnergy,uBuild,uDrop,uCent,uReact,uSpeed,uWarp,uGrain,uHue,uCRT,uGlitch,uAlpha,uWipe;
uniform sampler2D uTex,uCam;uniform float uCamOn,uCamAsp,uFold,uPunch;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+19.19));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 pal(float t){return .5+.5*cos(6.28318*(t+vec3(0.,.33,.67)));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float wave(float x){return texture2D(uTex,vec2(clamp(x,0.,1.),.25)).r*2.-1.;}
float spec(float x){return texture2D(uTex,vec2(clamp(x,0.,1.),.75)).r;}
vec3 look(vec2 p);
`;
const MAIN=`
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;vec2 asp=vec2(uRes.x/uRes.y,1.);
 if(uWipe<1.5){vec2 cell=floor(gl_FragCoord.xy/vec2(56.,56.));if(hash(cell+floor(uTime*0.))>uWipe)discard;}
 if(uCRT>.01){vec2 q=uv*2.-1.;q*=1.+uCRT*.07*dot(q,q);uv=q*.5+.5;if(abs(q.x)>1.||abs(q.y)>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}}
 vec2 p=(uv-.5)*asp;p*=1.-uPunch*.07;
 if(uFold>.5){float fa=atan(p.y,p.x),fr=length(p),fs=1.0472;fa=abs(mod(fa+uTime*.03,fs)-fs*.5);p=vec2(cos(fa),sin(fa))*fr;}
 float row=floor(uv.y*28.),tk=floor(uTime*14.);
 float gs=uGlitch*step(.55,hash(vec2(row,tk)));
 p.x+=gs*.07*(hash(vec2(row,tk+3.))-.5);
 vec3 c;
 if(uGlitch>.03){vec2 o=vec2(.014*uGlitch,0.);c=vec3(look(p+o).r,look(p).g,look(p-o).b);}else c=look(p);

 if(uCamOn>.5){
  float ar=uRes.x/uRes.y;vec2 cu=vec2(1.-uv.x,uv.y);
  if(ar>uCamAsp)cu.y=(cu.y-.5)*(uCamAsp/ar)+.5;else cu.x=(cu.x-.5)*(ar/uCamAsp)+.5;
  vec2 e=vec2(2.2)/uRes;
  float l0=dot(texture2D(uCam,cu).rgb,vec3(.299,.587,.114));
  float lx=dot(texture2D(uCam,cu+vec2(e.x,0.)).rgb,vec3(.299,.587,.114))-dot(texture2D(uCam,cu-vec2(e.x,0.)).rgb,vec3(.299,.587,.114));
  float ly=dot(texture2D(uCam,cu+vec2(0.,e.y)).rgb,vec3(.299,.587,.114))-dot(texture2D(uCam,cu-vec2(0.,e.y)).rgb,vec3(.299,.587,.114));
  float edge=clamp(length(vec2(lx,ly))*7.,0.,1.5);
  vec3 tint=pal(uHue+.08+uCent*.5+uTime*.015);
  c=c*(.62+.5*l0)+tint*edge*(1.+uBeat*uReact*2.6+uDrop*2.)+c*l0*.25;
 }
 if(uCRT>.01){float sl=.82+.18*sin(gl_FragCoord.y*3.14159);c*=mix(1.,sl,uCRT);c*=1.+uCRT*.25*sin(uTime*60.+uv.y*4.)*.04;
  vec2 q=uv*2.-1.;c*=1.-uCRT*.45*dot(q*.7,q*.7);c.g*=1.+uCRT*.08;}
 float g=hash(gl_FragCoord.xy+fract(uTime)*97.)-.5;c+=g*uGrain*.18;
 vec2 vq=uv*2.-1.;c*=1.-.28*dot(vq*.6,vq*.6);
 c=max(c,0.);c=1.-exp(-c*1.25);
 float a=1.;if(uAlpha>.5){a=clamp(max(c.r,max(c.g,c.b))*1.5,0.,1.);c=min(c,vec3(a));}
 gl_FragColor=vec4(c,a);
}`;
const LOOKS=[
{id:'aurora',name:'AURORA',body:`
vec3 look(vec2 p){
 float t=uAcc*.12*uSpeed+uTime*.03;
 vec2 q=p;q.y+=.1;
 vec3 col=pal(.62+uHue)*.05*(.8-p.y);
 for(int i=0;i<5;i++){
  float fi=float(i);
  float x=q.x*(1.1+fi*.28)+t*(1.+fi*.35)+fbm(vec2(q.x*1.4+fi*3.1,t*2.+fi))*(1.1+uWarp*2.2+uBass*uReact*1.6);
  float y=q.y-.07*fi+sin(x*1.25+fi)*.2*(1.+uBass*uReact*.9);
  float band=exp(-abs(y)*(5.5+fi*2.)/(.55+uMid*uReact*.8+uBeat*uReact*.9));
  col+=pal(.42+fi*.1+uHue+uCent*.25)*band*(.5+.7*fbm(vec2(x*2.2,fi*7.+t)))*(.9-fi*.08);
 }
 float st=step(.9972,hash(floor(p*vec2(220.)+7.)));
 col+=st*(.35+.9*uHigh)*(.5+.5*sin(uTime*3.+hash(floor(p*220.))*30.));
 col*=1.+uBeat*uReact*.8+uDrop*1.2;
 return col;
}`},
{id:'scope',name:'SCOPE',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 vec3 base=mix(vec3(.3,1.,.5),pal(uHue+.33)*vec3(.5,1.,.8),clamp(uHue*5.,0.,1.));
 vec2 g=p*vec2(1./asp,1.);
 float gx=abs(fract(g.x*8.+.5)-.5),gy=abs(fract(g.y*8.+.5)-.5);
 vec3 col=base*.05*(smoothstep(.02,0.,gx)+smoothstep(.02,0.,gy));
 col+=base*.02;
 float u=p.x/asp+.5;
 float amp=.34*(.5+uReact*.9);
 float d=9.;
 for(int j=-3;j<=3;j++){float fx=float(j)*.0035;float w=wave(u+fx)*amp*(1.+uBeat*.5);d=min(d,abs(p.y-w+.0));}
 float line=.0025/(d+.0025)+.014/(d*d*900.+.02)*.25;
 col+=base*line*(1.2+uBeat*1.4);
 float r=length(p),a=atan(p.y,p.x);
 float sp=spec(abs(a)/3.14159*.55);
 float ring=.19+sp*.22*(.6+uReact)+uBass*.03;
 float dr=abs(r-ring);
 col+=mix(vec3(1.,.72,.25),pal(uHue+.1),clamp(uHue*5.,0.,1.))*(.0035/(dr+.004))*(.4+sp*1.6);
 col+=base*exp(-r*3.)*.12*(uBeat*2.+uDrop*2.);
 col*=1.+uDrop*1.5;
 return col;
}`},
{id:'grid',name:'GRID',body:`
vec3 look(vec2 p){
 float hz=.02+uBass*uReact*.02;
 vec3 col;
 float sunr=.26+uBass*uReact*.05+uBeat*.015;
 vec2 sp=p-vec2(0.,.17);
 if(p.y>hz){
  float k=(p.y-hz)/.6;
  col=mix(vec3(.5,.03,.45),vec3(.03,0.,.12),clamp(k*1.3,0.,1.));
  col=mix(col,pal(.85+uHue)*.5,.0);
  float sd=length(sp);
  float cut=step(0.,sin((sp.y+uAcc*.02)*60.)+.55+sp.y*3.);
  float sun=smoothstep(sunr,sunr-.006,sd)*mix(1.,cut,step(sp.y,.06));
  vec3 sc=mix(vec3(1.,.82,.2),vec3(1.,.18,.5),clamp((.17-p.y)*2.2+.5,0.,1.));
  col=mix(col,sc*(1.2+uBeat*.8),sun);
  col+=exp(-sd*5.)*vec3(.9,.2,.5)*.35*(1.+uBeat);
  float st=step(.996,hash(floor(p*vec2(160.))))*step(.25,p.y);
  col+=st*(.4+uHigh);
 } else {
  float y=hz-p.y;float z=.28/y;float x=p.x*z;
  float ph=uAcc*.25*uSpeed+uTime*.1;
  float lx=abs(fract(x*.7)-.5),lz=abs(fract(z*.9-ph)-.5);
  float wd=.03+z*.004;
  float line=max(smoothstep(wd*1.8,0.,lx),smoothstep(wd*1.6,0.,lz));
  float fade=exp(-z*.07);
  vec3 lc=mix(vec3(.1,.9,1.),vec3(1.,.2,.8),.5+.5*sin(uHue*6.28+x*.1));
  col=vec3(.03,0.,.1)+lc*line*fade*(.8+uBeat*uReact*2.2+uBass*uReact);
  col+=vec3(.9,.15,.5)*exp(-y*14.)*.3;
 }
 col*=1.+uDrop*1.4;
 return col;
}`},
{id:'chrome',name:'CHROME',body:`
float fb3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.1+vec2(3.1,1.3);a*=.5;}return v;}
vec3 look(vec2 p){
 float t=uAcc*.1*uSpeed+uTime*.04;
 vec2 q=p*1.7;
 float wa=.45+uWarp*.7+uBass*uReact*.7;
 for(int i=0;i<3;i++){float fi=float(i)+1.;q+=wa/fi*vec2(sin(q.y*1.8+t*2.+fi),cos(q.x*1.8-t*1.6+fi*2.));q=rot(.4+uMid*uReact*.2)*q;}
 float v=fb3(q+t);
 vec2 e=vec2(.03,0.);
 vec3 n=normalize(vec3(fb3(q+t+e.xy)-fb3(q+t-e.xy),fb3(q+t+e.yx)-fb3(q+t-e.yx),.08));
 vec3 L=normalize(vec3(.5+.4*sin(uTime*.3),.7,.6));
 float dif=max(dot(n,L),0.);
 float spc=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),22.);
 vec3 base=pal(v*1.6+uHue+t*.4+uCent*.3);base=mix(vec3(dot(base,vec3(.33))),base,.55);vec3 col=base*(.18+.55*dif)+spc*vec3(1.,.97,.95)*(1.2+uBeat*uReact*2.);
 col+=pal(v+.5+uHue)*.12*uBeat*uReact;
 col*=1.+uDrop*1.2;
 return col;
}`},
{id:'tunnel',name:'TUNNEL',body:`
vec3 look(vec2 p){
 float r=length(p),a=atan(p.y,p.x);
 float N=6.+floor(uMid*uReact*4.)*2.;
 float seg=6.28318/N;
 a=abs(mod(a+uAcc*.01*uSpeed,seg)-seg*.5);
 float z=.35/(r+.02)+uAcc*.35*uSpeed+uTime*.2;
 vec2 k=vec2(cos(a),sin(a))*r;
 float rings=smoothstep(.55,.5,abs(fract(z*.8)-.5));
 float spokes=smoothstep(.06,0.,abs(a-seg*.25));
 float cell=fbm(vec2(z*2.,a*6.+uAcc*.1))*(.6+uWarp);
 vec3 col=pal(z*.08+a*.4+uHue+uCent*.2)*(.15+rings*(.55+uBeat*uReact*1.3)+cell*.35);
 col+=pal(uHue+.5)*spokes*.45*(1.+uHigh*uReact);
 col*=smoothstep(0.,.5,r)*1.1+.2;
 col+=pal(.1+uHue)*exp(-r*7.)*(.3+uBeat*uReact*1.6+uBass*uReact);
 col*=1.+uDrop*1.4;
 return col;
}`},
{id:'frost',name:'FROST',body:`
vec3 look(vec2 p){
 float t=uAcc*.06*uSpeed+uTime*.05;
 vec2 q=p*(4.2+uWarp*2.)+vec2(0.,t);
 vec2 gi=floor(q),gf=fract(q);
 float d1=9.,d2=9.;vec2 id=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 o=vec2(float(x),float(y));
  vec2 h=hash2(gi+o);
  vec2 c=o+.5+.42*sin(6.28318*h+t*3.+h.yx*4.);
  float d=length(c-gf);
  if(d<d1){d2=d1;d1=d;id=gi+o;}else if(d<d2)d2=d;
 }
 float e=d2-d1;
 float ch=hash(id);
 vec3 ice=mix(vec3(.02,.06,.16),vec3(.3,.62,.95),ch);
 vec3 col=ice*(.35+.5*fbm(q*.8+ch*10.));
 float edge=smoothstep(.12,0.,e);
 col+=mix(vec3(.5,.85,1.),pal(uHue+.55),.35)*edge*(.5+uBeat*uReact*2.4+uBass*uReact);
 col+=vec3(.8,.95,1.)*step(.985,hash(id+floor(uTime*5.)))*uHigh*uReact*1.4;
 col*=.75+.5*smoothstep(.5,0.,d1);
 for(int i=0;i<3;i++){float fi=float(i);vec2 s=p*(26.+fi*18.);s.y+=uTime*(1.2+fi*.8)*uSpeed+uAcc*.1*(fi+1.);s.x+=sin(uTime*.6+fi*3.+s.y*.1)*1.5;
  vec2 sg=floor(s),sf=fract(s);float sh=hash(sg+fi*13.);float sd=length(sf-.5+.3*(hash2(sg)-.5));
  col+=vec3(.9,.97,1.)*step(.82,sh)*smoothstep(.2+fi*.02,0.,sd)*(.6-fi*.1);}
 col*=1.+uDrop*1.2;
 return col;
}`}
,{id:'pulse',name:'SONAR',body:`
vec3 look(vec2 p){
 float r=length(p),a=atan(p.y,p.x);
 float t=uAcc*.35*uSpeed;
 vec3 col=vec3(.01,.015,.03);
 float rr=fract(r*2.6-t);
 float ring=smoothstep(0.,.02,rr)*smoothstep(.12,.03,rr);
 col+=pal(.55+uHue+r*.4)*ring*exp(-r*1.6)*(.45+uBeat*uReact*2.2);
 float seg=72.,u=(a+3.14159)/6.28318;
 float ia=floor(u*seg),fa=fract(u*seg);
 float v=spec(abs(ia/seg*2.-1.)*.75+.02);
 float r0=.2+uBass*uReact*.04;
 float len=v*.34*(.6+uReact);
 float bar=step(r0,r)*step(r,r0+len)*step(.14,fa)*step(fa,.86);
 col+=pal(.92+uHue+v*.3)*bar*(.7+v);
 col+=pal(.55+uHue)*exp(-abs(r-r0)*40.)*(.5+uBeat*2.2);
 col+=pal(.1+uHue)*exp(-r*6.)*(.2+uBass*uReact*1.2+uDrop*2.);
 col*=1.+uDrop*1.2;
 return col;
}`},
{id:'storm',name:'STORM',body:`
vec3 look(vec2 p){
 float r=length(p),a=atan(p.y,p.x);
 vec3 col=vec3(.004,.007,.018)+pal(.6+uHue)*.03*exp(-r*2.);
 float spd=uAcc*.22*uSpeed*(1.+uBuild*1.6);
 for(int i=0;i<3;i++){
  float fi=float(i);
  float na=70.+fi*45.;
  float aa=a/6.28318*na;float id=floor(aa),fa=fract(aa);
  float h1=hash(vec2(id,fi*3.1)),h2=hash(vec2(id+7.,fi));
  float s=fract(h1+spd*(.25+.75*h2));
  float R=s*s*1.25;
  float L=R*(.1+uReact*.45+uBass*.25+uBuild*.4);
  float inside=step(R-L,r)*step(r,R);
  float along=(r-(R-L))/max(L,.001);
  float w=smoothstep(.5,.0,abs(fa-.5)*(1.8+fi*.6));
  col+=pal(h1*.4+uHue+.55+s*.2)*inside*along*w*(.6+R*1.3)*(1.2+uBeat*uReact*1.4);
 }
 col+=pal(uHue+.1)*exp(-r*9.)*(.15+uBeat*uReact+uDrop*2.);
 col*=1.+uDrop*1.3;
 return col;
}`},
{id:'bloom',name:'BLOOM',body:`
vec3 look(vec2 p){
 float t=uAcc*.2*uSpeed+uTime*.05;float f=0.;
 for(int i=0;i<7;i++){float fi=float(i);
  vec2 c=vec2(sin(t*(.7+fi*.23)+fi*2.1)*.6,cos(t*(.6+fi*.17)+fi*1.3)*.34);
  float band=fi<2.?uBass:(fi<4.?uMid:uHigh);
  float rad=.085+.045*sin(fi*3.)+band*uReact*.13+uBeat*uReact*.035;
  vec2 d=p-c;f+=rad*rad/(dot(d,d)+.0007);}
 float edge=smoothstep(.9,1.15,f),rim=smoothstep(.55,1.,f)*(1.-edge);
 vec3 col=pal(f*.14+uHue+t*.1)*edge*.95+pal(f*.1+uHue+.5)*rim*.9;
 col+=pal(uHue+.6)*.05*fbm(p*3.+t);
 col+=vec3(1.)*pow(max(f-1.3,0.),1.4)*.1*(.4+uBeat);
 col*=1.+uDrop*1.3;
 return col;
}`}
,{id:'laser',name:'LASER',body:`
vec3 look(vec2 p){
 vec3 col=vec3(.005,.006,.014);
 float t=uAcc*.3*uSpeed;
 for(int i=0;i<7;i++){float fi=float(i);
  float ang=(fi-3.)*.2+sin(t*(.6+fi*.13)+fi)*.5*(.35+uReact*.65)+uBeat*uReact*.07*sin(fi*5.);
  vec2 o=vec2((fi-3.)*.3,-.62);
  vec2 d=vec2(sin(ang),cos(ang));
  vec2 q=p-o;float along=dot(q,d);float perp=abs(q.x*d.y-q.y*d.x);
  float b=spec(.04+fi*.08);float w=.007+.006*b;
  float beam=step(0.,along)*(w/(perp+w*.6))*(.35+b*1.1+uBeat*uReact*.8);
  col+=pal(fi*.14+uHue+.05+t*.03)*beam*.42*exp(-along*.35);
 }
 col+=pal(uHue+.6)*fbm(p*2.+vec2(0.,t*.4))*.06*(.5+uMid);
 col*=1.+uDrop*1.2;
 return col;
}`},
{id:'terrain',name:'TERRAIN',body:`
vec3 look(vec2 p){
 float t=uAcc*.3*uSpeed;
 vec3 col=mix(vec3(.012,.004,.03),pal(.82+uHue)*.14,smoothstep(-.1,.55,p.y));
 float sd=length(p-vec2(0.,.2));
 col+=pal(.04+uHue)*smoothstep(.24,.22,sd)*(.5+uBass*uReact)*(.6+.4*step(0.,sin(p.y*70.+uTime*2.)));
 for(int i=0;i<18;i++){float fi=float(i);
  float wz=fi/18.-t*.1;float zz=fract(wz);
  float d=zz;float y0=mix(.06,-.55,d*d);float sc=mix(.12,1.,d);
  float sx=p.x/sc;
  float h=(noise(vec2(p.x*2.2+fi*.0,wz*9.))-.3)*.5*(.45+uReact*.8)+spec(abs(p.x)*.45)*.28*uReact*(1.-d*.4);
  float y=y0+h*sc;
  float l=smoothstep(.005*sc+.0025,0.,abs(p.y-y));
  col+=pal(.55+uHue+d*.35)*l*(.25+d)*(.7+uBeat*uReact*1.2)*smoothstep(0.,.08,d);
 }
 col*=1.+uDrop*1.2;
 return col;
}`},
{id:'void',name:'VOID',body:`
vec3 look(vec2 p){
 float r=length(p),a=atan(p.y,p.x);float t=uAcc*.25*uSpeed;
 vec3 col=vec3(.003,.004,.01);
 vec2 sg=floor(p*70.);float sh=hash(sg);
 col+=vec3(1.)*step(.993,sh)*(.4+.6*sin(uTime*2.+sh*40.))*.6;
 float sw=fbm(vec2(a*2.5+t*4./(r+.18),r*8.));
 float disk=smoothstep(.17,.25,r)*smoothstep(.85,.3,r)*(.35+sw*1.5);
 col+=pal(r*.9+uHue+sw*.25)*disk*(1.+uBass*uReact*1.6+uBeat*uReact*.8);
 col+=pal(uHue+.1)*exp(-abs(r-.175)*55.)*(1.1+uBeat*2.);
 float v=spec(abs(a)/3.14159*.7+.02);
 col+=pal(.7+uHue)*exp(-abs(r-(.3+v*.35*uReact))*30.)*.35*v;
 col*=smoothstep(.15,.17,r);
 col*=1.+uDrop*1.4;
 return col;
}`},
{id:'silk',name:'SILK',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 vec3 col=vec3(0.);
 for(int i=0;i<4;i++){
  float fi=float(i);
  float u=p.x/asp+.5;
  float ph=uAcc*(.12+fi*.035)*uSpeed+fi*2.1+uTime*.05;
  float y=sin(p.x*(2.2+fi*.7)+ph)*.16*(1.+uWarp*1.4)+sin(p.x*5.3-ph*1.6)*.05;
  y+=wave(u+fi*.13)*.20*uReact*(1.+uBass*.8);
  float d=abs(p.y-.24+fi*.16+y);
  vec3 c=pal(uHue+fi*.17+uCent*.22);
  col+=c*(.0038/(d+.007))*(.30+.85*uEnergy)*(1.+uBeat*uReact*1.3+uDrop*1.2);
  col+=c*exp(-d*20.)*.06;
 }
 return col;
}`},
{id:'nebula',name:'NEBULA',body:`
vec3 look(vec2 p){
 float t=uAcc*.05*uSpeed+uTime*.015;
 vec2 q=p*(1.5+uWarp*1.5)+vec2(t,-t*.6);
 float n=fbm(q+fbm(q*1.7+uBass*.5));
 vec3 col=mix(vec3(.012,.006,.035),pal(uHue+.6),pow(n,2.4))*(.6+n);
 col+=pal(uHue+.78)*pow(n,4.5)*1.5*(1.+uMid*uReact*1.2);
 vec2 g=floor(p*230.+7.);
 float st=step(.9965,hash(g));
 col+=st*(.25+1.2*uHigh)*(.4+.6*sin(uTime*2.5+hash(g)*40.));
 col+=pal(uHue+.12)*exp(-length(p)*2.4)*uBass*uReact*.4;
 col*=1.+uBeat*uReact*.45+uDrop*1.15;
 return col;
}`},
{id:'dots',name:'DOTS',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 vec2 g=p/vec2(asp,1.);
 vec2 cell=vec2(30.,17.);
 vec2 id=floor(g*cell+cell*.5);
 vec2 f=fract(g*cell+cell*.5)-.5;
 float u=(id.x+.5)/cell.x;
 float amp=spec(clamp(u,.02,.98))*(.55+.85*uReact);
 float lvl=(id.y+.5)/cell.y;
 float on=step(lvl,amp+uBass*.12);
 float d=length(f);
 float m=smoothstep(.33,.27,d);
 vec3 base=pal(uHue+lvl*.45+uCent*.2);
 vec3 col=base*m*.07;
 col+=base*m*on*(.35+1.1*uEnergy)*(1.+uBeat*1.5);
 col+=base*m*step(.99,hash(id))*uHigh;
 col*=1.+uDrop*1.25;
 return col;
}`},{id:'ember',name:'EMBER',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 vec3 col=vec3(.014,.009,.007);
 float hz=fbm(p*2.6+vec2(0.,-uAcc*.16*uSpeed));
 col+=vec3(.45,.12,.03)*hz*(.5+.6*uEnergy);
 col+=vec3(.95,.4,.1)*exp(-(p.y+.62)*2.6)*(.45+.7*uBass*uReact+uDrop*1.1);
 for(int i=0;i<24;i++){
  float fi=float(i);
  vec2 s=hash2(vec2(fi,7.));
  float sp=(.05+s.y*.11)*uSpeed*(1.+uEnergy*.9);
  float yy=fract(s.x+uAcc*sp);
  float xx=(s.y-.5)*asp*1.5+sin(uTime*(1.+s.x*2.)+fi)*.06*(1.+uWarp*2.);
  xx+=wave(fract(s.x+fi*.17))*.12*uReact;
  float d=length(p-vec2(xx,yy*1.25-.62));
  float fade=(1.-yy)*(.7+.3*sin(uTime*6.+fi*3.));
  vec3 c=mix(vec3(1.,.85,.4),vec3(.9,.2,.05),yy);
  col+=c*(.0045/(d+.012))*fade*(.5+uBass*uReact+uDrop);
 }
 col*=1.+uBeat*uReact*.5;
 return col;
}`},{id:'vinyl',name:'VINYL',body:`
vec3 look(vec2 p){
 float r=length(p)*2.2;
 float a=atan(p.y,p.x)+uAcc*(.3+.25*uSpeed);
 float groove=.5+.5*sin(r*90.);
 float sweep=pow(.5+.5*cos(a*2.-r*8.),3.);
 float u=fract(a/6.28318+.5);
 float amp=spec(u)*uReact;
 float ring=exp(-abs(r-.55-amp*.28)*38.)*(amp+.06);
 vec3 col=vec3(.014);
 col+=vec3(.9,.85,.8)*groove*sweep*.13*(1.+uWarp);
 vec3 tint=pal(uHue+uCent*.3);
 col+=tint*ring*(1.+uBeat*uReact*1.5+uDrop*1.3);
 float lbl=smoothstep(.17,.15,r);
 col=mix(col,pal(uHue+.5)*(.35+.45*uBass)*(1.+uBeat*.6),lbl);
 col*=1.+uDrop*1.2;
 return col;
}`},{id:'mosaic',name:'MOSAIC',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 float t=uAcc*.03*uSpeed;
 vec2 q=vec2(p.x/asp,p.y)*(2.4+uWarp*3.)+vec2(t,-t*.6);
 vec2 g=q*4.;
 vec2 ip=floor(g), fp=fract(g);
 float d1=8.,d2=8.; vec2 cid=vec2(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 o=vec2(float(i),float(j));
  vec2 cell=ip+o;
  vec2 rp=o+vec2(hash(cell),hash(cell+7.3))*(.55+.35*sin(uTime*.5+hash(cell+3.7)*6.28318))-fp;
  float d=dot(rp,rp);
  if(d<d1){d2=d1;d1=d;cid=cell;}else if(d<d2){d2=d;}
 }
 float edge=d2-d1;
 float ang=atan(cid.y,cid.x)/6.28318+.5;
 float amp=spec(clamp(ang,.02,.98))*(.5+uReact);
 vec3 tint=pal(uHue+hash(cid)*.55+uCent*.22);
 vec3 col=tint*(.08+.30*hash(cid+3.1));
 col+=tint*amp*(.55+.65*uEnergy)*(1.+uBeat*uReact*1.4);
 col*=smoothstep(.0,.045,edge)*.85+.15;
 col+=pal(uHue+.9)*exp(-length(p)*3.)*uBass*uReact*.5;
 col*=1.+uBeat*uReact*.35+uDrop*1.15;
 return col;
}`},{id:'comet',name:'COMET',body:`
vec3 look(vec2 p){
 float asp=uRes.x/uRes.y;
 vec2 q=vec2(p.x/asp,p.y);
 vec3 col=vec3(.006,.005,.012);
 vec2 sg=floor(q*220.+3.);
 col+=step(.997,hash(sg))*(.25+uHigh)*(.5+.5*sin(uTime*3.+hash(sg)*50.));
 for(int i=0;i<7;i++){
  float fi=float(i);
  vec2 h=vec2(hash(vec2(fi,1.7)),hash(vec2(fi,9.2)));
  vec2 dir=normalize(vec2(h.x-.3,h.y-.35)+vec2(.4,.15));
  float sp=.22+h.x*.3+uSpeed*.18;
  float per=1.4+h.y*1.6;
  float ph=mod(uAcc*sp+fi*1.31,per)/per;
  vec2 pos=vec2(-.65,-.15)+vec2(h.x*.35,h.y*.55)+dir*ph*1.9;
  vec2 rel=q-pos;
  float along=dot(rel,dir);
  float side=abs(dot(rel,vec2(-dir.y,dir.x)));
  float trail=smoothstep(.14,0.,-along)*smoothstep(.012,.001,side)*step(along,.01);
  float head=exp(-dot(rel,rel)*2400.);
  float energy=(.4+.8*uEnergy)*(1.+uBeat*uReact*1.5+uDrop*1.3);
  vec3 c=pal(uHue+fi*.11+uCent*.2);
  col+=c*(trail*.5+head*1.7)*energy;
 }
 col+=pal(uHue+.75)*exp(-abs(p.y+.42)*6.)*uBass*uReact*.35;
 col*=1.+uDrop*1.1;
 return col;
}`}
];
