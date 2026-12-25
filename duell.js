/* LearningSpace – Duell zu zweit an einem Gerät. Beide sehen dieselbe Frage; links antwortet mit 1–4, rechts mit 7 8 9 0 (am Tablet: die Knöpfe am eigenen Rand).
   Wer zuerst richtig antwortet, bekommt den Punkt; nach einer falschen Antwort ist nur noch die andere Seite dran. Lernstand, XP und Kalender bleiben unberührt: hier wird nichts gespeichert, auch die Namen nicht.
   Läuft im Dialog: damit sind alle anderen Tasten und Klicks von selbst aus. */
'use strict';
const DU={an:false,ende:false,namen:null,fach:'',zahl:10,punkte:[0,0],liste:[],i:0,opt:[],raus:[0,0],fertig:false,seit:0,uhr:0,schon:new Set()},DUTASTEN=[['1','2','3','4'],['7','8','9','0']],DUWARTE=8000;
const duFragen=f=>LR.daten.fragen.filter(q=>q.x.length&&(!f||q.fach===f)),DUMIN=3;
function dlgDuell(){DU.an=false;clearTimeout(DU.uhr);const F=[...gliederung().keys()].filter(f=>duFragen(f).length>=DUMIN);
 if(duFragen('').length<DUMIN){dlg('<h2>Duell</h2><div>Dafür braucht es mindestens '+DUMIN+' Fragen mit Antworten zum Auswählen.</div><div class="zeile"><button class="haupt" id="dneu">Fragen hinzufügen</button><button id="dzu">Schließen</button></div>',()=>{$('dneu').onclick=()=>dlgHinzufuegen();$('dzu').onclick=dlgZu});return}
 const N=DU.namen||[LR.daten.name||'Links','Gast'],f0=F.includes(DU.fach)?DU.fach:F.includes(WELT.fach)?WELT.fach:'';
 dlg('<h2>Duell</h2><div>Zwei Spieler, dieselbe Frage. Wer zuerst richtig antwortet, bekommt den Punkt. Nach einer falschen Antwort ist nur noch die andere Seite dran.</div><div id="duwer">'+[0,1].map(s=>'<label class="ff">'+['Links','Rechts'][s]+'<input type="text" id="dun'+s+'" maxlength="16" autocomplete="off"><span class="m">'+pcOder('Tasten '+DUTASTEN[s].join(' '),'Knöpfe am '+['linken','rechten'][s]+' Rand')+'</span></label>').join('')+'</div>'+
  '<div class="zeile"><select id="dufach" aria-label="Fach"><option value="">Alle Fächer gemischt</option>'+F.map(f=>'<option'+(f===f0?' selected':'')+'>'+esc(f)+'</option>').join('')+'</select><select id="duzahl" aria-label="Zahl der Fragen">'+[5,10,15,20].map(n=>'<option value="'+n+'"'+(n===DU.zahl?' selected':'')+'>'+n+' Fragen</option>').join('')+'</select></div><div class="m" style="margin-top:10px">Der Lernstand bleibt, wie er ist.</div><div class="zeile"><button class="haupt" id="dulos">Los</button><button id="dzu">Schließen</button></div>',()=>{
  [0,1].forEach(s=>{$('dun'+s).value=N[s];$('dun'+s).onkeydown=e=>{if(e.key==='Enter')$('dulos').click()}});$('dzu').onclick=dlgZu;
  $('dulos').onclick=()=>{DU.namen=[0,1].map(s=>$('dun'+s).value.trim()||['Links','Rechts'][s]);DU.fach=$('dufach').value;DU.zahl=+$('duzahl').value;duStart()}})}
function duStart(){/* erst Fragen, die in diesem Sitzungsverlauf noch nicht im Duell waren */const A=duFragen(DU.fach),neu=mischen(A.filter(q=>!DU.schon.has(q.id))),alt=mischen(A.filter(q=>DU.schon.has(q.id)));DU.liste=[...neu,...alt].slice(0,DU.zahl);if(neu.length<=DU.zahl)A.forEach(q=>DU.schon.delete(q.id));DU.liste.forEach(q=>DU.schon.add(q.id));
 DU.punkte=[0,0];DU.i=0;DU.gespielt=0;DU.an=true;DU.ende=false;duFrage()}
const duStand=()=>'<div id="dustand">'+[0,1].map(s=>'<div class="du'+s+'"><span>'+esc(DU.namen[s])+'</span><b id="dup'+s+'">'+DU.punkte[s]+'</b></div>').join('')+'</div>';
function duFrage(){const q=DU.liste[DU.i];DU.opt=mischen([q.a,...mischen(q.x).slice(0,3)]);DU.raus=[0,0];DU.fertig=false;DU.seit=performance.now();
 dlg('<div id="dudu">'+duStand()+'<div class="m" id="duwo">'+esc(q.fach)+' · Frage '+(DU.i+1)+' von '+DU.liste.length+'</div><div id="dutext">'+esc(q.f)+'</div><div id="duant">'+DU.opt.map((o,i)=>'<div class="duz">'+[0,1].map(s=>'<button class="du'+s+'" data-s="'+s+'" data-i="'+i+'" aria-label="'+esc(DU.namen[s]+': '+o)+'">'+pcOder(DUTASTEN[s][i],i+1)+'</button>').join('<span>'+esc(o)+'</span>')+'</div>').join('')+'</div><div id="duinfo" role="status"></div><div class="zeile"><button id="duauf" disabled>Weiß keiner'+pcOder(' (Leertaste)','')+'</button><button id="duaus">Beenden'+pcOder(' (Esc)','')+'</button></div></div>',()=>{
  /* pointerdown statt click: beim Duell zählt der Moment des Tippens */$('duant').querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();duAntwort(+b.dataset.s,+b.dataset.i)};b.onclick=e=>{if(!e.detail)duAntwort(+b.dataset.s,+b.dataset.i)}});
  $('duauf').onclick=()=>duLoesen(-1);$('duaus').onclick=duEnde});duUhr()}
/* „Weiß keiner“ erst nach einer Weile, sonst nimmt man der anderen Seite die Chance */
function duUhr(){clearTimeout(DU.uhr);const b=$('duauf');if(b)b.disabled=true;DU.uhr=setTimeout(()=>{if(!DU.fertig&&$('duauf'))$('duauf').disabled=false},DUWARTE)}
function duAntwort(s,i){if(!DU.an||DU.fertig||DU.raus[s]||i>=DU.opt.length||performance.now()-DU.seit<500)return;
 if(DU.opt[i]===DU.liste[DU.i].a){duLoesen(s);return}
 DU.raus[s]=1;ton('nok');const z=$('duant').children[i];z.classList.add('nok');$('duant').querySelectorAll('.du'+s).forEach(b=>b.disabled=true);
 if(DU.raus[1-s])duLoesen(-1);else{$('duinfo').textContent='Falsch! Jetzt hat nur noch '+DU.namen[1-s]+' die Chance.';duUhr()}}
function duLoesen(s){if(!DU.an||DU.fertig)return;DU.fertig=true;DU.gespielt++;clearTimeout(DU.uhr);const q=DU.liste[DU.i],letzte=DU.i+1>=DU.liste.length;if(s>=0){DU.punkte[s]++;const p=$('dup'+s);p.textContent=DU.punkte[s];p.parentNode.classList.add('plus');ton('ok')}
 $('duant').querySelectorAll('button').forEach(b=>b.disabled=true);$('duant').children[DU.opt.indexOf(q.a)].classList.add('ok');
 $('duinfo').innerHTML='<b>'+(s>=0?'Punkt für '+esc(DU.namen[s])+'!':'Kein Punkt.')+'</b>'+(q.e?'<div class="m">'+esc(q.e)+'</div>':'');const b=$('duauf');b.disabled=false;b.className='haupt';b.textContent=(letzte?'Ergebnis':'Weiter')+pcOder(' (Leertaste)','');b.onclick=duWeiter;b.scrollIntoView({block:'nearest'})}
function duWeiter(){if(!DU.fertig)return;if(++DU.i>=DU.liste.length)duEnde();else duFrage()}
function duEnde(){clearTimeout(DU.uhr);if(DU.ende||!DU.gespielt){DU.an=false;dlgZu();return}DU.ende=true;const [a,b]=DU.punkte,offen=DU.gespielt-a-b;
 dlg('<div id="dudu">'+duStand()+'<div id="dutext">'+(a===b?'Unentschieden!':esc(DU.namen[a>b?0:1])+' gewinnt!')+'</div><div class="m" style="text-align:center">'+DU.gespielt+(DU.gespielt===1?' Frage':' Fragen')+(offen?' · '+offen+' ohne Punkt':'')+'</div><div class="zeile"><button class="haupt" id="dunoch">Revanche'+pcOder(' (Enter)','')+'</button><button id="duneu">Neu einstellen</button><button id="duaus">Schließen'+pcOder(' (Esc)','')+'</button></div></div>',()=>{
  if(a!==b)$('dustand').children[a>b?0:1].classList.add('sieg');$('dunoch').onclick=duStart;$('duneu').onclick=dlgDuell;$('duaus').onclick=duEnde});ton(a===b?'ok':'sieg')}
addEventListener('keydown',e=>{if(!DU.an||$('dlg').hidden||!$('dudu')||e.ctrlKey||e.altKey||e.metaKey||e.key==='Tab')return;e.stopImmediatePropagation();
 /* mit Tab angewählter Knopf: Enter und Leertaste gehören ihm */const auf=e.key==='Enter'||e.key===' ';if(auf&&document.activeElement&&document.activeElement.tagName==='BUTTON'&&$('dudu').contains(document.activeElement))return;
 e.preventDefault();if(e.repeat)return;if(e.key==='Escape'){duEnde();return}if(auf){if(DU.ende)duStart();else if(DU.fertig)duWeiter();else if(!$('duauf').disabled)duLoesen(-1);return}
 if(DU.ende)return;for(const s of [0,1]){const i=DUTASTEN[s].indexOf(e.key);if(i>=0)duAntwort(s,i)}},true);
