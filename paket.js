/* LearningSpace – 1. Lernpaket über einen Link: …/learningspace/#paket=NAME.SCHLÜSSEL   2. Grafikkarte erkennen.
   Das Paket (Textdatei mit lateinischen Texten und Fragen, Format wie beim Laden einer Datei) liegt verschlüsselt als paket/NAME.bin neben der Seite (AES-256-GCM, gebaut mit tools/lernraum-paket.js).
   Lesen kann es nur, wer den ganzen Link hat: Der Teil nach # verlässt den Browser nicht. So liegen Schulbuchtexte nie offen im Netz.
   Der Link lässt sich beliebig oft öffnen: Bekanntes bleibt mit Lernstand, Texte werden aufgefrischt, neue Fragen kommen dazu. */
'use strict';
const PAKETKEY='lernraum_paket',PAKETFORM=/^([a-z0-9-]{1,40})\.([A-Za-z0-9_-]{43})$/;
/* gleich beim Öffnen merken und aus der Adresszeile nehmen; bleibt gemerkt über die Wahl der Welt (lädt neu) und ohne Internet bis zum nächsten Start */
let PAKETOFFEN='';(()=>{const m=/^#paket=(.+)$/.exec(location.hash);if(m&&PAKETFORM.test(m[1]))PAKETOFFEN=m[1];
 try{if(PAKETOFFEN)localStorage.setItem(PAKETKEY,PAKETOFFEN);else PAKETOFFEN=localStorage.getItem(PAKETKEY)||'';if(m&&localStorage.getItem(PAKETKEY)===PAKETOFFEN)history.replaceState(null,'',location.pathname+location.search)}catch(_){}
 /* Link in einem schon offenen Fenster eingesetzt */addEventListener('hashchange',()=>{if(/^#paket=/.test(location.hash))location.reload()})})();
const paketWeg=()=>{PAKETOFFEN='';try{localStorage.removeItem(PAKETKEY)}catch(_){}};
async function paketHolen(){const m=PAKETFORM.exec(PAKETOFFEN);if(!m){if(PAKETOFFEN)paketWeg();return}
 let text;try{const r=await fetch('paket/'+m[1]+'.bin',{cache:'no-cache'});if(r.status===404){paketWeg();toast('Das Lernpaket zu diesem Link gibt es nicht mehr.',true);return}if(!r.ok)throw 0;const b=new Uint8Array(await r.arrayBuffer());
  try{const roh=Uint8Array.from(atob(m[2].replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0)),k=await crypto.subtle.importKey('raw',roh,'AES-GCM',false,['decrypt']);text=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)))}
  catch(_){paketWeg();toast('Der Link zum Lernpaket ist unvollständig. Kopiere ihn noch einmal ganz.',true);return}}
 catch(_){toast('Das Lernpaket braucht Internet. Es kommt beim nächsten Start.',true);return}
 const P=pultPaket(text),F=lesen(P.rest).fragen,da=new Set(pTexte().map(t=>t.titel));let neu=0;
 const t=uebernahme(()=>{for(const e of [...P.texte].reverse()){if(!da.has(e.titel))neu++;if(!pultAufnehmen(e))throw new Error('Auf dem Lesepult ist kein Platz mehr. Entferne zuerst alte Texte.')}const r=F.length?uebernehmen(F,true):{neu:0};return {q:r.neu}});VORHER=null;if(!t)return;paketWeg();if(P.texte.length)paketPult();
 toast(neu||t.q?'Neu für dich: '+[neu?zaehl(neu,'lateinischer Text','lateinische Texte'):'',t.q?zaehl(t.q,'Frage','Fragen'):''].filter(Boolean).join(' und '):'Dein Lernpaket ist auf dem neuesten Stand.')}

/* Der Link führt gleich ans Lesepult, sobald die Welt steht und Name und Schiff eingetragen sind. Startet der Nutzer vorher selbst eine Runde, bleibt es dabei */
function paketPult(){const u=setInterval(()=>{if(LR.runde||PULT.an){clearInterval(u);return}if(!tHoch||!LR.daten.name||schiffFehlt()||!$('dlg').hidden||unterwegs()||CREW.an)return;clearInterval(u);pultAuf()},300)}

/* Grafikkarte, wie der Browser sie nennt. art: ohne = Browser rechnet ohne Grafikkarte, schwach = im Prozessor eingebaut oder alt, gut = eigene Karte, '' = unbekannt */
function chipArt(name){return !name?'':/swiftshader|llvmpipe|basic render|software/i.test(name)?'ohne':/nvidia|geforce|quadro/i.test(name)?/\b(MX ?\d+|GTX? ?[4-8]\d\d M?|GT ?\d+)/i.test(name)?'schwach':'gut':/\b(RX|Radeon Pro|Arc\(TM\) [AB]\d|Apple)\b/i.test(name)?'gut':/intel|radeon|amd|adreno|qualcomm/i.test(name)?'schwach':''}
let CHIP=null;function chip(){if(CHIP)return CHIP;let n='';try{const g=document.createElement('canvas').getContext('webgl',{powerPreference:'high-performance'});if(g){const e=g.getExtension('WEBGL_debug_renderer_info');n=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)||'');const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext()}}catch(_){}
 const m=/^ANGLE \([^,]*, ?(.*?)(?: ?\(0x[0-9a-f]+\))?(?: Direct3D.*|,.*)?\)$/i.exec(n);return CHIP={name:(m?m[1]:n).slice(0,80),art:chipArt(n)}}
/* Stufe beim allerersten Start am PC, danach gilt die Wahl des Nutzers */
const chipStufe=()=>({ohne:0,schwach:1})[chip().art]??2;
const chipText=()=>{const c=chip();return c.name?'Grafikkarte im Browser: '+c.name+'. '+({ohne:'Der Browser benutzt gerade keine Grafikkarte. Schalte in seinen Einstellungen unter „System“ die Grafikbeschleunigung ein und starte ihn neu.',schwach:'Hat dein PC noch eine stärkere? Dann stell in Windows ein: Einstellungen → System → Bildschirm → Grafik → dein Browser → „Hohe Leistung“. Sonst passen „mittel“ oder „einfach“ am besten.',gut:'Damit läuft alles.'}[c.art]||'')+(typeof GOLF==='object'&&GOLF.grund?' Aussicht am Lesepult zuletzt abgebrochen: '+GOLF.grund+'.':''):''};
