/* LearningSpace – Lernkalender: ein Monat auf einen Blick. Vergangenheit: Antworten je Tag (spiel().tage), ab Version 34 auch je Fach (spiel().log[tag][fach]=[Antworten, davon richtig]).
   Zukunft: Prüfungen (spiel().pruef) und wie viele Fragen an dem Tag wieder fällig werden. Öffnen: Taste K, „Meine Fächer“, Kursplan, Tagesziel. */
'use strict';
const MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],WTAGE=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const KAL={jahr:0,monat:0,tag:''};
const tagDatum=k=>new Date(k+'T12:00:00'),mehr=(n,e,m)=>n+' '+(n===1?e:m);
/* fällige Fragen je Tag und Fach; Überfälliges zählt heute, Neues ist ohne Termin */
function kalFaellig(){const heute=tagKey(),D={};for(const q of LR.daten.fragen){if(!q.box||!q.faellig)continue;const t=tagKey(q.faellig),k=t<heute?heute:t,d=D[k]=D[k]||{};d[q.fach]=(d[q.fach]||0)+1}return D}
/* richtige Antworten, bis alle Fragen des Fachs mindestens Stufe 4 haben (neu springt beim ersten Mal auf Stufe 2) */
const kalOffen=f=>LR.daten.fragen.filter(q=>q.fach===f).reduce((s,q)=>s+Math.max(0,q.box?4-q.box:3),0);
const kalPruef=k=>Object.keys(spiel().pruef).filter(f=>spiel().pruef[f]===k);
function dlgKalender(tag){const d=tag?tagDatum(tag):mittag();KAL.tag=tagKey(+d);KAL.jahr=d.getFullYear();KAL.monat=d.getMonth();
 dlg('<div id="kakopf"><h2 id="katit"></h2><button id="kav" aria-label="voriger Monat">←</button><button id="kaheu">Heute</button><button id="kan" aria-label="nächster Monat">→</button></div><div id="kagit"></div><div id="katag"></div><div id="kaplan"></div><div class="zeile"><button class="haupt" id="dzu">Schließen</button></div>',()=>{
  const blatt=n=>{const x=new Date(KAL.jahr,KAL.monat+n,1,12);KAL.jahr=x.getFullYear();KAL.monat=x.getMonth();kalMalen()};$('kav').onclick=()=>blatt(-1);$('kan').onclick=()=>blatt(1);$('kaheu').onclick=()=>dlgKalender();$('dzu').onclick=dlgZu;kalMalen()})}
function kalMalen(){const s=spiel(),heute=tagKey(),D=kalFaellig(),erst=new Date(KAL.jahr,KAL.monat,1,12),vor=(erst.getDay()+6)%7,n=new Date(KAL.jahr,KAL.monat+1,0,12).getDate();$('katit').textContent=MONATE[KAL.monat]+' '+KAL.jahr;
 let h=['Mo','Di','Mi','Do','Fr','Sa','So'].map(t=>'<div class="kaw">'+t+'</div>').join('')+(vor?'<div style="grid-column:span '+vor+'"></div>':'');
 for(let i=1;i<=n;i++){const k=tagKey(+new Date(KAL.jahr,KAL.monat,i,12)),a=s.tage[k]||0,P=k>=heute?kalPruef(k):[],alt=k<heute?kalPruef(k):[],f=k>=heute?Object.values(D[k]||{}).reduce((x,y)=>x+y,0):0,st=!a?'':a>=s.ziel?' voll':' teil';
  h+='<button class="ka'+st+(k===heute?' heute':'')+(k===KAL.tag?' gew':'')+(P.length?' pruef':'')+'" data-k="'+k+'" aria-label="'+esc(i+'. '+MONATE[KAL.monat]+(a?', '+mehr(a,'Antwort','Antworten'):'')+(f?', '+f+' fällig':'')+([...P,...alt].length?', Prüfung '+[...P,...alt].join(', '):''))+'"><b>'+i+'</b>'+(P.length||alt.length?'<i>'+esc([...P,...alt].join(', '))+'</i>':a?'<span>'+a+'</span>':f?'<span class="f">'+f+' fällig</span>':'')+'</button>'}
 $('kagit').innerHTML=h;$('kagit').querySelectorAll('.ka').forEach(b=>b.onclick=()=>{KAL.tag=b.dataset.k;kalMalen()});kalTag(D);kalPlan()}
function kalTag(D){const s=spiel(),k=KAL.tag,d=tagDatum(k),heute=tagKey(),a=s.tage[k]||0,L=Object.entries((s.log||{})[k]||{}),F=k>=heute?Object.entries(D[k]||{}):[],P=kalPruef(k),Z=[];
 if(k<=heute)Z.push(a?mehr(a,'Antwort','Antworten')+(a>=s.ziel?', Tagesziel geschafft':k===heute?', noch '+(s.ziel-a)+' bis zum Tagesziel':''):k===heute?'Heute noch nichts gelernt':'Nichts gelernt');
 for(const [f,[z,r]] of L)Z.push('<b>'+esc(f)+'</b> '+mehr(z,'Antwort','Antworten')+', '+r+' richtig');if(F.length)Z.push('<b>Zum Wiederholen fällig</b> '+F.map(([f,z])=>esc(f)+' '+z).join(' · '));else if(k>heute&&!P.length)Z.push('Noch nichts fällig');
 const alle=faecherListe().map(o=>o.fach);
 $('katag').innerHTML='<h4>'+WTAGE[d.getDay()]+', '+d.getDate()+'. '+MONATE[d.getMonth()]+(k===heute?' · heute':'')+'</h4>'+Z.map(z=>'<div>'+z+'</div>').join('')+P.map(f=>'<div class="kap"><b>Prüfung '+esc(f)+'</b><button data-weg="'+esc(f)+'">Entfernen</button></div>').join('')+
  (k>=heute?'<div class="zeile"><select id="kafach" aria-label="Fach">'+alle.filter(f=>!P.includes(f)).map(f=>'<option>'+esc(f)+'</option>').join('')+'</select><button id="kaneu">Prüfung eintragen</button></div>':'');
 const nach=()=>{speichern();allesNeu();kalMalen()};$('katag').querySelectorAll('[data-weg]').forEach(b=>b.onclick=()=>{delete s.pruef[b.dataset.weg];nach()});
 if($('kaneu')){if(alle.includes(WELT.fach)&&!P.includes(WELT.fach))$('kafach').value=WELT.fach;$('kaneu').onclick=()=>{const f=$('kafach').value,alt=s.pruef[f];if(!f)return;s.pruef[f]=k;nach();toast('Prüfung in '+f+(alt&&alt>=heute&&alt!==k?' verschoben':' eingetragen'))}}}
/* Plan bis zur Prüfung */
function kalPlan(){const s=spiel(),L=Object.keys(s.pruef).map(f=>[f,pruefTage(f)]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);
 $('kaplan').innerHTML=L.length?'<h4>Bis zur Prüfung</h4>'+L.map(([f,t])=>{const o=kalOffen(f),da=LR.daten.fragen.some(q=>q.fach===f);return '<div class="kap"><span><b>'+esc(f)+'</b> '+tageText(t)+' · '+(!da?'noch keine Fragen':!o?'alles sitzt':t<1?'heute noch einmal durchgehen':'etwa '+mehr(Math.ceil(o/t),'richtige Antwort','richtige Antworten')+' am Tag')+'</span><button data-l="'+esc(f)+'">'+(da?'Üben':'Fragen holen')+'</button></div>'}).join(''):'';
 $('kaplan').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const f=b.dataset.l;dlgZu();if(LR.daten.fragen.some(q=>q.fach===f))rundeStarten({fach:f});else dlgHinzufuegen(f)})}
