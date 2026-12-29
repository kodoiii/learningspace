/* LearningSpace – Lesepult: einen lateinischen Text lesen statt Fragen beantworten.
   Je Satz: Lesen (Hilfe in Stufen: Grundform, Form, Bedeutung) → Satzbau (Prädikat, Subjekt, Objekte, was gehört zusammen) → eigene Übersetzung und Vergleich.
   Danach Üben, nur was gefehlt hat, und nach einigen Tagen Wiederlesen ohne Hilfen. Die Formen rechnet latein.js nach.
   Texte kommen über den Chatbot (Foto der Buchseite), Format in pultAuftrag, gelesen von pultLesen. Sie liegen in LR.daten.texte, gelten beim Laden als fremd (texteRein) und kommen nie in Dateien zum Weitergeben, nur in die eigene Sicherung.
   Solange das Pult offen ist, steht die 3D-Szene still (takt in welt.js). */
'use strict';
const PULT={an:false,t:null,s:0,phase:0,wort:-1,seite:'regal'},PGRENZE={texte:60,saetze:60,woerter:60,satz:1500,feld:200},WIEDER=[2,5,12,30];
const ROLLEN={P:['Prädikat','#a3372b'],S:['Subjekt','#1f5f8b'],A:['Akkusativobjekt','#2f7a4a'],D:['Dativobjekt','#8a5a12'],T:['gehört zu','#7a4a8f'],X:['','#6b5c48']};
const pTexte=()=>LR.daten.texte=LR.daten.texte||[];
const pFach=()=>{const o=faecherListe().find(o=>fachNorm(o.fach)==='latein');return o?o.fach:'Latein'};
/* Wörter eines Satzes mit den Zeichen davor und danach */
function pWoerter(l){const W=[],re=/\p{L}[\p{L}\p{M}]*/gu;let m,ende=0;while(m=re.exec(l)){W.push({vor:l.slice(ende,m.index),w:m[0]});ende=m.index+m[0].length}return {W,rest:l.slice(ende)}}
const pWort=(s,i)=>{const [g,f,b,r]=(s.w[i]||'').split('|');return s.w[i]?{g:g||'',f:f||'',b:b||'',r:r||''}:null};
const pSetz=(str,i,z)=>str.slice(0,i)+z+str.slice(i+1);
/* Rolle: {k, zu: Nummer des Bezugsworts oder -1} */
function pRolle(s,W,i){const o=pWort(s,i);if(!o||!o.r)return {k:'X',zu:-1};const r=o.r.toLowerCase(),m=o.r.match(/\bzu\s+[„"“]?([\p{L}\p{M}]+)/u);
 if(m){const z=latNorm(m[1]);let best=-1;W.forEach((x,j)=>{if(j!==i&&latNorm(x.w)===z&&(best<0||Math.abs(j-i)<Math.abs(best-i)))best=j});if(best>=0&&!/^(pr[äa]dikat|subjekt)\b/.test(r))return {k:'T',zu:best}}
 return {k:/^pr[äa]dikat(?!s)/.test(r)?'P':/^subjekt/.test(r)?'S':/^(akkusativ-?|direktes )objekt/.test(r)?'A':/^(dativ-?|indirektes )objekt/.test(r)?'D':'X',zu:-1}}
const pHat=(o,n)=>o&&(n===2?latKasus(o.f)||/\b[123]\s*\.?\s*p/i.test(o.f):o.b);

/* ---------- Gespeichertes prüfen ---------- */
function texteRein(T,j=Date.now()){const L=[];if(!Array.isArray(T))return L;const ids=new Set();
 for(const t of T.slice(0,PGRENZE.texte)){if(!istObjekt(t)||!Array.isArray(t.s))continue;const titel=feldText(t.titel,GRENZE.name,nameRein);if(!titel)continue;let id=typeof t.id==='string'&&/^[a-z0-9]{1,16}$/.test(t.id)?t.id:kennung(titel);if(ids.has(id))continue;ids.add(id);
  const o={id,titel,s:[],m:ganz(t.m,0,1000),wieder:ganz(t.wieder,0,j+400*864e5),hilfen:(Array.isArray(t.hilfen)?t.hilfen:[]).slice(-50).map(x=>ganz(x,0,1e4))};
  for(const s of t.s.slice(0,PGRENZE.saetze)){if(!istObjekt(s))continue;const l=feldText(s.l,PGRENZE.satz),u=feldText(s.u,PGRENZE.satz*2);if(!l||u===null)continue;const n=pWoerter(l).W.length;if(!n||n>PGRENZE.woerter)continue;
   const w=[];for(let i=0;i<n;i++){const x=Array.isArray(s.w)?feldText(s.w[i],PGRENZE.feld*4+3,q=>textRein(q).replace(/\n/g,' ')):'';w.push(x&&x.split('|').length===4?x:'')}
   const T2=[];for(const p of (Array.isArray(s.t)?s.t:[]).slice(0,20)){if(!Array.isArray(p))continue;const a=feldText(p[0],PGRENZE.satz),b=feldText(p[1],PGRENZE.satz);if(a&&b)T2.push([a,b])}
   const zf=(x,re)=>typeof x==='string'&&x.length===n&&re.test(x)?x:'0'.repeat(n);o.s.push({l,u,t:T2,w,z:ganz(s.z,0,3),e:feldText(s.e,PGRENZE.satz*2)||'',h:zf(s.h,/^[0-3]*$/),p:zf(s.p,/^[01]*$/)})}
  if(o.s.length)L.push(o)}return L}

/* ---------- Antwort des Chatbots lesen ---------- */
function pultLesen(text){const Z=textRein(String(text).slice(0,GRENZE.datei)).split('\n'),erg={titel:'',s:[],warn:[]};let s=null,ohne=0;
 const sauber=x=>x.replace(/\|/g,' ').replace(/\s+/g,' ').trim(),fertig=()=>{if(!s)return;const {W}=pWoerter(s.l);if(!W.length||W.length>PGRENZE.woerter||s.l.length>PGRENZE.satz){erg.warn.push('Ein Satz ist zu lang oder leer: „'+kuerzen(s.l,50)+'“');s=null;return}
  /* Wortzeilen den Wörtern zuordnen: der Reihe nach, sonst die nächste freie gleiche Stelle */const w=W.map(()=>'');let p=0;for(const [k,...f] of s.roh){const n=latNorm(k);let i=W.findIndex((x,j)=>j>=p&&!w[j]&&latNorm(x.w)===n);if(i<0)i=W.findIndex((x,j)=>!w[j]&&latNorm(x.w)===n);if(i<0)continue;w[i]=[0,1,2,3].map(q=>kuerzen(sauber(f[q]||''),PGRENZE.feld)).join('|');p=i+1}
  const l=W.filter((x,i)=>!w[i]).map(x=>x.w);if(l.length){ohne+=l.length;erg.warn.push('Ohne Erklärung: '+kuerzen(l.join(', '),80)+' (Satz '+(erg.s.length+1)+')')}if(!s.u)erg.warn.push('Satz '+(erg.s.length+1)+' hat keine Übersetzung');
  W.forEach((x,i)=>{const o=w[i].split('|');if(!w[i])return;const q=latPruefe(x.w,o[0],o[1]);if(q&&!q.ok)erg.warn.push({wort:x.w,g:o[0],f:o[1],m:q.moeglich,satz:erg.s.length+1})});
  if(erg.s.length<PGRENZE.saetze)erg.s.push({l:s.l,u:s.u,t:s.t.slice(0,20),w,z:0,e:'',h:'0'.repeat(w.length),p:'0'.repeat(w.length)});s=null};
 for(let z of Z){z=z.replace(/\*\*|__/g,'').replace(/^\s*>\s?/,'').replace(/^\s*[-*•]\s+/,'').trim();if(!z||/^```/.test(z))continue;
  let m=z.match(/^#{1,6}\s*(.+)$/);if(m){if(!erg.titel)erg.titel=kuerzen(nameRein(m[1].replace(/^latein(isch)?\s*[:–-]\s*/i,'')),GRENZE.name);continue}
  m=z.match(/^(?:\d+[.)]\s*)?(satz|s|übersetzung|ü|ue|teil|t|wort|w)\s?\d{0,3}\s*[:：]\s*(.*)$/i);if(!m)continue;const k=m[1].toLowerCase()[0],x=m[2].trim();
  if(k==='s'){fertig();s={l:x.replace(/\s+/g,' '),u:'',t:[],roh:[]}}else if(!s)continue;else if(k==='ü'||k==='u')s.u=kuerzen(x,PGRENZE.satz*2);else if(k==='t'){const i=x.indexOf('=');if(i>0&&x.slice(i+1).trim())s.t.push([x.slice(0,i).trim(),x.slice(i+1).trim()])}else s.roh.push(x.replace(/^\|/,'').split('|').map(q=>q.trim()))}
 fertig();erg.woerter=erg.s.reduce((n,q)=>n+q.w.length,0);erg.ohne=ohne;return erg}
/* Datei mit mehreren Texten und dazu Fragen: Abschnitte mit einer Zeile „S:“ sind Texte, alles andere geht an lesen() */
function pultPaket(text){const T=[],R=[];for(const b of String(text).slice(0,GRENZE.datei).split(/^(?=\s{0,3}#{1,6}\s)/m)){const e=/^\s*S\s?\d{0,3}\s*[:：]/m.test(b)&&!/^\s*F\s*[:：]/m.test(b)?pultLesen(b):null;if(e&&e.s.length)T.push(e);else R.push(b)}return {texte:T,rest:R.join('')}}
/* Vorschau und Übernahme: kommt dazu, vorhandener Lernstand bleibt; der erste Text der Datei liegt danach vorn */
function dlgPaket(P){const F=lesen(P.rest).fragen,nS=P.texte.reduce((n,e)=>n+e.s.length,0),nW=P.texte.reduce((n,e)=>n+e.warn.length,0);
 dlg('<h2>Lateinische Texte</h2><div>In der Datei: <b>'+zaehl(P.texte.length,'Text','Texte')+'</b> mit '+zaehl(nS,'Satz','Sätzen')+(F.length?' und <b>'+zaehl(F.length,'Frage','Fragen')+'</b>':'')+'. Sie kommen zu deinen dazu, dein Lernstand bleibt.</div><ol class="wliste" id="palist"></ol>'+(nW?'<div class="hwarn">'+zaehl(nW,'Stelle solltest','Stellen solltest')+' du beim Lesen prüfen.</div>':'')+'<div class="zeile"><button id="dzu">Abbrechen</button><button class="haupt" id="pago">Übernehmen</button></div>',()=>{
  $('palist').innerHTML=P.texte.slice(0,PGRENZE.texte).map(e=>'<li>'+esc(e.titel||'Ohne Titel')+' <span class="m">'+zaehl(e.s.length,'Satz','Sätze')+'</span></li>').join('');$('dzu').onclick=dlgZu;
  $('pago').onclick=()=>uebernahmeFertig(uebernahme(()=>{for(const e of [...P.texte].reverse())if(!pultAufnehmen(e))throw new Error('Mehr als '+PGRENZE.texte+' Texte gehen nicht. Entferne zuerst alte Texte vom Lesepult.');const r=F.length?uebernehmen(F,true):null;
   return zaehl(P.texte.length,'Text liegt','Texte liegen')+' auf dem Lesepult.'+(r?' '+zaehl(r.neu,'neue Frage ist','neue Fragen sind')+' dabei.':'')}))})}
/* gleicher Titel: neue Sätze anhängen, vorhandene auffrischen, Lernstand bleibt */
function pultAufnehmen(erg,titel){const L=pTexte();titel=nameRein(titel||erg.titel||'Text vom '+datumText(Date.now()));let t=L.find(x=>x.titel===titel);if(!t){if(L.length>=PGRENZE.texte)return null;let id=kennung(titel);while(L.some(x=>x.id===id))id=kennung(id+'+');t={id,titel,s:[],m:0,wieder:0,hilfen:[]};L.unshift(t)}
 for(const s of erg.s){const a=t.s.find(x=>latNorm(x.l)===latNorm(s.l));if(a){a.u=s.u;a.t=s.t;a.w=s.w;a.l=s.l}else if(t.s.length<PGRENZE.saetze)t.s.push({...s})}return t}
function pultAuftrag(W){const N=niveau();return 'Du bist mein Lateinlehrer für '+N[2]+'. Bereite einen lateinischen Text für mein Lernprogramm auf.\n\n'+
 (W.quelle==='foto'?'Der Text steht auf den angehängten Fotos (Buchseite). Nimm nur den lateinischen Lesetext, keine Überschriften, Aufgaben oder Bildtexte. Sind auch Vokabeln oder Erklärungen abgebildet, benutze genau diese Bedeutungen. Kannst du ein Wort nicht sicher lesen, sag es vor dem Codeblock.':'Der Text steht ganz unten.')+' Ändere am lateinischen Wortlaut nichts. Nimm höchstens die ersten 12 Sätze.\n\nDeine Antwort muss GENAU dieses Format haben, alles in einem einzigen Codeblock:\n\n'+
 '# Latein: kurzer Titel\nS: Puella parva in horto flores matri carpit.\nÜ: Das kleine Mädchen pflückt im Garten Blumen für die Mutter.\nT: Puella parva = Das kleine Mädchen\nT: in horto = im Garten\nT: flores matri carpit = pflückt Blumen für die Mutter\nW: Puella | puella, puellae f. | Nominativ Singular | Mädchen | Subjekt\nW: parva | parvus, parva, parvum | Nominativ Singular feminin | klein | Attribut zu Puella\nW: in | in | Präposition mit Ablativ | in | Präposition zu horto\nW: horto | hortus, horti m. | Ablativ Singular | Garten | Adverbiale\nW: flores | flos, floris m. | Akkusativ Plural | Blume | Akkusativobjekt\nW: matri | mater, matris f. | Dativ Singular | Mutter | Dativobjekt\nW: carpit | carpere, carpo, carpsi, carptum | 3. Person Singular Präsens Indikativ Aktiv | pflücken | Prädikat\n\n'+
 'Regeln:\n- S: ein lateinischer Satz. Ü: gute deutsche Übersetzung. T: der Satz in 2 bis 6 Sinnabschnitten, jeweils Latein = Deutsch.\n- W: für JEDES Wort des Satzes eine eigene Zeile, in der Reihenfolge des Textes: Wort im Text | Grundform | Form an dieser Stelle | Bedeutung an dieser Stelle | Aufgabe im Satz.\n- Grundform immer vollständig, nichts abkürzen: Substantive mit ganzem Genitiv und Genus (rex, regis m.), Adjektive mit allen Endungen (omnis, omne), Verben mit Stammformen.\n- Form: genau eine, die im Satz passt, mit den deutschen Fachwörtern. Prüfe jede Endung nach.\n- Bedeutung: in der Grundform, höchstens drei, mit Komma getrennt.\n- Aufgabe im Satz: Prädikat, Subjekt, Akkusativobjekt, Dativobjekt, Adverbiale, Konjunktion. Gehört ein Wort zu einem anderen, schreib „Attribut zu …“, „Genitivattribut zu …“ oder „Präposition zu …“ mit genau dem Wort, wie es im Satz steht.\n- Erklärungen auf Deutsch. Der senkrechte Strich | trennt nur die Felder.\n'+(W.quelle==='text'?'\nMEIN TEXT:\n'+W.text.trim()+'\n':'')}
const pWarnText=w=>typeof w==='string'?w:'Satz '+w.satz+': „'+w.wort+'“ soll '+w.f+' sein, das passt nicht zu „'+w.g+'“'+(w.m.length?'. Möglich wäre '+w.m.join(', '):'');
function pultNeu(W){W=W||{k:'quelle',quelle:'',text:'',antw:''};const geh=k=>{W.k=k;pultNeu(W)},zur={text:'quelle',kopie:W.quelle==='text'?'text':'quelle',chatbot:'kopie',antwort:'chatbot'}[W.k];let h='';
 if(W.k==='quelle')h='<h2>Neuer Text</h2><div>Woher kommt dein lateinischer Text?</div><div class="wgross"><button data-q="foto"><b>I</b><span><span class="t">Foto der Buchseite</span><span class="m">Fotografiere den Lesetext und, wenn es geht, auch die Vokabeln dazu.</span></span></button><button data-q="text"><b>II</b><span><span class="t">Text eintippen oder einfügen</span><span class="m">zum Beispiel aus dem Heft</span></span></button><button data-q="antwort"><b>III</b><span><span class="t">Antwort ist schon da</span><span class="m">Du hast die Antwort des Chatbots schon kopiert.</span></span></button></div>';
 else if(W.k==='text')h='<h2>Dein Text</h2><div>Nur der lateinische Text, höchstens 12 Sätze.</div><textarea id="pwein" placeholder="Ancilla aquam portat. …">'+esc(W.text)+'</textarea>'+einKnopf();
 else if(W.k==='kopie')h='<h2>Dein Auftrag an den Chatbot</h2><div>Der Auftrag bittet den Chatbot, jedes Wort zu erklären. Das Lesepult macht daraus deine Lektion.</div><div class="zeile"><span>Niveau</span>'+niveauWahl('wniv')+'</div><textarea id="pauf" spellcheck="false" aria-label="Auftrag an den Chatbot">'+esc(pultAuftrag(W))+'</textarea>';
 else if(W.k==='chatbot')h='<h2>Ab zum Chatbot</h2><ol class="wliste"><li>Öffne <b>ChatGPT</b> oder einen anderen Chatbot, den du nutzen darfst.</li>'+(W.quelle==='foto'?'<li>Häng deine <b>Fotos</b> an (Büroklammer oder +): Lesetext und Vokabeln.</li>':'')+'<li>'+pcOder('Klick ins Eingabefeld, drück <b>Strg+V</b>','Halt den Finger auf das Eingabefeld, tipp auf <b>„Einsetzen“</b>')+' und schick den Auftrag ab.</li><li>Kopier die fertige Antwort: am grauen Kasten auf <b>„Kopieren“</b>.</li></ol>'+(W.quelle==='foto'?'<div class="m">Lade nur Seiten hoch, bei denen du das darfst, und keine Seiten mit Namen. Der Text bleibt auf diesem Gerät und wird nicht weitergegeben.</div>':'');
 else h='<h2>Antwort einfügen</h2><div>'+pcOder('Klick ins Feld und drück <b>Strg+V</b>.','Tipp auf „Einfügen“ und dann auf „Einsetzen“.')+'</div><textarea id="pwein" placeholder="Hier die Antwort des Chatbots einfügen …">'+esc(W.antw)+'</textarea>'+einKnopf()+'<label class="ff">Titel<input type="text" id="ptitel" maxlength="80" autocomplete="off"></label><div id="pvor"></div>';
 dlg(h+'<div class="zeile"><button id="pzur">'+(zur?'Zurück':'Abbrechen')+'</button>'+(W.k==='quelle'?'':'<button class="haupt" id="pgo">'+({text:'Weiter',kopie:'Auftrag kopieren',chatbot:'Ich habe die Antwort kopiert',antwort:'Aufs Pult legen'})[W.k]+'</button>')+'</div><div class="m" id="pm"></div>',()=>{const go=$('pgo'),ein=$('pwein');$('pzur').onclick=()=>zur?geh(zur):dlgZu();
  if(W.k==='quelle')$('dlgk').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;if(q!=='antwort')W.quelle=q;geh(q==='foto'?'kopie':q)});
  if(W.k==='text'){const f=()=>{W.text=ein.value;go.disabled=!W.text.trim()};f();ein.oninput=f;go.onclick=()=>geh('kopie');einKnopfAn(ein);fokus(ein)}
  if(W.k==='kopie'){const a=$('pauf');$('wniv').onchange=()=>{LR.daten.niveau=$('wniv').value;speichern();a.value=pultAuftrag(W)};go.onclick=()=>{if(go.dataset.w){geh('chatbot');return}kopieren(a.value,ok=>{if(ok)geh('chatbot');else{a.focus();a.select();$('pm').textContent='Automatisch kopieren ging nicht. Der Text ist markiert: '+pcOder('drück Strg+C.','tipp darauf und wähl „Kopieren“.');go.textContent='Weiter';go.dataset.w=1}})}}
  if(W.k==='chatbot')go.onclick=()=>geh('antwort');
  if(W.k==='antwort'){let erg,eigen=false;const ti=$('ptitel'),f=()=>{W.antw=ein.value;erg=pultLesen(ein.value);if(!eigen)ti.value=erg.titel;const n=erg.s.length,F=erg.warn.filter(w=>typeof w!=='string');go.disabled=!n;
    $('pvor').innerHTML=!ein.value.trim()?'':n?'<p><b>'+zaehl(n,'Satz','Sätze')+' mit '+zaehl(erg.woerter,'Wort','Wörtern')+' erkannt.</b></p>'+(erg.warn.length?'<div class="hwarn">Das solltest du prüfen:</div><ul id="pwl"></ul>'+(F.length||erg.ohne?'<button id="pkor">Korrektur für den Chatbot kopieren</button>':''):'<div class="m">Alle Wörter sind erklärt, die nachrechenbaren Formen passen. Bedeutung und Übersetzung kann das Lesepult nicht prüfen.</div>'):'<div class="hwarn">Hier erkenne ich noch keinen Satz. Kopier die ganze Antwort aus dem grauen Kasten.</div>';
    if($('pwl'))$('pwl').innerHTML=erg.warn.slice(0,12).map(w=>'<li>'+esc(pWarnText(w))+'</li>').join('')+(erg.warn.length>12?'<li>und '+(erg.warn.length-12)+' weitere</li>':'');
    if($('pkor'))$('pkor').onclick=()=>kopieren('Bitte prüfe diese Stellen in deiner Antwort. Bestimme die Formen neu und schick mir danach alles noch einmal vollständig im selben Format:\n'+erg.warn.map(w=>'- '+pWarnText(w)).join('\n'),ok=>$('pm').textContent=ok?'✓ Korrektur kopiert. Schick sie dem Chatbot und füg die neue Antwort hier ein.':'Kopieren nicht möglich')};
   f();ein.oninput=f;ti.oninput=()=>{eigen=true};einKnopfAn(ein);fokus(ein);go.onclick=()=>{const alt=JSON.stringify(pTexte()),t=pultAufnehmen(erg,ti.value.trim());if(!t){$('pm').textContent='Mehr als '+PGRENZE.texte+' Texte gehen nicht. Entferne zuerst einen.';return}if(!speichern()){LR.daten.texte=JSON.parse(alt);$('pm').textContent='Dafür ist auf diesem Gerät zu wenig Speicherplatz.';return}dlgZu();pultText(t)}}})}

/* ---------- Öffnen und schließen ---------- */
function pultAuf(){if(PULT.an||LR.runde||!$('dlg').hidden||unterwegs())return;if(CREW.an){toast('Einen Moment, du hast gerade Besuch.');return}pultBauen();PULT.an=true;document.body.classList.add('pult');$('pult').hidden=false;brumm();PULT.seite='regal';PULT.t=null;pMalen();golfAuf()}
function pultZu(){if(!PULT.an)return;golfZu();pMerken();speichern();PULT.an=false;document.body.classList.remove('pult');$('pult').hidden=true;$('puk').innerHTML='';tAlt=performance.now();TAKTE.wach=tAlt+1200;brumm();feldMalen()}
function pultZurueck(){if(PULT.seite==='regal')pultZu();else{pMerken();speichern();if(PULT.seite==='text'||PULT.seite==='wieder'){PULT.seite='regal';PULT.t=null}else PULT.seite='text';pMalen()}}
function pMerken(){const e=$('pueb');if(e&&PULT.t)PULT.t.s[PULT.s].e=textRein(e.value).slice(0,PGRENZE.satz*2)}
function pultText(t){PULT.t=t;PULT.seite='text';const i=t.s.findIndex(s=>s.z<3);PULT.fertig=i<0;pSatz(i<0?0:i)}
function pSatz(i,phase){pMerken();const s=PULT.t.s[i];PULT.s=i;PULT.phase=phase!=null?phase:s.z>=3?3:s.z;PULT.wort=-1;PULT.bau=null;pMalen(true)}
function pMalen(oben){const k=$('puk');golfWach();k.className=PULT.seite;({regal:pRegal,text:pText,ueben:pUeben,wieder:pWieder})[PULT.seite](k);$('puz').textContent=PULT.seite==='regal'?jeWelt('Zum Schiff','Zur Höhle'):PULT.seite==='ueben'?'Zum Text':'Alle Texte';golfKnopf();if(oben){const a=k.querySelector('.pua');if(a)a.scrollTop=0;if(innerWidth<800)k.scrollTop=0}}
const pMosaik=t=>'<div class="pum" title="Jeder Stein ist ein Satz" aria-hidden="true">'+t.s.map(s=>'<i class="z'+s.z+'"></i>').join('')+'</div>';
const pOffen=t=>pAufgaben(t).length;

/* ---------- Regal ---------- */
function pRegal(k){const j=Date.now(),L=pTexte();k.innerHTML='<div class="pub"><h1>Lesepult</h1><p>Hier liest du lateinische Texte, Satz für Satz.</p>'+L.map((t,i)=>{const n=t.s.filter(s=>s.z>=3).length,f=n===t.s.length,d=f&&t.wieder<=j;return '<div class="puc" data-i="'+i+'"><button class="auf"><b>'+esc(t.titel)+'</b><span>'+(f?d?'Zeit zum Wiederlesen':'Gelesen, wieder dran '+tageText(Math.max(1,Math.ceil((t.wieder-j)/864e5))):n+' von '+zaehl(t.s.length,'Satz','Sätzen'))+'</span>'+pMosaik(t)+'</button><button class="weg" aria-label="'+esc(t.titel)+' entfernen" title="Entfernen">✕</button></div>'}).join('')+
  '<div class="puf"><button class="haupt" id="puneu">Neuer Text von einer Buchseite</button>'+(L.some(t=>t.titel==='Brot für alle')?'':'<button id="pubsp">Beispiel: Brot für alle</button>')+'</div></div>';
 k.querySelectorAll('.puc').forEach(c=>{const t=L[+c.dataset.i];c.querySelector('.auf').onclick=()=>{if(t.s.every(s=>s.z>=3)&&t.wieder<=Date.now())pultWieder(t);else pultText(t)};c.querySelector('.weg').onclick=()=>frage('Den Text „'+t.titel+'“ mit deinen Übersetzungen entfernen?','Entfernen',()=>{LR.daten.texte=pTexte().filter(x=>x!==t);speichern();pMalen()})});
 $('puneu').onclick=()=>pultNeu();if($('pubsp'))$('pubsp').onclick=()=>{const t=pultAufnehmen(pultLesen(PULT_BEISPIEL));if(!t){toast('Mehr als '+PGRENZE.texte+' Texte gehen nicht.',true);return}speichern();pultText(t)}}

/* ---------- Text und Satz ---------- */
const pSatzHtml=(s,W,kl)=>W.W.map((x,i)=>esc(x.vor)+'<button class="wo'+(kl?kl(i):'')+'" data-w="'+i+'">'+esc(x.w)+'<small></small></button>').join('')+esc(W.rest);
function pText(k){const t=PULT.t,s=t.s[PULT.s],W=pWoerter(s.l),alle=t.s.every(x=>x.z>=3),nU=pOffen(t),P=['Lesen','Satzbau','Übersetzen'];
 k.innerHTML='<div class="pur"><h1>'+esc(t.titel)+'</h1><p class="put">'+t.s.map((x,i)=>'<span role="button" tabindex="0" class="z'+x.z+(i===PULT.s?' jetzt':'')+'" data-s="'+i+'">'+esc(x.l)+'</span>').join(' ')+'</p>'+pMosaik(t)+'<div class="puf">'+(nU?'<button id="puu"'+(alle?' class="haupt"':'')+'>Üben ('+nU+')</button>':'')+(alle?'<button id="puw">Ohne Hilfe lesen</button>':'')+'</div>'+(alle?'<p class="pui">Alle Sätze sind übersetzt. '+(nU?'Jetzt übst du, was dir gefehlt hat.':'Lies den Text '+(t.wieder>Date.now()?tageText(Math.max(1,Math.ceil((t.wieder-Date.now())/864e5))):'jetzt')+' noch einmal ohne Hilfe.')+'</p>':'')+'</div>'+
  '<div class="pua"><div class="pus">'+P.map((n,i)=>'<button data-p="'+i+'" class="'+(Math.min(PULT.phase,2)===i?'jetzt':s.z>i?'fertig':'')+'">'+n+'</button>').join('')+'</div><div class="pul"><svg aria-hidden="true"></svg>'+pSatzHtml(s,W)+'</div><div id="puh"></div></div>';
 k.querySelectorAll('[data-s]').forEach(b=>{b.onclick=()=>pSatz(+b.dataset.s);b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click()}}});k.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>pSatz(PULT.s,+b.dataset.p));if($('puu'))$('puu').onclick=()=>pultUeben(t);if($('puw'))$('puw').onclick=()=>pultWieder(t);
 const wo=[...k.querySelectorAll('.wo')];wo.forEach((b,i)=>b.onclick=()=>PULT.phase===1?pBauTipp(i):pHilfe(i));
 if(PULT.phase===0)pLesen(s);else if(PULT.phase===1)pBau();else pUebersetzen(s)}
function pFertigBis(n){const s=PULT.t.s[PULT.s];if(s.z<n){s.z=n;speichern();return true}return false}
function pLesen(s){$('puh').innerHTML='<p class="pui">Lies den Satz in Ruhe, am besten laut. '+pcOder('Klick','Tipp')+' auf ein Wort, das du nicht kennst.</p><div id="puw1"></div><div class="puf"><button class="haupt" id="puv">Weiter zum Satzbau</button></div>';$('puv').onclick=()=>{pFertigBis(1);pSatz(PULT.s,1)}}
/* Hilfe in Stufen; nochmal auf dasselbe Wort = eine Stufe weiter */
function pHilfe(i){const s=PULT.t.s[PULT.s],o=pWort(s,i),w=pWoerter(s.l).W[i].w,z=$('puw1');if(!z)return;if(PULT.wort===i)PULT.stufe=Math.min(3,PULT.stufe+1);else{PULT.wort=i;PULT.stufe=1}
 $('puk').querySelectorAll('.wo').forEach((b,k)=>b.classList.toggle('an',k===i));if(!o){z.innerHTML='<div class="puw"><b>'+esc(w)+'</b> Zu diesem Wort fehlt die Erklärung.</div>';return}
 const n=PULT.stufe;if(+s.h[i]<n){s.h=pSetz(s.h,i,n);if(n>1&&(pHat(o,2)||n===3))s.p=pSetz(s.p,i,1);speichern()}
 z.innerHTML='<div class="puw"><b>'+esc(w)+'</b><div>Grundform: '+esc(o.g||w)+'</div>'+(n>1?pFormHtml(w,o):'')+(n>2?'<div>Bedeutung: <strong>'+esc(o.b||'fehlt')+'</strong></div>':'')+(n<3?'<button id="pumehr">'+(n===1?'Form zeigen':'Bedeutung zeigen')+'</button>':'')+'</div>';if($('pumehr'))$('pumehr').onclick=()=>pHilfe(i)}
function pFormHtml(w,o){const q=latPruefe(w,o.g,o.f);if(!o.f)return '';if(q&&!q.ok)return '<div>Form: '+esc(o.f)+'</div><div class="puwarn">Vorsicht, diese Angabe passt nicht zur Endung.'+(q.moeglich.length?' Möglich wäre: '+q.moeglich.join(', ')+'.':'')+' Schau im Buch nach.</div>';
 return (q&&q.moeglich.length>1?'<div>Die Endung kann sein: '+q.moeglich.join(', ')+'.</div>':'')+'<div>In diesem Satz: '+esc(o.f)+'</div>'}

/* ---------- Satzbau ---------- */
function pBauNeu(){const s=PULT.t.s[PULT.s],{W}=pWoerter(s.l),R=W.map((x,i)=>pRolle(s,W,i)),S=[];for(const k of ['P','S','A','D'])R.forEach((r,i)=>{if(r.k===k)S.push({k})});let n=0;R.forEach(r=>{if(r.k==='T'&&n++<5)S.push({k:'T',zu:r.zu})});return {W,R,S,n:0,da:new Set(),falsch:0,meld:'',summe:0}}
function pBau(){const s=PULT.t.s[PULT.s],B=PULT.bau=PULT.bau||pBauNeu(),h=$('puh'),q=B.S[B.n],wo=[...$('puk').querySelectorAll('.wo')];
 const fertig=!q;B.R.forEach((r,i)=>{const o=pWort(s,i),adv=r.k==='X'&&o&&/^adverbial/i.test(o.r),da=B.da.has(i)||fertig&&(r.k!=='X'||adv),b=wo[i];b.className='wo'+(da?' da':'')+(q&&q.k==='T'&&q.zu===i?' ziel':'');b.style.setProperty('--f',ROLLEN[r.k][1]);b.lastChild.textContent=da?r.k==='T'?'zu '+B.W[r.zu].w:ROLLEN[r.k][0]||'Adverbiale':''});pBogen(B,fertig);
 if(!B.S.length){h.innerHTML='<p class="pui">Zu diesem Satz fehlen die Angaben zum Satzbau.</p><div class="puf"><button class="haupt" id="puv">Weiter zur Übersetzung</button></div>'}
 else if(fertig){const neu=pFertigBis(2);if(neu){punkte(5);speichern()}const ohneS=!B.S.some(x=>x.k==='S')&&B.S.some(x=>x.k==='P');h.innerHTML='<p class="pui gut">'+(B.summe?'Der Satz steht.':'Der Satz steht, ohne einen Fehlgriff.')+'</p>'+(ohneS?'<p class="pui">Ein Subjekt steht nicht da: Es steckt in der Endung des Verbs.</p>':'')+'<div class="puf"><button id="punoch">Noch einmal</button><button class="haupt" id="puv">Weiter zur Übersetzung</button></div>';$('punoch').onclick=()=>{PULT.bau=null;pBau()}}
 else{const viele=B.S.filter(x=>x.k===q.k).length,nr=B.S.slice(0,B.n+1).filter(x=>x.k===q.k).length,F={P:'Was geschieht? Such das <b>Prädikat</b>.',S:'Wer oder was? Such das <b>Subjekt</b>.',A:'Wen oder was? Such das <b>Akkusativobjekt</b>.',D:'Wem? Such das <b>Dativobjekt</b>.',T:'Welches Wort gehört zu <b>'+(q.zu>=0?esc(B.W[q.zu].w):'')+'</b>?'}[q.k];
  h.innerHTML='<p class="puq">'+F+(q.k!=='T'&&viele>1?' <span>('+nr+' von '+viele+')</span>':'')+'</p><p class="puwarn" role="status">'+esc(B.meld)+'</p>'+(B.falsch>1?'<div class="puf"><button id="puz2">Zeig es mir</button></div>':'');if($('puz2'))$('puz2').onclick=()=>{const i=B.R.findIndex((r,i)=>pPasst(B,q,i));if(+s.h[i]<2&&pHat(pWort(s,i),2)){s.h=pSetz(s.h,i,2);s.p=pSetz(s.p,i,1);speichern()}pBauTipp(i)}}
 if($('puv'))$('puv').onclick=()=>{pFertigBis(2);pSatz(PULT.s,2)}}
const pPasst=(B,q,i)=>B.R[i].k===q.k&&!B.da.has(i)&&(q.k!=='T'||B.R[i].zu===q.zu);
function pBauTipp(i){const B=PULT.bau,q=B&&B.S[B.n];if(!q)return;if(pPasst(B,q,i)){B.da.add(i);B.n++;B.falsch=0;B.meld='';ton('piep')}
 else if(B.da.has(i))B.meld='„'+B.W[i].w+'“ hast du schon eingeordnet.';
 else{B.falsch++;B.summe++;const o=pWort(PULT.t.s[PULT.s],i),r=B.R[i],w='„'+B.W[i].w+'“';B.meld=q.k==='P'?w+' ist nicht das Prädikat. Such ein Verb mit Personalendung wie -t oder -nt.':q.k==='T'?w+' gehört nicht dazu. Achte auf die Endung und auf die Wörter daneben.':o&&latKasus(o.f)?w+' ist hier '+latName(latKasus(o.f))+'.'+(r.k==='T'?' Es gehört aber zu „'+B.W[r.zu].w+'“.':' Gesucht ist ein '+{S:'Nominativ',A:'Akkusativ',D:'Dativ'}[q.k]+'.'):w+' ist es nicht. Gesucht ist ein '+{S:'Nominativ',A:'Akkusativ',D:'Dativ'}[q.k]+'.'}pBau()}
/* Bögen zwischen Wort und Bezugswort */
function pBogen(B,alle){const l=$('puk').querySelector('.pul'),v=l&&l.querySelector('svg');if(!v)return;const wo=[...l.querySelectorAll('.wo')];v.setAttribute('width',l.clientWidth);v.setAttribute('height',l.scrollHeight);let h='';
 B.R.forEach((r,i)=>{if(r.k!=='T'||!alle&&!B.da.has(i))return;const a=wo[i],b=wo[r.zu],x1=a.offsetLeft+a.offsetWidth/2,x2=b.offsetLeft+b.offsetWidth/2,y1=a.offsetTop+4,y2=b.offsetTop+4,H=Math.min(y1,y2)-10-Math.min(10,Math.abs(x2-x1)*.04);h+='<path d="M'+x1+' '+y1+'C'+x1+' '+H+' '+x2+' '+H+' '+x2+' '+y2+'"/>'});v.innerHTML=h}
addEventListener('resize',()=>{if(PULT.an&&PULT.seite==='text'&&PULT.phase===1&&PULT.bau)pBogen(PULT.bau,PULT.bau.n>=PULT.bau.S.length)});

/* ---------- Übersetzen und vergleichen ---------- */
function pUebersetzen(s){const h=$('puh');if(PULT.phase===3){pVergleich(s);return}
 h.innerHTML='<label class="pui" for="pueb">Deine Übersetzung:</label><textarea id="pueb" maxlength="'+PGRENZE.satz*2+'" spellcheck="false">'+esc(s.e)+'</textarea><div id="puw1"></div><div class="puf"><button class="haupt" id="puv">Vergleichen</button></div>';const e=$('pueb'),f=()=>$('puv').disabled=!e.value.trim();f();e.oninput=f;fokus(e);
 $('puv').onclick=()=>{pMerken();const neu=pFertigBis(3);if(neu){gezaehlt({fach:pFach()},true);punkte(10);const t=PULT.t;if(t.s.every(x=>x.z>=3)&&!t.hilfen.length){t.hilfen.push(t.s.reduce((n,x)=>n+[...x.h].filter(c=>c==='3').length,0));t.wieder=Date.now()+WIEDER[0]*864e5}}speichern();PULT.phase=3;pText($('puk'))}}
/* Nummern der Wörter eines Abschnitts */
function pAbschnitt(W,lat,ab){const L=pWoerter(lat).W.map(x=>latNorm(x.w)),I=[];for(const n of L){let i=W.findIndex((x,j)=>!ab.has(j)&&latNorm(x.w)===n&&(!I.length||j>I[I.length-1]));if(i<0)i=W.findIndex((x,j)=>!ab.has(j)&&latNorm(x.w)===n);if(i>=0){I.push(i);ab.add(i)}}return I}
function pVergleich(s){const h=$('puh'),{W}=pWoerter(s.l),ab=new Set(),T=(s.t.length?s.t:[[s.l,s.u]]).map(([a,b])=>({a,b,I:pAbschnitt(W,a,ab)})),letzter=PULT.s===PULT.t.s.length-1,alle=PULT.t.s.every(x=>x.z>=3);
 h.innerHTML='<div class="puv2"><div><small>Du</small>'+esc(s.e||'–')+'</div><div><small>Muster</small>'+esc(s.u||'fehlt')+'</div></div><p class="pui">Andere Wörter mit demselben Sinn sind auch richtig. Hattest du jeden Abschnitt?</p>'+T.map((t,i)=>'<div class="put2" data-i="'+i+'"><div><b>'+esc(t.a)+'</b><span>'+esc(t.b)+'</span></div><button data-j="1">Hatte ich</button><button data-j="0">Anders</button><div class="puch"></div></div>').join('')+'<div id="puw1"></div><div class="puf"><button id="punoch">Übersetzung ändern</button>'+(alle?'<button class="haupt" id="puend">'+(pOffen(PULT.t)?'Zum Üben':'Alle Texte')+'</button>':'<button class="haupt" id="punx">Nächster Satz</button>')+'</div>';
 h.querySelectorAll('.put2').forEach(d=>{const t=T[+d.dataset.i],c=d.querySelector('.puch');d.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{d.querySelectorAll('[data-j]').forEach(x=>x.classList.toggle('an',x===b));if(b.dataset.j==='1'){c.innerHTML='';return}
   c.innerHTML='Welches Wort hat gefehlt? '+t.I.filter(i=>s.w[i]).map(i=>'<button data-w="'+i+'" class="'+(s.p[i]==='1'?'an':'')+'">'+esc(W[i].w)+'</button>').join(' ');c.querySelectorAll('button').forEach(x=>x.onclick=()=>{const i=+x.dataset.w,an=s.p[i]!=='1';s.p=pSetz(s.p,i,an?1:0);x.classList.toggle('an',an);speichern();if($('puend'))$('puend').textContent=pOffen(PULT.t)?'Zum Üben':'Alle Texte'})})});
 $('punoch').onclick=()=>{PULT.phase=2;pText($('puk'))};if($('punx'))$('punx').onclick=()=>{let i=PULT.s;const t=PULT.t;do i=(i+1)%t.s.length;while(t.s[i].z>=3);pSatz(i)};if($('puend'))$('puend').onclick=()=>{if(pOffen(PULT.t))pultUeben(PULT.t);else pultZurueck()}}

/* ---------- Üben: nur was gefehlt hat, immer im Satz ---------- */
function pAufgaben(t){const L=[],da=new Set();t.s.forEach((s,si)=>{const {W}=pWoerter(s.l);W.forEach((x,i)=>{if(s.p[i]!=='1')return;const o=pWort(s,i);if(!o)return;const h=+s.h[i];
  const dazu=(art,k)=>{if(!da.has(k)){da.add(k);L.push({s:si,i,art})}};if(o.b&&h!==2)dazu('b','b'+o.g+o.b);const q=latPruefe(x.w,o.g,o.f);/* nur Formen, die sich beugen und nicht zweifelhaft sind */if(h>=2&&pHat(o,2)&&o.g&&!(q&&!q.ok))dazu('f','f'+latNorm(x.w)+o.g+o.f)})});return L}
function pultUeben(t){PULT.t=t;PULT.seite='ueben';const L=mischen(pAufgaben(t));PULT.ue={L,n:0,gesamt:L.length,ok:0,falsch:new Set(),nochmal:new Set()};pMalen(true)}
const pSinn=b=>b.toLowerCase().replace(/\([^)]*\)/g,' ').split(/[,;/]/).map(x=>x.replace(/[^\p{L}\s-]/gu,'').replace(/^\s*(der|die|das|ein|eine|sich)\s+/,'').replace(/\s+/g,' ').trim()).filter(Boolean);
function pUeben(k){const U=PULT.ue,t=PULT.t,a=U.L[U.n];if(!a){/* gelernt = keine Aufgabe zu diesem Wort ging beim ersten Mal daneben */k.innerHTML='<div class="pub"><h1>Geübt</h1><p>'+(U.gesamt?U.ok+' von '+U.gesamt+' beim ersten Mal gewusst.':'Hier ist gerade nichts zu üben.')+(U.falsch.size?' Was nicht saß, bleibt für das nächste Mal in der Liste.':'')+'</p><div class="puf">'+(U.falsch.size?'<button id="punoch">Noch einmal</button>':'')+'<button class="haupt" id="puend">Alle Texte</button></div></div>';if($('punoch'))$('punoch').onclick=()=>pultUeben(t);$('puend').onclick=()=>{PULT.seite='regal';PULT.t=null;pMalen()};return}
 const s=t.s[a.s],W=pWoerter(s.l),o=pWort(s,a.i),w=W.W[a.i].w;
 k.innerHTML='<div class="pub"><small>Üben · noch '+(U.L.length-U.n)+'</small><p class="puls">'+W.W.map((x,i)=>esc(x.vor)+(i===a.i?a.art==='f'?'<b class="lue">______</b>':'<b>'+esc(x.w)+'</b>':esc(x.w))).join('')+esc(W.rest)+'</p><p class="puq">'+(a.art==='f'?'<b>'+esc(o.g)+'</b> ('+esc(o.b)+')<br>Setz ein: '+esc(o.f):'Was bedeutet <b>'+esc(w)+'</b> hier?')+'</p><input type="text" id="puein" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Antwort"><div id="pur1" role="status"></div><div class="puf"><button id="punix">Weiß ich nicht</button><button class="haupt" id="puok">Prüfen</button></div></div>';
 const e=$('puein');fokus(e);let fertig=false;
 const werten=(ok,text)=>{fertig=true;const id=a.s+'.'+a.i,erst=!a.nochmal;if(erst){gezaehlt({fach:pFach()},ok);if(ok){U.ok++;punkte(10)}}if(!ok){U.falsch.add(id);U.L.push({...a,nochmal:1})}else if(!U.falsch.has(id)&&!U.L.some((x,n)=>n>U.n&&x.s===a.s&&x.i===a.i)){/* alle gleichen Stellen im Text gelten als gelernt */t.s.forEach(q=>q.w.forEach((z,i)=>{const p=pWort(q,i);if(q.p[i]==='1'&&p&&p.g===o.g&&p.b===o.b&&(p.f===o.f||q.h[i]!=='2'&&q.h[i]!=='3'))q.p=pSetz(q.p,i,0)}))}
  ton(ok?'ok':'nok');erfolgePruefen();speichern();e.disabled=true;$('pur1').innerHTML='<p class="'+(ok?'gut':'puwarn')+'">'+text+'</p>';$('punix').hidden=true;$('puok').textContent='Weiter';$('puok').focus()};
 const pruef=()=>{if(fertig){U.n++;pMalen(true);return}const v=e.value.trim();if(!v)return;
  if(a.art==='f'){const n=latNorm(v),q=latPruefe(v,o.g,o.f),kas=latKasus(o.f),ok=n===latNorm(w)||!!(kas&&q&&q.ok&&!pStreng(w,o,n));werten(ok,ok?'Richtig: '+esc(w):'Richtig ist <b>'+esc(w)+'</b>.'+(kas&&q&&q.moeglich.length?' „'+esc(v)+'“ wäre '+q.moeglich.join(' oder ')+'.':''));return}
  const A=pSinn(v),B=pSinn(o.b);if(A.length&&A.every(x=>B.includes(x))){werten(true,'Richtig: '+esc(o.b));return}
  /* andere Wortwahl kann stimmen, das entscheidet der Schüler */e.disabled=true;$('pur1').innerHTML='<p class="pui">Im Text steht dafür: <b>'+esc(o.b)+'</b>. Meint deine Antwort dasselbe?</p><div class="puf"><button id="puja">Ja, dasselbe</button><button id="punein">Nein</button></div>';$('punix').hidden=true;$('puok').hidden=true;const f=ok=>{$('puok').hidden=false;werten(ok,ok?'Gut.':'Merk dir: '+esc(w)+' = '+esc(o.b))};$('puja').onclick=()=>f(true);$('punein').onclick=()=>f(false)};
 $('puok').onclick=pruef;$('punix').onclick=()=>werten(false,'Richtig ist <b>'+esc(a.art==='f'?w:o.b)+'</b>.');e.onkeydown=x=>{if(x.key==='Enter'){x.preventDefault();x.stopPropagation();if(!x.repeat)pruef()}}}
/* Adjektive: magnis und magno sind beide Ablativ, aber nicht dasselbe. Nur echte Nebenformen desselben Substantivs gelten */
const pStreng=(w,o,n)=>!/[\s,][mfn]\.?(\s|$)/.test(o.g)||n===latNorm(w);

/* ---------- Wiederlesen: ganzer Text ohne Hilfen ---------- */
function pultWieder(t){PULT.t=t;PULT.seite='wieder';PULT.wi={hilf:new Set(),satz:new Set()};pMalen(true)}
function pWieder(k){const t=PULT.t,V=PULT.wi;k.innerHTML='<div class="pub"><h1>'+esc(t.titel)+'</h1><p class="pui">Lies den ganzen Text, ohne zu übersetzen. Fehlt dir ein Wort, '+pcOder('klick','tipp')+' darauf.</p><div class="puls gross">'+t.s.map((s,i)=>'<span data-s="'+i+'">'+pSatzHtml(s,pWoerter(s.l))+'</span>').join(' ')+'</div><div id="puw1"></div><div class="puf"><button class="haupt" id="puv">Fertig gelesen</button></div></div>';
 k.querySelectorAll('.wo').forEach(b=>b.onclick=()=>{const si=+b.parentNode.dataset.s,i=+b.dataset.w,s=t.s[si],o=pWort(s,i),w=pWoerter(s.l).W[i].w;k.querySelectorAll('.wo.an').forEach(x=>x.classList.remove('an'));b.classList.add('an','hilf');V.hilf.add(si+'.'+i);if(o){s.p=pSetz(s.p,i,1);s.h=pSetz(s.h,i,3);speichern()}
  $('puw1').innerHTML='<div class="puw"><b>'+esc(w)+'</b>'+(o?'<div>'+esc(o.g)+'</div>'+pFormHtml(w,o)+'<div>Bedeutung: <strong>'+esc(o.b)+'</strong></div>':' Zu diesem Wort fehlt die Erklärung.')+(s.u?'<button id="pusa">Ganzen Satz übersetzen</button>':'')+'</div>';if($('pusa'))$('pusa').onclick=()=>{$('pusa').outerHTML='<div>'+esc(s.u)+'</div>'}});
 $('puv').onclick=()=>{const n=V.hilf.size,vor=t.hilfen[t.hilfen.length-1],faellig=t.wieder<=Date.now();t.hilfen.push(n);if(t.hilfen.length>50)t.hilfen.shift();/* nur zählen, wenn genug Abstand war */if(faellig){t.m++;punkte(20)}if(faellig)t.wieder=Date.now()+WIEDER[Math.min(t.m,WIEDER.length-1)]*864e5;gezaehlt({fach:pFach()},true);erfolgePruefen();speichern();const nU=pOffen(t);
  k.innerHTML='<div class="pub"><h1>'+(n?'Gelesen':'Ganz ohne Hilfe gelesen')+'</h1><p>'+(n?zaehl(n,'Wort','Wörter')+' nachgeschlagen'+(vor!=null?', beim letzten Mal '+(vor===0?'keins':vor):'')+'.':'Du hast kein einziges Wort nachgeschlagen.')+' Dieser Text kommt '+tageText(Math.max(1,Math.ceil((t.wieder-Date.now())/864e5)))+' wieder.</p><p class="pui">Nachgeschlagene Wörter bisher: '+t.hilfen.join(' → ')+'</p><div class="puf">'+(nU?'<button class="haupt" id="puu">Üben ('+nU+')</button>':'')+'<button id="puend">Alle Texte</button></div></div>';if($('puu'))$('puu').onclick=()=>pultUeben(t);$('puend').onclick=pultZurueck}}

/* Tasten: Esc zurück, Enter = Hauptknopf, solange nicht geschrieben wird. Alles andere bleibt beim Pult, das Schiff hört nicht zu */
addEventListener('keydown',e=>{if(!PULT.an||!$('dlg').hidden)return;/* vor den anderen Tasten (capture), sonst schließt Esc Fenster und Pult zugleich */const feld=/^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(e.target.tagName||'');if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();pultZurueck()}else if(e.key==='Enter'&&!feld&&!e.repeat&&!(e.target.dataset&&e.target.dataset.s)){const b=$('puk').querySelector('.puf .haupt:not(:disabled):not([hidden])');if(b)b.click()}},true);

/* ---------- Bühne: Terrasse über dem Meer, einmal gezeichnet, ohne laufende Last ---------- */
function pultBauen(){if($('pult'))return;const d=document.createElement('div');d.id='pult';d.hidden=true;
 const saeule=(x,b)=>'<g transform="translate('+x+' 0) scale('+b+' 1)"><rect x="0" y="-10" width="70" height="920" fill="url(#pss)"/>'+[9,21,35,49,61].map(q=>'<rect x="'+(q-1.5)+'" y="58" width="3" height="760" fill="#7d6547" opacity=".22"/>').join('')+'<rect x="-12" y="36" width="94" height="16" rx="3" fill="#efe2c8"/><rect x="-6" y="52" width="82" height="7" fill="#b89c74"/></g>';
 d.innerHTML='<svg class="pubg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="psh" x2="0" y2="1"><stop offset="0" stop-color="#5f93b8"/><stop offset=".55" stop-color="#b9cfd0"/><stop offset="1" stop-color="#f6dcb0"/></linearGradient><linearGradient id="psm" x2="0" y2="1"><stop offset="0" stop-color="#8fb3b4"/><stop offset=".25" stop-color="#4f8c9c"/><stop offset="1" stop-color="#1f5a73"/></linearGradient><linearGradient id="pss"><stop offset="0" stop-color="#a98c65"/><stop offset=".35" stop-color="#f3e8d0"/><stop offset=".7" stop-color="#dcc7a2"/><stop offset="1" stop-color="#8d7352"/></linearGradient><linearGradient id="psb" x2="0" y2="1"><stop offset="0" stop-color="#8c97a6"/><stop offset="1" stop-color="#a9b3b0"/></linearGradient></defs>'+
  '<rect width="1600" height="470" fill="url(#psh)"/><path d="M0 470V424C140 410 260 392 380 340C470 300 540 238 610 196Q640 180 672 200C740 250 800 310 890 352C1010 404 1140 420 1290 438L1600 452V470Z" fill="url(#psb)"/><path d="M0 470V446C200 436 380 440 560 450S980 462 1180 456L1600 462V470Z" fill="#6f8474"/><rect y="468" width="1600" height="312" fill="url(#psm)"/>'+
  Array.from({length:46},(_,i)=>{const y=474+i*i*.14+i,x=(i*397)%1500,b=20+i*3.2;return '<rect x="'+x+'" y="'+y.toFixed(1)+'" width="'+b.toFixed(0)+'" height="'+(1+i*.05).toFixed(1)+'" rx="1" fill="#fbe7c0" opacity="'+(.42-i*.006).toFixed(2)+'"/>'}).join('')+
  '<rect y="770" width="1600" height="22" fill="#f1e4ca"/><rect y="792" width="1600" height="108" fill="#cdb48c"/><rect y="792" width="1600" height="8" fill="#8d7352" opacity=".4"/>'+saeule(60,1)+saeule(1470,1)+'</svg><header><b>Lesepult</b><span class="pukn"><span id="pugeh" hidden></span><button id="puz"></button></span></header><main id="puk"></main>';
 const st=document.createElement('style');st.textContent=PULTCSS;document.head.appendChild(st);document.body.appendChild(d);golfBedienen(d);$('puz').onclick=pultZurueck}
const PULTCSS=`
#pult{--ti:#2b2118;--ro:#8f2f23;--pa:#f7eeda;position:fixed;inset:0;z-index:4;color:var(--ti);background:#cdb48c;font:18px/1.55 "Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;display:flex;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));gap:12px}
#pult{background:linear-gradient(#6f9fc6,#cfe0e8 46%,#1d5078 47%,#12395c)}#pult .pubg{position:absolute;inset:0;width:100%;height:100%;display:none}#pult.ohnegolf .pubg{display:block}#pult .pugolf{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s}#pult .pugolf.da{opacity:1}#pult{touch-action:none;user-select:none;-webkit-user-select:none}#pult :is(.pub,.pur,.pua){touch-action:pan-y;user-select:text;-webkit-user-select:text}#pult:has(.regal){cursor:grab}#pult.zieht{cursor:grabbing}#pult .pub,#pult header b{cursor:auto}
#pult header{position:relative;display:flex;align-items:center;justify-content:space-between;width:min(1180px,100%);margin:0 auto}#pult header b{font-size:24px;font-variant:small-caps;letter-spacing:.04em;color:var(--ti);background:var(--pa);padding:3px 18px;border-radius:4px}#pult header:has(+.regal){justify-content:flex-end}#pult header:has(+.regal) b{display:none}#pugeh{display:contents}#pugeh[hidden]{display:none}.pukn{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}#pult .pub{transition:opacity .35s}#pult.zieht .pub{opacity:.15}#pult.geht .pub{opacity:0;pointer-events:none!important}
#pult button,body.pult #dlg button{font:17px/1.2 "Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;letter-spacing:0;text-transform:none;color:var(--ti);background:#e6d3ae;border:1px solid #b79a6b;border-radius:5px;height:auto;min-height:42px;padding:8px 16px;white-space:normal;cursor:pointer}
#pult button:focus-visible,#pult [tabindex]:focus-visible{outline:3px solid #1f5f8b;outline-offset:2px}
#pult button.haupt,body.pult #dlg button.haupt{background:var(--ro);border-color:#6d2219;color:#fff}#pult button:disabled{opacity:.45}
#puk{position:relative;flex:1;min-height:0;width:min(1180px,100%);margin:0 auto}
#puk.text{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:16px;align-items:start}
.pub,.pur,.pua{background:var(--pa);border-radius:6px;box-shadow:0 10px 34px #2b211866;padding:22px 28px;overflow:auto;max-height:100%;overscroll-behavior:contain}
.pub{width:min(760px,100%);margin:0 auto}
#pult h1{font:600 28px/1.2 "Palatino Linotype",Palatino,Georgia,serif;margin:0 0 10px;color:var(--ro);text-wrap:balance}#pult p{margin:8px 0}
.puf{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.puf:empty{display:none}
.puc{display:flex;gap:8px;margin:10px 0}#pult .puc .auf{flex:1;min-width:0;text-align:left;background:#fffaf0;padding:12px 16px}.puc b{display:block;font-size:20px;overflow-wrap:anywhere}.puc span{color:#5b4b38}#pult .puc .weg{background:none;border-color:transparent;color:#6b5c48;padding:8px 12px}
.pum{display:flex;flex-wrap:wrap;gap:3px;margin-top:10px}.pum i{width:16px;height:16px;border-radius:2px;background:#e0d3b8;box-shadow:inset 0 0 0 1px #c2b08c}.pum .z1{background:#c9d8d4}.pum .z2{background:#7fa9b0}.pum .z3{background:#1f5f8b}.pum .z3:nth-child(3n){background:#a3372b}.pum .z3:nth-child(4n){background:#c08a2a}
.put{font-size:19px;line-height:1.75}.put span{cursor:pointer;color:#5b4b38;border-radius:3px;padding:2px 1px}.put .z3{color:var(--ti)}#pult .put .jetzt{background:#ecd9a8;color:var(--ti)}
.pus{display:flex;gap:4px;margin-bottom:8px}#pult .pus button{flex:1;background:none;border:0;border-bottom:3px solid #d9c8a3;border-radius:0;color:#5b4b38;padding:6px 4px}#pult .pus .fertig{border-color:#7fa9b0}#pult .pus .jetzt{border-color:var(--ro);color:var(--ro)}
.pul{position:relative;font-size:27px;line-height:2.5;padding-top:12px}.pul svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}.pul path{fill:none;stroke:#7a4a8f;stroke-width:2}
#pult .wo{position:relative;display:inline;font:inherit;line-height:1.2;color:inherit;background:none;border:0;border-bottom:2px solid transparent;border-radius:3px;min-height:0;height:auto;padding:4px 1px}#pult .wo small{display:none;font-size:13px;line-height:1.15;color:var(--f,#6b5c48);white-space:nowrap;text-align:left}
#pult .wo.an{background:#ecd9a8}/* Beschriftung macht das Wort breiter, damit sich nichts überdeckt; Grid hält die Grundlinie der ersten Zeile */#pult .wo.da{display:inline-grid;justify-items:start;color:var(--f);margin:0 3px}#pult .wo.da small{display:block;border-top:2px solid var(--f);width:100%;padding-top:2px}#pult .wo.ziel{background:#e6d6ee}#pult .wo.hilf{border-bottom-color:#c08a2a}
@media(hover:hover){#pult .wo:hover{background:#efe1bd}#pult .put span:hover{background:#f0e4c6}}
.puw{background:#fffaf0;border-left:5px solid #c08a2a;border-radius:0 5px 5px 0;padding:10px 16px;margin:10px 0}.puw>b{font-size:21px}#pult .puw button{margin-top:8px}
.pui{color:#5b4b38}.puq{font-size:21px;line-height:1.4}.puq span{color:#5b4b38;font-size:17px}.puwarn{color:#8f2f23;min-height:1.5em}.gut{color:#24633b}
#pult textarea,#pult input{display:block;width:100%;font:19px/1.5 "Palatino Linotype",Palatino,Georgia,serif;color:var(--ti);background:#fffaf0;border:1px solid #b79a6b;border-radius:5px;padding:10px 14px}#pult textarea{height:96px;resize:vertical;margin-top:4px}
.puv2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:6px}.puv2>div{background:#fffaf0;border-radius:5px;padding:8px 14px;overflow-wrap:anywhere}.puv2 small{display:block;color:#5b4b38}
.put2{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;padding:8px 0;border-top:1px solid #dccba6}.put2 span{display:block}.put2 .puch{grid-column:1/-1}.put2 .puch:empty{display:none}#pult .put2 button.an{background:#1f5f8b;border-color:#174a6d;color:#fff}
.puls{font-size:23px;line-height:1.6}.puls.gross{font-size:25px;line-height:1.9}.lue{color:var(--ro)}
/* Regal: Tafel klein, die Aussicht bleibt frei */
#puk.regal{width:100%;pointer-events:none}#puk.regal .pub{pointer-events:auto;width:min(440px,44vw);margin:0}@media(orientation:portrait){#puk.regal{display:flex;align-items:flex-end}#puk.regal .pub{width:min(620px,100%);max-height:62%;margin:0 auto}}
@media(max-width:799px){#puk.text{display:flex;flex-direction:column;overflow:auto;gap:12px}#puk.text>.pua{order:-1}#puk.text>*{max-height:none;overflow:visible;flex:none;width:100%}.pub,.pur,.pua{padding:16px 16px}.pul{font-size:23px}.puv2{grid-template-columns:1fr}#pult{padding-left:calc(10px + env(safe-area-inset-left));padding-right:calc(10px + env(safe-area-inset-right))}}
@media(max-height:480px){#pult{gap:6px;font-size:17px}#pult header b{display:none}#pult header{justify-content:flex-end;position:absolute;right:calc(16px + env(safe-area-inset-right));top:calc(6px + env(safe-area-inset-top));width:auto;z-index:1}#puk>div:is(.pub,.pua){padding-top:12px}#pult :is(.pus,.pub>:first-child){margin-right:130px}.pul{font-size:22px}}
/* Fenster und Meldungen passend zum Pult */
body.pult #fps{display:none}body.pult #toast{background:#8f2f23;color:#fff;text-transform:none;font:18px/1.3 Palatino,Georgia,serif;letter-spacing:0;padding:10px 20px;border-radius:5px;width:max-content;max-width:calc(100% - 24px);box-shadow:0 4px 18px #0006}body.pult :is(#pult,#dlg) button:hover{filter:none}
body.pult #dlg{background:#2b2118aa}body.pult #dlg>.lcr{background:#f7eeda;padding:0;border-radius:6px;box-shadow:0 18px 60px #0008}body.pult #dlgk{background:none;border-radius:6px;padding:22px 28px;color:#2b2118;font:18px/1.5 "Palatino Linotype",Palatino,Georgia,serif}
body.pult #dlgk h2{font:600 26px/1.2 "Palatino Linotype",Palatino,Georgia,serif;text-transform:none;letter-spacing:0;color:#8f2f23}body.pult #dlgk .m{color:#5b4b38;font-size:16px}body.pult #dlgk :is(textarea,input[type=text]){background:#fffaf0;color:#2b2118;border:1px solid #b79a6b;border-radius:5px;font-size:16px}
body.pult #dlgk .wgross button{padding:0;background:#fffaf0;border-radius:5px}body.pult #dlgk .wgross b{background:#8f2f23;color:#fff;border:0;font:22px Palatino,Georgia,serif}body.pult #dlgk .wgross .t{font:600 19px/1.3 Palatino,Georgia,serif;text-transform:none;letter-spacing:0;color:#2b2118}
body.pult #dlgk .hwarn{color:#8f2f23}body.pult #dlgk select{background:#e6d3ae;font:16px Palatino,Georgia,serif;border:1px solid #b79a6b;border-radius:5px;height:42px}body.pult #dlgk .ff{color:#5b4b38;font:16px Palatino,Georgia,serif;letter-spacing:0}body.pult #dlgk li::marker{color:#8f2f23}
`;

/* eigener Text, frei verwendbar */
const PULT_BEISPIEL=`# Latein: Brot für alle
S: Villa magna prope mare est.
Ü: Das große Landhaus liegt nahe am Meer.
T: Villa magna = Das große Landhaus
T: prope mare est = liegt nahe am Meer
W: Villa | villa, villae f. | Nominativ Singular | Landhaus, Villa | Subjekt
W: magna | magnus, magna, magnum | Nominativ Singular feminin | groß | Attribut zu Villa
W: prope | prope | Präposition mit Akkusativ | nahe bei, nahe an | Präposition zu mare
W: mare | mare, maris n. | Akkusativ Singular | Meer | Adverbiale
W: est | esse, sum, fui | 3. Person Singular Präsens Indikativ Aktiv | sein, liegen | Prädikat
S: Dominus hodie multos amicos exspectat.
Ü: Der Hausherr erwartet heute viele Freunde.
T: Dominus hodie exspectat = Der Hausherr erwartet heute
T: multos amicos = viele Freunde
W: Dominus | dominus, domini m. | Nominativ Singular | Herr, Hausherr | Subjekt
W: hodie | hodie | Adverb | heute | Adverbiale
W: multos | multus, multa, multum | Akkusativ Plural maskulin | viel | Attribut zu amicos
W: amicos | amicus, amici m. | Akkusativ Plural | Freund | Akkusativobjekt
W: exspectat | exspectare, exspecto, exspectavi, exspectatum | 3. Person Singular Präsens Indikativ Aktiv | erwarten, warten auf | Prädikat
S: Ancilla in horto rosas carpit, servus aquam portat.
Ü: Die Sklavin pflückt im Garten Rosen, der Sklave trägt Wasser.
T: Ancilla in horto rosas carpit = Die Sklavin pflückt im Garten Rosen
T: servus aquam portat = der Sklave trägt Wasser
W: Ancilla | ancilla, ancillae f. | Nominativ Singular | Sklavin | Subjekt
W: in | in | Präposition mit Ablativ | in | Präposition zu horto
W: horto | hortus, horti m. | Ablativ Singular | Garten | Adverbiale
W: rosas | rosa, rosae f. | Akkusativ Plural | Rose | Akkusativobjekt
W: carpit | carpere, carpo, carpsi, carptum | 3. Person Singular Präsens Indikativ Aktiv | pflücken | Prädikat
W: servus | servus, servi m. | Nominativ Singular | Sklave | Subjekt
W: aquam | aqua, aquae f. | Akkusativ Singular | Wasser | Akkusativobjekt
W: portat | portare, porto, portavi, portatum | 3. Person Singular Präsens Indikativ Aktiv | tragen, bringen | Prädikat
S: Subito amici in hortum veniunt.
Ü: Plötzlich kommen die Freunde in den Garten.
T: Subito amici veniunt = Plötzlich kommen die Freunde
T: in hortum = in den Garten
W: Subito | subito | Adverb | plötzlich | Adverbiale
W: amici | amicus, amici m. | Nominativ Plural | Freund | Subjekt
W: in | in | Präposition mit Akkusativ | in, in hinein | Präposition zu hortum
W: hortum | hortus, horti m. | Akkusativ Singular | Garten | Adverbiale
W: veniunt | venire, venio, veni, ventum | 3. Person Plural Präsens Indikativ Aktiv | kommen | Prädikat
S: Hic servus panem portat, ille vinum.
Ü: Dieser Sklave hier trägt Brot, jener dort Wein.
T: Hic servus panem portat = Dieser Sklave hier trägt Brot
T: ille vinum = jener dort Wein
W: Hic | hic, haec, hoc | Nominativ Singular maskulin | dieser, dieser hier | Attribut zu servus
W: servus | servus, servi m. | Nominativ Singular | Sklave | Subjekt
W: panem | panis, panis m. | Akkusativ Singular | Brot | Akkusativobjekt
W: portat | portare, porto, portavi, portatum | 3. Person Singular Präsens Indikativ Aktiv | tragen, bringen | Prädikat
W: ille | ille, illa, illud | Nominativ Singular maskulin | jener, der dort | Subjekt
W: vinum | vinum, vini n. | Akkusativ Singular | Wein | Akkusativobjekt
S: Tum dominus servo imperat: „Da omnibus panem!“
Ü: Da befiehlt der Hausherr dem Sklaven: „Gib allen Brot!“
T: Tum dominus servo imperat = Da befiehlt der Hausherr dem Sklaven
T: Da omnibus panem = Gib allen Brot
W: Tum | tum | Adverb | da, dann | Adverbiale
W: dominus | dominus, domini m. | Nominativ Singular | Herr, Hausherr | Subjekt
W: servo | servus, servi m. | Dativ Singular | Sklave | Dativobjekt
W: imperat | imperare, impero, imperavi, imperatum | 3. Person Singular Präsens Indikativ Aktiv | befehlen | Prädikat
W: Da | dare, do, dedi, datum | Imperativ Singular | geben | Prädikat
W: omnibus | omnis, omne | Dativ Plural | jeder, ganz, alle | Dativobjekt
W: panem | panis, panis m. | Akkusativ Singular | Brot | Akkusativobjekt
S: Servus amicis domini panem et vinum dat.
Ü: Der Sklave gibt den Freunden des Hausherrn Brot und Wein.
T: Servus dat = Der Sklave gibt
T: amicis domini = den Freunden des Hausherrn
T: panem et vinum = Brot und Wein
W: Servus | servus, servi m. | Nominativ Singular | Sklave | Subjekt
W: amicis | amicus, amici m. | Dativ Plural | Freund | Dativobjekt
W: domini | dominus, domini m. | Genitiv Singular | Herr, Hausherr | Genitivattribut zu amicis
W: panem | panis, panis m. | Akkusativ Singular | Brot | Akkusativobjekt
W: et | et | Konjunktion | und | Konjunktion
W: vinum | vinum, vini n. | Akkusativ Singular | Wein | Akkusativobjekt
W: dat | dare, do, dedi, datum | 3. Person Singular Präsens Indikativ Aktiv | geben | Prädikat
S: Omnes rident, quod parvus canis panem rapit.
Ü: Alle lachen, weil der kleine Hund das Brot wegschnappt.
T: Omnes rident = Alle lachen
T: quod parvus canis = weil der kleine Hund
T: panem rapit = das Brot wegschnappt
W: Omnes | omnis, omne | Nominativ Plural | jeder, ganz, alle | Subjekt
W: rident | ridere, rideo, risi, risum | 3. Person Plural Präsens Indikativ Aktiv | lachen | Prädikat
W: quod | quod | Konjunktion | weil, dass | Konjunktion
W: parvus | parvus, parva, parvum | Nominativ Singular maskulin | klein | Attribut zu canis
W: canis | canis, canis m. | Nominativ Singular | Hund | Subjekt
W: panem | panis, panis m. | Akkusativ Singular | Brot | Akkusativobjekt
W: rapit | rapere, rapio, rapui, raptum | 3. Person Singular Präsens Indikativ Aktiv | rauben, wegschnappen | Prädikat
`;
