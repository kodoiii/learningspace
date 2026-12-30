/* LearningSpace – Die Höhle als Themenwelt: verbindet den Lernkern (lernraum.html) mit der Höhle (hoehle.js). Stellt dieselben Namen bereit wie das Raumschiff, siehe Kopf von welten.js.
   Schirmwand: 0 Hauptschirm (Fach mit Themen, je Frage ein Leuchtpunkt), 1–8 die acht Fächer, 9–11 oben von links Punktestand, Prüfung, „Heute dran“ (links Punktestand, rechts was dran ist, wie in allen Welten); 12 links am Labortisch der Punktestand ausführlich, 13 behält sein Muster. 14–21 Schilder der Kristallgrotte (grotte.js), 22–29 deren Kristalle zum Antippen, 30–32 Lesepult, Tür und Regal der Lesenische (nische.js), 33–49 Stelen, Lichtsäulen und Tür am Eingang (eingang.js).
   Gemalt wird ein Schirm nur, wenn sich sein Inhalt ändert. Bewegung sparsam halten (Wunsch des Nutzers): gegangen wird nur auf Knopfdruck und am Anfang und Ende einer Runde. */
'use strict';
const WELT={inseln:new Map(),kristalle:new Map(),aktiv:null,boss:null,fach:'',gewaehlt:false,ladezeit:0};
/* der Lernkern fragt damit nach Brücke, Sessel, Himmel und Besuch: hier immer „drinnen“ und nichts davon */
const K={modus:'bruecke',feldAuf:null,soll:{ziel:{y:0},el:0}},HA={an:false},HB={wahl:0,namen:false},SITZ={wahl:false,an:false},CREW={an:false},BR={},S3={};
let HO=null,tHoch=0,tAlt=0;
/* Rechenhelfer wie in raum.js: golf.js (Villa am Lesepult) braucht sie in jeder Welt */
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const hoGrafik=()=>{try{const g=JSON.parse(localStorage.getItem('lernraum_grafik')||'{}');return g&&typeof g==='object'?g:{}}catch(_){return {}}};
/* Stufe nur für die Aussicht am Lesepult; die Höhle regelt ihre Schärfe selbst */
const GRAFIK={stufe:(g=>!g.auto&&[0,1,2,3].includes(g.stufe)?g.stufe:pcOder(2,1))(hoGrafik())},TAKTE={ruhe:20,wach:0,sparsam:false};
function sparsam(an){TAKTE.sparsam=!!an;TAKTE.ruhe=an?5:20}
function sparsamWahl(an){sparsam(an);try{localStorage.setItem('lernraum_grafik',JSON.stringify({...hoGrafik(),sparsam:TAKTE.sparsam}))}catch(_){}}
const unterwegs=()=>!!(HO&&HO.gang),sitzDann=()=>false,sitzKnopf=()=>{},uniformArt=()=>Promise.resolve('');

const weltHell=f=>{if(HO)HO.hell(f)};

/* ---------- Orte ---------- */
/* Platz in der Runde: Blick etwas tiefer, dann steht der Hauptschirm über den Fragen */
HOEHLE_ORTE.runde={n:'Runde',p:[0,1.75,-6.3],z:[0,1.5,-12]};
/* iPhone hochkant: höher schauen, dann stehen die Schirme unter den Knöpfen */
for(const o of ['ueberblick','schirme']){const O=HOEHLE_ORTE[o],z=O.z;Object.defineProperty(O,'z',{get:()=>innerWidth<=500?[z[0],o==='schirme'?4.6:4.9,z[2]]:z})}
const HOORTE=['ueberblick','schirme','labor','bank','grotte','nische','eingang'];
/* Räume an den Stegen: kommen erst nach dem Start, einer nach dem anderen ('spaeter' in welten.js). Der Knopf ist gleich da; ein früher Tipp wird gemerkt. G: null, 'laedt' oder der fertige Raum */
const HORAUM={grotte:{n:'Kristallgrotte',datei:'grottedaten.js',G:null,bauen:()=>grotteBauen(HO,hoKristalle())},nische:{n:'Lesenische',datei:'nischedaten.js',G:null,bauen:()=>nischeBauen(HO)},eingang:{n:'Eingang',artikel:'Der',datei:'eingangdaten.js',G:null,bauen:()=>eingangBauen(HO,hoErfolge())}},hoDa=o=>typeof HORAUM[o].G==='object'&&HORAUM[o].G;
for(const o in HORAUM)HOEHLE_ORTE[o]={n:HORAUM[o].n,p:HOEHLE_ORTE.ueberblick.p,z:HOEHLE_ORTE.ueberblick.z};
let hoWunsch='';
function raumLaden(o){const R=HORAUM[o];if(R.G)return Promise.resolve();R.G='laedt';return new Promise(weiter=>{const s=document.createElement('script'),pech=e=>{if(e)console.error(e);R.G=null;if(hoWunsch===o){hoWunsch='';toast((R.artikel||'Die')+' '+R.n+' lässt sich gerade nicht laden'+(WEB?' – beim ersten Mal braucht es Internet':''),true)}weiter()};
 s.src=R.datei;s.onerror=()=>{s.remove();pech()};s.onload=()=>{try{const G=R.bauen();G.fertig.then(()=>{R.G=G;if(o==='grotte')hoStand.length=14;konsolenMalen();if(hoWunsch===o){hoWunsch='';if(!LR.runde&&!PULT.an)hoGehe(o)}weiter()},pech)}catch(e){pech(e)}};document.head.appendChild(s)})}
function hoGehe(o){if(HORAUM[o]&&!hoDa(o)){hoWunsch=o;toast((HORAUM[o].artikel||'Die')+' '+HORAUM[o].n+' wird geladen …');raumLaden(o);return}hoWunsch='';HO.gehe(o);
 /* einmal zeigen, was man in der Lesenische antippen kann */if(o==='nische')try{if(!localStorage.getItem('lernraum_nische')){localStorage.setItem('lernraum_nische','1');toast(pcOder('Klick','Tipp')+' auf das Buch: Lesepult. Auf die Tür: Grammatikbibliothek',false,true)}}catch(_){}}
let hoZurueck='ueberblick';
const weltKnoepfe=()=>HOORTE.map(o=>'<button data-ort="'+o+'"'+(HO&&HO.ort===o?' aria-current="true"':'')+'>'+HOEHLE_ORTE[o].n+'</button>').join('');
$('stat').addEventListener('click',e=>{const b=e.target.closest('[data-ort]');if(b&&HO&&tHoch)hoGehe(b.dataset.ort)});
/* in der Grotte bleibt man zur Runde stehen und sieht den Kristall wachsen; der Endgegner braucht die Schirmwand */
function flieg(){if(!HO||HO.ort==='runde')return;
 if((HO.ort==='nische'||HO.ort==='eingang')&&!WELT.boss)return;/* lernen am selben Platz */
 if(HO.ort==='grotte'&&!WELT.boss&&hoDa('grotte')){const i=faecherListe().findIndex(o=>o.fach===WELT.fach),k=hoDa('grotte').platz(i);/* Kristall des Fachs über die Fragekarte holen */if(k)HO.schau([k[0],k[1]-(innerHeight<520?.2:1.1),k[2]]);return}
 hoZurueck=HO.ort;HO.gehe('runde')}
function heim(){if(HO&&HO.ort==='runde')HO.gehe(hoZurueck)}

/* ---------- Fach wechseln, Runde, Endgegner ---------- */
function weltBauen(){const G=gliederung(),F=faecherListe();if(!F.some(o=>o.fach===WELT.fach)||G.size&&!G.has(WELT.fach)&&!WELT.gewaehlt)WELT.fach=(F.find(o=>G.has(o.fach))||F[0]).fach;konsolenMalen()}
function reise(fach){if(fach===WELT.fach||!faecherListe().some(o=>o.fach===fach))return false;WELT.fach=fach;WELT.gewaehlt=true;if(!LR.runde)ton('piep');konsolenMalen();return true}
function kristallSetzen(){konsolenMalen()}
function feier(){if(!HO)return;WELT.feier=performance.now()+2600;konsolenMalen();setTimeout(konsolenMalen,2700)}
function bossZeigen(){WELT.boss={};flieg();konsolenMalen()}
function bossWeg(){if(!WELT.boss)return;WELT.boss=null;konsolenMalen()}
function bossTreffer(){ton('treffer');konsolenMalen()}
function bossLacht(){ton('nok');konsolenMalen()}
function bossBesiegt(){bossWeg();feier()}

/* ---------- Schirme ---------- */
const HOPLATZ=[6,2,4,8,5,1,3,7];   /* Schirm für Fach 1–8: obere Reihe von links nach rechts, dann die untere */
const HF={hell:'#a8def5',mitte:'#4f9fc4',matt:'#235a78',rahmen:'#174058',warm:'#ffa347',rot:'#ff5a3c',gold:'#ffc93c',punkt:['#39566a','#e0483e','#f08a2c','#e8c62f','#4cc76a','#ffc93c']};
/* was auf jedem Schirm steht, als Daten; daraus wird gemalt und verglichen, ob sich etwas geändert hat */
function hoInhalt(){const F=faecherListe(),G=gliederung(),j=Date.now(),S=spiel(),A=LR.daten.fragen,R=LR.runde&&!LR.runde.ende?LR.runde:null,I=[];
 const zahl=L=>[L.filter(q=>q.box>=4).length,L.length],pr=f=>{const t=pruefTage(f);return t!=null&&t>=0?t:null};
 const T=[...(G.get(WELT.fach)||new Map())].map(([n,Q])=>({n,p:hoAuswahl(Q,34).map(q=>q.box+(R&&R.q&&R.q.id===q.id?10:0))}));
 /* in der Runde steht das Thema der Frage immer mit auf dem Schirm */const mit=R&&R.q?Math.max(0,T.findIndex(t=>t.n===R.q.thema)):0,ab=Math.max(0,Math.min(mit-3,T.length-6));
 I[0]=R&&R.boss?{art:'boss',f:WELT.fach,hp:R.boss.hp,max:R.boss.max,leben:R.boss.leben}:WELT.feier>performance.now()?{art:'feier',f:WELT.fach}:{art:'fach',f:WELT.fach,z:zahl([...(G.get(WELT.fach)||new Map()).values()].flat()),T:T.slice(ab,ab+6),mehr:T.length-Math.min(6,T.length),pr:pr(WELT.fach),runde:R?[R.i+1,R.liste.length]:null};
 HOPLATZ.forEach((nr,i)=>{const o=F[i];I[nr]=o?{art:'klein',nr:i+1,f:o.fach,leer:!!o.leer,z:zahl([...(G.get(o.fach)||new Map()).values()].flat()),an:o.fach===WELT.fach,pr:pr(o.fach),stern:!!S.erfolge['boss:'+o.fach],stoer:!!(R&&R.boss)}:{art:'frei'}});
 const lv=level(S.xp),P=Object.keys(S.pruef).map(f=>[f,pr(f)]).filter(x=>x[1]!=null&&F.some(o=>o.fach===x[0])).sort((a,b)=>a[1]-b[1])[0];
 I[9]={art:'status',lv,xp:(S.xp-levelXp(lv))/(levelXp(lv+1)-levelXp(lv)),serie:serie(),heute:S.tage[tagKey()]||0,ziel:+S.ziel||0};
 I[11]={art:'dran',da:A.length,n:A.filter(q=>!q.box||faellig(q,j)||eilig(q.fach,3)&&q.box<4).length};I[10]={art:'pruefung',P:P||null};I[12]={...I[9],art:'stand'};for(let i=0;i<8;i++)I[14+i]={...I[HOPLATZ[i]],art:I[HOPLATZ[i]].art==='klein'?'schild':'frei'};return I}
/* Anteil, der sitzt, je Fach: genau die Zahl, die auch auf den Schirmen steht */
const hoKristalle=()=>{const G=gliederung(),F=faecherListe();return Array.from({length:8},(_,i)=>{const Q=F[i]?[...(G.get(F[i].fach)||new Map()).values()].flat():[];return{p:Q.length?Q.filter(q=>q.box>=4).length/Q.length:0,leer:!Q.length}})};
/* Eingang: Stelen in der Reihenfolge der Erfolge (links von der Treppe nach außen 1–7, rechts 8–14), Ringe je Fach (links 1–4, rechts 5–8, von unten) */
const HOKURZ={erste:'Erste|Runde',perfekt:'Perfekte|Runde',ziel:'Tagesziel|erreicht',serie3:'3 Tage|in Folge',serie7:'7 Tage|in Folge',serie30:'30 Tage|in Folge',gold1:'1 goldener|Leuchtpunkt',gold25:'25 goldene|Leuchtpunkte',ant100:'100|Antworten',ant500:'500|Antworten',ant1000:'1000|Antworten',boss:'Endgegner|besiegt',lv5:'Level 5|erreicht',lv10:'Level 10|erreicht'};
const hoErfolge=()=>{const E=spiel().erfolge,F=faecherListe();return{s:ERFOLGE.map(e=>E[e[0]]?1:0),r:Array.from({length:8},(_,i)=>F[i]&&E['boss:'+F[i].fach]?1:0),t:ERFOLGE.map(e=>(HOKURZ[e[0]]||e[2]).split('|'))}};
const hoAuswahl=(Q,n)=>Q.length<=n?Q:Array.from({length:n},(_,i)=>Q[Math.floor(i*Q.length/n)]);
let hoStand=[],hoDaten=[];
function konsolenMalen(){if(!HO)return;hoDaten=hoInhalt();const L=[];hoDaten.forEach((d,i)=>{const s=JSON.stringify(d);if(s!==hoStand[i]){hoStand[i]=s;L.push(i)}});if(L.length)HO.schirmNeu(L);if(hoDa('grotte'))hoDa('grotte').setzen(hoKristalle());if(hoDa('eingang'))hoDa('eingang').setzen(hoErfolge())}
function hoSchirm(x,nr,w,h){if(nr===13||nr>21)return false;if(!hoDaten.length)hoDaten=hoInhalt();const d=hoDaten[nr];if(!d)return false;hoStand[nr]=JSON.stringify(d);
 const schrift=(t,X,Y,gr,f,o={})=>{x.font=(o.fett||600)+' '+gr+'px Antonio, "Arial Narrow", sans-serif';x.letterSpacing=(o.weit??1.5)+'px';x.fillStyle=f;x.textAlign=o.wo||'left';x.textBaseline='alphabetic';t=String(t);const b=o.breit||1e9,Z=[...t];while(Z.length>1&&x.measureText(t).width>b){Z.pop();t=Z.join('').trimEnd()+'…'}x.fillText(t,X,Y);return x.measureText(t).width};
 const kasten=(X,Y,B,H_,f,r=6)=>{x.fillStyle=f;x.beginPath();x.roundRect(X,Y,Math.max(B,0),H_,r);x.fill()},rahmen=(f,b)=>{x.strokeStyle=f;x.lineWidth=b;x.strokeRect(b/2+8,b/2+8,w-b-16,h-b-16)},leiste=(X,Y,B,H_,k,f)=>{kasten(X,Y,B,H_,HF.rahmen,H_/2);if(k>0)kasten(X,Y,Math.max(H_,B*Math.min(1,k)),H_,f,H_/2)};
 const wann=t=>t===0?'heute':t===1?'morgen':'in '+t+' Tagen';
 if(d.art==='frei'){rahmen(HF.rahmen,3);return true}
 if(d.art==='klein'){rahmen(d.stoer?HF.rot:d.an?HF.warm:HF.rahmen,d.an||d.stoer?9:4);if(d.stoer){schrift('kein Signal',w/2,h/2+20,58,HF.rot,{wo:'center'});return true}
  const f=d.an?HF.warm:d.leer?HF.mitte:HF.hell;schrift(d.nr,38,88,44,HF.mitte);schrift(d.f,84,90,60,f,{breit:w-(d.stern?190:120)});if(d.stern)schrift('★',w-40,88,54,HF.gold,{wo:'right'});
  if(d.leer)schrift('noch leer',38,h-46,42,HF.mitte,{fett:400});else{leiste(38,h/2-8,w-76,26,d.z[0]/d.z[1],d.z[0]===d.z[1]?HF.gold:HF.hell);schrift(d.z[0]+' / '+d.z[1],38,h-46,46,HF.hell)}
  if(d.pr!=null)schrift('Prüfung '+wann(d.pr),w-38,h-46,38,d.pr<=3?HF.rot:HF.warm,{wo:'right',fett:400});return true}
 if(d.art==='schild'){const f=d.an?HF.warm:d.leer?HF.mitte:HF.hell;rahmen(d.stoer?HF.rot:d.an?HF.warm:'#8a6a38',d.an||d.stoer?8:3);schrift(d.f,36,82,56,f,{breit:w-(d.stern?250:200)});if(d.stern)schrift('★',w-36,80,46,HF.gold,{wo:'right'});if(d.leer)schrift('noch leer',36,h-40,40,HF.mitte,{fett:400});else{schrift(d.z[0]+' / '+d.z[1],w-(d.stern?92:36),78,40,HF.mitte,{wo:'right',fett:400});leiste(36,h-74,w-72,30,d.z[0]/d.z[1],d.z[0]===d.z[1]?HF.gold:HF.hell)}return true}
 if(d.art==='status'){rahmen(HF.rahmen,4);schrift('Level '+d.lv,38,92,62,HF.hell);leiste(38,118,w-76,20,d.xp,HF.warm);schrift('Heute '+d.heute+' / '+d.ziel,38,h-94,46,d.heute>=d.ziel?HF.gold:HF.hell);schrift(d.serie+(d.serie===1?' Tag':' Tage')+' in Folge',38,h-36,40,HF.mitte,{fett:400});return true}
 if(d.art==='stand'){rahmen(HF.matt,5);schrift('Punktestand',34,48,28,HF.mitte);schrift('Level '+d.lv,34,114,56,HF.hell);schrift(d.serie+(d.serie===1?' Tag':' Tage')+' in Folge',w-34,110,36,HF.mitte,{wo:'right',fett:400});leiste(34,128,w-68,18,d.xp,HF.warm);schrift('Heute',34,h-62,42,HF.mitte);schrift(d.heute+' / '+d.ziel,w-34,h-58,62,d.heute>=d.ziel?HF.gold:HF.hell,{wo:'right'});leiste(34,h-44,w-68,18,d.heute/(d.ziel||1),HF.hell);return true}
 if(d.art==='dran'){rahmen(d.n?HF.warm:HF.rahmen,d.n?7:4);schrift('Heute dran',w/2,78,46,HF.mitte,{wo:'center'});if(!d.da)schrift('noch keine Fragen',w/2,h/2+42,48,HF.hell,{wo:'center',fett:400});else if(!d.n)schrift('alles geschafft',w/2,h/2+42,56,HF.gold,{wo:'center'});else schrift(d.n,w/2,h-50,140,HF.warm,{wo:'center'});return true}
 if(d.art==='pruefung'){rahmen(HF.rahmen,4);schrift('Nächste Prüfung',38,78,46,HF.mitte);if(!d.P)schrift('keine eingetragen',38,h/2+42,44,HF.hell,{fett:400});else{schrift(d.P[0],38,h/2+34,64,HF.hell,{breit:w-76});schrift(wann(d.P[1]),38,h-38,52,d.P[1]<=3?HF.rot:HF.warm)}return true}
 if(d.art==='boss'){rahmen(HF.rot,14);schrift('Störsignal',w/2,150,110,HF.rot,{wo:'center',weit:5});schrift(d.f,w/2,226,58,HF.hell,{wo:'center',breit:w-160});const n=d.max,b=(w-160)/n;for(let i=0;i<n;i++)kasten(80+i*b+5,300,b-10,110,i<d.hp?HF.rot:HF.punkt[4],8);
  schrift(d.max-d.hp+' von '+d.max+' Signalen zurück',80,490,46,HF.hell,{fett:400});schrift('Leben',80,580,46,HF.mitte);for(let i=0;i<3;i++)kasten(220+i*66,540,48,48,i<d.leben?HF.gold:HF.rahmen,24);return true}
 if(d.art==='feier'){rahmen(HF.gold,14);schrift('Geschafft!',w/2,h/2+50,170,HF.gold,{wo:'center',weit:5});return true}
 /* Hauptschirm: Fach */
 rahmen(HF.matt,5);const rechts=d.runde?'Frage '+d.runde[0]+' / '+d.runde[1]:d.z[1]?d.z[0]+' / '+d.z[1]:'';let rb=0;if(rechts)rb=schrift(rechts,w-48,108,58,HF.warm,{wo:'right'});schrift(d.f,48,112,84,HF.hell,{breit:w-140-rb});kasten(48,136,w-96,5,HF.matt,2);
 if(!d.z[1]){schrift('Hier ist noch Platz für deine Fragen.',48,h/2+10,52,HF.hell,{fett:400});schrift('Fragen holen: hier '+pcOder('klicken','tippen'),48,h/2+90,46,HF.warm);return true}
 const n=d.T.length,zh=Math.min(100,(h-230)/n);d.T.forEach((t,i)=>{const y=136+zh*(i+.5)+8;schrift(t.n,48,y+15,Math.min(42,zh*.6),HF.hell,{breit:500,fett:400});const r=Math.min(15,zh*.2),B=w-48-580,ab=Math.min(r*2.9,B/t.p.length);t.p.forEach((p,k)=>{const jetzt=p>=10,X=580+ab*(k+.5);x.beginPath();x.arc(X,y,Math.min(r,ab*.42)*(jetzt?1.25:1),0,7);x.fillStyle=HF.punkt[p%10];x.fill();if(jetzt){x.beginPath();x.arc(X,y,r*1.9,0,7);x.strokeStyle='#d8f3ff';x.lineWidth=4;x.stroke()}})});
 if(!d.runde){schrift((d.mehr?'+ '+d.mehr+' '+(d.mehr===1?'Thema':'Themen')+' · ':'')+'Runde starten: hier '+pcOder('klicken','tippen'),48,h-34,40,HF.warm,{fett:400});if(d.pr!=null)schrift('Prüfung '+wann(d.pr),w-48,h-34,40,d.pr<=3?HF.rot:HF.mitte,{wo:'right',fett:400})}return true}
/* Felder gelten nur in ihrem Raum: der Sehstrahl geht sonst durch den Fels. 0–13 Höhle, 14–29 Grotte, 30–32 Nische, ab 33 Eingang */
const hoFeld=nr=>nr<0||(nr>32?'eingang':nr>29?'nische':nr>13?'grotte':'')!==(HORAUM[HO.ort]?HO.ort:'')?-1:nr,hoTut=nr=>nr>29?HO.bau.FELD[nr].tu:'';
function hoKlick(nr){nr=hoFeld(nr);if(LR.runde&&!LR.runde.ende||!$('dlg').hidden||!tHoch)return;if(LR.runde)rundeZu();if(unterwegs())return;
 if(nr>32){const f=HO.bau.FELD[nr];if(f.tu==='welten')dlgWelten();else if(f.tu==='erfolge')dlgErfolge();else{const [id,,t]=ERFOLGE[f.i],w=spiel().erfolge[id];toast(t+(w?' · '+w.split('-').reverse().join('.'):' · noch offen'))}return}
 if(nr>29){pultAuf();if(PULT.an&&hoTut(nr)==='grammatik')gHin();return}
 if(nr===0){fachWaehlen(WELT.fach);return}const i=nr>13?(nr-14)%8:HOPLATZ.indexOf(nr);if(i>=0){const o=faecherListe()[i];if(o)fachWaehlen(o.fach);return}
 if(nr===9||nr===12)dlgZiel();else if(nr===11){if(LR.daten.fragen.length)rundeStarten({});else dlgHinzufuegen()}else if(nr===10)dlgKalender()}

/* ---------- Start und Bildrate ---------- */
/* am Lesepult steht die Höhle still, unter Dialogen fast; „sparsam“ wie im Raumschiff: 30 bei Bewegung, 5 in Ruhe */
function hoGrenze(s){if(PULT.an)return 0;if(TAKTE.sparsam)return s>=60?30:5;return s<60&&!$('dlg').hidden?5:60}
function weltStarten(){sparsam(hoGrafik().sparsam===true);const pech=e=>{console.error(e);weltFehlt('Die Grafik konnte nicht starten: '+(e&&e.message||e))};
 try{HO=hoehleStart($('c'),{schirm:hoSchirm,beiKlick:hoKlick,grenze:hoGrenze,tasten:false,beiOrt:()=>{if(HO)feldMalen()}})}catch(e){pech(e);return}
 HO.hell(hellWert());HO.fertig.then(()=>{tHoch=performance.now();WELT.ladezeit=tHoch/1000;konsolenMalen();feldMalen();$('start').classList.add('weg');setTimeout(()=>$('start').remove(),900);webSpeicher();weltVorrat();setTimeout(()=>raumLaden('grotte').then(()=>raumLaden('nische')).then(()=>raumLaden('eingang')),1500);setTimeout(sicherungErinnern,12000);setTimeout(bilderAufraeumen,20000);
  /* Mauszeiger zeigt, was man anklicken kann */if(!TOUCH)$('c').addEventListener('pointermove',e=>{if(e.buttons)return;const n=hoFeld(HO.treffer(e.clientX,e.clientY));$('c').style.cursor=n>=0&&n!==13&&!LR.runde&&(n>29||hoDaten[n>21?n-8:n]&&hoDaten[n>21?n-8:n].art!=='frei')?'pointer':''});
  let n0=HO.bilder,t0=performance.now();setInterval(()=>{const j=performance.now(),s=HO.soll(),x=Math.round((HO.bilder-n0)/(j-t0)*1000)+' Bilder/s · '+HO.maschine.getRenderWidth()+' × '+HO.maschine.getRenderHeight()+(TAKTE.sparsam?' · sparsam':'')+' · '+(s>=30?'Bewegung':istDa()?'Ruhe':'Hintergrund');if($('fps').textContent!==x)$('fps').textContent=x;n0=HO.bilder;t0=j},1000)},pech)}
