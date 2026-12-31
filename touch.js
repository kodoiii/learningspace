/* LearningSpace – Bedienung mit den Fingern (iPad, Tablet) und Web-Fassung (Home-Bildschirm, ohne Internet).
   TOUCH ist nur auf Geräten ohne Maus wahr (oder zum Testen ?touch=1); am PC bleibt alles, wie es ist. Zwei-Finger-Zoom und Antippen: welt.js */
'use strict';
const APFEL=/iPad|iPhone/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;   /* das iPad gibt sich als Mac aus */
const TOUCH=/[?&]touch=1/.test(location.search)||APFEL||matchMedia('(hover:none) and (pointer:coarse)').matches;
/* Safari vor iOS 16 kennt roundRect nicht: Raumschiff und Höhle starteten dort nicht. Radien wie im Original: Zahl oder [oben links, oben rechts, unten rechts, unten links] */
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,b,h,r=0){const R=Array.isArray(r)?r:[r],[a,c=a,d=a,e=c]=R,k=Math.min(1,b/Math.max(a+c,d+e,1e-9),h/Math.max(a+e,c+d,1e-9)),[p,q,s,t]=[a,c,d,e].map(v=>v*k);
 this.moveTo(x+p,y);this.lineTo(x+b-q,y);this.arcTo(x+b,y,x+b,y+q,q);this.lineTo(x+b,y+h-s);this.arcTo(x+b,y+h,x+b-s,y+h,s);this.lineTo(x+t,y+h);this.arcTo(x,y+h,x,y+h-t,t);this.lineTo(x,y+p);this.arcTo(x,y,x+p,y,p);this.closePath();this.moveTo(x,y)};
const WEB=!!document.querySelector('meta[name="lernraum-web"]');
const ALSAPP=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
/* Großer Bildschirm am PC: Texte, Karten und Knöpfe wachsen mit dem Fenster (bis 1280 × 800 unverändert, höchstens 2,4-fach). Die 3D-Szene bleibt unberührt */
function groesseAnpassen(){const z=TOUCH?1:Math.max(1,Math.min(innerWidth/1280,innerHeight/800,2.4));document.documentElement.style.setProperty('--zo',z.toFixed(3))}
groesseAnpassen();addEventListener('resize',groesseAnpassen);
/* Text für PC oder Finger */
const pcOder=(pc,finger)=>TOUCH?finger:pc;
/* Eingabefeld: am Tablet nicht von selbst die Bildschirmtastatur öffnen, sie verdeckt den halben Dialog */
const fokus=i=>{if(!TOUCH)i.focus()};
/* Fenster im Hintergrund? (auf dem iPad ist hasFocus nicht verlässlich) */
const istDa=()=>TOUCH?!document.hidden:document.hasFocus();
/* Datei teilen statt herunterladen („In Dateien sichern“, AirDrop); false = geht hier nicht */
function teilen(name,text,typ,sonst,gut){if(!TOUCH||!navigator.canShare)return false;try{const f=new File([text],name,{type:typ.split(';')[0]});if(!navigator.canShare({files:[f]}))return false;navigator.share({files:[f]}).then(()=>{if(gut)gut()},e=>{if(e.name!=='AbortError')sonst()});return true}catch(_){return false}}
/* Knopf „Einfügen“: liest die Zwischenablage (das iPad fragt kurz mit „Einsetzen“ nach) */
const einKnopf=()=>TOUCH&&navigator.clipboard&&navigator.clipboard.readText?'<div class="zeile" style="margin-top:10px"><button id="wein2">Einfügen</button><span class="m" id="wein2m"></span></div>':'';
function einKnopfAn(ein){const b=document.getElementById('wein2');if(b)b.onclick=()=>navigator.clipboard.readText().then(t=>{if(!t.trim()){document.getElementById('wein2m').textContent='Die Zwischenablage ist leer.';return}ein.value=t;ein.dispatchEvent(new Event('input'));document.getElementById('wein2m').textContent='✓ eingefügt'},()=>{document.getElementById('wein2m').textContent='Ging nicht: Feld lange antippen, dann „Einsetzen“.'})}

/* Ton auf iPhone/iPad: als „Wiedergabe“ anmelden, sonst schweigt er, solange der Stummschalter an der Seite an ist. Ton in der App aus: keine Anmeldung */
function tonFrei(){try{const an=spiel().ton,s=navigator.audioSession;if(s){const w=an?'playback':'auto';if(s.type!==w)s.type=w}if(!an){if(AC&&AC.state==='running')AC.suspend().catch(()=>{});return}
 if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume().then(()=>brumm(),()=>{})}catch(_){}}

if(TOUCH){document.body.classList.add('touch');
 for(const n of ['gesturestart','gesturechange'])addEventListener(n,e=>e.preventDefault(),{passive:false});   /* Safari soll nicht die ganze Seite vergrößern */
 addEventListener('contextmenu',e=>{if(e.target.id==='c')e.preventDefault()});
 /* Safari gibt Töne erst nach einem Fingertipp frei, auch nach Anrufen oder App-Wechsel */
 for(const n of ['pointerup','touchend','click'])addEventListener(n,tonFrei,{capture:true,passive:true});
 /* App verlassen: Tonausgabe anhalten, damit Musik anderer Apps nicht blockiert bleibt */
 document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend().catch(()=>{});else if(spiel().ton)AC.resume().catch(()=>{})});
 /* Dialog bleibt über der Bildschirmtastatur */
 const v=window.visualViewport;if(v){const s=document.documentElement.style,an=()=>{s.setProperty('--sh',v.height+'px');s.setProperty('--so',v.offsetTop+'px')};v.addEventListener('resize',an);v.addEventListener('scroll',an);an()}
 addEventListener('focusout',()=>setTimeout(()=>{if(!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))scrollTo(0,0)},80));
 /* iPadOS nimmt Seiten im Hintergrund manchmal die Grafik weg: neu starten, der Lernstand ist gespeichert. Nicht in Schleife */
 document.getElementById('c').addEventListener('webglcontextlost',()=>{let alt=0;try{alt=+sessionStorage.getItem('lernraum_neu')||0;sessionStorage.setItem('lernraum_neu',Date.now())}catch(_){}
  if(Date.now()-alt<60000){toast('Zu wenig Speicher: andere Apps schließen oder Grafik auf „einfach“ stellen',true);return}
  const neu=()=>{if(!document.hidden)location.reload()};document.addEventListener('visibilitychange',neu);setTimeout(neu,300)})}

/* ---------- Web-Fassung ---------- */
const NEU={da:false,sofort:false};
/* wird gerufen, sobald das Startbild steht (welt.js), damit die großen Dateien den Start nicht bremsen */
function webSpeicher(){if(!WEB)return;if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
 if('serviceWorker' in navigator){const S=navigator.serviceWorker,erst=!S.controller;let da=!erst;
  /* neue Version ist da: gleich beim Start oder auf Knopfdruck umschalten, sonst beim nächsten Öffnen oder Zurückkehren; nie mitten im Lernen */
  S.addEventListener('controllerchange',()=>{if(!da){da=true;return}if(NEU.sofort||performance.now()<15000){location.reload();return}NEU.da=true;toast('Neue Version geladen, sie startet beim nächsten Öffnen')});
  S.register('sw.js',{updateViaCache:'none'}).then(r=>{document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(NEU.da&&!LR.runde&&document.getElementById('dlg').hidden)location.reload();else r.update().catch(()=>{})});
   if(erst)S.ready.then(()=>{const los=()=>{if(document.getElementById('start')||!document.getElementById('dlg').hidden)setTimeout(los,1000);else toast('Läuft jetzt auch ohne Internet')};los()})}).catch(()=>{})}}
/* Knopf in den Einstellungen: neue Version suchen, laden und gleich starten. Der Lernstand ist gespeichert */
async function neueVersion(m){const sag=t=>{m.textContent=t};try{sag('Suche …');if(NEU.da){location.reload();return}const r=await navigator.serviceWorker.getRegistration();if(!r){sag('Hier nicht möglich.');return}
  NEU.sofort=true;try{await r.update()}catch(_){NEU.sofort=false;sag('Keine Verbindung zum Internet.');return}
  const n=r.installing||r.waiting;if(!n){NEU.sofort=false;sag('Du hast schon die neueste Version.');return}
  sag('Neue Version wird geladen, dann startet sie …');n.addEventListener('statechange',()=>{if(n.state==='redundant'){NEU.sofort=false;sag('Laden abgebrochen, bitte noch einmal.')}})}catch(_){NEU.sofort=false;sag('Das hat nicht geklappt.')}}
/* Hinweis vor dem ersten Start: Lernstand von Safari und vom Home-Bildschirm sind getrennt, darum zuerst das Symbol anlegen */
function dlgHome(dann){let schon=false;try{schon=!!localStorage.getItem('lernraum_home')}catch(_){}
 if(!WEB||!APFEL||ALSAPP||schon){dann();return}
 dlg('<h2>Zuerst auf den Home-Bildschirm</h2><div>So startet LearningSpace wie eine App, im ganzen Bild und auch ohne Internet:</div><ol class="wliste"><li>In Safari auf <b>Teilen</b> tippen (Kästchen mit Pfeil nach oben).</li><li><b>„Zum Home-Bildschirm“</b> wählen und bestätigen.</li><li>LearningSpace ab jetzt immer über dieses <b>Symbol</b> öffnen.</li></ol><div class="m">Bitte gleich am Anfang: Dein Lernstand liegt beim Symbol und in Safari getrennt.</div><div class="zeile"><button id="dhw">Hier im Browser weitermachen</button></div>',()=>{document.getElementById('dhw').onclick=()=>{try{localStorage.setItem('lernraum_home','1')}catch(_){}dlgZu();dann()}})}
