/* LearningSpace – Lernkern ohne Darstellung: Lernstand laden und speichern, Punkte, Serie, Prüfungen, Töne, Fächer, Auswahl und Wertung einer Runde. Gleich für alle Themenwelten.
   Braucht touch.js und welten.js (jeWelt); toast, feier und Dialoge stehen in lernraum.html und den Welten, laden() braucht einlesen.js. */
'use strict';
const $=id=>document.getElementById(id);
const SPEICHER='lernraum_v1';
const STUFEN=['neu','Stufe 1','Stufe 2','Stufe 3','Stufe 4','sitzt'];
const FARBE=[0xaab4cc,0xe0483e,0xf08a2c,0xf2d03b,0x4cc76a,0xffc93c];
const CSS=FARBE.map(f=>'#'+f.toString(16).padStart(6,'0'));
const TAGE=[0,1,2,4,8,16];               /* nächste Wiederholung nach x Tagen je Stufe */
const RUNDE=10;
const LR={daten:{v:1,name:'',fragen:[]},runde:null};

/* ---------- Speichern ---------- */
function laden(){let d=null;try{d=JSON.parse(localStorage.getItem(SPEICHER)||'null')}catch(_){}
 /* Nie das Gelesene direkt übernehmen: der Speicher kann verändert sein (einlesen.js, standLaden). Bei Totalschaden bleibt der leere Anfangsstand – lieber leer als abgestürzt. */
 const rein=d!=null&&typeof standLaden==='function'?standLaden(d):null;if(rein)LR.daten=rein;
 if(!LR.daten.name){const m=document.querySelector('meta[name=lernraum-name]');if(m&&m.content.trim())LR.daten.name=m.content.trim()}}
function speichern(){try{localStorage.setItem(SPEICHER,JSON.stringify(LR.daten));return true}catch(e){toast('Speichern nicht möglich: '+e.message,true);return false}}

/* ---------- Spiel: Punkte, Serie, Tagesziel, Prüfungen, Erfolge, Töne (Stufe 2) ---------- */
function spiel(){const d=LR.daten;if(!d.spiel)d.spiel={};const s=d.spiel;s.xp=s.xp||0;s.tage=s.tage||{};s.ziel=s.ziel||20;s.pruef=s.pruef||{};s.erfolge=s.erfolge||{};if(s.ton==null)s.ton=true;return s}
const tagKey=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const mittag=()=>{const d=new Date();d.setHours(12,0,0,0);return d};
const level=xp=>Math.floor(Math.sqrt(xp/40))+1,levelXp=l=>40*(l-1)*(l-1);
function serie(){const s=spiel(),d=mittag();if(!s.tage[tagKey(+d)])d.setDate(d.getDate()-1);let n=0;while(s.tage[tagKey(+d)]){n++;d.setDate(d.getDate()-1)}return n}
function pruefTage(fach){const p=spiel().pruef[fach];if(!p)return null;return Math.round((new Date(p+'T12:00:00')-mittag())/864e5)}   /* 0 = heute, 1 = morgen, <0 vorbei */
const eilig=(fach,n)=>{const t=pruefTage(fach);return t!=null&&t>=0&&t<=n};
let AC=null;
/* Warp-Sprung, 2,9 s wie der Flug: tiefer Schub, anschwellendes Rauschen, darüber ein schimmernder Akkord, sanftes Ankommen. Alles gerechnet, keine Tondatei */
let WARPTON=null;
function warpTon(ac,ziel){const t=ac.currentTime+.02,g=ac.createGain(),raum=ac.createConvolver(),nass=ac.createGain(),N=ac.sampleRate,par=(p,W)=>{W.forEach(([z,v],i)=>i?p.exponentialRampToValueAtTime(v,t+z):p.setValueAtTime(v,t+z))};
 const hall=ac.createBuffer(2,N*1.6|0,N);for(let c=0;c<2;c++){const d=hall.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)}raum.buffer=hall;nass.gain.value=.35;g.gain.value=.55;g.connect(ziel);g.connect(raum).connect(nass).connect(ziel);
 const osz=(art,F,L,seite=0)=>{const o=ac.createOscillator(),v=ac.createGain();o.type=art;par(o.frequency,F);par(v.gain,L);let e=o.connect(v);if(seite&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=seite;e=e.connect(p)}e.connect(g);o.start(t);o.stop(t+3)};
 /* Schub */osz('sine',[[0,46],[1.1,104],[1.75,118],[2.9,41]],[[0,.0006],[.5,.10],[1.6,.15],[2.0,.09],[2.9,.0006]]);osz('triangle',[[0,69],[1.1,156],[1.75,177],[2.9,62]],[[0,.0006],[.6,.035],[1.6,.05],[2.9,.0006]]);
 /* Rauschen, zieht auf und wieder zu */const nb=ac.createBuffer(1,N*3|0,N),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;for(const [q,f,l,s] of [[.9,1,.075,-.35],[1.6,2.1,.04,.35]]){const n=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();n.buffer=nb;b.type='bandpass';b.Q.value=q;par(b.frequency,[[0,170*f],[1.2,1250*f],[1.75,1700*f],[2.9,180*f]]);par(v.gain,[[0,.0006],[.9,l*.6],[1.65,l],[2.1,l*.35],[2.9,.0006]]);let e=n.connect(b).connect(v);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.setValueAtTime(s,t);p.pan.linearRampToValueAtTime(-s,t+2.4);e=e.connect(p)}e.connect(g);n.start(t,s>0?.4:0);n.stop(t+2.95)}
 /* Schimmer: D, A, D, Fis, leicht verstimmt, gleitet hinauf */[[293.7,0,-.4],[440,.12,.4],[587.3,.24,-.2],[740,.4,.2]].forEach(([f,z,s])=>{for(const k of [.997,1.004])osz('sine',[[0,f*k*.5],[z+.25,f*k*.5],[1.45,f*k],[2.9,f*k*.985]],[[0,.0005],[z+.3,.0012],[1.5,.021],[2.0,.016],[2.9,.0005]],s)});
 /* Ankommen */osz('sine',[[0,96],[1.74,96],[2.25,43]],[[0,.0004],[1.72,.0004],[1.79,.13],[2.5,.0004]]);return g}
function ton(art){if(!spiel().ton)return;if(art==='warp'){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();/* schnell hintereinander: den vorigen ausblenden */if(WARPTON)WARPTON.gain.setTargetAtTime(0,AC.currentTime,.12);WARPTON=warpTon(AC,AC.destination)}catch(_){}return}try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t0=AC.currentTime+.01;
 const N={ok:[[660,0,.09],[990,.08,.16]],nok:[[196,0,.28]],level:[[523,0,.12],[659,.11,.12],[784,.22,.12],[1047,.33,.35]],sieg:[[392,0,.16],[523,.15,.16],[659,.3,.16],[784,.45,.16],[1047,.6,.5]],boss:[[110,0,.5],[104,.35,.6]],treffer:[[880,0,.05],[440,.04,.12]],piep:[[1320,0,.05],[1760,.06,.06]],tasse:[[2790,0,.10],[3720,.015,.16]]}[art]||[];
 for(const [f,a,d] of N){const o=AC.createOscillator(),g=AC.createGain();o.type=/nok|boss/.test(art)?'sawtooth':'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t0+a);g.gain.linearRampToValueAtTime(art==='boss'?.08:.11,t0+a+.012);g.gain.exponentialRampToValueAtTime(.001,t0+a+d);o.connect(g).connect(AC.destination);o.start(t0+a);o.stop(t0+a+d+.03)}}catch(_){}}
const ERFOLGE=[['erste','01','Erste Runde geschafft'],['perfekt','02','Perfekte Runde (ab 5 Fragen alles richtig)'],['ziel','03','Tagesziel erreicht'],['serie3','04','3 Tage in Folge gelernt'],['serie7','05','7 Tage in Folge gelernt'],['serie30','06','30 Tage in Folge gelernt'],['gold1','07',jeWelt('Erste goldene Raumstation','Erster goldener Leuchtpunkt','Erster goldener Zeitfaden','Erster goldener Mosaikstein')],['gold25','08',jeWelt('25 goldene Raumstationen','25 goldene Leuchtpunkte','25 goldene Zeitfäden','25 goldene Mosaiksteine')],['ant100','09','100 Antworten'],['ant500','10','500 Antworten'],['ant1000','11','1000 Antworten'],['boss','12','Einen Endgegner besiegt'],['lv5','13','Level 5 erreicht'],['lv10','14','Level 10 erreicht']];
function erfolg(id){const s=spiel();if(s.erfolge[id])return;s.erfolge[id]=tagKey();const e=ERFOLGE.find(x=>x[0]===id);if(e)toast('Erfolg: '+e[2])}
function erfolgePruefen(){const s=spiel(),n=Object.values(s.tage).reduce((a,b)=>a+b,0),g=LR.daten.fragen.filter(q=>q.box===5).length,se=serie(),l=level(s.xp);
 [[se>=3,'serie3'],[se>=7,'serie7'],[se>=30,'serie30'],[g>=1,'gold1'],[g>=25,'gold25'],[n>=100,'ant100'],[n>=500,'ant500'],[n>=1000,'ant1000'],[l>=5,'lv5'],[l>=10,'lv10']].forEach(([b,id])=>{if(b)erfolg(id)})}
function punkte(n){const s=spiel(),alt=level(s.xp);s.xp+=n;const neu=level(s.xp);if(neu>alt){setTimeout(()=>ton('level'),250);toast('Level '+neu+' erreicht!');feier()}}
function gezaehlt(q,ok){const s=spiel(),k=tagKey();s.tage[k]=(s.tage[k]||0)+1;/* je Fach für den Lernkalender */if(q){const T=(s.log=s.log||{})[k]=s.log[k]||{},z=T[q.fach]=T[q.fach]||[0,0];z[0]++;if(ok)z[1]++}if(s.tage[k]===s.ziel){toast('Tagesziel geschafft: '+s.ziel+' Antworten!');erfolg('ziel');setTimeout(()=>ton('sieg'),300);feier()}}
const tageText=t=>t===0?'heute':t===1?'morgen':'in '+t+' Tagen';
function kennung(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
/* ---------- Gliederung ---------- */
function gliederung(){const F=new Map();for(const q of LR.daten.fragen){if(!F.has(q.fach))F.set(q.fach,new Map());const T=F.get(q.fach);if(!T.has(q.thema))T.set(q.thema,[]);T.get(q.thema).push(q)}
 /* selbst eingeteilt: Themen in der gewählten Reihenfolge */for(const p of LR.daten.faecher||[]){const T=F.get(p.n);if(T)F.set(p.n,new Map([...p.t.filter(t=>T.has(t.n)).map(t=>[t.n,T.get(t.n)]),...T]))}return F}
const faellig=(q,j=Date.now())=>q.box>0&&q.faellig<=j;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---------- Fächer: die acht Schulfächer sind da, bis jemand selbst einteilt (faecher.js); leer = noch keine Fragen, eigene kommen dazu ---------- */
const FAECHER=['Mathe','Physik','Chemie','Biologie','Englisch','Deutsch','Geschichte','Erdkunde'];
const GLEICH={mathematik:'mathe',bio:'biologie',geografie:'erdkunde',geographie:'erdkunde',geo:'erdkunde',che:'chemie'};
const fachNorm=f=>{const k=f.trim().toLowerCase();return GLEICH[k]||k};
function faecherListe(){const rest=new Set(gliederung().keys()),L=[];if(LR.daten.faecher){for(const p of LR.daten.faecher)L.push(rest.delete(p.n)?{fach:p.n}:{fach:p.n,leer:true});rest.forEach(k=>L.push({fach:k}));return L}
 for(const f of FAECHER){const v=[...rest].filter(k=>fachNorm(k)===fachNorm(f));if(v.length)v.forEach(k=>{L.push({fach:k});rest.delete(k)});else L.push({fach:f,leer:true})}
 rest.forEach(k=>L.push({fach:k}));while(L.length>8){let i=L.length-1;while(i>=0&&!L[i].leer)i--;if(i<0)break;L.splice(i,1)}return L}
/* ---------- Runde: Reihenfolge, Auswahl, Wertung ---------- */
function rang(q,j,i){const e=eilig(q.fach,7);if(faellig(q,j))return q.box+q.faellig/1e14-(e?10:0);if(!q.box)return 10+i*1e-6-(e?5:0);if(eilig(q.fach,3)&&q.box<4)return 8+q.box+i*1e-6;return 20+(q.faellig-j)/1e12}
const frageVon=id=>LR.daten.fragen.find(q=>q.id===id);
function mischen(a){a=a.slice();for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a}
/* Stufe und nächste Wiederholung nach einer Antwort (Runde und Besucher) */
function lernstand(q,ok){const j=Date.now();if(ok){q.box=Math.min(5,q.box===0?2:q.box+1);q.r++}else{q.box=1;q.w++}
 let iv=TAGE[q.box]*864e5;const pt=pruefTage(q.fach);if(pt!=null&&pt>0)iv=Math.min(iv,Math.max(.5*864e5,pt*864e5/3));   /* vor einer Prüfung öfter wiederholen */
 q.faellig=j+iv-36e5;q.zuletzt=j}
/* Fragen einer Runde (höchstens RUNDE): zuerst was dran ist. null = der Bereich hat keine Fragen, [] = nichts fällig */
function rundeListe(bereich,zuerst){
 const j=Date.now(),alle=LR.daten.fragen.filter(q=>(!bereich.fach||q.fach===bereich.fach)&&(!bereich.thema||q.thema===bereich.thema)&&(!bereich.unter||q.unter===bereich.unter));
 if(!alle.length)return null;
 let L=alle.map((q,i)=>[rang(q,j,i),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1].id);
 if(!bereich.fach&&!bereich.thema)L=L.filter(id=>{const q=frageVon(id);return !q.box||faellig(q,j)||eilig(q.fach,3)&&q.box<4});
 if(zuerst)L=[zuerst,...L.filter(i=>i!==zuerst)];
 L=L.slice(0,RUNDE);
 /* gemischte Runde: Fragen je Fach zusammen, damit nur einmal je Planet gewarpt wird */
 if(!bereich.fach){const F=[...new Set(L.map(id=>frageVon(id).fach))];L=F.flatMap(f=>L.filter(id=>frageVon(id).fach===f))}
 return L}
/* Endgegner: die zehn schwersten Fragen aus L */
const bossListe=L=>L.map(q=>[q.box*2-q.w+q.r*.5+Math.random()*.6,q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1].id).slice(0,10);
/* Antwort verbuchen: Stufe, Zähler der Runde, Punkte, Tageszähler. Liefert die Punkte dieser Antwort */
function werten(R,q,ok){const alt=q.box;lernstand(q,ok);let xp=0;
 if(ok){R.richtig++;R.serie++;xp=10+Math.min(10,(R.serie-1)*2)+(q.box===5&&alt<5?15:0)}
 else{R.falsch++;R.serie=0;if(!R.boss&&!R.nochmal.has(q.id)){R.nochmal.add(q.id);R.liste.push(q.id)}}
 if(xp){R.xp+=xp;punkte(xp)}gezaehlt(q,ok);return xp}
/* ---------- Gebraucht von standLaden (einlesen.js) ---------- */
const PGRENZE={texte:60,saetze:60,woerter:60,satz:1500,feld:200};
/* Wörter eines Satzes mit den Zeichen davor und danach */
function pWoerter(l){const W=[],re=/\p{L}[\p{L}\p{M}]*/gu;let m,ende=0;while(m=re.exec(l)){W.push({vor:l.slice(ende,m.index),w:m[0]});ende=m.index+m[0].length}return {W,rest:l.slice(ende)}}
/* lateinische Texte des Lesepults (pult.js) */
function texteRein(T,j=Date.now()){const L=[];if(!Array.isArray(T))return L;const ids=new Set();
 for(const t of T.slice(0,PGRENZE.texte)){if(!istObjekt(t)||!Array.isArray(t.s))continue;const titel=feldText(t.titel,GRENZE.name,nameRein);if(!titel)continue;let id=typeof t.id==='string'&&/^[a-z0-9]{1,16}$/.test(t.id)?t.id:kennung(titel);if(ids.has(id))continue;ids.add(id);
  const o={id,titel,s:[],m:ganz(t.m,0,1000),wieder:ganz(t.wieder,0,j+400*864e5),hilfen:(Array.isArray(t.hilfen)?t.hilfen:[]).slice(-50).map(x=>ganz(x,0,1e4))};
  for(const s of t.s.slice(0,PGRENZE.saetze)){if(!istObjekt(s))continue;const l=feldText(s.l,PGRENZE.satz),u=feldText(s.u,PGRENZE.satz*2);if(!l||u===null)continue;const n=pWoerter(l).W.length;if(!n||n>PGRENZE.woerter)continue;
   const w=[];for(let i=0;i<n;i++){const x=Array.isArray(s.w)?feldText(s.w[i],PGRENZE.feld*4+3,q=>textRein(q).replace(/\n/g,' ')):'';w.push(x&&x.split('|').length===4?x:'')}
   const T2=[];for(const p of (Array.isArray(s.t)?s.t:[]).slice(0,20)){if(!Array.isArray(p))continue;const a=feldText(p[0],PGRENZE.satz),b=feldText(p[1],PGRENZE.satz);if(a&&b)T2.push([a,b])}
   const zf=(x,re)=>typeof x==='string'&&x.length===n&&re.test(x)?x:'0'.repeat(n);o.s.push({l,u,t:T2,w,z:ganz(s.z,0,3),e:feldText(s.e,PGRENZE.satz*2)||'',h:zf(s.h,/^[0-3]*$/),p:zf(s.p,/^[01]*$/)})}
  if(o.s.length)L.push(o)}return L}
/* Fortschritt der Grammatikbibliothek (grammatik.js): {Thema: {Stein: [Stufe 0–5, wieder dran ab]}} */
function gramRein(G,j=Date.now()){const o={};if(!istObjekt(G))return o;for(const [t,Z] of Object.entries(G).slice(0,60)){if(!/^[a-z][a-z0-9]{0,11}$/.test(t)||t==='constructor'||!istObjekt(Z))continue;const z={};for(const [k,v] of Object.entries(Z).slice(0,80))if(/^[a-z][a-z0-9.]{0,23}$/.test(k)&&k!=='constructor'&&Array.isArray(v)){const s=ganz(v[0],0,5);if(s)z[k]=[s,ganz(v[1],0,j+60*864e5)]}if(Object.keys(z).length)o[t]=z}return o}
/* ---------- Selbst geschriebene Antwort vergleichen: 'richtig', 'fast' (nur Akzente oder ein Tippfehler, darüber entscheidet der Mensch) oder 'falsch' ----------
   Groß/klein, Satzzeichen am Ende und Leerzeichen zählen nicht. „a / b“ oder „a; b“ in der richtigen Antwort = eines davon reicht, (in Klammern) kann fehlen. Zahlen müssen genau stimmen. */
function schreibVergleich(eingabe,richtig){const norm=s=>String(s).normalize('NFC').toLowerCase().replace(/ß/g,'ss').replace(/[„“”"«»‚‘’'`´¿¡]/g,'').replace(/[−–]/g,'-').replace(/(\d),(?=\d)/g,'$1.').replace(/\s*([=+·*:<>≤≥])\s*/g,'$1').replace(/\s+/g,' ').replace(/[\s.!?…]+$/,'').trim(),ohne=s=>s.normalize('NFD').replace(/\p{M}/gu,''),e=norm(eingabe);if(!e)return 'falsch';
 const Z=new Set([String(richtig)]);if(!/\d\s*\/\s*\d/.test(richtig))for(const t of String(richtig).split(/\s*[;\/]\s*/))if(t.trim())Z.add(t);for(const t of [...Z])if(/\([^)]*\)/.test(t)){const o=t.replace(/\s*\([^)]*\)\s*/g,' ').trim();if(o)Z.add(o);Z.add(t.replace(/[()]/g,''))}
 const L=[...Z].map(norm).filter(Boolean);if(L.includes(e))return 'richtig';if(/\d/.test(e)||L.some(l=>/\d/.test(l)))return 'falsch';if(L.some(l=>ohne(l)===ohne(e)))return 'fast';
 const nah=(a,b)=>{if(Math.abs(a.length-b.length)>1||Math.min(a.length,b.length)<5)return false;let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;let x=a.length-1,y=b.length-1;while(x>=i&&y>=i&&a[x]===b[y]){x--;y--}return x-i<=0&&y-i<=0||x-i===1&&y-i===1&&a[i]===b[y]&&a[x]===b[i]};return L.some(l=>nah(ohne(l),ohne(e)))?'fast':'falsch'}
/* eignet sich die Frage zum Schreiben? kurze Antwort, schon einmal gesehen, Lateinschrift oder andere Buchstaben egal */
const schreibbar=q=>q.box>=2&&q.a.length<=40&&!/\n/.test(q.a);
