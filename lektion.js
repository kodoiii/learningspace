/* LearningSpace – Neue Lektion (Latein): Fotos einer Lektion, ein Auftrag, eine Antwort → Text aufs Lesepult, Vokabeln und Grammatikfragen ins Fach Latein.
   lektionLesen trennt die Antwort zeilenweise und verträgt abgebrochene, fortgesetzte und verbesserte Antworten: Teile stehen in W.teile, spätere gelten vor früheren.
   Formen prüft latein.js. Übersetzungen, Fragen und Antworten kann die App nicht prüfen, das steht in der Vorschau. */
'use strict';
const LEKTTEILE=[['t','Lesetext','Text mit Satz für Satz erklärten Wörtern'],['v','Vokabeln','Karteikarten Latein → Deutsch'],['g','Grammatikfragen','zum Stoff der Lektion']],LEKTMENGE={saetze:12,vokabeln:30,fragen:12};
let LEKT=null;/* begonnene Lektion, bleibt beim Schließen des Fensters erhalten */
const lektName=x=>nameRein(String(x||'')).replace(/[#:>›|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
const lektGleich=x=>String(x).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');

/* ---------- Antwort lesen ---------- */
function lektionLesen(teile,name){const T=new Map(),Q=[];let art='',kopf='',S=null,L=null;
 /* zwischen zwei Teilen ein Kastenende: Vorrede des Chatbots hängt sich sonst an die letzte Frage */
 for(const roh of textRein(teile.map(t=>String(t).slice(0,GRENZE.datei)).join('\n```\n')).split('\n')){const z=roh.replace(/\*\*|__/g,'').replace(/^\s*>\s?/,'').replace(/^\s*[-*•]\s+/,'').trim(),h=z.match(/^#{1,6}\s*(.+)$/);
  if(h){kopf=h[1].trim();continue}
  const m=z.match(/^(?:\d+[.)]\s*)?(satz|s|frage|f)\s?\d{0,3}\s*[:：]\s*(.*)$/i);
  if(m){const k=m[1].toLowerCase()[0];
   if(k==='f'){if(art!=='f'||kopf)Q.push('# Latein: '+(lektThema(kopf)||(art==='f'?'':'Fragen')));art='f';kopf='';Q.push(z);continue}
   if(kopf||!S){const t=lektTitel(kopf,name);S=[...T.values()].find(x=>lektGleich(x.titel)===lektGleich(t));if(!S)T.set(t,S={titel:t,s:[]})}art='s';kopf='';
   /* derselbe Satz noch einmal (Fortsetzung, Verbesserung): der vollständigere gilt, bei Gleichstand der spätere. Ein mitten im Wort abgebrochener letzter Satz weicht dem ganzen */
   const n=latNorm(m[2]),neu={n,z:['S: '+m[2]]},i=S.s.findIndex((x,j)=>x.n===n||j===S.s.length-1&&x.n&&n.startsWith(x.n)&&!lektVoll(x));if(!n)continue;
   if(i<0)S.s.push(neu);else (S.s[i].neu=S.s[i].neu||[]).push(neu);L=neu;continue}
  if(art==='s'&&L)L.z.push(z);else if(art==='f')Q.push(z)}
 const texte=[...T.values()].map(t=>pultLesen('# Latein: '+t.titel+'\n'+t.s.map(x=>[x,...(x.neu||[])].reduce((a,b)=>lektVoll(b)>=lektVoll(a)?b:a).z.join('\n')).join('\n'))).filter(e=>e.s.length);
 /* Fragen: alle unter dem Namen der Lektion, Überschrift wird Unterthema */
 const F=new Map(),G=lesen(Q.join('\n'),'Latein',name),fach=pFach();for(const q of G.fragen){const u=q.unter||q.thema,vok=/vokabel|wortschatz|w[öo]rter/i.test(u);F.set(lektGleich(q.f),{...q,fach,thema:name,unter:vok?'Vokabeln':lektGleich(u)===lektGleich(name)||/^(fragen|allgemein)$|grammat/i.test(u)?'Grammatik':u})}
 const fragen=[...F.values()],offen=G.hinweise.filter(h=>/unfertig|leer|ende/.test(h.art)&&/* später ganz geliefert */![...F.keys()].some(k=>k.startsWith(lektGleich(h.text)))).length;
 return {texte,fragen,vok:fragen.filter(q=>q.unter==='Vokabeln'),gram:fragen.filter(q=>q.unter!=='Vokabeln'),offen,warn:texte.flatMap(e=>e.warn.map(w=>({t:e,w})))}}
const lektVoll=x=>x.z.filter(z=>/^(wort|w)\s?\d{0,3}\s*[:：].*\|.*\|/i.test(z)).length;
const lektThema=k=>k.replace(/^latein(isch)?\s*[:–-]\s*/i,'').replace(/\s*\(?fortsetzung\)?\s*$/i,'').trim();
function lektTitel(k,name){const t=lektName(lektThema(k)).slice(0,60);return !t||lektGleich(t)===lektGleich(name)?name:lektGleich(t).startsWith(lektGleich(name))&&!/^\d/.test(lektGleich(t).slice(lektGleich(name).length))?t:name+' '+t}

/* ---------- Aufträge ---------- */
function lektionAuftrag(W){const N=niveau(),a=W.an,n=W.name,teil=[];
 if(a.t)teil.push(PMUSTER.replace(/^# .*/,'# Latein: '+n+' kurzer Titel des Textes'));
 if(a.v)teil.push('# Latein: '+n+' > Vokabeln\nF: puella, puellae f.\nA: Mädchen\nF: carpere, carpo, carpsi, carptum\nA: pflücken');
 if(a.g)teil.push('# Latein: '+n+' > Grammatik\nF: Frage\nA: richtige Antwort\nX: falsche Antwort\nX: falsche Antwort\nX: falsche Antwort\nE: kurze Erklärung (höchstens 2 Sätze)');
 return 'Du bist mein Lateinlehrer für '+N[2]+'. Bereite eine Lektion für mein Lernprogramm auf. Sie steht auf den angehängten Fotos (Buchseiten). Kannst du ein Wort nicht sicher lesen, sag es vor dem Codeblock.\n\nDeine Antwort muss GENAU dieses Format haben, alles in einem einzigen Codeblock'+(teil.length>1?', mit allen '+teil.length+' Abschnitten in dieser Reihenfolge':'')+':\n\n'+teil.join('\n\n')+'\n\n'+
 (a.t?'Regeln für den Text:\n- Nimm nur den lateinischen Lesetext, keine Überschriften, Aufgaben oder Bildtexte. Ändere am Wortlaut nichts. Nimm höchstens die ersten '+LEKTMENGE.saetze+' Sätze.\n- Sind Vokabeln oder Erklärungen abgebildet, benutze genau diese Bedeutungen.\n'+PREGELN+'\n':'')+
 (a.v?'Regeln für die Vokabeln:\n- Nimm die Lernvokabeln von den Fotos mit genau den Bedeutungen, die dort stehen. Ist keine Vokabelliste abgebildet, nimm die wichtigsten Wörter der Lektion.\n- Höchstens '+LEKTMENGE.vokabeln+', jedes Wort nur einmal. F: das lateinische Wort mit allen Lernformen, A: die deutschen Bedeutungen. Keine X-Zeilen.\n\n':'')+
 (a.g?'Regeln für die Grammatikfragen:\n- Etwa '+LEKTMENGE.fragen+' Fragen zur Grammatik, die in der Lektion neu ist oder geübt wird, von leicht bis schwer. Prüfe jede Antwort nach, bevor du sie hinschreibst.\n- Genau eine richtige Antwort (A) und 3 falsche (X) mit typischen Fehlern, ungefähr gleich lang.\n- Steht ein Beispielsatz in der Frage, erfinde einen eigenen mit Wörtern der Lektion.\n\n':'')+
 'Erklärungen auf Deutsch. Jede Zeile beginnt mit ihrem Kennzeichen (z. B. '+[a.t?'S: Ü: T: W:':'',a.v||a.g?'F: A:':''].filter(Boolean).join(' ')+').\n'}
/* was angekreuzt war und noch nicht da ist */
const lektFehlt=(W,E)=>LEKTTEILE.filter(([k])=>W.an[k]&&!({t:E.texte,v:E.vok,g:E.gram})[k].length).map(x=>x[1]);
function lektionWeiter(W,E){const f=lektFehlt(W,E),e=E.texte.length?E.texte[E.texte.length-1].s:[],l=e.length?e[e.length-1].l:'',q=E.fragen[E.fragen.length-1];
 return 'Deine Antwort war noch nicht vollständig. Mach im selben Format weiter, wieder in einem Codeblock und mit den Überschriften (#).\n'+(q?'Die letzte vollständige Frage war „'+kuerzen(q.f,120)+'“.\n':l?'Der letzte Satz war „'+kuerzen(l,200)+'“. Schreib diesen Satz noch einmal ganz und dann alles, was danach kommt.\n':'')+(f.length?'Es fehlt noch: '+f.join(', ')+'.\n':'')+'Wiederhole sonst nichts, was schon vollständig da ist.'}
function lektionKorrektur(E){const S=new Map();for(const {t,w} of E.warn){const nr=typeof w==='string'?+(/Satz (\d+)/.exec(w)||[])[1]:w.satz,s=t.s[nr-1],k=s?s.l:'';if(!S.has(k))S.set(k,[]);S.get(k).push(typeof w==='string'?w.replace(/ \(Satz \d+\)$|^Satz \d+ hat /,x=>/hat/.test(x)?'Hat ':''):pWarnText(w).replace(/^Satz \d+: /,''))}
 return 'Bitte prüfe diese Sätze. Bestimme die Formen neu und schick mir danach nur diese Sätze noch einmal vollständig im selben Format (S, Ü, T und jede W-Zeile), in einem Codeblock:\n'+[...S].map(([s,w])=>(s?'\n„'+s+'“\n':'\n')+w.map(x=>'- '+x).join('\n')).join('\n')}

/* ---------- Fenster ---------- */
function lektionNeu(W){W=LEKT=W||LEKT||{k:'name',name:'',an:{t:true,v:true,g:true},teile:[],antw:''};const geh=k=>{W.k=k;lektionNeu(W)},zur={kopie:'name',chatbot:'kopie',antwort:'chatbot'}[W.k],P=['name','kopie','chatbot','antwort'];let h='<div class="m">Schritt '+(P.indexOf(W.k)+1)+' von 4</div>';
 if(W.k==='name')h+='<h2>Neue Lektion</h2><div>Aus Fotos deiner Buchseiten werden ein Text für das Lesepult, Vokabeln und Fragen.</div><label class="ff">Name der Lektion<input type="text" id="lname" maxlength="60" autocomplete="off" placeholder="zum Beispiel Lektion 26" value="'+esc(W.name)+'"></label><div class="wahl lwahl">'+LEKTTEILE.map(([k,n,m])=>'<label><input type="checkbox" data-k="'+k+'"'+(W.an[k]?' checked':'')+'> <b>'+n+'</b> <span class="m">'+m+'</span></label>').join('')+'</div>';
 else if(W.k==='kopie')h+='<h2>Dein Auftrag an den Chatbot</h2><div>Ein Auftrag für die ganze Lektion „'+esc(W.name)+'“.</div><div class="zeile"><span>Niveau</span>'+niveauWahl('lniv')+'</div><textarea id="lauf" spellcheck="false" aria-label="Auftrag an den Chatbot">'+esc(lektionAuftrag(W))+'</textarea>';
 else if(W.k==='chatbot')h+='<h2>Ab zum Chatbot</h2><ol class="wliste"><li>Öffne <b>ChatGPT</b> oder einen anderen Chatbot, den du nutzen darfst.</li><li>Häng deine <b>Fotos</b> an (Büroklammer oder +)'+(W.an.t?': Lesetext':': Lektion')+(W.an.v?', Vokabeln':'')+(W.an.g?', Grammatik':'')+'.</li><li>'+pcOder('Klick ins Eingabefeld, drück <b>Strg+V</b>','Halt den Finger auf das Eingabefeld, tipp auf <b>„Einsetzen“</b>')+' und schick den Auftrag ab.</li><li>Kopier die fertige Antwort: am grauen Kasten auf <b>„Kopieren“</b>.</li></ol><div class="m">Lade nur Seiten hoch, bei denen du das darfst, und keine Seiten mit Namen.</div>';
 else h+='<h2>'+(W.teile.length?'Nächste Antwort einfügen':'Antwort einfügen')+'</h2><div>'+(W.teile.length?'Das Bisherige ist gemerkt. ':'')+pcOder('Klick ins Feld und drück <b>Strg+V</b>.','Tipp auf „Einfügen“ und dann auf „Einsetzen“.')+'</div><textarea id="lein" placeholder="Hier die Antwort des Chatbots einfügen …">'+esc(W.antw)+'</textarea>'+einKnopf()+'<div id="lvor"></div>';
 dlg(h+'<div class="zeile"><button id="lzur">'+(zur?'Zurück':'Abbrechen')+'</button>'+(W.k==='name'?'<button id="lda">Antwort ist schon da</button>':'')+'<button class="haupt" id="lgo">'+({name:'Weiter',kopie:'Auftrag kopieren',chatbot:'Ich habe die Antwort kopiert',antwort:'Übernehmen'})[W.k]+'</button></div><div class="m" id="lm" role="status"></div>',()=>{const go=$('lgo'),m=t=>{$('lm').textContent=t};
  $('lzur').onclick=()=>{if(W.k==='antwort'&&W.teile.length){W.antw=W.teile.pop();lektionNeu(W)}else if(zur)geh(zur);else{LEKT=null;dlgZu()}};
  if(W.k==='name'){const n=$('lname'),da=$('lda'),K=[...$('dlgk').querySelectorAll('[data-k]')],f=()=>{W.name=lektName(n.value);K.forEach(c=>W.an[c.dataset.k]=c.checked);go.disabled=da.disabled=!W.name||!K.some(c=>c.checked)};f();n.oninput=f;K.forEach(c=>c.onchange=f);n.onkeydown=e=>{if(e.key==='Enter'&&!go.disabled){e.preventDefault();e.stopPropagation();geh('kopie')}};go.onclick=()=>geh('kopie');da.onclick=()=>geh('antwort');fokus(n)}
  if(W.k==='kopie'){const a=$('lauf');$('lniv').onchange=()=>{LR.daten.niveau=$('lniv').value;speichern();a.value=lektionAuftrag(W)};go.onclick=()=>{if(go.dataset.w){geh('chatbot');return}kopieren(a.value,ok=>{if(ok)geh('chatbot');else{a.focus();a.select();m('Automatisch kopieren ging nicht. Der Text ist markiert: '+pcOder('drück Strg+C.','tipp darauf und wähl „Kopieren“.'));go.textContent='Weiter';go.dataset.w=1}})}}
  if(W.k==='chatbot')go.onclick=()=>geh('antwort');
  if(W.k==='antwort'){const ein=$('lein');let E;
   /* Nachfrage an den Chatbot kopieren, Bisheriges merken, Feld frei machen. Geht das Kopieren nicht, steht der Text zum Markieren da */
   const nachfrage=t=>kopieren(t,ok=>{if(ein.value.trim())W.teile.push(ein.value);W.antw='';lektionNeu(W);if(ok)$('lm').textContent='✓ Nachfrage kopiert. Schick sie dem Chatbot und füg seine Antwort hier ein.';else{$('lm').innerHTML='Kopieren ging nicht. Schick dem Chatbot diesen Text:<textarea id="lnach" readonly></textarea>';$('lnach').value=t}});
   const f=()=>{W.antw=ein.value;E=lektionLesen([...W.teile,ein.value],W.name);const da=E.texte.length||E.fragen.length,fehlt=lektFehlt(W,E),nS=E.texte.reduce((n,e)=>n+e.s.length,0),H=[];go.disabled=!da;
    if(!da){$('lvor').innerHTML=ein.value.trim()?'<div class="hwarn">Hier erkenne ich noch nichts. Kopier die ganze Antwort aus dem grauen Kasten.</div>':'';return}
    if(E.texte.length)H.push(zaehl(E.texte.length,'Text','Texte')+' mit '+zaehl(nS,'Satz','Sätzen'));if(E.vok.length)H.push(zaehl(E.vok.length,'Vokabel','Vokabeln'));if(E.gram.length)H.push(zaehl(E.gram.length,'Frage','Fragen'));
    const ab=E.offen||fehlt.length,L=E.warn;
    $('lvor').innerHTML='<p><b>Erkannt: '+H.join(', ')+'.</b></p>'+(ab?'<div class="hwarn">'+(fehlt.length?'Es fehlt noch: '+fehlt.join(', ')+'.':'')+(E.offen?' '+(E.offen===1?'Eine Frage ist':E.offen+' Fragen sind')+' unvollständig.':'')+'</div>':'')+
     (L.length?'<div class="hwarn">Das solltest du prüfen:</div><ul id="lwl"></ul><button id="lkor">Korrektur für den Chatbot kopieren</button> ':'')+'<button id="lweit">'+(ab?'Fortsetzung für den Chatbot kopieren':'Es fehlt etwas')+'</button><div class="m">Geprüft sind nur die lateinischen Formen im Text. Übersetzungen, Vokabeln und Fragen kann LearningSpace nicht prüfen: Vergleich sie mit deinem Buch.</div>';
    if(L.length)$('lwl').innerHTML=L.slice(0,8).map(({t,w})=>'<li>'+(E.texte.length>1?esc(t.titel)+': ':'')+esc(pWarnText(w))+'</li>').join('')+(L.length>8?'<li>und '+(L.length-8)+' weitere</li>':'');
    if($('lkor'))$('lkor').onclick=()=>nachfrage(lektionKorrektur(E));$('lweit').onclick=()=>nachfrage(lektionWeiter(W,E))};
   f();ein.oninput=f;einKnopfAn(ein);fokus(ein);go.onclick=()=>lektionNehmen(W,E)}})}

function lektionNehmen(W,E){let erster=null;const frei=GRENZE.fragen-LR.daten.fragen.length;
 const r=uebernahme(()=>{for(const e of [...E.texte].reverse())if(!(erster=pultAufnehmen(e)))throw new Error('Mehr als '+PGRENZE.texte+' Texte gehen nicht. Entferne zuerst alte Texte vom Lesepult.');
  if(E.fragen.length>frei&&E.fragen.length)throw new Error('Mehr als '+GRENZE.fragen+' Fragen gehen nicht. Lösche zuerst alte Fragen.');return {f:E.fragen.length?uebernehmen(E.fragen):null}});if(!r)return;
 LEKT=null;if(PULT.an){PULT.t=null;PULT.seite='regal';pMalen()}
 const los=()=>{VORHER=null;dlgZu()};
 dlg('<h2>„'+esc(W.name)+'“ ist bereit</h2><ul>'+(E.texte.length?'<li>'+zaehl(E.texte.length,'Text liegt','Texte liegen')+' auf dem Lesepult.</li>':'')+(E.fragen.length?'<li>'+[E.vok.length?zaehl(E.vok.length,'Vokabel','Vokabeln'):'',E.gram.length?zaehl(E.gram.length,'Frage','Fragen'):''].filter(Boolean).join(' und ')+' im Fach '+esc(pFach())+', Thema „'+esc(W.name)+'“.</li>':'')+'</ul><div class="zeile">'+(erster?'<button class="haupt" id="llos">Text lesen</button>':'')+(E.fragen.length?'<button'+(erster?'':' class="haupt"')+' id="lrun">'+(E.vok.length?'Vokabeln üben':'Fragen üben')+'</button>':'')+'<button id="dzu">Fertig</button><button id="lrueck">Rückgängig</button></div>',()=>{
  $('dzu').onclick=los;if(erster)$('llos').onclick=()=>{los();pultText(erster)};
  if($('lrun'))$('lrun').onclick=()=>{los();pultZu();rundeStarten({fach:pFach(),thema:W.name,...(E.vok.length?{unter:'Vokabeln'}:{})})};
  $('lrueck').onclick=()=>{const z=VORHER;VORHER=null;dlgZu();if(z){z();if(PULT.an)pMalen();toast('Wieder wie vorher')}}})}
