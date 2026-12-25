/* LearningSpace – Missionen (aus unserem Sonnensystem, system.js): die Reise von Voyager 1 und 2 vom Start bis heute.
   Daten in voyager.js (NASA/JPL Horizons), erst beim Öffnen geladen: Stützpunkte mit Ort und Geschwindigkeit, dazwischen kubisch (Hermite). Orte in AE um die Sonne.
   Die Zeitachse MI.u zählt Sekunden der Vorführung, nicht Tage: zwischen den Planeten langsam, draußen schnell (MI.W: Wegmarken [u, Tag]). An jeder Station hält die Fahrt an.
   Die Planeten laufen in system.js auf vereinfachten Bahnen (Fehler bis etwa 0,01 AE); rund um einen Vorbeiflug rückt miVersatz sie an ihren genauen Ort. */
'use strict';
const MI={an:false,nr:-1,laeuft:false,mit:false,m:0,schwung:false,u:0,st:0,z:1,hand:false,dO:0,dM:0,b:false,zu:null,S:[],W:[],B:null,p:[0,0,0],v:[0,0,0],spur:null,kt:0};
const MI_NAME=['Voyager 1','Voyager 2'],MI_KMS=149597870.7/86400,miTag=(j,m,t)=>Date.UTC(j,m-1,t)/864e5+2440587.5-2451545;
/* je Sonde: Name, kurz, Tag (leer = aus den Bahndaten), Tage je Sekunde bis dorthin, Text */
const MI_ST=[[
 ['Start',"1977",null,0,'Voyager 1 startet am 5. September 1977, zwei Wochen nach Voyager 2. Sie nimmt den kürzeren Weg und überholt ihre Schwester noch im selben Jahr.'],
 ['Jupiter',"1979",0,60.875,'Voyager 1 entdeckt auf dem Mond Io tätige Vulkane. Es sind die ersten, die man außerhalb der Erde gesehen hat.'],
 ['Saturn',"1980",0,60.875,'Voyager 1 fliegt dicht am Mond Titan vorbei und findet eine dichte Lufthülle. Der Umweg zu Titan lenkt sie nach oben aus der Ebene der Planeten: Weitere Planeten sind nicht mehr erreichbar.'],
 ['Blick zurück',"1990",miTag(1990,2,14),182.625,'Am 14. Februar 1990 dreht Voyager 1 ihre Kamera noch einmal um und fotografiert die Planeten. Die Erde ist nur ein blassblauer Punkt, kleiner als ein Bildpunkt der Kamera. Diese Ansicht ist nachgestellt.'],
 ['Sternenraum',"2012",miTag(2012,8,25),365.25,'Voyager 1 verlässt als erstes Gerät der Menschheit die Blase aus Sonnenwind. Ab hier fliegt sie durch den Raum zwischen den Sternen.'],
 ['Heute',"heute",1,365.25,'Voyager 1 ist das am weitesten entfernte Ding, das Menschen je gebaut haben. Sie trägt eine goldene Schallplatte mit Grüßen, Musik und Geräuschen der Erde.']],[
 ['Start',"1977",null,0,'Voyager 2 startet am 20. August 1977, zwei Wochen vor Voyager 1. Die großen Planeten stehen gerade so günstig, dass einer sie zum nächsten weiterwerfen kann. Das kommt nur etwa alle 175 Jahre vor.'],
 ['Jupiter',"1979",0,60.875,'Voyager 2 fotografiert den Mond Europa aus der Nähe: glattes Eis voller Risse. Darunter liegt wahrscheinlich ein Ozean.'],
 ['Saturn',"1981",0,60.875,'Voyager 2 untersucht die Ringe. Sie bestehen aus Tausenden feiner Ringe aus Eis und Gestein.'],
 ['Uranus',"1986",0,60.875,'Bis heute war nur Voyager 2 hier. Sie entdeckt zehn neue Monde. Uranus liegt auf der Seite und rollt um die Sonne.'],
 ['Neptun',"1989",0,60.875,'Der letzte Planet, auch ihn hat bisher nur Voyager 2 besucht. Auf dem eisigen Mond Triton entdeckt sie Fontänen aus Stickstoff und Staub.'],
 ['Sternenraum',"2018",miTag(2018,11,5),365.25,'Auch Voyager 2 verlässt die Blase aus Sonnenwind, sechs Jahre nach ihrer Schwester und in einer anderen Richtung.'],
 ['Heute',"heute",1,365.25,'Voyager 2 fliegt nach unten aus der Ebene der Planeten hinaus. Auch sie trägt eine goldene Schallplatte mit Grüßen, Musik und Geräuschen der Erde.']]];
/* ---------- Bahn ---------- */
S3.miSpurVertexShader='precision highp float;attribute vec3 position;attribute vec3 weiter;attribute vec2 teil;'+HB_DREH+'uniform vec3 mitte;uniform vec3 ort;uniform vec3 lauf;uniform vec2 bild;uniform float breit;uniform float jetzt;varying float vS;varying float vA;void main(){bool vor=teil.y>jetzt;vec3 o=vor?ort:position,w=vor?lauf:weiter;vec4 p=ab(o+mitte),t=ab(o+w*max(length(o+mitte)*.004,1e-6)+mitte);vec2 r=(t.xy*p.w-p.xy*t.w)*bild;r/=max(length(r),1e-12);p.xy+=vec2(-r.y,r.x)*teil.x*(breit*.5+1.)*2./bild*p.w;vS=teil.x*(breit*.5+1.);vA=.5+.5*exp((min(teil.y,jetzt)-jetzt)/500.);gl_Position=p;}';
S3.miSpurFragmentShader='precision highp float;varying float vS;varying float vA;uniform float breit;uniform float hell;void main(){float a=clamp(breit*.5+.5-abs(vS),0.,1.)*hell*vA;gl_FragColor=vec4(vec3(1.,.36,.06)*a,1.);}';
/* Stützpunkt k: B[k*7 …] = Tag, Ort, Geschwindigkeit; gerechnet im Äquatorsystem, gedreht wird erst am Schluss */
function miBei(T,B=MI.B){let a=0,b=B.length/7-1;T=klemm(T,B[0],B[b*7]);while(b-a>1){const m=a+b>>1;if(B[m*7]<=T)a=m;else b=m}const i=a*7,j=i+7,h=B[j]-B[i],s=(T-B[i])/h,q=s*s,c=q*s,p=[],v=[];
 for(let k=1;k<4;k++){const x=B[i+k],y=B[j+k],f=B[i+k+3]*h,g=B[j+k+3]*h;p.push((2*c-3*q+1)*x+(c-2*q+s)*f+(3*q-2*c)*y+(c-q)*g);v.push(((6*q-6*s)*x+(3*q-4*s+1)*f+(6*s-6*q)*y+(3*q-2*s)*g)/h)}return {p,v}}
const miRaum=(v,A=MI.X)=>[0,1,2].map(k=>A[0][k]*v[0]+A[1][k]*v[1]+A[2][k]*v[2]);
/* km/s um die Sonne; Tempo, das am selben Ort reichen würde, um der Sonne zu entkommen */
const miTempo=T=>sfLen(miBei(T).v)*MI_KMS,miFlucht=T=>42.122/Math.sqrt(sfLen(miBei(T).p));
function miVersatz(p,T,o){if(!MI.an||!p.ver)return o;const [t,d]=p.ver,g=1-glatt(80,450,Math.abs(T-t));return g>0?[0,1,2].map(k=>o[k]+d[k]*g):o}
const miT=u=>{const W=MI.W;let i=1;while(i<W.length-1&&W[i][0]<u)i++;const [a,s]=W[i-1],[b,e]=W[i];return s+(e-s)*klemm((u-a)/(b-a))},miU=T=>{const W=MI.W;let i=1;while(i<W.length-1&&W[i][1]<T)i++;const [a,s]=W[i-1],[b,e]=W[i];return a+(b-a)*klemm((T-s)/(e-s))};
/* ---------- Ein, aus ---------- */
function miAn(){if(!SY.an||SY.stern||PN.ziel>=0||MI.an)return;if(!window.VOYAGER){pnLade('voyager.js',()=>{if(SY.an&&!SY.stern&&PN.ziel<0)miAn()},()=>{});return}
 MI.an=true;MI.nr=-1;MI.b=false;MI.vorher={zeit:SY.zeit,echt:SY.echt,namen:SY.namen};MI.X=[sfRichtung(0,0),sfRichtung(90,0),sfRichtung(0,90)];MI.m=0;MI.dO=SY.d;MI.c=[0,0,0];SY.zeit=SY.zone=SY.echt=false;SY.namen=true;SY.wahl=-1;$('tip').style.display='none';ton('piep');flugKarte();haLeiste();hbWach()}
function miWaehle(nr){const V=VOYAGER[nr],heute=syTage(),P=SY.P;MI.nr=nr;MI.B=V.bahn;let u=0,pl=0,vor=V.bahn[0];
 for(const p of P)p.ver=null;
 MI.S=MI_ST[nr].map(([n,j,T,t,text],i)=>{const s={n,j,text,i};if(!i)s.T=vor;else if(T===0){const q=V.planeten[pl++],p=P.find(p=>p.n===n);s.T=q[1];s.pl=p;const g=miRaum(q.slice(2)),o=syAufE(p,syE(p.M0+TAU*s.T/p.u,p.e));p.ver=[s.T,[0,1,2].map(k=>g[k]-o[k])];s.wie=[miTempo(s.T-30),miTempo(s.T+30)]}else s.T=T===1?heute:T;if(i)u+=(s.T-vor)/t;s.u=u;s.tempo=t;vor=s.T;return s});
 MI.W=MI.S.map(s=>[s.u,s.T]);miSpurBauen();Object.assign(MI,{u:0,st:0,laeuft:false,mit:false,m:0,z:1,hand:false,b:false,zu:null});miZeitBauen();SY.wahl=-1;MI.ra0=HA.soll.ra;MI.nord=sfRichtung(270,66.56);haZiel(HA.soll.ra,sySteil(),SY.FOV);ton('ok');miStation(0);miStart()}
function miSpurWeg(){if(MI.spur){MI.spur.m.dispose();MI.spur.t.dispose();MI.spur=null}}
function miSpurBauen(){miSpurWeg();const B=MI.B,P=[],W=[],T=[],I=[];let n=0;const E=B.length/7-1;for(let k=0;k<=E;k++)for(let j=0;j<(k<E?4:1);j++){const t=k<E?B[k*7]+(B[k*7+7]-B[k*7])*j/4:B[k*7],q=miBei(t),p=miRaum(q.p),v=sfEin(miRaum(q.v));for(const s of [-1,1]){P.push(...p);W.push(...v);T.push(s,t)}if(n)I.push(n-2,n-1,n,n-1,n+1,n);n+=2}
 MI.spur=hbNetz('miSpur','miSpur',{position:[P,3],weiter:[W,3],teil:[T,2]},I,['mitte','ort','lauf','bild','breit','jetzt']);MI.spur.m.alphaIndex=3}
/* zurück: erst zur Auswahl, dann zu den Bahnen von heute */
function miZurueck(){if(MI.b){miBlick(false);return}const wahl=MI.nr>=0;miWeg();if(wahl)miAn()}
function miWeg(){if(!MI.an)return;miSpurWeg();for(const p of SY.P)p.ver=null;const v=MI.vorher;MI.an=MI.laeuft=MI.b=MI.mit=false;MI.nr=-1;MI.zu=null;Object.assign(SY,v);SY.wahl=-1;SY.T=syTage();$('mizeit').hidden=$('mipkt').hidden=true;$('c').style.cursor='grab';if(SY.an){haZiel(HA.soll.ra,sySteil(),SY.FOV);/* von dort, wo die Kamera steht, weich zurück */SY.d=Math.max(SY.d,SY.min);syHin(Math.max(...SY.P.map(syWeit)))}flugKarte();haLeiste();hbWach()}
/* ---------- Fahrt ---------- */
const miEnde=()=>MI.S[MI.S.length-1].u;
function miStart(){if(MI.nr<0)return;if(MI.b)miBlick(false);if(MI.u>=miEnde()-1e-6){MI.u=0;MI.st=0}MI.laeuft=true;MI.zu=null;flugKarte();haLeiste();hbWach()}
function miHalt(){MI.laeuft=false;flugKarte();haLeiste();hbWach()}
function miStation(i){MI.st=i;flugKarte();haLeiste()}
/* zu einer Station springen: die Zeit läuft dorthin, statt umzuschalten */
function miSprung(i){if(MI.nr<0)return;MI.laeuft=false;if(MI.b)miBlick(false);MI.zu={a:MI.u,b:MI.S[i].u,t:0,i};MI.st=i;ton('piep');flugKarte();haLeiste();hbWach()}
/* Blick zurück 1990: Kamera genau dort, wo die Sonde steht, Fernrohr auf die Erde */
function miBlick(an){if(an===MI.b)return;MI.b=an;SY.echt=an;SY.wahl=an?2:-1;MI.hand=false;if(!an)HA.soll.fov=SY.FOV;haLeiste();hbWach()}
function miZieh(u){MI.laeuft=false;if(MI.b)miBlick(false);MI.zu=null;MI.u=klemm(u,0,miEnde());let i=0;while(i<MI.S.length-1&&MI.S[i+1].u<=MI.u+.05)i++;if(i!==MI.st){MI.st=i;flugKarte()}haLeiste();hbWach()}
const miFern=(r,ziel)=>syPasst(Math.max(ziel?r*.82:r*.66,ziel?ziel.pl.a*.9:0,1.3))*(MI.schwung?1.3:1);   /* mit Tempokurve etwas weiter weg, sonst verdeckt sie die Sonde */
/* Blick im Überblick: bei den Planeten von schräg oben, danach von der Seite, sonst käme die Bahn der Kamera entgegen */
function miSeite(ziel,dt){let ra=MI.ra0,de=sySteil();if(!ziel){const n=MI.nord,h=sySkal(MI.p,n),q=sfEin([0,1,2].map(i=>MI.p[i]-n[i]*h)),s=[n[1]*q[2]-n[2]*q[1],n[2]*q[0]-n[0]*q[2],n[0]*q[1]-n[1]*q[0]];[ra,de]=sfGrad([0,1,2].map(i=>s[i]*.88-n[i]*.47))}const s=HA.soll,a=haWinkel(ra-s.ra),b=de-s.de,g=1-Math.exp(-1.8*dt);MI.dreht=Math.abs(a)+Math.abs(b)>.2;haZiel(s.ra+a*g,s.de+b*g)}
/* je Bild vor der Kamera: Zeit, Ort der Sonde, Abstand und Mittelpunkt */
function miSchritt(dt){if(!MI.an||MI.nr<0)return;dt=Math.min(dt,.25);const S=MI.S;
 if(MI.zu){const z=MI.zu;z.t=Math.min(1,z.t+dt/1.6);MI.u=z.a+(z.b-z.a)*z.t*z.t*(3-2*z.t);if(z.t>=1){MI.zu=null;MI.u=z.b;miAngekommen(z.i)}}
 else if(MI.laeuft){const T=miT(MI.u);let f=1;for(const s of S)if(s.pl)f=Math.min(f,klemm(Math.abs(T-s.T)/45,.09,1));MI.f=f;const n=S.findIndex(s=>s.u>MI.u+1e-9);if(n<0)miAngekommen(S.length-1);else{MI.u+=dt*f;SY.tempo=S[n].tempo*f;if(MI.u>=S[n].u){MI.u=S[n].u;miAngekommen(n)}}}
 SY.T=miT(MI.u);SY.zeit=MI.laeuft;const q=miBei(SY.T);MI.p=miRaum(q.p);MI.v=miRaum(q.v);const r=sfLen(MI.p),w=(a,b,k)=>Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*(1-Math.exp(-k*dt)));
 /* Überblick: Sonde und nächstes Ziel im Bild; Mitfliegen: umso näher, je näher der Planet */
 const ziel=S.find(s=>s.u>MI.u+1e-9&&s.pl),nah=Math.min(...S.filter(s=>s.pl).map(s=>{const o=syOrt(s.pl);return sfLen(sfAb(o,MI.p))}));
 MI.dO=w(MI.dO||SY.d,miFern(r,ziel),2);MI.dM=w(MI.dM||1,MI.b?.002:klemm(nah*.5,.03,1.2),MI.b?4:2.4);
 MI.m=klemm(MI.m+(MI.mit||MI.b?dt:-dt)/2.4);const u=MI.m*MI.m*(3-2*MI.m),z=MI.b?1:MI.z,a=MI.dO*z,e=MI.dM*z,d=Math.exp(Math.log(a)+(Math.log(e)-Math.log(a))*u),h=x=>Math.pow(x,1.5),k=1-.62*(1-0)*(u>=1?0:u<=0?1:klemm((h(d)-h(e))/(h(a)-h(e))));SY.d=SY.ds=d;MI.c=MI.p.map(x=>x*k);
 /* Blick von selbst: beim Mitfliegen der Sonde schräg über die Schulter, bis man selbst dreht */
 MI.dreht=false;if(MI.b){const o=syOrt(SY.P[2]),[ra,de]=sfGrad(sfEin(sfAb(o,MI.p)));haZiel(ra,de);HA.soll.fov=7}else if(MI.mit&&!MI.hand){const n=MI.nord,v=sfEin(MI.v),[ra,de]=sfGrad(sfEin([0,1,2].map(i=>v[i]-n[i]*.55)));haZiel(ra,de)}else if(!MI.mit&&!MI.hand)miSeite(ziel,dt)}
function miAngekommen(i){MI.st=i;MI.laeuft=false;ton('ok');if(MI.S[i].n==='Blick zurück')miBlick(true);if($('fkarte').hidden)$('fkarte').hidden=false;flugKarte();haLeiste();hbWach()}
/* die Kamera wandert noch (Bildtakt); läuft die Zeit, genügt der ruhigere Takt des Zeitraffers */
function miZieht(){if(MI.nr<0)return SY.v<1||Math.abs(Math.log(SY.d/SY.ds))>.002;if(MI.zu||MI.m>0&&MI.m<1)return true;if(MI.laeuft)return SY.v<1;const S=MI.S,ziel=S.find(s=>s.u>MI.u+1e-9&&s.pl),o=miFern(sfLen(MI.p),ziel);return SY.v<1||MI.dreht||!MI.mit&&!MI.b&&Math.abs(Math.log(MI.dO/o))>.004||(MI.mit||MI.b)&&Math.abs(Math.log(MI.dM/(MI.b?.002:klemm(Math.min(...S.filter(s=>s.pl).map(s=>sfLen(sfAb(syOrt(s.pl),MI.p))))*.5,.03,1.2))))>.004}
/* je Bild nach den Bahnen: c = Sonne relativ zur Kamera */
function miMalen(c,v,dreh,bild,px){const an=MI.an&&MI.nr>=0&&!!MI.spur,e=$('mipkt');MI.ort=null;if(!an){if(!e.hidden)e.hidden=true;return}const q=MI.spur,zeig=v>0&&!(MI.b&&MI.m>.9);if(q.m.isEnabled(false)!==zeig)q.m.setEnabled(zeig);const t=q.t;t.setVector2('dreh',dreh);t.setFloat('hell',v);t.setVector3('mitte',v3(...c));t.setVector3('ort',v3(...MI.p));t.setVector3('lauf',v3(...sfEin(MI.v)));t.setVector2('bild',bild);t.setFloat('breit',Math.max(1.5,2*px));t.setFloat('jetzt',SY.T);
 const b=zeig&&flugBildort([0,1,2].map(k=>MI.p[k]+c[k])),aus=!b||b[0]<0||b[1]<0||b[0]>innerWidth||b[1]>innerHeight;if(e.hidden!==aus)e.hidden=aus;if(!aus)MI.ort=[b[0]-32,b[1]-30,64];if(b)e.style.transform='translate('+b[0].toFixed(1)+'px,'+b[1].toFixed(1)+'px)';
 const j=performance.now();if(j-MI.kt>(MI.laeuft?90:200)||MI.kt<0){MI.kt=j;miZahlen()}}
/* ---------- Anfassen ---------- */
function miZoom(k){if(MI.nr<0||MI.b)return;MI.z=klemm(MI.z/k,.08,6);hbWach()}
function miTip(x,y){const k=syTreffer(x,y),tip=$('tip');$('c').style.cursor='grab';if(k<0){tip.style.display='none';return}tip.textContent=SY.P[k].voll;tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,x+14))+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,y+14)+'px'}
function miTaste(e){if(e.key!==' '||MI.nr<0||(document.activeElement||{}).tagName==='BUTTON')return false;e.preventDefault();MI.laeuft?miHalt():miStart();return true}
/* ---------- Karte, Leiste, Zeitachse ---------- */
const miDatum=(T,kurz)=>new Date((T+2451545-2440587.5)*864e5).toLocaleDateString('de-DE',{timeZone:'UTC',...(kurz?{}:{day:'numeric'}),month:'long',year:'numeric'}),mi1=x=>x.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const miDauer=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?h+' Std. '+m%60+' Min.':m+(m===1?' Minute':' Minuten')};
function miKarte(){const k=$('fkarte'),o=k.scrollTop,zu='<button id="fkzu" title="Schließen">×</button>';
 if(MI.nr<0)k.innerHTML='<b>Missionen</b><div class="mi">1977 brechen zwei Raumsonden zu den großen Planeten auf. Mit wem fliegst du?</div>'+[['Voyager 1','Jupiter und Saturn, dann hinaus. Sie ist weiter weg als alles andere, was Menschen gebaut haben.'],['Voyager 2','Jupiter, Saturn, Uranus und Neptun: die große Rundreise.']].map(([n,t],i)=>'<button class="miw" data-m="'+i+'"><b>'+n+'</b><span>'+t+'</span></button>').join('')+'<div class="m">Flugbahnen: NASA/JPL</div>'+zu;
 else{const s=MI.S[MI.st];k.innerHTML='<b>'+MI_NAME[MI.nr]+'</b><div class="mi miz"><div><small>zur Sonne</small><span id="mis"></span></div><div><small>Tempo</small><span id="mit"></span></div><div><small>Funkspruch zur Erde</small><span id="mil"></span></div></div><div class="syl">'+MI.S.map((q,i)=>'<button data-s="'+i+'"'+(i===MI.st?' class="w"':'')+'><span>'+q.n+'</span><span>'+(q.j==='heute'?'':q.j)+'</span></button>'+(i===MI.st?'<div class="sya"><div>'+q.text+'</div>'+(q.wie?'<div>'+(q.wie[1]>q.wie[0]?'<b class="z">Schwung geholt:</b> ':'<b class="u">Hier gebremst:</b> ')+'von '+mi1(q.wie[0])+' auf '+mi1(q.wie[1])+' Kilometer pro Sekunde.</div>':'')+'</div>':'')).join('')+'</div><div class="m nebst">Bahn: NASA/JPL. Planeten stark vergrößert.</div>'+zu}
 k.scrollTop=MI.kst===MI.st?o:0;MI.kst=MI.st;k.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>miWaehle(+b.dataset.m));k.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>miSprung(+b.dataset.s));$('fkzu').onclick=()=>{k.hidden=true};MI.kt=-1}
function miZahlen(){const T=SY.T,r=sfLen(MI.p),s=(i,t)=>{const e=$(i);if(e&&e.textContent!==t)e.textContent=t},erde=sfLen(sfAb(syOrt(SY.P[2]),MI.p));s('mis',mi1(r)+' AE · '+(r*.1495978707<1?haZahl(Math.round(r*149.5978707))+' Mio. km':mi1(r*.1495978707)+' Mrd. km'));s('mit',mi1(sfLen(MI.v)*MI_KMS)+' km/s');s('mil',erde<.12?'unter 1 Minute':miDauer(erde*8.316746));
 s('midat',miDatum(MI.u>0?T:T-.6,MI.laeuft&&T>MI.S.filter(s=>s.pl).pop().T+60));s('mitmp',!MI.laeuft?'':MI.f<.99?'langsamer am Planeten':'1 Sekunde = '+(SY.tempo>300?'1 Jahr':SY.tempo>100?'ein halbes Jahr':'2 Monate'));const e=$('mizr'),z=$('mizx');if(e&&document.activeElement!==e||MI.laeuft)e.value=MI.u;if(z){const x=(MI.u/miEnde()*1000).toFixed(1);z.setAttribute('x1',x);z.setAttribute('x2',x)}}
/* Zeitachse mit Marken; darüber auf Wunsch das Tempo: man sieht, wie jeder Planet Schwung gibt */
function miZeitBauen(){const E=miEnde(),x=u=>u/E*1000,H=40,y=v=>100-v/H*96,A=[],F=[];const U=[];for(let i=0;i<=400;i++)U.push(E*i/400);for(const s of MI.S)if(s.pl)for(const d of [-3,-1,-.3,0,.3,1,3])U.push(miU(s.T+d));U.sort((a,b)=>a-b);for(const u of U){const T=miT(u);A.push(x(u).toFixed(1)+' '+y(Math.min(H,miTempo(T))).toFixed(1));F.push(x(u).toFixed(1)+' '+y(Math.min(H,miFlucht(T))).toFixed(1))}
 $('mizeit').innerHTML='<div id="mikopf"><b id="midat"></b><span id="mitmp"></span></div><div id="mikurve"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path class="fl" d="M0 100L'+A.join('L')+'L1000 100Z"/><path class="fu" d="M'+F.join('L')+'"/><path class="ku" d="M'+A.join('L')+'"/><line id="mizx" x1="0" x2="0" y1="0" y2="100"/></svg><i style="top:0">40</i><i style="top:48%">20</i><div><span class="k1">Tempo der Sonde in km/s</span><span class="k2">nötig, um der Sonne zu entkommen</span></div></div><input type="range" id="mizr" min="0" max="'+E+'" step="any" value="0" aria-label="Zeitachse"><div id="mimark">'+MI.S.map((s,i)=>'<button data-s="'+i+'"'+(i<MI.S.length-1&&(MI.S[i+1].u-s.u)/E<.09&&!s.pl&&i?' class="eng"':'')+' style="left:'+(s.u/E*100).toFixed(2)+'%" title="'+s.n+'"><i></i><span>'+(i?i===MI.S.length-1?'Heute':s.pl?s.n:s.j:'Start')+'</span></button>').join('')+'</div>';
 const r=$('mizr');r.oninput=()=>miZieh(+r.value);r.onchange=()=>r.blur();$('mizeit').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{b.blur();miSprung(+b.dataset.s)})}
function miLeiste(){const l=$('mileiste');l.hidden=!MI.an||!SY.an;$('mizeit').hidden=l.hidden||MI.nr<0;if(l.hidden)return;$('sleiste').hidden=$('syhin').hidden=true;
 if(!l.firstChild){l.innerHTML='<button id="milos"></button><button id="mimit" title="Neben der Sonde herfliegen"><span class="lang">Mitfliegen</span><span class="kurz">Mitflug</span></button><button id="mischw" title="Tempo der Sonde zeigen">Schwung</button><button id="mizu">Zurück</button>';
  $('milos').onclick=()=>{$('milos').blur();MI.laeuft?miHalt():miStart()};$('mimit').onclick=()=>{$('mimit').blur();if(MI.b)miBlick(false);MI.mit=!MI.mit;MI.hand=false;MI.z=1;haLeiste();hbWach()};$('mischw').onclick=()=>{$('mischw').blur();MI.schwung=!MI.schwung;haLeiste();hbWach()};$('mizu').onclick=()=>{$('mizu').blur();syZurueck()}}
 for(const b of l.children)if(b.id!=='mizu')b.hidden=MI.nr<0;if(MI.nr<0)return;$('milos').textContent=MI.laeuft?'Anhalten':MI.u>=miEnde()-1e-6?'Von vorn':'Weiter';$('mimit').classList.toggle('aus',!MI.mit);$('mischw').classList.toggle('aus',!MI.schwung);$('mizeit').classList.toggle('kurve',MI.schwung);$('mizu').title=MI.b?'Blick zurück beenden':'Zurück zur Auswahl';$('mipktn').textContent=MI_NAME[MI.nr];
 $('mizeit').querySelectorAll('#mimark button').forEach((b,i)=>b.classList.toggle('w',i===MI.st))}
