/* LearningSpace – Aussicht am Lesepult: Villa über dem Golf von Neapel. Räume, Himmel und Berge sind mit Blender vorgerechnet (tools/golf),
   das Wasser rechnet die Grafikkarte live. Eigener kleiner WebGL-Bereich, nur solange das Pult offen ist; wird mit dem Pult geladen.
   Begehbar: Je Standort (a Säulenhalle, b Bibliothek, c Atrium; alle in einer Achse) ein Rundbild aus drei Teilen (0 zum Meer ±64°, 1 rechts herum, 2 links herum) und die Entfernungen dazu.
   Im Stand ein Bild je Bildpunkt; beim Gehen werden beide Rundbilder über ihre Entfernungen als Raum gezeichnet und gehen ineinander über.
   golfbilder.js (Blick zum Meer) kommt sofort, villabilder.js (alles Übrige) erst danach im Hintergrund. Neuer Raum: Bilder rechnen, in packen.py und golfEinheit eintragen, Zeile in GORTE und GTUER. */
'use strict';
const GOLF_FS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D h0,h1,h2,ferne,wellen;uniform vec2 bild;uniform vec4 blick;/* Drehung, halbe Breite (tan), Höhe des Horizonts 0–1, Seitenschritt m */uniform float zeit,an,abstand,misch;uniform vec2 ziel;uniform int modus;/* 0 Stand, 1 Gang, 2 nur Himmel und Meer */
in vec3 ort;out vec4 aus;
const float K=.092,PI=3.14159265,AZ=1.11701;/* ±64° */
const vec2 HO=vec2(.698132,1.431170);/* oben 40°, Umfang 82° */const float FH=.802851;/* Umfang Fernblick 46° */
vec3 lin(vec3 c){c=min(c,.965);return -log(1.-pow(c,vec3(2.2)))/K;}
vec3 ton(vec3 c){return pow(1.-exp(-c*K),vec3(1./2.2));}
/* Rundbild; außerhalb ±64° sieht man nur Himmel (Fenster, Atrium), dort läuft der Fernblick rückwärts, hinten ohne Naht */
vec4 raum(float az,float el){az=mod(az+PI,2.*PI)-PI;float v=(HO.x-el)/HO.y;if(abs(az)<=AZ)return textureLod(h0,vec2(az/AZ*.5+.5,v),0.);if(az>0.)return textureLod(h1,vec2((az-AZ)/(PI-AZ),v),0.);return textureLod(h2,vec2((az+PI)/(PI-AZ),v),0.);}
vec4 fern(float az,float el){az=mod(az+PI,2.*PI)-PI;float w=abs(az);if(w>AZ)az=sign(az)*AZ*(PI-w)/(PI-AZ);return textureLod(ferne,vec2(az/AZ*.5+.5,clamp((HO.x-el)/FH,.001,.999)),0.);}
vec3 himmel(float az,float el){return lin(fern(az,el).rgb);}
vec2 neig(vec2 p,float g,vec2 w,float s){return (texture(wellen,p/g+w*zeit/g,s).rg-.5)*2.;}
vec3 meer(vec3 d,float az,float el){
 float t=min(41./max(-d.y,.0006),60000.);vec2 q0=d.xz*t;
 /* Die Kachel nie sichtbar wiederholen: Lage langsam verbiegen; große dunklere Felder ziehen darüber */
 vec2 bieg=vec2(textureLod(wellen,q0.yx/5200.+.31,4.).b,textureLod(wellen,q0/6100.+.67,4.).b)-.5;vec2 p=q0+bieg*vec2(210.,-170.);
 float feld=smoothstep(.40,.66,texture(wellen,vec2(q0.x*.8+q0.y*.35,q0.y*.6-q0.x*.2)/3700.+vec2(.13+zeit*.0004,.52),0.).b);
 /* Spur einer Galeere, die vor einer Weile vorbeigezogen ist: glatter, etwas hellerer Streifen mit ausgefransten Rändern */
 float sx=(q0.x+260.)/1500.,mitte=880.+430.*sx+210.*sx*sx,breit=26.+34.*smoothstep(1.2,-.6,sx),ab=(q0.y-mitte+bieg.x*70.)/breit;
 float spur=exp(-ab*ab)*smoothstep(-.75,-.3,sx)*smoothstep(1.25,.7,sx)*(.55+.9*texture(wellen,q0/260.,0.).b);
 float offen=smoothstep(.02,.62,az)*smoothstep(1.7,1.1,az);/* rechts, zum offenen Meer: höhere, längere Dünung aus anderer Richtung */
 /* Dünung, Wellen, Kräuseln: Neigungen aus einer gerechneten Kachel, jede Lage zieht für sich */
 vec2 grob=neig(p,310.,vec2(-3.1,-2.2),-.5)*.10*(1.-.4*offen)+neig(p.yx*vec2(1,-1),97.,vec2(2.0,-1.5),-.5)*.12*(1.-.35*offen)+neig(vec2(p.x*.83+p.y*.56,p.y*.83-p.x*.56),523.,vec2(4.2,-3.4),-.5)*.17*offen;
 vec2 fein=neig(p+grob*8.,31.,vec2(-1.3,-1.1),-1.)*.15+neig(p.yx*vec2(-1,1),11.,vec2(.8,-.7),-1.3)*.17;
 float boe=texture(wellen,p/2900.+vec2(zeit*.0011,0)).b;/* Windstreifen */float rauh=mix(.62,1.18,smoothstep(.36,.64,boe))*(1.-.45*min(spur,1.))*mix(1.,.86,feld);
 vec2 s=(grob+fein)*rauh;vec3 n=normalize(vec3(-s.x,1.,-s.y));float c=max(dot(n,-d),.02);
 float f=.02+.98*pow(1.-c,5.);f/=1.+2.6*f;/* raue See spiegelt flach gesehen weniger */
 vec2 sg=(grob*1.2+fein*.35)*rauh/(1.+t/2500.);vec3 r=reflect(d,normalize(vec3(-sg.x,1.,-sg.y)));r.y=abs(r.y)+.10+.10*rauh;r=normalize(r);vec3 sp=min(himmel(atan(r.x,r.z),min(asin(r.y),.66)),vec3(9.,10.5,12.5));
 vec3 tief=mix(vec3(.03,.24,.80),vec3(.05,.46,1.12),smoothstep(-.1,.2,s.x+s.y))*mix(.86,1.12,boe)*mix(1.06,.80,feld)*(1.+.20*spur);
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
 /* Seitenschritt im Stand: Wände sind einige Meter entfernt, die Ferne praktisch unendlich */
 float ca=cos(az);vec4 v;if(modus==1){vec3 o=normalize(ort);v=raum(atan(o.x,o.z),asin(o.y));}else if(modus==2)v=vec4(0.);else v=raum(az+blick.w*ca*abs(ca)/abstand,el);vec3 c=v.rgb;
 if(v.a<.996){/* Wasserlinie: Küste bis an die Linie herunterziehen, nur das nahe Ufer reicht tiefer */
  float ufer=el<.0045?smoothstep(.72,.9,fern(az,min(el,-.010)).a):1.;vec3 b=mix(fern(az,max(el,.0045)).rgb,fern(az,el).rgb,ufer);
  float na=smoothstep(.0012,.0002,el)*(1.-ufer);if(na>0.)b=mix(b,ton(meer(d,az,min(el,-.0007))),na);c+=b*(1.-v.a);}
 /* Entwicklung: etwas Kontrast und Farbe, Rand leicht dunkler */
 float g=dot(c,vec3(.24,.66,.10));c=mix(vec3(g),c,1.17);c=mix(c,c*c*(3.-2.*c),.30);vec2 r=gl_FragCoord.xy/bild-.5;c*=1.-.26*dot(r,r);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;/* Der Boden genau unter dem Ziel fehlt dessen Rundbild: dort bleibt das verlassene stehen */
 aus=vec4(c*an,modus==1?max(misch,ort.y<-1.5?smoothstep(2.05,1.88,length(ort.xz-ziel)):0.):1.);}`;
const GOLF_VS0='#version 300 es\nout vec3 ort;void main(){ort=vec3(0.);vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
/* Gang: Netz aus 512 × 119 Feldern, jede Ecke in ihrer Entfernung. Felder über eine Kante hinweg zeigen nichts Echtes; sie fehlen im verlassenen Rundbild (nur=1), dort sieht man schon das Ziel */
const GOLF_VS1=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D tief;uniform vec2 bild,stand,auge;uniform vec4 blick;uniform float nur;out vec3 ort;invariant gl_Position;
float weite(ivec2 i){vec4 t=texelFetch(tief,ivec2(i.x%512,i.y),0);return 1.5/max((t.r*255.*256.+t.g*255.)/65535.,.0015);}
void main(){if(nur>1.5){/* ganzes Bild */vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);ort=vec3(0.);gl_Position=vec4(p*2.-1.,0.,1.);return;}int q=gl_VertexID/6,k=gl_VertexID%6;ivec2 f=ivec2(q%512,q/512-1),e=ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0),i=f+e;
 float rand_=0.,l;if(f.y<0||f.y==117){/* Boden unter und Decke über dem Betrachter: fehlen im Rundbild, bis zur Mitte schließen */if(i.y<0||i.y>117)rand_=1.;l=weite(ivec2(i.x,clamp(i.y,0,117)));}
 else{float a=weite(f),b=weite(f+ivec2(1,0)),c=weite(f+ivec2(0,1)),d=weite(f+1),o=max(max(a,b),max(c,d)),m=min(min(a,b),min(c,d));l=weite(i);if(o>1.35*m){/* Rand vor dem Himmel gehört zum Gegenstand: Der Himmel darin ist durchsichtig und wird in Blickrichtung gezeichnet */if(o>100.)l=m;else if(nur>.5){ort=vec3(0.);gl_Position=vec4(0.,0.,-2.,1.);return;}}}
 float az=radians(-180.+(float(i.x)+.5)*360./512.),el=radians(40.-(float(clamp(i.y,0,117))+.5)*82./118.);ort=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el))*l;if(rand_>.5){ort.xz*=.02;if(i.y>0)ort.y=-1.65;}
 vec3 w=ort+vec3(stand.x-auge.x,0.,stand.y-auge.y);float sb=sin(blick.x),cb=cos(blick.x),x=w.x*cb-w.z*sb,z=w.x*sb+w.z*cb;
 gl_Position=vec4(x/blick.y,w.y/(blick.y*bild.y/bild.x)+(2.*blick.z-1.)*z,z*1.00004-.10,z);}`;
/* nur Tiefe: So wird jeder Bildpunkt beim Gang nur einmal teuer gerechnet */
const GOLF_FT='#version 300 es\nprecision highp float;in vec3 ort;out vec4 aus;void main(){aus=vec4(0.);}';
/* Standorte: Lage (rechts, zum Meer), Abstand der Wände, Seitenschritt, halbe Breite der Sicht aufs Meer, Nachbarn, schönster Blick */
const GORTE={a:{x:0,z:0,ab:4.3,sch:.55,meer:1.2,ziel:'In die Säulenhalle',weg:['b'],blick:()=>golfMitte()},b:{x:0,z:-6,ab:4.8,sch:.25,meer:.66,ziel:'In die Bibliothek',weg:['a','c'],blick:()=>rad(golfHoch()?168:158)},c:{x:0,z:-13,ab:4.4,sch:.3,meer:.16,ziel:'Ins Atrium',weg:['b'],blick:()=>rad(golfHoch()?180:172)}};
const GTUER={ab:.36,ba:.55,bc:.24,cb:.46};/* halbe Breite der Türen, in die man tippen kann */
const GOLF={c:null,g:null,u:{},v:null,ort:'a',tex:{},rund:false,gang:null,dreh:0,soll:0,schritt:0,zeit:0,alt:0,letzt:0,wach:0,noetig:false,bereit:false,lauf:0,bilder:0};
/* Kachel für Wellen: rg Neigung, b und a zwei Wolkenmuster */
function golfWellen(){const n=256,r=zufall(77),h=new Float32Array(n*n),D=new Uint8Array(n*n*4),W=[];
 for(let i=0;i<46;i++){const k=2+Math.pow(r(),1.6)*20,a=(r()-.5)*2.5+.7;W.push([Math.round(Math.cos(a)*k),Math.round(Math.sin(a)*k),r()*TAU,1/Math.pow(k,1.05)])}
 let sx=0;const X=new Float32Array(n*n),Y=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=0,y=0;for(const w of W){const p=(w[0]*i+w[1]*j)/n*TAU+w[2],c=Math.cos(p)*w[3];x+=c*w[0];y+=c*w[1]}X[j*n+i]=x;Y[j*n+i]=y;sx=Math.max(sx,Math.abs(x),Math.abs(y))}
 const wo=(z0,okt,s)=>{const G=[];for(let o=0;o<okt;o++){const z=z0<<o,g=new Float32Array(z*z);for(let i=0;i<z*z;i++)g[i]=r();G.push([z,g])}const o=new Float32Array(n*n);let lo=9,hi=-9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=0,a=.5;for(const [z,g] of G){const x=i/n*z,y=j/n*z,A=x|0,B=y|0;let u=x-A,w=y-B;u=u*u*(3-2*u);w=w*w*(3-2*w);const C=(A+1)%z,E=(B+1)%z;v+=a*((g[B*z+A]*(1-u)+g[B*z+C]*u)*(1-w)+(g[E*z+A]*(1-u)+g[E*z+C]*u)*w);a*=s}o[j*n+i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<n*n;i++)o[i]=(o[i]-lo)/(hi-lo);return o},b=wo(5,5,.55),f=wo(32,3,.7);
 for(let i=0;i<n*n;i++){D[i*4]=127.5+127.5*klemm(X[i]/sx*1.5,-1,1);D[i*4+1]=127.5+127.5*klemm(Y[i]/sx*1.5,-1,1);D[i*4+2]=b[i]*255;D[i*4+3]=f[i]*255}return {n,D}}
function golfLaden(datei,feld){if(window[feld])return Promise.resolve();return golfLaden[feld]=golfLaden[feld]||new Promise((ja,nein)=>{const s=document.createElement('script'),weg=()=>{golfLaden[feld]=null;s.remove();nein(Error(datei))};s.src=datei;s.onload=()=>window[feld]?ja():weg();s.onerror=weg;document.head.appendChild(s)})}
const golfEinheit={a0:0,a1:1,a2:2,b0:3,b1:4,b2:5,c0:6,c1:7,c2:8,at:9,bt:10,ct:11,ferne:12,wellen:13};
async function golfBildHolen(q){const i=new Image();i.src=q;await i.decode();return i}
/* Räume mit vorgerechneter Deckung (premultipliziert), Ferne und Entfernungen unverändert */
function golfTex(n,quelle){const g=GOLF.g,nah=/^[abc]t$/.test(n)?g.NEAREST:g.LINEAR;g.activeTexture(g.TEXTURE0+golfEinheit[n]);g.bindTexture(g.TEXTURE_2D,GOLF.tex[n]=g.createTexture());g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,/^[abc]\d$/.test(n));g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,quelle);for(const [k,w] of [[g.TEXTURE_MIN_FILTER,nah],[g.TEXTURE_MAG_FILTER,nah],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,w)}
function golfProg(vs,fs=GOLF_FS){const g=GOLF.g,p=g.createProgram(),F=[];for(const [t,q] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const s=g.createShader(t);g.shaderSource(s,q);g.compileShader(s);g.attachShader(p,s);F.push(s)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(F.map(s=>g.getShaderInfoLog(s)).join(' ')||g.getProgramInfoLog(p));
 const u={p};for(const n of ['h0','h1','h2','ferne','wellen','bild','blick','zeit','an','abstand','misch','modus','tief','stand','auge','nur','ziel'])u[n]=g.getUniformLocation(p,n);g.useProgram(p);g.uniform1i(u.ferne,golfEinheit.ferne);g.uniform1i(u.wellen,golfEinheit.wellen);return u}
async function golfAuf(){const P=$('pult');if(GOLF.c)return;const lauf=++GOLF.lauf,c=document.createElement('canvas');c.className='pugolf';c.setAttribute('aria-hidden','true');GOLF.c=c;
 const ohne=()=>{if(lauf!==GOLF.lauf)return;golfZu();P.classList.add('ohnegolf')};
 try{const g=c.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'low-power'});if(!g||g.getParameter(g.MAX_TEXTURE_SIZE)<4096){ohne();return}GOLF.g=g;
  await golfLaden('golfbilder.js','GOLFBILD');const [ha,fe]=await Promise.all([golfBildHolen(GOLFBILD.halle),golfBildHolen(GOLFBILD.ferne)]);if(lauf!==GOLF.lauf)return;
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);GOLF.u=golfProg(GOLF_VS0);golfTex('a0',ha);golfTex('ferne',fe);
  const w=GOLF.w=GOLF.w||golfWellen();g.activeTexture(g.TEXTURE0+golfEinheit.wellen);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w.n,w.n,0,g.RGBA,g.UNSIGNED_BYTE,w.D);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameterf(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8);
  c.addEventListener('webglcontextlost',ohne);P.classList.remove('ohnegolf');P.insertBefore(c,P.querySelector('header'));GOLF.bereit=true;GOLF.ort='a';GOLF.dreh=GOLF.soll=golfMitte();GOLF.alt=0;golfWach();requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('da')));golfTakt();
  /* der Rest der Villa, wenn das erste Bild steht */setTimeout(()=>{if(lauf===GOLF.lauf)golfVilla(lauf)},900)
 }catch(f){console.warn('Aussicht',f);ohne()}}
/* Übrige Halle laden: danach dreht der Blick ganz herum und der Weg in die Bibliothek ist offen. Die anderen Räume erst beim Gehen; mehr als zwei liegen nie im Grafikspeicher */
async function golfVilla(lauf){try{await golfLaden('villabilder.js','VILLABILD');const N=['a1','a2','at','bt','ct'],B=await Promise.all(N.map(n=>golfBildHolen(VILLABILD[n])));if(lauf!==GOLF.lauf||!GOLF.g)return;GOLF.v=golfProg(GOLF_VS1);GOLF.t=golfProg(GOLF_VS1,GOLF_FT);N.forEach((n,i)=>golfTex(n,B[i]));GOLF.rund=true;GOLF.noetig=true;golfKnopf()}catch(f){console.warn('Villa',f)}}
function golfKnopf(){const b=$('pugeh');if(!b)return;const zu=!GOLF.rund||PULT.seite!=='regal'||!!GOLF.gang;b.hidden=zu;if(zu)return;b.innerHTML='';for(const n of GORTE[GOLF.ort].weg){const k=document.createElement('button');k.textContent=GORTE[n].ziel;k.dataset.nach=n;k.onclick=()=>golfGehen(n);b.appendChild(k)}}
/* Gehen: zur Tür drehen, hindurch, am Ziel zum schönsten Blick */
async function golfGehen(nach){const von=GOLF.ort;if(!GOLF.rund||GOLF.gang||!GORTE[von].weg.includes(nach))return;const lauf=GOLF.lauf,G=GOLF.gang={von,nach,t:-1,d0:0,d1:0,d2:0,w0:0};golfKnopf();$('pult').classList.add('geht');
 try{for(const o in GORTE)if(o!==von&&o!==nach)for(let i=0;i<3;i++)if(GOLF.tex[o+i]){GOLF.g.deleteTexture(GOLF.tex[o+i]);delete GOLF.tex[o+i]}
  const N=[0,1,2].map(i=>nach+i).filter(n=>!GOLF.tex[n]),B=await Promise.all(N.map(n=>golfBildHolen(n==='a0'?GOLFBILD.halle:VILLABILD[n])));if(lauf!==GOLF.lauf)return;for(let i=0;i<N.length;i++){golfTex(N[i],B[i]);await new Promise(r=>setTimeout(r,16));if(lauf!==GOLF.lauf)return}
 }catch(f){console.warn('Villa',f);if(lauf===GOLF.lauf){GOLF.gang=null;$('pult').classList.remove('geht');golfKnopf()}return}
 const tuer=GORTE[nach].z<GORTE[von].z?Math.PI:0;G.d0=GOLF.dreh;G.d1=nahe(G.d0,tuer);G.d2=nahe(G.d1,GORTE[nach].blick());G.w0=golfSchritt();G.dreht=klemm(Math.abs(G.d1-G.d0)*.42,.25,1.25);G.t=0;GOLF.alt=0;golfWach();if(GOLF.starr||matchMedia('(prefers-reduced-motion: reduce)').matches)golfDa()}
/* gleiche Richtung wie z, aber auf dem kürzesten Weg von x aus */
const nahe=(x,z)=>z+Math.round((x-z)/TAU)*TAU;
function golfDa(){const G=GOLF.gang;GOLF.ort=G.nach;GOLF.dreh=GOLF.soll=G.d2;GOLF.gang=null;GOLF.noetig=true;$('pult').classList.remove('geht');golfWach();golfKnopf()}
const golfSchritt=()=>{const o=GORTE[GOLF.ort];return o.sch*Math.sin(GOLF.dreh-o.blick())};
/* Wasser im Blick? Sonst muss nichts laufen */
const golfMeer=()=>Math.abs(nahe(0,GOLF.dreh))-Math.atan(golfWeit())<GORTE[GOLF.ort].meer;
function golfZu(){GOLF.lauf++;GOLF.bereit=false;if(GOLF.g){const x=GOLF.g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}if(GOLF.c)GOLF.c.remove();GOLF.c=GOLF.g=GOLF.v=GOLF.t=GOLF.gang=null;GOLF.u={};GOLF.tex={};GOLF.ort='a';GOLF.rund=false;$('pult').classList.remove('geht');golfKnopf()}
/* Blick: hochkant auf Vesuv und linke Säule, quer der ganze Bogen neben der Tafel */
const golfHoch=()=>innerWidth<innerHeight,golfRand=()=>GOLF.rund?Infinity:Math.max(0,rad(62)-Math.atan(golfWeit()));
function golfWeit(){return golfHoch()?Math.min(.62,.31*Math.sqrt(innerWidth/innerHeight/.46)):klemm(.46*innerWidth/innerHeight,.6,1.15)}
const golfHorizont=()=>golfHoch()?Math.min(.70,.88/(2*golfWeit()*innerHeight/innerWidth)):.53;/* nie unter den Bildrand der Halle (−42°) */
function golfMitte(){const r=golfRand();return klemm(rad(golfHoch()?-13:-14),-r,r)}
function golfWach(){GOLF.wach=performance.now()+(TAKTE.sparsam?20000:60000);GOLF.noetig=true}
/* Beim Lesen steht das Wasser still, im Regal läuft es eine Minute nach der letzten Berührung aus */
function golfTakt(){if(!GOLF.bereit||!PULT.an)return;requestAnimationFrame(golfTakt);const j=performance.now();if(GOLF.gang&&GOLF.gang.t>=0){golfGangTakt(j);return}const da=istDa()&&!document.hidden,ruhig=GOLF.starr||matchMedia('(prefers-reduced-motion: reduce)').matches,rest=PULT.seite==='regal'&&da&&!ruhig&&golfMeer()?klemm((GOLF.wach-j)/3000):0,zieht=Math.abs(GOLF.soll-GOLF.dreh)>.0004;
 if(!GOLF.noetig&&!zieht&&rest<=0){GOLF.alt=0;return}const fps=zieht?60:TAKTE.sparsam?15:30;if(!GOLF.noetig&&j-GOLF.letzt<1000/fps-4)return;const dt=GOLF.alt?Math.min(.1,(j-GOLF.alt)/1000):0;GOLF.alt=GOLF.letzt=j;GOLF.noetig=false;GOLF.zeit+=dt*rest;GOLF.dreh+=(GOLF.soll-GOLF.dreh)*(ruhig?1:1-Math.exp(-dt*7));golfBild()}
function golfGangTakt(j){const G=GOLF.gang,dt=GOLF.alt?Math.min(.05,(j-GOLF.alt)/1000):0;GOLF.alt=GOLF.letzt=j;G.t+=dt;GOLF.zeit+=dt;const w=x=>x*x*(3-2*x),a=klemm(G.t/G.dreht,0,1),b=klemm((G.t-G.dreht)/2.6,0,1);if(b>=1){golfDa();return}GOLF.dreh=GOLF.soll=b>0?G.d1+(G.d2-G.d1)*w(b):G.d0+(G.d1-G.d0)*w(a);golfBild(b>0?w(b):0,G.w0*(1-w(a)))}
/* s = Stand auf dem Weg 0…1 beim Gehen; w = Seitenschritt */
function golfBild(s=0,sw){const g=GOLF.g,c=GOLF.c,dp=Math.min(devicePixelRatio||1,[1,1.25,1.75,2][GRAFIK.stufe]*(TAKTE.sparsam?.8:1)),w=Math.round(innerWidth*dp),h=Math.round(innerHeight*dp);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);
 const G=s>0&&GOLF.gang,u=G?GOLF.v:GOLF.u,E=golfEinheit,ort=o=>{for(let i=0;i<3;i++)g.uniform1i(u['h'+i],E[(i&&!GOLF.rund?'a0':o+i)])};g.useProgram(u.p);g.uniform2f(u.bild,w,h);g.uniform4f(u.blick,GOLF.dreh,golfWeit(),golfHorizont(),G?0:sw===undefined?golfSchritt():sw);g.uniform1f(u.zeit,GOLF.zeit+40);g.uniform1f(u.an,1);g.uniform1f(u.abstand,GORTE[GOLF.ort].ab);GOLF.bilder++;
 if(!G){g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.uniform1i(u.modus,0);ort(GOLF.ort);g.drawArrays(g.TRIANGLES,0,3);return}
 const A=GORTE[G.von],B=GORTE[G.nach],n=512*119*6,ax=A.x+(B.x-A.x)*s,az=A.z+(B.z-A.z)*s,x=klemm((s-.25)/.5,0,1),netz=(u,o,nur)=>{g.useProgram(u.p);g.uniform2f(u.bild,w,h);g.uniform4f(u.blick,GOLF.dreh,golfWeit(),golfHorizont(),0);g.uniform2f(u.auge,ax,az);g.uniform1i(u.tief,E[o+'t']);g.uniform2f(u.stand,GORTE[o].x,GORTE[o].z);g.uniform1f(u.nur,nur)},
  raum=(o,m,nur)=>{g.colorMask(false,false,false,false);netz(GOLF.t,o,nur);g.drawArrays(g.TRIANGLES,0,n);g.colorMask(true,true,true,true);netz(u,o,nur);ort(o);g.uniform1f(u.misch,m);g.uniform2f(u.ziel,GORTE[G.nach].x-GORTE[o].x,GORTE[G.nach].z-GORTE[o].z);g.uniform1i(u.modus,1);g.drawArrays(g.TRIANGLES,0,n)};
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.disable(g.BLEND);g.depthMask(false);ort(G.nach);netz(u,G.nach,2);g.uniform1i(u.modus,2);g.drawArrays(g.TRIANGLES,0,3);g.depthMask(true);
 raum(G.nach,1,0);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);raum(G.von,1-x*x*(3-2*x),1);g.disable(g.BLEND)}
function golfBedienen(P){let x0=null,s0=0,weg=0;P.addEventListener('pointerdown',e=>{golfWach();if(!GOLF.bereit||GOLF.gang||e.target.closest('.pub,.pur,.pua,button,header'))return;x0=e.clientX;s0=GOLF.soll;weg=0;P.setPointerCapture(e.pointerId)});
 P.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&PULT.seite==='regal'&&GOLF.wach-performance.now()<30000)GOLF.wach=Math.max(GOLF.wach,performance.now()+30000);if(x0===null)return;weg=Math.max(weg,Math.abs(e.clientX-x0));if(weg>8)P.classList.add('zieht');const r=golfRand();GOLF.soll=klemm(s0-(e.clientX-x0)/innerWidth*2*Math.atan(golfWeit())*1.15,-r,r);golfWach()});
/* Tippen auf die Tür: hindurchgehen */
 P.addEventListener('pointerup',e=>{if(x0===null||weg>8||!GOLF.rund||PULT.seite!=='regal')return;const wt=golfWeit(),az=GOLF.dreh+Math.atan((e.clientX/innerWidth*2-1)*wt),el=((1-e.clientY/innerHeight)-golfHorizont())*2*wt*innerHeight/innerWidth;
  if(el>-.42&&el<.36)for(const n of GORTE[GOLF.ort].weg)if(Math.abs(nahe(0,az-(GORTE[n].z<GORTE[GOLF.ort].z?Math.PI:0)))<GTUER[GOLF.ort+n]){golfGehen(n);return}});
 for(const n of ['pointerup','pointercancel'])P.addEventListener(n,()=>{x0=null;P.classList.remove('zieht')});
 addEventListener('resize',()=>{if(!GOLF.bereit)return;const r=golfRand();GOLF.soll=klemm(GOLF.soll,-r,r);GOLF.noetig=true});addEventListener('focus',()=>{if(GOLF.bereit)golfWach()})}
