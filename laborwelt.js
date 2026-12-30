/* LearningSpace – Labor am Ende der Zeit als Themenwelt: verbindet den Lernkern (lernraum.html) mit der Halle (labor.js). Stellt dieselben Namen bereit wie das Raumschiff, siehe Kopf von welten.js; Vorbild hoehlewelt.js.
   Schirme: links 3 Punktestand, 2 die nächsten sieben Tage, 4 Zukunft des Weltalls; Mitte 5 Pultschild mit dem gewählten Fach; rechts 0 was dran ist, 1 Fächer. Je mehr sitzt, desto mehr Zeitfäden leuchten; jede Antwort schickt eine Welle hinaus. Der Endgegner ist ein Zeitriss.
   Die Schirme werden nur gemalt, wenn sich ihr Inhalt ändert, und nie während einer Runde (sie sind dann nicht im Bild). */
'use strict';
const WELT={inseln:new Map(),kristalle:new Map(),aktiv:null,boss:null,fach:'',gewaehlt:false,ladezeit:0};
/* der Lernkern fragt damit nach Brücke, Sessel, Himmel und Besuch: hier immer „drinnen“ und nichts davon */
const K={modus:'bruecke',feldAuf:null,soll:{ziel:{y:0},el:0}},HA={an:false},HB={wahl:0,namen:false},SITZ={wahl:false,an:false},CREW={an:false},BR={},S3={};
let LA=null,tHoch=0,tAlt=0;
/* Rechenhelfer wie in raum.js: golf.js (Villa am Lesepult) braucht sie in jeder Welt */
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const laGrafik=()=>{try{const g=JSON.parse(localStorage.getItem('lernraum_grafik')||'{}');return g&&typeof g==='object'?g:{}}catch(_){return {}}};
/* Stufe nur für die Aussicht am Lesepult; das Labor regelt seine Schärfe selbst */
const GRAFIK={stufe:(g=>!g.auto&&[0,1,2,3].includes(g.stufe)?g.stufe:pcOder(2,1))(laGrafik())},TAKTE={ruhe:20,wach:0,sparsam:false};
function sparsam(an){TAKTE.sparsam=!!an;TAKTE.ruhe=an?5:20}
function sparsamWahl(an){sparsam(an);try{localStorage.setItem('lernraum_grafik',JSON.stringify({...laGrafik(),sparsam:TAKTE.sparsam}))}catch(_){}}
const unterwegs=()=>!!(LA&&LA.gang),sitzDann=()=>false,sitzKnopf=()=>{},uniformArt=()=>Promise.resolve('');

const weltHell=f=>{if(LA)LA.hell(f)};

/* ---------- Orte ---------- */
const LAORTE=Object.keys(LABOR_ORTE).filter(o=>LABOR_ORTE[o].n);
let laZurueck='ueberblick';
const weltKnoepfe=()=>LAORTE.map(o=>'<button data-ort="'+o+'"'+(LA&&LA.ort===o?' aria-current="true"':'')+'>'+LABOR_ORTE[o].n+'</button>').join('');
$('stat').addEventListener('click',e=>{const b=e.target.closest('[data-ort]');if(b&&LA&&tHoch)LA.gehe(b.dataset.ort)});
/* ein Satz zum Ort, unten in der Mitte */
const laSatz=document.createElement('div');laSatz.id='lasatz';laSatz.setAttribute('aria-live','polite');document.body.append(laSatz);
function laOrt(){if(!LA)return;laSatz.textContent=LABOR_ORTE[LA.ort].t||'';feldMalen()}
function flieg(){if(!LA||LA.ort==='runde')return;laZurueck=LA.ort;LA.gehe('runde')}
function heim(){if(LA&&LA.ort==='runde')LA.gehe(laZurueck)}

/* ---------- Fach wechseln, Runde, Endgegner ---------- */
function weltBauen(){const G=gliederung(),F=faecherListe();if(!F.some(o=>o.fach===WELT.fach)||G.size&&!G.has(WELT.fach)&&!WELT.gewaehlt)WELT.fach=(F.find(o=>G.has(o.fach))||F[0]).fach;konsolenMalen()}
function reise(fach){if(fach===WELT.fach||!faecherListe().some(o=>o.fach===fach))return false;WELT.fach=fach;WELT.gewaehlt=true;if(!LR.runde)ton('piep');konsolenMalen();return true}
function kristallSetzen(q,ok){if(LA&&typeof ok==='boolean')LA.antwort(ok);konsolenMalen()}
function feier(){if(LA)LA.antwort(true)}
function bossZeigen(){WELT.boss={};if(LA)LA.sturm=1;flieg()}
function bossWeg(){if(!WELT.boss)return;WELT.boss=null;if(LA)LA.sturm=0}
function bossTreffer(){ton('treffer');const b=LR.runde&&LR.runde.boss;if(LA&&b)LA.sturm=b.hp/b.max}
function bossLacht(){ton('nok')}
function bossBesiegt(){bossWeg();feier()}

/* ---------- Schirme ---------- */
function laInhalt(){const j=Date.now(),Q=LR.daten.fragen,s=spiel(),mi=mittag(),woche=Array.from({length:7},(_,i)=>{const d=new Date(mi);d.setDate(d.getDate()+i);return {k:tagKey(+d),w:['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()],n:0,p:[]}}),heute=woche[0].k;
 let neu=0,wieder=0,eil=0;const F=faecherListe().map(({fach})=>{const t=pruefTage(fach);return {n:fach,alle:0,sitzt:0,dran:0,pruef:t!=null&&t>=0?t:null,an:fach===WELT.fach,stern:!!s.erfolge['boss:'+fach]}}),M=new Map(F.map(f=>[f.n,f]));
 for(const q of Q){const f=M.get(q.fach);if(!f)continue;const w=faellig(q,j),e=!w&&q.box>0&&eilig(q.fach,3)&&q.box<4;f.alle++;if(q.box>=4)f.sitzt++;if(!q.box)neu++;else if(w)wieder++;else if(e)eil++;if(!q.box||w||e)f.dran++;if(q.box){const k=tagKey(Math.max(q.faellig,j)),t=woche.find(x=>x.k===k);if(t)t.n++}}
 for(const f of F)if(f.pruef!=null&&f.pruef<7)woche[f.pruef].p.push(f.n);
 return {faecher:F,neu,wieder,eil,dran:neu+wieder+eil,alle:Q.length,sitzt:F.reduce((a,f)=>a+f.sitzt,0),level:level(s.xp),serie:serie(),heute:s.tage[heute]||0,ziel:+s.ziel||20,woche,xp:(s.xp-levelXp(level(s.xp)))/(levelXp(level(s.xp)+1)-levelXp(level(s.xp)))}}
let laStand='';
function konsolenMalen(){if(!LA)return;const s=laInhalt();LA.anteilSetzen(s);if(LR.runde&&!LR.runde.ende)return;const t=JSON.stringify(s);if(t!==laStand){laStand=t;LA.zeigen(s)}}
function laKlick(t){if(LR.runde&&!LR.runde.ende||!$('dlg').hidden||!tHoch)return;if(LR.runde)rundeZu();if(unterwegs()||!t)return;
 if(t.i==='maschine'){LA.gehe('maschine');return}
 /* wie in den anderen Welten: jeder Schirm wirkt sofort, ein Fach wird erst gewählt, dann gestartet. Nur die Fächerliste ist von weitem zu klein zum Treffen, da geht es zuerst hin */
 if(t.i===0){if(LR.daten.fragen.length)rundeStarten({});else dlgHinzufuegen()}else if(t.i===1){if(t.zeile<(TOUCH?20:10))LA.gehe('lernen');else if(t.fach)fachWaehlen(t.fach)}else if(t.i===2)dlgKalender();else if(t.i===3)dlgZiel();else if(t.i===4)LA.gehe('fenster');else if(t.i===5)fachWaehlen(WELT.fach)}

/* ---------- Start und Bildrate ---------- */
/* am Lesepult steht das Labor still, unter Dialogen fast; „sparsam“ wie im Raumschiff: 30 bei Bewegung, 5 in Ruhe */
function laGrenze(s){if(PULT.an)return 0;if(TAKTE.sparsam)return s>=60?30:5;return s<60&&!$('dlg').hidden?5:60}
function weltStarten(){sparsam(laGrafik().sparsam===true);const pech=e=>{console.error(e);weltFehlt('Die Grafik konnte nicht starten: '+(e&&e.message||e))};
 try{LA=laborStart($('c'),{beiKlick:laKlick,grenze:laGrenze,tasten:false,beiOrt:laOrt})}catch(e){pech(e);return}
 konsolenMalen();
 LA.hell(hellWert());LA.fertig.then(()=>{tHoch=performance.now();WELT.ladezeit=tHoch/1000;laOrt();$('start').classList.add('weg');setTimeout(()=>$('start').remove(),900);webSpeicher();weltVorrat();setTimeout(sicherungErinnern,12000);setTimeout(bilderAufraeumen,20000);
  /* Mauszeiger zeigt, was man anklicken kann */if(!TOUCH)$('c').addEventListener('pointermove',e=>{if(e.buttons)return;const t=LR.runde?null:LA.treffer(e.clientX,e.clientY);$('c').style.cursor=t&&(t.i!==1||t.fach||t.zeile<10)?'pointer':''});
  let n0=LA.bilder,t0=performance.now();setInterval(()=>{const j=performance.now(),s=LA.soll(),x=Math.round((LA.bilder-n0)/(j-t0)*1000)+' Bilder/s · '+LA.maschine.getRenderWidth()+' × '+LA.maschine.getRenderHeight()+(TAKTE.sparsam?' · sparsam':'')+' · '+(s>=30?'Bewegung':istDa()?'Ruhe':'Hintergrund');if($('fps').textContent!==x)$('fps').textContent=x;n0=LA.bilder;t0=j},1000)},pech)}
