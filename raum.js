/* LearningSpace – 3D-Ansicht mit Babylon.js (Teil 1): Grundlagen, Texturen, Licht, Sternhimmel.
   Braucht babylon.js und sterne4d.js. Lernlogik in lernraum.html, Cockpit in cockpit.js, Inseln/Kamera in welt.js. */
'use strict';
const BB=BABYLON,v3=(x=0,y=0,z=0)=>new BB.Vector3(x,y,z),TAU=Math.PI*2,rad=d=>d*Math.PI/180;
const klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),glatt=(a,b,x)=>{const t=klemm((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const lin=h=>new BB.Color3((h>>16&255)/255,(h>>8&255)/255,(h&255)/255).toLinearSpace();
const WELT={inseln:new Map(),huegel:new Map(),kristalle:new Map(),klick:[],aktiv:null,effekte:[]};
const maschine=new BB.Engine($('c'),false,{stencil:true,powerPreference:'high-performance',audioEngine:false},false);
/* Ältere Grafikchips (iPad von 2014): Babylon.js prüft nur EXT_color_buffer_float und lässt sonst Belichtung und Filmkurve weg. Halbe Genauigkeit können sie meist trotzdem; hier nachgemessen, mit und ohne Kantenglättung.
   HDR = false: Lichtschächte und Glühen bleiben aus, sie würden sonst grellweiß (Labor und Höhle: filmkurve.js) */
const HDR=(()=>{const c=maschine.getCaps();if(c.textureHalfFloatRender)return true;const g=maschine._gl;if(maschine.webGLVersion<2||!g.getExtension('EXT_color_buffer_half_float'))return false;
 const f=g.createFramebuffer(),t=g.createTexture(),r=g.createRenderbuffer(),ganz=()=>g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA16F,4,4);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);let ok=ganz();
 g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,Math.min(4,c.maxMSAASamples||1),g.RGBA16F,4,4);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,r);ok=ok&&ganz();
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);g.bindRenderbuffer(g.RENDERBUFFER,null);g.deleteFramebuffer(f);g.deleteTexture(t);g.deleteRenderbuffer(r);while(g.getError())ok=false;maschine.wipeCaches(true);if(ok)c.textureHalfFloatRender=true;return ok})();
const szene=new BB.Scene(maschine);szene.useRightHandedSystem=true;szene.clearColor=new BB.Color4(0,0,0,1);szene.skipPointerMovePicking=true;szene.autoClear=true;
szene.ambientColor=new BB.Color3(0,0,0);
const kam=new BB.TargetCamera('kam',v3(0,2,5),szene);kam.minZ=.08;kam.maxZ=1500;kam.fov=rad(50);
const S3=BB.Effect.ShadersStore;

/* ---------- Texturen: alles gerechnet, keine Bilddateien ---------- */
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function rohTextur(d,n,m=n,gamma=true){const t=BB.RawTexture.CreateRGBATexture(d,n,m,szene,true,false,BB.Texture.TRILINEAR_SAMPLINGMODE);t.gammaSpace=gamma;t.wrapU=t.wrapV=BB.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=16;return t}
/* Texturen sofort als leere Hüllen, Inhalt kommt aus stoffe.js nach */
const STOFF={},STOFFWARTE=[];
function stoffe(n){if(STOFF[n])return STOFF[n];const N=1024,k=/nuss|furnier|stein/.test(n)?N:512,h=g=>rohTextur(null,k,k,g),o=STOFF[n]={farbe:h(true),normal:h(false),orm:h(false)};
 STOFFWARTE.push(STOFFLADER[n].then(d=>{o.farbe.update(d.F);o.normal.update(d.N);o.orm.update(d.O)}));return o}

/* ---------- Raumlicht: indirektes Licht aus Lichtvouten, Deckenscheibe, Bildschirmen ---------- */
/* Flächen- und Linienlichter, die eine normale Lichtquelle nicht kann, rechnet dieser Zusatz in jedes Cockpit-Material ein. Koordinaten: Cockpit. */
const LICHT={pos:v3(),c:1,s:0,an:0,puls:0,t:0,schirme:[],
 warm:[1.0,.56,.24],kalt:[.26,.5,1.0],decke:[1.0,.86,.70]};
const LICHT_GLSL=`
uniform vec4 rlOrt;uniform vec4 rlDreh;uniform vec4 rlS0;uniform vec4 rlS1;uniform vec4 rlS2;uniform vec3 rlF0;uniform vec3 rlF1;uniform vec3 rlF2;uniform vec3 rlWarm;uniform vec3 rlKalt;uniform vec3 rlDecke;`;
const LICHT_FN=`
vec3 rlLokal(vec3 w){vec3 d=w-rlOrt.xyz;return vec3(d.x*rlDreh.x-d.z*rlDreh.y,d.y,d.x*rlDreh.y+d.z*rlDreh.x);}
vec3 rlRicht(vec3 d){return vec3(d.x*rlDreh.x-d.z*rlDreh.y,d.y,d.x*rlDreh.y+d.z*rlDreh.x);}
float rlRing(vec3 p,vec3 n,vec3 q,float weich){vec3 L=q-p;float l2=dot(L,L);return max(dot(n,L),0.)/(l2+weich);}
vec3 rlSchirm(vec3 p,vec3 n,vec4 s,vec3 f){vec3 L=s.xyz-p;float l2=dot(L,L);float d=sqrt(l2);return f*max(dot(n,L)/d*.8+.2,0.)*s.w/(l2+.45);}
vec3 raumlicht(vec3 p,vec3 n){
 float r=length(p.xz);vec2 d=p.xz/max(r,.001);float vorn=-d.y;
 float wand=1.-smoothstep(.44,.56,vorn);
 float weit=mix(.62,1.-.75*smoothstep(-.3,1.1,vorn),smoothstep(1.5,5.,r));float wandO=mix(wand,weit,smoothstep(3.9,4.35,p.y));
 vec3 e=vec3(0.);
 /* Wandvoute: Lichtlinie hinter der Brüstung, strahlt nach oben */
 e+=rlWarm*3.4*wandO*rlRing(p,n,vec3(d.x*5.36,1.08,d.y*5.36),.10)*smoothstep(1.0,1.2,p.y);
 /* Sockelvoute: strahlt auf den Boden */
 e+=rlWarm*.5*wand*rlRing(p,n,vec3(d.x*5.62,.16,d.y*5.62),.02)*(1.-smoothstep(.16,.5,p.y));
 /* Fensterbank: kühles Licht nach unten auf den Boden */
 e+=rlKalt*.42*(1.-wand)*rlRing(p,n,vec3(d.x*5.62,.62,d.y*5.62),.05)*(1.-smoothstep(.55,.75,p.y));
 /* Deckenvoute: strahlt in die Kuppel */
 e+=rlDecke*1.5*rlRing(p,n,vec3(d.x*3.02,4.66,d.y*3.02),.06)*smoothstep(4.5,4.8,p.y);
 e+=rlKalt*.55*rlRing(p,n,vec3(d.x*5.25,4.36,d.y*5.25),.05)*smoothstep(4.28,4.42,p.y);
 /* Deckenscheibe: große weiche Fläche von oben */
 vec3 q=vec3(d.x*min(r,1.3),4.72,d.y*min(r,1.3))-p;float l2=dot(q,q);
 e+=rlDecke*4.3*max(dot(n,q)/sqrt(l2)*.86+.14,0.)*max(q.y/sqrt(l2),0.)/(l2+1.6)*step(p.y,4.72);
 /* Kante unter dem Podest */
 vec2 z=p.xz-vec2(0.,1.1);float a=length(z);vec2 u=z/max(a,.001);
 e+=rlWarm*.34*rlRing(p,n,vec3(u.x*2.08,.09,1.1+u.y*2.08),.015)*(1.-smoothstep(.09,.13,p.y))*smoothstep(2.0,2.1,a);
 /* Bildschirme färben ihre Umgebung */
 e+=rlSchirm(p,n,rlS0,rlF0)+rlSchirm(p,n,rlS1,rlF1)+rlSchirm(p,n,rlS2,rlF2);
 /* Grundhelligkeit aus Mehrfachreflexion */
 e+=(rlDecke*.15+rlWarm*.07)*(.72+.28*n.y);
 /* weiches Fülllicht von hinten oben (Wandreflexion hinter dem Betrachter) */
 vec3 z2=vec3(-1.6,3.5,4.9)-p;float zl=dot(z2,z2);e+=rlDecke*3.4*max(dot(n,z2)/sqrt(zl)*.8+.2,0.)/(zl+4.);
 return e*rlOrt.w;}`;
const LICHT_NAMEN=['rlOrt','rlDreh','rlS0','rlS1','rlS2','rlF0','rlF1','rlF2','rlWarm','rlKalt','rlDecke'];
function lichtWerte(set4,set3){const L=LICHT,s=L.schirme;set4('rlOrt',L.pos.x,L.pos.y,L.pos.z,L.an);set4('rlDreh',L.c,L.s,L.t,L.puls);
 for(let i=0;i<3;i++){const q=s[i]||{p:[0,0,0],f:[0,0,0],k:0};set4('rlS'+i,q.p[0],q.p[1],q.p[2],q.k);set3('rlF'+i,...q.f)}
 const w=L.warm.map((x,i)=>mix(x,L.kalt[i]*1.6,L.puls*.8));set3('rlWarm',...w);set3('rlKalt',...L.kalt.map(x=>x*(1+L.puls*2)));set3('rlDecke',...L.decke)}
class Raumlicht extends BB.MaterialPluginBase{
 constructor(m){super(m,'Raumlicht',200,{RAUMLICHT:false});this._enable(true)}
 getClassName(){return 'Raumlicht'}
 isCompatible(){return true}
 prepareDefines(d){d.RAUMLICHT=true}
 getUniforms(){const v=LICHT_NAMEN.map(n=>/rl(Ort|Dreh|S\d)/.test(n)?{name:n,size:4,type:'vec4'}:{name:n,size:3,type:'vec3'});return {ubo:v,fragment:v.map(u=>'uniform '+u.type+' '+u.name+';').join('\n')}}
 bindForSubMesh(u){lichtWerte((n,a,b,c,d)=>u.updateFloat4(n,a,b,c,d),(n,a,b,c)=>u.updateFloat3(n,a,b,c))}
 getCustomCode(t){return t!=='fragment'?null:{CUSTOM_FRAGMENT_DEFINITIONS:LICHT_FN,
  CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR:'{vec3 rn=normalW;if(dot(rn,viewDirectionW)<0.)rn=-rn;finalColor.rgb+=(surfaceAlbedo+reflectivityOut.colorReflectanceF0*.42)*raumlicht(rlLokal(vPositionW),rlRicht(rn));}'}}}
/* PBR-Material für das Cockpit */
const MATS=[];
/* Platzhalter für die Umgebungsspiegelung (schwarzer Würfel): die Materialien werden so von Anfang an in ihrer endgültigen Form übersetzt, nicht zweimal */
const LEERWUERFEL=(()=>{const t=new BB.RawCubeTexture(szene,Array.from({length:6},()=>new Uint16Array(64)),4,BB.Constants.TEXTUREFORMAT_RGBA,BB.Constants.TEXTURETYPE_HALF_FLOAT,true,false,BB.Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);const h=new BB.BaseTexture(szene,true,false);h._texture=t.getInternalTexture();h.isCube=true;h.coordinatesMode=BB.Constants.TEXTURE_CUBIC_MODE;h.gammaSpace=false;h._texture._sphericalPolynomial=new BB.SphericalPolynomial();return h})();
function pbr(name,o={}){const m=new BB.PBRMaterial(name,szene);m.albedoColor=o.farbe!=null?lin(o.farbe):BB.Color3.White();m.metallic=o.met!=null?o.met:0;m.roughness=o.rau!=null?o.rau:.6;m.backFaceCulling=false;m.twoSidedLighting=true;m.maxSimultaneousLights=2;
 if(o.stoff){const s=stoffe(o.stoff),k=o.kachel||[1,1],kl=(t,g)=>{const c=t.clone();c.uScale=k[0];c.vScale=k[1];if(o.dreh)c.wAng=o.dreh;c.anisotropicFilteringLevel=16;c.gammaSpace=g;return c};
  m.albedoTexture=kl(s.farbe,true);m.bumpTexture=kl(s.normal,false);m.bumpTexture.level=o.relief!=null?o.relief:1;m.metallicTexture=kl(s.orm,false);m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=true;m.metallic=o.met!=null?o.met:1;m.roughness=o.rau!=null?o.rau:1}
 if(o.lack){m.clearCoat.isEnabled=true;m.clearCoat.intensity=o.lack;m.clearCoat.roughness=o.lackRau||.12}
 if(o.samt){m.sheen.isEnabled=true;m.sheen.intensity=o.samt;m.sheen.roughness=.5}
 m.environmentIntensity=o.umg!=null?o.umg:1;m.rlUmgebung=true;m.reflectionTexture=LEERWUERFEL;
 if(o.licht!==false)m.raumlicht=new Raumlicht(m);MATS.push(m);return m}
function leucht(name,f,k=1){const m=new BB.PBRMaterial(name,szene);m.unlit=true;m.albedoColor=lin(f).scale(k);m.backFaceCulling=false;m.basis=lin(f);m.staerke=k;return m}

/* ---------- Shader: Bilder (Schilder, Anzeigen), Punkte, Sterne, Himmel ---------- */
S3.bildVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec2 vU;void main(){vU=uv;gl_Position=viewProjection*world*vec4(position,1.);}';
S3.bildFragmentShader='precision highp float;varying vec2 vU;uniform sampler2D bild;uniform float hell;uniform float deck;void main(){vec4 c=texture2D(bild,vU);if(c.a<.004)discard;gl_FragColor=vec4(pow(max(c.rgb,0.),vec3(2.2))*hell,c.a*deck);}';
function bildMat(tex,hell=1){const m=new BB.ShaderMaterial('bild',szene,'bild',{attributes:['position','uv'],uniforms:['world','viewProjection','hell','deck'],samplers:['bild'],needAlphaBlending:true});m.setTexture('bild',tex);m.setFloat('hell',hell);m.setFloat('deck',1);m.backFaceCulling=false;m.disableDepthWrite=true;return m}
function leinwand(w,h){const t=new BB.DynamicTexture('leinwand',{width:w,height:h},szene,true);t.hasAlpha=true;t.anisotropicFilteringLevel=16;t.wrapU=t.wrapV=BB.Texture.CLAMP_ADDRESSMODE;return t}

/* Funken: v=Geschwindigkeit, Schwerkraft im Shader */
S3.funkenVertexShader='precision highp float;attribute vec3 position;uniform mat4 view;uniform mat4 projection;uniform vec3 ort;uniform float a;uniform float px;uniform float gr;varying float vA;void main(){vec3 p=ort+position*a-vec3(0.,2.5*a*a,0.);vec4 q=view*vec4(p,1.);gl_Position=projection*q;gl_PointSize=clamp(gr*px/max(.2,-q.z),1.5,60.);vA=1.-a/1.1;}';
S3.funkenFragmentShader='precision highp float;varying float vA;uniform vec3 farbe;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(farbe*(exp(-r*5.)*3.+exp(-r*1.5)*.35)*max(vA,0.),1.);}';

/* Sterne: Yale Bright Star Catalogue bis 6,0 mag (sterne4d.js). Farben wie in 4Deep Version 96 (Enterprise-Kulisse):
   bis 3,0 mag annähernd visuelle Spektralfarbe (Beteigeuze/Aldebaran orange, Rigel blauweiß), schwächere blass. */
/* Helligkeit vA etwas höher als dort (Wunsch des Nutzers, dort 1.2-m*.12, .45 bis 1). Farbe und Lichtabfall genau wie bei Apollo 13 in 4Deep (sternPunkteBauen): dort geht der Wert unverändert ins Bild. Hier rechnet die Bildkette linear und mit Tonwertkurve (KHR Neutral, Belichtung 1,08 in welt.js),
   deshalb rechnet der Shader beides vorher heraus; sonst wirkt derselbe Faktor deutlich bunter. */
const STERNFARBE=1.2;
function kFarbe(K,mag){const t=K/100;let r=t<=66?255:329.7*Math.pow(t-60,-.1332),g=t<=66?99.47*Math.log(t)-161.1:288.1*Math.pow(t-60,-.0755),b=t>=66?255:t<=19?0:138.5*Math.log(t-10)-305;
 const c=[r,g,b].map(v=>klemm(v,0,255)/255),m=Math.max(...c);
 if(mag<=3){const k=Math.min(1,(mag<=1.5?1:1-(mag-1.5)/1.5*.4)*STERNFARBE);return c.map(v=>{const s=Math.pow(v/m,1+1.2*Math.max(1,STERNFARBE));return(.45+.55*v/m)*(1-k)+(.06+.94*s)*k})}
 return c.map(v=>.45+.55*v/m)}
/* Himmel so gedreht, dass vom Kommandosessel aus der Orion zwischen den Inseln steht (Mitte: Gürtel, Norden 20° geneigt). Orientierung echt, nicht gespiegelt. */
const HIMMEL={ra:84,de:-1.2,hoch:1.5,roll:20};
const aeq=(ra,de)=>{const a=rad(ra),d=rad(de);return v3(Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d))};
HIMMEL.basis=(()=>{const f=aeq(HIMMEL.ra,HIMMEL.de),n=v3(0,0,1),o=n.subtract(f.scale(BB.Vector3.Dot(n,f))).normalize(),r=BB.Vector3.Cross(f,o),c=Math.cos(rad(HIMMEL.roll)),s=Math.sin(rad(HIMMEL.roll));
 /* gegen den Uhrzeigersinn rollen, dann um hoch° anheben */
 const X=r.scale(c).add(o.scale(-s)),Y=r.scale(s).add(o.scale(c)),h=rad(HIMMEL.hoch),F=f.scale(Math.cos(h)).add(Y.scale(-Math.sin(h))),O=Y.scale(Math.cos(h)).add(f.scale(Math.sin(h)));return {X,Y:O,F}})();
const zuRaum=e=>{const b=HIMMEL.basis;return [BB.Vector3.Dot(e,b.X),BB.Vector3.Dot(e,b.Y),-BB.Vector3.Dot(e,b.F)]};
S3.sterneVertexShader='precision highp float;attribute vec3 position;attribute float mag;attribute vec3 farbe;uniform mat4 view;uniform mat4 projection;uniform float pr;uniform vec2 dreh;varying vec3 vF;varying float vA;void main(){vec3 q=vec3(position.x*dreh.x+position.z*dreh.y,position.y,-position.x*dreh.y+position.z*dreh.x);vec3 d=mat3(view)*q;vec4 p=projection*vec4(d,1.);p.z=p.w*.99999;gl_Position=p;'+
 'float m=clamp(mag,-1.5,6.);gl_PointSize=pr*(2.3+max(0.,4.8-m)*1.45);vA=clamp(1.27-m*.105,.66,1.08);vF=farbe;}';
S3.sterneFragmentShader='precision highp float;varying vec3 vF;varying float vA;uniform float hell;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;float a=exp(-r*4.5)+exp(-r*1.2)*.12;vec3 c=pow(vF*a*vA,vec3(2.2));float m=min(c.r,min(c.g,c.b));c+=(m<.04?.4*sqrt(m):m+.04)-m;gl_FragColor=vec4(c*hell/1.08,1.);}';
const STERNE=(()=>{const q=STERNE4D.d,n=STERNE4D.n,P=new Float32Array(n*3),M=new Float32Array(n),C=new Float32Array(n*3),I=new Uint32Array(n);
 for(let i=0;i<n;i++){const mag=q[i*4+2]/100;P.set(zuRaum(aeq(q[i*4]/100,q[i*4+1]/100)),i*3);M[i]=mag;C.set(kFarbe(q[i*4+3]*10,mag),i*3);I[i]=i}
 const m=new BB.Mesh('sterne',szene);m.setVerticesData('position',P);m.setVerticesData('mag',M,false,1);m.setVerticesData('farbe',C,false,3);m.setIndices(I);
 const t=new BB.ShaderMaterial('sterne',szene,'sterne',{attributes:['position','mag','farbe'],uniforms:['view','projection','pr','hell','dreh'],needAlphaBlending:true});
 t.pointsCloud=true;t.alphaMode=BB.Engine.ALPHA_ONEONE;t.disableDepthWrite=true;t.backFaceCulling=false;t.setFloat('hell',1);t.setFloat('pr',1);t.setVector2('dreh',new BB.Vector2(1,0));
 m.material=t;m.alwaysSelectAsActiveMesh=true;m.isPickable=false;m.alphaIndex=1;return {m,t,n}})();
/* Himmelsgrund: Milchstraße an der echten Stelle (galaktische Koordinaten), Orionnebel, Barnards Bogen, Plejaden */
/* Teuer (gut 30 Rauschwerte je Bildpunkt), darum nur einmal gerechnet: kurz nach dem Startbild wird er in einen Würfel gegossen (himmelGiessen), danach kostet er einen Texturzugriff.
   Zweiter Würfel ohne die Nebel (nebel=0) für den Sternenflug, erst beim ersten Flug. Gespeichert als Wurzel mit feinem Rauschen gegen Stufen, 8 Bit reichen so. */
const HIMMEL_GLSL=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+1.7;a*=.5;}return s;}
vec3 aq(float ra,float de){ra=radians(ra);de=radians(de);return vec3(cos(de)*cos(ra),cos(de)*sin(ra),sin(de));}
vec3 himmelFarbe(vec3 e,float nebel){
 vec3 pol=aq(192.859,27.128),zen=aq(266.405,-28.936);float sb=dot(e,pol);float cl=dot(normalize(e-pol*sb),zen);
 float f=fbm(e*5.),g=fbm(e*13.+f*2.);float br=.13+.1*max(cl,0.);
 float band=exp(-pow((sb+.02*(f-.5))/br,2.))*(.42+.58*smoothstep(-.4,1.,cl));
 float dun=smoothstep(.46,.68,fbm(e*8.+4.)+.16*exp(-pow(sb/.05,2.)))*exp(-pow(sb/.11,2.));
 float mw=band*(.35+1.1*g*f*2.)*(1.-.8*dun);
 vec3 c=mix(vec3(.60,.72,1.),vec3(1.,.80,.58),smoothstep(-.2,.9,cl)*.8+.15*g)*mw*.085;
 vec3 grund=c;float d=acos(clamp(dot(e,aq(83.82,-5.39)),-1.,1.))*57.2958;
 c+=(vec3(.95,.30,.42)*exp(-d*d*4.)*.5+vec3(.7,.35,.5)*exp(-d*1.6)*.03)*(.6+.8*n3(e*160.));
 float b=acos(clamp(dot(e,aq(84.5,-1.5)),-1.,1.))*57.2958;float seite=smoothstep(-.02,.09,dot(e,aq(174.,0.)-aq(84.5,-1.5)*dot(aq(174.,0.),aq(84.5,-1.5))));
 c+=vec3(.75,.12,.16)*exp(-pow((b-6.6)/.9,2.))*seite*fbm(e*24.)*.010;
 float lo=acos(clamp(dot(e,aq(83.8,9.9)),-1.,1.))*57.2958;c+=vec3(.7,.14,.18)*exp(-pow(lo/3.4,2.))*fbm(e*20.)*.016;
 float pl=acos(clamp(dot(e,aq(56.75,24.1)),-1.,1.))*57.2958;c+=vec3(.35,.55,1.)*exp(-pl*pl*1.6)*.05*(.5+n3(e*120.));
 return mix(grund,c,nebel);}`;
S3.himmelVertexShader='precision highp float;attribute vec3 position;uniform mat4 view;uniform mat4 projection;uniform vec2 dreh;uniform vec3 bX;uniform vec3 bY;uniform vec3 bF;varying vec3 vE;void main(){vec3 w=position,l=vec3(w.x*dreh.x-w.z*dreh.y,w.y,w.x*dreh.y+w.z*dreh.x);vE=l.x*bX+l.y*bY-l.z*bF;vec4 p=projection*vec4(mat3(view)*position,1.);p.z=p.w*.999995;gl_Position=p;}';
S3.himmelFragmentShader='precision highp float;varying vec3 vE;uniform float hell;uniform float nebel;'+HIMMEL_GLSL+'void main(){gl_FragColor=vec4(himmelFarbe(normalize(vE),nebel)*hell,1.);}';
S3.himmelbildVertexShader=S3.himmelVertexShader;
S3.himmelbildFragmentShader='precision highp float;varying vec3 vE;uniform float hell;uniform float nebel;uniform samplerCube nah;uniform samplerCube fern;void main(){vec3 c=textureCube(nah,vE).rgb;c*=c;if(nebel<.999){vec3 g=textureCube(fern,vE).rgb;c=mix(g*g,c,nebel);}gl_FragColor=vec4(c*hell,1.);}';
const HGRUND=(()=>{const m=BB.MeshBuilder.CreateSphere('himmel',{diameter:2,segments:24,sideOrientation:2},szene),b=HIMMEL.basis,
 stoff=(n,samplers)=>{const t=new BB.ShaderMaterial(n,szene,n,{attributes:['position'],uniforms:['view','projection','dreh','bX','bY','bF','hell','nebel'],samplers});t.setFloat('nebel',1);t.setVector3('bX',b.X);t.setVector3('bY',b.Y);t.setVector3('bF',b.F);t.setVector2('dreh',new BB.Vector2(1,0));t.setFloat('hell',1);t.backFaceCulling=false;t.disableDepthWrite=true;return t};
 const t=stoff('himmel',[]);m.material=t;m.alwaysSelectAsActiveMesh=true;m.isPickable=false;return {m,t,stoff,nebel:1,nah:null,fern:null,guss:null}})();
function himmelNebel(v){HGRUND.nebel=v;HGRUND.t.setFloat('nebel',v)}
/* je Aufruf höchstens eine Würfelseite, damit nichts stockt */
function himmelGiessen(){const H=HGRUND;if(H.fertig&&(H.fern||H.nebel>.999)||H.aus)return;
 if(!H.werk){H.werk=new BB.EffectRenderer(maschine);H.form=new BB.EffectWrapper({engine:maschine,name:'himmelguss',uniformNames:['seite','kante','nebel'],fragmentShader:'precision highp float;varying vec2 vUV;uniform float seite;uniform float kante;uniform float nebel;'+HIMMEL_GLSL+
  'void main(){vec2 q=gl_FragCoord.xy/kante*2.-1.;vec3 e=seite<.5?vec3(1.,-q.y,-q.x):seite<1.5?vec3(-1.,-q.y,q.x):seite<2.5?vec3(q.x,1.,q.y):seite<3.5?vec3(q.x,-1.,-q.y):seite<4.5?vec3(q.x,-q.y,1.):vec3(-q.x,-q.y,-1.);float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;gl_FragColor=vec4(sqrt(himmelFarbe(normalize(e),nebel))+r/255.,1.);}'})}
 if(!H.form.effect.isReady())return;
 if(H.nah&&!H.guss&&!H.fertig){/* erst umschalten, wenn das neue Programm übersetzt ist, sonst blitzt der Himmel schwarz */if(!H.bild){const t=H.bild=H.stoff('himmelbild',['nah','fern']);t.setTexture('nah',H.nah);t.setTexture('fern',H.nah)}if(!H.bild.isReady(H.m))return;const alt=H.t;H.t=H.bild;H.t.setVector2('dreh',HIMMEL.dreh||new BB.Vector2(1,0));H.t.setFloat('nebel',H.nebel);H.m.material=H.t;H.fertig=true;alt.dispose();return}
 if(!H.guss){const n=Math.min(TOUCH?1024:2048,maschine.getCaps().maxCubemapTextureSize);H.guss={n,i:0,r:maschine.createRenderTargetCubeTexture(n,{generateMipMaps:false,type:BB.Constants.TEXTURETYPE_UNSIGNED_BYTE,format:BB.Constants.TEXTUREFORMAT_RGBA,samplingMode:BB.Constants.TEXTURE_BILINEAR_SAMPLINGMODE,generateDepthBuffer:false})}}
 const g=H.guss,w=H.werk,e=H.form.effect;w.saveStates();w.setViewport();maschine.setAlphaMode(BB.Constants.ALPHA_DISABLE);maschine.bindFramebuffer(g.r,g.i,undefined,undefined,true);w.applyEffectWrapper(H.form);e.setFloat('seite',g.i);e.setFloat('kante',g.n);e.setFloat('nebel',H.nah?0:1);w.draw();w.restoreStates();maschine.unBindFramebuffer(g.r,true);maschine.restoreDefaultFramebuffer();
 if(++g.i<6)return;const x=new BB.BaseTexture(szene,true,false);x._texture=g.r.texture;x.isCube=true;H.guss=null;if(!H.nah)H.nah=x;else{H.fern=x;H.t.setTexture('fern',x)}}
function himmelDrehen(az){const d=HIMMEL.dreh=new BB.Vector2(Math.cos(az),Math.sin(az));if(typeof HB!=='undefined'&&HB.da)for(const q of [HB.linien,HB.figuren,HB.schrift])q.t.setVector2('dreh',d);STERNE.t.setVector2('dreh',d);HGRUND.t.setVector2('dreh',d)}
