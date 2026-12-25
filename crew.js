/* LearningSpace – Offizierin bringt dem Captain eine Tasse Earl Grey (Taste T oder Klick auf die Ablage; Umschalt+T: Offizier in Rot, offizier.js, wird dann erst geladen). Figur: offizierin.js.
   Alle Bewegungen gerechnet: Schritte mit festem Stand (Fußplanung), Beine und Arme über Zweigelenk-IK, Blick, Blinzeln, Lächeln. Koordinaten: Cockpit. */
'use strict';
const CREW={bereit:false,an:false,t0:0,fest:null,netze:{},knochen:{},tasse:null};
const ABLAGE={x:2.85,z:1.45,y:1.55};
/* Maßstab: die Brücke ist größer als lebensgroß (Oberkante Sessel 2,18). Figur und Tasse hängen an einem vergrößerten Knoten, der Sessel reicht ihr bis zur Brust.
   Alle Wege und Haltungen rechnen in Figurmaß: Cockpitmaß / MASS. */
const MASS=1.7,AB={x:ABLAGE.x/MASS,y:ABLAGE.y/MASS,z:ABLAGE.z/MASS};
const vk={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],x:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a),n:a=>{const l=Math.hypot(...a)||1;return a.map(q=>q/l)},mix:(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k)};
/* Quaternionen [x,y,z,w] */
const qk={mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],inv:q=>[-q[0],-q[1],-q[2],q[3]],
 rot:(q,v)=>{const t=vk.x(q,v).map(c=>c*2),u=vk.x(q,t);return [v[0]+q[3]*t[0]+u[0],v[1]+q[3]*t[1]+u[1],v[2]+q[3]*t[2]+u[2]]},achse:(a,w)=>{const s=Math.sin(w/2);return [a[0]*s,a[1]*s,a[2]*s,Math.cos(w/2)]},
 slerp:(a,b,k)=>{let d=a.reduce((s,q,i)=>s+q*b[i],0);if(d<0){b=b.map(q=>-q);d=-d}const r=a.map((q,i)=>q+(b[i]-q)*k),l=Math.hypot(...r);return r.map(q=>q/l)},
 /* dreht Richtung a0 (mit Nebenrichtung h0) auf a1 (mit Nebenrichtung h1) */
 rahmen:(a0,h0,a1,h1)=>{const B=(a,h)=>{const x=vk.n(a),z=vk.n(vk.x(x,h));return [x,vk.x(z,x),z]},P=B(a0,h0),Q=B(a1,h1),m=(i,j)=>P[0][j]*Q[0][i]+P[1][j]*Q[1][i]+P[2][j]*Q[2][i],s=m(0,0)+m(1,1)+m(2,2);let q;
  if(s>0){const k=Math.sqrt(s+1)*2;q=[(m(2,1)-m(1,2))/k,(m(0,2)-m(2,0))/k,(m(1,0)-m(0,1))/k,k/4]}else if(m(0,0)>m(1,1)&&m(0,0)>m(2,2)){const k=Math.sqrt(1+m(0,0)-m(1,1)-m(2,2))*2;q=[k/4,(m(0,1)+m(1,0))/k,(m(0,2)+m(2,0))/k,(m(2,1)-m(1,2))/k]}
  else if(m(1,1)>m(2,2)){const k=Math.sqrt(1+m(1,1)-m(0,0)-m(2,2))*2;q=[(m(0,1)+m(1,0))/k,k/4,(m(1,2)+m(2,1))/k,(m(0,2)-m(2,0))/k]}else{const k=Math.sqrt(1+m(2,2)-m(0,0)-m(1,1))*2;q=[(m(0,2)+m(2,0))/k,(m(1,2)+m(2,1))/k,k/4,(m(1,0)-m(0,1))/k]}return q}};
const YACHSE=[0,1,0];

/* ---------- Ablage am rechten Pult ---------- */
function ablageBauen(M){const c=[ABLAGE.x,ABLAGE.z],o=(x={})=>Object.assign({mitte:c},x),h=ABLAGE.y-.955,k=1.4;
 dreh('ablagefuss',[[.0,.86+h],[.034,.86+h],[.036,.6+h],[.044,.12],[.10,.05],[.18,.022],[.19,0]].reverse(),0,360,40,M.metall,o({glatt:true,wirft:true}));
 dreh('ablageteller',[[.0,.86+h],[.09*k,.868+h],[.125*k,.885+h],[.13*k,.9+h],[.122*k,.911+h],[0,.911+h]],0,360,56,M.schwarz,o({glatt:true,wirft:true}));dreh('ablagering',[[.106*k,.9125+h],[.113*k,.9125+h]],0,360,64,neon(0xffa75a,2),o({schatten:false}));
 /* schlanker Stiel: daneben haben die Finger unter der Untertasse Platz */dreh('ablagedorn',[[.040,.911+h],[.034,.915+h],[.022,.924+h],[.020,.938+h],[.024,.949+h],[.022,.952+h],[0,.952+h]],0,360,32,M.chrom,o({glatt:true,wirft:true}));
 rohr('ablagearm',[[ABLAGE.x+.02,.96,ABLAGE.z-.02],[ABLAGE.x+.10,.86,ABLAGE.z-.12],[ABLAGE.x+.13,.74,ABLAGE.z-.32]],.022,M.metall,{seg:12});
 const f=BB.MeshBuilder.CreateCylinder('teetaste',{height:.5,diameter:.42},szene);f.parent=BR.g;f.position.set(ABLAGE.x,ABLAGE.y+.05,ABLAGE.z);f.isVisible=false;f.material=M.schwarz;f.isPickable=true;f.userData={art:'konsole',aktion:'tee',tip:'Tee, Earl Grey, heiß · Klick oder Taste T'};BR.schirme.push(Object.assign(f,{ohneAnzeige:true}))}

/* ---------- Tasse: Glas mit Untertasse, Tee und Dampf ---------- */
function tasseBauen(){const g=new BB.TransformNode('tasse',szene);g.parent=CREW.g;const o=(x={})=>Object.assign({eltern:g},x),alt=BR.alle.length;
 const por=pbr('porzellan',{farbe:0xf2efe8,rau:.22,lack:.7,lackRau:.08}),glas=pbr('teeglas',{farbe:0xdfeaf2,rau:.05,met:0});glas.alpha=.22;glas.needDepthPrePass=false;glas.backFaceCulling=false;
 const tee=pbr('tee',{farbe:0x8a3a0c,rau:.08,lack:1,lackRau:.04});tee.emissiveColor=lin(0x5a2006).scale(.25);tee.alpha=.93;
 dreh('untertasse',[[0,0],[.03,0],[.034,.003],[.05,.006],[.070,.014],[.0735,.0165],[.072,.0178],[.05,.0095],[.032,.0065],[.028,.0065],[0,.0065]],0,360,56,por,o({glatt:true,wirft:true}));
 dreh('goldrand',[[.0705,.0172],[.0738,.0168]],0,360,56,pbr('gold',{farbe:0xd9a441,met:1,rau:.25}),o());
 dreh('teeinhalt',[[0,.0145],[.021,.0145],[.028,.024],[.0325,.04],[.0338,.052],[0,.052]],0,360,40,tee,o());
 dreh('glaskoerper',[[0,.0075],[.02,.0075],[.0245,.0105],[.031,.022],[.0358,.04],[.0375,.062],[.0385,.0665],[.0372,.0672],[.0358,.062],[.034,.04],[.0292,.0232],[.021,.0132],[0,.0128]],0,360,48,glas,o({glatt:true}));
 rohr('henkel',[[.0365,.058,0],[.05,.0585,0],[.0575,.049,0],[.053,.034,0],[.0345,.0275,0]],.0034,glas,{eltern:g,seg:10});rohr('loeffel',[[-.045,.0135,.03],[-.052,.0165,.0],[-.055,.0195,-.03],[-.05,.0225,-.062]],.0016,BR.mat.chrom,{eltern:g,seg:8});
 CREW.teile=BR.alle.slice(alt);
 S3.dampfVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec2 vU;void main(){vU=uv;gl_Position=viewProjection*world*vec4(position,1.);}';
 S3.dampfFragmentShader='precision highp float;varying vec2 vU;uniform float t;uniform float an;uniform float zug;uniform float weg;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){/* mit Kantenglättung liegt vU am Rand etwas außerhalb 0…1; pow() einer negativen Zahl ergäbe NaN, das Leuchten macht daraus einen schwarzen Kasten */float y=clamp(vU.y,0.,1.),x0=clamp((vU.x-.5)*2.,-1.,1.),z=abs(zug);/* pendelt langsam nach links und rechts, im Luftzug neigt er sich zur Seite */float mitte=((n(vec2(t*.21,7.))-.5)*.75+(n(vec2(y*2.2-t*.45,3.))-.5)*.8)*y*(1.-.5*z)+zug*.95*pow(y,.8);float x=x0-mitte;/* Wirbel: das Rauschen verzerrt sich selbst */vec2 p=vec2(x*2.3-weg,y*2.6-t*.55),w=vec2(n(p*1.3+vec2(3.,t*.25)),n(p*1.3+vec2(t*.2,8.)))-.5;p+=w*(1.5+1.6*z);float b=.15+.42*y+.10*z;float a=exp(-x*x/(b*b))*smoothstep(0.,.14,y)*pow(max(1.-y,0.),1.15+.5*z)*(1.-smoothstep(.72,1.,abs(x0)));a*=.12+1.5*n(p*1.4)*n(p*2.9+5.);gl_FragColor=vec4(vec3(.95,.93,.9)*a*.55*an,1.);}';
 const m=new BB.ShaderMaterial('dampf',szene,'dampf',{attributes:['position','uv'],uniforms:['world','viewProjection','t','an','zug','weg'],needAlphaBlending:true});m.alphaMode=BB.Engine.ALPHA_ONEONE;m.disableDepthWrite=true;m.backFaceCulling=false;m.setFloat('an',1);m.setFloat('zug',0);m.setFloat('weg',0);m.setFloat('t',0);
 const d=BB.MeshBuilder.CreatePlane('dampf',{width:.27,height:.145,sideOrientation:2},szene);d.parent=g;d.position.y=.128;d.material=m;d.billboardMode=BB.TransformNode.BILLBOARDMODE_Y;d.isPickable=false;d.alphaIndex=50;CREW.dampf=m;g.setEnabled(false);CREW.tasse=g}

/* ---------- Figur laden ---------- */
/* Griff um die Untertasse, je Figur ausgerechnet (tests/griff-suchen.js): vier Finger flach darunter, der Daumen hält von oben auf dem Rand dagegen.
   Zwei Haltungen: trag = unterwegs, ab = beim Abstellen (nur Fingerspitzen unter dem Rand). Werte: 0-2 Tassenmitte vor, neben, über dem Handgelenk; 3 Neigung und 4 Drehung der Hand; 5-7 Beugung der Fingerglieder, 8 Unterschied je Finger; 9-11 Daumenglieder, 12 Daumen seitlich */
const GRIFF={sie:{trag:[0.133,-0.0001,0.0296,-0.1202,-0.0614,-0.0073,-0.0786,-0.0786,0,0.6136,-0.4261,-0.5743,0.0102],ab:[0.1755,0.0275,0.046,-0.3377,0.0573,-0.1,0.1865,0.1865,0,0.1306,-0.2999,-0.0714,0.615]},er:{trag:[0.1461,0,0.0316,-0.031,-0.0709,-0.0959,0.0325,0.0325,0,0.6115,-0.454,-0.5905,0.1437],ab:[0.2045,0.0353,0.042,-0.3201,0.1906,-0.0999,-0.0076,0.3874,0.0319,-0.1273,-0.1526,-0.4659,0.6999]}};
/* Hautporen: gekachelte Feinzeichnung, im Browser gerechnet (Babylon-Detailkarte: R Helligkeit, G/A Neigung, B Rauheit) */
function poren(){const n=512,r=zufall(41),H=new Float32Array(n*n),R=new Float32Array(n*n).fill(.5);
 const tupf=(F,x,y,q,k)=>{const w=Math.ceil(q*2.2);for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){const e=Math.exp(-(i*i+j*j)/(q*q));F[((y+j+n)%n|0)*n+((x+i+n)%n|0)]+=k*e}};
 for(let i=0;i<5200;i++)tupf(H,r()*n|0,r()*n|0,1.3+r()*1.6,-.55-r()*.6);for(let i=0;i<1500;i++)tupf(H,r()*n|0,r()*n|0,5+r()*5,(r()-.45)*.5);for(let i=0;i<260;i++)tupf(R,r()*n|0,r()*n|0,12+r()*16,(r()-.5)*.35);
 const D=new Uint8Array(n*n*4),h=(x,y)=>H[((y+n)%n)*n+(x+n)%n];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4,dx=(h(x-1,y)-h(x+1,y))*.32,dy=(h(x,y-1)-h(x,y+1))*.32,l=1/Math.hypot(dx,dy,1);D[k]=128+klemm(h(x,y)*.10,-.3,.3)*127;D[k+1]=128+dy*l*127;D[k+2]=255*klemm(R[y*n+x]-h(x,y)*.10);D[k+3]=128+dx*l*127}
 const t=new BB.RawTexture(D,n,n,BB.Constants.TEXTUREFORMAT_RGBA,szene,true,false,BB.Texture.TRILINEAR_SAMPLINGMODE);t.wrapU=t.wrapV=BB.Texture.WRAP_ADDRESSMODE;t.uScale=t.vScale=22;t.anisotropicFilteringLevel=8;t.gammaSpace=false;return t}
const auspacken=(t,T)=>new T(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer);
/* Netz auspacken. Die Haut liegt grob in der Datei (n.f): Hier wird jedes Dreieck geviertelt, die Kantenmitten wölben sich um n.h entlang der Normale (Gegenstück: netz() in tools/offizierin-bauen.py) */
function netzAuspacken(n){const un=auspacken,lies=(t,T,f)=>Float32Array.from(un(t,T),f),N=n.n;let p=lies(n.p,Int16Array,x=>x*n.m),u=lies(n.u,Uint16Array,x=>x/65535),t=un(n.t,Uint16Array),b=lies(n.b,Uint8Array,x=>x),g=lies(n.g,Uint8Array,x=>x/255);const no=lies(n.no,Int8Array,x=>x/127),form={};let A=null,B=null,E=0;
 if(n.f){const D=t.length/3,K=new Float64Array(t.length),k=(x,y)=>x<y?x*65536+y:y*65536+x;for(let i=0;i<D;i++){const x=t[i*3],y=t[i*3+1],z=t[i*3+2];K[i]=k(x,y);K[D+i]=k(y,z);K[2*D+i]=k(z,x)}
  const S=K.slice().sort(),nr=new Map();for(const x of S)if(!nr.has(x))nr.set(x,nr.size);E=nr.size;A=new Uint16Array(E);B=new Uint16Array(E);let j=0;for(const x of nr.keys()){A[j]=x/65536|0;B[j++]=x%65536}
  const mehr=(v,w,f)=>{const r=new Float32Array((N+E)*w);r.set(v);for(let i=0;i<E;i++)for(let c=0;c<w;c++)r[(N+i)*w+c]=f?f(i,c):(v[A[i]*w+c]+v[B[i]*w+c])/2;return r};n.mehr=mehr;
  const h=un(n.h,Int8Array),q=p;p=mehr(q,3,(i,c)=>(q[A[i]*3+c]+q[B[i]*3+c])/2+h[i]*n.f*no[(N+i)*3+c]);u=mehr(u,2);
  /* Knochen: die vier stärksten aus beiden Enden */const b2=new Float32Array((N+E)*4),g2=new Float32Array((N+E)*4);b2.set(b);g2.set(g);for(let i=0;i<E;i++){const m=[];for(const v of [A[i],B[i]])for(let c=0;c<4;c++){const w=g[v*4+c];if(!w)continue;const z=m.find(o=>o[0]===b[v*4+c]);if(z)z[1]+=w;else m.push([b[v*4+c],w])}
   m.sort((x,y)=>y[1]-x[1]);m.length=Math.min(4,m.length);const su=m.reduce((x,y)=>x+y[1],0);m.forEach((o,c)=>{b2[(N+i)*4+c]=o[0];g2[(N+i)*4+c]=o[1]/su})}b=b2;g=g2;
  const T=new Uint16Array(D*12);for(let i=0;i<D;i++){const a=t[i*3],c=t[i*3+1],d=t[i*3+2],x=N+nr.get(K[i]),y=N+nr.get(K[D+i]),z=N+nr.get(K[2*D+i]);T.set([a,x,z,x,c,y,z,y,d,x,y,z],i*12)}t=T}
 for(const w of ['zu','lach','brau'])if(n[w]){const [m,d,e,i,j]=n[w],D=un(d,Int16Array),I=un(i,Uint16Array);let q=new Float32Array(N*3);for(let x=0;x<D.length;x++)q[I[x/3|0]*3+x%3]=D[x]*m;if(n.f)q=n.mehr(q,3);const P=p.map((x,y)=>x+q[y]),M=Float32Array.from(no);if(e){const Y=un(e,Int8Array),J=un(j,Uint16Array);for(let x=0;x<Y.length;x++)M[J[x/3|0]*3+x%3]+=Y[x]/63}form[w]=[P,M]}
 delete n.mehr;return {p,no,u,t,b,g,form}}
/* ein Netz mit Knochen und Gesichtsformen für die Figur F */
function figurNetz(F,k,n,mat){const m=new BB.Mesh('crew_'+k,szene),v=new BB.VertexData(),a=netzAuspacken(n);/* andere Statur: drohne.js */if(F.umformen)F.umformen(a);v.positions=a.p;v.normals=a.no;v.uvs=a.u;v.indices=a.t;v.matricesIndices=a.b;v.matricesWeights=a.g;v.applyToMesh(m);
  m.numBoneInfluencers=4;m.skeleton=F.sk;m.parent=CREW.g;m.material=mat;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.receiveShadows=true;if(k==='wimper'||k==='braue')m.alphaIndex=45;
  if(Object.keys(a.form).length){const mm=new BB.MorphTargetManager(szene);for(const w of ['zu','lach','brau']){const t=new BB.MorphTarget(w,0,szene),[p,N]=a.form[w]||[a.p,a.no];t.setPositions(p);t.setNormals(N);mm.addTarget(t);F.morph[w].push(t)}m.morphTargetManager=mm}
  F.netze[k]=m;m.setEnabled(false);return m}
/* Figur mit eigenem Skelett, eigenen Netzen und Materialien. CREW zeigt immer auf die Figur, die gerade spielt (teeBringen). bilder: schon geladene Texturen */
function figurBauen(O,samt,bilder){const F={netze:{},morph:{zu:[],lach:[],brau:[]}};
 const sk=new BB.Skeleton('offizierin','offizierin',szene);sk.useTextureToStoreBoneMatrices=true;const R=F.rig={n:O.knochen.length,name:[],el:[],ort:[],b:[],q:[],x:[],idx:{}};
 O.knochen.forEach(([n,p,x,y,z],i)=>{R.name.push(n);R.el.push(p);R.ort.push([x,y,z]);R.idx[n]=i;const v=p<0?[x,y,z]:vk.sub([x,y,z],R.ort[p]);R.b.push(new BB.Bone(n,sk,p<0?null:R.b[p],BB.Matrix.Translation(...v)));R.q.push([0,0,0,1]);R.x.push([x,y,z])});R.ende=O.ende;F.sk=sk;
 /* Maße im Verhältnis zur ersten Offizierin, für die sind alle Haltungen eingerichtet */{const w=(a,b)=>vk.len(vk.sub(R.ort[R.idx[a]],R.ort[R.idx[b]])),M={arm:w('upperarm01.R','lowerarm01.R')+w('lowerarm01.R','wrist.R'),hand:w('wrist.R','finger3-1.R'),hoch:R.ort[R.idx['upperarm01.R']][1],breit:Math.abs(R.ort[R.idx['upperarm01.R']][0])};CREW.masse=CREW.masse||M;R.mass=Object.fromEntries(Object.keys(M).map(k=>[k,M[k]/CREW.masse[k]]))}
 const bild=k=>{const t=bilder?bilder[k]:new BB.Texture(O.tex[k],szene);t.anisotropicFilteringLevel=8;return t};
 const MA={haut:pbr('haut',{rau:.5}),stoff:pbr('uniform',{rau:.82,samt:.22}),haar:pbr('haar',{rau:.42}),auge:pbr('auge',{rau:.12,lack:1,lackRau:.03}),wimper:pbr('wimper',{farbe:0x1a120e,rau:.7}),braue:pbr('braue',{rau:.7}),schuh:pbr('schuh',{farbe:0x131417,rau:.42,lack:.25,lackRau:.3}),gold:pbr('abzeichen',{farbe:0xe0ac4c,met:.9,rau:.28})};
 {const d=MA.haut.detailMap;d.texture=poren();d.isEnabled=true;d.diffuseBlendLevel=.35;d.bumpLevel=.32;d.roughnessBlendLevel=.5}
 /* etwas kühler: gleicht das orange Raumlicht auf der Haut aus */MA.haut.albedoColor=new BB.Color3(.96,1,1.10);
 MA.haut.subSurface.isTranslucencyEnabled=false;MA.stoff.sheen.color=new BB.Color3(...samt);MA.haar.anisotropy.isEnabled=true;MA.haar.anisotropy.intensity=.55;MA.haar.anisotropy.direction=new BB.Vector2(0,1);
 for(const k of ['haut','stoff','haar','auge','wimper','braue']){const m=MA[k];m.albedoTexture=bild(k);if(/haar|wimper|braue/.test(k)){m.albedoTexture.hasAlpha=true;m.useAlphaFromAlbedoTexture=true;m.alphaCutOff=.45;m.transparencyMode=k==='haar'?1:2}}
 /* Schultern und Ärmel: gleicher Stoff, durchsichtige Stellen der Textur geben die Haut darunter frei */
 MA.stoff.albedoTexture.hasAlpha=true;MA.stoff.transparencyMode=0;const fr=MA.stofffrei=pbr('uniformfrei',{rau:.82,samt:.22});fr.sheen.color=MA.stoff.sheen.color;fr.albedoTexture=MA.stoff.albedoTexture;fr.useAlphaFromAlbedoTexture=true;fr.alphaCutOff=.5;fr.transparencyMode=1;MA.schulterhaut=MA.haut;
 F.mat=MA;if(O.umformen)F.umformen=O.umformen(R);for(const [k,n] of Object.entries(O.netze))figurNetz(F,k,n,MA[k]);return F}
function crewBauen(){if(CREW.bereit||typeof OFFIZIERIN==='undefined'||!UMG.fertig)return CREW.bereit;CREW.g=new BB.TransformNode('crew',szene);CREW.g.parent=BR.g;CREW.g.scaling.setAll(MASS);
 Object.assign(CREW,CREW.eins=figurBauen(OFFIZIERIN,[.35,.45,.8]));
 CREW.anmelden=alle=>{for(const m of alle){if(TIEFE&&!/glas|henkel|wimper|braue/.test(m.name))TIEFE.getDepthMap().renderList.push(m);if(!/glas|wimper|braue/.test(m.name))BR.schatten.addShadowCaster(m,false);if(m.material&&m.material.rlUmgebung)m.material.reflectionTexture=UMG.fertig}if(SPIEGEL)SPIEGEL.renderList.push(...alle)};
 tasseBauen();const alle=[...Object.values(CREW.netze),...CREW.teile];for(const m of Object.values(CREW.netze))BR.alle.push(m);
 CREW.anmelden(alle);CREW.alle=alle;rigRechnen();CREW.bereit=true;return true}
/* offizier.js nur einmal laden: Offizier in Rot und Besucher (drohne.js) teilen sich den Körper */
let OFFIZIERDA=null;
function offizierLaden(){return OFFIZIERDA=OFFIZIERDA||new Promise((r,f)=>{const s=document.createElement('script');s.src='offizier.js';s.onload=()=>r();s.onerror=()=>{OFFIZIERDA=null;s.remove();f(new Error('offizier.js'))};document.head.appendChild(s)})}
/* Offizier in Rot: eigener Körper, wird beim ersten Mal nachgeladen; gezeigt erst, wenn alle Programme übersetzt sind */
function crewMann(dann){if(CREW.mann){dann();return}if(CREW.laedt)return;CREW.laedt=true;
 offizierLaden().then(()=>{const T={};Promise.all(Object.entries(OFFIZIER.tex).map(([k,u])=>new Promise(r=>{T[k]=new BB.Texture(u,szene,false,true,BB.Texture.TRILINEAR_SAMPLINGMODE,r,r)}))).then(()=>{const F=figurBauen(OFFIZIER,[.8,.32,.30],T),N=Object.values(F.netze);for(const m of N)BR.alle.push(m);CREW.anmelden(N);
  const los=()=>{CREW.mann=F;CREW.laedt=false;dann()};Promise.race([Promise.all(N.map(m=>m.material.forceCompilationAsync(m).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))]).then(los)})},()=>{CREW.laedt=false;toast('Der Offizier ist gerade nicht erreichbar.')})}
function crewZeigen(an){for(const F of [CREW.eins,CREW.mann,DR.figur])if(F){const z=an&&F.netze===CREW.netze;for(const m of Object.values(F.netze))m.setEnabled(z);if(F.extra)for(const m of F.extra)m.setEnabled(z)}}
function rigRechnen(){/* aus Haltungsangaben R.lok (Drehung je Knochen im Modellraum relativ zum Elternteil) die Lage aller Knochen */const R=CREW.rig;for(let i=0;i<R.n;i++){const p=R.el[i];if(p>=0){R.x[i]=vk.add(R.x[p],qk.rot(R.q[p],vk.sub(R.ort[i],R.ort[p])));if(!R.fertig||!R.fertig[i])R.q[i]=R.lok&&R.lok[i]?qk.mul(R.q[p],R.lok[i]):R.q[p]}}}

/* ---------- Drehbuch ---------- */
const STAND=(()=>{const h=rad(140),f=[Math.sin(h),0,Math.cos(h)],l=[f[2],0,-f[0]];return {h,x:AB.x-f[0]*.50+l[0]*.155,z:AB.z-f[2]*.50+l[2]*.155}})();
const pm=(x,z)=>[x/MASS,z/MASS],/* Lift: Mitte der Kabine und ein Punkt auf der Türachse im Raum; der Weg führt gerade durch die Tür */LK=ort(LIFT.w,LIFT.mitte-.1,0),LP=ort(LIFT.w,4.55,0),
 WEG={rein:[pm(LK[0],LK[2]),pm(LP[0],LP[2]),pm(2.3,2.95),[STAND.x,STAND.z]],raus:[[STAND.x,STAND.z],pm(2.3,2.5),pm(LP[0],LP[2]),pm(LK[0],LK[2])],start:-1.0,ab:-.35,a:3.5,b:8.35,ende:11.75,schluss:12.6};
/* zurückgelegter Anteil bei Anfahren (Dauer an) und Abbremsen (ab), dazu die Geschwindigkeit */
const fahrt=(a,an,ab)=>{const A=1-an/2-ab/2,r=x=>x*x*x-x*x*x*x/2;return {s:a<an?an*r(a/an)/A:a<1-ab?(a-an/2)/A:1-ab*r((1-a)/ab)/A,v:glatt(0,an,a)*(1-glatt(1-ab,1,a))}};
const bezRoh=(P,t)=>{const u=1-t;return [0,1].map(k=>u*u*u*P[0][k]+3*u*u*t*P[1][k]+3*u*t*t*P[2][k]+t*t*t*P[3][k])};
/* Punkt nach zurückgelegter Weglänge (Anteil 0…1): gleichmäßiges Tempo. Nach dem reinen Kurvenparameter trippelte sie erst und schoss dann los, das sah nach Moonwalk aus */
const bez=(P,s)=>{let L=P.lang;if(!L){L=[0];let p=bezRoh(P,0);for(let i=1;i<=200;i++){const q=bezRoh(P,i/200);L.push(L[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1]));p=q}P.lang=L}
 const z=klemm(s)*L[200];let a=0,b=200;while(b-a>1){const m=(a+b)>>1;if(L[m]<=z)a=m;else b=m}return bezRoh(P,(a+(z-L[a])/((L[b]-L[a])||1))/200)};
/* Bodenpunkt und Blickrichtung des Körpers zur Zeit t */
function bodenPunkt(t){if(CREW.weg)return CREW.weg(t);   /* eigener Weg: drohne.js */
 const h0=STAND.h,h1=CREW.zuSitz?rad(188):rad(14);   /* zum Gruß dreht sie sich zum Captain: stehend hinten im Raum oder im Sessel */
 if(t<WEG.a){const a=klemm((t-WEG.ab)/(WEG.a-WEG.ab)),{s,v}=fahrt(a,.15,.28),p=bez(WEG.rein,klemm(s)),q=bez(WEG.rein,klemm(s+.02)),r=bez(WEG.rein,klemm(s)-.02),w=Math.atan2(q[0]-r[0],q[1]-r[1]),ww=w<0?w+TAU:w;return {p,h:ww+(h0-ww)*glatt(.70,1,a),v}}
 if(t<WEG.b)return {p:[STAND.x,STAND.z],h:h0+(h1-h0)*glatt(5.8,7.1,t),v:0};
 const a=klemm((t-WEG.b)/(WEG.ende-WEG.b)),{s,v}=fahrt(a,.3,.22),p=bez(WEG.raus,s),q=bez(WEG.raus,Math.min(1,s+.02)),r=bez(WEG.raus,Math.max(0,s-.02)),w=Math.atan2(q[0]-r[0],q[1]-r[1]);return {p,h:h1+(w-h1)*glatt(-.02,CREW.zuSitz?.36:.24,a),v}}
/* ---------- Gang ----------
   Ablauf eines Doppelschritts je Bein (0 = Ferse setzt auf, 0,62 = Zehen lösen sich, 1 = nächstes Aufsetzen), nach den üblichen Kurven des menschlichen Gangs:
   Ferse auf → Fuß flach → Ferse hebt ab, Abrollen über den Ballen → Bein schwingt dicht über dem Boden nach vorn. TAKT = Dauer eines Schritts in s. */
let TAKT=.70,HUB=1.3;const STANDZEIT=.62,GANG={sie:[.70,1.3],er:[.80,1.7]};   /* er: weniger, dafür größere Schritte (Schrittdauer, Faktor für die Fußhöhe) */
const kurve=(K,x)=>{for(let i=1;i<K.length;i++)if(x<=K[i][0]){const a=K[i-1],b=K[i];return a[1]+(b[1]-a[1])*glatt(a[0],b[0],x)}return K[K.length-1][1]};
const NICK=[[0,-.27],[.09,0],[.34,0],[.50,.40],[.62,.98],[.66,.98],[.84,.02],[.93,-.24],[1,-.27]],   /* Fußneigung: + = Ferse hoch */
 KNIE=[[0,6],[.13,11],[.34,6],[.44,11],[.52,24],[.62,42],[1,42]];                                                /* Kniebeugung des tragenden Beins, Grad */
/* seite 0 rechts, 1 links: Standort (p), Richtung, Abrollwinkel, Anteil am Doppelschritt */
function fuss(seite,t){const k=Math.floor((t/TAKT-seite)/2),L=(2*k+seite)*TAKT,ziel=l=>{const b=bodenPunkt(l+.50*TAKT),s=seite?1:-1,c=Math.cos(b.h),n=Math.sin(b.h),q=.074-.016*b.v;return {p:[b.p[0]+c*s*q,b.p[1]-n*s*q],h:b.h+s*.08}};
 const A=ziel(L),B=ziel(L+2*TAKT),V=ziel(L-2*TAKT),ph=(t-L)/TAKT/2,w=(X,Y)=>klemm((Math.hypot(X.p[0]-Y.p[0],X.p[1]-Y.p[1])+Math.abs(X.h-Y.h)*.20)/1.05),an=w(V,A),ab=w(A,B),nick=kurve(NICK,ph);
 if(ph<STANDZEIT||ab<.02)return {...A,y:0,nick:nick<0?ph<.5?nick*an:0:ph<=STANDZEIT||ab>=.02?nick*ab:0,ph:ph,stark:ph<.31?an:ab};
 const x=(ph-STANDZEIT)/(1-STANDZEIT),e=glatt(0,1,x);return {p:[mix(A.p[0],B.p[0],e),mix(A.p[1],B.p[1],e)],h:A.h+(B.h-A.h)*e,y:Math.sin(x*Math.PI)*(.014+.016*ab)*HUB,nick:nick*ab,ph,stark:ab}}
/* Lage des Fußgelenks: Drehpunkt ist der Ballen beim Abrollen, die Ferse beim Aufsetzen */
function knoechel(seite,t){const f=fuss(seite,t),R=CREW.rig,yq=qk.achse(YACHSE,f.h),qf=qk.mul(yq,qk.achse([1,0,0],f.nick)),rest=[0,R.ort[R.idx[seite?'foot.L':'foot.R']][1],.005],dp=f.nick>0?[0,0,.13]:[0,0,-.05];
 return {f,qf,ort:vk.add(vk.add([f.p[0],f.y,f.p[1]],qk.rot(yq,dp)),qk.rot(qf,vk.sub(rest,dp)))}}
/* Beckenhöhe: das jeweils tragende Bein ist fast gestreckt, im Doppelstand geht das Gewicht weich über; kurz gemittelt */
function beckenHoehe(t){const R=CREW.rig,I=R.idx,O=R.ort,l1=vk.len(vk.sub(O[I['lowerleg01.L']],O[I['upperleg01.L']])),l2=vk.len(vk.sub(O[I['foot.L']],O[I['lowerleg01.L']])),hx=O[I['upperleg01.L']][0];let S=0;
 for(let i=-2;i<=2;i++){const z=t+i*.035,b=bodenPunkt(z),c=Math.cos(b.h),n=Math.sin(b.h);let a=0,g=0;for(const s of [0,1]){const k=knoechel(s,z),p=k.f.ph,st=k.f.stark,w=mix(1,glatt(0,.12,p)*(1-glatt(.44,.60,p)),st)+1e-4,q=s?hx:-hx,x=b.p[0]+c*q+n*HUEFTVOR-k.ort[0],y=b.p[1]-n*q+c*HUEFTVOR-k.ort[2],kn=rad(mix(5,kurve(KNIE,p),st)),L2=l1*l1+l2*l2+2*l1*l2*Math.cos(kn);a+=w;g+=w*(k.ort[1]+Math.sqrt(Math.max(.2,L2-x*x-y*y)))}S+=g/a}
 return S/5-(O[I['upperleg01.L']][1]-O[0][1])}
const HUEFTVOR=.022;   /* Hüftgelenk steht im Stand knapp vor dem Fußgelenk */
/* Zweigelenk: liefert Mittelgelenk für Ziel z, Pol = Richtung, in die das Gelenk zeigt */
function gelenk2(a,z,l1,l2,pol,weich=0){let d=vk.sub(z,a),l=vk.len(d);const m=(l1+l2)*.9985;/* weich: läuft sanft in die Streckung, statt einzurasten */if(weich&&l>m-weich){l=m-weich*Math.exp(-(l-m+weich)/weich);z=vk.add(a,vk.n(d),l);d=vk.sub(z,a)}if(l>m){z=vk.add(a,vk.n(d),m);d=vk.sub(z,a);l=m}l=Math.max(l,Math.abs(l1-l2)+.02);const r=vk.n(d),k=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-k*k));let p=vk.add(pol,r,-vk.dot(pol,r));p=vk.n(p);return {m:vk.add(vk.add(a,r,k),p,h),z,p}}

/* gerechnete Lage aller Knochen an das Skelett geben; R.klein[i] = Maßstab eines Knochens */
function knochenGeben(){const R=CREW.rig,M=new BB.Matrix(),Qb=new BB.Quaternion(),eins=BB.Vector3.One(),P=v3();for(let i=0;i<R.n;i++){const p=R.el[i],q=p<0?R.q[i]:qk.mul(qk.inv(R.q[p]),R.q[i]),x=p<0?R.x[i]:vk.sub(R.ort[i],R.ort[p]);Qb.set(...q);P.set(...x);BB.Matrix.ComposeToRef(R.klein&&R.klein[i]?v3(R.klein[i],R.klein[i],R.klein[i]):eins,Qb,P,M);R.b[i].getLocalMatrix().copyFrom(M);R.b[i].markAsDirty()}}
function crewHaltung(t){const R=CREW.rig,I=R.idx,b=bodenPunkt(t),phase=t/TAKT*Math.PI,v=b.v,yq=w=>qk.achse(YACHSE,w),xq=w=>qk.achse([1,0,0],w),zq=w=>qk.achse([0,0,1],w);
 const greif=glatt(3.25,4.25,t)*(1-glatt(4.95,5.85,t)),gruss=glatt(6.2,7.0,t)*(1-glatt(8.5,9.3,t)),lok=R.lok=[],F=R.fertig=[];
 /* gleichmäßige Schwingung aus dem Schritttakt: >0 = linker Fuß vorn. Arme und Schultern folgen etwas später als die Beine */
 const welle=d=>-Math.cos(phase-d)*v,schritt=welle(.05)*.34,seitl=Math.sin(phase-.35)*v;
 /* Becken */
 const seit=-seitl*.020,X=[b.p[0]+Math.cos(b.h)*seit,0,b.p[1]-Math.sin(b.h)*seit],hoch=beckenHoehe(t)-R.ort[0][1]-.018*greif,hv=R.ort[I['upperleg01.L']][2];
 R.q[0]=qk.mul(yq(b.h-schritt*.26),qk.mul(zq(-seitl*.050),xq(.035*v+greif*.12)));const o=R.ort[0];R.x[0]=vk.add([X[0],o[1]+hoch,X[2]],qk.rot(yq(b.h),[0,0,HUEFTVOR-(hv-o[2])-greif*.045]));
 /* Wirbelsäule: Gegendrehung, Vorbeugen beim Abstellen, Atmen */
 const atm=Math.sin(t*1.7)*.006,W=['spine05','spine04','spine03','spine02','spine01'];W.forEach((n,i)=>{lok[I[n]]=qk.mul(yq((welle(.05+i*.09)*.34*.50+greif*.16)/5),qk.mul(xq((greif*.27-.015+.012*v+.016*v*Math.cos(phase*2-.9-i*.15))/5+(i>2?atm:0)),zq(Math.sin(phase-.35-i*.10)*.078*v/5)))});
 rigRechnen();
 /* Blick: zur Tasse, zum Captain, geradeaus */
 const kopf=R.x[I.head],brust=R.q[I.spine01],lokal=z=>{const d=vk.n(qk.rot(qk.inv(brust),vk.sub(z,vk.add(kopf,[0,.09,0]))));return [klemm(Math.atan2(d[0],d[2]),-1.15,1.15),klemm(-Math.asin(klemm(d[1],-1,1)),-.5,.6)]};
 /* unterwegs schaut sie auf ihren Weg, ein paar Schritte voraus zum Boden; nur ein kurzer freundlicher Seitenblick zum Captain */const ger=vk.add(kopf,[Math.sin(b.h)*3,-.12-.62*v,Math.cos(b.h)*3]),tas=[AB.x,AB.y+.03,AB.z],cap=[SITZ.jetzt[0]/MASS,(SITZ.jetzt[1]-.1)/MASS,SITZ.jetzt[2]/MASS],zT=glatt(2.3,3.3,t)*(1-glatt(5.4,6.1,t)),gb=glatt(.30,.75,t)*(1-glatt(1.25,1.7,t));
 let g=lokal(ger);const gT=lokal(tas),gC=lokal(cap);g=g.map((q,i)=>mix(q,gT[i],zT));g=g.map((q,i)=>mix(q,gC[i],Math.max(gruss,gb*.45)));const nick=Math.exp(-Math.pow((t-7.55)/.2,2))*.16;
 [['neck01',.2],['neck02',.2],['neck03',.2],['head',.4]].forEach(([n,k])=>lok[I[n]]=qk.mul(yq(g[0]*k),qk.mul(xq(g[1]*k+nick*k),zq(-gruss*.10*k))));
 /* Augen: eilen dem Kopf voraus und springen alle knappe Sekunde ein wenig weiter, statt starr zu blicken */
 {const vz=glatt(2.1,2.7,t)*(1-glatt(5.2,5.6,t)),vg=Math.max(glatt(5.95,6.4,t)*(1-glatt(8.35,8.8,t)),glatt(.25,.40,t)*(1-glatt(1.15,1.30,t))),z=lokal(ger).map((q,i)=>mix(mix(q,gT[i],vz),gC[i],vg)),sp=k=>{const n=Math.floor(t/.83+k*.37),h=i=>{const x=Math.sin(i*127.1+k*311.7)*43758.5;return x-Math.floor(x)-.5};return mix(h(n-1),h(n),glatt(0,.07,(t/.83+k*.37-n)*.83))},ay=klemm(z[0]-g[0],-.38,.38)+sp(1)*.075,ax=klemm(z[1]-g[1]-nick,-.2,.25)+sp(2)*.04;CREW.lid=klemm(ax,0,.3);for(const e of ['eye.L','eye.R'])lok[I[e]]=qk.mul(yq(ay),xq(ax))}
 /* Beine */
 for(const [s,n] of [['.L',1],['.R',0]]){const H=I['upperleg01'+s],Kn=I['lowerleg01'+s],A=I['foot'+s],Ze=I['toe2-1'+s];rigRechnen();const a=R.x[H],hk=vk.sub(R.ort[Kn],R.ort[H]),ka=vk.sub(R.ort[A],R.ort[Kn]),{f,qf,ort:ziel}=knoechel(n,t);
  const pol=[Math.sin(mix(b.h,f.h,.6)),.05,Math.cos(mix(b.h,f.h,.6))],q=gelenk2(a,ziel,vk.len(hk),vk.len(ka),pol,.022);
  R.q[H]=qk.rahmen(hk,[0,0,1],vk.sub(q.m,a),q.p);F[H]=1;R.q[Kn]=qk.rahmen(ka,[0,0,1],vk.sub(q.z,q.m),q.p);F[Kn]=1;R.q[A]=qf;F[A]=1;lok[Ze]=xq(-Math.max(0,f.nick)*.75)}
 rigRechnen();
 /* Arme */
 const kq=yq(b.h),K0=p=>vk.add([b.p[0],0,b.p[1]],qk.rot(kq,p));
 const arm=(s,ziel,pol,hand,flaeche,locker=0)=>{const U=I['upperarm01'+s],E=I['lowerarm01'+s],E2=I['lowerarm02'+s],H=I['wrist'+s],O=R.ort,ue=vk.sub(O[E],O[U]),eh=vk.sub(O[H],O[E]),r=vk.n(ue);let p0=vk.n(vk.add(eh,r,-vk.dot(eh,r)).map(q=>-q));
  const q=gelenk2(R.x[U],ziel,vk.len(ue),vk.len(eh),pol);R.q[U]=qk.rahmen(ue,p0,vk.sub(q.m,R.x[U]),q.p);const r2=vk.n(eh);R.q[E]=qk.rahmen(eh,vk.add(p0,r2,-vk.dot(p0,r2)),vk.sub(q.z,q.m),q.p);F[U]=F[E]=F[E2]=F[H]=1;
  if(locker)hand=vk.n(vk.mix(hand,vk.n(vk.sub(q.z,q.m)),locker*.8));
  /* Hand: Richtung und Handfläche */const m=O[I['finger3-1'+s]],hd=vk.sub(m,O[H]),hn=vk.n(hd),sp=vk.sub(R.ende['finger3-3'+s],m);let fl0=vk.n(vk.add(sp,hn,-vk.dot(sp,hn)));const quer=vk.n(vk.sub(O[I['finger5-1'+s]],O[I['finger2-1'+s]]));let nn=vk.n(vk.x(quer,hn));if(vk.dot(nn,fl0)<0)nn=nn.map(q=>-q);CREW['nn'+s]=nn;CREW['quer'+s]=quer;
  R.q[H]=qk.rahmen(hd,nn,hand,flaeche);
  /* halbe Drehung schon im Unterarm */const rel=qk.mul(qk.inv(R.q[E]),R.q[H]),d=vk.dot([rel[0],rel[1],rel[2]],r2);let w=2*Math.atan2(d,rel[3]);if(w>Math.PI)w-=TAU;if(w<-Math.PI)w+=TAU;R.q[E2]=qk.mul(R.q[E],qk.achse(r2,w*.55))};
 const finger=(s,k,daumen,locker=0,je=0,seit=0)=>{const nn=CREW['nn'+s],O=R.ort,d3=vk.n(vk.sub(O[I['finger3-2'+s]],O[I['finger3-1'+s]]));/* locker: Finger liegen beieinander statt gespreizt */for(let i=2;i<=5;i++)for(let j=1;j<=3;j++){const a=I['finger'+i+'-'+j+s],n=j<3?O[I['finger'+i+'-'+(j+1)+s]]:null,d=n?vk.n(vk.sub(n,O[a])):null;if(d)CREW['fd'+i+s]=d;const ax=vk.n(vk.x(CREW['fd'+i+s],nn)),w=(Array.isArray(k)?k[j-1]:k)*(1+(.12*(je?0:1)+.16*locker)*(i-3))+je*(i-3.5)+locker*.012*Math.sin(t*1.3+i*.8);lok[a]=qk.achse(ax,w);if(j===1&&locker)lok[a]=qk.mul(lok[a],qk.achse(nn,.75*locker*Math.atan2(vk.dot(nn,vk.x(d,d3)),vk.dot(d,d3))))}
  for(let j=1;j<=3;j++){const a=I['finger1-'+j+s],d=j<3?vk.n(vk.sub(O[I['finger1-'+(j+1)+s]],O[a])):vk.n(vk.sub(R.ende['finger1-3'+s],O[a]));lok[a]=qk.achse(vk.n(vk.x(d,nn)),daumen[j-1]);if(j===1&&seit)lok[a]=qk.mul(qk.achse(nn,seit),lok[a]);if(locker&&j<3)lok[a]=qk.mul(qk.achse(vk.n(vk.x(d,d3)),(j===1?.32:.18)*locker),lok[a])}};
 /* Arme hängen ruhig an der Hosennaht; die Hände pendeln nur wenige Zentimeter, als Ausgleich zum Schwanken des Oberkörpers */
 const PENDEL=.010;
 /* links */
 {const sw=-welle(.6)*PENDEL,U=R.x[I['upperarm01.L']],l=qk.rot(kq,[.058-.09*(R.mass.breit-1),-.457*R.mass.arm,.035+sw-greif*.05]);arm('.L',vk.add(U,l),qk.rot(kq,[.35,0,-1]),qk.rot(kq,[.02,-1,.16+sw*.5]),qk.rot(kq,[-1,-.1,-.12]),1);finger('.L',[.09,.15,.10],[.02,.06,.05],1)}
 /* rechts: trägt die Untertasse am Rand, stellt sie ab, zieht die Hand zurück */
 const abst=glatt(3.35,4.35,t),los=glatt(4.74,5.05,t),weg=glatt(5.0,5.95,t),sw=welle(.6)*PENDEL,wackel=Math.sin(phase*2)*.004*v;
 const trag=K0([-.13*R.mass.breit,1.115*R.mass.hoch+wackel+hoch*.6,.43]),ueber=[AB.x,AB.y+.05*(1-glatt(4.15,4.6,t)),AB.z];let T=vk.mix(trag,ueber,abst);T[1]+=Math.sin(abst*Math.PI)*.05;
 const Gr=R===(CREW.mann||{}).rig?GRIFF.er:GRIFF.sie,gab=glatt(3.5,4.1,t),G=Gr.trag.map((x,i)=>mix(x,Gr.ab[i],gab)),hr=vk.n(vk.mix(qk.rot(kq,[.42,G[3],.9]),qk.rot(kq,[.18,G[3],.98]),abst)),up=[0,1,0],hs=vk.n(vk.x(up,hr)),zurTasse=[0,1,2].map(i=>hr[i]*G[0]+hs[i]*G[1]+up[i]*G[2]);
 const griff=vk.sub(T,zurTasse);let Hz=griff;/* waagerecht unter der Untertasse hervor */Hz=vk.add(Hz,vk.n([hr[0],0,hr[2]]),-.13*los);
 const U=R.x[I['upperarm01.R']],frei=vk.add(U,qk.rot(kq,[-.058+.09*(R.mass.breit-1),-.457*R.mass.arm,.035+sw]));Hz=vk.mix(Hz,frei,weg);
 const hd=vk.n(vk.mix(hr,qk.rot(kq,[-.02,-1,.16+sw*.5]),weg)),hf=vk.n(vk.mix(vk.n(vk.add(up,hs,G[4])),qk.rot(kq,[1,-.1,-.12]),weg));
 arm('.R',Hz,vk.n(vk.mix(qk.rot(kq,[-.55,-.75,-.45]),qk.rot(kq,[-.35,0,-1]),weg)),hd,hf,weg);/* erst hebt der Daumen ab, dann gleiten die Finger unter der Untertasse hervor, erst danach wird die Hand locker */const gr=1-glatt(4.98,5.3,t),auf=.35*glatt(4.62,4.76,t);finger('.R',[.09,.15,.10].map((x,i)=>mix(x,G[5+i],gr)),[.02,.06,.05].map((x,i)=>mix(x,G[9+i]+(i?0:auf),gr)),1-gr,G[8]*gr,G[12]*gr);
 rigRechnen();
 /* Tasse */
 const steht=t>=4.62,c=CREW.tasse;if(steht)c.position.set(AB.x,AB.y-.003,AB.z);else{/* folgt der wirklichen Hand, bleibt waagerecht */const h=R.x[I['wrist.R']],q=vk.add(h,zurTasse),k=glatt(4.45,4.61,t);c.position.set(mix(q[0],AB.x,k),mix(q[1],AB.y-.003,k),mix(q[2],AB.z,k))}c.rotation.y=-.9+(steht?0:0);
 CREW.klirr=steht;
 /* Knochen übergeben */
 knochenGeben();
 /* Gesicht */
 const bl=[-.35,.28,1.22,2.2,3.35,5.5,7.05,8.5,9.6].reduce((s,z)=>Math.max(s,Math.exp(-Math.pow((t-z)/.075,2))),0),la=.26+.05*Math.sin(t*.9)+Math.max(.52*gruss,.30*gb),br=.10+.08*Math.sin(t*.7+1)+.55*Math.exp(-Math.pow((t-6.75)/.45,2))+.18*gruss;CREW.morph.brau.forEach(m=>m.influence=br);/* Blick nach unten: das Oberlid geht mit */const zu=Math.max(bl,CREW.lid*1.1);CREW.morph.zu.forEach(m=>m.influence=zu);CREW.morph.lach.forEach(m=>m.influence=la)}

/* ---------- Ablauf ---------- */
function teeBringen(wer=1){if(CREW.an)return;if(!aufBruecke()||!$('dlg').hidden){if($('dlg').hidden)toast('Tee wird auf der Brücke serviert.');return}if(!crewBauen()){toast('Einen Moment, die Crew kommt gleich an Bord.');return}
 if(wer===3&&!CREW.mann){crewMann(()=>teeBringen(3));return}
 CREW.wer=wer;CREW.zuSitz=SITZ.an;Object.assign(CREW,wer===3?CREW.mann:CREW.eins);[TAKT,HUB]=wer===3?GANG.er:GANG.sie;CREW.an=true;CREW.t0=performance.now()-WEG.start*1000;CREW.klirr=false;CREW.geklirrt=false;CREW.blick0={x:K.blick.x,y:K.blick.y};CREW.schwenk=true;crewZeigen(true);CREW.tasse.setEnabled(true);BR.schatten.getShadowMap().refreshRate=1;liftTuer(true)}
/* Tea Time: täglich 17:01 Uhr (Rechnerzeit) kommt der Tee von selbst, einmal am Tag. Läuft im Sekundentakt der Bildanzeige mit, kein eigener Zeitgeber.
   Ist gerade ein Dialog, eine Runde oder die Außenansicht offen, wartet sie bis 17:15. */
const TEEZEIT={ab:17*60+1,bis:17*60+15,tag:null};
function teeZeit(d){const m=d.getHours()*60+d.getMinutes();if(m<TEEZEIT.ab||m>=TEEZEIT.bis)return false;const tag=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 if(TEEZEIT.tag===null)try{TEEZEIT.tag=localStorage.getItem('lernraum_tee')||''}catch(_){TEEZEIT.tag=''}
 if(TEEZEIT.tag===tag||document.hidden||!tHoch||!CREW.bereit||CREW.an||LR.runde||unterwegs()||!aufBruecke()||!$('dlg').hidden)return false;
 teeBringen();if(!CREW.an)return false;TEEZEIT.tag=tag;try{localStorage.setItem('lernraum_tee',tag)}catch(_){}toast('17:01 Uhr · Tea Time');return true}
function crewSchritt(jetzt){if(!CREW.bereit)return;if(CREW.tasse.isEnabled()){CREW.dampf.setFloat('t',jetzt/1000);
  /* Luftzug: sie geht zur Lifttür, der Dampf zieht ihr nach und beruhigt sich langsam wieder */const tz=CREW.an?CREW.fest!=null?CREW.fest:(jetzt-CREW.t0)/1000:99,zz=glatt(WEG.b+.2,WEG.b+1.3,tz)*(1-glatt(WEG.ende-.6,WEG.ende+.3,tz)),/* beim Hereintragen nur ein Hauch, den der Fahrtwind nach rechts wegweht; ab dem Abstellen (4,62 s) steht die Fahne */trag=1-glatt(4.62,5.7,tz),dz=Math.min(.25,Math.max(0,(jetzt-(CREW.zugT||jetzt))/1000));CREW.zugT=jetzt;CREW.zug=(CREW.zug||0)+(zz-(CREW.zug||0))*(1-Math.exp(-dz*(zz>(CREW.zug||0)?3:.9)));CREW.wind=((CREW.wind||0)+(CREW.zug*1.1+trag*3.5)*dz)%500;CREW.dampf.setFloat('weg',CREW.wind);CREW.trag=trag;CREW.dampf.setFloat('an',LICHT.an*(1-.85*trag));CREW.dampf.setFloat('zug',Math.max(CREW.zug,trag)*(.85+.15*Math.sin(jetzt/430)))}
 if(!CREW.an)return;if(CREW.wer===4){drohneSchritt(jetzt);return}const t=CREW.fest!=null?CREW.fest:(jetzt-CREW.t0)/1000;if(K.modus!=='bruecke'||LR.runde||t>WEG.schluss){crewEnde();return}
 /* Tür: auf, wenn sie kommt und geht, dazwischen zu */liftTuer(t<2.1||t>WEG.b+.6&&t<WEG.ende-.2);
 crewHaltung(t);if(CREW.klirr&&!CREW.geklirrt){CREW.geklirrt=true;ton('tasse')}
 /* Blick des Captains folgt sanft, außer man schaut sich selbst um */
 if(zieh)CREW.schwenk=false;if(CREW.schwenk){/* zur Lifttür, mit ihr zum Tee und wieder zurück */const k=glatt(-1,0,t)*(1-glatt(WEG.ende+.4,WEG.schluss-.05,t)),m=glatt(.8,3,t)*(1-glatt(WEG.b+.4,WEG.b+1.9,t)),x=SITZ.an?mix(-2.05,-1.86,m):mix(-.52,-.27,m),y=SITZ.an?.10:-.13;K.blick.x=CREW.blick0.x+(x-CREW.blick0.x)*k;K.blick.y=CREW.blick0.y+(y-CREW.blick0.y)*k}}
/* für „Einstellungen“: welche Uniform steckt wirklich in dieser offizierin.js? */
function uniformArt(){return new Promise(r=>{if(typeof OFFIZIERIN==='undefined'){r('');return}const i=new Image();i.onerror=()=>r('nicht lesbar');i.onload=()=>{const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,n,n);const p=x.getImageData(0,0,n,n).data;let frei=0,hell=0;for(let k=0;k<p.length;k+=4){if(p[k+3]<128)frei++;else if(Math.max(p[k],p[k+1],p[k+2])>50)hell++}r(frei>20?'mit durchsichtigen Stellen':hell<200?'ganz schwarz, nichts durchsichtig':'geschlossen, nichts durchsichtig')};i.src=OFFIZIERIN.tex.stoff})}
function crewEnde(){CREW.an=false;if(CREW.wer===4)drohneEnde();liftTuer(false,true);crewZeigen(false);if(!CREW.klirr)CREW.tasse.setEnabled(false);BR.schatten.getShadowMap().refreshRate=BB.RenderTargetTexture.REFRESHRATE_RENDER_ONCE}
addEventListener('keydown',e=>{const wer=e.key.toLowerCase()==='t'?e.shiftKey?3:1:0;if(!wer||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;if(/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))return;if(!$('dlg').hidden||LR.runde)return;e.preventDefault();teeBringen(wer)});
