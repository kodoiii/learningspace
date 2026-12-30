/* LearningSpace – Die Höhle (Probe): Labor und Schirmwand live mit Babylon.js. Das Licht ist einmal vorgerechnet (tools/hoehle) und liegt als Bild auf den Flächen;
   live sind Spiegelungen, Wasser, Schirme, Lämpchen und das Modell auf dem Labortisch. Start: hoehleStart(canvas,opt) → {gehe(name), takt, ...}. opt (für hoehlewelt.js, alles freiwillig): schirm(x,nr,w,h) malt den Inhalt eines Schirms und gibt true zurück, beiKlick(nr oder -1),
   grenze(s) begrenzt die Bilder je Sekunde, tasten:false = Pfeiltasten gehören dem Aufrufer, start = erster Ort. */
'use strict';
const HOEHLE_ORTE={ueberblick:{n:'Überblick',p:[.35,2.15,2.6],z:[-.35,2.75,-8]},schirme:{n:'Schirmwand',p:[-.35,1.75,-5.9],z:[-.1,2.75,-12]},labor:{n:'Labortisch',p:[-1.15,1.65,-3.9],z:[-3.6,1.42,-6.75]},bank:{n:'Werkbank',p:[1.75,1.68,-5.0],z:[4.0,1.05,-6.2]}};
const HOEHLE_LICHT=3;
function hoehleStart(canvas,opt={}){
 const B=BABYLON,D=window.HOEHLEDATEN,V=(x,y,z)=>new B.Vector3(x,y,z),klemm=(x,a,b)=>Math.max(a,Math.min(b,x)),ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches,maus=matchMedia('(pointer: fine)').matches;
 const maschine=new B.Engine(canvas,false,{stencil:false,powerPreference:'high-performance',audioEngine:false},false),szene=new B.Scene(maschine);szene.useRightHandedSystem=true;szene.clearColor=new B.Color4(0,0,0,1);szene.skipPointerMovePicking=true;szene.autoClearDepthAndStencil=true;
 const kam=new B.TargetCamera('k',V(0,2,3),szene);kam.minZ=.08;kam.maxZ=90;
 /* ---------- Texturen ---------- */
 const warten=[],lade=(o,name,wrap)=>{let t;warten.push(new Promise((ok,nein)=>{t=new B.Texture(o.d,szene,{noMipmap:false,invertY:true,samplingMode:B.Texture.TRILINEAR_SAMPLINGMODE,onLoad:ok,onError:(m)=>nein(new Error(name+': '+m))})}));t.wrapU=wrap?1:0;t.wrapV=0;t.anisotropicFilteringLevel=wrap?1:4;t.gammaSpace=false;return t};
 const tFels=lade(D.fels,'fels'),tBau=lade(D.bau,'bau'),tUmg=lade(D.umg,'umg',true);
 /* Rauschen, nahtlos: Rot fein und grob gemischt, Grün/Blau Steigung, Alpha nur grob */
 const tRau=(()=>{const n=256,h=new Float32Array(n*n),g=new Float32Array(n*n);let s=7;const z=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
  for(let o=0,k=4,a=1;o<6;o++,k*=2,a*=.56){const r=new Float32Array(k*k).map(z);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*k,v=y/n*k,i=u|0,j=v|0,f=u-i,e=v-j,F=f*f*(3-2*f),E=e*e*(3-2*e),q=(a_,b_)=>r[(b_%k)*k+a_%k],w=(q(i,j)*(1-F)+q(i+1,j)*F)*(1-E)+(q(i,j+1)*(1-F)+q(i+1,j+1)*F)*E;h[y*n+x]+=(w-.5)*a;if(o<3)g[y*n+x]+=(w-.5)*a}}
  const d=new Uint8Array(n*n*4),b=x=>klemm(Math.round(127.5+127.5*x),0,255);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;d[i*4]=b(h[i]*1.2);d[i*4+1]=b((h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*4);d[i*4+2]=b((h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*4);d[i*4+3]=b(g[i]*1.3)}
  const t=B.RawTexture.CreateRGBATexture(d,n,n,szene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.wrapU=t.wrapV=1;t.anisotropicFilteringLevel=4;return t})();
 /* ---------- Schattierer ---------- */
 const S=B.Effect.ShadersStore,KOPF='precision highp float;\n#define PI 3.14159265\nvarying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vF;varying vec2 vA;uniform vec3 auge;uniform float zeit;\n';
 const HILFE=KOPF+`uniform sampler2D umg;uniform sampler2D rau;
vec2 rundbild(vec3 d){return vec2(.5+atan(d.x,-d.z)/(2.*PI),.5+asin(clamp(d.y,-1.,1.))/PI);}
vec3 umgebung(vec3 p,vec3 r,float R,float stufe){vec3 q=p-vec3(0.,1.7,-6.6);float b=dot(q,r),c=dot(q,q)-R*R,e=b*b-c;vec3 d=e>0.?normalize(q+r*max(sqrt(e)-b,.01)):r;vec3 t=texture2DLodEXT(umg,rundbild(d),stufe).rgb;return t*t*${D.umg.m.toFixed(1)};}
vec3 dunst(vec3 c,vec3 p){float d=1.-exp(-max(distance(p,auge)-7.,0.)/34.);return c*(1.-d*.21)+d*vec3(.030,.062,.105);}
`;
 S.hoVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;attribute vec4 wert;attribute vec2 art;uniform mat4 viewProjection;uniform float zeit;uniform vec2 achse;varying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vF;varying vec2 vA;\nvoid main(){vec3 p=position,n=normal;\n#ifdef DREH\nif(art.x>.9){float a=zeit*.25,c=cos(a),s=sin(a);p.xz=achse+mat2(c,s,-s,c)*(p.xz-achse);}\n#endif\nvP=p;vN=n;vU=uv;vF=wert;vA=art;gl_Position=viewProjection*vec4(p,1.);}';
 S.felsPixelShader=HILFE+`uniform sampler2D licht;
void main(){vec3 n=normalize(vN),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 l=texture2D(licht,vU).rgb;l=l*l*${D.fels.m.toFixed(1)};
 vec4 a=texture2D(rau,vP.zy*.42)*w.x+texture2D(rau,vP.xz*.42)*w.y+texture2D(rau,vP.xy*.42)*w.z;vec4 b=texture2D(rau,vP.zy*1.9)*w.x+texture2D(rau,vP.xz*1.9)*w.y+texture2D(rau,vP.xy*1.9)*w.z;
 float nah=1.-smoothstep(5.,16.,distance(vP,auge));vec3 c=l*(1.+(a.r-.5)*1.1+(b.r-.5)*1.1*nah);
 vec3 v=normalize(vP-auge),m=normalize(n+vec3(a.g-.5,b.g-.5,a.b-.5)*1.1);if(dot(m,v)>0.)m=n;float f=.03+.35*pow(1.-clamp(-dot(m,v),0.,1.),5.);
 c+=umgebung(vP,reflect(v,m),21.,4.5)*f*smoothstep(.42,.62,a.a)*.6;gl_FragColor=vec4(dunst(c,vP),1.);}`;
 S.bauPixelShader=HILFE+`uniform sampler2D licht;
void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;vec3 e=texture2D(licht,vU).rgb;e=e*e*${D.bau.m.toFixed(1)};vec3 f=vF.rgb*vF.rgb;float r=vF.a,m=vA.x;
 vec4 k=texture2D(rau,vP.xz*1.3+vP.y*.7);if(vA.y>.5){float g=texture2D(rau,vec2(dot(vP.xz,vec2(.62,.79))*.5,dot(vP.xz,vec2(-.79,.62))*5.+vP.y*3.)).r;f*=.55+.9*g;}
 r=clamp(r+(k.r-.5)*.22,.05,1.);vec3 f0=mix(vec3(.04),f,m);float c=1.-clamp(-dot(n,v),0.,1.);vec3 F=f0+(vec3(1.)-f0)*c*c*c*c*c*(1.-r)*.8;float zu=clamp(dot(e,vec3(.3,.5,.2))*5.,.12,1.);
 gl_FragColor=vec4(dunst(f*e*(1.-.55*m)+F*umgebung(vP,reflect(v,n),6.4,1.+r*7.)*zu,vP),1.);}`;
 S.leuchtPixelShader=KOPF+`void main(){vec3 f=vF.rgb*vF.rgb*16.;float b=1.;if(vA.x>.4&&vA.x<.6){float t=zeit*(.10+vF.a*.25)+vF.a*40.;b=vF.a>.7?mix(.15,1.,smoothstep(.0,.06,abs(fract(t)-.5)-.12)):1.;}
 if(vA.x>.9)b=.75+.25*sin(vP.y*60.-zeit*1.2);gl_FragColor=vec4(f*b,1.);}`;
 S.schirmPixelShader=KOPF+`uniform sampler2D bild;
float strich(float a,float b){return 1.-smoothstep(b,b*2.2,abs(a));}
float kurve(float x,float s,float nr,float t){return .5+.28*sin(x*9.*s+nr+t*(.5+.3*s))*exp(-pow(abs((x-.5)*1.6),2.))+.05*sin(x*23.*s-t*1.6);}
void main(){vec2 u=vF.xy;vec3 c=texture2D(bild,vU).rgb;c=pow(c,vec3(2.2));vec3 bl=vec3(.10,.70,1.),bm=vec3(.012,.11,.22),og=vec3(1.,.34,.045);float nr=vF.z,art=vF.w,t=zeit*.4;
 if(art>.5&&art<1.5){for(int i=0;i<3;i++){float s=i==0?.9:i==1?.5:1.4,y=kurve(u.x,s,nr,t),k=(kurve(u.x+.004,s,nr,t)-y)/.004/vA.x,d=(y-u.y)/sqrt(1.+k*k),w=max(.006,fwidth(u.y)*.8);c=max(c,(i==1?og:i==0?bl:bl*.4)*strich(d,w));}}
 if(art>3.5){vec2 q=(u-.5)*vec2(vA.x,1.)/.36;float r=length(q);if(r<1.){float z=sqrt(1.-q.y*q.y),l=asin(clamp(q.x/z,-1.,1.))*9./PI+t*.35,g=abs(fract(l)-.5),w=fwidth(l);float m=1.-smoothstep(.5-w*1.6-.03,.5-w*.4,.5-(.5-g));g=.5-g;m=1.-smoothstep(.02,.05+w,g);float h=abs(fract(asin(q.y)*6./PI)-.5);m=max(m,1.-smoothstep(.02,.07,.5-h));c=max(c,bl*.32*m);}
  c=max(c,bl*strich(r-1.,.022));vec2 o=q/vec2(1.5,.45);float k=length(o);if(!(q.y>0.&&r<1.))c=max(c,og*strich(k-1.,.02)*(.35+.65*smoothstep(.0,.9,fract(atan(o.y,o.x)/(2.*PI)-t*.12))));}
 float z=fract(u.y*.5+t*.05+nr*.13);c*=1.+.35*smoothstep(.96,1.,z);c*=.93+.07*sin(u.y*vA.y);float rand=smoothstep(0.,.02,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));gl_FragColor=vec4((c*3.4+vec3(.004,.016,.034))*rand,1.);}`;
 S.wasserPixelShader=HILFE+`void main(){vec2 p=vP.xz;vec4 a=texture2D(rau,p*.11+zeit*vec2(.005,.003)),b=texture2D(rau,p*.31+zeit*vec2(-.007,.008));vec3 v=normalize(vP-auge);float d=distance(vP,auge);vec2 g=((a.gb-.5)+(b.gb-.5)*.7)*.42/(1.+d*.05);vec3 n=normalize(vec3(g.x,1.,g.y));
 float c=1.-clamp(-dot(n,v),0.,1.),f=.03+.97*c*c*c*c*c;vec3 r=reflect(v,n);r.y=abs(r.y);gl_FragColor=vec4(dunst(vec3(.003,.010,.016)+umgebung(vP,r,21.,1.2)*f,vP),1.);}`;
 S.glasPixelShader=HILFE+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;float c=1.-clamp(-dot(n,v),0.,1.),f=.05+.95*c*c*c*c;vec3 s=umgebung(vP,reflect(v,n),6.4,1.);gl_FragColor=vec4(s*f*1.5+vec3(.02,.05,.06)*c,clamp(f*.9+.05,0.,.85));}`;
 const TEX={licht:null,umg:tUmg,rau:tRau},stoffe=[];
 const stoff=(name,tx,o={})=>{const m=new B.ShaderMaterial(name,szene,{vertex:'ho',fragment:name},{attributes:['position','normal','uv','wert','art'],uniforms:['viewProjection','auge','zeit','achse',...(o.uni||[])],samplers:Object.keys(tx),defines:o.def||[],needAlphaBlending:!!o.alpha});for(const k in tx)m.setTexture(k,tx[k]);m.backFaceCulling=!!o.cull;m.setVector2('achse',new B.Vector2(...D.achse));if(o.alpha)m.alphaMode=B.Constants.ALPHA_COMBINE;stoffe.push(m);return m};
 /* ---------- Netze ---------- */
 const roh=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,netz=(name,P,N,U,W,A,I,m)=>{const g=new B.Mesh(name,szene),setze=(k,d,n)=>g.setVerticesBuffer(new B.VertexBuffer(maschine,d,k,false,false,n));setze('position',P,3);setze('normal',N,3);setze('uv',U,2);setze('wert',W,4);setze('art',A,2);g.setIndices(I);g.material=m;g.isPickable=false;g.alwaysSelectAsActiveMesh=true;g.freezeWorldMatrix();return g};
 const entpacken=(d,name,m)=>{const n=d.n,p=new Uint16Array(roh(d.p)),q=new Int8Array(roh(d.q)),u=new Uint16Array(roh(d.u)),w=new Uint8Array(roh(d.w)),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),W=new Float32Array(n*4),A=new Float32Array(n*2);
  for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+p[i*3+k]/65535*(d.hi[k]-d.lo[k]);N[i*3+k]=q[i*3+k]/127}U[i*2]=u[i*2]/65535;U[i*2+1]=u[i*2+1]/65535;for(let k=0;k<4;k++)W[i*4+k]=w[i*6+k]/255;A[i*2]=w[i*6+4]/255;A[i*2+1]=w[i*6+5]/255}d.p=d.q=d.u=d.w='';return netz(name,P,N,U,W,A,new(d.k?Uint16Array:Uint32Array)(roh(d.i)),m)},auspacken=(name,m)=>entpacken(D.netze[name],name,m);
 auspacken('bau',stoff('bau',{licht:tBau,umg:tUmg,rau:tRau}));auspacken('leucht',stoff('leucht',{},{def:['DREH']}));
 let schirmNeu=()=>{};const FELD=[];
 /* Schirme: eine Bildtafel, Kurven und Kugeln laufen im Schattierer */
 {const c=document.createElement('canvas'),n=2048;c.width=c.height=n;const x=c.getContext('2d');x.fillStyle='#030e1a';x.fillRect(0,0,n,n);const P=[],N=[],U=[],W=[],A=[],I=[];
  D.schirme.forEach((e,i)=>{const nr=i===12?13:i===13?11:i,b=Math.hypot(...[0,1,2].map(k=>e[1][k]-e[0][k])),h=Math.hypot(...[0,1,2].map(k=>e[3][k]-e[0][k])),gx=i?((i-1)%4)*512:0,gy=i?650+((i-1)>>2)*340:0,w=i?508:1024,hh=Math.min(i?336:646,Math.round(w*h/b));x.save();x.translate(gx,gy);x.beginPath();x.rect(0,0,w,hh);x.clip();const eigen=!!(opt.schirm&&opt.schirm(x,i,w,hh));if(!eigen)schirmMalen(x,nr,w,hh);x.restore();FELD.push({x:gx,y:gy,w,h:hh,e,eigen});
   const o=P.length/3,uv=[[0,0],[1,0],[1,1],[0,1]];e.forEach((p,k)=>{P.push(...p);N.push(0,0,1);U.push((gx+1+uv[k][0]*(w-2))/n,1-(gy+1+(1-uv[k][1])*(hh-2))/n);W.push(uv[k][0],uv[k][1],nr,eigen?0:nr%5);A.push(b/h,h*700)});I.push(o,o+1,o+2,o,o+2,o+3)});
  const t=new B.DynamicTexture('schirme',c,szene,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.update(true);t.anisotropicFilteringLevel=8;
  /* nur die genannten eigenen Schirme neu malen, dann einmal hochladen */schirmNeu=L=>{const neu=new Set();for(const i of L){const f=FELD[i];if(!f||!f.eigen)continue;neu.add(f.t||t);const x=f.x2||c.getContext('2d');x.save();x.translate(f.x,f.y);x.beginPath();x.rect(0,0,f.w,f.h);x.clip();x.fillStyle='#030e1a';x.fillRect(0,0,f.w,f.h);opt.schirm(x,i,f.w,f.h);x.restore()}for(const n of neu)n.update(true)};netz('schirme',P,N,U,W,A,I,stoff('schirm',{bild:t}))}
 function schirmMalen(x,nr,w,h){let s=nr*7919+13;const r=(a=1,b)=>{s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0;const z=s/4294967296;return b===undefined?z*a:a+z*(b-a)},c='#5ad7ff',m='#1c5c80',o='#ff9e3c',linie=(p,f,b)=>{x.strokeStyle=f;x.lineWidth=b;x.lineJoin='round';x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.stroke()},kreis=(a,b,q,f,v)=>{x.beginPath();x.arc(a,b,q,0,7);if(v){x.fillStyle=f;x.fill()}else{x.strokeStyle=f;x.stroke()}},art=nr%5,g=w/512;
  if(art===0){for(let i=0;i<17;i++){const a=r(w),d=r(-40,40)*g,b=r()<.3?2.6*g:1.1*g;linie([[a,0],[a+d,h]],m,b);const y=r(h);linie([[0,y],[w,y+r(-26,26)*g]],m,r()<.3?2.6*g:1.1*g)}linie([[0,h*.7],[w*.3,h*.55],[w*.6,h*.75],[w,h*.6]],'#144678',13*g);const P=Array.from({length:6},()=>[r(.1,.9)*w,r(.15,.85)*h]);linie(P,o,2.2*g);P.forEach(p=>kreis(p[0],p[1],6*g,o));x.lineWidth=1.4*g;[14,23].forEach(q=>kreis(P[5][0],P[5][1],q*g,c))}
  else if(art===1){for(let i=0;i<9;i++){linie([[0,h*i/8],[w,h*i/8]],'#0c2c40',1.2*g);linie([[w*i/8,0],[w*i/8,h]],'#0c2c40',1.2*g)}}
  else if(art===2){x.strokeStyle=c;x.lineWidth=2*g;x.strokeRect(w*.05,h*.08,w*.31,h*.54);for(let q=.03;q<.23;q+=.034){x.beginPath();const a=r(3.5);x.ellipse(w*.205,h*.35,h*q,h*q*1.1,0,a,a+r(3,5.6));x.stroke()}for(let i=0;i<13;i++){x.fillStyle=i%5?m:c;x.fillRect(w*.42,h*(.09+i*.066),w*r(.2,.52),h*.026)}x.fillStyle=m;for(let i=0;i<4;i++)x.fillRect(w*.05,h*(.70+i*.066),w*r(.15,.3),h*.026)}
  else if(art===3){const P=Array.from({length:17},()=>[r(.08,.92)*w,r(.12,.88)*h]);P.forEach(p=>[...P].sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1])).slice(1,4).forEach(q=>linie([p,q],m,1.4*g)));P.forEach((p,i)=>kreis(p[0],p[1],(i%5?4.5:9)*g,i%5?c:o,true))}}
 auspacken('fels',stoff('fels',{licht:tFels,umg:tUmg,rau:tRau}));

 {const e=26,P=[-e,-1.2,e-8,e,-1.2,e-8,e,-1.2,-e-8,-e,-1.2,-e-8];netz('wasser',P,[0,1,0,0,1,0,0,1,0,0,1,0],new Array(8).fill(0),new Array(16).fill(0),new Array(8).fill(0),[0,1,2,0,2,3],stoff('wasser',{umg:tUmg,rau:tRau}))}
 auspacken('glas',stoff('glas',{umg:tUmg,rau:tRau},{alpha:1}));
 /* ---------- Nachbearbeitung: Glühen, Filmkurve, dunkler Rand ---------- */
 const nach=new B.DefaultRenderingPipeline('nach',true,szene,[kam]);nach.samples=Math.min(4,maschine.getCaps().maxMSAASamples||1);nach.bloomEnabled=true;nach.bloomThreshold=.75;nach.bloomWeight=.32;nach.bloomKernel=56;nach.bloomScale=.35;nach.imageProcessingEnabled=true;const ip=nach.imageProcessing;ip.toneMappingEnabled=true;ip.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;ip.exposure=HOEHLE_LICHT;ip.contrast=1.05;ip.vignetteEnabled=true;ip.vignetteWeight=1.6;ip.vignetteColor=new B.Color4(0,0,0,0);ip.vignetteBlendMode=B.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
 /* ---------- Blick und Gehen ---------- */
 const H={maschine,szene,kam,ort:null,w:0,n:0,gang:null,zeit:0,bilder:0,ms:0,schaerfe:0,wach:performance.now(),bereit:false},P=V(0,0,0),winkel=o=>{const x=o.z[0]-o.p[0],y=o.z[1]-o.p[1],z=o.z[2]-o.p[2];return[Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z))]};
 const stelle=o=>{P.set(...o.p);[H.w,H.n]=winkel(o)},GMAX=Math.PI/3;
 /* Orte mit eigenem Weg (weg: Punkte vom Platz in der Mitte dorthin): gegangen wird entlang der Punkte, der Blick folgt dem Weg. Sonst geradeaus wie bisher */
 const kurz=d=>{d%=2*Math.PI;return d>Math.PI?d-2*Math.PI:d<-Math.PI?d+2*Math.PI:d};let da=null,vor=null;
 const wegVon=(a,von,nach,mitten)=>{let f=von&&von.weg||[],g=nach.weg||[];
  /* unterwegs umentschieden: vom nächsten Punkt des Wegs aus weiter oder zurück, nie quer durch den Fels */if(mitten){const F=von&&von.weg||vor&&vor.weg||[],i=F.reduce((b,p,k)=>Math.hypot(p[0]-a.x,p[2]-a.z)<Math.hypot(F[b][0]-a.x,F[b][2]-a.z)?k:b,0);if(g===F&&F.length){f=[];g=F.slice(i+1)}else f=F.slice(0,i)}if(!f.length&&!g.length)return null;
  /* Punkte auslassen, an denen man schon vorbei ist (der Überblick liegt mitten auf dem hinteren Steg) */const weit=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2]),kurzum=(W,o)=>W.length>1&&weit(o,W[1])<weit(W[0],W[1])?W.slice(1):W;if(!f.length)g=kurzum(g,[a.x,0,a.z]);if(!g.length)f=kurzum(f,nach.p);const L=[a,...[...f].reverse().concat(g).map(p=>V(...p)),V(...nach.p)],R=[];
  /* runde Kurve durch alle Punkte, in kurzen Stücken mit gleichem Abstand */const fein=[];for(let i=0;i<L.length-1;i++)for(let k=0;k<12;k++)fein.push(B.Vector3.CatmullRom(L[Math.max(0,i-1)],L[i],L[i+1],L[Math.min(L.length-1,i+2)],k/12));fein.push(L[L.length-1]);const S=[0];for(let i=1;i<fein.length;i++)S.push(S[i-1]+B.Vector3.Distance(fein[i-1],fein[i]));
  const l=S[S.length-1];let i=0;for(let k=0;k<=160;k++){const s=l*k/160;while(i<S.length-2&&S[i+1]<s)i++;R.push(B.Vector3.Lerp(fein[i],fein[i+1],(s-S[i])/Math.max(1e-6,S[i+1]-S[i])))}return{R,l}},aufWeg=(R,t)=>{const k=klemm(t,0,1)*(R.length-1),i=Math.min(R.length-2,k|0);return B.Vector3.Lerp(R[i],R[i+1],k-i)};
 H.gehe=(name,sofort)=>{const o=HOEHLE_ORTE[name];if(!o)return;H.wach=performance.now();if(sofort||ruhig){stelle(o);H.gang=null}else{const[w,n]=winkel(o),a=P.clone(),W=H.ort===name&&!H.gang?null:wegVon(a,da,o,!!(H.gang&&H.gang.R));
  H.gang=W?{t:0,R:W.R,l:W.l,w:H.w,n:H.n,zw:w,zn:n,d:klemm(W.l/4.2+.8,1.6,7)}:{t:0,a,b:V(...o.p),w:H.w,dw:kurz(w-H.w),n:H.n,dn:n-H.n,d:Math.max(.9,Math.min(3.2,B.Vector3.Distance(a,V(...o.p))/2.4+.5))}}H.ort=name;vor=da;da=o;if(opt.beiOrt)opt.beiOrt(name)};
 H.schirmNeu=L=>schirmNeu(L);
 /* im Stehen den Blick auf einen Punkt drehen */
 H.schau=z=>{if(H.gang)return;const[w,n]=winkel({p:[P.x,P.y,P.z],z});if(ruhig){H.w=w;H.n=n;return}H.gang={t:0,a:P.clone(),b:P.clone(),w:H.w,dw:kurz(w-H.w),n:H.n,dn:n-H.n,d:.9};H.wach=performance.now()};
 /* Bausteine für nachgeladene Räume (grotte.js, nische.js) */
 H.bau={B,szene,lade,stoff,netz,entpacken,FELD,HILFE,tUmg,tRau,geladen:()=>Promise.all(warten)};
 /* Räume nachladen: Wand der Höhle öffnen. felsNr = ursprüngliche Nummer jedes Dreiecks, damit mehrere Räume nacheinander öffnen können */
 /* 'weg' = Dreiecke, die ganz entfallen; 'halb' = Dreiecke am Rand, sie werden dort abgeschnitten, wo 'tief' (je Ecke) null wird */
 let felsNr=null;H.oeffnen=D=>{const weg=new Set(new Uint32Array(Uint8Array.from(atob(D.weg),q=>q.charCodeAt(0)).buffer)),f=szene.getMeshByName('fels'),alt=f.getIndices(),L=[],halb=new Map(D.halb.map((k,i)=>[k,D.tief[i]])),art=[['position',3],['normal',3],['uv',2],['wert',4],['art',2]],alles=art.map(([k])=>Array.from(f.getVerticesData(k)));
  const Nr=[];if(!felsNr)felsNr=Array.from({length:alt.length/3},(_,i)=>i);const mitte=(a,b,t)=>{const e=alles[0].length/3;art.forEach(([,n],i)=>{for(let k=0;k<n;k++)alles[i].push(alles[i][a*n+k]*(1-t)+alles[i][b*n+k]*t)});return e};
  for(let i=0;i<alt.length;i+=3){const k=felsNr[i/3];if(weg.has(k))continue;const E=[alt[i],alt[i+1],alt[i+2]],t=halb.get(k);if(!t){L.push(...E);Nr.push(k);continue}const A=[];for(let q=0;q<3;q++){const w=(q+1)%3;if(t[q]<=0)A.push(E[q]);if(t[q]>0!==t[w]>0)A.push(mitte(E[q],E[w],t[q]/(t[q]-t[w])))}for(let q=2;q<A.length;q++){L.push(A[0],A[q-1],A[q]);Nr.push(-1)}}
  art.forEach(([k,n],i)=>f.setVerticesBuffer(new B.VertexBuffer(maschine,new Float32Array(alles[i]),k,false,false,n)));f.setIndices(new Uint32Array(L));felsNr=Nr};
 /* gezeichnet wird nur, was im Blick liegt. G: {m:Mitte,r:Radius,u:Richtung in den Raum,innen,teile()}; in einem Raum sieht man die Höhle und die anderen Räume nur beim Blick zurück */
 const RAEUME=[],haupt=szene.meshes.slice();H.hauptAn=true;H.raum=G=>{G.an=true;RAEUME.push(G);H.wach=performance.now()};
 const kugel=(m,r,p,b,weit)=>{const d=[m[0]-p.x,m[1]-p.y,m[2]-p.z],l=Math.hypot(...d);return l<=r||Math.acos(klemm((d[0]*b[0]+d[1]*b[1]+d[2]*b[2])/l,-1,1))<weit+Math.asin(r/l)},sicht=()=>{const c=Math.cos(H.n),b=[Math.sin(H.w)*c,Math.sin(H.n),-Math.cos(H.w)*c],ty=Math.tan(kam.fov/2),weit=Math.atan(Math.hypot(ty,ty*canvas.clientWidth/Math.max(1,canvas.clientHeight))),
   drin=RAEUME.find(G=>(G.m[0]-P.x)*G.u[0]+(G.m[2]-P.z)*G.u[2]<G.innen),h=drin?Math.acos(klemm(-b[0]*drin.u[0]-b[2]*drin.u[2],-1,1))<Math.PI/2+weit:kugel([0,2,-8],20.5,P,b,weit);
  for(const G of RAEUME){const a=(G===drin||h)&&kugel(G.m,G.r,P,b,weit);if(a!==G.an){G.an=a;for(const m of G.teile())m.setEnabled(a)}}if(h!==H.hauptAn){H.hauptAn=h;for(const m of haupt)m.setEnabled(h)}};
 /* Schirm unter einem Punkt des Fensters, -1 = keiner: Sehstrahl gegen die vier Ecken */
 H.treffer=(cx,cy)=>{const r=canvas.getBoundingClientRect(),ty=Math.tan(kam.fov/2),u=(2*(cx-r.left)/r.width-1)*ty*r.width/r.height,v=(1-2*(cy-r.top)/r.height)*ty,c=Math.cos(H.n),s=Math.sin(H.n),a=Math.sin(H.w),b=Math.cos(H.w),d=[a*c+u*b-v*a*s,s+v*c,-b*c+u*a+v*b*s];
  let best=1e9,nr=-1;FELD.forEach((f,i)=>{const [o,p,,q]=f.e,A=p.map((z,k)=>z-o[k]),B_=q.map((z,k)=>z-o[k]),N=[A[1]*B_[2]-A[2]*B_[1],A[2]*B_[0]-A[0]*B_[2],A[0]*B_[1]-A[1]*B_[0]],dot=(g,h)=>g[0]*h[0]+g[1]*h[1]+g[2]*h[2],nd=dot(N,d);if(Math.abs(nd)<1e-6)return;const m=[o[0]-P.x,o[1]-P.y,o[2]-P.z],t=dot(N,m)/nd;if(t<=0||t>=best)return;const z=d.map((e,k)=>e*t-m[k]),x=dot(z,A)/dot(A,A),y=dot(z,B_)/dot(B_,B_);if(x>=0&&x<=1&&y>=0&&y<=1){best=t;nr=i}});return nr};
 /* Das iPad meldet das Drehen, bevor die Seite ihre neue Größe hat: danach mehrmals nachmessen, sonst bleibt das Bild verzerrt (wie bildPasst im Raumschiff) */
 let massB=0,massH=0;const passt=()=>{const b=canvas.clientWidth,h=canvas.clientHeight;if(!b||!h||b===massB&&h===massH)return;groesse();H.wach=performance.now()},nachMessen=()=>{passt();for(const t of [100,300,600,1200])setTimeout(passt,t)},beobachter=window.ResizeObserver?new ResizeObserver(passt):null;if(beobachter)beobachter.observe(canvas);
 const stufen=[2,1.6,1.25,1,.8],groesse=()=>{const d=Math.min(devicePixelRatio||1,stufen[H.schaerfe]);maschine.setHardwareScalingLevel(1/d);maschine.resize();massB=canvas.clientWidth;massH=canvas.clientHeight;const a=canvas.clientWidth/Math.max(1,canvas.clientHeight);kam.fov=klemm(2*Math.atan(Math.tan(40.5*Math.PI/180)/a),.87,1.22)};
 const zeiger=new Map();let weg=99;canvas.addEventListener('pointerdown',e=>{weg=zeiger.size?99:0;zeiger.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch(_){}H.wach=performance.now()});canvas.addEventListener('pointermove',e=>{const z=zeiger.get(e.pointerId);if(!z)return;weg+=Math.hypot(e.clientX-z[0],e.clientY-z[1]);const k=kam.fov/canvas.clientHeight*(e.pointerType==='touch'?1.25:1)/zeiger.size;if(!H.gang){H.w-=(e.clientX-z[0])*k;H.n=klemm(H.n+(e.clientY-z[1])*k,-GMAX,GMAX)}z[0]=e.clientX;z[1]=e.clientY;H.wach=performance.now()});canvas.addEventListener('pointerup',e=>{if(zeiger.has(e.pointerId)&&weg<(e.pointerType==='touch'?14:6)&&!H.gang&&opt.beiKlick)opt.beiKlick(H.treffer(e.clientX,e.clientY))});for(const t of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,e=>zeiger.delete(e.pointerId));
 if(opt.tasten!==false)addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(!k||H.gang)return;H.w+=k[0];H.n=klemm(H.n+k[1],-GMAX,GMAX);H.wach=performance.now();e.preventDefault()});addEventListener('resize',nachMessen);
 /* ---------- Takt: Bewegung 60, sonst 20, nach 30 s Ruhe 10, ohne Fokus 5, verdeckt 0 Bilder je Sekunde ---------- */
 let letzt=0,mess=[],tAlt=performance.now();H.soll=()=>{const j=performance.now(),s=document.hidden?0:H.gang||zeiger.size||j-H.wach<600?60:maus&&!document.hasFocus()?5:ruhig?2:j-H.wach<30000?20:10;return opt.grenze?Math.min(s,opt.grenze(s)):s};
 H.bild=dt=>{if(!ruhig)H.zeit+=dt;const g=H.gang;if(g){g.t=Math.min(1,g.t+dt/g.d);const k=g.t*g.t*(3-2*g.t);
   if(g.R){P.copyFrom(aufWeg(g.R,k));const s=x=>{x=klemm(x,0,1);return x*x*(3-2*x)},z=aufWeg(g.R,k+2.2/g.l).subtract(P);if(g.r===undefined)g.r=g.w;if(Math.hypot(z.x,z.z)>.25)g.r+=kurz(Math.atan2(z.x,-z.z)-g.r);const a=s(g.t/.22),e=s((g.t-.70)/.30),w=g.w+kurz(g.r-g.w)*a;H.w=w+kurz(g.zw-w)*e;H.n=g.n*(1-a)+g.zn*e-.03*a*(1-e)}
   else{B.Vector3.LerpToRef(g.a,g.b,k,P);H.w=g.w+g.dw*k;H.n=g.n+g.dn*k}if(g.t>=1)H.gang=null}
  kam.position.copyFrom(P);const c=Math.cos(H.n);kam.setTarget(V(P.x+Math.sin(H.w)*c,P.y+Math.sin(H.n),P.z-Math.cos(H.w)*c));if(RAEUME.length)sicht();for(const m of stoffe){m.setVector3('auge',P);m.setFloat('zeit',H.zeit)}szene.render();H.bilder++};
 H.takt=()=>{const j=performance.now(),s=H.soll();if(!s||j-letzt<1000/s-4)return;const dt=Math.min(.1,(j-letzt)/1000);
  if(s>=30&&j-letzt<200){mess.push(j-letzt);if(mess.length>=45){mess.sort((a,b)=>a-b);if(mess[22]>1440/s&&H.schaerfe<stufen.length-1){H.schaerfe++;groesse()}mess=[]}}letzt=j;H.bild(dt)};
 H.hell=f=>{ip.exposure=HOEHLE_LICHT*f;H.wach=performance.now()};
 groesse();H.gehe(opt.start||'ueberblick',true);
 H.fertig=Promise.all(warten).then(()=>szene.whenReadyAsync()).then(()=>{H.bereit=true;if(!opt.selbst)maschine.runRenderLoop(H.takt);return H});
 H.ende=()=>{removeEventListener('resize',nachMessen);if(beobachter)beobachter.disconnect();maschine.stopRenderLoop();szene.dispose();maschine.dispose()};return H}
if(document.getElementById('wege')&&document.title.startsWith('Die Höhle')){const e=id=>document.getElementById(id),w=e('wege');
 try{const H=window.HOEHLE=hoehleStart(e('c'),{selbst:/[?&]test/.test(location.search),beiOrt:n=>{for(const b of w.children)b.classList.toggle('an',b.dataset.o===n)}});for(const[k,o]of Object.entries(HOEHLE_ORTE)){const b=document.createElement('button');b.textContent=o.n;b.dataset.o=k;b.classList.toggle('an',k===H.ort);b.onclick=()=>H.gehe(k);w.appendChild(b)}
  H.fertig.then(()=>{e('warte').remove();e('c').classList.add('da');let n=H.bilder,t=performance.now();setInterval(()=>{const j=performance.now();e('mess').textContent=Math.round((H.bilder-n)/(j-t)*1000)+' Bilder/s (Ziel '+H.soll()+') · '+H.maschine.getRenderWidth()+' × '+H.maschine.getRenderHeight();n=H.bilder;t=j},1000)}).catch(f=>{e('warte').textContent='Die Höhle konnte nicht geladen werden: '+(f&&f.message||f)})}
 catch(f){e('warte').textContent='Die Höhle konnte nicht starten: '+f.message}}
