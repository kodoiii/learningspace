/* LearningSpace – Labor am Ende der Zeit: Halle mit Uhrfenster, Zeitmaschine, Labortisch und Schirmen, live mit Babylon.js. Wie viel Licht auf jede Fläche fällt, ist einmal
   vorgerechnet (tools/labor); live sind Mauerwerk, Spiegelungen, schwarzes Loch, Ringe, Zeitfäden und die Schirme mit dem Lernstand. Start: laborStart(canvas,opt) → {gehe(name), zeigen(stand), antwort(ok), takt, …}.
   opt (für laborwelt.js, alles freiwillig): beiKlick(Treffer oder null), beiOrt(name), grenze(s) begrenzt die Bilder je Sekunde, tasten:false = Pfeiltasten gehören dem Aufrufer. */
'use strict';
const LABOR_ORTE={
 ueberblick:{n:'Überblick',p:[0,2,1.2],z:[0,2.75,-8],t:''},
 lernen:{n:'Lernen',p:[2.62,1.8,-6.08],z:[4.70,2.1,-8.38],hp:[2.55,1.8,-5.9],hz:[4.1,2.4,-8.2],t:'Links steht, was dran ist, rechts deine Fächer. Einmal tippen wählt ein Fach, noch einmal startet die Runde.'},
 labor:{n:'Labortisch',p:[-2.2,1.8,-5.3],z:[-5.75,1.75,-7.66],hp:[-1.95,1.8,-5.1],hz:[-5.45,2.5,-7.99],t:'Rechts dein Punktestand, daneben die nächsten sieben Tage, ganz links die Zukunft des Weltalls.'},
 maschine:{n:'Zeitmaschine',p:[-2.45,1.75,-5.05],z:[-.3,1.8,-7.5],t:'Je mehr Fragen sitzen, desto mehr Zeitfäden leuchten.'},
 fenster:{n:'Letztes Licht',p:[.9,1.6,-10.3],z:[.6,2.95,-14.15],t:'Wenn der letzte Stern erloschen ist, gibt es noch schwarze Löcher. Sie selbst sind dunkel, es leuchtet nur das Gas, das hineinstürzt.'},
 runde:{p:[0,2.1,-.9],z:[0,.75,-8],hp:[0,2.0,.4],hz:[0,-.1,-8],t:''}};
/* Pultschild vorn am Sockel der Zeitmaschine: Höhe der Unterkante, Abstand, halbe Breite, Höhe, Neigung nach hinten */
const PULTSCHILD=[.34,-4.98,.72,.425,.62],LABOR_LICHT=2.35;
function laborStart(canvas,opt={}){
 const B=BABYLON,D=window.LABORDATEN,V=(x,y,z)=>new B.Vector3(x,y,z),klemm=(x,a,b)=>Math.max(a,Math.min(b,x)),ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches,maus=matchMedia('(pointer: fine)').matches;
 const maschine=new B.Engine(canvas,false,{stencil:false,powerPreference:'high-performance',audioEngine:false},false),szene=new B.Scene(maschine);szene.useRightHandedSystem=true;szene.clearColor=new B.Color4(0,0,0,1);szene.skipPointerMovePicking=true;szene.autoClearDepthAndStencil=true;
 const kam=new B.TargetCamera('k',V(0,2,3),szene);kam.minZ=.08;kam.maxZ=260;
 /* ---------- Texturen ---------- */
 const warten=[],lade=(o,name,wrap)=>{let t;warten.push(new Promise((ok,nein)=>{t=new B.Texture(o.d,szene,{noMipmap:false,invertY:true,samplingMode:B.Texture.TRILINEAR_SAMPLINGMODE,onLoad:ok,onError:m=>nein(new Error(name+': '+m))})}));t.wrapU=wrap?1:0;t.wrapV=0;t.anisotropicFilteringLevel=wrap?1:4;t.gammaSpace=false;o.d='';return t};
 const mR=D.raum.m,mB=D.bau.m,mU=D.umg.m,tRaum=lade(D.raum,'raum'),tBau=lade(D.bau,'bau'),tUmg=lade(D.umg,'umg',true);
 /* Rauschen, nahtlos: Rot fein und grob gemischt, Grün/Blau Steigung, Alpha nur grob */
 const tRau=(()=>{const n=256,h=new Float32Array(n*n),g=new Float32Array(n*n);let s=7;const z=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
  for(let o=0,k=4,a=1;o<6;o++,k*=2,a*=.56){const r=new Float32Array(k*k).map(z);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*k,v=y/n*k,i=u|0,j=v|0,f=u-i,e=v-j,F=f*f*(3-2*f),E=e*e*(3-2*e),q=(a_,b_)=>r[(b_%k)*k+a_%k],w=(q(i,j)*(1-F)+q(i+1,j)*F)*(1-E)+(q(i,j+1)*(1-F)+q(i+1,j+1)*F)*E;h[y*n+x]+=(w-.5)*a;if(o<3)g[y*n+x]+=(w-.5)*a}}
  const d=new Uint8Array(n*n*4),b=x=>klemm(Math.round(127.5+127.5*x),0,255);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;d[i*4]=b(h[i]*1.2);d[i*4+1]=b((h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*4);d[i*4+2]=b((h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*4);d[i*4+3]=b(g[i]*1.3)}
  const t=B.RawTexture.CreateRGBATexture(d,n,n,szene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.wrapU=t.wrapV=1;t.anisotropicFilteringLevel=4;return t})();
 /* ---------- Schattierer ---------- */
 const S=B.Effect.ShadersStore,KOPF='precision highp float;\n#define PI 3.14159265\nvarying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vF;varying vec2 vA;uniform vec3 auge;uniform float zeit;uniform vec4 lern;\n';
 const HILFE=KOPF+`uniform sampler2D umg;uniform sampler2D rau;
vec2 rundbild(vec3 d){return vec2(.5+atan(d.x,-d.z)/(2.*PI),.5+asin(clamp(d.y,-1.,1.))/PI);}
vec3 umgebung(vec3 p,vec3 r,float stufe){vec3 q=p-vec3(0.,1.9,-4.6);float b=dot(q,r),e=b*b-dot(q,q)+81.;vec3 d=e>0.?normalize(q+r*max(sqrt(e)-b,.01)):r;vec3 t=texture2DLodEXT(umg,rundbild(d),stufe).rgb;return t*t*${mU.toFixed(1)};}
float zufall(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`;
 /* Schwarzes Loch: Schatten, heller Rand, das über und unter dem Schatten sichtbare hintere Gas (Lichtablenkung) und die Scheibe davor; die Seite, die auf uns zukommt, ist heller */
 const HIMMEL=`vec3 himmel(vec3 o,vec3 d){vec4 n1=texture2DLodEXT(rau,vec2(atan(d.x,-d.z)*.45,d.y*.55),1.);vec4 n2=texture2DLodEXT(rau,d.xy*1.7+d.z*.6,0.);vec3 c=vec3(.020,.016,.040)+vec3(.075,.040,.120)*pow(n1.a,2.2)*n2.r+vec3(.13,.045,.018)*pow(max(-d.z,0.),6.)*n2.a*n1.r;
 vec2 g=vec2(atan(d.x,-d.z),d.y)*26.,z=floor(g);float h=zufall(z);if(h>.965){vec2 f=fract(g)-.5-(vec2(zufall(z+3.1),zufall(z+7.7))-.5)*.7;c+=vec3(1.,.42,.22)*exp(-dot(f,f)*900.)*(h-.96)*30.;}
 if(d.z<-.12){vec2 q=((o+d*((-60.-o.z)/d.z)).xy-vec2(0.,12.4))/5.7;q=mat2(.985,-.174,.174,.985)*q;float r=length(q);if(r<7.){float w=atan(q.y,q.x)/(2.*PI);
  float k=texture2DLodEXT(rau,vec2(w*2.+zeit*.004,r*.55),1.).r,hof=smoothstep(1.02,1.12,r)*exp(-(r-1.1)*3.6)*(.55+.45*smoothstep(-.4,.7,q.y/r));float dop=1.-.62*q.x/max(r,1.);
  c*=smoothstep(.97,1.03,r);c+=mix(vec3(1.,.36,.09),vec3(1.,.80,.50),exp(-(r-1.05)*3.))*hof*(.25+1.5*k*k)*1.9*dop;c+=vec3(1.,.86,.62)*exp(-pow((r-1.045)/.022,2.))*1.7*dop;
  vec2 e=vec2(q.x,(q.y+.07)*8.5);float s=length(e);if(q.y<-.07||r>1.03){float u=atan(e.y,e.x)/(2.*PI),m=texture2DLodEXT(rau,vec2(u*2.+zeit*.006,s*.30),0.).r,m2=texture2DLodEXT(rau,vec2(u*3.+zeit*.006,s*.95),0.).r,a=smoothstep(1.15,1.45,s)*(1.-smoothstep(2.4,4.8,s));
   vec3 f=mix(vec3(1.,.30,.06),vec3(1.,.84,.56),clamp(1.75-s*.55,0.,1.))*(.25+1.5*m*(.4+m2))*2.0*max(dop,.3);c=mix(c,f,a*clamp(.35+m*1.1,0.,1.));}
  c+=vec3(1.,.40,.13)*.07*exp(-(r-1.)*.8)*smoothstep(1.,1.1,r);}}
 return c;}
`;
 S.laVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;attribute vec4 wert;attribute vec2 art;uniform mat4 viewProjection;uniform float zeit;varying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vF;varying vec2 vA;\nvoid main(){vec3 p=position,n=normal;\n#ifdef DREH\nvec3 m=vec3(0.,1.72,-7.),a=art.y<.3?vec3(0.,1.,0.):art.y<.6?vec3(1.,0.,0.):normalize(vec3(.4,.3,1.));float w=zeit*(art.y<.3?.10:art.y<.6?-.13:.17),c=cos(w),s=sin(w);p-=m;p=p*c+cross(a,p)*s+a*dot(a,p)*(1.-c)+m;n=n*c+cross(a,n)*s+a*dot(a,n)*(1.-c);\n#endif\nvP=p;vN=n;vU=uv;vF=wert;vA=art;gl_Position=viewProjection*vec4(p,1.);}';
 /* Mauer mit Fugen und Goldadern, Pfeiler und Felsen, polierter Boden mit dem Himmel im Spiegel */
 S.raumPixelShader=HILFE+HIMMEL+`uniform sampler2D licht;
void main(){vec3 n=normalize(vN),v=normalize(vP-auge);vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 l=texture2D(licht,vU).rgb;l=l*l*${mR.toFixed(1)}+vec3(.055,.050,.075);float ent=distance(vP,auge),nah=1.-smoothstep(4.,14.,ent),r=vF.a;vec3 f=vF.rgb*vF.rgb;
 vec4 a=texture2D(rau,vP.zy*.23)*w.x+texture2D(rau,vP.xz*.23)*w.y+texture2D(rau,vP.xy*.23)*w.z,b=texture2D(rau,vP.zy*1.7)*w.x+texture2D(rau,vP.xz*1.7)*w.y+texture2D(rau,vP.xy*1.7)*w.z;
 vec3 m=normalize(n+vec3(b.g-.5,b.b-.5,a.g-.5)*(vA.y>.9?.035:.55));f*=1.35+(a.r-.5)*1.6+(b.r-.5)*.9*nah;
 if(vA.y>.6&&vA.y<.9){vec2 q=vec2(dot(vP,normalize(vec3(-n.z,.0001,n.x))),vP.y)/vec2(1.24,.62);if(abs(n.y)<.5){float z=floor(q.y);q.x+=.5*mod(z,2.)+.2*zufall(vec2(z,3.));vec2 k=abs(fract(q)-.5),e=fwidth(q)+.004;float fu=max(smoothstep(.5-.013-e.x,.5-.006,k.x),smoothstep(.5-.022-e.y,.5-.010,k.y));f*=(.72+.56*zufall(floor(q)+7.))*(1.-.72*fu);}}
 if(vA.y>.9){vec4 t=texture2D(rau,vP.xz*.09+a.ga*.08);f*=.7+.9*t.r;}
 float ad=abs(a.a+(b.a-.5)*.10-.5),br=fwidth(ad)+.0015,gold=(1.-smoothstep(.004,.004+br*1.4,ad))*smoothstep(.54,.64,texture2D(rau,vP.xz*.05+vP.y*.037+.31).r)*(vA.y>.9?.55:1.)*(1.-smoothstep(12.,26.,ent));
 float c=1.-clamp(-dot(m,v),0.,1.),F=.04+.96*c*c*c*c*c*(1.-r);vec3 s=reflect(v,m),sp=umgebung(vP,s,vA.y>.9?2.2:1.+r*7.);
 if(vA.y>.9&&s.z<-.01){vec3 h=vP+s*((-14.-vP.z)/s.z);float k=1.-smoothstep(3.1,3.35,length(h.xy-vec2(0.,4.75)));if(k>0.)sp=mix(sp,min(himmel(vP,s),vec3(3.)),k);}
 float zu=clamp(dot(l,vec3(.3,.5,.2))*4.,.15,1.);vec3 o=f*l+sp*F*(vA.y>.9?1.1:zu*.8);o=mix(o,vec3(.80,.50,.16)*(l*.55+sp*.55*zu),gold);
 float dunst=1.-exp(-max(ent-9.,0.)/70.);gl_FragColor=vec4(mix(o,vec3(.050,.034,.060),dunst*.55),1.);}`;
 S.bauPixelShader=HILFE+`uniform sampler2D licht;
void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;vec3 e=texture2D(licht,vU).rgb;e=e*e*${mB.toFixed(1)}+vec3(.045,.042,.055);vec3 f=vF.rgb*vF.rgb;float r=vF.a,m=vA.x;
 vec4 k=texture2D(rau,vP.xz*1.3+vP.y*.7);if(vA.y>.2){float g=texture2D(rau,vec2(vP.x*.5+vP.y*.2,dot(vP,vec3(.6,5.,3.)))).r;f*=.5+g;}
 r=clamp(r+(k.r-.5)*.25,.05,1.);vec3 f0=mix(vec3(.04),f,m);float c=1.-clamp(-dot(n,v),0.,1.);vec3 F=f0+(vec3(1.)-f0)*c*c*c*c*c*(1.-r)*.8;float zu=clamp(dot(e,vec3(.3,.5,.2))*4.,.18,1.);
 gl_FragColor=vec4(f*e*(1.-.6*m)+F*umgebung(vP,reflect(v,n),.5+r*6.5)*zu*(1.+m),1.);}`;
 /* Ringe der Zeitmaschine: bewegt, daher Licht gerechnet statt vorgerechnet (Kern grün, Fenster orange) */
 S.reifPixelShader=HILFE+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge),f=vF.rgb*vF.rgb;if(dot(n,v)>0.)n=-n;vec3 k=vec3(0.,1.72,-7.)-vP;float a=length(k);vec3 e=vec3(.30,1.,.45)*(.18+max(dot(n,k/a),0.))*.8/(a*a+.1)+vec3(1.,.52,.22)*(max(dot(n,normalize(vec3(0.,.5,-1.))),0.)*1.2+.12);gl_FragColor=vec4(f*(e*.5+umgebung(vP,reflect(v,n),2.2)*1.9),1.);}`;
 S.leuchtPixelShader=KOPF+`void main(){vec3 f=vF.rgb*vF.rgb*16.;float b=1.;vec3 n=normalize(vN),v=normalize(vP-auge);float d=abs(dot(n,v));
 if(vA.y>.9){f=mix(vec3(.10,.9,.35),vec3(2.4,3.6,2.4),d*d);b=1.7+.25*sin(zeit*.9);f=mix(f,vec3(4.2,.9,.45)*(.3+d*d),lern.w);if(lern.y>0.)b*=lern.z>0.?1.+1.6*exp(-lern.y*.35):1.-.7*exp(-lern.y*.18);}else if(vA.y>.4){float s=-vP.z-7.,an=smoothstep(0.,.06,lern.x*1.06-vF.a),w=lern.y-s;f=mix(f,vec3(3.6,.45,.22),lern.w);b=mix(.13,.42,an)+mix(.12,1.5,an)*pow(.5+.5*sin(s*1.05-zeit*.55+vP.x*.8+vF.g*4.),7.);b+=lern.y>0.?exp(-w*w*.5)*(lern.z>0.?3.:0.):0.;b*=smoothstep(31.,17.,s);if(lern.y>0.&&lern.z<0.)b*=.45+.55*smoothstep(0.,26.,lern.y);}else if(vA.y>.1)b=.92+.08*sin(zeit*2.3+vP.x*9.+vP.z*5.);
 gl_FragColor=vec4(f*b,1.);}`;
 S.schirmPixelShader=KOPF+`uniform sampler2D bild;void main(){vec3 c=pow(texture2D(bild,vU).rgb,vec3(2.2));float z=fract(vF.y*.5+zeit*.03+vF.z*.17);c*=1.+.25*smoothstep(.97,1.,z);vec2 u=vF.xy;float r=smoothstep(0.,.012,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));gl_FragColor=vec4((c*1.25+vec3(.003,.012,.007))*r,1.);}`;
 S.glasPixelShader=HILFE+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;float c=1.-clamp(-dot(n,v),0.,1.),f=.05+.95*c*c*c*c;vec3 s=umgebung(vP,reflect(v,n),1.);gl_FragColor=vec4(s*f*1.6+vec3(.02,.07,.04)*c,clamp(f*.9+.05,0.,.85));}`;
 S.himmelPixelShader=HILFE+HIMMEL+'void main(){gl_FragColor=vec4(himmel(auge,normalize(vP-auge)),1.);}';
 const stoffe=[],stoff=(name,tx,o={})=>{const m=new B.ShaderMaterial(name,szene,{vertex:'la',fragment:name},{attributes:['position','normal','uv','wert','art'],uniforms:['viewProjection','auge','zeit','lern'],samplers:Object.keys(tx),defines:o.def||[],needAlphaBlending:!!o.alpha});for(const k in tx)m.setTexture(k,tx[k]);m.backFaceCulling=false;if(o.alpha)m.alphaMode=B.Constants.ALPHA_COMBINE;stoffe.push(m);return m};
 /* ---------- Netze ---------- */
 const roh=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,netz=(name,P,N,U,W,A,I,m)=>{const g=new B.Mesh(name,szene),setze=(k,d,n)=>g.setVerticesBuffer(new B.VertexBuffer(maschine,d,k,false,false,n));setze('position',P,3);setze('normal',N,3);setze('uv',U,2);setze('wert',W,4);setze('art',A,2);g.setIndices(I);g.material=m;g.isPickable=false;g.alwaysSelectAsActiveMesh=true;g.freezeWorldMatrix();return g};
 const auspacken=(name,m)=>{const d=D.netze[name],n=d.n,p=new Uint16Array(roh(d.p)),q=new Int8Array(roh(d.q)),u=new Uint16Array(roh(d.u)),w=new Uint8Array(roh(d.w)),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),W=new Float32Array(n*4),A=new Float32Array(n*2);
  for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+p[i*3+k]/65535*(d.hi[k]-d.lo[k]);N[i*3+k]=q[i*3+k]/127}U[i*2]=u[i*2]/65535;U[i*2+1]=u[i*2+1]/65535;for(let k=0;k<4;k++)W[i*4+k]=w[i*6+k]/255;A[i*2]=w[i*6+4]/255;A[i*2+1]=w[i*6+5]/255}const I=new Uint32Array(roh(d.i));d.p=d.q=d.u=d.w=d.i='';return netz(name,P,N,U,W,A,I,m)};
 auspacken('bau',stoff('bau',{licht:tBau,umg:tUmg,rau:tRau}));auspacken('reif',stoff('reif',{umg:tUmg,rau:tRau},{def:['DREH']}));auspacken('leucht',stoff('leucht',{}));
 /* ---------- Schirme: eine Bildtafel, Ausschnitte [x,y,b,h]: 0 was dran ist, 1 Fächer, 2 sieben Tage, 3 Punktestand, 4 Zukunft des Weltalls, 5 Pultschild am Sockel mit dem gewählten Fach ----------
    0–3 stehen im vorgerechneten Raum, 4 und 5 kommen hier dazu, mit eigenem Rahmen. opt.pultschild:false lässt 5 weg */
 const SCHIRME=D.schirme.map(e=>e.map(p=>[...p])),dreiD=(a,b,f)=>a.map((x,k)=>x+b[k]*f);
 {const [a,b]=[SCHIRME[2],SCHIRME[3]],st=b[0].map((x,k)=>x-a[0][k]);SCHIRME.push(a.map(p=>dreiD(p,st,-1)));if(opt.pultschild!==false){const [y,z,hb,h,n]=PULTSCHILD;SCHIRME.push([[-hb,y,z],[hb,y,z],[hb,y+h*Math.cos(n),z-h*Math.sin(n)],[-hb,y+h*Math.cos(n),z-h*Math.sin(n)]])}}
 /* Rahmen: dunkle Platte hinter dem Schirm, schmale Goldleiste darum */
 {const P=[],N=[],W=[],I=[],ein=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},kr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const kasten3=(m,u,v,n,a,b,c,f)=>{for(const [x,y,z,q,t,s] of [[u,v,n,a,b,c],[v,u,n,b,a,c],[n,u,v,c,a,b]])for(const g of [1,-1]){const o=P.length/3;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(...m.map((e,k)=>e+g*(z===n&&x===u?n[k]*c:0)+(z===n&&x===u?u[k]*a*i+v[k]*b*j:x===v?g*u[k]*a+v[k]*b*i+n[k]*c*j:g*v[k]*b+u[k]*a*i+n[k]*c*j)));N.push(...(z===n&&x===u?n:x===v?u:v).map(e=>e*g));W.push(...f)}I.push(o,o+1,o+2,o,o+2,o+3)}};
  for(const e of SCHIRME.slice(4)){const u=e[1].map((x,k)=>x-e[0][k]),v=e[3].map((x,k)=>x-e[0][k]),b=Math.hypot(...u)/2,h=Math.hypot(...v)/2,U=ein(u),O=ein(v),n=kr(U,O),m=e[0].map((x,k)=>(x+e[2][k])/2),an=(x,y,z)=>m.map((q,k)=>q+U[k]*x+O[k]*y+n[k]*z),r_=e===SCHIRME[5]?.035:.07,g=[.85,.68,.40,.3],d=[.22,.235,.24,.45];
   kasten3(an(0,0,-.045),U,O,n,b+r_,h+r_,.035,d);for(const s of [1,-1]){kasten3(an(0,s*(h+r_*.6),-.002),U,O,n,b+r_,.010,.010,g);kasten3(an(s*(b+r_*.6),0,-.002),U,O,n,.010,h+r_,.010,g)}
   if(e!==SCHIRME[5])for(const s of [-.68,.68])kasten3([m[0]+U[0]*s-n[0]*.06,1.26,m[2]+U[2]*s-n[2]*.06],U,[0,1,0],n,.022,1.26,.022,d)}
  netz('rahmen',P,N,new Array(P.length/3*2).fill(0),W,new Array(P.length/3*2).fill(0),I,stoff('reif',{umg:tUmg,rau:tRau}))}
 const TAFEL=[[0,0,1272,800],[1284,0,764,776],[0,812,1016,616],[1032,812,1016,616],[0,1432,1016,616],[1032,1432,1016,300]],TW=2048,TH=2048,leinwand=document.createElement('canvas');leinwand.width=TW;leinwand.height=TH;const x=leinwand.getContext('2d');let bildTafel,zeilen=[];
 {const P=[],N=[],U=[],W=[],A=[],I=[];SCHIRME.forEach((e,i)=>{const o=P.length/3,[a,b,w,h]=TAFEL[i];e.forEach((p,k)=>{const u=k===1||k===2?1:0,v=k>1?1:0;P.push(...p);N.push(0,0,1);U.push((a+1+u*(w-2))/TW,1-(b+1+(1-v)*(h-2))/TH);W.push(u,v,i,0);A.push(0,0)});I.push(o,o+1,o+2,o,o+2,o+3)});
  bildTafel=new B.DynamicTexture('schirme',leinwand,szene,true,B.Texture.TRILINEAR_SAMPLINGMODE);bildTafel.anisotropicFilteringLevel=8;netz('schirme',P,N,U,W,A,I,stoff('schirm',{bild:bildTafel}))}
 const G='#7dffb0',GD='#58b486',O='#ffc766',HE='#eafff2';
 const schreib=(t,a,b,gr,f,o={})=>{x.font=(o.fett?'600 ':'')+gr+'px '+(o.serif?'Georgia,"Times New Roman",serif':'system-ui,sans-serif');x.fillStyle=f;x.textAlign=o.al||'left';x.textBaseline='alphabetic';t=String(t);if(o.max&&x.measureText(t).width>o.max){const Z=[...t];while(Z.length>1&&x.measureText(Z.join('')+'…').width>o.max)Z.pop();t=Z.join('')+'…'}x.fillText(t,a,b)};
 const kasten=(a,b,w,h,f,r=8)=>{x.fillStyle=f;x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h);x.fill()},mehr=(n,e,m)=>n+' '+(n===1?e:m),tagText=t=>t===0?'heute':t===1?'morgen':'in '+t+' Tagen';
 function tafelMalen(s){x.fillStyle='#04100a';x.fillRect(0,0,TW,TH);TAFEL.slice(0,SCHIRME.length).forEach(([a,b,w,h])=>{x.strokeStyle='#143f2a';x.lineWidth=2;x.strokeRect(a+16,b+16,w-32,h-32)});
  {const [a,b,w]=TAFEL[0];schreib('Was ist dran?',a+60,b+110,64,O,{serif:1});schreib(s.dran,a+60,b+330,210,HE,{fett:1,max:560});schreib(s.dran===1?'Frage wartet':'Fragen warten',a+64,b+395,40,G);
   schreib(!s.alle?'Noch keine Fragen. Tippe hier, um welche zu holen.':[mehr(s.neu,'neue Frage','neue Fragen'),mehr(s.wieder,'Wiederholung','Wiederholungen'),...(s.eil?[s.eil+' für die Prüfung']:[])].join(' · '),a+64,b+458,34,G,{max:w-130});
   kasten(a+60,b+580,w-120,140,s.dran?'#c08a30':'#1b3a29',14);schreib(s.dran?'Runde starten':s.alle?'Alles erledigt':'Fragen holen',a+w/2,b+672,64,s.dran?'#1a1206':G,{al:'center',fett:1})}
  {const [a,b,w]=TAFEL[1];schreib('Deine Fächer',a+44,b+96,48,O,{serif:1});zeilen=[];const L=s.faecher.slice(0,8);if(!L.length)schreib('Noch leer',a+44,b+180,36,G);L.forEach((f,i)=>{const y=b+128+i*77;zeilen.push([i,f.n]);if(f.an){kasten(a+24,y-2,w-48,68,'#0e2f1d',8);kasten(a+24,y-2,6,68,G,3)}const eil=f.pruef!=null;schreib((f.stern?'★ ':'')+f.n,a+44,y+38,34,f.alle?HE:GD,{max:eil?330:480});if(eil)schreib('Prüfung '+tagText(f.pruef),a+w-190,y+37,24,O,{al:'right'});schreib(f.alle?f.sitzt+' / '+f.alle:'leer',a+w-44,y+38,32,f.alle?G:GD,{al:'right'});kasten(a+44,y+50,w-88,8,'#12331f',4);if(f.sitzt)kasten(a+44,y+50,Math.max(8,(w-88)*f.sitzt/f.alle),8,G,4)})}
  {const [a,b,w,h]=TAFEL[2],m=Math.max(5,...s.woche.map(t=>t.n));schreib('Die nächsten sieben Tage',a+48,b+88,46,O,{serif:1});s.woche.forEach((t,i)=>{const c=a+48+(i+.5)*(w-96)/7,hh=t.n/m*270;kasten(c-38,b+h-120-hh,76,hh,i?GD:G,6);x.fillStyle='#1c4a33';x.fillRect(c-48,b+h-118,96,3);schreib(t.n||'',c,b+h-134-hh,34,HE,{al:'center'});schreib(i?t.w:'Heute',c,b+h-76,32,i?G:HE,{al:'center'});if(t.p.length)schreib(t.p.join(', '),c,b+h-40,24,O,{al:'center',max:126})});schreib('Fragen zum Wiederholen, darunter Prüfungen',a+48,b+126,26,GD)}
  {const [a,b,w]=TAFEL[3],leiste=(y,k,f)=>{kasten(a+48,y,w-96,18,'#12331f',9);if(k>0)kasten(a+48,y,Math.max(18,(w-96)*Math.min(1,k)),18,f,9)};schreib('Dein Punktestand',a+48,b+88,46,O,{serif:1});
   schreib('Level',a+48,b+176,40,G);schreib(s.level,a+48,b+300,130,HE,{fett:1});schreib(mehr(s.serie,'Tag','Tage')+' in Folge',a+w-48,b+300,44,HE,{al:'right'});leiste(b+330,s.xp,G);
   schreib('Heute',a+48,b+440,40,G);schreib(s.heute+' / '+s.ziel,a+w-48,b+440,64,s.heute>=s.ziel?O:HE,{al:'right',fett:1});leiste(b+468,s.heute/s.ziel,O);schreib('Antippen: Tagesziel ändern',a+48,b+550,28,GD)}
  if(SCHIRME[5]){const [a,b,w,h]=TAFEL[5],f=s.faecher.find(q=>q.an);if(f){schreib((f.stern?'★ ':'')+f.n,a+48,b+140,112,HE,{fett:1,max:f.alle?600:900});if(f.alle)schreib(f.sitzt+' / '+f.alle,a+w-48,b+136,84,O,{al:'right',fett:1});schreib(f.alle?'Runde starten':'Fragen holen',a+48,b+h-54,64,G);if(f.pruef!=null)schreib('Prüfung '+tagText(f.pruef),a+w-48,b+h-54,48,O,{al:'right'})}}
  /* gleiche Abstände, die Zeiten selbst wachsen um Zehnerpotenzen: deshalb steht der Abstand dabei */
  {const [a,b,w,h]=TAFEL[4];schreib('Die Zukunft des Weltalls',a+48,b+88,46,O,{serif:1});schreib('Jeder Schritt dauert viel länger als der davor.',a+48,b+126,26,GD);const L=[['heute','Das Weltall ist 13,8 Milliarden Jahre alt.',G],['in etwa 5 Milliarden Jahren','Die Sonne wird zum Roten Riesen.','#ff8a4a'],['in etwa 100 Billionen Jahren','Die letzten Sterne erlöschen.','#c2452c'],['in 10⁶⁷ bis 10¹⁰⁰ Jahren','Auch die schwarzen Löcher zerstrahlen.','#b9a4ff']];x.fillStyle=GD;x.fillRect(a+66,b+186,4,h-256);L.forEach(([t,u,f],i)=>{const y=b+190+i*106;x.fillStyle=f;x.beginPath();x.arc(a+68,y,i===1?17:12,0,7);x.fill();schreib(t,a+110,y+2,34,HE,{fett:1,max:w-160});schreib(u,a+110,y+42,30,G,{max:w-160})})}
  bildTafel.update(true)}
 auspacken('raum',stoff('raum',{licht:tRaum,umg:tUmg,rau:tRau}));
 {const e=120,P=[];for(let i=0;i<8;i++)P.push(i&1?e:-e,i&2?e:-e,i&4?e:-e);const n=8,I=[0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5];netz('himmel',P,new Array(n*3).fill(0),new Array(n*2).fill(0),new Array(n*4).fill(0),new Array(n*2).fill(0),I,stoff('himmel',{umg:tUmg,rau:tRau}))}
 auspacken('glas',stoff('glas',{umg:tUmg,rau:tRau},{alpha:1}));
 /* ---------- Nachbearbeitung: Glühen, Filmkurve, dunkler Rand ---------- */
 const nach=new B.DefaultRenderingPipeline('nach',true,szene,[kam]);nach.samples=Math.min(4,maschine.getCaps().maxMSAASamples||1);nach.bloomEnabled=true;nach.bloomThreshold=.8;nach.bloomWeight=.34;nach.bloomKernel=56;nach.bloomScale=.35;nach.imageProcessingEnabled=true;const ip=nach.imageProcessing;ip.toneMappingEnabled=true;ip.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;ip.exposure=LABOR_LICHT;ip.contrast=1.08;ip.vignetteEnabled=true;ip.vignetteWeight=1.6;ip.vignetteColor=new B.Color4(0,0,0,0);ip.vignetteBlendMode=B.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
 /* ---------- Blick und Gehen ---------- */
 const lern=new B.Vector4(0,0,1,0),H={maschine,szene,kam,lern,welleAn:0,sturm:0,anteil:0,ort:null,w:0,n:0,gang:null,zeit:0,bilder:0,schaerfe:0,wach:performance.now(),bereit:false,stand:null},P=V(0,0,0),winkel=o=>{const a=o.z[0]-o.p[0],y=o.z[1]-o.p[1],z=o.z[2]-o.p[2];return[Math.atan2(a,-z),Math.atan2(y,Math.hypot(a,z))]},GMAX=Math.PI/3;
 H.anteilSetzen=st=>{H.anteil=st.alle?Math.max(.1,st.sitzt/st.alle):.1};
 H.zeigen=st=>{H.stand=st;H.anteilSetzen(st);tafelMalen(st);H.wach=performance.now()};
 /* Antwort: Welle läuft in 2,4 s die Fäden entlang (richtig hell, falsch werden sie kurz dunkel) */
 H.antwort=ok=>{H.welleAn=.001;lern.z=ok?1:-1;H.wach=performance.now()};
 const hoch=()=>canvas.clientHeight>canvas.clientWidth*1.15,stand=o=>hoch()&&o.hp?{p:o.hp,z:o.hz}:o;
 H.gehe=(name,sofort)=>{if(!LABOR_ORTE[name])return;const o=stand(LABOR_ORTE[name]);H.wach=performance.now();const[w,n]=winkel(o);if(sofort||ruhig){P.set(...o.p);H.w=w;H.n=n;H.gang=null}else{let d=(w-H.w)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const a=P.clone(),b=V(...o.p),l=b.subtract(a),L=Math.max(l.length(),.001);
   /* Bogen um die Zeitmaschine (Mitte 0/-7), wenn der gerade Weg näher als 2,2 m vorbeiführt */const t=klemm(((0-a.x)*l.x+(-7-a.z)*l.z)/(L*L),0,1),qx=a.x+l.x*t,qz=a.z+l.z*t+7,q=Math.hypot(qx,qz),aus=t>.05&&t<.95&&q<2.2?(2.2-q)/Math.max(.3,4*t*(1-t)):0;H.gang={t:0,a,b,ax:q>.05?qx/q*aus:0,az:q>.05?qz/q*aus:aus,w:H.w,dw:d,n:H.n,dn:n-H.n,d:klemm(L/2.2+.6,.9,3.8)}}H.ort=name;if(opt.beiOrt)opt.beiOrt(name)};
 /* Das iPad meldet das Drehen, bevor die Seite ihre neue Größe hat: danach mehrmals nachmessen, sonst bleibt das Bild verzerrt (wie bildPasst im Raumschiff) */
 let massB=0,massH=0;const passt=()=>{const b=canvas.clientWidth,h=canvas.clientHeight;if(!b||!h||b===massB&&h===massH)return;const war=massH>massB*1.15;groesse();H.wach=performance.now();if(H.ort&&!H.gang&&war!==hoch())H.gehe(H.ort,true)},nachMessen=()=>{passt();for(const t of [100,300,600,1200])setTimeout(passt,t)},beobachter=window.ResizeObserver?new ResizeObserver(passt):null;if(beobachter)beobachter.observe(canvas);
 const stufen=[2,1.6,1.25,1,.8],groesse=()=>{const d=Math.min(devicePixelRatio||1,stufen[H.schaerfe]);maschine.setHardwareScalingLevel(1/d);maschine.resize();massB=canvas.clientWidth;massH=canvas.clientHeight;const a=canvas.clientWidth/Math.max(1,canvas.clientHeight);kam.fov=klemm(2*Math.atan(Math.tan(41*Math.PI/180)/a),.87,1.25)};
 /* Antippen: Strahl gegen die vier Schirme; weit weg geht man erst hin */
 H.treffer=(px,py)=>{const a=canvas.clientWidth/canvas.clientHeight,ty=Math.tan(kam.fov/2),sx=(px/canvas.clientWidth*2-1)*ty*a,sy=(1-py/canvas.clientHeight*2)*ty,cn=Math.cos(H.n),sn=Math.sin(H.n),cw=Math.cos(H.w),sw=Math.sin(H.w),d=V(sw*cn+cw*sx-sw*sn*sy,sn+cn*sy,-cw*cn+sw*sx+cw*sn*sy);let best=null;
  SCHIRME.forEach((e,i)=>{const o=V(...e[0]),u=V(...e[1]).subtract(o),v=V(...e[3]).subtract(o),n=B.Vector3.Cross(u,v),k=B.Vector3.Dot(n,d);if(k>=0)return;const t=B.Vector3.Dot(n,o.subtract(P))/k;if(t<=0||best&&t>best.t)return;const q=P.add(d.scale(t)).subtract(o),f=B.Vector3.Dot(q,u)/u.lengthSquared(),g=B.Vector3.Dot(q,v)/v.lengthSquared();if(f>=0&&f<=1&&g>=0&&g<=1)best={t,i,u:f,v:1-g}});
  if(!best){/* Zeitmaschine: Kugel um den Kern */const m=V(0,1.72,-7).subtract(P),l=d.normalizeToNew(),t=B.Vector3.Dot(m,l);return t>0&&B.Vector3.DistanceSquared(m,l.scale(t))<1?{i:'maschine'}:null}
  if(best.i===1){/* Höhe einer Zeile im Fenster in Bildpunkten */best.zeile=1.32*77/TAFEL[1][3]/best.t/(2*ty)*canvas.clientHeight;const z=Math.floor((best.v*TAFEL[1][3]-128)/77),f=zeilen.find(q=>q[0]===z);if(f)best.fach=f[1]}return best};
 const zeiger=new Map();let weit=0;canvas.addEventListener('pointerdown',e=>{if(!zeiger.size)weit=0;zeiger.set(e.pointerId,[e.clientX,e.clientY]);if(zeiger.size>1)weit=99;try{canvas.setPointerCapture(e.pointerId)}catch(_){}H.wach=performance.now()});
 canvas.addEventListener('pointermove',e=>{const z=zeiger.get(e.pointerId);if(!z)return;const k=kam.fov/canvas.clientHeight*(e.pointerType==='touch'?1.25:1)/zeiger.size;weit+=Math.hypot(e.clientX-z[0],e.clientY-z[1]);if(!H.gang){H.w-=(e.clientX-z[0])*k;H.n=klemm(H.n+(e.clientY-z[1])*k,-GMAX,GMAX)}z[0]=e.clientX;z[1]=e.clientY;H.wach=performance.now()});
 canvas.addEventListener('pointerup',e=>{if(zeiger.has(e.pointerId)&&weit<(e.pointerType==='touch'?14:6)&&!H.gang&&opt.beiKlick)opt.beiKlick(H.treffer(e.clientX,e.clientY))});for(const t of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,e=>zeiger.delete(e.pointerId));
 const taste=e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(!k||H.gang)return;H.w+=k[0];H.n=klemm(H.n+k[1],-GMAX,GMAX);H.wach=performance.now();e.preventDefault()};if(opt.tasten!==false)addEventListener('keydown',taste);addEventListener('resize',nachMessen);
 /* ---------- Takt: Bewegung 60, sonst 20, nach 30 s Ruhe 10, ohne Fokus 5, verdeckt 0 Bilder je Sekunde ---------- */
 let letzt=0,mess=[];H.soll=()=>{const j=performance.now(),s=document.hidden?0:H.gang||H.welleAn||zeiger.size||j-H.wach<600?60:maus&&!document.hasFocus()?5:ruhig?2:j-H.wach<30000?20:10;return opt.grenze?Math.min(s,opt.grenze(s)):s};
 H.bild=dt=>{if(!ruhig)H.zeit+=dt;const zieh=(a,b)=>Math.abs(b-a)<.002?b:a+(b-a)*Math.min(1,dt*1.6);lern.x=ruhig?H.anteil:zieh(lern.x,H.anteil);lern.w=ruhig?H.sturm:zieh(lern.w,H.sturm);if(H.welleAn){H.welleAn+=dt/2.4;if(H.welleAn>=1)H.welleAn=0}lern.y=ruhig?0:H.welleAn*30;const g=H.gang;if(g){g.t=Math.min(1,g.t+dt/g.d);const k=g.t*g.t*(3-2*g.t),b=4*k*(1-k);B.Vector3.LerpToRef(g.a,g.b,k,P);P.x+=g.ax*b;P.z+=g.az*b;H.w=g.w+g.dw*k;H.n=g.n+g.dn*k;if(g.t>=1)H.gang=null}
  kam.position.copyFrom(P);const c=Math.cos(H.n);kam.setTarget(V(P.x+Math.sin(H.w)*c,P.y+Math.sin(H.n),P.z-Math.cos(H.w)*c));for(const m of stoffe){m.setVector3('auge',P);m.setFloat('zeit',H.zeit);m.setVector4('lern',lern)}szene.render();H.bilder++};
 H.takt=()=>{const j=performance.now(),s=H.soll();if(!s||j-letzt<1000/s-4)return;const dt=Math.min(.1,(j-letzt)/1000);
  if(s>=30&&j-letzt<200){mess.push(j-letzt);if(mess.length>=45){mess.sort((a,b)=>a-b);if(mess[22]>1440/s&&H.schaerfe<stufen.length-1){H.schaerfe++;groesse()}mess=[]}}letzt=j;H.bild(dt)};
 H.hell=f=>{ip.exposure=LABOR_LICHT*f;H.wach=performance.now()};H.schirme=SCHIRME;
 H.P=P;groesse();lern.x=H.anteil;H.gehe(LABOR_ORTE[opt.ort]?opt.ort:'ueberblick',true);
 H.fertig=Promise.all(warten).then(()=>szene.whenReadyAsync()).then(()=>{H.bereit=true;if(!opt.selbst)maschine.runRenderLoop(H.takt);return H});
 H.ende=()=>{removeEventListener('keydown',taste);removeEventListener('resize',nachMessen);if(beobachter)beobachter.disconnect();maschine.stopRenderLoop();szene.dispose();maschine.dispose()};return H}
