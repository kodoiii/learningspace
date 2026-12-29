/* LearningSpace – Fächer selbst einteilen (Fach → Thema → Unterthema, höchstens acht Fächer) und die Sicherung als Textdatei.
   LR.daten.faecher = [{n:Name, w:Welt des Planeten, t:[{n:Thema, u:[Unterthema, …]}]}] gibt es erst, wenn jemand etwas einteilt; vorher gelten die acht Schulfächer.
   Maßgeblich für jede Frage bleiben q.fach, q.thema und q.unter ('' oder fehlt = keins). Was nur in den Fragen steht, erscheint immer mit, es kann also nichts verschwinden.
   Beim Umbenennen und Verschieben bleibt die Kennung (id) der Frage und damit der Lernstand. */
'use strict';
/* ---------- Planet je Fach (Kennungen aus planeten.js, stehen im Lernstand) ---------- */
const PLANETFOLGE=['riese','ozean','eis','wueste','lava','dschungel','violett','sturm'];
const PLANETFACH={mathe:'eis',mathematik:'eis',physik:'riese',chemie:'lava',biologie:'dschungel',bio:'dschungel',englisch:'ozean',deutsch:'violett',geschichte:'wueste',erdkunde:'ozean',geografie:'ozean',geographie:'ozean',latein:'wueste','französisch':'sturm',musik:'violett',informatik:'sturm'};
/* Welt je Fach: bekannte Fächer haben eine feste Welt, doppelte nehmen die nächste freie */
/* fest: schon vergebene Welten (selbst eingeteilte Fächer behalten ihren Planeten beim Umbenennen und Sortieren) */
function weltenVerteilen(F,fest=new Map((LR.daten.faecher||[]).filter(f=>PLANETFOLGE.includes(f.w)).map(f=>[f.n,f.w]))){const zu=new Map(),frei=new Set(PLANETFOLGE);for(const f of F)if(fest.has(f)){zu.set(f,fest.get(f));frei.delete(fest.get(f))}
 for(const f of F){if(zu.has(f))continue;const w=PLANETFACH[f.trim().toLowerCase()];if(w&&frei.has(w)){zu.set(f,w);frei.delete(w)}}
 for(const f of F)if(!zu.has(f)){const w=frei.size?[...frei][0]:PLANETFOLGE[zu.size%8];frei.delete(w);zu.set(f,w)}return zu}
const FACHMAX=8,FB2={auf:new Set(),zeige:new Set()};
const VORLAGEN={
 schule:{n:'Schule',niveau:'k10',f:FAECHER.map(n=>({n,t:[]}))},
 medizin:{n:'Medizin',niveau:'uni1',f:[
  ['Anatomie',[['Bewegungsapparat',['Obere Extremität','Untere Extremität','Rumpf']],['Innere Organe',['Brustsitus','Bauchsitus','Beckensitus']],['Kopf und Hals'],['Neuroanatomie']]],
  ['Physiologie',[['Herz und Kreislauf'],['Atmung'],['Niere und Wasserhaushalt'],['Nerv und Muskel'],['Hormone']]],
  ['Histologie',[['Grundgewebe',['Epithel','Bindegewebe','Muskelgewebe','Nervengewebe']],['Organe']]],
  ['Biochemie',[['Stoffwechsel'],['Molekularbiologie']]],
  ['Pathologie',[['Allgemeine Pathologie'],['Spezielle Pathologie']]],
  ['Kinderheilkunde',[['Neugeborene'],['Wachstum und Entwicklung'],['Infektionen und Impfungen'],['Notfälle']]]].map(([n,T])=>({n,t:T.map(([t,u])=>({n:t,u:u||[]}))}))}};

/* ---------- Gliederung ---------- */
/* Themen eines Fachs in Reihenfolge, auch leere: [{n, Q, u:[{n,Q}]}]; Q = Fragen, beim Thema mit allen Unterthemen */
function themen(fach){const P=(LR.daten.faecher||[]).find(f=>f.n===fach),L=[],finde=(A,n,neu)=>{let k=A.find(x=>x.n===n);if(!k)A.push(k=neu());return k};
 if(P)for(const t of P.t)L.push({n:t.n,Q:[],u:t.u.map(n=>({n,Q:[]}))});
 for(const q of LR.daten.fragen){if(q.fach!==fach)continue;const t=finde(L,q.thema,()=>({n:q.thema,Q:[],u:[]}));t.Q.push(q);if(q.unter)finde(t.u,q.unter,()=>({n:q.unter,Q:[]})).Q.push(q)}return L}
const unterVon=(fach,thema)=>(themen(fach).find(t=>t.n===thema)||{u:[]}).u.map(u=>u.n);
/* vollständiger Plan zum Ändern: beim ersten Mal aus der jetzigen Liste, sonst um das ergänzt, was nur in den Fragen steht */
function plan(){const welt=weltenVerteilen(faecherListe().map(o=>o.fach));LR.daten.faecher=faecherListe().map(({fach})=>({n:fach,w:welt.get(fach),t:themen(fach).map(t=>({n:t.n,u:t.u.map(u=>u.n)}))}));return LR.daten.faecher}
/* Namen stehen auch im Textformat „# Fach: Thema > Unterthema“, darum ohne dessen Trennzeichen */
const nameSauber=(s,fach)=>{s=nameRein(s).replace(/^[#\s]+/,'').replace(/\s*[>›]\s*/g,' – ');if(fach)s=s.replace(/\s*:\s*/g,' – ');s=s.trim().slice(0,fach?40:60).trim();return /[\p{L}\p{N}]/u.test(s)?nameRein(s):''};
const gleichName=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
const fragenIn=(f,t,u)=>LR.daten.fragen.filter(q=>q.fach===f&&(t==null||q.thema===t)&&(u==null||(q.unter||'')===u));
/* wie viele neue Fächer passen noch? Leere Schulfächer machen in der Grundeinstellung Platz */
function fachPlatz(namen){const L=faecherListe().filter(o=>LR.daten.faecher||!o.leer),neu=[...new Set(namen)].filter(n=>!L.some(o=>o.fach===n)&&!L.some(o=>fachNorm(o.fach)===fachNorm(n)));
 return {neu,frei:Math.max(0,FACHMAX-L.length)}}
/* p = [Fach, Thema?, Unterthema?]. Gibt eine Meldung zurück, wenn es nicht geht */
function knotenNeu(p,name){const n=nameSauber(name,!p.length);if(!n)return 'Der Name fehlt noch.';const P=plan(),f=P.find(x=>x.n===p[0]),t=f&&f.t.find(x=>x.n===p[1]);
 if(!p.length){if(P.some(x=>fachNorm(x.n)===fachNorm(n)))return 'Dieses Fach gibt es schon.';if(P.length>=FACHMAX)return 'Mehr als acht Fächer gehen nicht.';P.push({n,w:weltFrei(P),t:[]})}
 else if(p.length===1){if(f.t.some(x=>gleichName(x.n,n)))return 'Dieses Thema gibt es schon.';if(f.t.length>=GRENZE.themen)return 'Mehr Themen gehen hier nicht.';f.t.push({n,u:[]})}
 else{if(t.u.some(x=>gleichName(x,n)))return 'Dieses Unterthema gibt es schon.';if(t.u.length>=GRENZE.themen)return 'Mehr Unterthemen gehen hier nicht.';t.u.push(n)}
 return ''}
const weltFrei=P=>PLANETFOLGE.find(w=>!P.some(f=>f.w===w))||PLANETFOLGE[P.length%8];
function knotenName(p,name){const e=p.length,alt=p[e-1],n=nameSauber(name,e===1);if(!n)return 'Der Name fehlt noch.';if(n===alt)return '';
 const P=plan(),f=P.find(x=>x.n===p[0]),t=f.t.find(x=>x.n===p[1]);
 if(e===1){if(P.some(x=>x!==f&&fachNorm(x.n)===fachNorm(n)))return 'Dieses Fach gibt es schon.';f.n=n;fragenIn(alt).forEach(q=>q.fach=n);
  const s=spiel(),um=(o,a,b)=>{if(o&&a in o){o[b]=o[a];delete o[a]}};um(s.pruef,alt,n);um(s.erfolge,'boss:'+alt,'boss:'+n);
  for(const T of Object.values(s.log||{}))if(T[alt]){const z=T[n]||[0,0];T[n]=[z[0]+T[alt][0],z[1]+T[alt][1]];delete T[alt]}
  if(WELT.fach===alt)WELT.fach=n;if(FR.fach===alt)FR.fach=n;if(DU.fach===alt)DU.fach=n}
 else if(e===2){if(f.t.some(x=>x!==t&&gleichName(x.n,n)))return 'Dieses Thema gibt es schon.';t.n=n;fragenIn(p[0],alt).forEach(q=>q.thema=n)}
 else{const i=t.u.indexOf(alt);if(t.u.some((x,k)=>k!==i&&gleichName(x,n)))return 'Dieses Unterthema gibt es schon.';t.u[i]=n;fragenIn(p[0],p[1],alt).forEach(q=>q.unter=n)}
 return ''}
/* z = [Fach]: wird dort Thema; z = [Fach, Thema]: wird dort Unterthema. Gibt es den Namen am Ziel schon, kommen die Fragen dazu */
function knotenHin(p,z){const P=plan(),f=P.find(x=>x.n===p[0]),t=f.t.find(x=>x.n===p[1]),alsU=z.length===2,Zf=P.find(x=>x.n===z[0]),name=p[p.length-1];if(!Zf)return 'Das Ziel gibt es nicht mehr.';
 const Q=fragenIn(...p),U=p.length===2?t.u:[];if(alsU&&U.length)return 'Dieses Thema hat selbst Unterthemen und kann nur in ein Fach.';if(alsU&&p.length===2&&z[0]===p[0]&&z[1]===p[1])return '';
 if(p.length===2)f.t.splice(f.t.indexOf(t),1);else t.u.splice(t.u.indexOf(name),1);
 if(alsU){const Zt=Zf.t.find(x=>x.n===z[1]),da=Zt.u.find(x=>gleichName(x,name));if(!da)Zt.u.push(name);Q.forEach(q=>Object.assign(q,{fach:z[0],thema:z[1],unter:da||name}))}
 else{let Zt=Zf.t.find(x=>gleichName(x.n,name));if(!Zt)Zf.t.push(Zt={n:name,u:[]});for(const u of U)if(!Zt.u.includes(u))Zt.u.push(u);Q.forEach(q=>{q.fach=z[0];q.thema=Zt.n;if(p.length===3)delete q.unter})}
 return ''}
function knotenRuecken(p,d){const P=plan(),f=P.find(x=>x.n===p[0]),t=f.t.find(x=>x.n===p[1]),A=p.length===1?P:p.length===2?f.t:t.u,i=A.indexOf(p.length===1?f:p.length===2?t:p[2]),k=i+d;if(k<0||k>=A.length)return;[A[i],A[k]]=[A[k],A[i]]}
function knotenWeg(p){const P=plan(),f=P.find(x=>x.n===p[0]),t=f.t.find(x=>x.n===p[1]),weg=new Set(fragenIn(...p));LR.daten.fragen=LR.daten.fragen.filter(q=>!weg.has(q));
 if(p.length===1){P.splice(P.indexOf(f),1);const s=spiel();delete s.pruef[p[0]];delete s.erfolge['boss:'+p[0]]}else if(p.length===2)f.t.splice(f.t.indexOf(t),1);else t.u.splice(t.u.indexOf(p[2]),1)}
/* Vorlage: Fächer mit Fragen bleiben vorn stehen, leere werden ersetzt (alle: bleiben auch) */
function vorlageNehmen(V,alle){const alt=plan().filter(f=>alle||fragenIn(f.n).length);for(const v of V.f){const da=alt.find(f=>fachNorm(f.n)===fachNorm(v.n));
  if(da){for(const t of v.t){const k=da.t.find(x=>gleichName(x.n,t.n));if(!k)da.t.push({n:t.n,u:[...(t.u||[])]});else for(const u of t.u||[])if(!k.u.some(x=>gleichName(x,u)))k.u.push(u)}}
  else if(alt.length<FACHMAX)alt.push({n:v.n,t:v.t.map(t=>({n:t.n,u:[...(t.u||[])]}))})}
 for(const f of alt)if(!f.w)delete f.w;const w=weltenVerteilen(alt.map(f=>f.n),new Map(alt.filter(f=>f.w).map(f=>[f.n,f.w])));for(const f of alt)f.w=w.get(f.n);
 LR.daten.faecher=alt;if(V.niveau)LR.daten.niveau=V.niveau;for(const f of Object.keys(spiel().pruef))if(!alt.some(x=>x.n===f))delete spiel().pruef[f]}

/* ---------- Dialog „Fächer bearbeiten“ ---------- */
const wegText=p=>p.join(' › '),pfad=d=>JSON.parse(d.dataset.p),pa=p=>esc(JSON.stringify(p)),anzahl=n=>n===1?'1 Frage':n+' Fragen';
function faecherNeu(){speichern();allesNeu()}
function dlgFaecher(rolle){const L=faecherListe(),zu=(p,n,hat,i,m)=>{const e=p.length,k=JSON.stringify(p),auf=FB2.auf.has(k);
  return '<div class="kn e'+e+'">'+(e<3?'<button class="kauf" data-p="'+pa(p)+'" aria-expanded="'+auf+'" aria-label="'+(auf?'zuklappen':'aufklappen')+'">'+(auf?'−':'+')+'</button>':'<i></i>')+'<button class="kname" data-p="'+pa(p)+'" title="Umbenennen, verschieben, löschen">'+esc(p[e-1])+'<span class="m">'+(n?anzahl(n):'leer')+(hat?' · '+hat:'')+'</span></button><button class="kr" data-d="-1" data-p="'+pa(p)+'" aria-label="nach oben"'+(i?'':' disabled')+'>↑</button><button class="kr" data-d="1" data-p="'+pa(p)+'" aria-label="nach unten"'+(i<m-1?'':' disabled')+'>↓</button></div>'};
 let h='';L.forEach(({fach},i)=>{const T=themen(fach),p=[fach];h+=zu(p,fragenIn(fach).length,T.length?T.length+(T.length===1?' Thema':' Themen'):'',i,L.length);if(!FB2.auf.has(JSON.stringify(p)))return;
  T.forEach((t,k)=>{const q=[fach,t.n];h+=zu(q,t.Q.length,t.u.length?t.u.length+(t.u.length===1?' Unterthema':' Unterthemen'):'',k,T.length);if(!FB2.auf.has(JSON.stringify(q)))return;
   t.u.forEach((u,j)=>h+=zu([...q,u.n],u.Q.length,'',j,t.u.length));h+='<button class="kneu e3" data-p="'+pa(q)+'">Neues Unterthema</button>'});
  h+='<button class="kneu e2" data-p="'+pa(p)+'">Neues Thema</button>'});
 dlg('<h2>Fächer bearbeiten</h2><div class="m">Tipp auf einen Namen zum Umbenennen, Verschieben oder Löschen. Dein Lernstand bleibt dabei erhalten.</div><div id="kbaum">'+h+(L.length<FACHMAX?'<button class="kneu e1" data-p="[]">Neues Fach</button>':'<div class="m" style="margin-top:8px">Acht Fächer sind das Höchste. Für ein neues lösch erst eins oder ordne seine Themen woanders ein.</div>')+'</div>'+
  '<div class="zeile"><span>Neue Fragen für</span>'+niveauWahl('kniv')+'</div>'+
  '<div class="zeile"><button id="kvor">Vorlagen</button><button class="haupt" id="dzu">Fertig</button></div>',()=>{
  const je=(k,f)=>$('dlgk').querySelectorAll(k).forEach(b=>b.onclick=()=>f(b)),bleib=()=>dlgFaecher($('dlgk').scrollTop);
  je('.kauf',b=>{const k=b.dataset.p;FB2.auf.has(k)?FB2.auf.delete(k):FB2.auf.add(k);bleib()});je('.kname',b=>dlgKnoten(pfad(b),$('dlgk').scrollTop));je('.kr',b=>{knotenRuecken(pfad(b),+b.dataset.d);faecherNeu();bleib()});je('.kneu',b=>dlgKnotenNeu(pfad(b),$('dlgk').scrollTop));
  $('kniv').onchange=()=>{LR.daten.niveau=$('kniv').value;speichern()};$('kvor').onclick=dlgVorlagen;$('dzu').onclick=dlgZu;$('dlgk').scrollTop=rolle||0})}
const ART=['Fach','Thema','Unterthema'];
function dlgKnotenNeu(p,rolle){const zurueck=()=>dlgFaecher(rolle);
 dlg('<h2>Neues '+ART[p.length]+'</h2>'+(p.length?'<div class="m">in '+esc(wegText(p))+'</div>':'')+'<label class="ff">Name<input type="text" id="kn" maxlength="'+(p.length?60:40)+'" autocomplete="off"></label><div id="emeld"></div><div class="zeile"><button class="haupt" id="kok">Anlegen</button><button id="kzu">Abbrechen</button></div>',()=>{
  const los=()=>{const m=knotenNeu(p,$('kn').value);if(m){$('emeld').textContent=m;return}if(p.length)FB2.auf.add(JSON.stringify(p));faecherNeu();zurueck()};$('kok').onclick=los;$('kn').onkeydown=e=>{if(e.key==='Enter')los()};$('kzu').onclick=zurueck;$('kn').focus()})}
function dlgKnoten(p,rolle){const e=p.length,zurueck=()=>dlgFaecher(rolle),n=fragenIn(...p).length,hatU=e===2&&unterVon(...p).length;
 const Z=[];if(e>1)for(const {fach} of faecherListe()){if(!(e===2&&fach===p[0]))Z.push([[fach],fach+(e===3?' (als eigenes Thema)':'')]);if(!hatU)for(const t of themen(fach))if(!(fach===p[0]&&t.n===p[1]))Z.push([[fach,t.n],fach+' › '+t.n+(e===2?' (als Unterthema)':'')])}
 const letztes=e===1&&faecherListe().length<2;
 dlg('<h2>'+ART[e-1]+' ändern</h2>'+(e>1?'<div class="m">in '+esc(wegText(p.slice(0,-1)))+' · '+anzahl(n)+'</div>':'<div class="m">'+anzahl(n)+'</div>')+'<label class="ff">Name<input type="text" id="kn" maxlength="'+(e>1?60:40)+'" autocomplete="off" value="'+esc(p[e-1])+'"></label>'+
  (e>1?'<label class="ff">Verschieben nach<select id="kziel"><option value="">bleibt hier</option>'+Z.map(([z,t])=>'<option value="'+pa(z)+'">'+esc(t)+'</option>').join('')+'</select></label>':'')+
  '<div id="emeld"></div><div class="zeile"><button class="haupt" id="kok">Speichern</button><button id="kzu">Abbrechen</button><button id="kweg"'+(letztes?' disabled':'')+'>Löschen</button></div>',()=>{
  const los=()=>{const z=$('kziel')&&$('kziel').value,m=knotenName(p,$('kn').value);if(m){$('emeld').textContent=m;return}const q=[...p.slice(0,-1),nameSauber($('kn').value,e===1)];
    if(z){const w=knotenHin(q,JSON.parse(z));if(w){faecherNeu();$('emeld').textContent=w;return}FB2.auf.add(JSON.stringify(JSON.parse(z).slice(0,1)));FB2.auf.add(z)}
    for(const k of [...FB2.auf]){const a=JSON.parse(k);if(p.every((x,i)=>a[i]===x)){FB2.auf.delete(k);FB2.auf.add(JSON.stringify([...q,...a.slice(e)]))}}faecherNeu();zurueck()};
  $('kok').onclick=los;$('kn').onkeydown=ev=>{if(ev.key==='Enter')los()};$('kzu').onclick=zurueck;
  $('kweg').onclick=()=>{const weg=()=>{knotenWeg(p);faecherNeu();zurueck()};if(!n){weg();return}
   dlg('<h2>Sicher?</h2><div>„'+esc(p[e-1])+'“ mit '+anzahl(n)+' löschen? Der Lernstand dazu geht verloren und kommt nur aus einer Sicherung zurück.</div><div class="zeile"><button class="haupt" id="dja">Löschen</button><button id="dnein">Abbrechen</button></div>',()=>{$('dja').onclick=weg;$('dnein').onclick=()=>dlgKnoten(p,rolle)})}})}
function dlgVorlagen(){dlg('<h2>Vorlagen</h2><div>Fächer mit Fragen bleiben. Leere Fächer werden durch die Vorlage ersetzt. Danach kannst du alles ändern.</div><div class="wgross">'+
  Object.entries(VORLAGEN).map(([k,v],i)=>'<button data-v="'+k+'"><b>'+'AB'[i]+'</b><span><span class="t">'+v.n+'</span><span class="m">'+v.f.map(f=>esc(f.n)).join(', ')+'</span></span></button>').join('')+'<button data-v="leer"><b>C</b><span><span class="t">Leer</span><span class="m">nur ein eigenes Fach, den Rest legst du selbst an</span></span></button></div><div class="zeile"><button id="kzu">Zurück</button></div>',()=>{
  $('kzu').onclick=()=>dlgFaecher();const nimm=V=>{vorlageNehmen(V);FB2.auf.clear();faecherNeu();dlgFaecher()};
  $('dlgk').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>b.dataset.v==='leer'?dlg('<h2>Dein erstes Fach</h2><label class="ff">Name<input type="text" id="kn" maxlength="40" autocomplete="off"></label><div id="emeld"></div><div class="zeile"><button class="haupt" id="kok">Anlegen</button><button id="kzu">Abbrechen</button></div>',()=>{
   const los=()=>{const n=nameSauber($('kn').value,true);if(!n){$('emeld').textContent='Der Name fehlt noch.';return}nimm({f:[{n,t:[]}]})};$('kok').onclick=los;$('kn').onkeydown=e=>{if(e.key==='Enter')los()};$('kzu').onclick=dlgVorlagen;$('kn').focus()}):nimm(VORLAGEN[b.dataset.v]))})}

/* ---------- Sicherung: innen JSON, außen eine gewöhnliche Textdatei. Prüfen und Übernehmen: einlesen.js ---------- */
const datumText=t=>{const d=new Date(t);return d.getDate()+'. '+MONATE[d.getMonth()]+' '+d.getFullYear()};
function gesichert(){LR.daten.gesichert=Date.now();speichern();if($('dletzt'))$('dletzt').textContent=letzteSicherung()}
function letzteSicherung(){const g=LR.daten.gesichert;return g?'Letzte Sicherung: '+datumText(g)+'.':'Noch keine Sicherung gespeichert.'}
/* Erinnerung: höchstens einmal in sieben Tagen, erst wenn seit 14 Tagen Gelerntes nicht gesichert ist */
function sicherungFehlt(j=Date.now()){const alt=14*864e5,T=Object.keys(spiel().tage).sort();if(LR.daten.fragen.length<10&&!pTexte().length||!T.length)return false;const g=LR.daten.gesichert||0,seit=T.find(t=>+new Date(t+'T00:00:00')>g);return !!seit&&j-new Date(seit+'T00:00:00')>alt}
function sicherungErinnern(){if(!sicherungFehlt()||Date.now()-(LR.daten.erinnert||0)<7*864e5)return;if(LR.runde||!$('dlg').hidden||unterwegs()){setTimeout(sicherungErinnern,30000);return}LR.daten.erinnert=Date.now();speichern();toast('Tipp: Lernstand sichern unter Meine Fächer → Daten')}
