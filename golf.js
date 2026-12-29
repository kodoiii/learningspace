/* LearningSpace – Aussicht am Lesepult: Säulenhalle über dem Golf von Neapel. Halle, Himmel und Berge sind mit Blender vorgerechnet (tools/golf, Bilder in golfbilder.js),
   das Wasser rechnet die Grafikkarte live. Eigener kleiner WebGL-Bereich, nur solange das Pult offen ist; wird mit dem Pult geladen. */
'use strict';
const GOLF_FS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D halle,ferne,wellen;uniform vec2 bild;uniform vec4 blick;/* Drehung, halbe Breite (tan), Höhe des Horizonts 0–1, Seitenschritt m */uniform float zeit,an;
out vec4 aus;
const float K=.092,PI=3.14159265,AZ=1.11701;/* ±64° */
const vec2 HO=vec2(.698132,1.431170);/* oben 40°, Umfang 82° */const float FH=.802851;/* Umfang Fernblick 46° */
vec3 lin(vec3 c){c=min(c,.965);return -log(1.-pow(c,vec3(2.2)))/K;}
vec3 ton(vec3 c){return pow(1.-exp(-c*K),vec3(1./2.2));}
vec4 fern(float az,float el){return textureLod(ferne,vec2(az/AZ*.5+.5,clamp((HO.x-el)/FH,.001,.999)),0.);}
vec3 himmel(float az,float el){float a=mod(az+PI,2.*PI)-PI;a=AZ-abs(AZ-abs(a));return lin(fern(sign(az)*a,el).rgb);}
vec2 neig(vec2 p,float g,vec2 w,float s){return (texture(wellen,p/g+w*zeit/g,s).rg-.5)*2.;}
vec3 meer(vec3 d,float az,float el){
 float t=min(41./max(-d.y,.0006),60000.);vec2 p=d.xz*t;float nah=1./(1.+t/420.);
 /* Dünung, Wellen, Kräuseln: Neigungen aus einer gerechneten Kachel, jede Lage zieht für sich */
 vec2 grob=neig(p,310.,vec2(-3.1,-2.2),-.5)*.10+neig(p.yx*vec2(1,-1),97.,vec2(2.0,-1.5),-.5)*.12;
 vec2 fein=neig(p+grob*8.,31.,vec2(-1.3,-1.1),-1.)*.15+neig(p.yx*vec2(-1,1),11.,vec2(.8,-.7),-1.3)*.17;
 float boe=texture(wellen,p/2900.+vec2(zeit*.0011,0)).b;/* Windstreifen */float rauh=mix(.62,1.18,smoothstep(.36,.64,boe));
 vec2 s=(grob+fein)*rauh;vec3 n=normalize(vec3(-s.x,1.,-s.y));float c=max(dot(n,-d),.02);
 float f=.02+.98*pow(1.-c,5.);f/=1.+2.6*f;/* raue See spiegelt flach gesehen weniger */
 vec2 sg=(grob*1.2+fein*.35)*rauh/(1.+t/2500.);vec3 r=reflect(d,normalize(vec3(-sg.x,1.,-sg.y)));r.y=abs(r.y)+.10+.10*rauh;r=normalize(r);vec3 sp=min(himmel(atan(r.x,r.z),min(asin(r.y),.66)),vec3(9.,10.5,12.5));
 vec3 tief=mix(vec3(.03,.24,.80),vec3(.05,.46,1.12),smoothstep(-.1,.2,s.x+s.y))*mix(.86,1.12,boe);
 vec3 w=tief*(1.-f)+sp*f*vec3(.46,.62,.80);
 /* Glitzern: Welche Neigung bräuchte die Welle, um die Sonne hierher zu spiegeln? */
 vec3 h=normalize(vec3(.3237,.642788,.6943)-d);vec2 z=-h.xz/h.y;
 vec2 e=s*1.3+neig(p,3.7,vec2(-.5,.6),-2.)*.30+neig(p.yx,1.9,vec2(.4,.5),-2.6)*.26,q=e-z;
 /* Nahe Funken folgen den Wellen; weit draußen liegen viele Wellen in einem Bildpunkt, dort funkelt es in festen Winkelkörnern */
 float glanz=exp(-z.x*z.x*5.5-z.y*z.y*1.5),wf=smoothstep(260.,900.,t);
 float nahe=smoothstep(.22,.62,exp(-dot(q,q)*26.))*smoothstep(.36,.60,texture(wellen,p/5.3+vec2(zeit*.21,-zeit*.17),-2.5).a);
 vec2 k=vec2(az*420.,log(t)*150.),kz=floor(k);float ha=fract(sin(dot(kz,vec2(127.1,311.7)))*43758.5453),ph=fract(ha*57.3+zeit*(.35+ha*.7));vec2 kf=fract(k)-.5;
 float weit=step(1.-.62*glanz*smoothstep(.30,.62,boe+.12),ha)*smoothstep(0.,.18,ph)*smoothstep(.62,.2,ph)*smoothstep(.5,.12,length(kf*vec2(1.,1.25)));
 w+=vec3(1.,.95,.84)*(mix(nahe*46.,weit*58.*glanz,wf)+vec3(.25,.45,.62)*glanz*mix(.7,1.2,boe));
 /* Spiegelung der Berge am Horizont, dann Dunst */
 float dst=1.-exp(-t/30000.);vec3 hz=lin(fern(az,.006).rgb);return mix(w,hz*vec3(.42,.58,.76),dst*.62);}
void main(){vec2 u=(gl_FragCoord.xy/bild-vec2(.5,blick.z))*2.;u*=blick.y;u.y*=bild.y/bild.x;
 float sb=sin(blick.x),cb=cos(blick.x);vec3 d=normalize(vec3(u.x*cb+sb,u.y,cb-u.x*sb));float az=atan(d.x,d.z),el=asin(d.y);
 /* Seitenschritt: Die Halle ist gut 4 m entfernt, die Ferne praktisch unendlich */
 float ca=cos(az),a2=az+blick.w*ca*ca/4.3;vec4 v=textureLod(halle,vec2(a2/AZ*.5+.5,(HO.x-el)/HO.y),0.);vec3 c=v.rgb;
 if(v.a<.996){/* Wasserlinie: Küste bis an die Linie herunterziehen, nur das nahe Ufer reicht tiefer */
  float ufer=el<.0045?smoothstep(.72,.9,fern(az,min(el,-.010)).a):1.;vec3 b=mix(fern(az,max(el,.0045)).rgb,fern(az,el).rgb,ufer);
  float na=smoothstep(.0012,.0002,el)*(1.-ufer);if(na>0.)b=mix(b,ton(meer(d,az,min(el,-.0007))),na);c+=b*(1.-v.a);}
 /* Entwicklung: etwas Kontrast und Farbe, Rand leicht dunkler */
 float g=dot(c,vec3(.24,.66,.10));c=mix(vec3(g),c,1.17);c=mix(c,c*c*(3.-2.*c),.30);vec2 r=gl_FragCoord.xy/bild-.5;c*=1.-.26*dot(r,r);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;aus=vec4(c*an,1.);}`;
const GOLF={c:null,g:null,u:{},dreh:0,soll:0,schritt:0,zeit:0,alt:0,letzt:0,wach:0,noetig:false,bereit:false,lauf:0,bilder:0};
/* Kachel für Wellen: rg Neigung, b und a zwei Wolkenmuster */
function golfWellen(){const n=256,r=zufall(77),h=new Float32Array(n*n),D=new Uint8Array(n*n*4),W=[];
 for(let i=0;i<46;i++){const k=2+Math.pow(r(),1.6)*20,a=(r()-.5)*2.5+.7;W.push([Math.round(Math.cos(a)*k),Math.round(Math.sin(a)*k),r()*TAU,1/Math.pow(k,1.05)])}
 let sx=0;const X=new Float32Array(n*n),Y=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=0,y=0;for(const w of W){const p=(w[0]*i+w[1]*j)/n*TAU+w[2],c=Math.cos(p)*w[3];x+=c*w[0];y+=c*w[1]}X[j*n+i]=x;Y[j*n+i]=y;sx=Math.max(sx,Math.abs(x),Math.abs(y))}
 const wo=(z0,okt,s)=>{const G=[];for(let o=0;o<okt;o++){const z=z0<<o,g=new Float32Array(z*z);for(let i=0;i<z*z;i++)g[i]=r();G.push([z,g])}const o=new Float32Array(n*n);let lo=9,hi=-9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=0,a=.5;for(const [z,g] of G){const x=i/n*z,y=j/n*z,A=x|0,B=y|0;let u=x-A,w=y-B;u=u*u*(3-2*u);w=w*w*(3-2*w);const C=(A+1)%z,E=(B+1)%z;v+=a*((g[B*z+A]*(1-u)+g[B*z+C]*u)*(1-w)+(g[E*z+A]*(1-u)+g[E*z+C]*u)*w);a*=s}o[j*n+i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<n*n;i++)o[i]=(o[i]-lo)/(hi-lo);return o},b=wo(5,5,.55),f=wo(32,3,.7);
 for(let i=0;i<n*n;i++){D[i*4]=127.5+127.5*klemm(X[i]/sx*1.5,-1,1);D[i*4+1]=127.5+127.5*klemm(Y[i]/sx*1.5,-1,1);D[i*4+2]=b[i]*255;D[i*4+3]=f[i]*255}return {n,D}}
function golfLaden(){if(window.GOLFBILD)return Promise.resolve();return GOLF.holt=GOLF.holt||new Promise((ja,nein)=>{const s=document.createElement('script');s.src='golfbilder.js';s.onload=()=>window.GOLFBILD?ja():nein();s.onerror=()=>{GOLF.holt=null;s.remove();nein()};document.head.appendChild(s)})}
async function golfAuf(){const P=$('pult');if(GOLF.c)return;const lauf=++GOLF.lauf,c=document.createElement('canvas');c.className='pugolf';c.setAttribute('aria-hidden','true');GOLF.c=c;
 const ohne=()=>{if(lauf!==GOLF.lauf)return;golfZu();P.classList.add('ohnegolf')};
 try{const g=c.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});if(!g||g.getParameter(g.MAX_TEXTURE_SIZE)<4096){ohne();return}GOLF.g=g;
  await golfLaden();const bild=async q=>{const i=new Image();i.src=q;await i.decode();return i},[ha,fe]=await Promise.all([bild(GOLFBILD.halle),bild(GOLFBILD.ferne)]);if(lauf!==GOLF.lauf)return;
  const p=g.createProgram();for(const [t,q] of [[g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'],[g.FRAGMENT_SHADER,GOLF_FS]]){const s=g.createShader(t);g.shaderSource(s,q);g.compileShader(s);g.attachShader(p,s)}
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getShaderInfoLog(g.getAttachedShaders(p)[1])||g.getProgramInfoLog(p));g.useProgram(p);
  for(const n of ['halle','ferne','wellen','bild','blick','zeit','an'])GOLF.u[n]=g.getUniformLocation(p,n);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);
  const tex=(i,n,f)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());f();g.uniform1i(GOLF.u[n],i)},art=(k,w)=>g.texParameteri(g.TEXTURE_2D,k,w);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);tex(0,'halle',()=>{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,ha);art(g.TEXTURE_MIN_FILTER,g.LINEAR);art(g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);art(g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)});
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);tex(1,'ferne',()=>{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,fe);art(g.TEXTURE_MIN_FILTER,g.LINEAR);art(g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);art(g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)});
  const w=GOLF.w=GOLF.w||golfWellen();tex(2,'wellen',()=>{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w.n,w.n,0,g.RGBA,g.UNSIGNED_BYTE,w.D);g.generateMipmap(g.TEXTURE_2D);art(g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameterf(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8)});
  c.addEventListener('webglcontextlost',ohne);P.classList.remove('ohnegolf');P.insertBefore(c,P.querySelector('header'));GOLF.bereit=true;GOLF.dreh=GOLF.soll=golfMitte();GOLF.alt=0;golfWach();requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('da')));golfTakt()
 }catch(f){console.warn('Aussicht',f);ohne()}}
function golfZu(){GOLF.lauf++;GOLF.bereit=false;if(GOLF.g){const x=GOLF.g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}if(GOLF.c)GOLF.c.remove();GOLF.c=GOLF.g=null;GOLF.u={}}
/* Blick: hochkant auf Vesuv und linke Säule, quer der ganze Bogen neben der Tafel */
const golfHoch=()=>innerWidth<innerHeight,golfRand=()=>Math.max(0,rad(62)-Math.atan(golfWeit()));
function golfWeit(){return golfHoch()?Math.min(.62,.31*Math.sqrt(innerWidth/innerHeight/.46)):klemm(.46*innerWidth/innerHeight,.6,1.15)}
const golfHorizont=()=>golfHoch()?Math.min(.70,.88/(2*golfWeit()*innerHeight/innerWidth)):.53;/* nie unter den Bildrand der Halle (−42°) */
function golfMitte(){const r=golfRand();return klemm(rad(golfHoch()?-13:-14),-r,r)}
function golfWach(){GOLF.wach=performance.now()+(TAKTE.sparsam?20000:60000);GOLF.noetig=true}
/* Beim Lesen steht das Wasser still, im Regal läuft es eine Minute nach der letzten Berührung aus */
function golfTakt(){if(!GOLF.bereit||!PULT.an)return;requestAnimationFrame(golfTakt);const j=performance.now(),da=istDa()&&!document.hidden,ruhig=GOLF.starr||matchMedia('(prefers-reduced-motion: reduce)').matches,rest=PULT.seite==='regal'&&da&&!ruhig?klemm((GOLF.wach-j)/3000):0,zieht=Math.abs(GOLF.soll-GOLF.dreh)>.0004;
 if(!GOLF.noetig&&!zieht&&rest<=0){GOLF.alt=0;return}const fps=zieht?60:TAKTE.sparsam?15:30;if(!GOLF.noetig&&j-GOLF.letzt<1000/fps-4)return;const dt=GOLF.alt?Math.min(.1,(j-GOLF.alt)/1000):0;GOLF.alt=GOLF.letzt=j;GOLF.noetig=false;GOLF.zeit+=dt*rest;GOLF.dreh+=(GOLF.soll-GOLF.dreh)*(ruhig?1:1-Math.exp(-dt*7));golfBild()}
function golfBild(){const g=GOLF.g,c=GOLF.c,dp=Math.min(devicePixelRatio||1,[1,1.25,1.75,2][GRAFIK.stufe]*(TAKTE.sparsam?.8:1)),w=Math.round(innerWidth*dp),h=Math.round(innerHeight*dp);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);
 g.uniform2f(GOLF.u.bild,w,h);g.uniform4f(GOLF.u.blick,GOLF.dreh,golfWeit(),golfHorizont(),(GOLF.dreh-golfMitte())*.9);g.uniform1f(GOLF.u.zeit,GOLF.zeit+40);g.uniform1f(GOLF.u.an,1);g.drawArrays(g.TRIANGLES,0,3);GOLF.bilder++}
function golfBedienen(P){let x0=null,s0=0;P.addEventListener('pointerdown',e=>{golfWach();if(!GOLF.bereit||e.target.closest('.pub,.pur,.pua,button,header'))return;x0=e.clientX;s0=GOLF.soll;P.setPointerCapture(e.pointerId);P.classList.add('zieht')});
 P.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&PULT.seite==='regal'&&GOLF.wach-performance.now()<30000)GOLF.wach=Math.max(GOLF.wach,performance.now()+30000);if(x0===null)return;const r=golfRand();GOLF.soll=klemm(s0-(e.clientX-x0)/innerWidth*2*Math.atan(golfWeit())*1.15,-r,r);golfWach()});
 for(const n of ['pointerup','pointercancel'])P.addEventListener(n,()=>{x0=null;P.classList.remove('zieht')});
 addEventListener('resize',()=>{if(!GOLF.bereit)return;const r=golfRand();GOLF.soll=klemm(GOLF.soll,-r,r);GOLF.noetig=true});addEventListener('focus',()=>{if(GOLF.bereit)golfWach()})}
