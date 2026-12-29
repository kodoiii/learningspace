/* LearningSpace – eigene Tastenbelegung (Einstellungen → Tasten, nur am PC). Eine Stelle für alle Kurzbefehle; gespeichert wird nur, was vom Standard abweicht: spiel().tasten[id]='t' | 'Shift+t' | '' (keine).
   Fest bleiben Zahlen, Pfeile, Enter, Leertaste, Esc, + und −. */
'use strict';
/* [Kennung, Name, Standardtaste, Aktion, auch in der Himmelsansicht] */
const TASTEN=[
 ['dran','Was ist dran?','',()=>{if(LR.daten.fragen.length)rundeStarten({})}],
 ['kalender','Lernkalender','k',()=>dlgKalender()],
 ['duell','Duell zu zweit','d',()=>dlgDuell()],
 ['neu','Fragen hinzufügen','',()=>dlgHinzufuegen()],
 ['pult','Lesepult Latein','',()=>pultAuf()],
 ['sitz','Hinsetzen und aufstehen','s',()=>sitzUm(),1],
 ['ansicht','Brücke oder Außenansicht','',()=>ansichtWechseln()],
 ['himmel','Himmel auf und zu','Shift+h',()=>himmelAnsicht(),1],
 ['bilder','Sternbilder umschalten','h',()=>himmelUm(),1],
 ['tee','Tee bringen lassen','t',()=>teeBringen(1),1],
 ['rot','Tee vom Kollegen in Rot','Shift+t',()=>teeBringen(3),1],
 ['besuch','Unangemeldeter Besuch','Shift+b',()=>drohneRufen(),1],
 ['gruss','Willkommen noch einmal zeigen','b',()=>schildUm(),1],
 ['ton','Töne an und aus','',()=>$('bton').click(),1],
 ['hilfe','Hilfe','',()=>dlgHilfe()]];
/* eine selbst gewählte Taste geht vor, auch wenn eine neue Version sie später als Standard vergibt */
const tasteVon=id=>{const e=spiel().tasten,k=TASTEN.find(t=>t[0]===id)[2];return !e?k:typeof e[id]==='string'?e[id]:k&&Object.values(e).includes(k)?'':k};
/* gibt es nur im Raumschiff; die Belegung bleibt für dort gespeichert */
const NURSCHIFF=new Set(['sitz','ansicht','himmel','bilder','tee','rot','besuch','gruss']),tasteHier=t=>WELTWAHL==='schiff'||!NURSCHIFF.has(t[0]);
const tasteText=k=>k?k.replace('Shift+','Umschalt+').replace(/.$/u,c=>c==='ß'?c:c.toUpperCase()):'';
const tasteName=id=>tasteText(tasteVon(id))||'(keine)';
const tasteAus=e=>/^\p{L}$/u.test(e.key)?(e.shiftKey?'Shift+':'')+e.key.toLowerCase():null;
/* k = '' nimmt die Taste weg. Liefert den Namen der Aktion, die sie bisher hatte und jetzt keine mehr hat */
function tasteSetzen(id,k){const s=spiel(),E=s.tasten=s.tasten||{};let alt=null;const setz=(i,w)=>{if(w===TASTEN.find(t=>t[0]===i)[2])delete E[i];else E[i]=w};
 if(k)for(const [i,n] of TASTEN)if(i!==id&&tasteVon(i)===k){alt=n;setz(i,'')}setz(id,k);if(!Object.keys(E).length)delete s.tasten;speichern();feldMalen();return alt}
let TASTENWAHL=null;
function dlgTasten(meldung){TASTENWAHL=null;dlg('<h2>Tasten</h2><div>Klick auf eine Taste und drück dann die neue, auch mit Umschalt.</div><div id="tameld" class="hwarn" role="status">'+esc(meldung||'')+'</div><div class="tal">'+TASTEN.filter(tasteHier).map(([id,n])=>'<div><span>'+n+'</span><button data-t="'+id+'"'+(tasteVon(id)?'':' class="ohne"')+'>'+(tasteText(tasteVon(id))||'keine')+'</button></div>').join('')+'</div><div class="m" style="margin-top:14px">Fest: 1–9 Fächer und Antworten · ← → nächstes Fach · Enter Runde und weiter · Esc zurück</div><div class="zeile"><button class="haupt" id="dzu">Fertig</button>'+(spiel().tasten?'<button id="tastd">Alles auf Standard</button>':'')+'</div>',()=>{
  $('dlgk').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(TASTENWAHL)dlgTastenBleib();TASTENWAHL=b.dataset.t;b.textContent='Taste drücken';b.className='haupt';b.blur();$('tameld').textContent='Entf nimmt die Taste weg, Esc bricht ab.'});
  $('dzu').onclick=dlgZu;if($('tastd'))$('tastd').onclick=()=>{delete spiel().tasten;speichern();feldMalen();dlgTastenHier('Alle Tasten sind wieder wie am Anfang.')}})}
/* neu zeichnen, ohne dass die Liste springt */
function dlgTastenHier(m){const y=$('dlgk').scrollTop;dlgTasten(m);$('dlgk').scrollTop=y}
function dlgTastenBleib(){const b=$('dlgk').querySelector('[data-t="'+TASTENWAHL+'"]');if(b){const k=tasteText(tasteVon(TASTENWAHL));b.textContent=k||'keine';b.className=k?'':'ohne'}}
/* Aufnahme: vor allen anderen, damit Esc nur die Auswahl abbricht */
addEventListener('keydown',e=>{if(!TASTENWAHL)return;if($('dlg').hidden||!$('dlgk').querySelector('[data-t]')){TASTENWAHL=null;return}if(/^(Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(e.key))return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(e.key==='Escape'){dlgTastenHier();return}const id=TASTENWAHL,name=TASTEN.find(t=>t[0]===id)[1];if(e.key==='Delete'||e.key==='Backspace'){tasteSetzen(id,'');dlgTastenHier('„'+name+'“ hat jetzt keine Taste.');return}
 const k=e.ctrlKey||e.altKey||e.metaKey?null:tasteAus(e);if(!k){$('tameld').textContent='Das geht nicht. Nimm einen Buchstaben, auch mit Umschalt.';return}
 const alt=tasteSetzen(id,k);dlgTastenHier('„'+name+'“ liegt jetzt auf '+tasteText(k)+'.'+(alt?' „'+alt+'“ hat dafür keine Taste mehr.':''))},true);
addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')||!$('dlg').hidden||LR.runde||PULT.an)return;const k=tasteAus(e);if(!k)return;
 const t=TASTEN.find(t=>tasteVon(t[0])===k);if(!t||!tasteHier(t)||HA.an&&!t[4])return;e.preventDefault();t[3]()});
