/* LearningSpace – Bilder in Fragen. In der Frage steht nur ein Schlüssel (q.b), das Bild selbst liegt verkleinert in einem eigenen Speicher des Browsers (IndexedDB), weil localStorage nur rund 5 MB fasst.
   Schlüssel = b + Prüfsumme des Inhalts + _ + Größe in KB: gleiche Bilder liegen nur einmal da, und die Gesamtgröße ist ohne Lesen bekannt.
   Jedes Bild wird neu gezeichnet (JPEG): Standort und andere Angaben aus der Kamera fallen weg, fremde Bytes ebenso. Erlaubt sind JPEG, PNG und WebP, kein SVG; die Maße werden aus dem Dateikopf gelesen, bevor der Browser das Bild auspackt.
   Geladen wird ein Bild erst, wenn seine Frage dran ist. Gelöscht wird beim Start (bilderAufraeumen), damit „Rückgängig“ das Bild noch findet. */
'use strict';
const BILD={kante:1000,ziel:250e3,max:400e3,gesamt:28e6,wahl:40e6,punkte:1.1e8,fremd:2000,db:null,urls:new Map()},BILDTYP={jpeg:1,png:1,webp:1};
const istBild=k=>typeof k==='string'&&/^b[0-9a-f]{28}_\d{1,3}$/.test(k),bildKB=k=>+k.split('_')[1];
const bilderVon=(L=LR.daten.fragen)=>[...new Set(L.map(q=>q.b).filter(Boolean))],bilderGroesse=K=>K.reduce((s,k)=>s+bildKB(k)*1000,0);

/* ---------- Speicher ---------- */
function bildDb(){return BILD.db||(BILD.db=new Promise((gut,nein)=>{const r=indexedDB.open('learningspace-bilder',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>{const d=r.result;d.onversionchange=d.onclose=()=>{BILD.db=null;try{d.close()}catch(_){}};gut(d)};r.onerror=()=>nein(r.error);r.onblocked=()=>nein(new Error('Speicher belegt'))}).catch(e=>{BILD.db=null;throw e}))}
/* tun(store) → Anfrage; fertig erst, wenn alles wirklich geschrieben ist */
async function bildTun(art,tun){const d=await bildDb();return new Promise((gut,nein)=>{const t=d.transaction('b',art),r=tun(t.objectStore('b'));t.oncomplete=()=>gut(r&&r.result);t.onerror=t.onabort=()=>nein(t.error||new Error('Speicher voll'))})}
async function bildLesen(k){const x=istBild(k)&&await bildTun('readonly',s=>s.get(k));return x&&x.d instanceof ArrayBuffer?x.d:null}
async function bildSpeichern(k,d){await bildTun('readwrite',s=>s.put({d,zeit:Date.now()},k));/* der Browser soll bei Platzmangel nicht von selbst löschen */try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(_){}}
/* nicht mehr gebrauchte Bilder löschen; jüngere als einen Tag bleiben (Rückgängig, zweites Fenster). Ohne Fragen lieber nichts tun: dann konnte vielleicht nur der Stand nicht gelesen werden */
async function bilderAufraeumen(alter=864e5){if(!LR.daten.fragen.length||VORHER)return;const da=new Set([...bilderVon(),...FR.weg.map(w=>w.q.b)]),alt=Date.now()-alter;try{await bildTun('readwrite',s=>{const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(!da.has(c.key)&&!(c.value&&c.value.zeit>alt))c.delete();c.continue()}})}catch(_){}}
function bilderLeeren(){for(const u of BILD.urls.values())URL.revokeObjectURL(u);BILD.urls.clear();return bildTun('readwrite',s=>s.clear()).catch(()=>{})}

/* ---------- Prüfen und neu zeichnen ---------- */
/* Art und Maße aus den ersten Bytes, ohne das Bild auszupacken; null = kein erlaubtes Bild */
function bildMasse(u){const v=new DataView(u.buffer,u.byteOffset,u.byteLength),n=u.length,w=(i,s)=>i+s.length<=n&&[...s].every((c,k)=>u[i+k]===c.charCodeAt(0));try{
 if(u[0]===0x89&&w(1,'PNG\r\n\x1a\n')&&w(12,'IHDR'))return {art:'png',b:v.getUint32(16),h:v.getUint32(20)};
 if(w(0,'RIFF')&&w(8,'WEBP')){if(w(12,'VP8X'))return {art:'webp',b:1+(u[24]|u[25]<<8|u[26]<<16),h:1+(u[27]|u[28]<<8|u[29]<<16)};if(w(12,'VP8L')){const x=v.getUint32(21,true);return {art:'webp',b:1+(x&0x3fff),h:1+(x>>>14&0x3fff)}}if(w(12,'VP8 '))return {art:'webp',b:v.getUint16(26,true)&0x3fff,h:v.getUint16(28,true)&0x3fff};return null}
 if(u[0]===0xff&&u[1]===0xd8){let i=2;while(i+9<n){if(u[i]!==0xff)return null;const m=u[i+1];if(m===0xff){i++;continue}if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return {art:'jpeg',b:v.getUint16(i+7),h:v.getUint16(i+5)};if(m===0xd9||m===0xda)return null;if(m===1||m>=0xd0&&m<=0xd7){i+=2;continue}i+=2+v.getUint16(i+2)}}}catch(_){}return null}
/* zwei unabhängige Prüfsummen zu je 53 Bit; ohne crypto.subtle, das nicht überall beim Öffnen per Doppelklick da ist */
function bildSchluessel(d){const u=new Uint8Array(d),teil=s=>{let a=0xdeadbeef^s,b=0x41c6ce57^s;for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],2654435761);b=Math.imul(b^u[i],1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return ((b>>>0)%2097152*4294967296+(a>>>0)).toString(16).padStart(14,'0')};return 'b'+teil(7)+teil(1301)+'_'+Math.max(1,Math.ceil(u.length/1000))}
/* Bytes → {k,d}: höchstens 1000 Bildpunkte, weißer Grund statt Durchsicht */
async function bildNeu(d,fremd){const u=new Uint8Array(d),m=bildMasse(u);if(!m||!BILDTYP[m.art])throw new Error('Das ist kein Bild, das LearningSpace öffnen kann. Nimm JPG, PNG oder WebP.');
 if(!m.b||!m.h||m.b*m.h>BILD.punkte||fremd&&Math.max(m.b,m.h)>BILD.fremd)throw new Error('Das Bild ist zu groß ('+m.b+' × '+m.h+' Bildpunkte).');
 const url=URL.createObjectURL(new Blob([d],{type:'image/'+m.art}));try{const i=new Image();i.src=url;/* decode statt onload: meldet auch abgeschnittene Bilder */try{await i.decode()}catch(_){throw new Error('Das Bild ist beschädigt.')}
  const c=document.createElement('canvas'),x=c.getContext('2d'),B=i.naturalWidth,H=i.naturalHeight;let a=null;for(const [kante,g] of [[BILD.kante,.85],[BILD.kante,.7],[BILD.kante,.5],[BILD.kante*.7,.5]]){const s=Math.min(1,kante/Math.max(B,H)),b=Math.max(1,Math.round(B*s)),h=Math.max(1,Math.round(H*s));if(c.width!==b||c.height!==h||!a){c.width=b;c.height=h;x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,b,h);x.drawImage(i,0,0,b,h)}
   a=await new Promise(r=>c.toBlob(r,'image/jpeg',g));if(!a)throw new Error('Das Bild ließ sich nicht verkleinern.');if(a.size<=BILD.ziel)break}
  c.width=c.height=0;if(a.size>BILD.max)throw new Error('Das Bild ist zu groß.');const e=await a.arrayBuffer();return {k:bildSchluessel(e),d:e}}finally{URL.revokeObjectURL(url)}}
async function bildAusDatei(f){if(f.size>BILD.wahl)throw new Error('Die Bilddatei ist zu groß ('+Math.round(f.size/1e6)+' MB).');return bildNeu(await f.arrayBuffer())}
const VOLL='Alle Bilder zusammen sind zu groß. Erlaubt sind '+BILD.gesamt/1e6+' MB, sonst passt die Sicherung nicht mehr in eine Datei.';

/* ---------- Anzeigen ---------- */
/* Adresse für <img>; die letzten sechs bleiben, ältere werden freigegeben */
async function bildUrl(k){const U=BILD.urls;let u=U.get(k);if(u){U.delete(k);U.set(k,u);return u}const d=await bildLesen(k).catch(()=>null);if(!d)return null;if(U.has(k))return U.get(k);u=URL.createObjectURL(new Blob([d],{type:'image/jpeg'}));U.set(k,u);while(U.size>6){const [a,w]=U.entries().next().value;U.delete(a);URL.revokeObjectURL(w)}return u}
/* Feld el füllen; die Höhe steht vorher fest, damit beim Laden nichts verrutscht. k leer = Feld weg */
function bildZeigen(el,k){el.dataset.k=k||'';el.hidden=!k;el.innerHTML='';if(!k)return;bildUrl(k).then(u=>{if(el.dataset.k!==k||!el.isConnected)return;if(!u){el.innerHTML='<div class="m">Das Bild zu dieser Frage fehlt auf diesem Gerät.</div>';return}
  const b=document.createElement('button'),i=new Image();b.type='button';b.title='Bild vergrößern';b.setAttribute('aria-label','Bild zur Frage vergrößern');i.alt='Bild zur Frage';i.draggable=false;i.src=u;b.append(i);b.onclick=()=>{b.blur();bildGross(k)};el.append(b)})}
function bildGross(k){bildUrl(k).then(u=>{if(!u||$('bgross'))return;const g=document.createElement('div'),i=new Image();g.id='bgross';g.setAttribute('role','dialog');g.setAttribute('aria-label','Bild, zum Schließen '+pcOder('klicken','tippen'));i.alt='Bild zur Frage';i.src=u;g.append(i);g.onclick=bildKlein;document.body.append(g)})}
function bildKlein(){const g=$('bgross');if(g)g.remove()}
/* großes Bild offen: jede Taste schließt nur das Bild. Muss vor den Tasten der anderen Teile angemeldet sein */
addEventListener('keydown',e=>{if(!$('bgross')||e.ctrlKey||e.altKey||e.metaKey||/^(Shift|Control|Alt|Meta|AltGraph)$/.test(e.key))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)bildKlein()},true);

/* ---------- Bild an einer Frage ändern (Dialog „Frage ändern“) ---------- */
/* liefert {k(): Schlüssel oder '', sichern(): schreibt ein neues Bild}; gespeichert wird erst mit „Speichern“ */
const bildFeldHtml='<div class="ff" id="ebild">Bild <span class="m">(kann leer bleiben)</span><div id="ebz"></div><div class="zeile"><button type="button" id="ebwahl">Bild hinzufügen</button><button type="button" id="ebweg" hidden>Bild entfernen</button><input type="file" id="ebfile" accept="image/jpeg,image/png,image/webp" hidden></div><div class="m" id="ebm" role="status"></div></div>';
function bildFeldAn(alt){let k=alt||'',neu=null,lauf=0,url=null;const feld=$('ebild'),frei=()=>{if(url){URL.revokeObjectURL(url);url=null}};
 const zeig=t=>{const z=$('ebz');frei();$('ebwahl').textContent=k?'Anderes Bild':'Bild hinzufügen';$('ebweg').hidden=!k;$('ebm').textContent=t||(k?'':pcOder('Datei aussuchen oder ein kopiertes Bild mit Strg+V einfügen.','Aus deinen Fotos oder direkt mit der Kamera.'));
  if(neu){url=URL.createObjectURL(new Blob([neu.d],{type:'image/jpeg'}));z.dataset.k='';z.hidden=false;z.innerHTML='';const i=new Image();i.alt='Neues Bild';i.onload=frei;i.src=url;z.append(i)}else bildZeigen(z,k)};
 const nimm=async f=>{const n=++lauf;$('ebm').textContent='Bild wird verkleinert …';try{const b=await bildAusDatei(f);if(n!==lauf||!feld.isConnected)return;neu=b;k=b.k;zeig('Verkleinert auf '+bildKB(k)+' KB.')}catch(e){if(n===lauf&&feld.isConnected)$('ebm').textContent=e.message}};
 $('ebwahl').onclick=()=>$('ebfile').click();$('ebfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)nimm(f)};$('ebweg').onclick=()=>{lauf++;neu=null;k='';zeig()};
 $('dlgk').onpaste=e=>{if(!feld.isConnected){$('dlgk').onpaste=null;return}const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();nimm(f)}};zeig();
 return {k:()=>k,async sichern(q){if(!neu)return;if(bilderGroesse([...new Set([...bilderVon(LR.daten.fragen.filter(x=>x!==q)),k])])>BILD.gesamt)throw new Error(VOLL);try{await bildSpeichern(neu.k,neu.d)}catch(_){throw new Error('Das Bild ließ sich nicht speichern. Vielleicht ist der Speicher voll oder der Browser läuft im privaten Modus.')}}}}

/* ---------- In Dateien ---------- */
const BILDDATEN=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/;
function zuBase64(d){const u=new Uint8Array(d);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
function ausBase64(s){const t=atob(s.slice(s.indexOf(',')+1)),u=new Uint8Array(t.length);for(let i=0;i<u.length;i++)u[i]=t.charCodeAt(i);return u.buffer}
/* {Schlüssel: data-URL} für die Datei; fehlende Bilder bleiben weg */
async function bilderFuerDatei(L){const o={};for(const k of bilderVon(L)){const d=await bildLesen(k).catch(()=>null);if(d)o[k]='data:image/jpeg;base64,'+zuBase64(d)}return o}
/* Bilder einer geprüften Datei für die Fragen L in den Speicher holen, erst danach wird übernommen. Was hier schon liegt, wird nicht neu gezeichnet. Kaputte Bilder: die Frage kommt ohne Bild. Gibt die Zahl der ausgelassenen zurück */
async function bilderHolen(P,L,ersetzt,melde=()=>{}){const K=bilderVon(L),neu=new Map();let aus=0,n=0;if(K.length)await bildDb().catch(()=>{throw new Error('Dieser Browser kann hier keine Bilder speichern (vielleicht privater Modus).')});
 let summe=0;const da=new Set(ersetzt?[]:bilderVon());summe=bilderGroesse([...da]);const zaehlt=k=>{if(!da.has(k)){da.add(k);summe+=bildKB(k)*1000}if(summe>BILD.gesamt)throw new Error(VOLL)};
 for(const k of K){melde(n++/K.length);if(await bildLesen(k).catch(()=>null)){zaehlt(k);neu.set(k,k);continue}let b=null;try{b=await bildNeu(ausBase64(P.bilder.get(k)),true)}catch(_){aus++;continue}zaehlt(b.k);try{await bildSpeichern(b.k,b.d)}catch(_){throw new Error('Für die Bilder ist auf diesem Gerät zu wenig Platz.')}neu.set(k,b.k)}
 for(const q of L)if(q.b){if(neu.has(q.b))q.b=neu.get(q.b);else delete q.b}return aus}
