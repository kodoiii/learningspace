/* LearningSpace – Cassini am Saturn (aus mission.js): 295 Umläufe von 2004 bis 2017, gezeichnet um den Planeten in wahrer Größe.
   Daten: CASSINI.saturn (cassini.js), wenige Stützpunkte mit Ort (km) und Geschwindigkeit (km/s); dazwischen wird die Kepler-Bahn von beiden Seiten gerechnet und übergeblendet (caBei).
   Saturn und Monde zeichnet planetnah.js (PN.ziel, Kamera pnKamera); hier kommen Zeit, Kameraziel, Bahn und Karte dazu. CA.an gilt, solange MI.u hinter der Ankunft (MI.uS) liegt. */
'use strict';
const CA={an:false,da:false,alle:true,spur:null,D:null,q:null,dreht:false,t0:0,namen:false,ora:0,ode:0,ns:0},CA_MU=37931206;
/* ---------- Bahn ---------- */
/* Ort nach t Sekunden auf der ungestörten Bahn durch r, v (universelle Variable, Newton) */
function caKepler(r,v,t){const r0=sfLen(r),w=Math.sqrt(CA_MU),q=sySkal(r,v)/w,al=2/r0-sySkal(v,v)/CA_MU;let x=w*Math.abs(al)*t,C=.5,S=1/6;
 for(let i=0;i<40;i++){const z=al*x*x,y=Math.sqrt(Math.abs(z));if(y<1e-3){C=.5-z/24;S=1/6-z/120}else if(z>0){C=(1-Math.cos(y))/z;S=(y-Math.sin(y))/(y*z)}else{const h=Math.min(y,300);C=(Math.cosh(h)-1)/-z;S=(Math.sinh(h)-h)/(h*-z)}
  const d=(q*x*x*C+(1-al*r0)*x*x*x*S+r0*x-w*t)/(q*x*(1-z*S)+(1-al*r0)*x*x*C+r0);x-=d;if(Math.abs(d)<1e-7*Math.sqrt(r0))break}
 const f=1-x*x*C/r0,g=t-x*x*x*S/w;return [f*r[0]+g*v[0],f*r[1]+g*v[1],f*r[2]+g*v[2]]}
/* Stützpunkt vor dem Tag T */
function caSuch(T){const B=CASSINI.saturn;let a=0,b=B.length/7-1;while(b-a>1){const m=a+b>>1;if(B[m*7]<=T)a=m;else b=m}return a}
const caOrt=(T,k=caSuch(T))=>{const B=CASSINI.saturn,a=k*7,b=a+7,s=klemm((T-B[a])/(B[b]-B[a])),g=s*s*(3-2*s),p=caKepler([B[a+1],B[a+2],B[a+3]],[B[a+4],B[a+5],B[a+6]],(T-B[a])*86400),q=caKepler([B[b+1],B[b+2],B[b+3]],[B[b+4],B[b+5],B[b+6]],(T-B[b])*86400);return [0,1,2].map(i=>p[i]*(1-g)+q[i]*g)};
/* Ort in km um den Saturn (Äquatorsystem), Geschwindigkeit in km/s */
function caBei(T){const B=CASSINI.saturn;T=klemm(T,B[0],B[B.length-7]);const e=1/1440,a=Math.max(B[0],T-e),b=Math.min(B[B.length-7],T+e),p=caOrt(a),q=caOrt(b);return {p:caOrt(T),v:[0,1,2].map(i=>(q[i]-p[i])/(b-a)/86400)}}
/* Nummer des Umlaufs, gezählt ab der Ankunft */
const caUmlauf=T=>{const N=CASSINI.nah;let n=0;while(n<N.length&&N[n]<=T+1e-3)n++;return Math.max(1,n)};
/* wie weit die Bahn um T herum reicht (km), zwischen den Umläufen weich */
function caWeite(T){const N=CASSINI.nah;if(!CA.W)CA.W=N.map((a,i)=>{const b=i<N.length-1?N[i+1]:a+7;let m=0;for(let k=0;k<=8;k++)m=Math.max(m,sfLen(caOrt(Math.min(a+(b-a)*k/8,CASSINI.saturn[CASSINI.saturn.length-7]))));return m});const n=caUmlauf(T)-1;/* Ankunft und Ende aus der Nähe */const B=CASSINI.saturn;return Math.min(Math.max(CA.W[n],CA.W[Math.min(n+1,N.length-1)]*.8),42e4+16e4*Math.max(0,T-N[0]),26e4+3e5*Math.max(0,B[B.length-7]-T),36e4+1e5*Math.abs(T-MI.S[10].T))}
/* Bahn als Band um den Saturn, mit Tiefe: vor dem Planeten zu sehen, dahinter verdeckt. k = Maßstab der Kugel in Schiffsnähe */
S3.caSpurVertexShader='precision highp float;attribute vec3 position;attribute vec3 weiter;attribute vec2 teil;uniform vec2 dreh;uniform mat4 view;uniform mat4 projection;uniform vec3 mitte;uniform vec3 ort;uniform vec3 lauf;uniform vec2 bild;uniform float breit;uniform float jetzt;uniform float von;uniform float frisch;uniform float alt;uniform float k;varying float vS;varying float vA;varying float vN;vec4 ab(vec3 q){vec3 w=q*k;vec4 p=projection*vec4(mat3(view)*vec3(w.x*dreh.x+w.z*dreh.y,w.y,-w.x*dreh.y+w.z*dreh.x),1.);p.z=min(p.z,p.w*.99999);return p;}void main(){bool vor=teil.y>jetzt;vec3 o=vor?ort:position,w=vor?lauf:weiter;vec4 p=ab(o+mitte),t=ab(o+w*max(length(o+mitte)*.004,1e-7)+mitte);vec2 r=(t.xy*p.w-p.xy*t.w)*bild;r/=max(length(r),1e-12);float n=exp(-max(jetzt-teil.y,0.)/frisch);vN=n;float b=breit*(1.+n*.6);p.xy+=vec2(-r.y,r.x)*teil.x*(b*.5+1.)*2./bild*p.w;vS=teil.x*(b*.5+1.);vA=teil.y<von?0.:alt+(1.-alt)*n;gl_Position=p;}';
S3.caSpurFragmentShader='precision highp float;varying float vS;varying float vA;varying float vN;uniform float breit;uniform float hell;void main(){float b=breit*(1.+vN*.6),a=clamp(b*.5+.5-abs(vS),0.,1.)*hell*vA;gl_FragColor=vec4(mix(vec3(.20,.34,.80),vec3(1.,.36,.06),smoothstep(.02,.5,vN))*a,1.);}';
function caSpurBauen(){const B=CASSINI.saturn,P=[],W=[],T=[],I=[];let n=0;const E=B.length/7-1;for(let k=0;k<E;k++){let t=B[k*7];const e=B[k*7+7];while(t<e-1e-6||k===E-1&&t<=e){const p=caOrt(t,k),q=caOrt(Math.min(e,t+.0007),k),d=t+.0007>e?sfAb(p,caOrt(t-.0007,k)):sfAb(q,p),r=sfLen(p),v=sfLen(d)/.0007,a=miRaum(p.map(x=>x/PN_KM)),w=sfEin(miRaum(d));for(const s of [-1,1]){P.push(...a);W.push(...w);T.push(s,t)}if(n)I.push(n-2,n-1,n,n-1,n+1,n);n+=2;if(t>=e)break;t=Math.min(e,t+Math.min(.075*r/Math.max(v,1),.07*v*r*r/CA_MU/7.465e9,3))}}
 CA.spur=hbNetz('caSpur','caSpur',{position:[P,3],weiter:[W,3],teil:[T,2]},I,['mitte','ort','lauf','bild','breit','jetzt','von','frisch','alt','k']);CA.spur.m.alphaIndex=3}
/* ---------- Ein, aus ---------- */
const caHaelt=()=>HA.wechsel||CA.an&&(!CA.da||!!PN.reise||!!PN.mond);
/* zwischen Sonnensystem und Saturn */
function caWechsel(an){ton('warp');$('tip').style.display='none';fbBlende(()=>{if(!MI.an||MI.nr!==2||CA.an===an){fbHell();return}an?caAn():caAus();flugKarte();haLeiste()})}
function caAn(){const p=SY.P[5];Object.assign(CA,{an:true,da:false,t0:performance.now(),namen:PN.namen,dreht:false,ora:0,ode:0});PN.ziel=5;PN.mond=null;PN.reise=null;PN.gegen=false;PN.welt=pnKlasse(p);PN.v=1;PN.namen=true;MI.hand=false;MI.z=1;SY.T=miT(MI.u);if(!CA.spur)caSpurBauen();pnBauen(p);
 const [ra,de]=pnBlick(p);haZiel(ra,de,SY.FOV);HA.ra=SY.ra=ra;HA.de=SY.de=de;HA.fov=SY.FOV;SY.ds=caFern();SY.d=SY.ds*.35;MI.kst=-1}
function caAufraeumen(){CA.an=CA.da=false;PN.namen=CA.namen;MI.b=false;pnWeg();if(CA.spur)CA.spur.m.setEnabled(false)}
function caAus(){caAufraeumen();fbHell();MI.kst=-1;MI.hand=false;MI.dO=0;MI.m=0;MI.mit=false;haZiel(MI.ra0,sySteil(),SY.FOV);HA.ra=SY.ra=HA.soll.ra;HA.de=SY.de=HA.soll.de;HA.fov=SY.FOV}
/* sofort (Mission endet) */
function caWeg(){if(CA.an){caAufraeumen();$('c').style.opacity=1}if(CA.spur){CA.spur.m.dispose();CA.spur.t.dispose();CA.spur=null}}
/* vom Mond zurück zum Saturn, oder den Blick zur Erde beenden; false = Mission verlassen */
function caZurueck(){if(PN.reise)return true;if(PN.mond){pnQuer(null);return true}return false}
/* darf die Zeit laufen? Steht man an einem Mond, geht es erst zurück */
function caFrei(){if(!CA.da||PN.reise)return false;if(PN.mond)pnQuer(null);return true}
function caMond(n){const m=pnMonde(SY.P[5]).find(m=>m.n===n);if(!CA.an||!CA.da||PN.reise||!m)return;MI.laeuft=false;MI.zu=null;if(MI.b)miBlick(false);const s=MI.S[MI.st];if(s.mond===n){/* noch unterwegs zur Station: gleich dort sein */MI.u=s.u;SY.T=s.T}pnQuer(m)}
/* ---------- je Bild, vor pnKamera ---------- */
/* Abstand, bei dem der Umlauf ins Bild passt; höchstens so weit, dass Saturn noch als Kugel gezeichnet wird */
function caFern(){const asp=$('c').clientWidth/$('c').clientHeight,R=pnRadius(SY.P[5]);return klemm(caWeite(SY.T)/PN_KM*(asp>1?1.75:1.35/asp)*MI.z,R*2.2,R*280)}
function caSchritt(dt){const p=SY.P[5];dt=Math.min(dt,.25);
 if(!CA.da){if(!window.SONNENSYSTEM&&!PN.laedt['sonnensystem.js']){MI.laeuft=false;MI.zu=null;MI.st=4;MI.u=MI.S[4].u;return}if(pnDa()||performance.now()-CA.t0>2e4){CA.da=true;fbHell()}}
 CA.q=caBei(SY.T);const s=HA.soll,g=1-Math.exp(-1.5*dt),q=miRaum(CA.q.p),l=sfLen(q),asp=$('c').clientWidth/$('c').clientHeight;
 /* Bildmitte neben dem Saturn (Kamera steht, wo sie steht): rechts von der Karte; beim Blick zur Erde zwischen beiden */
 let na=0,nd=0;const nah=!!PN.reise||!!PN.mond;if(!nah){if(asp>1.2)na=Math.atan(Math.tan(rad(s.fov)/2)*asp*(MI.b?.2:.14))*57.3;if(MI.b){const E=syOrt(SY.P[2]),P=syOrt(p),a=sfGrad(q.map(x=>-x/l)),e=sfGrad(sfEin([0,1,2].map(i=>E[i]-P[i]-q[i]/PN_KM)));na+=haWinkel(e[0]-a[0])*.4;nd=(e[1]-a[1])*(asp>1?.75:.4)}if(asp<1)nd+=Math.atan(Math.tan(rad(s.fov)/2)*(MI.b?.1:.16))*57.3}
 {const a=(na-CA.ora)*g,b=(nd-CA.ode)*g;CA.ora+=a;CA.ode+=b;CA.schiebt=Math.abs(na-CA.ora)+Math.abs(nd-CA.ode)>.02;if(!nah||PN.reise){s.ra+=a;s.de+=b;if(nah){SY.ra+=a;SY.de+=b;PN.reise.ra0+=a;PN.reise.de0+=b;PN.reise.ra+=a;PN.reise.de+=b}}}
 if(nah)return;
 if(MI.b){/* Blick zur Erde: Kamera dort, wo Cassini war, im Schatten des Saturn */const [ra,de]=sfGrad(q.map(x=>-x/l)),a=haWinkel(ra+CA.ora-s.ra),b=de+CA.ode-s.de;haZiel(s.ra+a*g,s.de+b*g);SY.ds*=Math.exp(Math.log(l/PN_KM/SY.ds)*g);s.fov=2*Math.atan(148000/l*Math.max(1.05/asp,.78))*57.3*MI.z;CA.dreht=CA.schiebt||Math.abs(a)+Math.abs(b)>.05;return}
 const z=caFern();SY.ds*=Math.exp(Math.log(z/SY.ds)*g);CA.dreht=CA.schiebt||Math.abs(Math.log(z/SY.ds))>.004;
 if(!MI.hand){const [ra,de]=pnBlick(p),a=haWinkel(ra+CA.ora-s.ra),b=de+CA.ode-s.de;haZiel(s.ra+a*g*.6,s.de+b*g*.6);CA.dreht=CA.dreht||Math.abs(a)+Math.abs(b)>.2}}
const caZieht=()=>!CA.da||!!PN.reise||!!MI.zu||CA.dreht||Math.abs(Math.log(SY.d/SY.ds))>.002||PN.um.some(b=>b.neu);
/* im Zeitraffer zu schnell für das Auge: Mond weglassen */
const caEile=p=>CA.an&&!!p.eltern&&MI.laeuft&&!PN.mond&&SY.tempo>p.u*.4;
function caMalen(c,v,dreh,bild,px){if(!CA.an||!CA.spur){if(CA.spur&&CA.spur.m.isEnabled(false))CA.spur.m.setEnabled(false);return}if(MI.spur&&MI.spur.m.isEnabled(false))MI.spur.m.setEnabled(false);
 const e=$('mipkt'),S=PN.um[0],zeig=CA.da&&v>0&&!!S&&!PN.mond&&!!CA.q,q=CA.spur;MI.ort=null;const P=syOrt(SY.P[5]),m=[0,1,2].map(i=>P[i]+c[i]),o=CA.q?miRaum(CA.q.p.map(x=>x/PN_KM)):[0,0,0],D=sfLen(m);MI.p=sfPlus(P,o,1);
 const bahn=zeig&&!MI.b;if(q.m.isEnabled(false)!==bahn)q.m.setEnabled(bahn);
 if(bahn){const t=q.t,ent=BB.Vector3.Distance(S.q.knoten.position,kam.position),n=caUmlauf(SY.T),N=CASSINI.nah,dauer=klemm((N[Math.min(n,N.length-1)]-N[Math.max(0,n-1)])||7,4,60);t.setVector2('dreh',dreh);t.setFloat('hell',v);t.setVector3('mitte',v3(...m));t.setVector3('ort',v3(...o));t.setVector3('lauf',v3(...sfEin(miRaum(CA.q.v))));t.setVector2('bild',bild);t.setFloat('breit',Math.max(1.2,1.3*px));t.setFloat('jetzt',SY.T);t.setFloat('von',CA.alle?0:N[Math.max(0,n-2)]-(n<2?60:0));t.setFloat('frisch',dauer*.55);t.setFloat('alt',CA.alle?klemm(.9/Math.sqrt(n),.045,.3):.3);t.setFloat('k',S.q.knoten.isEnabled(false)?ent/D:3/pnRadius(SY.P[5]))}
 /* Marke: Cassini, beim Blick zur Erde die Erde */
 const r=MI.b?SY.bilder&&SY.bilder[2]&&SY.bilder[2].r:sfPlus(m,o,1),b=zeig&&r&&!(MI.b&&CA.dreht)?flugBildort(r):null,R=pnRadius(SY.P[5]),d=r?sfLen(r):1,quer=r?sfLen(sfAb(m,r.map(x=>x*sySkal(m,r)/d/d))):1,hinter=r&&d>D&&quer<R*.95,aus=!b||hinter||b[0]<0||b[1]<0||b[0]>innerWidth||b[1]>innerHeight;
 if(e.hidden!==aus)e.hidden=aus;if(!aus){MI.ort=[b[0]-32,b[1]-30,64];e.style.transform='translate('+b[0].toFixed(1)+'px,'+b[1].toFixed(1)+'px)';const n=MI.b?'Erde':'Cassini';if($('mipktn').textContent!==n)$('mipktn').textContent=n}
 const j=performance.now();if(j-MI.kt>(MI.laeuft?90:200)||MI.kt<0){MI.kt=j;miZahlen()}}
/* ---------- Anfassen ---------- */
function caZoom(k){if(PN.reise)return;if(PN.mond){const p=PN.mond,R=pnRadius(p);SY.ds=klemm(SY.ds/k,R*1.6,R*pnFern(p))}else MI.z=klemm(MI.z/k,MI.b?.3:.03,MI.b?2.5:3);hbWach()}
const caTreffer=(x,y)=>MI.laeuft||MI.b||!CA.da?null:pnTreffer(x,y);
function caTip(x,y){if(caTreffer(x,y))pnTip(x,y);else{$('tip').style.display='none';$('c').style.cursor='grab'}}
function caKlick(x,y){const p=caTreffer(x,y);$('tip').style.display='none';if(p)p.eltern?caMond(p.n):pnQuer(null)}
/* ---------- Karte ---------- */
function caMondKarte(){const m=PN.mond,k=$('fkarte');k.innerHTML='<b>'+esc(m.n)+'</b><div class="mi">'+m.text+'</div><div>Durchmesser: '+haZahl(Math.round(m.R*1274.2)*10)+' Kilometer</div><div>Ein Umlauf: '+syDauer(m.u)+'</div><div class="m nebst">'+PN_SONNE[m.n].text+' So stand er am '+miDatum(SY.T)+'.</div><button id="fkzu" title="Schließen">×</button>';k.scrollTop=0;MI.kst=-1;$('fkzu').onclick=()=>{k.hidden=true}}
function caZahlen(s){if(!CA.q)return;const r=sfLen(CA.q.p);s('misn','zum Saturn');s('mis',fbKm(Math.max(0,r-60268)));s('miu',caUmlauf(SY.T)+' von '+CASSINI.nah.length);s('mit',mi1(sfLen(CA.q.v))+' km/s')}
const caTempoText=()=>{const t=SY.tempo;return '1 Sekunde = '+(t>50?Math.round(t/30.4)+' Monate':t>=1.5?Math.round(t)+' Tage':'1 Tag')};
