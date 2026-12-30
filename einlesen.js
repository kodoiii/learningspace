/* LearningSpace – Dateien prüfen und übernehmen. Grundsatz: Jede Datei gilt als fremd, auch die eigene Sicherung (sie kann verändert oder beschädigt sein).
   1. Größe und Kodierung prüfen, bevor etwas gelesen wird   2. Verschachtelung und Zahl der Elemente zählen, bevor JSON.parse Speicher belegt
   3. nie das Gelesene übernehmen, sondern aus erlaubten Feldern neu aufbauen (Unbekanntes fällt weg)   4. Texte von unsichtbaren Zeichen säubern, Zahlen begrenzen
   5. dem Menschen zeigen, was in der Datei steckt, und ihn wählen lassen   6. erst speichern, dann umschalten; geht etwas schief, gilt der alte Stand
   Es gibt nirgends eval; angezeigt wird Text immer über esc() oder textContent, < > & " sind darum erlaubt (Mathe!) und harmlos. */
'use strict';
const GRENZE={datei:6e6,mitBild:46e6,elemente:300000,tiefe:8,fragen:5000,faecher:24,themen:100,name:120,text:4000,falsch:10,tage:4000};

/* ---------- Texte: jede Schrift ist erlaubt, unsichtbare Steuerzeichen nicht ---------- */
/* Steuerzeichen (außer Zeilenumbruch), Umkehrung der Schreibrichtung (zeigt Text anders, als er ist), breitenlose Leerzeichen, BOM, Ankerzeichen, unsichtbare „Tag“-Zeichen, halbe Zeichen.
   Erlaubt bleiben U+200C/D (Persisch, Hindi, Emojis) und U+200E/F, U+061C (Arabisch, Hebräisch) */
const UNSICHTBAR=/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u180E\u200B\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\uFFFE\uFFFF\u{E0000}-\u{E007F}]|\p{Cs}/gu;
function textRein(s){return String(s).replace(/\r\n?|[\u0085\u2028\u2029]/g,'\n').replace(/\t/g,' ').replace(UNSICHTBAR,'').normalize('NFC')/* gleiche Buchstaben, gleiche Bytes */.replace(/(\p{M}{6})\p{M}+/gu,'$1')/* Zeichentürme */}
/* Namen: einzeilig, ohne alles, was zwei verschiedene Namen gleich aussehen lässt. Fächer sind Schlüssel in Tabellen, darum nicht „constructor“ oder „__proto__“ */
function nameRein(s){s=textRein(s).replace(/[\u00AD\u061C\u115F\u1160\u200C-\u200F\u2800\u3164\uFFA0]/g,'').replace(/\s+/g,' ').trim();return s in Object.prototype?s+'_':s}
const kuerzen=(s,n)=>s.length>n?s.slice(0,n-1).replace(/[\uD800-\uDBFF]$/,'')+'…':s;

/* ---------- Datei → Text ---------- */
async function dateiText(f){if(!f.size)throw new Error('Die Datei ist leer.');/* größer nur, wenn im Kopf Bilder angekündigt sind */const max=f.size>GRENZE.datei&&/"mitBildern":/.test(new TextDecoder().decode(await f.slice(0,600).arrayBuffer()))?GRENZE.mitBild:GRENZE.datei;if(f.size>max)throw new Error('Die Datei ist zu groß ('+Math.round(f.size/1e6)+' MB). Erlaubt sind '+max/1e6+' MB.');
 const b=new Uint8Array(await f.arrayBuffer()),art=b[0]===0xFF&&b[1]===0xFE?'utf-16le':b[0]===0xFE&&b[1]===0xFF?'utf-16be':'utf-8';
 try{return new TextDecoder(art,{fatal:true}).decode(b)}catch(_){throw new Error('Die Datei ist keine Textdatei in UTF-8. Öffne sie in dem Programm, mit dem du sie geschrieben hast, und speichere sie mit der Kodierung UTF-8.')}}
/* einmal darüberlaufen, ohne etwas anzulegen: zu tief verschachtelt oder zu viele Elemente? */
function jsonZaehlen(t){let tiefe=0,n=0,text=false;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);if(text){if(c===92)i++;else if(c===34)text=false;continue}
  if(c===34)text=true;else if(c===123||c===91){n++;if(++tiefe>GRENZE.tiefe)return 'Die Datei ist zu tief verschachtelt.'}else if(c===125||c===93)tiefe--;else if(c===44)n++;if(n>GRENZE.elemente)return 'Die Datei enthält zu viele Einträge.'}return ''}

/* ---------- Prüfen und neu aufbauen ---------- */
const istObjekt=x=>!!x&&typeof x==='object'&&!Array.isArray(x),ganz=(x,min,max)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):min;
const istTag=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&!isNaN(new Date(k+'T12:00:00'));
/* Text oder null; zu Langes wird abgelehnt, nicht heimlich gekürzt */
const feldText=(x,max,rein=textRein)=>{if(x==null)return '';if(typeof x!=='string'||x.length>max*2)return null;const s=rein(x).trim();return s.length>max?null:s};
const feldName=x=>feldText(x,GRENZE.name,nameRein);
function frageRein(q){if(!istObjekt(q))return 'kein Frage-Eintrag';const fach=feldName(q.fach),thema=feldName(q.thema),unter=feldName(q.unter),f=feldText(q.f,GRENZE.text),a=feldText(q.a,GRENZE.text),e=feldText(q.e,GRENZE.text);
 if([fach,thema,unter,f,a,e].includes(null))return 'Text zu lang oder falsche Art';if(!f||!a)return 'Frage oder Antwort fehlt';if(q.x!=null&&!Array.isArray(q.x))return 'falsche Antworten sind keine Liste';
 const x=[];for(const w of (q.x||[]).slice(0,GRENZE.falsch)){const s=feldText(w,GRENZE.text);if(s===null)return 'Text zu lang oder falsche Art';if(s&&s!==a&&!x.includes(s))x.push(s)}
 const o={id:'',fach:fach||'Allgemein',thema:thema||'Allgemein',f,a,x,e:e||''};if(unter)o.unter=unter;if(istBild(q.b))o.b=q.b;return o}
function standRein(q,o,j){o.id=typeof q.id==='string'&&/^[a-z0-9]{1,16}$/.test(q.id)?q.id:'';o.box=ganz(q.box,0,5);o.faellig=ganz(q.faellig,0,j+400*864e5);o.r=ganz(q.r,0,1e6);o.w=ganz(q.w,0,1e6);if(q.zuletzt)o.zuletzt=ganz(q.zuletzt,0,j);if(q.eigen)o.eigen=1;return o}
/* [{n,w,t:[{n,u}]}] oder eine Meldung */
function einteilungRein(F){if(F==null)return [];if(!Array.isArray(F))return 'Die Fächereinteilung ist beschädigt.';if(F.length>GRENZE.faecher)return 'Zu viele Fächer in der Datei ('+F.length+').';const L=[],da=(A,n)=>A.some(x=>(x.n||x)===n);
 for(const f of F){const n=istObjekt(f)&&feldName(f.n);if(!n||da(L,n))continue;const T=Array.isArray(f.t)?f.t:[];if(T.length>GRENZE.themen)return 'Zu viele Themen im Fach „'+kuerzen(n,40)+'“ ('+T.length+').';const k={n,t:[]};if(typeof f.w==='string'&&PLANETFOLGE.includes(f.w))k.w=f.w;L.push(k);
  for(const t of T){const m=istObjekt(t)&&feldName(t.n);if(!m||da(k.t,m))continue;const U=Array.isArray(t.u)?t.u:[];if(U.length>GRENZE.themen)return 'Zu viele Unterthemen bei „'+kuerzen(m,40)+'“ ('+U.length+').';const u=[];for(const x of U){const s=feldName(x);if(s&&!da(u,s))u.push(s)}k.t.push({n:m,u})}}return L}
/* Punkte, Kalender, Belohnungen, Einstellungen: nur Bekanntes in erlaubten Werten */
function spielRein(s,faecher){const o={xp:ganz(s.xp,0,1e7),ziel:[10,20,30,50].includes(s.ziel)?s.ziel:20,ton:s.ton!==false,tage:{},pruef:{},erfolge:{}},E=x=>istObjekt(x)?Object.entries(x).slice(0,GRENZE.tage):[];
 for(const [k,v] of E(s.tage))if(istTag(k)&&ganz(v,0,1e5))o.tage[k]=ganz(v,1,1e5);for(const [f,k] of E(s.pruef)){const n=feldName(f);if(faecher.has(n)&&istTag(k))o.pruef[n]=k}
 const E1=new Set(ERFOLGE.map(e=>e[0]));for(const [k,v] of E(s.erfolge)){if(!istTag(v))continue;if(E1.has(k))o.erfolge[k]=v;else if(k.startsWith('boss:')){const n=feldName(k.slice(5));if(faecher.has(n))o.erfolge['boss:'+n]=v}}
 const log={};for(const [k,T] of E(s.log)){if(!istTag(k)||!istObjekt(T))continue;const t={};for(const [f,z] of Object.entries(T).slice(0,GRENZE.faecher)){const n=feldName(f);if(n&&Array.isArray(z)){const a=ganz(z[0],0,1e5);t[n]=[a,ganz(z[1],0,a)]}}if(Object.keys(t).length)log[k]=t}if(Object.keys(log).length)o.log=log;
 const schiff=feldText(s.schiff,24,nameRein);if(schiff)o.schiff=schiff;
 const buch={};for(const [k] of E(s.logbuch))if(/^[A-Za-z0-9]{1,24}$/.test(k)&&!(k in Object.prototype))buch[k]=1;if(Object.keys(buch).length)o.logbuch=buch;
 if(istObjekt(s.besuch)){const ids=typeof DFRAGEN==='undefined'?{has:x=>typeof x==='string'&&/^\w{1,20}$/.test(x)}:new Set(DFRAGEN.map(q=>q[0]));o.besuch={n:ganz(s.besuch.n,0,1e6),da:(Array.isArray(s.besuch.da)?s.besuch.da:[]).slice(0,1000).filter((x,i,A)=>ids.has(x)&&A.indexOf(x)===i)};if(ids.has(s.besuch.letzt))o.besuch.letzt=s.besuch.letzt}
 if(istObjekt(s.tasten)){const t={};for(const [id] of TASTEN)if(Object.prototype.hasOwnProperty.call(s.tasten,id)&&typeof s.tasten[id]==='string'&&/^((Shift\+)?\p{L})?$/u.test(s.tasten[id]))t[id]=s.tasten[id];if(Object.keys(t).length)o.tasten=t}return o}
/* Text → geprüfter Inhalt. In Häppchen, damit auch ein altes Gerät dabei bedienbar bleibt. Wirft eine Meldung im Klartext */
async function dateiPruefen(text,melde=()=>{}){const z=jsonZaehlen(text);if(z)throw new Error(z);let d;try{d=JSON.parse(text)}catch(_){throw new Error('Die Datei ist beschädigt oder wurde verändert: Der Aufbau stimmt nicht mehr. Es wurde nichts übernommen.')}
 if(!istObjekt(d)||!Array.isArray(d.fragen)&&!Array.isArray(d.faecher))throw new Error('Das ist keine Datei von LearningSpace.');if(d.format!=null&&!(d.format<=1))throw new Error('Die Datei stammt aus einer neueren Version. Hol dir zuerst in den Einstellungen die neue Version.');
 const Q=Array.isArray(d.fragen)?d.fragen:[],j=Date.now();if(Q.length>GRENZE.fragen)throw new Error('Zu viele Fragen in der Datei ('+Q.length+'). Erlaubt sind '+GRENZE.fragen+'.');
 const E=einteilungRein(d.faecher);if(typeof E==='string')throw new Error(E);const fragen=[],ids=new Set(),weg=new Map(),mitStand=istObjekt(d.spiel);
 for(let i=0;i<Q.length;i++){if(i%200===199){melde(i/Q.length);await new Promise(r=>setTimeout(r))}const o=frageRein(Q[i]);if(typeof o==='string'){weg.set(o,(weg.get(o)||0)+1);continue}standRein(Q[i],o,j);if(!o.id)o.id=kennung(o.fach+'|'+o.thema+'|'+o.f);if(ids.has(o.id)){weg.set('doppelt',(weg.get('doppelt')||0)+1);continue}ids.add(o.id);fragen.push(o)}
 /* Einteilung um das ergänzen, was nur in den Fragen steht */const voll=E.map(f=>({n:f.n,t:f.t.map(t=>({n:t.n,u:[...t.u]}))})),F=new Map(voll.map(f=>[f.n,{f,T:new Map(f.t.map(t=>[t.n,t]))}]));
 for(const q of fragen){let f=F.get(q.fach);if(!f){f={f:{n:q.fach,t:[]},T:new Map()};F.set(q.fach,f);voll.push(f.f)}let t=f.T.get(q.thema);if(!t){t={n:q.thema,u:[]};f.T.set(q.thema,t);f.f.t.push(t)}if(q.unter&&!t.u.includes(q.unter))t.u.push(q.unter);if(voll.length>GRENZE.faecher||f.f.t.length>GRENZE.themen||t.u.length>GRENZE.themen)throw new Error('Zu viele Fächer oder Themen in der Datei.')}
 const texte=mitStand?texteRein(d.texte,j):[];const gram=mitStand?gramRein(d.gram,j):{};if(!voll.length&&!texte.length&&!Object.keys(gram).length)throw new Error('In der Datei steht nichts Brauchbares.');
 /* Bilder: hier nur die Form, ausgepackt und neu gezeichnet wird erst beim Übernehmen (bilderHolen) */const bilder=new Map();let ohneBild=0;for(const q of fragen)if(q.b&&!bilder.has(q.b)){const s=istObjekt(d.bilder)&&Object.prototype.hasOwnProperty.call(d.bilder,q.b)?d.bilder[q.b]:null;if(typeof s==='string'&&s.length<BILD.max*1.4&&BILDDATEN.test(s))bilder.set(q.b,s);else{delete q.b;ohneBild++}}
 const vom=ganz(d.vom,0,j),P={vom,bilder,ohneBild,faecher:voll,fragen,weg:[...weg],alles:null,foto:mitStand&&fotoGueltig(d.foto)?d.foto:null};
 if(mitStand){const a=P.alles={v:1,name:feldText(d.name,30,nameRein)||'',fragen,spiel:spielRein(d.spiel,new Set([...voll.map(f=>f.n),...(E.length?[]:FAECHER)])),gesichert:vom||j};if(E.length)a.faecher=E;if(texte.length)a.texte=texte;if(Object.keys(gram).length)a.gram=gram;if(NIVEAU.some(n=>n[0]===d.niveau))a.niveau=d.niveau}return P}

/* ---------- Gespeicherten Stand laden: genauso misstrauisch wie eine Datei ----------
   Den localStorage teilen sich alle Seiten derselben Adresse (github.io), er kann also verändert sein.
   Darum nie das Gelesene übernehmen, sondern aus bekannten Feldern neu aufbauen, Zahlen begrenzen, Unbekanntes weglassen.
   Gibt den sauberen Stand oder null (dann gilt der leere Anfangsstand). Läuft einmal beim Start, darum ohne Häppchen. */
function standLaden(d){if(!istObjekt(d)||!Array.isArray(d.fragen))return null;const j=Date.now();
 const Er=einteilungRein(d.faecher),E=Array.isArray(Er)?Er:[],Q=d.fragen.slice(0,GRENZE.fragen),fragen=[],ids=new Set();
 for(const r of Q){const o=frageRein(r);if(typeof o==='string')continue;standRein(r,o,j);if(!o.id)o.id=kennung(o.fach+'|'+o.thema+'|'+o.f);if(ids.has(o.id))continue;ids.add(o.id);fragen.push(o)}
 const namen=new Set([...E.map(f=>f.n),...fragen.map(q=>q.fach),...(E.length?[]:FAECHER)]);
 const a={v:1,name:feldText(d.name,30,nameRein)||'',fragen,spiel:spielRein(istObjekt(d.spiel)?d.spiel:{},namen)};
 if(d.gesichert!=null)a.gesichert=ganz(d.gesichert,0,j);if(E.length)a.faecher=E;{const t=texteRein(d.texte,j);if(t.length)a.texte=t;const g=gramRein(d.gram,j);if(Object.keys(g).length)a.gram=g}if(NIVEAU.some(n=>n[0]===d.niveau))a.niveau=d.niveau;if(d.erinnert!=null)a.erinnert=ganz(d.erinnert,0,j);
 return a}

/* ---------- Passt es dazu? '' oder Meldung ---------- */
function passtDazu(fragen,faecher=[]){const p=fachPlatz([...faecher.map(f=>f.n),...fragen.map(q=>q.fach)]);if(p.neu.length>p.frei)return 'Mehr als acht Fächer gehen nicht. Neu wären: '+kuerzen(p.neu.join(', '),200)+'. Unter „Fächer bearbeiten“ kannst du Platz schaffen.';
 if(LR.daten.fragen.length+fragen.length>GRENZE.fragen)return 'Zusammen wären das mehr als '+GRENZE.fragen+' Fragen. So viele schafft LearningSpace nicht.';
 const T=new Map(),dazu=(f,t)=>{if(!T.has(f))T.set(f,new Set(themen(f).map(x=>x.n)));T.get(f).add(t)};for(const f of faecher)for(const t of f.t)dazu(f.n,t.n);for(const q of fragen)dazu(q.fach,q.thema);for(const [f,S] of T)if(S.size>GRENZE.themen)return 'Mehr als '+GRENZE.themen+' Themen in „'+kuerzen(f,40)+'“ gehen nicht.';return ''}

/* ---------- Übernehmen: ganz oder gar nicht ---------- */
let VORHER=null;
function uebernahme(tun){const alt=JSON.stringify(LR.daten),foto=FOTO.bild,zurueck=()=>{LR.daten=JSON.parse(alt);speichern();if(FOTO.bild!==foto)fotoSetzen(foto);FB2.auf.clear();FB2.zeige.clear();allesNeu()};
 try{const t=tun();if(!speichern())throw new Error('Auf diesem Gerät ist dafür zu wenig Speicherplatz.');FB2.auf.clear();FB2.zeige.clear();allesNeu();VORHER=zurueck;return t}
 catch(e){zurueck();dlg('<h2>Nicht übernommen</h2><div>'+esc(e.message)+'</div><div class="m">Dein bisheriger Stand ist unverändert.</div><div class="zeile"><button class="haupt" id="dzu">Schließen</button></div>',()=>{$('dzu').onclick=dlgZu});return null}}
function uebernahmeFertig(t){if(!t)return;dlg('<h2>Übernommen</h2><div id="iftext"></div><div class="zeile"><button class="haupt" id="dzu">Fertig</button><button id="ifz">Rückgängig</button></div>',()=>{$('iftext').textContent=t;$('dzu').onclick=()=>{VORHER=null;dlgZu()};$('ifz').onclick=()=>{const z=VORHER;VORHER=null;dlgZu();if(z){z();toast('Wieder wie vorher')}}})}
const zaehl=(n,e,m)=>n+' '+(n===1?e:m);
/* erst die Bilder der Fragen L sichern, dann weiter(Hinweistext); geht das schief, bleibt alles beim Alten */
async function mitBildern(P,L,ersetzt,weiter){if(!L.some(q=>q.b)){weiter('');return}dlg('<h2>Bilder werden geprüft …</h2><div class="balken"><div id="ifbal" style="width:0"></div></div>');const bal=$('ifbal');
 try{const aus=await bilderHolen(P,L,ersetzt,a=>{bal.style.width=Math.round(a*100)+'%'});if(!bal.isConnected)return;/* Dialog geschlossen = abgebrochen */weiter(aus?' '+zaehl(aus,'Bild war','Bilder waren')+' beschädigt und '+(aus===1?'fehlt.':'fehlen.'):'')}
 catch(e){if(bal.isConnected)dlg('<h2>Nicht übernommen</h2><div>'+esc(e.message)+'</div><div class="m">Dein bisheriger Stand ist unverändert.</div><div class="zeile"><button class="haupt" id="dzu">Schließen</button></div>',()=>{$('dzu').onclick=dlgZu})}}
function dlgUebernehmen(P){const nT=P.faecher.reduce((s,f)=>s+f.t.length,0),n=P.fragen.length,s=P.alles&&P.alles.spiel,W=P.weg.reduce((a,w)=>a+w[1],0),mE=passtDazu([],P.faecher),mF=n?passtDazu(P.fragen,P.faecher):'In der Datei sind keine Fragen.';
 const wahl=(k,b,t,u,zu)=>'<button data-i="'+k+'"'+(zu?' disabled':'')+'><b>'+b+'</b><span><span class="t">'+t+'</span><span class="m">'+esc(zu||u)+'</span></span></button>';
 dlg('<h2>Was willst du übernehmen?</h2><div>In der Datei'+(P.vom?' vom '+datumText(P.vom):'')+': '+zaehl(P.faecher.length,'Fach','Fächer')+', '+zaehl(nT,'Thema','Themen')+', '+anzahl(n)+(P.bilder.size?' mit '+zaehl(P.bilder.size,'Bild','Bildern'):'')+(P.alles&&P.alles.texte?', '+zaehl(P.alles.texte.length,'lateinischer Text','lateinische Texte'):'')+(s?', Lernstand mit '+zaehl(s.xp,'Punkt','Punkten')+' und '+zaehl(Object.keys(s.erfolge).length,'Erfolg','Erfolgen'):', kein Lernstand')+'.</div><div class="m" id="ifaecher"></div>'+
  (W?'<div class="hwarn">'+zaehl(W,'Eintrag ist','Einträge sind')+' nicht in Ordnung und '+(W===1?'wird':'werden')+' ausgelassen: '+P.weg.map(([g,z])=>esc(g)+' ('+z+')').join(', ')+'.</div>':'')+(P.ohneBild?'<div class="hwarn">'+zaehl(P.ohneBild,'Bild fehlt oder ist','Bilder fehlen oder sind')+' beschädigt. Die Fragen dazu kommen ohne Bild.</div>':'')+
  '<div class="wgross">'+wahl('faecher','1','Nur die Einteilung','Fächer und Themen kommen zu deinen dazu. Fragen und Lernstand bleiben, wie sie sind.',mE)+wahl('fragen','2','Einteilung und Fragen','Neue Fragen kommen ungeübt dazu. Was du schon hast, bleibt mit deinem Lernstand unverändert.',mF)+
  wahl('alles','3','Alles','Ersetzt deinen ganzen Stand: Fächer, Fragen, lateinische Texte, Lernstand, Belohnungen und Einstellungen.',P.alles?'':'Die Datei enthält keinen Lernstand.')+'</div><div class="zeile"><button id="dzu">Abbrechen</button></div>',()=>{
  $('ifaecher').textContent=kuerzen(P.faecher.map(f=>f.n).join(', '),300);$('dzu').onclick=dlgZu;$('dlgk').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const k=b.dataset.i;
   if(k==='alles'){const los=()=>mitBildern(P,P.fragen,true,aus=>uebernahmeFertig(uebernahme(()=>{LR.daten=P.alles;if(P.foto)fotoSetzen(P.foto);return 'Dein Stand kommt jetzt aus der Datei: '+anzahl(n)+', '+zaehl(s.xp,'Punkt','Punkte')+'.'+aus})));
    if(LR.daten.fragen.length||pAnzahl())dlg('<h2>Sicher?</h2><div>Dein jetziger Stand mit '+anzahl(LR.daten.fragen.length)+(pAnzahl()?', '+zaehl(pAnzahl(),'lateinischen Text','lateinischen Texten'):'')+' und '+zaehl(spiel().xp,'Punkt','Punkten')+' wird ersetzt.</div><div class="zeile"><button class="haupt" id="dja">Ersetzen</button><button id="dnein">Zurück</button></div>',()=>{$('dja').onclick=los;$('dnein').onclick=()=>dlgUebernehmen(P)});else los();return}
   const da=new Set(LR.daten.fragen.flatMap(q=>[q.id,kennung(q.fach+'|'+q.thema+'|'+q.f)]));mitBildern(P,k==='fragen'?P.fragen.filter(q=>!da.has(kennung(q.fach+'|'+q.thema+'|'+q.f))):[],false,aus=>uebernahmeFertig(uebernahme(()=>{vorlageNehmen({f:P.faecher},!!LR.daten.faecher);const r=k==='fragen'?uebernehmen(P.fragen,true):null;return r?(r.neu===1?'1 neue Frage ist':r.neu+' neue Fragen sind')+' dabei.'+(n-r.neu?' '+zaehl(n-r.neu,'Frage hattest','Fragen hattest')+' du schon.':'')+aus:'Die Einteilung ist jetzt in „Meine Fächer“.'})))})})}
/* Datei öffnen, egal über welchen Knopf; erkannt wird am Inhalt, nicht am Namen. sonst(text): Fragen im Textformat */
async function dateiOeffnen(f,sonst){try{const t=(await dateiText(f)).replace(/^\uFEFF/,'');if(/^\s*[{[]/.test(t)){dlg('<h2>Datei wird geprüft …</h2><div class="balken"><div id="ifbal" style="width:0"></div></div>');const P=await dateiPruefen(t,a=>{if($('ifbal'))$('ifbal').style.width=Math.round(a*100)+'%'});if(!$('ifbal'))return;dlgUebernehmen(P)}
  else{const L=pultPaket(t);if(L.texte.length)dlgPaket(L);else if(lesen(t).fragen.length)sonst(t);else throw new Error('In dieser Datei sind weder Fragen noch eine Sicherung.')}}
 catch(e){dlg('<h2>Das geht nicht</h2><div id="iftext"></div><div class="m">Dein Lernstand ist unverändert.</div><div class="zeile"><button class="haupt" id="dzu">Schließen</button></div>',()=>{$('iftext').textContent=e.message;$('dzu').onclick=dlgZu})}}

/* ---------- Speichern als Datei ---------- */
const UMFANG={alles:['Sicherung','Alles: Lernstand, Belohnungen, Fragen, Fächer'],fragen:['Fragen','Fächer und Fragen, ohne Lernstand'],faecher:['Faecher','Nur die Fächereinteilung']};
/* fragen und faecher sind zum Weitergeben: ohne Namen, Punkte, Prüfungstermine und Foto */
/* L: nur diese Fragen (samt ihren Fächern und Themen). bilder: {Schlüssel: data-URL} aus bilderFuerDatei, sonst kommen die Fragen ohne Bild in die Datei */
function dateiInhalt(art,foto,bilder,L){const B=bilder||{},nB=art==='faecher'?0:Object.keys(B).length,ohne=q=>{if(!q.b||Object.prototype.hasOwnProperty.call(B,q.b))return q;const {b,...r}=q;return r},kopf={LearningSpace:UMFANG[art][1]+'. Stand '+datumText(Date.now())+'. Laden: Meine Fächer, Daten, Datei laden. Bitte nicht verändern.',format:1,art,vom:Date.now(),...(nB?{mitBildern:nB}:{})},ende=nB?{bilder:B}:{};
 if(art==='alles'){const d={...LR.daten,fragen:LR.daten.fragen.map(ohne)};delete d.gesichert;delete d.erinnert;return JSON.stringify({...kopf,...d,...(foto?{foto}:{}),...ende},null,1)}
 const Q=L||LR.daten.fragen,hat=(f,t,u)=>!L||L.some(q=>q.fach===f&&(t==null||q.thema===t)&&(u==null||q.unter===u)),F=faecherListe().filter(({fach})=>hat(fach)).map(({fach})=>({n:fach,t:themen(fach).filter(t=>hat(fach,t.n)).map(t=>({n:t.n,u:t.u.map(u=>u.n).filter(u=>hat(fach,t.n,u))}))}));return JSON.stringify({...kopf,faecher:F,...(art==='fragen'?{fragen:Q.map(ohne).map(q=>({fach:q.fach,thema:q.thema,...(q.unter?{unter:q.unter}:{}),f:q.f,a:q.a,x:q.x,e:q.e,...(q.b?{b:q.b}:{})}))}:{}),...ende},null,1)}

/* ---------- Niveau für den Auftrag an den Chatbot: [Kennung, Anzeige, Wortlaut, Art der Prüfung, Zusatz] ---------- */
const NIVEAU=[
 ['k4','Grundschule','die Grundschule (Klasse 3/4)','Klassenarbeit','Kurze Sätze, einfache Wörter, eine Sache pro Frage.'],
 ['k6','Klasse 5/6','die Schule (Klasse 5/6)','Klassenarbeit','Einfache Sprache, Fachwörter kurz erklären.'],
 ['k8','Klasse 7/8','die Schule (Klasse 7/8)','Klassenarbeit',''],
 ['k10','Klasse 9/10','die Schule (Klasse 9/10)','Klassenarbeit',''],
 ['ober','Oberstufe','die gymnasiale Oberstufe (Niveau Abitur, Matura)','Klausur','Auch Fragen, bei denen man Zusammenhänge erklären oder etwas anwenden muss.'],
 ['beruf','Ausbildung','die Berufsausbildung (Berufsschule und Abschlussprüfung)','Prüfung','Praxisnah, mit den Fachbegriffen des Berufs.'],
 ['uni1','Studium, Grundlagen','das Studium (erste Semester)','Klausur','Korrekte Fachbegriffe, nur gesichertes Lehrbuchwissen.'],
 ['uni2','Studium, Examen','das Studium (fortgeschritten, Examensniveau)','Examensprüfung','Korrekte Fachbegriffe, nur gesichertes Lehrbuchwissen, auch Anwendung und Fallbeispiele.']];
const niveau=()=>NIVEAU.find(n=>n[0]===LR.daten.niveau)||NIVEAU[3],studium=()=>/^uni/.test(niveau()[0]);
const niveauWahl=id=>'<select id="'+id+'" aria-label="Niveau der Fragen">'+NIVEAU.map(n=>'<option value="'+n[0]+'"'+(n===niveau()?' selected':'')+'>'+n[1]+'</option>').join('')+'</select>';
