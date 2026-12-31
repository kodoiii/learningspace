/* LearningSpace – Planetensystem, Kamera, Effekte, Bildaufbereitung, Schleife (Babylon.js). */
'use strict';
/* ---------- Licht draußen ---------- */
const sonne=new BB.DirectionalLight('sonne',v3(-.45,-.62,-.5).normalize(),szene);sonne.diffuse=new BB.Color3(1,.93,.82);sonne.specular=sonne.diffuse;sonne.intensity=3.4;
const himmelLicht=new BB.HemisphericLight('himmelLicht',v3(0,1,0),szene);himmelLicht.diffuse=new BB.Color3(.42,.55,.95);himmelLicht.groundColor=new BB.Color3(.34,.20,.12);himmelLicht.specular=BB.Color3.Black();himmelLicht.intensity=.75;
const gruppe=new BB.TransformNode('inseln',szene);
const DRAUSSEN=[];/* Planeten, Kristalle und Gegner rechnen ihr Licht selbst; eingeschaltet würden beide Lichter nur jedes Material der Brücke zusätzlich belasten */
sonne.setEnabled(false);himmelLicht.setEnabled(false);
/* Raumstationen (stationen.js), Stufen: grau, rot, orange, gelb, grün, gold */
const MAT=FARBE.map((f,i)=>{const m=new BB.ShaderMaterial('station'+i,szene,'station',{attributes:['position','normal','color'],uniforms:['world','viewProjection','auge','so','farbe','glut','t']});m.setColor3('farbe',lin(f));m.setFloat('glut',[.14,.8,.8,.75,.75,1.15][i]);m.backFaceCulling=false;return m});

/* ---------- Schilder: feste Größe am Bildschirm ---------- */
const SCHILDER=new Set();
function schild(text,gross,farbe){const c=document.createElement('canvas').getContext('2d'),fs=gross?66:46,fo='600 '+fs+'px Antonio, sans-serif';c.font=fo;c.letterSpacing='3px';const h=fs+20,cap=Math.round(h*.42),w=Math.ceil(c.measureText(text).width)+cap+44,t=leinwand(w,h),x=t.getContext();
 x.fillStyle='rgba(0,0,0,.72)';x.beginPath();x.roundRect(0,0,w,h,[h/2,10,10,h/2]);x.fill();x.fillStyle=farbe||LC.or;x.beginPath();x.roundRect(0,0,cap,h,[h/2,0,0,h/2]);x.fill();x.font=fo;x.letterSpacing='3px';x.fillStyle=farbe?LC.pf:'#fff';x.textBaseline='middle';x.fillText(text,cap+20,h/2+3);t.update();
 const m=BB.MeshBuilder.CreatePlane('schild',{size:1,sideOrientation:2},szene),k=(gross?.036:.026)/h;m.material=bildMat(t,1);m.material.depthFunction=WELT.innen?0:BB.Constants.ALWAYS;m.billboardMode=BB.TransformNode.BILLBOARDMODE_ALL;m.isPickable=false;m.alphaIndex=WELT.innen?10:200;m.mass=[w*k,h*k];m.bild=t;m.text=text;SCHILDER.add(m);return m}
function schildWeg(m){SCHILDER.delete(m);m.bild.dispose();m.material.dispose();m.dispose()}
function schilderSetzen(){const p=kam.position,q=v3(),r=kam.getDirection(v3(0,0,1));for(const m of SCHILDER){if(!m.parent)continue;m.getAbsolutePosition();q.copyFrom(m.absolutePosition).subtractInPlace(p);const d=Math.max(.1,Math.abs(BB.Vector3.Dot(q,r)))*Math.tan(kam.fov/2)/Math.tan(rad(25));const k=m.klein?.62*d:d;m.scaling.set(m.mass[0]*k,m.mass[1]*k,1)}}

/* ---------- Planetenwelten: Fach = Planet, Thema = Umlaufbahn, Frage = Raumstation (im Code weiter WELT.kristalle, art 'kristall') ----------
   Immer nur ein Planet groß im Ursprung; die übrigen stehen klein in der Ferne. Wechsel nur per Warp (reise). */
const REISE={t0:-1e9,dauer:2600,seite:-1};
/* Draußen steht immer nur ein einziger Planet (WELT.vorn). Ein neuer wird erst beim Warp dorthin gebaut und ersetzt den alten in der Mitte des Flugs. */
function weltBauen(){const auf=!!BR.g&&!LR.runde&&nahBruecke(4);
 for(const m of [...SCHILDER])schildWeg(m);for(const o of gruppe.getChildren())o.dispose(false,false);planetenWeg();DRAUSSEN.length=0;
 bossWeg();WELT.inseln.clear();WELT.huegel.clear();WELT.kristalle.clear();WELT.klick=[];WELT.aktiv=null;WELT.heiss=null;WELT.vorn=null;REISE.t0=-1e9;brueckeSetzen();sonneSetzen(BR.az);
 const G=gliederung(),F=faecherListe();WELT.welt=weltenVerteilen(F.map(o=>o.fach));if(!F.some(o=>o.fach===WELT.fach)||G.size&&!G.has(WELT.fach)&&!WELT.gewaehlt)WELT.fach=(F.find(o=>G.has(o.fach))||F[0]).fach;
 if(tHoch){planetLaden(WELT.fach);WELT.vorn=WELT.fach;planetenOrte(performance.now())}
 konsolenMalen();if(!LR.runde)heimNach(auf)}
/* Punkt auf der Kreisbahn, Winkel 0 = vorn, 90° = rechts */
const bahnOrt=ro=>(w,p=v3())=>p.set(ro*Math.sin(w),0,ro*Math.cos(w));
/* Umlauf nach Kepler: gleichmäßig auf jeder Bahn, außen langsamer als innen */
const bahnTempo=k=>.034*Math.pow(2/k,1.5);
/* Obergrenze im Raum: höchstens zwölf Bahnen und so viele Stationen, wie auch ältere Geräte zeichnen können. Bei mehr Fragen steht eine gleichmäßige Auswahl draußen, gelernt wird mit allen */
const BAHNEN=12,STATIONEN=pcOder(240,120);
function auswahl(Q,n){return Q.length<=n?Q:Array.from({length:n},(_,i)=>Q[Math.floor(i*Q.length/n)])}
function planetLaden(fach){const alleT=[...(gliederung().get(fach)||new Map())].slice(0,BAHNEN),viele=alleT.reduce((s,[,Q])=>s+Q.length,0)>STATIONEN,P=PLANETEN[WELT.welt.get(fach)],R=3*P.k,th=viele?alleT.map(([t,Q])=>[t,auswahl(Q,Math.floor(STATIONEN/alleT.length))]):alleT,ins=new BB.TransformNode('welt',szene),eb=new BB.TransformNode('ebene',szene),i=faecherListe().findIndex(o=>o.fach===fach);ins.parent=gruppe;eb.parent=ins;
  const klickbar=(m,u)=>{m.userData=u;m.isPickable=true;WELT.klick.push(m)};
  const seed=1+(parseInt(kennung(fach),36)%97)*.37,rl=rad([2.5,-2,1.5,-2.5][i%4]),ax=v3(Math.sin(rl),1,Math.sin(rl)*.6).normalize(),pl=planetBauen(P,R,seed,eb,true,ax);klickbar(pl.kugel,{art:'planet',fach,name:P.name});
  const sch=schild(inselText(fach),true);sch.parent=ins;sch.userData={fach};
  /* Umlaufbahnen: große Kreise, gleichmäßig verteilt vom Planeten bis über den Fensterrand; bei Ringplaneten außerhalb des Rings */
  const nT=th.length,aussen=Math.min(4.3,13.6/R)/* vorn sonst zu nah am Fenster */,innen=Math.max(nT<2?3.4:nT<3?2.5:1.8,P.ring?P.ring[1]*1.12:0),schritt=nT<2?0:(aussen-innen)/(nT-1),lage=pl.kugel.rotationQuaternion,bahnen=new BB.TransformNode('bahnen',szene);bahnen.parent=eb;bahnen.rotationQuaternion=lage.clone();
  th.forEach(([thema,Q],k)=>{const rk=innen+k*schritt,ro=rk*R,ort=bahnOrt(ro),hg=new BB.TransformNode('bahn',szene),nei=rad([6,-9,10,-5,8,-11][(nT-1-k)%6])/* außen rechts etwas höher: dort ist Platz über dem Kursplan */;hg.parent=bahnen;hg.rotation.z=nei;hg.rotation.x=rad([-3.5,1,-1,2,0,3][(nT-1-k)%6]);const dr=new BB.TransformNode('orbit',szene);dr.parent=hg;
   const bl=kursBauen(ro,Q.length,.5*(k%2)/Q.length*TAU);bl.parent=hg;
   const w=[1.25,-1.2,.75,-.7,1.7,-1.7][k%6],ts=schild(kuerzen(thema,32).toUpperCase(),false,LC.la);ts.parent=hg;ts.position.copyFrom(ort(w)).y+=.42;klickbar(ts,{art:'thema',fach,thema});hg.userData={schild:ts,orbit:dr,kurs:bl.material,tempo:bahnTempo(rk),fach,thema};
   Q.forEach((q,n)=>{const a=(n+.5*(k%2))/Q.length*TAU,m=stationNetz((n+k)%4,MAT[q.box]);m.parent=dr;ort(a,m.position);
    klickbar(m,{art:'kristall',id:q.id,fach:q.fach,thema:q.thema,ort,winkel:a,tempo:bahnTempo(rk),phase:n*.9});DRAUSSEN.push(m);WELT.kristalle.set(q.id,m)});
   WELT.huegel.set(fach+'|'+thema,hg)});
  ins.userData={art:'planet',fach,R,abpl:P.abpl||1,name:P.name,planet:pl,schild:sch,ebene:eb,bahnen,r:R*2.5};WELT.inseln.set(fach,ins);
  WELT.radius=ins.userData.r;schildLage(ins);return ins}
function planetWeg(fach){const ins=WELT.inseln.get(fach);if(!ins)return;const weg=new Set(ins.getChildMeshes());WELT.klick=WELT.klick.filter(m=>!weg.has(m));for(const m of [...SCHILDER])if(weg.has(m))schildWeg(m);
 for(let k=DRAUSSEN.length;k--;)if(weg.has(DRAUSSEN[k]))DRAUSSEN.splice(k,1);for(const [k,m] of WELT.kristalle)if(weg.has(m))WELT.kristalle.delete(k);for(const [k,h] of WELT.huegel)if(h.userData.fach===fach)WELT.huegel.delete(k);
 for(const m of ins.userData.planet.mats){PLANETMATS.splice(PLANETMATS.indexOf(m),1);m.dispose()}WELT.inseln.delete(fach);ins.dispose(false,false)}
const planetBereit=ins=>ins.getChildMeshes().every(m=>!m.material||m.material.isReady(m));
/* Kursmarken: keine Bahn im Raum, sondern eine Einblendung des Bordcomputers. Feine Punkte in fester Bildschirmbreite, nur ein kurzes Stück vor jeder Station etwas heller (vorausberechneter Kurs) */
S3.kursVertexShader='precision highp float;attribute vec3 position;uniform mat4 world;uniform mat4 viewProjection;uniform vec2 bild;uniform float breit;varying float vW;varying float vS;void main(){float w=position.x;vec4 a=viewProjection*world*vec4(position.z*sin(w),0.,position.z*cos(w),1.),b=viewProjection*world*vec4(position.z*sin(w+.01),0.,position.z*cos(w+.01),1.);vec2 d=(b.xy/b.w-a.xy/a.w)*bild;d=length(d)>1e-6?normalize(d):vec2(1.,0.);vW=w;vS=position.y;a.xy+=vec2(-d.y,d.x)*position.y*breit/bild*2.*a.w;gl_Position=a;}';
S3.kursFragmentShader='precision highp float;varying float vW;varying float vS;uniform float dreh;uniform float n;uniform float null0;uniform float punkte;uniform float hell;void main(){float q=abs(fract(vW*punkte/6.2831853)-.5),f=max(fwidth(vW*punkte/6.2831853),1e-4);float p=1.-smoothstep(.13-f*.5,.13+f*.5,q);p=mix(p,.26,smoothstep(.35,.8,f));float s=fract((vW-null0-dreh)*n/6.2831853)*6.2831853/n;float v=s<.05?0.:exp(-(s-.05)*7.);float a=(.15+.75*v)*p*(1.-vS*vS)*hell;gl_FragColor=vec4(vec3(.36,.55,1.)*a,a);}';
function kursBauen(ro,n,null0){const N=240,P=[],I=[];for(let j=0;j<=N;j++){const w=j/N*TAU;P.push(w,-1,ro,w,1,ro);if(j<N){const o=2*j;I.push(o,o+1,o+3,o,o+3,o+2)}}
 const m=new BB.Mesh('kurs',szene);m.setVerticesData('position',P);m.setIndices(I);m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.alphaIndex=8;
 const t=new BB.ShaderMaterial('kurs',szene,'kurs',{attributes:['position'],uniforms:['world','viewProjection','bild','breit','dreh','n','null0','punkte','hell'],needAlphaBlending:true});t.alphaMode=BB.Constants.ALPHA_ADD;t.backFaceCulling=false;t.disableDepthWrite=true;t.setFloat('n',n);t.setFloat('null0',null0);t.setFloat('punkte',Math.round(ro*22));t.setFloat('hell',1);t.setFloat('breit',1);t.setVector2('bild',new BB.Vector2(1,1));m.material=t;m.onDisposeObservable.add(()=>t.dispose());return m}
function schildLage(ins){const u=ins.userData,want=inselText(u.fach),li=K.modus==='bruecke';if(u.schild.text!==want||!!u.schild.links!==li){const a=u.schild,n=schild(want,true);if(li){n.bakeTransformIntoVertices(BB.Matrix.Translation(.5,0,0));n.links=true}n.parent=ins;n.userData=a.userData;schildWeg(a);u.schild=n}const s=u.schild;s.position.x=li?u.R*.98:0;s.position.y=li?u.R*u.abpl*.80:u.R*u.abpl*1.12+.55}
/* Warp zu einem anderen Planeten: 2,6 s. true, wenn eine Reise beginnt */
function reise(fach){if(fach===WELT.fach||!faecherListe().some(o=>o.fach===fach))return false;for(const f of [...WELT.inseln.keys()])if(f!==WELT.vorn)planetWeg(f);WELT.fach=fach;WELT.gewaehlt=true;WELT.heiss=null;$('tip').style.display='none';konsolenMalen();
 if(fach===WELT.vorn){REISE.t0=-1e9;return true}
 if(tHoch)planetLaden(fach).setEnabled(false);REISE.t0=performance.now();warp();return true}
/* nach dem ersten Bild: das Schiff kommt aus dem Warp, der erste Planet wird erst jetzt gebaut */
function ankunft(ton){if(WELT.inseln.size)return;planetLaden(WELT.fach).setEnabled(false);WELT.vorn=null;if(ton){REISE.t0=performance.now();warp()}else REISE.t0=WARP.t0=performance.now()-REISE.dauer*.45;vorrat()}
/* Programme der übrigen Planeten in Ruhe im Hintergrund übersetzen, damit der erste Warp dorthin nicht wartet */
const VORRAT=[];
function vorrat(){if(!maschine.getCaps().parallelShaderCompile)return;const arten=[...new Set([...WELT.welt.values()].map(w=>PLANETEN[w].art))];const k=BB.MeshBuilder.CreateSphere('vorrat',{diameter:.1,segments:1},szene);k.setEnabled(false);
 const eins=()=>{if(!unterwegs()){const a=arten.shift();if(a==null)return;const m=planetMat('planet',['#define ART '+a]);PLANETMATS.pop();m.isReady(k);VORRAT.push(m)}setTimeout(eins,500)};setTimeout(eins,3500)}
const unterwegs=()=>performance.now()-REISE.t0<REISE.dauer;
function planetenOrte(jetzt){let a=(jetzt-REISE.t0)/REISE.dauer;
 if(a>=.5&&WELT.vorn!==WELT.fach&&WELT.inseln.has(WELT.fach)){const n=WELT.inseln.get(WELT.fach);if(planetBereit(n)){planetWeg(WELT.vorn);n.setEnabled(true);WELT.vorn=WELT.fach}else{/* Warp hält an, bis der Planet fertig ist */REISE.t0=WARP.t0=jetzt-REISE.dauer*.5;a=.5}}
 const ins=WELT.inseln.get(WELT.vorn);if(!ins)return;const p=ins.position;if(a>=1)p.set(0,0,0);else if(a<.5){const e=Math.pow(a/.5,2.6);p.set(REISE.seite*62*e,-3*e,40*e)}else{const e=Math.pow(1-(a-.5)/.5,4);p.set(BR.ziel.x*e,BR.ziel.y*e,-1100*e)}}
/* steht der Betrachter auf der Brücke, zieht sie ohne Kamerafahrt mit um */
function heimNach(auf){heim();if(auf&&K.modus==='bruecke'){K.az=K.soll.az;K.el=K.soll.el;K.dist=K.soll.dist;K.ziel.copyFrom(K.soll.ziel)}}
function kristallSetzen(q,ok){const m=WELT.kristalle.get(q.id);if(!m)return;m.material=MAT[q.box];WELT.effekte.push({m,t0:performance.now(),ok});
 if(ok)funken(m,q.box>=4?0xffd75a:0x7dff9a);
 const ins=WELT.inseln.get(q.fach);if(ins)schildLage(ins)}
const wo=m=>{m.computeWorldMatrix(true);return m.getAbsolutePosition().clone()};
function funken(m,farbe,n,weit){funkenBei(wo(m),farbe,n,weit)}
function funkenBei(w,farbe,n=60,weit=1){const p=[],I=[];for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*TAU,s=Math.sqrt(1-u*u),k=(1.5+Math.random()*1.5)*weit;p.push(s*Math.cos(a)*k,(Math.abs(u)+.3)*k,s*Math.sin(a)*k);I.push(i)}
 const m=new BB.Mesh('funken',szene);m.setVerticesData('position',p);m.setIndices(I);m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.alphaIndex=300;
 const t=new BB.ShaderMaterial('funken',szene,'funken',{attributes:['position'],uniforms:['view','projection','ort','a','px','gr','farbe'],needAlphaBlending:true});t.pointsCloud=true;t.alphaMode=BB.Engine.ALPHA_ONEONE;t.disableDepthWrite=true;t.setVector3('ort',w);t.setFloat('a',0);t.setFloat('gr',.24*Math.sqrt(weit));t.setFloat('px',maschine.getRenderHeight());t.setColor3('farbe',lin(farbe));m.material=t;WELT.effekte.push({pt:m,t0:performance.now()})}
function feier(){if(PULT.an)return;const F=[0xffcc99,0xffffff,0xa9c6ff];for(let i=0;i<6;i++)setTimeout(()=>{const w=K.ziel.add(v3((Math.random()-.5)*K.dist*.5,K.dist*(.1+Math.random()*.25),(Math.random()-.5)*K.dist*.5));funkenBei(w,F[i%F.length],110,K.dist/12)},i*180)}

/* ---------- Warp: Sterne ziehen sich zu Linien. Fluchtpunkt = Flugrichtung des Schiffs (Welt −z, Mitte der Frontscheibe), unabhängig vom Blick ---------- */
const WARP={t0:-1e9,n:900};
S3.warpVertexShader='precision highp float;attribute vec3 position;attribute vec2 ecke;attribute vec3 farbe;uniform mat4 view;uniform mat4 projection;uniform float a;uniform float st;uniform float nah;varying vec2 vE;varying vec3 vF;void main(){float z=-nah-mod(position.z-a*170.,110.);vec3 p=vec3(position.xy,z-ecke.y*(.6+st*30.));vec2 r=normalize(vec2(-position.y,position.x));p.xy+=r*ecke.x*(.012+.0011*-p.z);p.z=min(p.z,-nah*.6);gl_Position=projection*vec4(mat3(view)*p,1.);vE=ecke;vF=farbe;}';
S3.warpFragmentShader='precision highp float;varying vec2 vE;varying vec3 vF;uniform float st;void main(){float a=exp(-vE.x*vE.x*4.)*smoothstep(0.,.12,vE.y)*pow(clamp(1.-vE.y,0.,1.),1.3);gl_FragColor=vec4(vF*a*st*.95,1.);}';
(()=>{const P=[],E=[],C=[],I=[];for(let i=0;i<WARP.n;i++){const a=Math.random()*TAU,r=1.6+Math.pow(Math.random(),.7)*20,z=Math.random()*110,u=Math.random(),h=.55+.45*Math.random(),c=[(.62+.26*u)*h,(.78+.16*u)*h,h]   /* nur bläulich-weiß */,b=P.length/3;for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,1]]){P.push(Math.cos(a)*r,Math.sin(a)*r*.7,z);E.push(x,y);C.push(...c)}I.push(b,b+1,b+2,b,b+2,b+3)}
 const m=new BB.Mesh('warp',szene);m.setVerticesData('position',P);m.setVerticesData('ecke',E,false,2);m.setVerticesData('farbe',C,false,3);m.setIndices(I);m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.alphaIndex=5;
 const t=new BB.ShaderMaterial('warp',szene,'warp',{attributes:['position','ecke','farbe'],uniforms:['view','projection','a','st','nah'],needAlphaBlending:true});t.alphaMode=BB.Engine.ALPHA_ONEONE;t.backFaceCulling=false;t.disableDepthWrite=true;t.setFloat('a',0);t.setFloat('st',0);m.material=t;m.setEnabled(false);WARP.m=m;WARP.t=t})();
function warp(){WARP.t0=performance.now();ton('warp')}
function warpZeichnen(jetzt){const a=(jetzt-WARP.t0)/REISE.dauer,an=a<1;if(WARP.m.isEnabled()!==an)WARP.m.setEnabled(an);const st=an?glatt(0,.34,a)*(1-glatt(.66,1,a)):0;WARP.t.setFloat('a',jetzt/1000%1100);WARP.t.setFloat('st',st);WARP.t.setFloat('nah',BR.g&&BR.g.visible?13:2);LICHT.puls=st;return st}

/* ---------- Kamera: Kreisen um ein Ziel, weich nachgeführt ---------- */
const K={az:.6,el:.55,dist:40,ziel:v3(),soll:{az:.6,el:.55,dist:40,ziel:v3()},ruhe:0,nah:1,modus:'bruecke',blick:{x:0,y:0},bl:{x:0,y:0},basis:v3()};
const nahBruecke=d=>BB.Vector3.Distance(K.basis,BR.eye)<d;   /* K.basis: Kamera ohne den Weg zum Sessel (sitz.js) */
const aufBruecke=()=>K.modus==='bruecke'&&!LR.runde&&nahBruecke(3);
function heim(){K.blick.x=K.blick.y=0;K.nah=1;if(K.modus==='bruecke'&&BR.g){K.soll.az=nahWinkel(K.az,BR.az);K.soll.dist=BR.dist;K.soll.el=BR.el;K.soll.ziel.copyFrom(BR.ziel);return}K.soll.dist=Math.max(38,(WELT.radius||8)/.21)*(innerWidth<innerHeight?1.45:1);K.soll.el=VONOBEN;K.soll.az=nahWinkel(K.az,BR.az);K.soll.ziel.set(0,0,0)}
function ansichtWechseln(){if(HA.an){himmelAnsicht(false);return}K.modus=K.modus==='bruecke'?'aussen':'bruecke';K.feldAuf=null;if(!LR.runde)heim();feldMalen()}
/* Tele statt Weitwinkel (32° statt 50°): Ringe und Bahnen ohne perspektivische Verzerrung */
const TELE=rad(32),VONOBEN=rad(12.5);
/* auf der Brücke (Auge in der Ebene) kippt jedes Planetensystem um 12,5° zum Betrachter, draußen steht es gerade */
let NEIG=1;function neigen(k){const a=VONOBEN*k;for(const i of WELT.inseln.values()){const e=i.userData.ebene;if(!e.rotationQuaternion)e.rotationQuaternion=new BB.Quaternion();BB.Quaternion.RotationAxisToRef(v3(Math.cos(BR.az),0,-Math.sin(BR.az)),a,e.rotationQuaternion);e.computeWorldMatrix(true)}}
/* Anflug auf den vorderen Planeten (liegt immer im Ursprung): Planet im oberen Bilddrittel über der Frage */
function flieg(){const u=WELT.inseln.has(WELT.fach)?WELT.inseln.get(WELT.fach).userData:{r:6};K.soll.dist=Math.max(27,u.r/.36);K.soll.ziel.set(0,-K.soll.dist*.105,0);K.soll.el=VONOBEN;K.soll.az=nahWinkel(K.az,-.35)}
const nahWinkel=(von,zu)=>{let d=zu-von;d=((d+Math.PI)%TAU+TAU)%TAU-Math.PI;return von+d};
/* Endgegner am iPhone/iPad: Blick und Zoom so, dass er im freien Teil des Bildes steht (über den Fragen, im flachen Querformat links daneben) */
const GB={x:0,y:0,t:-1e9,frei:null};
function gegnerBlick(p){const b=WELT.boss;if(!TOUCH||!b||unterwegs()||$('quiz').hidden)return null;const B=innerWidth,H=innerHeight,j=performance.now();
 if(j-GB.t>250){GB.t=j;const q=$('quiz').getBoundingClientRect(),o=Math.max(0,$('kopf').getBoundingClientRect().bottom);GB.frei=q.left>B*.3?[0,o,q.left,H]:[0,o,B,q.top]}
 const [x0,y0,x1,y1]=GB.frei,fb=x1-x0,fh=y1-y0;if(fb<80||fh<60)return null;
 const d=wo(b.kern).subtract(p),l=d.length(),tv=klemm(Math.max(3.3/(.47*fb),1.75/(.46*fh))*H/2/l,Math.tan(rad(12)),Math.tan(rad(48))),cx=(x0+x1)/B-1,cy=1-(y0+y1)/H;
 return {fov:2*Math.atan(tv),x:nahWinkel(0,Math.atan2(d.x,d.z)+Math.atan(cx*tv*B/H)-(K.az+Math.PI)),y:Math.asin(klemm(d.y/l,-1,1))-Math.atan(cy*tv)+K.el}}
function kameraSetzen(f,jetzt){K.az+=(K.soll.az-K.az)*f;K.el+=(K.soll.el-K.el)*f;K.dist+=(K.soll.dist-K.dist)*f;BB.Vector3.LerpToRef(K.ziel,K.soll.ziel,f,K.ziel);
 const c=Math.cos(K.el),p=kam.position;p.set(K.ziel.x+K.dist*c*Math.sin(K.az),K.ziel.y+K.dist*Math.sin(K.el),K.ziel.z+K.dist*c*Math.cos(K.az));
 K.basis.copyFrom(p);p.x+=SITZ.jetzt[0];p.y+=SITZ.jetzt[1]-CEY;p.z+=SITZ.jetzt[2]-CEZ;
 const ab=aufBruecke();K.bl.x+=((ab?K.blick.x:0)-K.bl.x)*f;K.bl.y+=((ab?K.blick.y:0)-K.bl.y)*f;
 const gb=gegnerBlick(p);GB.x+=((gb?gb.x:0)-GB.x)*f;GB.y+=((gb?gb.y:0)-GB.y)*f;
 const w=K.az+Math.PI+K.bl.x+GB.x,h=klemm(-K.el+K.bl.y+GB.y,-1.5,1.5);
 const b=WELT.boss;if(b){const la=Math.max(0,1-(jetzt-b.lach)/600);if(la>0){p.x+=Math.sin(jetzt*.09)*.25*la;p.y+=Math.cos(jetzt*.11)*.2*la}}
 K.richt=v3(Math.cos(h)*Math.sin(w),Math.sin(h),Math.cos(h)*Math.cos(w));kam.setTarget(p.add(K.richt));
 const asp=maschine.getRenderWidth()/maschine.getRenderHeight(),eng=2*Math.atan(.85/asp),zf=(nahBruecke(4)&&K.modus==='bruecke'?Math.max(rad(mix(50,SITZ.sicht,glatt(.3,1,SITZ.k))),eng)/K.nah:gb?gb.fov:TELE)+LICHT.puls*.10;if(HA.an)himmelKamera(f);else kam.fov+=(zf-kam.fov)*Math.min(1,f*2)}

/* ---------- Maus ---------- */
let zieh=null,bewegt=0,schwebT=0,schwebU=0;
/* Finger: einer dreht, zwei zoomen (draußen und in der Runde Abstand, auf der Brücke Blickwinkel K.nah) */
const FINGER=new Map();let zwei=null,tippT=-1e9;
const fingerAbstand=()=>{const [a,b]=[...FINGER.values()];return Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))};
function zoomen(k){if(HA.an)himmelZoom(k);else if(K.modus==='bruecke'&&!LR.runde)K.nah=klemm(K.nah*k,1,2.4);else K.soll.dist=klemm(K.soll.dist/k,6,600);K.ruhe=performance.now()}
function fingerWeg(e){if(!FINGER.delete(e.pointerId))return;if(zwei){zwei=null;const r=[...FINGER.values()][0];zieh=r?{x:r.x,y:r.y}:null}}
/* Fingertipp: etwas daneben zählt auch; Bordstatus und Kursplan kommen beim ersten Tipp näher, beim zweiten zählt er */
function tippen(e){if(HA.an){himmelKlick(e);return}let o=treffer(e);for(let i=0;i<8&&!o;i++)o=treffer({clientX:e.clientX+18*Math.cos(i*TAU/8),clientY:e.clientY+18*Math.sin(i*TAU/8)});
 if(o&&/^(kurs|ziel)$/.test(o.userData.aktion)&&aufBruecke()&&!CREW.an&&WELT.heiss!==o){sitzDann(null);WELT.heiss=o;WELT.zeile=null;K.nah=1;return}
 WELT.heiss=null;const j=performance.now();if(o)klick(e,o);else if(j-tippT<350){if(SITZ.an&&aufBruecke())aufstehen();else heim()}tippT=o?-1e9:j}
addEventListener('pointerdown',()=>{if(spiel().ton&&!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(_){}}brumm()},{once:true});
$('c').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){FINGER.set(e.pointerId,{x:e.clientX,y:e.clientY});if(FINGER.size===2){zieh=null;bewegt=99;zwei=fingerAbstand()}if(FINGER.size>1)return}zieh={x:e.clientX,y:e.clientY};bewegt=0;try{$('c').setPointerCapture(e.pointerId)}catch(_){}});
$('c').addEventListener('pointermove',e=>{const fi=FINGER.get(e.pointerId);if(fi){fi.x=e.clientX;fi.y=e.clientY}if(zwei){if(fi&&FINGER.size===2){const d=fingerAbstand();zoomen(d/zwei);zwei=d}return}if(zieh){const dx=e.clientX-zieh.x,dy=e.clientY-zieh.y;bewegt+=Math.abs(dx)+Math.abs(dy);if(HA.an){himmelZiehen(dx,dy);$('tip').style.display='none'}else if(K.modus==='bruecke'&&!LR.runde){K.blick.x=klemm(K.blick.x+dx*.003/K.nah,SITZ.an?-2.3:-1.1,SITZ.an?2.3:1.1);K.blick.y=klemm(K.blick.y+dy*.003/K.nah,-.45,.6)}else{K.soll.az-=dx*.006;K.soll.el=klemm(K.soll.el+dy*.005,LR.runde?.08:-1.45,1.45)}zieh={x:e.clientX,y:e.clientY};K.ruhe=performance.now()}else{/* höchstens alle 40 ms, die letzte Bewegung geht nie verloren */clearTimeout(schwebU);const r=40-(performance.now()-schwebT),los=()=>{schwebT=performance.now();schweben(e)};if(r<=0)los();else schwebU=setTimeout(()=>{if(!zieh)los()},r)}});
$('c').addEventListener('pointerup',e=>{if(e.pointerType==='touch'){const war=zieh&&!zwei&&FINGER.size===1;fingerWeg(e);if(FINGER.size)return;zieh=null;if(war&&bewegt<14)tippen(e);return}const war=zieh;zieh=null;if(war&&bewegt<6)klick(e)});
/* abgebrochenes Ziehen darf nicht hängen bleiben, sonst liefe die volle Bildrate weiter */
for(const n of ['pointercancel','lostpointercapture'])$('c').addEventListener(n,e=>{fingerWeg(e);if(!FINGER.size)zieh=null});
$('c').addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearTimeout(schwebU);WELT.heiss=null;HA.nr=-1;$('tip').style.display='none'});
$('c').addEventListener('wheel',e=>{e.preventDefault();if(HA.an){himmelZoom(Math.exp(-e.deltaY*.0012));return}if(K.modus==='bruecke'&&!LR.runde)return;K.soll.dist=klemm(K.soll.dist*Math.exp(e.deltaY*.0012),6,600);K.ruhe=performance.now()},{passive:false});
$('c').addEventListener('dblclick',e=>{if(HA.an||treffer(e))return;if(SITZ.an&&aufBruecke()){if(performance.now()-SITZ.seit>900)aufstehen()}else heim()});
function treffer(e){const nah=BR.g&&BR.g.visible&&nahBruecke(3),t=szene.pick(e.clientX,e.clientY,m=>!!m.userData&&m.isEnabled()&&(WELT.klick.includes(m)||nah&&(BR.schirme.includes(m)||m.userData.art==='blk')),false,kam);
 if(!t||!t.hit)return null;const o=t.pickedMesh;if(o.userData.aktion==='kurs')o.uv=t.getTextureCoordinates();return o.userData.art==='blk'?null:o}
function klick(e,o){if(HA.an){himmelKlick(e);return}o=o||treffer(e);if(!o)return;const u=o.userData,uv=o.uv;if(LR.runde&&!LR.runde.ende)return;if(LR.runde)rundeZu();if(unterwegs())return;
 if(u.art==='konsole'){ton('piep');if(u.aktion==='sitz'){setzen();return}if(/^(ziel|erfolge|kurs)$/.test(u.aktion)&&sitzDann(()=>konsole(u,uv)))return;konsole(u,uv);return}
 if(u.art==='kristall')rundeStarten({fach:u.fach,thema:u.thema},u.id);else if(u.art==='planet')fachWaehlen(u.fach);else if(u.art==='thema')rundeStarten({fach:u.fach,thema:u.thema});else rundeStarten({fach:u.fach})}
function konsole(u,uv){if(u.aktion==='dran')rundeStarten({});else if(u.aktion==='ziel')dlgZiel();else if(u.aktion==='erfolge')dlgErfolge();else if(u.aktion==='tee')teeBringen();else if(u.aktion==='neu')dlgHinzufuegen();else if(u.aktion==='foto')dlgFoto();else{const z=kursZeile(uv);if(z)fachWaehlen(z.fach);else dlgKurs()}}
function schweben(e){if(HA.an){if(e.pointerType!=='touch')himmelTip(e.clientX,e.clientY);return}const o=treffer(e),tip=$('tip');WELT.heiss=o;WELT.zeile=o&&o.userData.aktion==='kurs'?(kursZeile(o.uv)||{}).fach||null:null;$('c').style.cursor=o?'pointer':'grab';if(!o||/^(kurs|ziel)$/.test(o.userData.aktion)){tip.style.display='none';return}
 const u=o.userData;let t;if(u.art==='konsole'){const z=u.aktion==='kurs'&&kursZeile(o.uv);t='<b>'+esc(z?z.fach:u.aktion==='kurs'?'Prüfungen':u.tip)+'</b>'+(u.aktion==='kurs'?'<br><span class="m">'+(!z?'Klick = Termine eintragen':z.fach!==WELT.fach?'Klick = mit Warp hinfliegen':z.leer?'Klick = Fragen holen':'Klick = Runde starten')+'</span>':'')}else if(u.art==='kristall'){const q=frageVon(u.id);if(!q)return;t='<b>'+esc(q.f.length>90?q.f.slice(0,90)+'…':q.f)+'</b><br><span class="m">'+STUFEN[q.box]+(q.r+q.w?' · '+q.r+'× richtig, '+q.w+'× falsch':'')+'</span>'}
 else{const L=LR.daten.fragen.filter(q=>q.fach===u.fach&&(!u.thema||q.thema===u.thema));t='<b>'+esc(u.thema?u.fach+' · '+u.thema:u.fach)+'</b><br><span class="m">'+(u.name?u.name+' · ':'Umlaufbahn · ')+L.length+' Fragen · Klick = '+(u.fach!==WELT.fach?'mit Warp hinfliegen':L.length?'Runde starten':'Fragen holen')+'</span>'}
 tip.innerHTML=t;tip.style.display='block';tip.style.left=Math.min(innerWidth-370,e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px'}

/* ---------- Umgebungsspiegelung: Cockpit einmal in einen Würfel gerendert und je Rauheit gefiltert ---------- */
const UMG={noetig:false,laeuft:false,fertig:null};
function umgebungNeu(){UMG.noetig=true}
/* ohne das Begrüßungsschild, das nur kurz zu sehen ist */
const umgebungNetze=()=>[...BR.alle.filter(m=>m.isEnabled()),...BR.schirme.filter(q=>!q.ohneAnzeige),HGRUND.m].filter(m=>!BR.schildTeile.includes(m)&&m.parent!==BR.c.haupt.k);
function umgebungBauen(){if(UMG.laeuft||!BR.g)return;UMG.noetig=false;UMG.laeuft=true;const alt=UMG.probe,sp=new BB.ReflectionProbe('umg',GRAFIK.stufe>1?256:128,szene,true,true);sp.renderList.push(...umgebungNetze());
 const p=BB.Vector3.TransformCoordinates(v3(0,2.3,-.2),BR.g.computeWorldMatrix(true));sp.position=p;sp.refreshRate=BB.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
 const an=LICHT.an;LICHT.an=1;neonSetzen(1);const c=sp.cubeTexture;let fertig=false;const fl=c.onAfterRenderObservable.add(i=>{if(i===5)fertig=true});szene.customRenderTargets.push(c);
 const nach=szene.onAfterRenderObservable.add(()=>{if(!fertig)return;szene.onAfterRenderObservable.remove(nach);c.onAfterRenderObservable.remove(fl);szene.customRenderTargets.splice(szene.customRenderTargets.indexOf(c),1);LICHT.an=an;
  const setzen=()=>{/* eigene Texturhülle: der Würfel wird nie wieder überschrieben */const h=new BB.BaseTexture(szene,true,false);h._texture=c.getInternalTexture();h._texture.incrementReferences();h.isCube=true;h.coordinatesMode=BB.Constants.TEXTURE_CUBIC_MODE;h.gammaSpace=false;h.lodGenerationScale=c.lodGenerationScale;MATS.forEach(m=>{if(m!==BR.mat.stein||!SPIEGEL)m.reflectionTexture=h});UMG.fertig=h;UMG.probe=sp;if(alt)setTimeout(()=>alt.dispose(),500);UMG.laeuft=false;UMG.bereit=true};
  try{const f=new BB.HDRFiltering(maschine,{hdrScale:1,samples:GRAFIK.stufe>1?512:96}),r=f.prefilter(c,()=>{});if(r&&r.then)r.then(setzen,setzen);else setzen()}catch(e){setzen()}})}
function neonSetzen(k){for(const m of BR.leucht)m.albedoColor.copyFrom(m.basis).scaleInPlace(m.staerke*k)}

/* ---------- Bildaufbereitung und Grafikstufen (3 = alles … 0 = einfach) ---------- */
/* feste Stufen, nichts schaltet von selbst um (Wunsch des Nutzers) */
const GRAFIK={stufe:-1,schritte:[0,14,22,32],namen:['einfach','mittel','hoch','sehr hoch']};
/* erst alles einstellen, dann einmal bauen (grafik → prepare): sonst übersetzt jede Zeile neue Programme */
{const i=szene.imageProcessingConfiguration;i.toneMappingEnabled=true;i.toneMappingType=BB.ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;i.exposure=1.08*hellWert();i.ditheringEnabled=true;i.ditheringIntensity=1/255;i.contrast=1.06;i.vignetteEnabled=true;i.vignetteWeight=1.6;i.vignetteStretch=.4;i.vignetteColor=new BB.Color4(0,0,0,0);i.vignetteBlendMode=BB.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY}
const roehre=new BB.DefaultRenderingPipeline('roehre',true,szene,[kam],false);roehre.imageProcessingEnabled=true;
roehre.bloomEnabled=true;roehre.bloomThreshold=.92;roehre.bloomWeight=.42;roehre.bloomKernel=72;roehre.bloomScale=.5;
let SSAO=null,SPIEGEL=null,TIEFE=null;
function grafik(n){n=klemm(n,0,3);if(n===GRAFIK.stufe)return;GRAFIK.stufe=n;const d=devicePixelRatio||1;maschine.setHardwareScalingLevel(1/((TOUCH?[1,Math.min(d,1.25),Math.min(d,1.5),Math.min(d,2)]:[.75,1,Math.min(d,1.5),Math.min(d,2)])[n]));maschine.resize();
 roehre.samples=n>=2?4:1;roehre.fxaaEnabled=n<2;roehre.bloomEnabled=n>0&&HDR;roehre.grainEnabled=n>1;roehre.grain.intensity=3.5;roehre.grain.animated=true;roehre.prepare();
 if(SSAO){SSAO.dispose();SSAO=null}
 if(n>=3&&BB.SSAO2RenderingPipeline.IsSupported){SSAO=new BB.SSAO2RenderingPipeline('ssao',szene,{ssaoRatio:.5,blurRatio:.5},[kam],true);SSAO.radius=.5;SSAO.totalStrength=.55;SSAO.base=0;SSAO.samples=16;SSAO.maxZ=40;SSAO.minZAspect=.4;SSAO.textureSamples=4}
 if(BR.vol){BR.vol.setEnabled(n>0&&HDR);SCHACHT.t.setFloat('schritte',GRAFIK.schritte[n]);if(!n||!HDR)schachtWeg()}
 spiegelSetzen()}
function spiegelSetzen(){const n=GRAFIK.stufe,m=BR.mat&&BR.mat.stein;if(!m||!tHoch)return;/* der Bodenspiegel kommt erst nach dem ersten Bild dazu */if(SPIEGEL){m.reflectionTexture=null;SPIEGEL.dispose();SPIEGEL=null}if(n<2){m.reflectionTexture=UMG.fertig;return}
 const s=new BB.MirrorTexture('spiegel',n>2?1024:512,szene,true,BB.Constants.TEXTURETYPE_HALF_FLOAT);s.mirrorPlane=new BB.Plane(0,-1,0,BR.g.position.y);s.renderList=[...BR.alle.filter(q=>q!==BR.boden&&!/licht(linie)|fassung|fuge/.test(q.name)),...BR.schirme.filter(q=>!q.ohneAnzeige),BR.pultA,HGRUND.m].filter(Boolean);s.adaptiveBlurKernel=20;s.level=1;m.reflectionTexture=s;SPIEGEL=s}

/* ---------- Schleife ---------- */
/* iPhone und iPad melden das Drehen, bevor die neue Größe gilt. Darum nachsehen, sobald sich die Zeichenfläche wirklich ändert, und einmal je Sekunde (bildPasst), sonst bleibt das Bild verzerrt */
let massB=0,massH=0,neuMalen=true;   /* neuMalen: Zeichenfläche geändert (dabei wird sie leer), auch im Hintergrund einmal zeichnen */
function groesse(){const c=$('c');massB=c.clientWidth;massH=c.clientHeight;maschine.resize();neuMalen=true}
const weltHell=f=>{szene.imageProcessingConfiguration.exposure=1.08*f;TAKTE.wach=performance.now()+1200};
function bildPasst(){const c=$('c'),b=c.clientWidth,h=c.clientHeight;if(!b||!h||b===massB&&h===massH&&Math.abs(c.width/c.height*h/b-1)<.02)return;groesse();TAKTE.wach=performance.now()+1200}
groesse();addEventListener('resize',()=>{groesse();if(TOUCH)for(const t of [100,300,600])setTimeout(bildPasst,t)});if(window.ResizeObserver)new ResizeObserver(()=>{if(tHoch)bildPasst()}).observe($('c'));
let tAlt=performance.now(),tHoch=0;
/* Energie sparen: volle Bildrate (höchstens 60) nur, wenn sich etwas Schnelles bewegt oder jemand Maus/Tasten benutzt; in Ruhe 15 (Finger-Geräte 5, spart Akku), Zeitraffer der Planeten 30; Fenster im Hintergrund (anderes Programm aktiv): Bild steht, die Grafikkarte hat nichts zu tun. „sanft“: langsame Dauerbewegung (Endgegner schwebt, Außenansicht kreist), stockt bei 5. Bildqualität bleibt gleich. */
const TAKTE={voll:60,ruhe:TOUCH?5:15,sanft:15,zeit:30,letzt:-1e9,wach:0,bilder:0,jetzt:60,sparsam:false};
/* „Sparsam“ (Einstellungen, nur auf Wunsch): höchstens 30 Bilder bei Bewegung, 5 in Ruhe; Auflösung und Texturen bleiben */
function sparsam(an){an=!!an;if(an===TAKTE.sparsam)return;TAKTE.sparsam=an;TAKTE.voll=an?30:60;TAKTE.ruhe=an||TOUCH?5:15}
function sparsamWahl(an){sparsam(an);grafikMerken()}
function sparsamGespeichert(){try{return JSON.parse(localStorage.getItem('lernraum_grafik')||'{}').sparsam===true}catch(_){return false}}
/* eine Maus, die nur zittert (unter 3 Bildpunkte), weckt nicht */
let mausX=-99,mausY=-99;
for(const n of ['pointermove','pointerdown','wheel','keydown','resize','focus'])addEventListener(n,e=>{if(n==='pointermove'){if(Math.hypot(e.clientX-mausX,e.clientY-mausY)<3)return;mausX=e.clientX;mausY=e.clientY}if($('dlg').hidden)TAKTE.wach=performance.now()+1200},{passive:true,capture:true});
const kameraZieht=j=>{if(sitzGeht()||himmelZieht())return true;const s=K.soll,frei=K.modus!=='bruecke'&&!LR.runde&&j-K.ruhe>6000;return Math.abs(s.az-K.az)>(frei?.03:.0015)||Math.abs(s.el-K.el)>.0015||Math.abs(s.dist-K.dist)>.004*K.dist||BB.Vector3.Distance(s.ziel,K.ziel)>.02||aufBruecke()&&Math.abs(K.blick.x-K.bl.x)+Math.abs(K.blick.y-K.bl.y)>.002};
/* Grund für die volle Bildrate (steht in der Anzeige rechts unten), leer = Ruhe */
function wachGrund(j){const b=WELT.boss;return START.wartet?'':!tHoch||j-tHoch<8000?'Start':zieh||zwei?'Ziehen':unterwegs()||j-WARP.t0<REISE.dauer?'Warp':CREW.an&&!(CREW.wer===4&&DR.halt&&!kameraZieht(j))?CREW.wer===4?'Besuch':'Tee':kameraZieht(j)?'Kamera':WELT.effekte.length?'Effekt':b&&(j-b.t0<4000||j-b.hit<1500||j-b.lach<1500)?'Endgegner':SCHILDAN.v>0&&SCHILDAN.v<1?'Schild':j<TAKTE.wach?'Eingabe':''}
const bewegtSich=j=>!!wachGrund(j);
const kreist=j=>!HA.an&&!zieh&&!LR.runde&&K.modus!=='bruecke'&&j-K.ruhe>6000;
const ruheTakt=j=>$('dlg').hidden&&SY.an&&SY.zeit?TAKTE.zeit:$('dlg').hidden&&(WELT.boss||kreist(j))?TAKTE.sanft:TAKTE.ruhe;
/* Bodenspiegel und Tiefenbild: jedes Bild nur bei bewegter Kamera, sonst jedes zweite, in Ruhe etwa einmal je Sekunde. Nur bei Änderung setzen: jedes Setzen löst sofort ein Neuzeichnen aus */
function nebenbilder(j,innen){const n=!innen?0:TAKTE.jetzt!==TAKTE.voll?(TAKTE.jetzt<=5?5:15):kameraZieht(j)?1:2;for(const q of [SPIEGEL,TIEFE&&TIEFE.getDepthMap()])if(q&&q.refreshRate!==n)q.refreshRate=n}
/* Anzeige rechts unten: wirklich gezeichnete Bilder je Sekunde, Grafikstufe, Grund. Reiner Text, löst kein Neuzeichnen der Szene aus */
{let n0=0,t0=performance.now();setInterval(()=>{const j=performance.now(),n=TAKTE.bilder,el=$('fps');if(tHoch){TAKTE.fps=(n-n0)/(j-t0)*1000;const g=wachGrund(j),x=Math.round(TAKTE.fps)+' Bilder/s · '+GRAFIK.namen[GRAFIK.stufe]+(TAKTE.sparsam?' · sparsam':'')+' · '+(g||(istDa()?'Ruhe':'Hintergrund'));if(el.textContent!==x)el.textContent=x}n0=n;t0=j;if(tHoch)bildPasst();if(typeof teeZeit==='function')teeZeit(new Date())},1000)}
function takt(){/* am Lesepult steht die Szene still */if(PULT.an&&!neuMalen){TAKTE.jetzt=0;return}const j=performance.now(),b=bewegtSich(j);if(!b&&!istDa()&&!neuMalen){TAKTE.jetzt=0;return}const n=b?TAKTE.voll:ruheTakt(j);/* aus der Ruhe geweckt: die lange Pause zählt nicht als Bewegungszeit, sonst springt die Kamera im ersten Bild */if(n===TAKTE.voll&&TAKTE.jetzt!==n)tAlt=Math.max(tAlt,j-34);TAKTE.jetzt=n;if(j-TAKTE.letzt<1000/n-4)return;TAKTE.letzt=j;neuMalen=false;TAKTE.bilder++;schleife()}
function schleife(){const jetzt=performance.now(),dt=Math.min(.25,(jetzt-tAlt)/1000);tAlt=jetzt;const t=jetzt/1000;
 if(kreist(jetzt))K.soll.az+=dt*.05;
 const f=1-Math.exp(-dt*3.5);NEIG+=((K.modus==='bruecke'&&!LR.runde?1:0)-NEIG)*f;neigen(NEIG);warpZeichnen(jetzt);sitzSchritt(dt,f);kameraSetzen(f,jetzt);
 if(BR.g){const s=K.modus==='bruecke'&&nahBruecke(4);if(s!==BR.g.visible||BR.g.isEnabled()!==s){BR.g.visible=s;BR.g.setEnabled(s)}if(s!==!!WELT.innen){WELT.innen=s;WELT.inseln.forEach(schildLage);for(const m of SCHILDER){m.material.depthFunction=s?0:BB.Constants.ALWAYS;m.alphaIndex=s?10:200}}
  if(UMG.noetig)umgebungBauen();
  /* Hochfahren: Licht geht nacheinander an */
  if(tHoch&&!UMG.laeuft){const a=(jetzt-tHoch)/1000,h=klemm(a/1.8),fl=a<.7?(.35+.65*Math.abs(Math.sin(a*31)*Math.sin(a*13))):1;LICHT.an=glatt(0,1,h)*fl;neonSetzen(glatt(0,.6,h)*fl*(1+LICHT.puls*.9))}
  LICHT.t=t;const an=LICHT.an;if(s){BR.spot.intensity=9*an;BR.scheibe.setFloat('an',an*(1+LICHT.puls*.3));BR.glas.setVector3('auge',kam.position);BR.glas.setFloat('an',an);
   schirmeHeben(dt,aufBruecke()&&!unterwegs()&&!CREW.an&&$('dlg').hidden);const sv=schildSchritt(dt,!!tHoch&&$('dlg').hidden);for(const q of BR.schirme){if(q.ohneAnzeige)continue;const m=q.material,z=WELT.heiss===q?1:0;q.heiss=(q.heiss||0)+(z-(q.heiss||0))*Math.min(1,dt*10);m.setFloat('t',t);m.setFloat('an',klemm((jetzt-tHoch)/1000*.8-.5)*(q===BR.c.haupt.mesh?sv:1));m.setFloat('heiss',q.heiss)}
   for(const m of BR.schein||[]){m.setFloat('t',t);m.setFloat('an',an)}for(const m of BR.pulte)m.setFloat('hell',1.25*an*(1+.04*Math.sin(t*2.3)));BR.emblem.setFloat('hell',1.2*an);
   if(GRAFIK.stufe>0&&TIEFE)schachtSchritt(dt);
   if(SPIEGEL)SPIEGEL.mirrorPlane.d=BR.g.position.y}
  crewSchritt(jetzt);liftSchritt(dt);fotoSchritt(jetzt);if(UMG.bereit&&!CREW.bereit&&tHoch&&jetzt-tHoch>2500&&s)crewBauen();
  if(TIEFE)TIEFE.enabled=s&&GRAFIK.stufe>0;nebenbilder(jetzt,s)}
 if(tHoch&&jetzt-tHoch>600)himmelGiessen();
 himmelSchritt(dt,!LR.runde&&!unterwegs());
 STERNE.t.setFloat('pr',Math.max(.8,maschine.getRenderHeight()/1000)*(HA.an?1.25:1));
 const B=LR.runde&&!LR.runde.ende?LR.runde.bereich:null;
 planetenOrte(jetzt);WELT.inseln.forEach((ins,f)=>{const u=ins.userData;planetSetzen(u.planet,t,WELT.heiss===u.planet.kugel?1:0);u.schild.setEnabled(!unterwegs()&&!LR.runde)});
 WELT.huegel.forEach(hg=>{const u=hg.userData;u.kurs.setFloat('dreh',(t*u.tempo)%TAU);const rw=maschine.getRenderWidth(),rh=maschine.getRenderHeight();u.kurs.setVector2('bild',new BB.Vector2(rw,rh));u.kurs.setFloat('breit',Math.max(1,rh/$('c').clientHeight*1.1));const mein=!B||!B.thema||B.thema===u.thema&&B.fach===u.fach;if(hg.isEnabled(false)!==mein)hg.setEnabled(mein);u.schild.setEnabled(!B?!WELT.innen&&!unterwegs():false)});
 if(WELT.boss)bossBild(WELT.boss,t,jetzt);
 for(const m of MAT){m.setVector3('auge',kam.position);m.setVector3('so',SONNE.richt);m.setFloat('t',t)}
 WELT.kristalle.forEach(m=>{const u=m.userData;m.rotation.y=t*(TOUCH?.12:.22)+u.phase;m.rotation.x=.16;u.ort(u.winkel+t*u.tempo,m.position);const s=m===WELT.aktiv?1.6+Math.sin(t*(TOUCH?1.5:3))*.08:1;m.scaling.setAll(s)});
 WELT.effekte=WELT.effekte.filter(x=>{const a=(jetzt-x.t0)/1000;
  if(x.ex){x.ex.material.setFloat('a',Math.min(1,a/1.5));if(a>1.5){x.ex.material.dispose();x.ex.dispose();return false}return true}
  if(x.pt){x.pt.material.setFloat('a',a);if(a>1.1){x.pt.material.dispose();x.pt.dispose();return false}return true}
  if(x.m.isDisposed())return false;if(a>.8){x.m.rotation.z=0;return false}const s=1+(x.ok?.9:.5)*Math.sin(a/.8*Math.PI);x.m.scaling.scaleInPlace(s);if(!x.ok)x.m.rotation.z=Math.sin(a*40)*.35*(1-a/.8);return true});
 schilderSetzen();szene.render();
}
function grafikMerken(){try{localStorage.setItem('lernraum_grafik',JSON.stringify({stufe:GRAFIK.stufe,sparsam:TAKTE.sparsam}))}catch(_){}}
function grafikWahl(w){grafik(+w);grafikMerken()}
/* gespeicherte Stufe; Einträge der früheren Automatik (auto:true, oft heruntergestuft) gelten als „hoch“ */
function grafikGespeichert(){try{const g=JSON.parse(localStorage.getItem('lernraum_grafik')||'{}');return !g.auto&&[0,1,2,3].includes(g.stufe)?g.stufe:TOUCH?1:g.auto?2:chipStufe()}catch(_){return pcOder(2,1)}}
/* erst wenn das Startbild steht: Offizierin laden und in der Web-Fassung den Offline-Speicher füllen (dabei auch alle Karten). Karten, Sterne und Planeten bindet erst der erste Flug ein. */
function startNachladen(){const s=document.createElement('script');s.src='offizierin.js';s.onerror=()=>s.remove();document.head.appendChild(s);webSpeicher();setTimeout(sicherungErinnern,12000);setTimeout(bilderAufraeumen,20000)}
function weltStarten(){TIEFE=szene.enableDepthRenderer(kam,false,true,undefined,true);TIEFE.getDepthMap().renderList=BR.alle.filter(m=>!/fuge|linie|fassung/.test(m.name));
 const u=/[?&]grafik=(\d)/.exec(location.search);if(u)grafik(+u[1]);else{sparsam(sparsamGespeichert());/* vor dem Merken, sonst geht die Wahl verloren */grafik(grafikGespeichert());grafikMerken()}
 K.az=K.soll.az;K.el=K.soll.el;K.dist=K.soll.dist;K.ziel.copyFrom(K.soll.ziel);LICHT.an=1;groesse();kameraSetzen(1,performance.now());
 /* Vorlauf ohne Bild: alle Programme gleichzeitig übersetzen lassen, Texturen abwarten, dann erst zeichnen */
 let stoffDa=false;Promise.all(STOFFWARTE).then(()=>stoffDa=true);const vor=()=>{if(szene.isReady()&&stoffDa)maschine.runRenderLoop(takt);else setTimeout(vor,15)};vor();
 const hoch=ton=>{if(tHoch)return;START.wartet=false;$('start').classList.remove('klar');tHoch=performance.now();spiegelSetzen();$('start').classList.add('weg');setTimeout(()=>$('start').remove(),900);WELT.ladezeit=tHoch/1000;startNachladen();setTimeout(()=>ankunft(ton),120)},los=()=>{if(UMG.bereit&&szene.isReady())startKlar(hoch);else setTimeout(los,20)};los()}
/* Browser sperren jeden Ton bis zur ersten Berührung. Ist er noch gesperrt, wartet das Startbild auf einen Klick oder Tastendruck: so hat schon der erste Warp seinen Klang.
   Am iPhone nie (Wunsch des Nutzers: sofort laden, auch ohne Klang). Ton in den Einstellungen aus, kein Ton möglich oder Aufruf mit ?grafik= (Tests): Start von selbst */
const START={wartet:false};
function startKlar(hoch){const K=window.AudioContext||window.webkitAudioContext;if(!spiel().ton||!K||/iPhone/.test(navigator.userAgent)||/[?&]grafik=/.test(location.search)&&!/[?&]start=1/.test(location.search)){hoch(false);return}
 let zu=false;const da=()=>AC&&AC.state==='running',los=()=>{if(zu)return;zu=true;for(const n of ['pointerup','click','keydown'])removeEventListener(n,geste,true);hoch(true)},geste=e=>{if(e.key&&/^(Shift|Control|Alt|Meta|Tab|F\d+)$/.test(e.key))return;try{if(!AC)AC=new K();if(da()){los();return}/* erst wenn der Ton wirklich läuft; klappt es nicht, trotzdem starten */AC.resume().then(los,()=>{});if(e.type==='click'||e.type==='keydown')setTimeout(los,600)}catch(_){los()}};
 try{if(!AC)AC=new K();if(!da())AC.resume().catch(()=>{})}catch(_){hoch(false);return}for(const n of ['pointerup','click','keydown'])addEventListener(n,geste,true);
 setTimeout(()=>{if(da()){los();return}if(zu)return;START.wartet=true;$('start').classList.add('klar')},150)}
