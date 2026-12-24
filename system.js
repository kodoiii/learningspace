/* LearningSpace – Planeten anderer Sterne (aus dem Sternenflug, flug.js): am Ziel weicht das Schiff zurück, bis alle bekannten Bahnen im Bild sind.
   Daten in exoplaneten.js (NASA Exoplanet Archive), mit den Sternen geladen. Abstände und Bahnformen maßstäblich; die Planeten sind vergrößert gezeichnet (Schalter „Echte Größe“).
   Nicht bekannt und deshalb frei gewählt: Lage der Bahnen im Raum (hier parallel zum Himmelsäquator) und wo die Planeten gerade stehen. Beim Sonnensystem stimmt beides (Bahnelemente JPL, gültig 1800–2050).
   Gerechnet wird in Astronomischen Einheiten relativ zum Stern, die Kamera dreht sich um ihn: Blickrichtung wie in der Himmelsansicht (HA), Abstand SY.d. */
'use strict';
const SY={an:false,zurueck:false,v:0,stern:-1,P:[],d:0,ds:0,min:0,max:0,ra:0,de:0,wahl:-1,T:0,tempo:1,zeit:false,zone:false,zv:0,verg:false,echt:false,namen:true,FOV:45,MAX:10};
/* Name, große Halbachse AE, Exzentrizität, Neigung, mittlere Länge (J2000), Länge des Perihels, aufsteigender Knoten, Grad je Jahrhundert, Radius und Masse in Erden, Farbe (JPL, Standish) */
const SY_SONNE=[['Merkur',.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593,149472.67411175,.383,.055,[.62,.57,.52]],['Venus',.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255,58517.81538729,.949,.815,[.93,.85,.66]],['Erde',1.00000261,.01671123,0,100.46457166,102.93768193,0,35999.37244981,1,1,[.42,.60,.92]],['Mars',1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,19140.30268499,.532,.107,[.85,.48,.30]],['Jupiter',5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,3034.74612775,11.21,317.8,[.86,.75,.60]],['Saturn',9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,1222.49362201,9.45,95.2,[.90,.80,.58]],['Uranus',19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503,428.48202785,4.01,14.5,[.62,.85,.88]],['Neptun',30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,218.45945325,3.88,17.1,[.36,.52,.92]]];
/* ---------- Zeichnen ---------- */
/* alle Orte: AE relativ zum Stern + mitte (Stern relativ zur Kamera), ohne Tiefe wie der Himmel */
S3.syBahnVertexShader='precision highp float;attribute vec3 position;attribute vec3 weiter;attribute vec3 teil;'+HB_DREH+'uniform vec3 mitte;uniform vec2 bild;uniform float breit;uniform float wahl;uniform float verg;uniform float eile[10];varying float vS;varying float vL;varying float vA;varying float vH;void main(){float nr=teil.y;vA=teil.z;vec4 p=ab(position+mitte),t=ab(weiter+mitte);vL=teil.x;float s=sign(vL);vL=abs(vL)-1.;vec2 r=(t.xy*p.w-p.xy*t.w)*bild;r/=max(length(r),1e-12);p.xy+=vec2(-r.y,r.x)*s*(breit*.5+1.)*2./bild*p.w;vS=s*(breit*.5+1.);vH=vA>1.5?verg*.95:1.+(abs(nr-wahl)<.5?1.3:0.)+eile[int(min(nr,9.)+.5)]*1.2;gl_Position=vH>0.?p:vec4(2.,2.,2.,1.);}';
S3.syBahnFragmentShader='precision highp float;varying float vS;varying float vL;varying float vA;varying float vH;uniform float breit;uniform float hell;void main(){if(vA>1.5){if(fract(vL*150.)>.4)discard;}else if(vA>.5&&fract(vL*48.)>.6)discard;vec3 f=vA>1.5?vec3(.62,.62,.66):vec3(.50,.62,.90);float a=clamp(breit*.5+.5-abs(vS),0.,1.);gl_FragColor=vec4(pow(f,vec3(2.2))*a*hell*vH,1.);}';
S3.syZoneVertexShader='precision highp float;attribute vec3 position;'+HB_DREH+'uniform vec3 mitte;void main(){gl_Position=ab(position+mitte);}';
S3.syZoneFragmentShader='precision highp float;uniform float hell;void main(){gl_FragColor=vec4(vec3(.005,.034,.014)*hell,1.);}';
/* Planeten: Kugeln mit Tag- und Nachtseite, ohne erfundenes Aussehen */
S3.syPlanetVertexShader='precision highp float;attribute vec3 position;'+HB_DREH+'uniform vec2 bild;uniform vec3 ort[10];uniform vec3 licht[10];uniform vec3 farbe[10];uniform float gr[10];uniform float al[10];varying vec2 vP;varying vec3 vL;varying vec3 vF;varying float vG;varying float vA;void main(){int i=int(position.z+.5);vG=gr[i];vA=al[i];vL=licht[i];vF=farbe[i];vP=position.xy*(vG+1.5);vec4 p=ab(ort[i]);p.xy+=vP*2./bild*p.w;if(p.w<=0.||vA<=0.)p=vec4(2.,2.,2.,1.);gl_Position=p;}';
S3.syPlanetFragmentShader='precision highp float;varying vec2 vP;varying vec3 vL;varying vec3 vF;varying float vG;varying float vA;uniform float hell;void main(){float l=length(vP),a=clamp(vG-l+.5,0.,1.)*vA*hell;vec2 q=vP/vG;vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));float t=max(dot(n,vL),0.),k=smoothstep(3.5,1.5,vG);gl_FragColor=vec4(pow(vF,vec3(2.2))*mix(.16+1.05*t,1.,k)*a,a);}';
const sySkal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],syKomb=(P,x,Q,y)=>[P[0]*x+Q[0]*y,P[1]*x+Q[1]*y,P[2]*x+Q[2]*y];
/* Ort auf der Bahn, AE relativ zum Stern; M mittlere Anomalie, E exzentrische Anomalie */
const syAufE=(p,E)=>syKomb(p.X,p.a*(Math.cos(E)-p.e),p.Y,p.a*Math.sqrt(1-p.e*p.e)*Math.sin(E));
function syE(M,e){M=((M+Math.PI)%TAU+TAU)%TAU-Math.PI;let E=e>.8?Math.PI*Math.sign(M||1):M;for(let i=0;i<30;i++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-10)break}return E}
const syOrt=(p,T=SY.T)=>syAufE(p,syE(p.M0+(p.u?TAU*T/p.u:0),p.e));
/* ---------- Daten ---------- */
/* Angaben zum Stern: [_, Name, Name geht vor, Radius, Temperatur, lg Leuchtkraft, Masse, Planeten] */
const sySys=i=>i?SF.EX&&SF.EX.get(i):null;
const syZahl=i=>i?(sySys(i)?sySys(i)[7].length:0):8;
function syText(i){const s=sySys(i);if(!s)return i?'':'8 Planeten';const n=s[7].length,u=s[7].filter(p=>p[11]&8).length,w=n===1?' Planet':' Planeten';return u===n?n+w+' gemeldet, aber umstritten':n+(n===1?' bekannter':' bekannte')+w+(u?', '+u+' davon umstritten':'')}
/* bewohnbare Zone (flüssiges Wasser auf einem erdähnlichen Planeten möglich): Kopparapu u. a. 2014, vorsichtige Grenzen; gültig 2600–7200 K, außerhalb mit dem Randwert */
function syZone(i){const s=sySys(i),T=s?s[4]:5772,L=!s?1:s[5]!=null?Math.pow(10,s[5]):s[3]&&T?s[3]*s[3]*Math.pow(T/5772,4):0;if(!L||!T||T<2300||T>1e4)return null;const t=klemm(T,2600,7200)-5780,S=(a,b,c,d,e)=>a+t*(b+t*(c+t*(d+t*e)));
 return [Math.sqrt(L/S(1.107,1.332e-4,1.58e-8,-8.308e-12,-1.931e-15)),Math.sqrt(L/S(.356,6.171e-5,1.698e-9,-3.198e-12,-5.575e-16))]}
const syTage=()=>Date.now()/864e5+2440587.5-2451545;   /* Tage seit J2000 */
function syPlaneten(i){const X=sfRichtung(0,0),Y=sfRichtung(90,0);
 if(!i){const eps=rad(23.43928),A=sfRichtung(0,0),z=sfRichtung(0,90),B=syKomb(Y,Math.cos(eps),z,Math.sin(eps)),C=syKomb(Y,-Math.sin(eps),z,Math.cos(eps));SY.eb=[A,B];
  return SY_SONNE.map(([n,a,e,I,L,w,K,r,R,m,f],k)=>{const o=rad(w-K),k0=rad(K),q=rad(I),V=(x,y)=>{/* Bahnebene -> Ekliptik -> Raum */const c=x*Math.cos(k0)-y*Math.cos(q)*Math.sin(k0),d=x*Math.sin(k0)+y*Math.cos(q)*Math.cos(k0),h=y*Math.sin(q);return [0,1,2].map(j=>A[j]*c+B[j]*d+C[j]*h)};
   return {n,voll:n,a,e,u:36525*360/r,X:V(Math.cos(o),Math.sin(o)),Y:V(-Math.sin(o),Math.cos(o)),M0:rad(L-w),R,m,ma:1,f:4,farbe:f,eb:true,sonne:true}})}
 const s=sySys(i);SY.eb=[X,Y];return s[7].map((q,k)=>{const w=rad(q[4]||0),e=q[3]||0;return {n:q[0],voll:s[1]+' '+q[0],a:q[1],e,eb:q[3]!=null,u:q[2],X:syKomb(X,Math.cos(w),Y,Math.sin(w)),Y:syKomb(X,-Math.sin(w),Y,Math.cos(w)),M0:TAU*((k*.381966+.62)%1)-w,R:q[5],m:q[6],ma:q[7],art:q[9],jahr:q[10],f:q[11],farbe:[.74,.76,.80]}})}
/* ---------- Ein, aus ---------- */
/* Abstand (AE), bei dem eine Bahn mit Reichweite r ganz im Bild ist; auf schmalen Bildschirmen von weiter oben */
const sySteil=()=>-klemm(62-24*$('c').clientWidth/$('c').clientHeight,28,52);
function syPasst(r){if(!SY.stern)r*=1.22;/* Ekliptik ist gegen den Himmelsäquator geneigt */const t=Math.tan(rad(SY.FOV)/2),asp=$('c').clientWidth/$('c').clientHeight,h=rad(-sySteil());return r*Math.max(1/(t*asp*.86)+.12,Math.sin(h)/(t*.70)+Math.cos(h))}
const syWeit=p=>p.a*(1+p.e);
function syStart(){if(!SF.an||SF.flug||HA.wechsel||SY.an||!syZahl(SF.bei))return;const i=SF.bei;
 if(SF.daheim){const o=sfEin([K.richt.x,K.richt.y,K.richt.z]);SF.daheim=false;SF.wahl=0;SF.pos=o.map(x=>-x*SF.AE)}
 syBauen(i);const r=sfAb(sfOrt(i),SF.pos),[ra,de]=sfGrad(sfEin(r));if(!SY.zurueck){SY.ra=ra;SY.de=de}SY.d=sfLen(r)/SF.AE;
 Object.assign(SY,{an:true,zurueck:false,wahl:-1,T:i?0:syTage()});const W=SY.P.filter(p=>p.a).map(syWeit),R=(sfRadius(i)*SF.RS)/SF.AE;
 SY.min=Math.max(R*3.2,syPasst(Math.min(...W))*.35);SY.max=syPasst(Math.max(Math.max(...W)*4,SY.V.length?SY.V[0].a:0));syHin(Math.max(...W));haZiel(ra,sySteil(),SY.FOV);$('tip').style.display='none';ton('piep');flugKarte();$('fkarte').scrollTop=0;haLeiste();hbWach()}
function syHin(r){SY.ds=klemm(syPasst(r),SY.min,SY.max);syTempo();hbWach()}
/* zurück vor den Stern */
function syZurueck(){if(!SY.an)return;if(PN.ziel>=0){PN.danach=-1;pnZurueck();return}SY.an=false;SY.zurueck=true;SY.ds=sfNah(SF.bei)/SF.AE;haZiel(HA.soll.ra,0,55);SF.wahl=SF.bei;pnWeg();$('tip').style.display='none';flugKarte();haLeiste();hbWach()}
/* sofort (Weiterflug, Ende); die Bahnen blenden noch aus */
function syAus(hart){SY.an=SY.zurueck=false;if(hart||PN.ziel>=0)pnWeg();if(hart){SY.v=0;SY.stern=-1;for(const q of [SY.bahn,SY.zonen,SY.kugeln])if(q)q.m.setEnabled(false)}syNamen()}
const syZieht=()=>SY.zurueck||!!PN.reise||SY.an&&(SY.v<1||Math.abs(Math.log(SY.d/SY.ds))>.002||SY.zv>0&&SY.zv<1)||!SY.an&&SY.v>0;
function syZiehen(dx,dy){if(PN.reise)return;const k=170/$('c').clientHeight;haZiel(HA.soll.ra-dx*k,HA.soll.de-dy*k)}
function syZoom(k){if(PN.reise)return;if(PN.ziel>=0){const R=pnRadius(SY.P[PN.ziel]);SY.ds=klemm(SY.ds/k,R*1.6,R*60);hbWach();return}SY.ds=klemm(SY.ds/k,SY.min,SY.max);syTempo();hbWach()}
/* Zeitraffer: Schrittweite so, dass die größte Bahn im Bild etwa 18 s braucht */
const SY_TEMPO=[[1/144,'10 Minuten'],[1/24,'1 Stunde'],[.125,'3 Stunden'],[.25,'6 Stunden'],[.5,'12 Stunden'],[1,'1 Tag'],[2,'2 Tage'],[5,'5 Tage'],[10,'10 Tage'],[30.4375,'1 Monat'],[91.31,'3 Monate'],[182.6,'ein halbes Jahr'],...[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,1e5].map(j=>[j*365.25,j===1?'1 Jahr':haZahl(j)+' Jahre'])];
function syTempo(){if(PN.ziel>=0&&SY.P[PN.ziel].sonne){/* nah: Drehung um die eigene Achse sehen */const l=Math.abs(PN_DREH[SY.P[PN.ziel].n][3])<100;[SY.tempo,SY.tempoT]=l?[5,'5 Tage']:[1/24,'1 Stunde'];syHinweis();return}const L=SY.P.filter((p,k)=>p.a&&p.u&&(PN.ziel<0||PN.ziel===k));if(!L.length){SY.tempo=0;return}const drin=L.filter(p=>syPasst(syWeit(p))<=SY.ds*1.05),p=PN.ziel>=0?L[0]:drin.length?drin[drin.length-1]:L[0],z=Math.log(p.u/18);let b=SY_TEMPO[0];for(const t of SY_TEMPO)if(Math.abs(Math.log(t[0])-z)<Math.abs(Math.log(b[0])-z))b=t;SY.tempo=b[0];SY.tempoT=b[1];syHinweis()}
/* ---------- Netze ---------- */
function syBauen(i){if(SY.stern===i&&SY.bahn)return;for(const q of [SY.bahn,SY.zonen,SY.kugeln])if(q){q.m.dispose();q.t.dispose()}
 SY.stern=i;SY.P=syPlaneten(i);SY.v=0;SY.zv=0;const P=[],W=[],T=[],I=[],K=360;let n=0;const X=SY.eb,max=Math.max(...SY.P.map(p=>p.a?syWeit(p):0));
 /* Vergleich: Bahnen unserer Planeten in der gleichen Ebene, nur solche, die man im Bild auch erkennt */
 SY.V=i?SY_SONNE.filter(q=>/Merkur|Erde|Jupiter|Neptun/.test(q[0])&&q[1]<max*4&&q[1]>max/60).map(q=>({n:q[0].replace(/e$/,'')+'bahn',a:q[1],e:0,X:X[0],Y:X[1]})):[];
 if(i&&!SY.V.length)SY.V=[max<.3?SY_SONNE[0]:SY_SONNE[7]].map(q=>({n:q[0].replace(/e$/,'')+'bahn',a:q[1],e:0,X:X[0],Y:X[1]}));
 [...SY.P,...SY.V].forEach((p,nr)=>{if(!p.a)return;const art=nr>=SY.P.length?2:p.f&8?1:0;for(let k=0;k<=K;k++){const E=TAU*k/K,a=syAufE(p,E),b=syAufE(p,E+.002);for(const s of [-1,1]){P.push(...a);W.push(...b);T.push(s*(1+k/K),nr,art)}if(k<K)I.push(n,n+1,n+2,n+1,n+3,n+2);n+=2}});
 SY.bahn=hbNetz('syBahn','syBahn',{position:[P,3],weiter:[W,3],teil:[T,3]},I,['mitte','bild','breit','wahl','verg','eile']);SY.bahn.m.alphaIndex=1;
 const z=SY.z=syZone(i),Z=[],J=[];if(z)for(let k=0;k<=180;k++){for(const r of z)Z.push(...syKomb(X[0],r*Math.cos(TAU*k/180),X[1],r*Math.sin(TAU*k/180)));if(k<180)J.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2)}
 SY.zonen=z?hbNetz('syZone','syZone',{position:[Z,3]},J,['mitte']):null;
 const Q=[],O=[];for(let k=0;k<SY.MAX;k++){for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])Q.push(x,y,k);O.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3)}
 SY.kugeln=hbNetz('syPlanet','syPlanet',{position:[Q,3]},O,['bild','ort','licht','farbe','gr','al']);SY.kugeln.t.alphaMode=BB.Constants.ALPHA_PREMULTIPLIED;SY.kugeln.m.alphaIndex=5;
 $('synamen').innerHTML=[...SY.P,...SY.V].map((p,k)=>'<span'+(k>=SY.P.length?' class="v"':'')+'>'+esc(p.n)+'</span>').join('')}
/* ---------- je Bild (flugSchritt) ---------- */
/* Kamera um den Stern: vor dem Zeichnen der Sterne */
function syKamera(dt){if(!SY.an&&!SY.zurueck||SF.flug)return;if(pnKamera(dt))return;const g=1-Math.exp(-7.7*dt),s=HA.soll;SY.ra+=haWinkel(s.ra-SY.ra)*g;SY.de+=(s.de-SY.de)*g;SY.d*=Math.exp(Math.log(SY.ds/SY.d)*(1-Math.exp(-(SY.v<1||SY.zurueck?2.4:6)*dt)));
 if(SY.zurueck&&Math.abs(Math.log(SY.d/SY.ds))<.01){SY.d=SY.ds;SY.zurueck=false}
 SY.rel=sfRichtung(SY.ra,SY.de).map(x=>x*SY.d);SF.pos=sfPlus(sfOrt(SF.bei),SY.rel,-SF.AE)}
function syMalen(dt,bild,px){if(SY.stern<0||!SY.bahn)return;SY.v=klemm(SY.v+(SY.an?dt/1.6:-dt/.5));SY.zv=klemm(SY.zv+(SY.an&&SY.zone?dt:-dt)/.5);const an=SY.v>0;for(const [q,z] of [[SY.bahn,an],[SY.kugeln,an],[SY.zonen,an&&SY.zv>0]])if(q&&q.m.isEnabled(false)!==z)q.m.setEnabled(z);if(!an){syNamen();return}
 if(SY.an&&SY.zeit&&!PN.reise)SY.T+=dt*SY.tempo;
 const v=glatt(0,1,SY.v),c=SY.an&&SY.rel?SY.rel:sfAb(sfOrt(SY.stern),SF.pos).map(x=>x/SF.AE),dreh=HIMMEL.dreh||new BB.Vector2(1,0),H=$('c').clientHeight,f=H/2/Math.tan(kam.fov/2),D=sfLen(c),M=kam.getViewMatrix(),Rs=sfRadius(SY.stern)*SF.RS/SF.AE;
 for(const q of [SY.bahn,SY.zonen,SY.kugeln])if(q){q.t.setVector2('dreh',dreh);q.t.setFloat('hell',q===SY.bahn?v*(1-glatt(.45,.9,PN.v)):v);if(q!==SY.kugeln)q.t.setVector3('mitte',v3(...c))}
 if(SY.zonen)SY.zonen.t.setFloat('hell',v*SY.zv*(1-glatt(.45,.9,PN.v)));SY.bahn.t.setVector2('bild',bild);SY.bahn.t.setFloat('breit',Math.max(1,1.3*px));SY.bahn.t.setFloat('wahl',SY.wahl);SY.bahn.t.setFloat('verg',SY.verg?1:0);
 const N=SY.MAX,ort=new Array(N*3).fill(0),li=new Array(N*3).fill(0),fa=new Array(N*3).fill(0),gr=new Array(N).fill(1),al=new Array(N).fill(0),eile=new Array(N).fill(0);
 SY.bilder=SY.P.map((p,k)=>{if(!p.a)return null;const o=syOrt(p),r=[o[0]+c[0],o[1]+c[1],o[2]+c[2]],d=sfLen(r),bahn=p.a/D*f,b=flugBildort(r);
  /* vergrößert: nach dem Durchmesser gestuft, nie größer als ein Teil der Bahn; echt: mindestens ein Lichtpunkt */
  const echt=(p.R||1)*4.2635e-5/d*f,g=SY.echt||PN.v>.45&&k!==PN.ziel?Math.max(1.9,echt):Math.max(echt,klemm(2.2+2.6*Math.sqrt(p.R||1),3,Math.max(2,bahn*.16)));
  const w=Math.acos(klemm(sySkal(r,c)/(d*D),-1,1)),hinter=d>D&&w<Math.asin(klemm(Rs/D,0,1));
  /* im Zeitraffer zu schnell für das Auge: Punkt weg, Bahn heller */
  const s=SY.an&&SY.zeit&&p.u?1-glatt(.45,1,p.u/SY.tempo):0;eile[k]=s;return {k,p,o,r,d,g,b,bahn,a:hinter?0:glatt(3,9,bahn)*(1-s)*(k===PN.ziel&&pnFertig()?1-glatt(2,5,echt):1)}});pnMalen(performance.now()/1000);
 const L=SY.bilder.filter(Boolean).sort((a,b)=>b.d-a.d);L.forEach((q,j)=>{const n=BB.Vector3.TransformNormal(v3(...sfEin(q.o).map(x=>-x)),M);ort.splice(j*3,3,...q.r.map(x=>x/q.d));li.splice(j*3,3,n.x,n.y,n.z);fa.splice(j*3,3,...q.p.farbe);gr[j]=q.g*px;al[j]=q.a});
 const t=SY.kugeln.t;t.setVector2('bild',bild);t.setArray3('ort',ort);t.setArray3('licht',li);t.setArray3('farbe',fa);t.setFloats('gr',gr);t.setFloats('al',al);SY.bahn.t.setFloats('eile',eile);SY.D=c;SY.f=f;syNamen()}
/* Namen als Text über dem Bild; wo sie sich überdecken, bleibt der äußere */
function syNamen(){const el=$('synamen'),an=SY.v>0&&SY.stern>=0&&!!SY.bilder;if(el.hidden===an)el.hidden=!an;if(!an)return;el.style.opacity=SY.v.toFixed(2);const E=el.children,frei=[],B=innerWidth,H=innerHeight;
 const setz=(k,x,y,zeig)=>{const e=E[k];if(!e)return;const b=e.offsetWidth||20;if(zeig)zeig=x>0&&y>0&&x+b<B&&y<H&&!frei.some(q=>x<q[0]+q[2]+4&&q[0]<x+b+4&&Math.abs(y-q[1])<17);e.style.visibility=zeig?'visible':'hidden';if(zeig){frei.push([x,y,b]);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}};
 const R=[...SY.P.keys()].reverse();if(SY.wahl>=0)R.unshift(...R.splice(R.indexOf(SY.wahl),1));
 for(const k of R){const q=SY.bilder[k];E[k].classList.toggle('w',k===SY.wahl);if(!q||!q.b)setz(k,0,0,false);else setz(k,q.b[0]+q.g+5,q.b[1]-9,(SY.namen||k===SY.wahl)&&PN.v<.3&&q.a>.3&&q.bahn>16)}
 SY.V.forEach((p,j)=>{const o=syAufE(p,.9),b=flugBildort([0,1,2].map(i=>o[i]+SY.D[i]));setz(SY.P.length+j,b?b[0]+4:0,b?b[1]+3:0,!!b&&SY.verg&&PN.v<.3&&p.a/sfLen(SY.D)*SY.f>24)})}
/* ---------- Anfassen, Karte, Leiste ---------- */
function syTreffer(x,y){let s=-1,b=TOUCH?30:18;for(const q of SY.bilder||[])if(q&&q.b&&q.a>.2){const w=Math.max(0,Math.hypot(q.b[0]-x,q.b[1]-y)-q.g);if(w<b){b=w;s=q.k}}return s}
function syTip(x,y){if(PN.ziel>=0){$('tip').style.display='none';$('c').style.cursor='grab';return -1}const k=syTreffer(x,y),tip=$('tip');$('c').style.cursor=k>=0?'pointer':'grab';if(k<0){tip.style.display='none';return -1}const p=SY.P[k];
 tip.innerHTML='<b>'+esc(p.voll)+'</b><br><span class="m">'+(p.u?'Umlauf '+syDauer(p.u)+'<br>':'')+pcOder('Klick','Tippen')+' = heranholen</span>';tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,x+14))+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,y+14)+'px';return k}
function syKlick(x,y){const k=syTip(x,y);$('tip').style.display='none';if(k>=0)syWahl(k)}
function syWahl(k){const p=SY.P[k],alt=SY.wahl===k;SY.wahl=alt?-1:k;if(alt)syHin(Math.max(...SY.P.filter(q=>q.a).map(syWeit)));else if(p.a)syHin(syWeit(p));flugKarte();hbWach()}
const syKurz=x=>haZahl(+x.toPrecision(x>=100?3:2)),syDauer=u=>u<1?syKurz(u*24)+' Stunden':u<800?syKurz(u)+' Tage':syKurz(u/365.25)+' Jahre';
const syVergl=(x,j,erde,jup)=>x>=j*.3?(q=>q>.95&&q<1.05?'etwa wie Jupiter':syKurz(q)+jup)(x/j):x>.95&&x<1.05?'etwa wie die Erde':syKurz(x)+erde;
const SY_ART=['','bei Bedeckungen: Er zieht vor seinem Stern vorbei und verdunkelt ihn ein wenig','am Wackeln des Sterns','auf einem direkten Bild','an der Bewegung des Sterns am Himmel','als Gravitationslinse','an verschobenen Bedeckungszeiten'];
function syAngaben(p){if(p.sonne&&p.n==='Erde')return ['Abstand zur Sonne: 150 Millionen Kilometer','Ein Jahr: 365 Tage','Durchmesser: 12.742 Kilometer','<b class="z">In der bewohnbaren Zone.</b> Hier wohnen wir.'].map(t=>'<div>'+t+'</div>').join('');
 const z=SY.z,L=[];if(p.f&8)L.push('<b class="u">Umstritten:</b> Ob es ihn gibt, ist nicht sicher (gestrichelte Bahn).');
 L.push(p.a?(p.sonne?'Abstand zur Sonne: ':'Abstand zum Stern: ')+(p.a>.95&&p.a<1.05?'wie Erde–Sonne':syKurz(p.a)+'-mal Erde–Sonne')+(p.f&1?' (gerechnet)':''):'Abstand zum Stern unbekannt, deshalb ohne Bahn.');if(p.u)L.push('Ein Jahr dort: '+syDauer(p.u)+(p.f&2?' (gerechnet)':''));
 if(p.R)L.push('Durchmesser: '+syVergl(p.R,p.sonne?1e9:11.2,'-mal Erde','-mal Jupiter')+(p.sonne?'':p.f&4?' (gemessen)':' (geschätzt)'));if(p.m&&p.ma)L.push('Masse: '+(p.ma===2||p.ma===5?'mindestens ':p.ma===4?'höchstens ':'')+syVergl(p.m,p.sonne?1e9:317.8,'-mal Erde','-mal Jupiter')+(p.sonne||p.ma===2||p.ma>3?'':p.ma===3?' (geschätzt)':' (gemessen)'));
 if(z&&p.a)L.push(p.a<z[0]?'Zu heiß für flüssiges Wasser.':p.a>z[1]?'Zu weit weg für flüssiges Wasser auf der Oberfläche.':'<b class="z">In der bewohnbaren Zone.</b> '+(p.sonne?'Flüssiges Wasser an der Oberfläche gibt es dort heute trotzdem nicht.':p.m>10||p.R>1.8?'Vermutlich aber ein Gasplanet ohne feste Oberfläche.':'Ob es dort Wasser gibt, ist nicht bekannt.'));
 if(!p.eb&&p.a)L.push('Form der Bahn unbekannt, als Kreis gezeichnet.');if(p.f&16)L.push('Er kreist um zwei Sterne zugleich.');if(p.jahr)L.push('Entdeckt '+p.jahr+(SY_ART[p.art]?' '+SY_ART[p.art]:'')+'.');return L.map(t=>'<div>'+t+'</div>').join('')}
function syKarte(){if(PN.ziel>=0&&!(PN.reise&&!PN.reise.hin)){pnKarte();return}const i=SY.stern,k=$('fkarte'),o=k.scrollTop;k.innerHTML='<b>'+(i?esc(sfName(i)):'Unser Sonnensystem')+'</b><div>'+syText(i)+'</div><div class="syl">'+SY.P.map((p,n)=>'<button data-p="'+n+'"'+(n===SY.wahl?' class="w"':'')+'><span>'+esc(p.n)+(p.f&8?' ?':'')+'</span><span>'+(p.u?syDauer(p.u):'')+'</span></button>'+(n===SY.wahl?'<div class="sya">'+syAngaben(p)+(p.a?'<button id="pnlos">Hinfliegen</button>':'')+'</div>':'')).join('')+'</div><div class="m'+(SY.wahl<0?'':' nebst')+'">'+(i?'Abstände maßstäblich. Wie die Bahnen im Raum liegen und wo die Planeten gerade stehen, ist hier frei gewählt.':'Abstände maßstäblich, Planeten dort, wo sie heute stehen.')+' <span id="sygr"></span></div><button id="fkzu" title="Schließen">×</button>';
 k.scrollTop=o;k.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>syWahl(+b.dataset.p));if($('pnlos'))$('pnlos').onclick=()=>pnHin(SY.wahl);$('fkzu').onclick=()=>{k.hidden=true};syHinweis()}
function syHinweis(){if($('sygr'))$('sygr').textContent=SY.echt?'Planeten in echter Größe; was zu klein ist, erscheint als Lichtpunkt.':'Planeten stark vergrößert.';const el=$('syhin');if(!el)return;const T=[];if(SY.an){if(SY.zeit)T.push(SY.tempo?'1 Sekunde = '+SY.tempoT:'Umlaufzeit unbekannt');if(SY.zone&&PN.ziel<0)T.push(SY.z?'Grün: flüssiges Wasser möglich':'Bewohnbare Zone hier nicht bestimmbar')}el.hidden=!T.length;el.textContent=T.join(' · ')}
const SY_KNOPF=[['zeit','Zeitraffer','Zeit','Planeten kreisen lassen'],['zone','Bewohnbare Zone','Zone','Wo flüssiges Wasser möglich ist'],['verg','Vergleich','Vergleich','Bahnen aus unserem Sonnensystem'],['echt','Echte Größe','Größe','Planeten nicht vergrößern'],['namen','Namen','Namen','Namen der Planeten']];
function syLeiste(){const l=$('sleiste');l.hidden=!SY.an;syHinweis();if(!SY.an)return;if(!l.firstChild){l.innerHTML=SY_KNOPF.map(([w,t,k,h])=>'<button data-w="'+w+'" title="'+h+'"><span class="lang">'+t+'</span><span class="kurz">'+k+'</span></button>').join('')+'<button id="pnstern" title="Zwischen Sonnenseite und Gegenlicht wechseln"></button><button id="syzu" title="Zurück vor den Stern">Zurück</button>';
  l.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{b.blur();const w=b.dataset.w;SY[w]=!SY[w];/* Vergleichsbahn liegt außerhalb des Bilds: zurückweichen */if(w==='verg'&&SY.verg&&SY.V.length){const d=syPasst(Math.min(...SY.V.map(p=>p.a)));if(d>SY.ds){SY.ds=Math.min(d,SY.max);syTempo()}}syLeiste();hbWach()});$('pnstern').onclick=()=>{$('pnstern').blur();pnUmsehen()};$('syzu').onclick=()=>{$('syzu').blur();syZurueck()}}
 for(const b of l.querySelectorAll('[data-w]')){b.classList.toggle('aus',!SY[b.dataset.w]);b.hidden=PN.ziel>=0?b.dataset.w!=='zeit':b.dataset.w==='verg'&&!SY.stern}const n=$('pnstern');n.hidden=PN.ziel<0;n.textContent=PN.gegen?'Tagseite':SY.stern?'Zum Stern':'Zur Sonne';$('syzu').title=PN.ziel>=0?'Zurück zu den Bahnen':'Zurück vor den Stern';for(const b of l.children)if(b.id!=='syzu')b.disabled=!!PN.reise}
