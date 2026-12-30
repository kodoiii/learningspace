/* LearningSpace – Römische Villa als Themenwelt: verbindet den Lernkern (lernraum.html) mit der Villa (golf.js). Stellt dieselben Namen bereit wie das Raumschiff, siehe Kopf von welten.js; Vorbild laborwelt.js. Ohne Babylon.js.
   Säulenhalle (a): Blick aufs Meer bleibt frei (Wunsch des Nutzers). Linke Wand Steckkalender und Punktestand, rechte Wand das gewählte Fach und was dran ist; Rückwand 14 Lorbeerkränze = 14 Erfolge. Bibliothek (b): Schriftrolle = Lesepult, Regale = Grammatikbibliothek.
   Atrium (c): je Fach ein Mosaik mit 100 Feldern, links Fach 1–4, rechts 5–8; ein farbiges Feld = 1 % sitzt (abgerundet, streng linear). Sitzt alles: feine Goldlinie. Die Lampe darunter brennt nach dem Sieg über den Endgegner.
   Endgegner = Sturm über dem Golf, er klart mit jedem Treffer im selben Verhältnis auf. Gemalt wird eine Wand nur, wenn sich ihr Inhalt ändert. Maße der Wände: GNEU, GKRANZ in golf.js. */
'use strict';
const WELT={inseln:new Map(),kristalle:new Map(),aktiv:null,boss:null,fach:'',gewaehlt:false,ladezeit:0};
/* der Lernkern fragt damit nach Brücke, Sessel, Himmel und Besuch: hier immer „drinnen“ und nichts davon */
const K={modus:'bruecke',feldAuf:null,soll:{ziel:{y:0},el:0}},HA={an:false},HB={wahl:0,namen:false},SITZ={wahl:false,an:false},CREW={an:false},BR={},S3={};
let tHoch=0,tAlt=0;
/* Rechenhelfer wie in raum.js, golf.js braucht sie */
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const viGrafik=()=>{try{const g=JSON.parse(localStorage.getItem('lernraum_grafik')||'{}');return g&&typeof g==='object'?g:{}}catch(_){return {}}};
const viMerken=o=>{try{localStorage.setItem('lernraum_grafik',JSON.stringify({...viGrafik(),...o}))}catch(_){}};
const GRAFIK={stufe:(g=>!g.auto&&[0,1,2,3].includes(g.stufe)?g.stufe:pcOder(2,1))(viGrafik())},TAKTE={ruhe:0,wach:0,sparsam:false};
function grafikWahl(s){GRAFIK.stufe=klemm(+s||0,0,3);viMerken({stufe:GRAFIK.stufe,auto:false});golfWach()}
function sparsam(an){TAKTE.sparsam=!!an}
function sparsamWahl(an){sparsam(an);viMerken({sparsam:TAKTE.sparsam})}
const unterwegs=()=>!!(GOLF.gang||VI.folge),sitzDann=()=>false,sitzKnopf=()=>{},uniformArt=()=>Promise.resolve('');
const weltHell=f=>{GOLF.hell=f;GOLF.noetig=true};
{const d=document.createElement('div');d.id='villa';d.setAttribute('aria-hidden','true');$('c').before(d);$('c').style.background='none'}

/* ---------- Plätze (Blicke, Wände: villawand.js) ---------- */
function konsolenMalen(){viMalen()}
const weltKnoepfe=()=>Object.keys(VIORTE).map(o=>'<button data-ort="'+o+'"'+(VI.o===o?' aria-current="true"':'')+'>'+VIORTE[o][0]+'</button>').join('');
$('stat').addEventListener('click',e=>{const b=e.target.closest('[data-ort]');if(b&&tHoch&&!unterwegs()&&!LR.runde)viGehe(b.dataset.ort)});
function viDrehen(z){GOLF.soll=nahe(GOLF.dreh,0)+z.dreh;GOLF.soll=GOLF.dreh+(nahe(GOLF.dreh,z.dreh)-GOLF.dreh);GOLF.nahsoll=z.nah;GOLF.neigsoll=z.neig||0;golfWach()}
const viSeite=()=>faecherListe().findIndex(o=>o.fach===WELT.fach)>3?1:0;
function viGehe(o,s){const [,ort]=VIORTE[o],B=viBlicke(o);
 if(!GOLF.rund&&o!=='meer'||!VI.da&&['tafeln','erfolge','mosaike'].includes(o)){VI.wunsch=o;toast('Die Villa wird geladen …');return}VI.wunsch='';
 /* zum ersten Mal: bei den Mosaiken auf die Seite des gewählten Fachs, sonst links */
 s=s??(VI.o===o?(VI.s+1)%B.length:o==='mosaike'?viSeite():0);VI.s=s%B.length;VI.o=o;viReise(ort,B[VI.s]);feldMalen();
 if(o==='bibliothek')try{if(!localStorage.getItem('lernraum_villa')){localStorage.setItem('lernraum_villa','1');toast(pcOder('Klick','Tipp')+' auf die Schriftrolle: Lesepult. Auf die Regale: Grammatik',false,true)}}catch(_){}}
function viReise(ort,z){if(GOLF.ort===ort){viDrehen(z);return}if(GORTE[GOLF.ort].weg.includes(ort)){golfGehen(ort,z);return}
 /* durch die Bibliothek hindurch */VI.folge={ort,z};golfGehen('b',{dreh:ort==='c'?Math.PI:0,nah:1})}
const viOrtName=()=>({a:'meer',b:'bibliothek',c:'mosaike'})[GOLF.ort];
/* golf.js: ein Gang ist zu Ende */
function villaDa(G){const F=VI.folge;VI.folge=null;if(F){golfGehen(F.ort,F.z);if(GOLF.gang)return}if(G.z2===1&&!G.ziel)VI.o=viOrtName();if(G.ziel&&G.ziel.neig)GOLF.neigsoll=G.ziel.neig;if(VI.danach){const f=VI.danach;VI.danach=null;f()}feldMalen()}
/* golf.js: Tür angetippt */
function villaTuer(n){if(LR.runde)rundeZu();VI.o=({a:'meer',b:'bibliothek',c:'mosaike'})[n];golfGehen(n,viBlicke(VI.o)[n==='c'?viSeite():0]);if(n==='c')VI.s=viSeite();feldMalen()}

/* ---------- Fach wechseln, Runde, Endgegner ---------- */
function weltBauen(){const G=gliederung(),F=faecherListe();if(!F.some(o=>o.fach===WELT.fach)||G.size&&!G.has(WELT.fach)&&!WELT.gewaehlt)WELT.fach=(F.find(o=>G.has(o.fach))||F[0]).fach;konsolenMalen()}
function reise(fach){if(fach===WELT.fach||!faecherListe().some(o=>o.fach===fach))return false;WELT.fach=fach;WELT.gewaehlt=true;if(!LR.runde)ton('piep');konsolenMalen();return true}
function kristallSetzen(){konsolenMalen()}
function feier(){konsolenMalen()}
/* Runde: im Atrium sieht man über der Fragekarte das Mosaik des Fachs wachsen, sonst lernt man mit Blick aufs Meer (in der Bibliothek bleibt man) */
function flieg(){if(WELT.boss||unterwegs())return;if(!VI.vor)VI.vor={ort:GOLF.ort,o:VI.o,s:VI.s,dreh:GOLF.soll,nah:GOLF.nahsoll,neig:GOLF.neigsoll};
 if(GOLF.ort==='c'){/* seine Reihe, hochkant nur sein Mosaik, in den Streifen über der Karte */VI.o='mosaike';VI.s=viSeite();const i=Math.max(0,faecherListe().findIndex(o=>o.fach===WELT.fach))%4,s=VI.s?1:-1,h=golfHoch(),r=-s*.4+(h?i%2-.5:0);viDrehen(viZeig(viAz(r,s,5.972),i<2?2.4:1.34,h?1.05:2.1,1.08,5.98,[8,innerHeight*.02,innerWidth-8,innerHeight*(h?innerWidth<560?.28:.42:.47)]))}
 else if(GOLF.ort==='a'){VI.o='meer';viDrehen(viBlicke('meer')[0])}}
function heim(){const V=VI.vor;if(!V||unterwegs()&&!GOLF.gang)return;VI.vor=null;const zurueck=()=>{VI.o=V.o;VI.s=V.s;if(GOLF.ort===V.ort)viDrehen(V);else golfSprung(V.ort,V);feldMalen()};if(GOLF.gang)VI.danach=zurueck;else zurueck()}
function bossZeigen(){VI.vor=VI.vor||{ort:GOLF.ort,o:VI.o,s:VI.s,dreh:GOLF.soll,nah:GOLF.nahsoll,neig:GOLF.neigsoll};WELT.boss={};const z=viBlicke('meer')[0];VI.o='meer';
 viSturmHolen().then(()=>{if(WELT.boss)viSturm()});if(GOLF.ort==='a')viDrehen(z);else if(!GOLF.gang)golfSprung('a',z)}
function viSturm(){const b=LR.runde&&LR.runde.boss;GOLF.sturmsoll=WELT.boss&&b&&!LR.runde.ende?b.hp/b.max:0;golfWach()}
function bossWeg(){if(!WELT.boss)return;WELT.boss=null;GOLF.sturmsoll=0;golfWach()}
function bossTreffer(){ton('treffer');viSturm()}
function bossLacht(){ton('nok');golfWach()}
function bossBesiegt(){bossWeg();feier()}
/* Halle ohne Sonne erst beim ersten Sturm; fehlt das Bild, stürmt es nur draußen */
function viSturmHolen(){return VI.sturm=VI.sturm||golfLaden('villasturm.js','VILLASTURM').then(()=>golfBildHolen(VILLASTURM.as)).then(b=>{if(GOLF.g)golfTex('hs',b)}).catch(f=>{console.warn('Sturm',f);VI.sturm=null})}

/* ---------- Antippen ---------- */
function villaTipp(az,el){if(!tHoch||unterwegs())return;const t=viTreffer(az,el);if(!t)return;if(LR.runde)rundeZu();
 if(t.art==='kalender')dlgKalender();else if(t.art==='stand')dlgZiel();else if(t.art==='fach')fachWaehlen(WELT.fach);else if(t.art==='dran'){if(LR.daten.fragen.length)rundeStarten({});else dlgHinzufuegen()}
 else if(t.art==='mosaik'){const o=faecherListe()[t.i];if(o)fachWaehlen(o.fach)}
 else if(t.art==='kranz')viKranzText(t.i)
 else{pultAuf();if(PULT.an){PULT.lese=t.art==='rolle';PULT.biblio=!PULT.lese;pMalen(true)}}}

/* ---------- Start ---------- */
function weltStarten(){sparsam(viGrafik().sparsam===true);GOLF.hell=hellWert();pultBauen();golfBedienen($('c'));golfAuf();
 if(!TOUCH)$('c').addEventListener('pointermove',e=>{if(e.buttons)return;const t=GOLF.rund&&!GOLF.gang&&!LR.runde&&viTreffer(...golfRicht(e.clientX,e.clientY));$('c').style.cursor=t&&(t.art!=='mosaik'||faecherListe()[t.i])?'pointer':'grab'});
 let n0=0,t0=performance.now();setInterval(()=>{const j=performance.now(),b=Math.round((GOLF.bilder-n0)/(j-t0)*1000),x=b+' Bilder/s · '+(GOLF.c?GOLF.c.width+' × '+GOLF.c.height:'')+(TAKTE.sparsam?' · sparsam':'')+' · '+(b?'Bewegung':istDa()?'Ruhe':'Hintergrund');if($('fps').textContent!==x)$('fps').textContent=x;n0=GOLF.bilder;t0=j},1000)}
/* golf.js: das erste Bild steht (auch nach einem Neuaufbau) */
function villaBereit(){VI.da=false;VI.stand={};VI.sturm=null;VI.folge=null;VI.o='meer';GOLF.nah=GOLF.nahsoll=1;if(tHoch)return;tHoch=performance.now();WELT.ladezeit=tHoch/1000;feldMalen();$('start').classList.add('weg');setTimeout(()=>$('start').remove(),900);webSpeicher();setTimeout(sicherungErinnern,12000);setTimeout(bilderAufraeumen,20000)}
