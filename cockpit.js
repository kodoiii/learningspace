/* LearningSpace – Brücke des Lernschiffs (Babylon.js, eigener Entwurf). Cockpit-Koordinaten: Mitte des Raums = 0/0/0, vorn = −z, Auge bei 0/2,35/5,3. Winkel w: 0 = vorn, rechts positiv (Grad). */
'use strict';
const BR={g:null,blocker:[],schirme:[],eye:v3(),az:0,dist:30,el:.02,c:{},leucht:[],alle:[]};
const LC={pf:'#ffcc99',or:'#ff9f45',la:'#cc99cc',bl:'#99aaff',hb:'#a9c6ff',ro:'#d9695a',tx:'#f3ece2',dt:'#c2bdd2',aus:'#34313f'};   /* Farben der Bordanzeigen */
const RW=5.8,FENSTER=58,CEY=2.35,CEZ=5.3;

/* ---------- Formen ---------- */
function netz(name,P,N,U,I,mat,opt={}){const m=new BB.Mesh(name,szene),d=new BB.VertexData();d.positions=P;d.normals=N;if(U)d.uvs=U;d.indices=I;d.applyToMesh(m);m.material=mat;m.parent=opt.eltern||BR.g;m.isPickable=!!opt.blk;if(opt.blk){m.userData={art:'blk'};BR.blocker.push(m)}m.receiveShadows=opt.schatten!==false;if(!opt.frei)BR.alle.push(m);if(opt.wirft)BR.werfer.push(m);return m}
/* Drehkörper-Abschnitt: Profil [[r,y],…]; Normale links der Laufrichtung. Kanten hart, rundum weich. glatt=true: auch das Profil weich */
function dreh(name,prof,w0,w1,n,mat,o={}){const P=[],N=[],U=[],I=[],c=o.mitte||[0,0],Rm=o.uvR||RW;let len=0;
 const nk=prof.slice(1).map((q,i)=>{const dr=q[0]-prof[i][0],dy=q[1]-prof[i][1],l=Math.hypot(dr,dy)||1;return [-dy/l,dr/l,l]});
 for(let k=0;k<nk.length;k++){const [nr,ny,l]=nk[k],b0=P.length/3;
  for(let e=0;e<2;e++){const [r,y]=prof[k+e];let qr=nr,qy=ny;if(o.glatt){const z=nk[k+(e?1:-1)];if(z){qr+=z[0];qy+=z[1];const m=Math.hypot(qr,qy)||1;qr/=m;qy/=m}}
   for(let i=0;i<=n;i++){const a=rad(w0+(w1-w0)*i/n),s=Math.sin(a),z=-Math.cos(a);P.push(c[0]+r*s,y,c[1]+r*z);N.push(qr*s,qy,qr*z);if(o.plan)U.push(r*s*o.plan,r*z*o.plan);else if(o.quer)U.push(len+(e?l:0),(i/n)*o.quer);else U.push(a*Rm,len+(e?l:0))}}
  for(let i=0;i<n;i++){const a=b0+i,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}len+=l}
 return netz(name,P,N,U,I,mat,o)}
/* Weicher Körper (Polster): Quader mit großem Radius, frei verformbar; Normalen über alle Kanten geglättet */
function polster(name,w,h,d,r,n,mat,form,o={}){const H=[w/2,h/2,d/2],P=[],U=[],I=[],D=[],t=i=>Math.sin((i/n*2-1)*Math.PI/2);
 const S=[[0,1,2,1],[0,1,2,-1],[2,1,0,1],[2,1,0,-1],[0,2,1,1],[0,2,1,-1]];
 for(const [a,b,c,s] of S){const b0=P.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const q=[0,0,0];q[a]=t(i)*H[a];q[b]=t(j)*H[b];q[c]=s*H[c];
   const k=q.map((x,z)=>klemm(x,-(H[z]-r),H[z]-r)),e=q.map((x,z)=>x-k[z]),l=Math.hypot(...e)||1;let p=k.map((x,z)=>x+e[z]/l*r);const nn=e.map(x=>x/l);U.push(q[a]*(o.uv||3),q[b]*(o.uv||3));
   if(form)p=form(p,nn,H)||p;P.push(...p);D.push(...nn)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b0+j*(n+1)+i,y=x+n+1;I.push(x,y,x+1,x+1,y,y+1)}}
 const N=new Float32Array(P.length),M=new Map(),key=i=>(Math.round(P[i*3]*2e4)+65536)*17179869184+(Math.round(P[i*3+1]*2e4)+65536)*131072+Math.round(P[i*3+2]*2e4)+65536,K=[];for(let i=0;i<P.length/3;i++)K.push(key(i));
 for(let i=0;i<I.length;i+=3){const [A,B2,C]=[I[i]*3,I[i+1]*3,I[i+2]*3],u=[0,1,2].map(z=>P[B2+z]-P[A+z]),v=[0,1,2].map(z=>P[C+z]-P[A+z]);let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];if(x*D[A]+y*D[A+1]+z*D[A+2]<0){x=-x;y=-y;z=-z}
  for(const q of [I[i],I[i+1],I[i+2]]){const g=M.get(K[q])||[0,0,0];g[0]+=x;g[1]+=y;g[2]+=z;M.set(K[q],g)}}
 for(let i=0;i<K.length;i++){const g=M.get(K[i])||[0,1,0],l=Math.hypot(...g)||1;N[i*3]=g[0]/l;N[i*3+1]=g[1]/l;N[i*3+2]=g[2]/l}
 return netz(name,P,N,U,I,mat,o)}
function rohr(name,punkte,r,mat,o={}){const p=o.weich===false?punkte.map(q=>v3(...q)):BB.Curve3.CreateCatmullRomSpline(punkte.map(q=>v3(...q)),o.stufen||8,!!o.zu).getPoints();
 const m=BB.MeshBuilder.CreateTube(name,{path:p,radius:r,radiusFunction:o.rf?(i,d)=>o.rf(i/(p.length-1)):undefined,tessellation:o.seg||12,cap:3,sideOrientation:2},szene);m.material=mat;m.parent=o.eltern||BR.g;m.isPickable=false;m.receiveShadows=true;BR.alle.push(m);if(o.wirft)BR.werfer.push(m);return m}
const ort=(w,r,y)=>[r*Math.sin(rad(w)),y,-r*Math.cos(rad(w))];
/* Leuchtendes Material mit eigener Grundhelligkeit, wird beim Hochfahren und beim Warp gemeinsam geregelt */
function neon(f,k){const key=f+'_'+k;if(BR.c['n'+key])return BR.c['n'+key];const m=leucht('neon'+key,f,k);BR.leucht.push(m);return BR.c['n'+key]=m}

/* ---------- Aufbau ---------- */
function brueckeBauen(){const g=new BB.TransformNode('bruecke',szene);BR.g=g;g.visible=true;BR.werfer=[];
 const M={
  stein:pbr('stein',{stoff:'stein',kachel:[1,1],relief:.35,umg:1}),
  holz:pbr('holz',{stoff:'nuss',kachel:[.62,.62],relief:.7,lack:.35,lackRau:.28}),
  furnier:pbr('furnier',{stoff:'furnier',kachel:[1.5,1],relief:.35,lack:.4,lackRau:.3}),
  lamelle:pbr('lamelle',{stoff:'nuss',kachel:[1,.35],relief:.6}),
  metall:pbr('metall',{stoff:'metall',farbe:0x8d95a3,kachel:[1.2,1.2],relief:.35}),
  dunkel:pbr('dunkel',{stoff:'metall',farbe:0x3b414d,kachel:[1.4,1.4],relief:.4,rau:1.25,met:.55}),
  bronze:pbr('bronze',{stoff:'metall',farbe:0xb98a58,kachel:[2,2],relief:.3,rau:.9}),
  chrom:pbr('chrom',{farbe:0xd8dde6,met:1,rau:.14}),
  putz:pbr('putz',{stoff:'putz',farbe:0xd9d4cc,kachel:[1.3,1.3],relief:.5}),
  filz:pbr('filz',{stoff:'filz',farbe:0x5a6276,kachel:[1.6,1.6],relief:.9,samt:.35}),
  leder:pbr('leder',{stoff:'leder',farbe:0x9a4a26,kachel:[1,1],relief:.75,lack:.18,lackRau:.42}),
  leder2:pbr('leder2',{stoff:'leder',farbe:0x35302f,kachel:[1.2,1.2],relief:.7}),
  schale:pbr('schale',{farbe:0x7d8698,met:.25,rau:.42,lack:1,lackRau:.08}),
  naht:pbr('naht',{farbe:0xe8b483,rau:.7}),
  schwarz:pbr('schwarz',{farbe:0x07080b,met:.2,rau:.35,lack:.6})};
 BR.mat=M;const W0=FENSTER,W1=360-FENSTER;
 /* Boden: polierter Stein, eingelassene Lichtlinien und Metallfugen */
 BR.boden=dreh('boden',[[0,0],[1,0],[2.6,0],[4.2,0],[RW-.12,0]],0,360,128,M.stein,{plan:.34,blk:true});
 for(const [r,b,f,k] of [[2.62,.028,0xffa75a,2.2],[4.55,.02,0x5b9bff,2.0]]){dreh('lichtlinie',[[r-b/2,.004],[r+b/2,.004]],0,360,160,neon(f,k),{schatten:false});for(const s of [-1,1])dreh('fassung',[[r+s*.034-.012,.005],[r+s*.034+.012,.005]],0,360,160,M.metall)}
 for(let i=0;i<24;i++){const a=i*15+7.5;netzPlatte('fuge',a,2.68,4.5,.012,M.bronze)}
 for(let i=0;i<48;i++)netzPlatte('fuge2',i*7.5,4.6,5.5,.008,M.dunkel);
 /* die Ringe lassen die Lifttür frei */
 const wandRing=(n,prof,w0,w1,k,mat,o={})=>{for(const [a,b] of [[w0,LIFT.w-LIFT.b],[LIFT.w+LIFT.b,w1]]){const t=(b-a)/(w1-w0);dreh(n,prof,a,b,Math.ceil(k*t),mat,o.quer?{...o,quer:o.quer*t}:o)}};
 /* Wand: Sockel mit Lichtvoute, gepolsterte Brüstung, dahinter Lichtvoute und Holzlamellen, Gesims */
 wandRing('sockel',[[5.68,0],[5.68,.1],[5.5,.12]],W0,W1,96,M.dunkel);wandRing('sockellicht',[[5.66,.03],[5.66,.075]],W0,W1,96,neon(0xff9a48,2.4),{schatten:false});
 const br=[];for(let i=0;i<=14;i++){const t=i/14;br.push([5.5-.075*Math.sin(t*Math.PI)**.6,.14+.74*t])}
 wandRing('bruestung',br,W0,W1,120,M.filz,{glatt:true,blk:true});
 wandRing('handlauf',[[5.5,.88],[5.4,.9],[5.37,.94],[5.38,.99],[5.42,1.01],[5.56,1.01],[5.6,.98],[5.6,.9]],W0,W1,120,M.furnier,{glatt:true,quer:12});
 wandRing('voutenlicht',[[5.74,1.0],[5.62,1.0]],W0,W1,120,neon(0xffa050,3.2),{schatten:false});
 wandRing('wand',[[5.76,.9],[5.76,3.95]],W0,W1,120,M.dunkel,{blk:true});
 {const l=polster('lamelle',.062,2.86,.06,.014,5,M.lamelle,null,{uv:1.6});const k=[];for(let w=W0+3;w<W1-2;w+=.98){if(Math.abs(w-LIFT.w)<LIFT.b+1.7||Math.abs((w-W0)/24.4-Math.round((w-W0)/24.4))<.075)continue;const p=ort(w,5.69,2.5);k.push(BB.Matrix.RotationY(-rad(w)).multiply(BB.Matrix.Translation(...p)))}l.thinInstanceAdd(k);l.alwaysSelectAsActiveMesh=true}
 for(let i=0;i<=10;i++){const w=W0+i*24.4,q=polster('pilaster',i%10?.2:.3,4.35,.22,.05,8,M.metall,p=>[p[0],p[1],p[2]+.1*glatt(.8,2.1,p[1])],{uv:1.2,wirft:true});const p=ort(w,5.72,2.17);q.position.set(...p);q.rotation.y=-rad(w);
  const s=polster('pilasterlicht',.022,3.0,.012,.005,3,neon(i%10?0x6aa4ff:0xffa75a,1.9),null,{schatten:false});s.parent=q;s.position.set(0,.1,.114)}
 dreh('gesims',[[5.76,3.95],[5.5,3.95],[5.42,4.0],[5.4,4.1],[5.44,4.2],[5.5,4.24]],W0,W1,120,M.metall,{glatt:true});
 /* Fensterfront: Bank mit kühlem Licht, Glas, schlanke gebogene Streben */
 dreh('fensterfuss',[[5.42,0],[5.42,.1],[5.62,.5],[5.62,.62],[5.36,.66]],-W0,W0,80,M.dunkel,{blk:true});
 dreh('fensterlicht',[[5.6,.52],[5.6,.6]],-W0,W0,80,neon(0x5b9bff,2.2),{schatten:false});
 dreh('fensterbank',[[5.36,.66],[5.33,.7],[5.35,.75],[5.42,.77],[5.8,.79],[5.95,.79]],-W0,W0,80,M.furnier,{glatt:true,quer:6});
 dreh('fensterkante',[[5.86,.8],[5.86,.815]],-W0,W0,80,neon(0xffa75a,1.7),{schatten:false});
 dreh('fenstersturz',[[5.95,4.02],[5.7,4.02],[5.6,4.06],[5.52,4.16],[5.5,4.24]],-W0,W0,80,M.metall,{glatt:true});
 for(const w of [-47,47]){const b=[0,1,2,3,4,5,6].map(i=>{const t=i/6;return ort(w+(w>0?-1:1)*1.6*Math.sin(t*Math.PI),5.86-.12*Math.sin(t*Math.PI),.76+3.32*t)});rohr('strebe',b,.05,M.metall,{seg:16,rf:t=>.038+.05*Math.pow(Math.abs(t*2-1),3)});rohr('strebenlicht',b.map(p=>{const k=.987;return [p[0]*k,p[1],p[2]*k]}),.007,neon(0x6aa4ff,1.8),{seg:6})}
 {S3.glasVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;varying vec3 vN;varying vec2 vU;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;vN=mat3(world)*normal;vU=uv;gl_Position=viewProjection*w;}';
  S3.glasFragmentShader='precision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vU;uniform vec3 auge;uniform float an;void main(){vec3 V=normalize(auge-vP);float f=pow(max(1.-abs(dot(normalize(vN),V)),0.),4.);float o=smoothstep(3.1,4.1,vU.y)*.05,u=(1.-smoothstep(.0,.9,vU.y))*.035;float s=smoothstep(.02,.0,abs(fract((vU.x*.6+vU.y*.35))-.5)-.06)*.002;gl_FragColor=vec4(vec3(.45,.62,1.)*(f*.22+s)+vec3(1.,.72,.45)*(o+u)*.5,1.)*an;}';
  const m=new BB.ShaderMaterial('glas',szene,'glas',{attributes:['position','normal','uv'],uniforms:['world','viewProjection','auge','an'],needAlphaBlending:true});m.alphaMode=BB.Engine.ALPHA_ONEONE;m.backFaceCulling=false;m.disableDepthWrite=true;BR.glas=m;const q=dreh('glas',[[5.9,.79],[5.9,4.05]],-W0,W0,64,m,{frei:true});q.alphaIndex=20}
 /* Decke: heller Putz, vom Licht der Vouten gestreift; Kuppel mit Diffusorscheibe */
 dreh('decke1',[[5.5,4.24],[5.46,4.3],[5.2,4.4]],0,360,128,M.metall,{glatt:true});
 dreh('deckenlicht1',[[5.32,4.352],[5.24,4.384]],0,360,128,neon(0x5b93ff,1.7),{schatten:false});
 dreh('decke2',[[5.2,4.4],[4.4,4.46],[4.36,4.42],[4.3,4.42],[4.26,4.47],[3.3,4.52]],0,360,128,M.putz,{blk:true});
 dreh('lippe',[[3.3,4.52],[3.27,4.465],[3.2,4.44],[2.90,4.42],[2.83,4.44],[2.8,4.49],[2.8,4.56]],0,360,192,M.furnier,{glatt:true,quer:8});
 dreh('kuppellicht',[[2.9,4.58],[3.12,4.58]],0,360,128,neon(0xffd2a0,2.6),{schatten:false});
 const ku=[];for(let i=0;i<=16;i++){const t=i/16*Math.PI/2;ku.push([3.2*Math.cos(t),4.6+.62*Math.sin(t)])}dreh('kuppel',ku,0,360,192,M.putz,{glatt:true});
 for(let i=0;i<16;i++){const w=i*22.5,b=[];for(let k=0;k<=8;k++){const t=k/8*Math.PI/2;b.push(ort(w,3.17*Math.cos(t),4.59+.62*Math.sin(t)))}rohr('kuppelrippe',b,.02,M.bronze,{seg:8,stufen:3})}
 dreh('scheibenring',[[1.36,4.84],[1.42,4.78],[1.42,4.72],[1.36,4.69],[1.3,4.7]].map(q=>q).reverse(),0,360,96,M.bronze,{glatt:true});
 {S3.scheibeFragmentShader='precision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vU;uniform float an;void main(){float r=length(vU);float w=.5+.5*cos(atan(vU.x,vU.y)*16.);float s=smoothstep(.96,.86,r)*smoothstep(.30,.36,r);float l=mix(1.,.62+.38*smoothstep(.15,.5,w),s);gl_FragColor=vec4(vec3(1.,.87,.72)*l*(2.9-1.5*r*r)*an,1.);}';S3.scheibeVertexShader=S3.glasVertexShader;
  const m=new BB.ShaderMaterial('scheibe',szene,'scheibe',{attributes:['position','normal','uv'],uniforms:['world','viewProjection','an']});m.backFaceCulling=false;BR.scheibe=m;dreh('scheibe',[[1.32,4.715],[.7,4.70],[0,4.695]],0,360,96,m,{plan:1/1.32,schatten:false})}
 /* Podest: Nussholz mit Metallkante, Licht darunter */
 {const c=[0,1.1];dreh('podest',[[0,.17],[.9,.17],[1.9,.17]],0,360,96,M.furnier,{mitte:c,quer:1,blk:true});dreh('podestkante',[[1.9,.17],[1.905,.178],[1.99,.178],[2.02,.165],[2.02,.12],[1.98,.105]],0,360,96,M.metall,{mitte:c,glatt:true});
  dreh('podestlicht',[[1.98,.1],[1.96,.04]],0,360,96,neon(0xffa050,3.2),{mitte:c,schatten:false});dreh('podestfuss',[[1.95,.1],[1.95,0]],0,360,96,M.schwarz,{mitte:c});dreh('podestlinie',[[1.52,.173],[1.535,.173]],0,360,96,neon(0xffa75a,1.5),{mitte:c,schatten:false})}
 sesselBauen(M);pulteBauen(M);schirmeBauen(M);ablageBauen(M);liftBauen(M);volumenBauen();
 /* Punktlicht von oben mit weichem Schatten */
 const sp=new BB.SpotLight('oben',v3(0,4.66,.1),v3(0,-1,.12),rad(118),1.6,szene);sp.parent=g;sp.diffuse=new BB.Color3(1,.86,.7);sp.specular=sp.diffuse;sp.intensity=9;sp.falloffType=BB.Light.FALLOFF_PHYSICAL;sp.radius=.25;sp.shadowMinZ=.5;sp.shadowMaxZ=7;BR.spot=sp;
 const sg=new BB.ShadowGenerator(1024,sp);sg.usePercentageCloserFiltering=true;sg.filteringQuality=BB.ShadowGenerator.QUALITY_HIGH;sg.bias=.004;sg.normalBias=.01;for(const m of BR.werfer)sg.addShadowCaster(m,true);sg.getShadowMap().refreshRate=BB.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;BR.schatten=sg;
 sp.includedOnlyMeshes=BR.alle;
 for(const m of BR.alle)m.alwaysSelectAsActiveMesh=false;
 konsolenMalen()}
function netzPlatte(name,w,r0,r1,b,mat){const a=rad(w),s=Math.sin(a),c=-Math.cos(a),q=[-c*b/2,s*b/2],P=[],N=[],U=[];for(const r of [r0,r1])for(const k of [-1,1]){P.push(r*s+q[0]*k,.005,r*c+q[1]*k);N.push(0,1,0);U.push(r,k*b)}return netz(name,P,N,U,[0,1,2,2,1,3],mat)}

/* ---------- Turbolift: Schiebetür in der Wand rechts, dahinter eine kleine Kabine ----------
   Die Türflügel sind Stücke eines Rings hinter der Wand (Halbmesser 5,82) und drehen sich um die Raummitte zur Seite. Kabine nur gezeichnet, solange die Tür offen ist. */
const LIFT={w:119,b:8.7,h:3.45,k:0,ziel:0,mitte:6.95,fluegel:[],kabine:null};
function liftBauen(M){const {w,b,h}=LIFT,an=(m,r,y,q=0)=>{m.position.set(...ort(w+q,r,y));m.rotation.y=-rad(w+q);return m};
 for(const s of [-1,1]){const g=new BB.TransformNode('liftfluegel',szene);g.parent=BR.g;LIFT.fluegel.push(g);const a=s<0?w-b-.3:w,e=s<0?w:w+b+.3,o=(x={})=>Object.assign({eltern:g},x);
  dreh('lifttuer',[[5.82,.01],[5.82,h+.03]],a,e,12,M.metall,o({blk:true}));dreh('liftfeld',[[5.82,.5],[5.805,.52],[5.805,h-.42],[5.82,h-.4]],s<0?a+1.6:a+.9,s<0?e-.9:e-1.6,10,M.furnier,o({quer:.9}));
  for(const y of [.5,h-.4])dreh('liftleiste',[[5.815,y-.02],[5.795,y-.012],[5.795,y+.012],[5.815,y+.02]],a,e,12,M.bronze,o());
  an(polster('liftkante',.045,h,.07,.012,4,M.chrom,null,o()),5.835,h/2+.01,s*.24);
  /* Laibung vor und hinter den Flügeln, Lichtleiste */an(polster('liftlaibung',.15,h+.1,.46,.03,8,M.metall,null,{uv:1.2,wirft:true}),5.57,h/2,s*(b+.45));const l=an(polster('liftlicht',.022,h-.3,.012,.005,3,neon(0xffa75a,2),null,{schatten:false}),5.335,h/2,s*(b+.45))}
 dreh('liftsturz',[[5.84,h],[5.42,h],[5.36,h+.04],[5.36,3.95]],w-b-1.1,w+b+1.1,18,M.metall,{blk:true});dreh('liftschwelle',[[5.6,.006],[6.4,.006]],w-b,w+b,14,M.bronze);
 {const t=leinwand(512,96),x=t.getContext();x.fillStyle='#000';x.fillRect(0,0,512,96);x.fillStyle=LC.or;x.beginPath();x.roundRect(4,14,60,68,[34,0,0,34]);x.fill();x.fillRect(452,14,26,68);x.fillStyle=LC.la;x.beginPath();x.roundRect(484,14,24,68,[0,24,24,0]);x.fill();x.fillStyle=LC.pf;x.font='600 62px Antonio,"Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TURBOLIFT',258,51,370);t.update();
  const q=BB.MeshBuilder.CreatePlane('liftschild',{width:.98,height:.184,sideOrientation:2},szene);q.parent=BR.g;an(q,5.345,h+.27);q.material=bildMat(t,1.3);q.isPickable=false;q.alphaIndex=20;BR.pulte.push(q.material)}
 /* Kabine: runder Raum mit Lichtbändern */
 const k=LIFT.kabine=new BB.TransformNode('liftkabine',szene);k.parent=BR.g;const c=ort(w,LIFT.mitte,0),m=[c[0],c[2]],r=1.14,z0=w+180+50,z1=w+540-50,o=(x={})=>Object.assign({eltern:k,mitte:m,schatten:false},x);
 const wand=pbr('liftwand',{stoff:'metall',farbe:0xb9b2a8,kachel:[1.2,1.2],relief:.3});wand.emissiveColor=lin(0x6a5138).scale(.5);
 dreh('liftrund',[[r,0],[r,3.7]],z0,z1,48,wand,o({blk:true,glatt:true}));for(const y of [.35,1.25,2.15,3.05])dreh('liftband',[[r-.012,y-.05],[r-.012,y+.05]],z0+4,z1-4,48,neon(y===2.15?0x8fb4ff:0xffc58a,1.5),o());
 dreh('liftboden',[[0,.004],[r,.004]],0,360,40,M.dunkel,o());dreh('liftdecke',[[r,3.7],[.72,3.7]],0,360,48,wand,o());dreh('liftleuchte',[[.72,3.69],[0,3.69]],0,360,40,neon(0xffe2bd,2.6),o());
 for(const s of [-1,1])an(polster('liftseite',.12,3.7,.44,.03,6,wand,null,{eltern:k,schatten:false}),6.12,1.85,s*(b+.15));
 k.setEnabled(false)}
/* Tür auf oder zu, mit Zischen; sofort = ohne Bewegung (Abbruch) */
function liftTuer(auf,sofort){const z=auf?1:0;if(LIFT.ziel===z&&!sofort)return;LIFT.ziel=z;if(sofort){LIFT.k=z;liftStellen()}else zischen(auf)}
function liftStellen(){const e=glatt(0,1,LIFT.k);LIFT.fluegel.forEach((g,i)=>g.rotation.y=(i?-1:1)*rad(LIFT.b*.985)*e);const an=LIFT.k>0;if(LIFT.kabine.isEnabled(false)!==an)LIFT.kabine.setEnabled(an)}
function liftSchritt(dt){if(LIFT.k===LIFT.ziel)return;LIFT.k=klemm(LIFT.k+Math.sign(LIFT.ziel-LIFT.k)*dt/.55);liftStellen()}
/* Druckluft: gefiltertes Rauschen, am Ende ein leiser Anschlag */
function zischen(auf){if(!spiel().ton)return;/* legt die Tonausgabe an, falls noch nichts zu hören war */ton('');if(!AC)return;try{const t=AC.currentTime+.01,d=.55,n=AC.createBuffer(1,AC.sampleRate*d|0,AC.sampleRate),q=n.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=n;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(auf?1500:3400,t);f.frequency.exponentialRampToValueAtTime(auf?3800:1200,t+d*.8);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.03);g.gain.exponentialRampToValueAtTime(.03,t+.3);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t);
  const o=AC.createOscillator(),h=AC.createGain();o.frequency.setValueAtTime(95,t+.46);o.frequency.exponentialRampToValueAtTime(48,t+.6);h.gain.setValueAtTime(0,t+.45);h.gain.linearRampToValueAtTime(.09,t+.47);h.gain.exponentialRampToValueAtTime(.001,t+.64);o.connect(h).connect(AC.destination);o.start(t+.45);o.stop(t+.66)}catch(_){}}

/* ---------- Kommandosessel ---------- */
function sesselBauen(M){const s=new BB.TransformNode('sessel',szene);s.parent=BR.g;s.position.set(0,.17,1.1);s.rotation.y=-.68;BR.sessel=s;
 /* Klickfläche: hinsetzen */const kb=BB.MeshBuilder.CreateBox('sitzbox',{width:.8,height:1.75,depth:.8},szene);kb.parent=s;kb.position.y=.95;kb.isVisible=false;kb.material=M.schwarz;kb.isPickable=true;kb.userData={art:'konsole',aktion:'sitz',tip:'Kommandosessel · Klick oder Taste S: hinsetzen'};BR.sitzbox=kb;BR.schirme.push(Object.assign(kb,{ohneAnzeige:true}));
 const o=(x={})=>Object.assign({eltern:s,wirft:true},x);
 /* Fuß */
 const f=[[0,.5],[.13,.5],[.15,.47],[.085,.4],[.07,.3],[.075,.2],[.12,.12],[.24,.07],[.38,.045],[.42,.03],[.42,0]];dreh('fuss',f,0,360,48,M.chrom,o({glatt:true}));dreh('fusslicht',[[.425,.012],[.445,.004]],0,360,48,neon(0x6aa4ff,2.2),{eltern:s,schatten:false});
 for(let i=0;i<5;i++){const w=i*72;rohr('fussrippe',[ort(w,.11,.17),ort(w,.2,.105),ort(w,.33,.068),ort(w,.4,.05)],.014,M.bronze,o({seg:8}))}
 /* Sitz: Schale, Kissen mit Längskammern, Seitenwangen */
 const vorn=(p,H)=>{const z=klemm((-p[2]/H[2]-.45)/.55);return -.06*z*z};
 polster('sitzschale',.74,.12,.74,.055,24,M.schale,(p,n,H)=>[p[0]*(1-.08*klemm(-p[2]/H[2])),p[1]+vorn(p,H)+.05*Math.pow(Math.abs(p[0]/H[0]),4),p[2]],o({uv:1.4})).position.set(0,.545,-.02);
 polster('sitz',.56,.17,.68,.075,36,M.leder,(p,n,H)=>{const x=p[0]/H[0],k=n[1]>0?n[1]:0;return [p[0],p[1]+vorn(p,H)+k*(.022*Math.pow(Math.abs(Math.cos(x*Math.PI*2.5)),.45)-.025*(1-x*x)),p[2]]},o()).position.set(0,.665,-.03);
 for(const q of [-1,1])polster('sitzwange',.13,.17,.66,.062,20,M.leder2,(p,n,H)=>[p[0]+q*.02*(p[1]/H[1]),p[1]+vorn(p,H),p[2]],o()).position.set(q*.325,.69,-.02);
 /* Lehne: gebogen, geneigt, Querkammern; Rückenschale mit Lichtnaht */
 const neig=.17,L=new BB.TransformNode('lehne',szene);L.parent=s;L.position.set(0,.72,.3);L.rotation.x=neig;const ol=(x={})=>o(Object.assign({eltern:L},x));
 const breit=y=>1-.13*glatt(.45,1,y)-.1*glatt(.35,0,y);         /* Umriss über die Höhe 0…1 */
 const bogen=(x,y)=>-.17*x*x-.035*Math.sin(y*Math.PI*1.2);       /* seitlich nach vorn, Lendenwölbung */
 polster('lehnschale',.8,1.02,.085,.04,34,M.schale,(p,n,H)=>{const y=p[1]/H[1]*.5+.5,x=p[0]/H[0];return [p[0]*breit(y),p[1],p[2]+bogen(x,y)*1.05+(n[2]>0?.035*(1-x*x)*Math.sin(y*Math.PI):0)]},ol({uv:1.5})).position.set(0,.5,.1);
 polster('lehnkissen',.56,.92,.15,.068,44,M.leder,(p,n,H)=>{const y=p[1]/H[1]*.5+.5,x=p[0]/(.4),k=n[2]<0?-n[2]:0;return [p[0]*breit(y),p[1],p[2]+bogen(x,y)-k*.024*Math.pow(Math.abs(Math.cos(y*Math.PI*6)),.45)]},ol()).position.set(0,.5,0);
 for(const q of [-1,1])polster('lehnwange',.13,.86,.2,.06,26,M.leder,(p,n,H)=>{const y=p[1]/H[1]*.5+.5,xx=(q*.325+p[0])/.4;return [(p[0]+q*.325)*breit(y)-q*.325,p[1],p[2]+bogen(xx,y)-.045*Math.sin(y*Math.PI)]},ol()).position.set(q*.325,.5,.0);
 const umriss=(b,h,k,z)=>{const a=[];for(let i=0;i<40;i++){const t=i/40*TAU,c=Math.cos(t),sn=Math.sin(t),e=.32,x=Math.sign(c)*Math.pow(Math.abs(c),e),y=Math.sign(sn)*Math.pow(Math.abs(sn),e),yy=y*.5*k+.5;a.push([x*b*breit(yy),.5+y*h,bogen(x*b/.4,yy)+z])}return a};
 rohr('naht',umriss(.272,.44,.96,-.052),.0045,M.naht,ol({zu:true,seg:6,stufen:3}));
 rohr('lichtnaht',umriss(.33,.43,.9,.152),.0055,neon(0xffa75a,2.4),{eltern:L,zu:true,seg:6,stufen:3});
 rohr('zierleiste',umriss(.387,.492,1,.1),.009,M.bronze,ol({zu:true,seg:8,stufen:3}));
 for(let i=0;i<5;i++)polster('luftschlitz',.2-.018*i,.013,.02,.006,5,M.schwarz,null,ol()).position.set(0,.2+i*.032,.188);
 {const t=leinwand(256,256),x=t.getContext();x.strokeStyle='#ffc98a';x.lineWidth=7;x.beginPath();x.arc(128,128,88,0,TAU);x.stroke();x.lineWidth=4;x.beginPath();x.ellipse(128,128,112,34,-.5,0,TAU);x.stroke();x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const r=i%2?14:58,a=i*Math.PI/4-Math.PI/2;x.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}x.fill();t.update();
  const e=BB.MeshBuilder.CreatePlane('emblem',{size:.2,sideOrientation:2},szene);e.parent=L;e.position.set(0,.66,.172);e.rotation.x=0;e.material=bildMat(t,1.3);e.isPickable=false;e.alphaIndex=20;e.scaling.x=1;BR.emblem=e.material}
 /* Kopfstütze auf zwei Bügeln */
 for(const q of [-1,1])rohr('buegel',[[q*.085,.94,.06],[q*.085,1.05,.075],[q*.08,1.14,.05]],.012,M.chrom,ol({seg:10}));
 polster('kopfkissen',.4,.23,.13,.06,28,M.leder,(p,n,H)=>{const x=p[0]/H[0],y=p[1]/H[1];return [p[0]*(1-.08*y),p[1],p[2]-.075*x*x+(n[2]<0?.018*Math.exp(-x*x*3):0)]},ol()).position.set(0,1.18,-.0);
 polster('kopfschale',.42,.24,.06,.028,22,M.schale,(p,n,H)=>{const x=p[0]/H[0],y=p[1]/H[1];return [p[0]*(1-.08*y),p[1],p[2]-.075*x*x]},ol({uv:1.4})).position.set(0,1.18,.075);
 /* Armlehnen: Bügel, Polster, Bedienfeld */
 for(const q of [-1,1]){rohr('armbuegel',[[q*.36,.56,.24],[q*.46,.62,.25],[q*.485,.78,.24],[q*.48,.9,.16],[q*.475,.915,0]],.026,M.chrom,o({seg:14}));rohr('armbuegel2',[[q*.36,.54,-.14],[q*.455,.6,-.16],[q*.475,.76,-.18],[q*.475,.9,-.2]],.02,M.chrom,o({seg:14}));
  polster('armschale',.135,.045,.62,.02,16,M.schale,(p,n,H)=>[p[0]*(1+.1*klemm(-p[2]/H[2])),p[1],p[2]],o({uv:2})).position.set(q*.475,.925,-.07);
  polster('armpolster',.12,.06,.34,.028,20,M.leder2,null,o()).position.set(q*.475,.965,.06);
  const t=pultTextur(q*3,256,360),b=polster('armfeld',.115,.012,.2,.005,6,M.schwarz,null,o());b.position.set(q*.475,.953,-.24);const f2=BB.MeshBuilder.CreateGround('armanzeige',{width:.1,height:.18},szene);f2.parent=b;f2.position.y=.0075;f2.material=bildMat(t,1.5);f2.isPickable=false;f2.alphaIndex=30;BR.pulte.push(f2.material)}}

/* ---------- Pulte ---------- */
BR.pulte=[];
function pultTextur(s,W=1024,H=300){const t=leinwand(W,H),x=t.getContext(),r=zufall(Math.round(s*31)+400);x.fillStyle='#000';x.fillRect(0,0,W,H);
 /* Tastenfelder wie auf Bordkonsolen: Bogen, Tastenblöcke mit runden Enden, wenige Anzeigen; je Feld ein Grundton */
 const T=[LC.pf,LC.la,LC.bl,LC.pf,LC.la],n=Math.max(1,Math.round(W/300)),fw=W/n,b=(X,Y,w,h,f,l,re,a=.85)=>{x.globalAlpha=a;x.fillStyle=f;x.beginPath();x.roundRect(X,Y,w,h,[l,re,re,l]);x.fill()};
 for(let k=0;k<n;k++){const X=k*fw+10,Y=12,w=fw-20,h=H-24,f=T[(k+s)%5|0]||LC.pf,sp=34;
  x.globalAlpha=.85;x.fillStyle=f;x.beginPath();x.moveTo(X+w,Y);x.lineTo(X+w,Y+14);x.lineTo(X+sp+20,Y+14);x.quadraticCurveTo(X+sp,Y+14,X+sp,Y+36);x.lineTo(X+sp,Y+h*.45);x.lineTo(X,Y+h*.45);x.lineTo(X,Y+36);x.quadraticCurveTo(X,Y,X+38,Y);x.fill();
  b(X,Y+h*.45+6,sp,h*.25,LC.bl,0,0);b(X,Y+h*.70+12,sp,h*.30-12,f,14,0);
  const ix=X+sp+16,iy=Y+28,iw=w-sp-16,ih=h-28;
  if(k%3===1){const q=Math.min(iw*.5,ih)*.42,cx=ix+q+8,cy=iy+ih/2;x.strokeStyle=LC.hb;x.globalAlpha=.75;for(let i=1;i<4;i++){x.lineWidth=i===3?4:1.5;x.beginPath();x.arc(cx,cy,q*i/3,0,TAU);x.stroke()}x.beginPath();x.moveTo(cx-q*1.1,cy);x.lineTo(cx+q*1.1,cy);x.moveTo(cx,cy-q*1.1);x.lineTo(cx,cy+q*1.1);x.stroke();
   const bx=cx+q+20,bw=ix+iw-bx;for(let j=0;j<4;j++)b(bx,iy+j*ih/4,bw,ih/4-8,j===1?LC.or:LC.bl,16,16)}
  else{const z=Math.max(3,Math.round(ih/58)),sz=Math.max(2,Math.round(iw/74));for(let j=0;j<z;j++)for(let i=0;i<sz;i++){const a=r();if(a<.10)continue;b(ix+i*iw/sz,iy+j*ih/z,iw/sz-7,ih/z-7,a<.17?LC.or:(i+j)%3===0?LC.la:f,i===0?15:3,i===sz-1?15:3,a<.4?.45:.85)}}}
 x.globalAlpha=1;t.update();return t}
function pulteBauen(M){
 const pult=(w0,w1,r,sn)=>{const n=48,k=[[r,0],[r,.08],[r+.1,.14],[r+.16,.6],[r+.02,.7],[r-.05,.745],[r-.05,.775],[r-.02,.79]];
  dreh('pultkorpus',k,w0,w1,n,M.dunkel,{blk:true,wirft:true});dreh('pultlicht',[[r+.166,.52],[r+.17,.585]],w0+.6,w1-.6,n,neon(0x5b9bff,2),{schatten:false});dreh('pultblende',[[r+.098,.2],[r+.142,.5]],w0+1.5,w1-1.5,n,M.furnier,{quer:1});
  dreh('pultplatte',[[r-.02,.79],[r+.55,.93],[r+.6,.93],[r+.62,.9],[r+.62,0]],w0,w1,n,M.schwarz,{blk:true,wirft:true});dreh('pultleiste',[[r-.055,.742],[r-.062,.76],[r-.05,.778]],w0,w1,n,M.bronze,{glatt:true});
  const P=[],N=[],U=[],I=[];for(let e=0;e<2;e++)for(let i=0;i<=n;i++){const w=w0+1.2+(w1-w0-2.4)*i/n,q=ort(w,r+.03+e*.46,.8055+e*.113);P.push(...q);N.push(0,1,0);U.push(i/n,e)}for(let i=0;i<n;i++)I.push(i,i+n+1,i+1,i+1,i+n+1,i+n+2);
  const b=bildMat(pultTextur(sn,1536,300),1.25);BR.pulte.push(b);netz('pultanzeige',P,N,U,I,b,{frei:true}).alphaIndex=30;
  for(const w of [w0,w1]){const P2=[],N2=[],I2=[],a=rad(w),q=(w===w0?-1:1),c=[...k,[r+.55,.93],[r+.62,.9],[r+.62,0]];for(const [rr,y] of c){P2.push(...ort(w,rr,y));N2.push(q*Math.cos(a),0,q*Math.sin(a))}
   const T0=earcut2(c);netz('pultwange',P2,N2,P2.filter((_,i)=>i%3<2),T0,M.metall,{wirft:true})}};
 pult(-50,-11,2.95,1);pult(11,50,2.95,2);pult(66,112,2.75,3);pult(-112,-66,2.75,4)}
/* einfache Ohrenzerlegung für Pultseiten */
function earcut2(p){const I=[],L=p.map((_,i)=>i),fl=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let A=0;p.forEach((q,i)=>{const z=p[(i+1)%p.length];A+=q[0]*z[1]-z[0]*q[1]});const s=Math.sign(A);let g=0;
 while(L.length>3&&g++<500){for(let i=0;i<L.length;i++){const a=L[(i+L.length-1)%L.length],b=L[i],c=L[(i+1)%L.length];if(fl(p[a],p[b],p[c])*s<=0)continue;if(L.some(q=>q!==a&&q!==b&&q!==c&&fl(p[a],p[b],p[q])*s>=0&&fl(p[b],p[c],p[q])*s>=0&&fl(p[c],p[a],p[q])*s>=0))continue;I.push(a,b,c);L.splice(i,1);break}}
 I.push(...L);return I}

/* ---------- Bildschirme: schwebende, gewölbte Glasflächen ohne Ständer ---------- */
S3.schirmVertexShader=`precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=world*vec4(position,1.);vP=w.xyz;gl_Position=viewProjection*w;}`;
S3.schirmFragmentShader=`precision highp float;varying vec2 vU;varying vec3 vP;uniform sampler2D bild;uniform vec3 farbe;uniform float an;uniform float t;uniform float heiss;uniform vec2 mass;
void main(){vec2 u=vU;float auf=clamp(an*1.6-abs(u.y-.5)*1.2,0.,1.);vec4 c=texture2D(bild,u);vec3 k=pow(max(c.rgb,0.),vec3(2.2));
 vec2 q=min(u,1.-u)*mass;float rand=min(q.x,q.y);float ecke=(q.x+q.y);float innen=exp(-rand*26.);
 float zeile=.94+.06*sin(u.y*mass.y*900.);float lauf=exp(-pow((fract(u.y+t*.07)-.5)*9.,2.))*.05;
 float hl=max(k.r,max(k.g,k.b));vec3 f=k*(.98+.12*hl)*zeile+farbe*(innen*.12+lauf*.5+.006)*(1.+heiss*1.6);
 gl_FragColor=vec4(f*c.a,c.a)*auf*step(.001,c.a);}`;
S3.scheinFragmentShader=`precision highp float;varying vec2 vU;varying vec3 vP;uniform vec3 farbe;uniform float an;uniform float t;void main(){float x=abs(vU.x-.5)*2.;float a=pow(clamp(1.-vU.y,0.,1.),1.6)*(1.-smoothstep(.55,1.,x));a*=.8+.2*sin(vU.x*140.+t*.6)*sin(vU.x*57.-t*.9);gl_FragColor=vec4(farbe*a*.36*an,1.);}`;S3.scheinVertexShader=S3.schirmVertexShader;
/* gewölbte Fläche der Breite w, Höhe h, Wölbungsradius R (zum Betrachter hin), Schauseite +z */
function woelb(name,w,h,R,mat,o={}){const n=36,m=o.rv?12:1,P=[],N=[],U=[],I=[];for(let e=0;e<=m;e++)for(let i=0;i<=n;i++){const a=(i/n-.5)*w/R,y=(e/m-.5)*h,z=o.rv?y*y/(2*o.rv):0,q=vk3(-Math.sin(a),o.rv?-y/o.rv:0,Math.cos(a));P.push(R*Math.sin(a)*(o.unten&&!e?o.unten:1),y,R*(1-Math.cos(a))+z);N.push(...q);U.push(i/n,e/m)}for(let e=0;e<m;e++)for(let i=0;i<n;i++){const k=e*(n+1)+i;I.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}return netz(name,P,N,U,I,mat,o)}
const vk3=(x,y,z)=>{const l=Math.hypot(x,y,z);return [x/l,y/l,z/l]};
function schirmeBauen(M){LICHT.schirme=[];
 const schirm=(name,w,h,cw,ch,pos,ry,rx,farbe,aktion,tip,o={})=>{const t=leinwand(cw,ch),c=lin(farbe),R=o.R||3.2,Rv=o.Rv||3,k=new BB.TransformNode('schirm_'+name,szene);k.parent=BR.g;k.position.set(...pos);k.rotation.set(rx||0,ry||0,0);const k0=new BB.TransformNode('fuss_'+name,szene);k0.parent=BR.g;k0.position.copyFrom(k.position);k0.rotation.copyFrom(k.rotation);
  const m=new BB.ShaderMaterial('schirm',szene,'schirm',{attributes:['position','uv'],uniforms:['world','viewProjection','farbe','an','t','heiss','mass'],samplers:['bild'],needAlphaBlending:true});m.setTexture('bild',t);m.setColor3('farbe',c);m.setFloat('an',1);m.setFloat('t',0);m.setFloat('heiss',0);m.setVector2('mass',new BB.Vector2(w,h));m.backFaceCulling=false;m.alphaMode=BB.Engine.ALPHA_PREMULTIPLIED;
  const q=woelb('konsole_'+name,w,h,R,m,{eltern:k,frei:true,rv:Rv});q.isPickable=true;q.alphaIndex=40;q.userData={art:'konsole',aktion,tip};BR.schirme.push(q);
  /* Rahmen: feine Metallkante mit runden Ecken, folgt der Wölbung */
  const e=Math.min(30/ch*h*(cw/980>1?1:cw/980+.35),h*.12),W=w/2,H=h/2,ps=[],pt=(x,y,z=0)=>[R*Math.sin(x/R),y,R*(1-Math.cos(x/R))+y*y/(2*Rv)+z];
  const kette=(x0,y0,x1,y1)=>{const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/.07));for(let i=0;i<n;i++)ps.push(pt(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))},bogen=(cx,cy,w0)=>{for(let i=0;i<7;i++){const a=w0-i/7*Math.PI/2;ps.push(pt(cx+Math.cos(a)*e,cy+Math.sin(a)*e))}};
  kette(-W+e,H,W-e,H);bogen(W-e,H-e,Math.PI/2);kette(W,H-e,W,-H+e);bogen(W-e,-H+e,0);kette(W-e,-H,-W+e,-H);bogen(-W+e,-H+e,-Math.PI/2);kette(-W,-H+e,-W,H-e);bogen(-W+e,H-e,Math.PI);ps.push(ps[0]);BR.c.ecke=e;
  rohr('rahmen',ps.map(p=>[p[0]*1.004,p[1]*1.006,p[2]-.008]),.011,M.metall,{eltern:k,weich:false,seg:8});rohr('rahmenlicht',ps,.0042,neon(farbe,1.7),{eltern:k,weich:false,seg:6});
  if(o.schein){const sm=new BB.ShaderMaterial('schein',szene,'schein',{attributes:['position','uv'],uniforms:['world','viewProjection','farbe','an','t'],needAlphaBlending:true});sm.setColor3('farbe',c);sm.setFloat('an',1);sm.setFloat('t',0);sm.alphaMode=BB.Engine.ALPHA_ONEONE;sm.backFaceCulling=false;sm.disableDepthWrite=true;const z=woelb('schein',w*.98,o.schein,R,sm,{eltern:k0,frei:true,unten:.82});z.position.y=-H-o.schein/2-.01;z.position.z=H*H/(2*Rv);z.alphaIndex=35;BR.schein=(BR.schein||[]).concat(sm);
   polster('projektor',w*.84,.03,.07,.013,10,M.metall,p=>[p[0],p[1],p[2]+R*(1-Math.cos(p[0]/R))+H*H/(2*Rv)],{eltern:k0,wirft:true}).position.y=-H-o.schein-.02;polster('projektorlicht',w*.78,.008,.02,.003,8,neon(farbe,3),p=>[p[0],p[1],p[2]+R*(1-Math.cos(p[0]/R))+H*H/(2*Rv)],{eltern:k0,schatten:false}).position.y=-H-o.schein-.002}
  if(o.licht){const f=[c.r,c.g,c.b],mx=Math.max(...f);LICHT.schirme.push({p:pos,f:f.map(x=>.25+.75*x/mx),k:o.licht})}
  BR.c[name]={t,w:cw,h:ch,m,mesh:q,k,k0,bm:w,hm:h,vor:0,seit:0,licht:o.licht?LICHT.schirme[LICHT.schirme.length-1]:null,licht0:o.licht}};
 schirm('haupt',3.7,.83,1280,287,[0,3.98,-3.55],0,.16,0xffcc99,'dran','Auftrag des Tages · Klick: „Was ist dran?“',{R:4,Rv:3,licht:.5});
 BR.schildTeile=[BR.c.haupt.k];for(const x of [-1.25,1.25])BR.schildTeile.push(rohr('aufhaengung',[[x,4.34,-3.5],[x,4.42,-3.52],[x,4.5,-3.56]],.014,M.bronze,{seg:8}));
 /* Seitenschirme: gleicher Mittelpunkt wie die Konsolen, folgen also genau deren Bogen (Konsole 66–112°, Schirm 67–107°) */
 const Rs=3.1,seite=(n,w,...r)=>schirm(n,2.16,1.25,980,700,ort(w,Rs,1.73),-rad(w),0,...r,{schein:.2,licht:.55,R:Rs,Rv:2.6});
 seite('status',-87,0x99aaff,'ziel','Bordstatus · Klick: Tagesziel ändern');seite('kurs',87,0xcc99cc,'kurs','Kursplan')}

/* Seitenschirm unter der Maus löst sich von der Konsole, kommt auf halbe Entfernung heran (doppelt so groß) und dreht sich senkrecht zum Betrachter; bleibt dabei ganz im Bild */
function schirmeHeben(dt,frei){const eye=SITZ.jetzt,sk=glatt(.5,1,SITZ.k)*SITZ.f,asp=maschine.getRenderWidth()/maschine.getRenderHeight(),vh=kam.fov/2,hh=Math.atan(Math.tan(vh)*asp);
 for(const n of ['status','kurs']){const c=BR.c[n],will=frei&&WELT.heiss===c.mesh;c.seit=will===c.will?c.seit+dt:0;c.will=will;if(c.seit>(will?.10:.25))c.vor=klemm(c.vor+(will?dt:-dt)/.35);
  const g=glatt(0,1,c.vor),a=c.k0.position.clone(),b=c.k0.rotation.clone();let m=1;if(sk>.001){/* im Sitzen kommen sie nach vorn */const z=sitzSchirm(n,hh);BB.Vector3.LerpToRef(a,v3(...z.p),sk,a);b.x=mix(b.x,z.r[0],sk);b.y=mix(b.y,z.r[1],sk);m=mix(1,z.m,sk)}
  if(c.k.scaling.x!==m)c.k.scaling.setAll(m);if(!g){c.k.position.copyFrom(a);c.k.rotation.copyFrom(b);if(c.war){c.mesh.alphaIndex=40;c.war=false}continue}c.war=true;c.mesh.alphaIndex=70;
  const d=[a.x-eye[0],a.y-eye[1],a.z-eye[2]],l=Math.hypot(...d)/2,rh=Math.atan(c.bm*m/2/l)+.02,rv=Math.atan(c.hm*m/2/l)+.02,mh=-K.bl.x,mv=K.bl.y;
  const w=klemm(Math.atan2(d[0],-d[2]),mh-Math.max(0,hh-rh),mh+Math.max(0,hh-rh)),e=klemm(Math.asin(d[1]/l/2),mv-Math.max(0,vh-rv),mv+Math.max(0,vh-rv)),r=[Math.cos(e)*Math.sin(w),Math.sin(e),-Math.cos(e)*Math.cos(w)];
  c.k.position.set(mix(a.x,eye[0]+r[0]*l,g),mix(a.y,eye[1]+r[1]*l,g),mix(a.z,eye[2]+r[2]*l,g));c.k.rotation.set(mix(b.x,e,g),mix(b.y,-w,g),0)}
 const z=BR.c.kurs.vor>.5&&WELT.heiss===BR.c.kurs.mesh?WELT.zeile:null;if(z!==BR.zeile){BR.zeile=z;konsolenMalen()}}

/* Begrüßungsschild: 8 s sichtbar (Dialoge zählen nicht), danach ganz weg; Taste B holt es zurück */
const SCHILDAN={an:true,v:1,t:0,dauer:8};
function schildUm(){SCHILDAN.an=!SCHILDAN.an;SCHILDAN.t=0}
function schildSchritt(dt,zaehlt){const s=SCHILDAN,c=BR.c.haupt;if(s.an&&zaehlt&&(s.t+=dt)>s.dauer)s.an=false;s.v=klemm(s.v+(s.an?dt:-dt)/.7);const da=s.v>0;for(const q of BR.schildTeile)if(q.isEnabled(false)!==da)q.setEnabled(da);
 c.k.scaling.y=Math.max(.001,glatt(0,.45,s.v));c.licht.k=c.licht0*s.v;return glatt(.35,1,s.v)}
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='b'||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')||!$('dlg').hidden||LR.runde)return;schildUm()});

/* ---------- Volumetrisches Licht: Strahlen durch den Raum abgetastet, begrenzt durch die Tiefenkarte ---------- */
S3.volumenVertexShader='precision highp float;attribute vec3 position;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;gl_Position=viewProjection*w;}';
S3.volumenFragmentShader=`precision highp float;varying vec3 vP;uniform vec3 auge;uniform vec3 blick;uniform sampler2D tiefe;uniform vec2 bild;uniform float t;uniform float an;uniform float schritte;uniform float korn;uniform float anteil;${LICHT_GLSL}
vec3 rlLokal(vec3 w){vec3 d=w-rlOrt.xyz;return vec3(d.x*rlDreh.x-d.z*rlDreh.y,d.y,d.x*rlDreh.y+d.z*rlDreh.x);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float strecke(vec3 p,vec3 a,vec3 b,float r){vec3 u=b-a;float k=clamp(dot(p-a,u)/dot(u,u),0.,1.);return length(p-a-u*k)-r;}
vec3 streu(vec3 p){float r=length(p.xz);vec2 d=p.xz/max(r,.001);float wand=1.-smoothstep(.44,.56,-d.y);vec3 e=vec3(0.);
 /* Lichtkegel der Deckenscheibe mit Strahlen aus den Lamellen */
 float h=4.7-p.y,k=1.2+h*.36;float kegel=(1.-smoothstep(k*.35,k,r))*exp(-h*.62)*step(0.,h)*smoothstep(.6,2.6,length(p-rlLokal(auge)));float a=atan(p.x,p.z);
 float str=.35+.65*smoothstep(.25,.85,.5+.5*cos(a*16.))*smoothstep(.12,.5,r/k)+.45*(1.-smoothstep(.0,.35,r/k));
 vec3 q=p-vec3(0.,.17,1.1);float sch=smoothstep(-.05,.55,strecke(q,vec3(0.,.7,0.),vec3(0.,1.75,.35),.36))+step(1.9,q.y);sch=q.y<.75?mix(clamp(sch,0.,1.),smoothstep(.3,.75,length(q.xz)),.85):clamp(sch,0.,1.);
 e+=rlDecke*kegel*str*2.1*sch;
 /* Wandvoute: Lichtschleier vor den Lamellen */
 float dw=5.7-r;e+=rlWarm*wand*exp(-dw*dw*5.)*.95*smoothstep(1.,1.12,p.y)*exp(-(p.y-1.05)*1.05);
 /* Kuppel und Fensterbank */
 e+=rlDecke*.30*smoothstep(4.4,4.7,p.y)*smoothstep(1.4,2.9,r)*(1.-smoothstep(2.95,3.2,r));
 e+=rlKalt*(1.-wand)*.42*exp(-pow((r-5.3)*2.6,2.))*exp(-abs(p.y-.45)*4.);
 /* Podestkante */
 float z=length(p.xz-vec2(0.,1.1))-2.05;e+=rlWarm*.55*exp(-z*z*26.)*exp(-p.y*8.);
 /* Bildschirme */
 vec3 s=rlS0.xyz-p;e+=rlF0*rlS0.w*.10/(.30+dot(s,s));s=rlS1.xyz-p;e+=rlF1*rlS1.w*.20/(.35+dot(s,s));s=rlS2.xyz-p;e+=rlF2*rlS2.w*.20/(.35+dot(s,s));
 return e;}
void main(){vec3 D=vP-auge;float L=length(D);D/=L;float zt=abs(texture2D(tiefe,gl_FragCoord.xy/bild).r);   /* rechtshändig: Tiefe negativ */float c=max(dot(D,blick),.05);float bis=zt<=0.?30.:zt/c;
 vec3 o=rlLokal(auge),d=vec3(D.x*rlDreh.x-D.z*rlDreh.y,D.y,D.x*rlDreh.y+D.z*rlDreh.x);
 float A=dot(d.xz,d.xz),B=dot(o.xz,d.xz),C=dot(o.xz,o.xz)-5.75*5.75;float aus=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-4);bis=min(bis,aus);
 float dt=bis/schritte;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*korn,vec2(.06711056,.00583715))));vec3 S=vec3(0.);
 for(int i=0;i<40;i++){if(float(i)>=schritte)break;vec3 p=o+d*dt*(float(i)+j);float n=.45+1.1*n3(p*1.5+vec3(t*.05,-t*.035,t*.03))*n3(p*4.1-vec3(0.,t*.05,0.))*1.9;S+=streu(p)*n;}
 gl_FragColor=vec4(S*dt*.062*an*(1.+rlDreh.w*1.4),anteil);}`;
S3.schachtFragmentShader='precision highp float;uniform sampler2D licht;uniform vec2 bild;void main(){gl_FragColor=vec4(texture2D(licht,gl_FragCoord.xy/bild).rgb,1.);}';S3.schachtVertexShader=S3.volumenVertexShader;
function volumenBauen(){const m=BB.MeshBuilder.CreateCylinder('volumen',{height:6,diameter:13,tessellation:32,sideOrientation:2},szene);m.parent=BR.g;m.position.y=2.5;m.isPickable=false;m.alphaIndex=1000;m.alwaysSelectAsActiveMesh=true;
 const t=new BB.ShaderMaterial('volumen',szene,'volumen',{attributes:['position'],uniforms:['world','viewProjection','auge','blick','bild','t','an','schritte','korn','anteil',...LICHT_NAMEN],samplers:['tiefe'],needAlphaBlending:true}),z=new BB.ShaderMaterial('schacht',szene,'schacht',{attributes:['position'],uniforms:['world','viewProjection','bild'],samplers:['licht'],needAlphaBlending:true});t.alphaMode=BB.Engine.ALPHA_COMBINE;z.alphaMode=BB.Engine.ALPHA_ONEONE;for(const q of [t,z]){q.disableDepthWrite=true;q.depthFunction=BB.Constants.ALWAYS;q.backFaceCulling=true;q.cullBackFaces=true}t.setFloat('schritte',28);t.setFloat('an',1);m.material=z;BR.vol=m;SCHACHT.t=t;SCHACHT.z=z;
 t.onBindObservable.add(()=>{const e=t.getEffect();if(e)lichtWerte((n,a,b,c,d)=>e.setFloat4(n,a,b,c,d),(n,a,b,c)=>e.setFloat3(n,a,b,c))})}

/* Die Lichtschächte liegen in einem eigenen Bild. Neu gerechnet wird nur, wenn sich Kamera, Licht, Schirme, Lifttür oder Crew bewegen. Steht alles, mitteln sich 16 Bilder (das Korn verschwindet),
   danach bleibt es stehen und kostet nur einen Texturzugriff; der Dunst treibt dann nicht weiter (eigene Uhr, damit er beim Weiterlaufen nicht springt). */
const SCHACHT={bild:null,b:0,h:0,k:0,mittel:16,alt:[],neu:true,zeit:0,korn:0,gerechnet:0};
function schachtWeg(){const s=SCHACHT;if(!s.bild)return;const L=szene.customRenderTargets,i=L.indexOf(s.bild);if(i>=0)L.splice(i,1);s.bild.dispose();s.bild=null}
function schachtSchritt(dt){const s=SCHACHT,b=maschine.getRenderWidth(),h=maschine.getRenderHeight(),T=TIEFE.getDepthMap();
 if(!s.bild||s.b!==b||s.h!==h){schachtWeg();s.b=b;s.h=h;s.neu=true;s.alt=[];const r=s.bild=new BB.RenderTargetTexture('schacht',{width:b,height:h},szene,{generateMipMaps:false,type:BB.Constants.TEXTURETYPE_HALF_FLOAT,samplingMode:BB.Constants.TEXTURE_NEAREST_SAMPLINGMODE,generateDepthBuffer:false});
  r.renderList=[BR.vol];r.setMaterialForRendering(BR.vol,s.t);r.refreshRate=0;r.onClearObservable.add(m=>{if(s.k<=1)m.clear(new BB.Color4(0,0,0,0),true,false,false)});szene.customRenderTargets.push(r);s.z.setTexture('licht',r);s.z.setVector2('bild',new BB.Vector2(b,h));s.t.setVector2('bild',new BB.Vector2(b,h));s.t.setTexture('tiefe',T)}
 const p=kam.position,N=[p.x,p.y,p.z,K.richt.x*4,K.richt.y*4,K.richt.z*4,kam.fov*4,LIFT.k,GRAFIK.stufe];lichtWerte((n,x,y,z,w)=>N.push(x,y,n==='rlDreh'?0:z,w),(n,x,y,z)=>N.push(x,y,z));for(const n of ['status','kurs']){const k=BR.c[n].k;N.push(k.position.x,k.position.y,k.position.z,k.rotation.x,k.rotation.y,k.scaling.x)}
 if(CREW.an||N.length!==s.alt.length||N.some((x,i)=>Math.abs(x-s.alt[i])>5e-4)){s.alt=N;s.k=0;s.neu=true}
 else if(s.neu){/* erstes stehendes Bild: Tiefenbild auffrischen, neu mitteln */s.neu=false;s.k=0;T.resetRefreshCounter()}
 if(s.k>=s.mittel)return;s.zeit+=dt;s.korn=(s.korn+1)%64;const t=s.t;t.setVector3('auge',p);t.setVector3('blick',K.richt);t.setFloat('t',s.zeit);t.setFloat('korn',s.korn);
 if(!s.bild.isReadyForRendering()){s.k=0;return}s.k++;s.gerechnet++;t.setFloat('anteil',1/s.k);s.bild.resetRefreshCounter()}

/* ---------- Lage, Anzeigen ---------- */
/* Die Brücke steht fest; der angeflogene Planet liegt im Ursprung, vom Sessel aus etwas links oben (7,5°/1,5°) */
function brueckeSetzen(){if(BR.g)return;brueckeBauen();BR.az=0;BR.dist=27;BR.el=0;BR.ziel=v3(BR.dist*Math.tan(rad(7.5)),-BR.dist*Math.tan(rad(1.5)),0);
 BR.eye.set(BR.ziel.x,BR.ziel.y,BR.dist);BR.g.position.set(BR.ziel.x,BR.ziel.y-CEY,BR.dist-CEZ);BR.g.computeWorldMatrix(true);LICHT.pos.copyFrom(BR.g.position);LICHT.c=1;LICHT.s=0;himmelDrehen(0);umgebungNeu()}
/* Anzeigen: schwarze Tafel, Bogenrahmen links und oben, Schrift Antonio, wenige Farben */
function tafel(n,titel,f1,f2,bogen=52){const {t,w,h}=BR.c[n],x=t.getContext(),f=n==='status'||n==='kurs'?w/700:1,W=w/f,H=h/f;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.scale(f,f);
 x.beginPath();x.roundRect(0,0,W,H,Math.min(30,H*.12));x.fillStyle='rgba(0,0,0,.988)';x.fill();const X=16,Y=16,L=30,g=6;
 x.font='600 34px Antonio, sans-serif';x.letterSpacing='2px';const tw=titel?x.measureText(titel).width+24:0;x.letterSpacing='0px';
 x.fillStyle=f1;const y1=Y+L+(H-2*Y)*.32;x.beginPath();x.moveTo(X+44,Y);x.lineTo(W-X-26-tw,Y);x.lineTo(W-X-26-tw,Y+L);x.lineTo(X+bogen+24,Y+L);x.quadraticCurveTo(X+bogen,Y+L,X+bogen,Y+L+24);x.lineTo(X+bogen,y1);x.lineTo(X,y1);x.lineTo(X,Y+44);x.quadraticCurveTo(X,Y,X+44,Y);x.fill();
 x.beginPath();x.roundRect(W-X-20,Y,20,L,[0,15,15,0]);x.fill();if(titel)text(x,titel,W-X-14-tw,Y+L-1,34,f1,'600',0,'2px');
 const y2=Y+(H-2*Y)*.72;x.fillStyle=f2;x.fillRect(X,y1+g,bogen,y2-y1-g);x.fillStyle=f1;x.beginPath();x.roundRect(X,y2+g,bogen,H-Y-y2-g,[0,0,0,28]);x.fill();return x}
function strich(x,X,Y,W,H,k,f){x.fillStyle=LC.aus;x.fillRect(X,Y,W,H);x.fillStyle=f;x.fillRect(X,Y,W*klemm(k),H)}
function text(x,t,X,Y,px,farbe,gew='600',mitte,sp='0px',breit){x.font=gew+' '+px+'px Antonio, "Arial Narrow", sans-serif';x.letterSpacing=sp;x.fillStyle=farbe;x.textAlign=mitte?'center':'left';breit?x.fillText(t,X,Y,breit):x.fillText(t,X,Y);x.textAlign='left';x.letterSpacing='0px'}
const KURS={y:74,h:51};
/* Zeile des Kursplans unter dem Mauszeiger (Bildkoordinaten u/v) */
function kursZeile(uv){if(!uv)return null;const i=Math.floor(((1-uv.y)*500-KURS.y)/KURS.h),o=faecherListe()[i];return uv.x*700>80&&o||null}
function konsolenMalen(){if(!BR.g)return;const S=spiel(),A=LR.daten.fragen,j=Date.now(),lv=level(S.xp),heute=S.tage[tagKey()]||0,F=gliederung();
 const schiff=(S.schiff||'LearningSpace').toUpperCase(),dran=A.filter(q=>faellig(q,j)).length,neu=A.filter(q=>!q.box).length;
 {const {t,w,h}=BR.c.haupt,x=t.getContext();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.beginPath();x.roundRect(0,0,w,h,30);x.fillStyle='rgba(0,0,0,.985)';x.fill();
  const n='LS '+schiff;x.font='600 44px Antonio, sans-serif';x.letterSpacing='6px';const tw=x.measureText(n).width/2+26;x.letterSpacing='0px';
  for(const q of [0,1]){x.fillStyle=LC.pf;x.beginPath();x.roundRect(q?w/2+tw:24,24,w/2-tw-24,30,q?[0,15,15,0]:[15,0,0,15]);x.fill();x.fillStyle=LC.la;x.beginPath();x.roundRect(q?w/2+4:24,h-40,w/2-28,14,q?[0,7,7,0]:[7,0,0,7]);x.fill()}
  text(x,n,w/2,56,44,LC.or,'600',1,'6px');text(x,LR.daten.name?'WILLKOMMEN AN BORD, COMMANDER '+LR.daten.name.toUpperCase():'WILLKOMMEN AN BORD',w/2,146,64,'#ffffff','600',1,'2px',w-90);
  text(x,A.length?dran+neu?(dran?dran+' FRAGEN FÄLLIG   ·   ':'')+neu+' NEU   ·   HEUTE '+Math.min(heute,S.ziel)+' VON '+S.ziel:'ALLES GELERNT, WAS HEUTE DRAN IST':'NOCH KEINE FRAGEN AN BORD',w/2,218,42,LC.pf,'400',1,'1px');t.update()}
 let x=tafel('status','BORDSTATUS',LC.bl,LC.la);const anteil=(S.xp-levelXp(lv))/(levelXp(lv+1)-levelXp(lv)),X=100;
 text(x,'LEVEL',X,112,28,LC.dt,'400',0,'1px');text(x,String(lv),X,232,118,LC.or);
 text(x,S.xp+' PUNKTE',260,146,38,LC.tx);strich(x,260,164,410,16,anteil,LC.or);text(x,'NOCH '+(levelXp(lv+1)-S.xp)+' BIS LEVEL '+(lv+1),260,222,28,LC.dt,'400');
 text(x,'TAGE IN FOLGE',X,312,28,LC.dt,'400',0,'1px');text(x,String(serie()),X,384,64,LC.tx);
 text(x,'HEUTE',360,312,28,LC.dt,'400',0,'1px');text(x,Math.min(heute,S.ziel)+' / '+S.ziel,360,384,64,LC.tx);strich(x,X,418,570,16,heute/S.ziel,LC.bl);BR.c.status.t.update();
 x=tafel('kurs','KURSPLAN',LC.la,LC.bl);text(x,'PRÜFUNG EINTRAGEN',96,41,25,'#000','600',0,'1px');
 faecherListe().forEach(({fach,leer},i)=>{const y=KURS.y+i*KURS.h,Q=leer?[]:[...F.get(fach).values()].flat(),pt=pruefTage(fach),an=fach===WELT.fach,ok=Q.filter(q=>q.box>=4).length;
  if(BR.zeile===fach){x.fillStyle='rgba(153,170,255,.22)';x.fillRect(148,y+2,530,KURS.h-4)}
  x.fillStyle=an?LC.or:leer?LC.aus:LC.la;x.beginPath();x.roundRect(88,y+5,56,KURS.h-10,[20,0,0,20]);x.fill();text(x,String(i+1),119,y+37,28,leer&&!an?LC.dt:'#000','600',1);
  text(x,(S.erfolge['boss:'+fach]?'★ ':'')+fach.toUpperCase(),160,y+38,33,an?'#ffffff':leer?LC.dt:LC.pf,'600',0,'1px',250);
  if(pt!=null&&pt>=0)text(x,tageText(pt).toUpperCase(),440,y+35,24,pt<=3?LC.ro:LC.or,'400',0,'0px',120);else if(!leer)strich(x,440,y+22,130,8,Q.reduce((s,q)=>s+q.box,0)/(5*Q.length),LC.pf);
  text(x,leer?'LEER':ok+' / '+Q.length,590,y+36,26,LC.dt,'400',0,'0px',90)});BR.c.kurs.t.update();}
