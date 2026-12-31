/* LearningSpace – Themenwelten: Auswahl beim ersten Start, danach startet die zuletzt gewählte, Wechsel in den Einstellungen.
   Der Lernkern (lernraum.html, fragen.js, faecher.js, einlesen.js, pult.js …) ist für alle Welten gleich, der Lernstand gemeinsam. Geladen werden nur die Dateien der gewählten Welt.
   Eine Welt stellt dem Lernkern bereit: WELT (fach, gewaehlt, kristalle, inseln, ladezeit), K, HA, HB, SITZ, CREW, GRAFIK, TAKTE, weltBauen, weltStarten, konsolenMalen, reise, flieg, heim, unterwegs, sitzDann,
   kristallSetzen, feier, bossZeigen/-Weg/-Treffer/-Lacht/-Besiegt, sparsamWahl. Vorbild für eine schlanke Welt: hoehlewelt.js. Hier nur fertige Welten eintragen. */
'use strict';
/* spaeter (freiwillig, steht vor 'vor'): holt die Welt selbst nach dem Start. vor: vor dem Lernkern, nach: danach, in dieser Reihenfolge. tools/lernraum_dateien.py liest diese Listen für Web-Fassung und ZIP: Schreibweise so lassen */
const WELTEN={
 schiff:{name:'Raumschiff',text:'Deine Fächer sind Planeten. Du fliegst mit Warp von einem zum nächsten.',bild:'welt-schiff.webp',
  vor:'stoffe.js babylon.js sterne4d.js',
  nach:'raum.js cockpit.js sitz.js crew.js drohnenfragen.js drohne.js foto.js kalender.js duell.js tasten.js planeten.js gegner.js himmel.js flug.js system.js planetnah.js mission.js sonden.js stationen.js vorbei.js huygens.js umlauf.js welt.js'},
 hoehle:{name:'Die Höhle',text:'Ein Labor tief im Fels. Deine Fächer leuchten auf der Schirmwand und wachsen als Kristalle in der Grotte.',bild:'welt-hoehle.webp',
  spaeter:'grottedaten.js nischedaten.js eingangdaten.js',
  vor:'babylon.js filmkurve.js',
  nach:'hoehledaten.js hoehle.js grotte.js nische.js eingang.js hoehlewelt.js foto.js kalender.js duell.js tasten.js'},
 labor:{name:'Labor am Ende der Zeit',text:'Eine Halle vor einem schwarzen Loch. Je mehr du kannst, desto mehr Zeitfäden leuchten.',bild:'welt-labor.webp',
  vor:'babylon.js filmkurve.js',
  nach:'labordaten.js labor.js laborwelt.js foto.js kalender.js duell.js tasten.js'},
 villa:{name:'Römische Villa',text:'Säulenhalle, Bibliothek und Atrium über dem Golf von Neapel. Deine Fächer wachsen als Mosaike, Stein für Stein.',bild:'welt-villa.webp',
  spaeter:'villaneu.js villasturm.js',
  vor:'golfbilder.js',
  nach:'villawelt.js foto.js kalender.js duell.js tasten.js'}};
const WELTKEY='lernraum_welt',gibtWelt=k=>typeof k==='string'&&Object.hasOwn(WELTEN,k);
/* ?welt=… geht vor (Tests, Verweise) und wird nicht gemerkt. Wer LearningSpace schon vor den Themenwelten benutzt hat, bleibt ungefragt im Raumschiff. '' = noch nicht gewählt */
const WELTWAHL=(()=>{const u=new URLSearchParams(location.search).get('welt');if(gibtWelt(u))return u;
 try{const k=localStorage.getItem(WELTKEY);if(gibtWelt(k))return k;return localStorage.getItem('lernraum_v1')||localStorage.getItem('lernraum_grafik')?'schiff':''}catch(_){return ''}})();
if(WELTWAHL)document.body.classList.add('w-'+WELTWAHL);
/* Text je Welt; ohne eigenen Text nimmt das Labor den der Höhle, die Villa den des Labors */
const jeWelt=(schiff,hoehle='',labor=hoehle,villa=labor)=>({hoehle,labor,villa})[WELTWAHL]??schiff;
/* beim Einlesen der Seite, damit die Reihenfolge fest bleibt; WELTFEHLER = nicht geladene Dateien */
const WELTFEHLER=[];
function weltSkripte(teil){if(WELTWAHL)document.write(WELTEN[WELTWAHL][teil].split(' ').map(d=>'<script src="'+d+'" onerror="WELTFEHLER.push(this.src)"><\/script>').join(''))}
function weltSetzen(k){let ok=false;try{localStorage.setItem(WELTKEY,k);ok=localStorage.getItem(WELTKEY)===k}catch(_){}
 /* ohne Browserspeicher steht die Wahl nur in der Adresse */const u=new URL(location.href);u.searchParams.delete('welt');if(!ok)u.searchParams.set('welt',k);
 if(u.href===location.href)location.reload();else location.replace(u.href)}
/* Auswahl: beim ersten Start ohne Ausweg, in den Einstellungen mit „Zurück“ */
function dlgWelten(){const erst=!WELTWAHL;
 dlg('<h2>'+(erst?'Wo willst du lernen?':'Welt wechseln')+'</h2><div>'+(erst?'Such dir deine Welt aus. Du kannst später jederzeit wechseln: Einstellungen → Welt.':'Fragen, Punkte und Lernstand bleiben gleich. LearningSpace startet dafür kurz neu.')+'</div><div class="welten">'+
  Object.entries(WELTEN).map(([k,w])=>'<button data-w="'+k+'"'+(k===WELTWAHL?' class="an" aria-current="true"':'')+'><img src="'+w.bild+'" alt="" width="640" height="360"><span class="t">'+w.name+(k===WELTWAHL?' <span class="hier">hier bist du</span>':'')+'</span><span class="m">'+w.text+'</span></button>').join('')+'</div>'+(erst?'':'<div class="zeile"><button id="dzu">Zurück</button></div>'),()=>{
  $('dlgk').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{if(b.dataset.w===WELTWAHL){dlgZu();return}$('dlgk').querySelectorAll('[data-w]').forEach(x=>x.disabled=true);b.classList.add('an');weltSetzen(b.dataset.w)});
  if($('dzu'))$('dzu').onclick=dlgEinstellungen})}
/* Web-Fassung: Dateien einer Welt, die nicht jeder braucht, holt erst der Besuch dieser Welt in den Speicher für ohne Internet (sw.js, WELTDATEIEN) */
function weltVorrat(){if(!WEB||!('serviceWorker' in navigator)||!window.caches)return;const S=navigator.serviceWorker,W=WELTEN[WELTWAHL],D=(W.vor+' '+W.nach+(W.spaeter?' '+W.spaeter:'')).split(' ');
 S.ready.then(()=>{const los=async()=>{if(!S.controller){setTimeout(los,1000);return}for(const d of D)if(!await caches.match(new URL(d,location.href).href))await fetch(d)};return los()}).catch(()=>{})}
/* Dateien der Welt fehlen (ohne Internet noch nie geladen, unvollständiger Ordner): nicht vor schwarzem Bild stehen lassen */
function weltFehlt(grund){$('start').hidden=true;const andere=Object.keys(WELTEN).filter(k=>k!==WELTWAHL);
 dlg('<h2>'+WELTEN[WELTWAHL].name+' lässt sich gerade nicht laden</h2><div>'+(grund?esc(grund):WEB?'Beim ersten Mal braucht diese Welt eine Internetverbindung.':'Im Ordner von LearningSpace fehlen Dateien.')+' Dein Lernstand ist sicher gespeichert.</div><div class="zeile"><button class="haupt" id="dja">Noch einmal versuchen</button>'+andere.map(k=>'<button data-w="'+k+'">Zu: '+WELTEN[k].name+'</button>').join('')+'</div>',()=>{
  $('dja').onclick=()=>location.reload();$('dlgk').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>weltSetzen(b.dataset.w))})}
/* Helligkeit der 3D-Ansicht, je Welt gemerkt: 1 = normal. weltHell(f) liefert jede Welt */
const hellWert=()=>{try{const f=+localStorage.getItem('lernraum_hell_'+WELTWAHL);return f>=.6&&f<=2.2?f:1}catch(_){return 1}};
function hellSetzen(f){f=Math.max(.6,Math.min(2.2,+f||1));try{localStorage.setItem('lernraum_hell_'+WELTWAHL,f)}catch(_){}weltHell(f)}
