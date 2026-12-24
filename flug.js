/* LearningSpace – Sternenflug (aus der Himmelsansicht): 68.000 Sterne mit gemessener Entfernung, man fliegt wirklich hindurch.
   Daten in sternenraum.js, erst beim ersten Flug geladen. Ort SF.pos in Lichtjahren (Achsen wie zuRaum, Sonne = 0), in JS mit doppelter Genauigkeit; der nahe Stern (Ziel, Start) wird deshalb einzeln als Kugel gezeichnet (sfKugel), die anderen als Punkte.
   Helligkeit jedes Sterns folgt aus seiner wahren Leuchtkraft und der Entfernung zum Schiff. Zu Hause sieht der Himmel genauso aus wie ohne Flug. Milchstraße bleibt stehen (sie ist viel weiter weg), Nebelflecken blenden aus. */
'use strict';
const SF={an:false,da:false,laedt:false,will:null,pos:[0,0,0],bei:0,daheim:true,wahl:-1,flug:null,tief:0,n:0,
 AE:1.58125e-5,RS:7.3535e-8,BILD:9,DREH:1.5};   /* Lichtjahre je Astronomische Einheit, Sonnenradius; Ankunft: Stern hat 9 Grad Radius; Sekunden zum Umdrehen */
const SF_ORT='uniform vec3 auge;uniform vec3 nahr;vec3 ri(vec3 p){vec3 q=p-auge;return dot(q,q)<.0025?nahr:normalize(q);}';
S3.sfPunktVertexShader='precision highp float;attribute vec3 position;attribute float mag;attribute float nr;attribute vec3 blass;attribute vec3 satt;'+HB_DREH+SF_ORT+'uniform float pr;uniform float tief;uniform vec2 weg;varying vec3 vF;varying float vA;void main(){float d=max(length(position-auge),1e-6),m=mag+5.*log(d/32.6156)/2.302585;gl_Position=ab(ri(position));vA=clamp(1.27-clamp(m,-1.5,6.)*.105,.66,1.08)*(1.-smoothstep(6.+tief*.1,6.02+tief*.9,m));'+
 'gl_PointSize=pr*(2.3+max(0.,4.8-clamp(m,-1.5,6.))*1.45+min(12.,max(0.,-1.5-m)*.6));if(vA<=0.||abs(nr-weg.x)<.5||abs(nr-weg.y)<.5)gl_Position=vec4(2.,2.,2.,1.);float k=min(1.,(m<=1.5?1.:1.-(m-1.5)/1.5*.4)*1.2)*(1.-smoothstep(3.,3.4,m));vF=mix(blass,satt,clamp(k,0.,1.));}';
S3.sfPunktFragmentShader=S3.sterneFragmentShader;
S3.sfRingVertexShader='precision highp float;attribute vec3 position;attribute float mag;attribute float nr;'+HB_DREH+SF_ORT+'uniform float pr;uniform float bei;varying float vR;varying float vA;void main(){float d=max(length(position-auge),1e-6),m=mag+5.*log(d/32.6156)/2.302585;gl_Position=ab(ri(position));vR=pr*7.5;gl_PointSize=vR*2.+3.;vA=mix(1.,.38,smoothstep(5.,7.,m));if(abs(nr-bei)<.5)gl_Position=vec4(2.,2.,2.,1.);}';
S3.sfRingFragmentShader='precision highp float;varying float vR;varying float vA;uniform float hell;void main(){float l=length(gl_PointCoord-.5)*(vR*2.+3.);gl_FragColor=vec4(vec3(.10,.62,.34)*clamp(1.15-abs(l-vR),0.,1.)*vA*hell,1.);}';
S3.sfLinieVertexShader='precision highp float;attribute vec3 position;attribute vec3 ende;attribute float teil;attribute float seite;attribute float nr;attribute float weit;'+HB_DREH+SF_ORT+'uniform float heim;uniform vec2 bild;uniform float breit;uniform vec2 vor;varying float vS;varying float vH;void main(){vH=(1.+(abs(nr-vor.x)<.5?vor.y*1.1:0.))*(1.-smoothstep(1.,2.2,heim/weit));vec3 a=ri(position),b=ri(ende);float w=acos(clamp(dot(a,b),-1.,1.)),l=min(.0131/max(w,1e-4),.18),x=mix(l,1.-l,teil);vec4 p=ab(normalize(mix(a,b,x))),t=ab(normalize(mix(a,b,x+.01)));vec2 r=(t.xy*p.w-p.xy*t.w)*bild;r/=max(length(r),1e-9);p.xy+=vec2(-r.y,r.x)*seite*(breit*.5+1.)*2./bild*p.w;vS=seite*(breit*.5+1.);gl_Position=p;}';
S3.sfLinieFragmentShader=S3.hbLinieFragmentShader;
S3.sfNameVertexShader='precision highp float;attribute vec3 position;attribute vec2 weg;attribute vec2 uv;attribute float mag;'+HB_DREH+SF_ORT+'uniform vec2 bild;uniform float gr;uniform float grenze;uniform float heim;varying vec2 vU;varying float vA;void main(){vU=uv;float d=max(length(position-auge),1e-6),m=mag<-50.?-9.:mag+5.*log(d/32.6156)/2.302585;vA=clamp((grenze-m)*3.,0.,1.);if(mag<-50.)vA*=1.-smoothstep(1.,2.2,heim/length(position));if(mag>-50.&&d<.05)vA=0.;vec4 p=ab(ri(position));p.xy=((floor((p.xy/max(p.w,1e-6)*.5+.5)*bild)+floor(weg*gr+.5))/bild*2.-1.)*p.w;if(vA<=0.||p.w<=0.)p=vec4(2.,2.,2.,1.);gl_Position=p;}';
S3.sfNameFragmentShader=S3.hbNameFragmentShader;
/* ein naher Stern: aus der Ferne derselbe Lichtpunkt, aus der Nähe eine Kugel mit dunklerem Rand, körniger Oberfläche und Lichthof */
S3.sfKugelVertexShader='precision highp float;attribute vec3 position;'+HB_DREH+'uniform vec3 richt;uniform vec2 bild;uniform float halb;varying vec2 vP;void main(){vP=position.xy*halb;vec4 p=ab(richt);p.xy+=vP*2./bild*p.w;if(p.w<=0.)p=vec4(2.,2.,2.,1.);gl_Position=p;}';
S3.sfKugelFragmentShader=`precision highp float;varying vec2 vP;uniform float sch;uniform float pkt;uniform float al;uniform float hell;uniform float korn;uniform float grob;uniform float t;uniform vec3 satt;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float l=length(vP),r=l*l/(pkt*pkt*.25),w=smoothstep(.8,5.,sch);vec3 c=vec3(0.);float deck=0.;
 if(r<1.&&w<1.){vec3 q=pow(satt*(exp(-r*4.5)+exp(-r*1.2)*.12)*al,vec3(2.2));float m=min(q.r,min(q.g,q.b));q+=(m<.04?.4*sqrt(m):m+.04)-m;c+=q/1.08*(1.-w);}
 if(w>0.){float q=l/sch;vec3 f=pow(satt,vec3(2.2));deck=clamp(sch-l+.5,0.,1.)*w;
  if(q<1.){float mu=sqrt(max(0.,1.-q*q)),a=t*.02;vec3 n=vec3(vP/sch,mu);n=vec3(n.x*cos(a)+n.z*sin(a),n.y,n.z*cos(a)-n.x*sin(a));
   float g=n3(n*korn+vec3(0.,t*.03,0.))*.5+n3(n*korn*2.3)*.3+n3(n*korn*5.1)*.2;
   g=.5+(g-.5)*grob;c+=deck*mix(f,pow(f,vec3(.5)),.25+.75*mu*g)*(.30+.70*mu)*(.50+1.1*g);}
  float s=max(q-1.,0.),rand=pow(clamp((3.-q)*.5,0.,1.),2.);c+=(1.-deck)*w*f*(exp(-s*9.)*.55+exp(-s*2.2)*.16)*rand;}
 gl_FragColor=vec4(c*hell,deck*hell);}`;
/* ---------- Daten ---------- */
const sfBytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
function sfRichtung(ra,de){return zuRaum(aeq(ra,de))}
/* Richtung im Raum -> Rektaszension, Deklination */
function sfGrad(d){const b=HIMMEL.basis,e=b.X.scale(d[0]).add(b.Y.scale(d[1])).add(b.F.scale(-d[2]));return [Math.atan2(e.y,e.x)*180/Math.PI,Math.asin(klemm(e.z/e.length(),-1,1))*180/Math.PI]}
const sfAb=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sfLen=a=>Math.hypot(a[0],a[1],a[2]),sfEin=a=>{const l=sfLen(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},sfPlus=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const sfOrt=i=>[SF.P[i*3],SF.P[i*3+1],SF.P[i*3+2]];
const sfMag=i=>SF.M[i]+5*Math.log10(Math.max(1e-9,sfLen(sfAb(sfOrt(i),SF.pos)))/32.6156);
/* Planetensterne: Verweis über HIP-Nummer, Ort oder zusätzlicher Stern (exoplaneten.js) -> laufende Nummer; Name, wo der Katalog keinen hat */
function sfSysteme(n){const E=EXOPLANETEN,H=new Map(),G=(ra,de)=>{const r=sfRichtung(ra,de);let s=-1,b=.9999;for(const i of L){const p=sfOrt(i),d=sfLen(p),c=(p[0]*r[0]+p[1]*r[1]+p[2]*r[2])/d;if(c>b){b=c;s=i}}return s},L=[];
 for(let i=n-1;i>0;i--){const h=SF.HIP[i*3]|SF.HIP[i*3+1]<<8|SF.HIP[i*3+2]<<16;if(h)H.set(h,i);else L.push(i)}
 for(const [ra,de,d,M] of E.orte){const i=G(ra,de);if(i<0)continue;const r=sfRichtung(ra,de);for(let k=0;k<3;k++)SF.P[i*3+k]=r[k]*d;SF.M[i]=M}
 SF.EX=new Map();for(const s of E.systeme){const v=s[0],i=Array.isArray(v)?G(v[0],v[1]):v<0?n-1-v:H.get(v);if(i>0&&!SF.EX.has(i))SF.EX.set(i,s)}}
function sfBauen(){const Q=STERNENRAUM,n=Q.n,U=(k,A)=>new A(sfBytes(Q[k]).buffer),ra=U('ra',Uint16Array),de=U('de',Int16Array),d=U('d',Uint16Array),M=U('M',Int16Array),tf=sfBytes(Q.tf),b=HIMMEL.basis;
 const E=EXOPLANETEN,nz=n+E.sterne.length;SF.T=sfBytes(Q.t);SF.TF=tf;SF.F=sfBytes(Q.f);SF.KB=sfBytes(Q.k);SF.HIP=sfBytes(Q.hip);SF.M=new Float32Array(nz);SF.P=new Float32Array(nz*3);
 const N=new Float32Array(nz),C=new Float32Array(nz*3),S=new Float32Array(nz*3),X=[b.X.x,b.X.y,b.X.z],Y=[b.Y.x,b.Y.y,b.Y.z],F=[b.F.x,b.F.y,b.F.z],farb=Array.from({length:256},(_,i)=>{const K=2000*Math.pow(25,i/255);return [kFarbe(K,9),kFarbe(K,-1)]});
 for(let i=0;i<n;i++){const a=ra[i]/65536*TAU,e=de[i]/32767*Math.PI/2,r=i?Math.pow(1e5,d[i]/65535):0,c=Math.cos(e),x=c*Math.cos(a)*r,y=c*Math.sin(a)*r,z=Math.sin(e)*r;SF.P[i*3]=x*X[0]+y*X[1]+z*X[2];SF.P[i*3+1]=x*Y[0]+y*Y[1]+z*Y[2];SF.P[i*3+2]=-(x*F[0]+y*F[1]+z*F[2]);SF.M[i]=M[i]/100;N[i]=i;C.set(farb[tf[i]][0],i*3);S.set(farb[tf[i]][1],i*3)}
 /* zusätzliche Sterne hinten anhängen */
 {const mehr=(a,k=1)=>{const b=new Uint8Array(nz*k);b.set(a);return b};SF.T=mehr(SF.T);SF.TF=mehr(tf);SF.F=mehr(SF.F);SF.KB=mehr(SF.KB);SF.HIP=mehr(SF.HIP,3);
  E.sterne.forEach(([ra,de,d,M,k],j)=>{const i=n+j,r=sfRichtung(ra,de),s=E.systeme.find(s=>s[0]===-1-j),t=Math.round(klemm(Math.log((s&&s[4]||3200)/2000)/Math.log(25))*255);for(let q=0;q<3;q++)SF.P[i*3+q]=r[q]*d;SF.M[i]=M;N[i]=i;SF.T[i]=SF.TF[i]=t;SF.F[i]=s&&s[4]>9000?4:1;SF.KB[i]=k;C.set(farb[t][0],i*3);S.set(farb[t][1],i*3)});sfSysteme(n)}
 /* Finger-Geräte: nur der vordere Teil (alle mit bloßem Auge sichtbaren, die Nachbarn der Sonne und die leuchtkräftigsten) */
 SF.n=TOUCH?Math.min(n,36000):n;const I=SF.I=Uint32Array.from([...Array(SF.n).keys(),...[...SF.EX.keys()].filter(i=>i>=SF.n)]);
 const ort=['auge','nahr'];SF.punkte=hbNetz('sfPunkte','sfPunkt',{position:[SF.P,3],mag:[SF.M,1],nr:[N,1],blass:[C,3],satt:[S,3]},I,[...ort,'pr','tief','weg']);SF.punkte.t.pointsCloud=true;SF.punkte.t.setFloat('hell',1);SF.punkte.m.alphaIndex=1;
 /* auf Wunsch: Ring um alle Sterne mit bekannten Planeten */
 {const J=[...SF.EX.keys()];SF.ringe=hbNetz('sfRinge','sfRing',{position:[J.flatMap(i=>[...SF.P.subarray(i*3,i*3+3)]),3],mag:[J.map(i=>SF.M[i]),1],nr:[J,1]},J.map((_,k)=>k),[...ort,'pr','bei']);SF.ringe.t.pointsCloud=true}
 /* mittlere Entfernung der Sterne je Sternbild: weit dahinter blenden Linien und Name aus, sonst drängt sich alles um die Sonne */
 const dist=STERNBILDER.bilder.map((_,nr)=>{const L=Q.linien.filter(l=>l[2]===nr).flatMap(l=>[l[0],l[1]]).map(i=>sfLen(sfOrt(i))).sort((a,b)=>a-b);return L[L.length>>1]||300});
 {const P=[],E=[],T=[],Z=[],R=[],J=[],G=[],K=12;let k=0;for(const [a,b,nr] of Q.linien)for(let i=0;i<=K;i++){for(const s of [-1,1]){P.push(...sfOrt(a));E.push(...sfOrt(b));T.push(i/K);Z.push(s);R.push(nr);G.push(dist[nr])}if(i<K)J.push(k,k+1,k+2,k+1,k+3,k+2);k+=2}
  SF.linien=hbNetz('sfLinien','sfLinie',{position:[P,3],ende:[E,3],teil:[T,1],seite:[Z,1],nr:[R,1],weit:[G,1]},J,[...ort,'heim','bild','breit','farbe','vor']);hbFarbe(SF.linien.t,'farbe',HB.LINIE)}
 /* Namen: dieselbe Tafel wie in der Himmelsansicht; der Schriftzug eines Sternbilds steht in der mittleren Entfernung seiner Sterne */
 {const m=HB.schrift.m,B=STERNBILDER.bilder,P=[],G=[],J=[];  B.forEach((b,nr)=>{const r=sfRichtung(b[5],b[6]).map(x=>x*dist[nr]);for(let i=0;i<4;i++){P.push(...r);G.push(-99)}});for(const i of Q.namen)for(let k=0;k<4;k++){P.push(...sfOrt(i));G.push(SF.M[i])}
  for(let i=0;i<G.length/4;i++)J.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  SF.schrift=hbNetz('sfNamen','sfName',{position:[P,3],weg:[m.getVerticesData('weg'),2],uv:[m.getVerticesData('uv'),2],mag:[G,1]},J,[...ort,'heim','bild','gr','grenze','bildF','sternF'],['tafel']);SF.schrift.t.setTexture('tafel',HB.tafel);hbFarbe(SF.schrift.t,'bildF',HB.BILD);hbFarbe(SF.schrift.t,'sternF',HB.STERN)}
 SF.kugeln=[0,1].map(i=>{const q=hbNetz('sfKugel'+i,'sfKugel',{position:[[-1,-1,0,1,-1,0,1,1,0,-1,1,0],3]},[0,1,2,0,2,3],['richt','bild','halb','sch','pkt','al','korn','grob','t','satt']);q.t.alphaMode=BB.Constants.ALPHA_PREMULTIPLIED;q.m.alphaIndex=2+i;return q});
 for(const k of ['ra','de','d','M','t','tf','f','k','hip'])Q[k]=null;SF.da=true}
function sfLaden(){if(SF.da||SF.laedt)return;SF.laedt=true;Promise.all(['sternenraum.js','exoplaneten.js'].map(n=>new Promise((ja,nein)=>{if(n[0]==='s'?window.STERNENRAUM:window.EXOPLANETEN){ja();return}const s=document.createElement('script');s.src=n;s.onload=ja;s.onerror=()=>{s.remove();nein()};document.head.appendChild(s)}))).then(()=>{SF.laedt=false;hbWach()},()=>{SF.laedt=false;SF.will=null;toast('Die Sterne sind gerade nicht erreichbar.',true)})}
/* ---------- Angaben zu einem Stern ---------- */
const sfK=i=>{const s=i&&SF.EX.get(i);return s&&s[4]||2000*Math.pow(25,SF.T[i]/255)};   /* Planetensterne: Werte aus dem NASA-Archiv */
/* Durchmesser in Sonnen aus Leuchtkraft und Temperatur (bolometrische Korrektur nach Flower 1996/Torres 2010) */
/* gemessene Werte bekannter Sterne (gerundet, Literatur); rote Zwerge nach absoluter Helligkeit, dort gilt die Formel nicht */
const SF_MESS={'Proxima Centauri':.154,'Barnards Pfeilstern':.19,'Alpha Centauri A':1.22,'Alpha Centauri B':.86,Sirius:1.71,'Epsilon Eridani':.74,Prokyon:2.05,Altair:1.8,Vega:2.5,Arktur:25,Aldebaran:45,Beteigeuze:760,Antares:680,Deneb:200,Polarstern:46,Mira:330},SF_ZWERG=[[8.8,.6],[10.1,.45],[12.8,.26],[14.2,.18],[15.5,.15],[16.6,.13],[18.7,.11],[25,.09]];
function sfRadius(i){const me=SF_MESS[(STERNENRAUM.bez[i]||'').slice(1)];if(me)return me;{const s=i&&SF.EX.get(i);if(s&&s[3])return s[3]}if(SF.M[i]>8.8&&(SF.F[i]&7)===1){const k=Math.max(1,SF_ZWERG.findIndex(z=>z[0]>=SF.M[i])),[a,p]=SF_ZWERG[k-1],[b,q]=SF_ZWERG[k];return p+(q-p)*klemm((SF.M[i]-a)/(b-a))}
 const T=Math.max(3000,sfK(i)),x=Math.log10(T),p=x>3.9?[-118115.450538963,137145.973583929,-63623.3812100225,14741.2923562646,-1705.87278406872,78.8731721804990]:x>3.7?[-37051.0203809015,38567.2629965804,-15065.1486316025,2617.24637119416,-170.623810323864]:[-19053.7291496456,15514.4866764412,-4212.78819301717,381.476328422343];
 const bc=p.reduce((s,a,k)=>s+a*Math.pow(x,k),0);return i?Math.sqrt(Math.pow(10,(4.74-SF.M[i]-klemm(bc,-5,0))/2.5))/Math.pow(sfK(i)/5772,2):1}
const sfNah=i=>i?sfRadius(i)*SF.RS/Math.sin(rad(SF.BILD)):SF.AE;   /* Abstand bei der Ankunft; Sonne: Abstand der Erde */
function sfName(i){const s=i&&SF.EX.get(i);if(s&&s[2])return s[1];const b=i<STERNENRAUM.vorn?STERNENRAUM.bez[i]:'',k=STERNBILDER.bilder[SF.KB[i]],h=SF.HIP[i*3]|SF.HIP[i*3+1]<<8|SF.HIP[i*3+2]<<16;return b[0]==='='?b.slice(1):b&&k?b+' ('+k[0]+')':s?s[1]:h?'HIP '+h:'Stern ohne Namen'}
function sfArt(i){if(!i)return 'Gelber Stern, unsere Sonne';const T=sfK(i),f=SF.F[i]&7,r=sfRadius(i),w=T<3900?'Rot':T<5150?'Orangefarben':T<6000?'Gelb':T<7500?'Gelbweiß':T<10000?'Weiß':'Blauweiß';
 if(f===4)return 'Weißer Zwerg';if(f===3)return w+'er Überriese';if(f===2||!f&&r>9)return w+'er Riese';if(T<3900||T<4200&&SF.M[i]>8.5)return 'Roter Zwerg';return w+'er Stern'+(T>=5300&&T<6100&&r>.8&&r<1.3?', der Sonne ähnlich':'')}
const sfRund=x=>x>=100?+x.toPrecision(2):x>=10?Math.round(x):Math.round(x*10)/10;
const sfLj=d=>d<.1?(x=>x<90?haZahl(Math.max(1,Math.round(x)))+' Lichtminuten':x<2880?haZahl(Math.round(x/60))+' Lichtstunden':haZahl(Math.round(x/1440))+' Lichttage')(d*525960):d<.95?haZahl(Math.round(d*100)/100)+' Lichtjahre':d<20?haZahl(Math.round(d*10)/10)+' Lichtjahre':haZahl(Math.round(d))+' Lichtjahre';
const sfUns=i=>!!(SF.F[i]&8);
function sfWeit(i){const d=sfLen(sfOrt(i));return (d>=20?'etwa ':'')+sfLj(d>=100?sfRund(d):d)+(sfUns(i)?' (unsicher)':'')}
function sfGroesse(i){const r=sfRadius(i),ae=r*.00465,b=[[5.2,'Jupiterbahn'],[1.52,'Marsbahn'],[1,'Erdbahn'],[.72,'Venusbahn'],[.39,'Merkurbahn']].find(x=>ae>=x[0]);
 return (r<.08?'etwa so groß wie die Erde':r<.95?'etwa '+haZahl(Math.max(2,Math.round(r*20))*5)+' % des Sonnendurchmessers':r<1.08?'etwa so groß wie die Sonne':'etwa '+haZahl(sfRund(r))+'-facher Durchmesser der Sonne')+(b?'. Anstelle der Sonne würde er bis über die '+b[1]+' reichen':'')}
/* ---------- Ein, aus, fliegen ---------- */
/* w: Stern, der gleich gewählt werden soll (Nr. in STERNBILDER.namen) */
function flugAn(w=-1){if(!HA.an||SF.an||HA.wechsel)return;SF.will={w};sfLaden();hbWach()}
function flugStart(){const w=SF.will.w;SF.will=null;SF.an=true;SF.pos=[0,0,0];SF.bei=0;SF.daheim=true;SF.flug=null;SF.wahl=-1;SF.tief=0;SF.ring=false;Object.assign(SY,{zeit:false,zone:false,verg:false,echt:false,namen:true});HA.nr=HA.fest=-1;STERNE.m.setEnabled(false);SF.punkte.m.setEnabled(true);$('tip').style.display='none';if(w>=0)flugWahl(STERNENRAUM.namen[w],false);haLeiste();flugKarte();hbWach()}
function flugWeg(){SF.will=null;if(!SF.an)return;syAus(true);SF.an=false;SF.flug=null;SF.wahl=-1;SF.pos=[0,0,0];for(const q of [SF.punkte,SF.ringe,SF.linien,SF.schrift,...SF.kugeln])q.m.setEnabled(false);STERNE.m.setEnabled(true);HGRUND.t.setFloat('nebel',1);$('fkarte').hidden=true;$('fsonne').hidden=true;$('tip').style.display='none';haLeiste();hbWach()}
/* zurück in die Himmelsansicht; war man unterwegs, hinter einer kurzen Schwarzblende */
function flugEnde(){if(!SF.an||HA.wechsel)return;if(SF.daheim&&!SF.flug){flugWeg();return}HA.wechsel=true;const c=$('c');c.style.transition='opacity .22s';c.style.opacity=0;setTimeout(()=>{flugWeg();c.style.opacity=1;setTimeout(()=>{c.style.transition='';HA.wechsel=false},240)},240)}
function flugWahl(i,hin=true){SF.wahl=i;if(hin)flugBlick(i);flugKarte();if(SF.an)haLeiste();hbWach()}
function flugBlick(i){const d=sfAb(sfOrt(i),SF.pos);if(sfLen(d)>0){const [ra,de]=sfGrad(sfEin(d));haZiel(ra,de)}}
/* Rest der Strecke als Anteil: zügig los, gleichmäßig vorbei an den Sternen, zuletzt exponentiell heran; q = Endabstand/Strecke */
function sfKurve(q){const w0=.52;let a=1,b=1/w0-1e-12;const end=a=>Math.log(1-a*w0)-a/(1-a*w0)*(1-w0);for(let i=0;i<60;i++){const m=(a+b)/2;if(end(m)>Math.log(q))a=m;else b=m}a=(a+b)/2;const r0=1-a*w0,l=a/r0;
 /* Zeit weich anfahren und abbremsen */
 const A=.16,B=.14,V=1/(1-A/2-B/2),zeit=u=>u<A?V*u*u/(2*A):u<1-B?V*(u-A/2):1-V*(1-u)*(1-u)/(2*B);return u=>{const w=zeit(klemm(u));return w<w0?1-a*w:r0*Math.exp(-l*(w-w0))}}
function flugLos(i){if(!SF.an||SF.flug||HA.wechsel||i<0||i===SF.bei&&(SY.an||SY.zurueck))return;if(i===SF.bei&&!(i===0&&!SF.daheim&&sfLen(SF.pos)>SF.AE*2))return;const A=sfOrt(SF.bei),Z=sfOrt(i),r=sfEin(sfAb(Z,A)),e=SF.daheim?SF.AE:Math.max(sfLen(sfAb(SF.pos,A)),1e-9),D=sfLen(sfAb(Z,A))-e,nah=sfNah(i);
 if(!(D>nah*2)){toast('Dieser Stern steht direkt nebenan.');return}   /* enge Doppelsterne: im Katalog am selben Ort */
 const o0=SF.daheim?r:sfEin(sfAb(SF.pos,A));SF.flug={von:SF.bei,nach:i,A,Z,r,e,D,nah,o0,t0:performance.now(),dauer:7.5+1.7*klemm(Math.log10(Math.max(1,D)),0,3.2),k:sfKurve(nah/D),frei:false,start:sfLen(SF.pos),warp:false};
 SF.daheim=false;SF.wahl=i;SF.zeit=0;syAus(false);const [ra,de]=sfGrad(r);haZiel(ra,de,55);$('tip').style.display='none';flugKarte();haLeiste();hbWach()}
function flugOrt(j){const g=SF.flug;if(!g)return;const t=(j-g.t0)/1000;
 if(t<SF.DREH){/* um den Startstern herum auf die Seite des Ziels, damit der Weg nicht durch ihn hindurch führt */
  const u=glatt(0,1,t/SF.DREH);let p=g.o0,w=Math.acos(klemm(p[0]*g.r[0]+p[1]*g.r[1]+p[2]*g.r[2],-1,1)),q=g.r;if(w>3.1){q=sfEin(Math.abs(p[1])<.9?[p[2],0,-p[0]]:[0,p[2],-p[1]]);const s=u*w;SF.pos=sfPlus(g.A,[0,1,2].map(k=>p[k]*Math.cos(s)+q[k]*Math.sin(s)),g.e)}
  else if(w<1e-4)SF.pos=sfPlus(g.A,g.r,g.e);else SF.pos=sfPlus(g.A,[0,1,2].map(k=>(p[k]*Math.sin((1-u)*w)+q[k]*Math.sin(u*w))/Math.sin(w)),g.e);return}
 if(!g.warp){g.warp=true;ton('warp')}
 const u=(t-SF.DREH)/g.dauer;SF.pos=sfPlus(g.Z,g.r,-g.D*g.k(u));
 if(u>=1){SF.pos=sfPlus(g.Z,g.r,-g.nah);SF.bei=g.nach;SF.zeit=g.dauer+SF.DREH;SF.strecke=g.D;SF.flug=null;ton('ok');flugKarte();haLeiste();hbWach()}}
/* je Bild aus himmelSchritt: v Linien, n Namen (0–1) */
function flugSchritt(dt,v,n,bild,px){if(SF.will&&HA.an&&HB.da&&window.STERNENRAUM&&window.EXOPLANETEN&&!HA.wechsel){if(!SF.da)sfBauen();flugStart()}if(!SF.an)return;
 const j=performance.now(),t=j/1000;flugOrt(j);syKamera(dt);const g=SF.flug,p=SF.pos,weg=sfLen(p),hin=g?g.nach:SF.bei,auge=v3(...p),zd=sfAb(sfOrt(hin),p),vd=g?sfAb(sfOrt(g.von),p):null,naechst=vd&&sfLen(vd)<sfLen(zd)?vd:zd,nr=v3(...(sfLen(naechst)>0?sfEin(naechst):[0,0,1]));
 SF.tief=klemm(SF.tief+(SF.daheim?-dt:dt)/2);HGRUND.t.setFloat('nebel',Math.exp(-weg/40));
 for(const q of [SF.punkte,SF.ringe,SF.linien,SF.schrift]){q.t.setVector3('auge',auge);q.t.setVector3('nahr',nr);q.t.setVector2('dreh',HIMMEL.dreh||new BB.Vector2(1,0))}
 const pr=Math.max(.8,bild.y/1000)*1.25,setz=(q,a)=>{const an=a>0;if(q.m.isEnabled(false)!==an)q.m.setEnabled(an);if(an)q.t.setFloat('hell',a)};
 SF.punkte.t.setFloat('pr',pr);SF.punkte.t.setFloat('tief',SF.tief);SF.punkte.t.setVector2('weg',new BB.Vector2(g?g.von:SF.bei,hin));
 SF.linien.t.setFloat('heim',weg);SF.schrift.t.setFloat('heim',weg);setz(SF.linien,v*.62);SF.linien.t.setVector2('bild',bild);SF.linien.t.setFloat('breit',Math.max(1,1.15*px));SF.linien.t.setVector2('vor',new BB.Vector2(HA.heiss,glatt(0,1,HA.hv)));
 setz(SF.schrift,n);SF.schrift.t.setVector2('bild',bild);SF.schrift.t.setFloat('gr',px*klemm($('c').clientHeight/800,.8,1.25));SF.schrift.t.setFloat('grenze',2.4+klemm((rad(48)-kam.fov)/rad(22))*1.6);
 [[SF.kugeln[0],g?g.von:-1],[SF.kugeln[1],hin]].forEach(([q,i])=>{const an=i>=0&&!(i===0&&SF.daheim);if(q.m.isEnabled(false)!==an)q.m.setEnabled(an);if(!an)return;const r=sfAb(sfOrt(i),p),d=Math.max(sfLen(r),1e-12),m=SF.M[i]+5*Math.log10(d/32.6156),sch=Math.tan(Math.asin(klemm(sfRadius(i)*SF.RS/d,0,.7)))/Math.tan(kam.fov/2)*bild.y/2,
   pkt=pr*(2.3+Math.max(0,4.8-klemm(m,-1.5,6))*1.45+Math.min(12,Math.max(0,-1.5-m)*.6)),K=2000*Math.pow(25,SF.TF[i]/255),T=q.t;
  T.setVector2('dreh',HIMMEL.dreh||new BB.Vector2(1,0));T.setVector3('richt',v3(...sfEin(r)));T.setVector2('bild',bild);T.setFloat('sch',sch);T.setFloat('pkt',pkt);T.setFloat('halb',Math.max(pkt*.5,sch*3));T.setFloat('al',klemm(1.27-klemm(m,-1.5,6)*.105,.66,1.08));T.setFloat('korn',(SF.F[i]&7)===3||(SF.F[i]&7)===2?5:11);T.setFloat('t',t%1000);T.setVector3('satt',v3(...kFarbe(K,-1)));T.setFloat('grob',K>7500?.45:1.15);T.setFloat('hell',1)});
 setz(SF.ringe,SF.ring&&!SY.an?1:0);SF.ringe.t.setFloat('pr',px);SF.ringe.t.setFloat('bei',SF.daheim?-1:SF.bei);syMalen(dt,bild,px);
 flugZeichen();if(g&&j-(SF.kt||0)>90){SF.kt=j;flugZahlen()}}
/* Bildort einer Richtung (CSS-Punkte) oder null, wenn hinter uns */
function flugBildort(d){const c=$('c'),v=BB.Vector3.TransformNormal(v3(...sfEin(d)),kam.getViewMatrix()),t=Math.tan(kam.fov/2);if(-v.z<.05)return null;return [(v.x/-v.z/t*c.clientHeight/c.clientWidth+1)/2*c.clientWidth,(1-v.y/-v.z/t)/2*c.clientHeight]}
/* kleiner Ring um die Sonne: so findet man nach Hause */
function flugZeichen(){const el=$('fsonne'),d=[-SF.pos[0],-SF.pos[1],-SF.pos[2]],zu=SF.daheim||sfLen(d)<.05||SF.flug&&SF.flug.nach===0&&sfLen(d)<2,o=zu?null:flugBildort(d),aus=!o||o[0]<0||o[1]<0||o[0]>innerWidth||o[1]>innerHeight;if(el.hidden!==aus)el.hidden=aus;if(!aus)el.style.transform='translate('+o[0].toFixed(1)+'px,'+o[1].toFixed(1)+'px)'}
/* ---------- Anfassen ---------- */
function flugTreffer(x,y){const e=haRichtung(x,y),E=zuRaum(e),gr=HA.fov/$('c').clientHeight,b=(TOUCH?26:13)*gr,cb=Math.cos(rad(b)),P=SF.P,p=SF.pos;let s=-1,best=1e9;
 for(const i of SF.I){if(i===SF.bei&&SF.daheim)continue;const X=P[i*3]-p[0],Y=P[i*3+1]-p[1],Z=P[i*3+2]-p[2],d=Math.sqrt(X*X+Y*Y+Z*Z),c=(X*E[0]+Y*E[1]+Z*E[2])/d;if(!(c>cb))continue;const m=SF.M[i]+5*Math.log10(d/32.6156);if(m>6.3&&!(SF.ring&&SF.EX.has(i)))continue;const w=Math.acos(Math.min(1,c))*57.2958/b*6+m;if(w<best){best=w;s=i}}
 if(!SF.daheim&&SF.bei!==s){const r=sfAb(sfOrt(SF.bei),p),d=sfLen(r),c=(r[0]*E[0]+r[1]*E[1]+r[2]*E[2])/d;if(Math.acos(klemm(c,-1,1))<Math.max(rad(b*.5),Math.asin(klemm(sfRadius(SF.bei)*SF.RS/d,0,1))))s=SF.bei}
 if(s>=0)return {i:s,nr:-1};if(!HA.wahl)return null;let nr=-1,nw=Math.max(2.5,40*gr);const ev=v3(...E),R=i=>v3(...sfEin(sfAb(sfOrt(i),p)));for(const [i,k,n] of STERNENRAUM.linien){const q=R(i),z=R(k).subtractInPlace(q),t=klemm(BB.Vector3.Dot(ev.subtract(q),z)/Math.max(1e-9,z.lengthSquared())),w=Math.acos(klemm(BB.Vector3.Dot(ev,q.add(z.scale(t)).normalize()),-1,1))*57.2958;if(w<nw){nw=w;nr=n}}return nr<0?null:{i:-1,nr}}
function flugTip(x,y){if(SY.an){syTip(x,y);return null}const tip=$('tip');if(SF.flug){tip.style.display='none';$('c').style.cursor='grab';return null}const o=flugTreffer(x,y),nr=o?o.nr:-1;if(nr!==HA.nr){HA.nr=nr;hbWach()}$('c').style.cursor=o&&o.i>=0?'pointer':'grab';if(!o){tip.style.display='none';return null}
 if(o.i<0)tip.innerHTML='<b>'+esc(STERNBILDER.bilder[o.nr][0])+'</b><br><span class="m">Sternbild</span>';
 else tip.innerHTML='<b>'+esc(sfName(o.i))+'</b><br><span class="m">'+esc(sfArt(o.i))+'<br>'+(o.i&&syZahl(o.i)?syText(o.i)+'<br>':'')+(o.i===SF.bei?'Hier bist du.':'von hier '+sfLj(sfLen(sfAb(sfOrt(o.i),SF.pos)))+'<br>'+pcOder('Klick','Tippen')+' = auswählen')+'</span>';
 tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,x+14))+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,y+14)+'px';return o}
function flugKlick(e){if(SF.flug)return;if(SY.an){syKlick(e.clientX,e.clientY);return}const o=flugTip(e.clientX,e.clientY);if(o&&o.i>=0){$('tip').style.display='none';flugWahl(o.i,false)}}
/* ---------- Karte und Leiste ---------- */
function flugKarte(){const k=$('fkarte'),g=SF.flug,i=SF.wahl;k.hidden=!SF.an;if(!SF.an)return;if(SY.an){syKarte();return}const pl=j=>j&&syZahl(j)?'<b class="z">'+syText(j)+'</b>':'';const z=(...L)=>L.filter(Boolean).map(t=>'<div>'+t+'</div>').join('');let h='';
 if(g)h='<b>'+(g.nach?'Flug nach '+esc(sfName(g.nach)):'Heimflug zur Sonne')+'</b><div class="fzahl"><span id="fvon"></span><small>von der Sonne entfernt</small></div><div class="fzahl"><span id="fbis"></span><small>noch zu fliegen</small></div>';
 else if(i<0)h='<b>Sternenflug</b>'+z('Wähle unten ein Ziel oder '+pcOder('klicke einen Stern an.','tippe einen Stern an.'),'<span class="m">Alle Sterne stehen in ihrer gemessenen Entfernung.</span>');
 else if(i===SF.bei&&!SF.daheim){const d=sfLen(SF.pos),jahr=Math.floor(1970+Date.now()/31557600000-d),ms=SF.M[0]+5*Math.log10(d/32.6156);
  h=i?'<b>'+esc(sfName(i))+'</b>'+z(esc(sfArt(i)),pl(i),esc(sfGroesse(i))+'.','Oberfläche etwa '+haZahl(Math.round((sfK(i)-273)/100)*100)+' °C','Zur Sonne: '+sfWeit(i)+'. '+(sfUns(i)?'':'So viele Jahre ist das Licht unterwegs'+(d<1900?': Von hier sähe man die Erde '+(d<100?'im Jahr '+jahr:'um das Jahr '+Math.round(jahr/10)*10):'')+'.'),
    'Die Sonne ist von hier '+(ms<2?'ein heller Stern.':ms<4.5?'ein unauffälliger Stern.':ms<=6?'nur noch ein schwacher Stern.':'mit bloßem Auge nicht mehr zu sehen.'))
   :'<b>Wieder zu Hause</b>'+z('So groß steht die Sonne am Himmel der Erde: ein halbes Grad.','Ihr Licht ist 8 Minuten zu uns unterwegs.');if(syZahl(i))h+='<button id="fplan2">Planeten zeigen</button>'}
 else {const d=sfLen(sfAb(sfOrt(i),SF.pos));h='<b>'+esc(sfName(i))+'</b>'+z(esc(sfArt(i))+(i&&STERNBILDER.bilder[SF.KB[i]]?' · Sternbild '+esc(STERNBILDER.bilder[SF.KB[i]][0]):''),pl(i),i?esc(sfGroesse(i))+'.':'',(i?'Zur Sonne: '+sfWeit(i):''),SF.daheim?'':'Von hier: '+sfLj(d))+(i===0&&SF.daheim?'':'<button id="flos">Hinfliegen</button>')}
 k.innerHTML=h+(g?'':'<button id="fkzu" title="Schließen">×</button>');if($('flos'))$('flos').onclick=()=>flugLos(SF.wahl);if($('fplan2'))$('fplan2').onclick=syStart;if($('fkzu'))$('fkzu').onclick=()=>{k.hidden=true};if(g)flugZahlen()}
function flugZahlen(){const g=SF.flug;if(!g||!$('fvon'))return;$('fvon').textContent=sfLj(sfLen(SF.pos));$('fbis').textContent=sfLj(sfLen(sfAb(g.Z,SF.pos)))}
const SF_ZIELE=[['Nachbarn der Sonne',['Proxima Centauri','Alpha Centauri A','Barnards Pfeilstern','Sirius','Epsilon Eridani','Prokyon','Altair','Vega']],['Riesen und Überriesen',['Arktur','Aldebaran','Beteigeuze','Antares','Rigel','Deneb']],['Besondere Sterne',['Polarstern','Algol','Mizar','Alkione']]];
const SF_PLAN=['Proxima Centauri','Barnards Pfeilstern','Epsilon Eridani','Tau Ceti','TRAPPIST-1','55 Cancri','Ypsilon Andromedae','51 Pegasi','Beta Pictoris','HR 8799'],sfHost=n=>{for(const [i,s] of SF.EX)if(s[1]===n)return i;return -1};
const SF_DAZU={Alkione:'Plejaden',Algol:'Doppelstern'};
function flugLeiste(){const l=$('fleiste');l.hidden=!SF.an;$('hleiste').hidden=SF.an||!HA.an;syLeiste();if(!SF.an)return;l.hidden=SY.an;
 if(!l.firstChild){const B=STERNENRAUM.bez;l.innerHTML='<select id="fziel" title="Ziel wählen"><option value="">Ziel wählen …</option>'+SF_ZIELE.map(([t,L])=>'<optgroup label="'+t+'">'+L.map(n=>[n,B.indexOf('='+n)]).filter(x=>x[1]>=0).map(([n,i])=>'<option value="'+i+'">'+esc(n+(SF_DAZU[n]?' ('+SF_DAZU[n]+')':''))+' · '+haZahl(sfRund(sfLen(sfOrt(i))))+' Lj</option>').join('')+'</optgroup>').join('')+'<optgroup label="Sterne mit Planeten">'+SF_PLAN.map(n=>[n,sfHost(n)]).filter(x=>x[1]>0).map(([n,i])=>'<option value="'+i+'">'+esc(n)+' · '+syZahl(i)+(syZahl(i)>1?' Planeten':' Planet')+'</option>').join('')+'</optgroup></select><button id="fplan" title="Planeten dieses Sterns zeigen">Planeten</button><button id="fring" title="Sterne mit bekannten Planeten einkreisen">Ringe</button><button data-w="linien">Linien</button><button data-w="namen">Namen</button><button id="fblick" title="Zur Sonne umsehen">Sonne</button><button id="fheim"></button>';
  $('fziel').onchange=()=>{const v=$('fziel').value;$('fziel').blur();if(v!==''&&!SF.flug)flugWahl(+v)};l.querySelectorAll('button[data-w]').forEach(b=>b.onclick=()=>{b.blur();if(b.dataset.w==='namen')himmelWahl(HA.wahl,!HA.namen);else himmelWahl(HA.wahl?0:1)});
  $('fplan').onclick=()=>{$('fplan').blur();syStart()};$('fring').onclick=()=>{$('fring').blur();SF.ring=!SF.ring;if(SF.ring)toast('Grüne Ringe: '+haZahl(SF.EX.size)+' Sterne mit bekannten Planeten');haLeiste();hbWach()};
  $('fblick').onclick=()=>{$('fblick').blur();flugBlick(0);hbWach()};$('fheim').onclick=()=>{$('fheim').blur();if(SF.flug)return;if(SF.daheim||SF.bei===0)flugEnde();else flugLos(0)}}
 const zu=SF.daheim||SF.bei===0;for(const [w,an] of [['linien',HA.wahl>0],['namen',HA.namen]])l.querySelector('[data-w='+w+']').classList.toggle('aus',!an);const fl=!!SF.flug;$('fplan').disabled=fl||!syZahl(SF.bei);$('fring').classList.toggle('aus',!SF.ring);$('fheim').textContent=zu&&!fl?'Zurück':'Heim';$('fheim').title=zu?'Sternenflug beenden':'Zur Sonne zurückfliegen';$('fheim').disabled=$('fziel').disabled=fl;$('fblick').disabled=zu&&!fl;$('fziel').value=[...$('fziel').options].some(o=>o.value===String(SF.wahl))?String(SF.wahl):''}
