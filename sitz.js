/* LearningSpace – Perspektive „Captain im Sessel“ (Probe, Plan: docs/lernraum-perspektive.md).
   Vor einem Warp, einer Runde und beim Bedienen eines Monitors geht der Captain zum Sessel und sieht dann aus Sitzhöhe nach vorn. Dialoge ändern die Perspektive nie.
   Abschalten: Einstellungen → Perspektive. Die Kamera rechnet weiter vom Standplatz aus (K.basis); hier kommt nur der Versatz dazu. */
'use strict';
const SITZ={an:false,k:0,f:1,dann:null,wahl:true,seit:-1e9,dauer:1.5,auge:[0,1.95,.95],sicht:58,jetzt:[0,CEY,CEZ],box:null};
try{SITZ.wahl=localStorage.getItem('lernraum_sitz')!=='0'}catch(_){}
/* Weg des Auges in Brückenmaß: rechts um den Sessel herum, zuletzt hinsetzen */
function sitzOrt(k){const g=glatt(0,1,k),u=1-g,b=(p,q,r,s)=>u*u*u*p+3*u*u*g*q+3*u*g*g*r+g*g*g*s,A=SITZ.auge,schritt=Math.abs(Math.sin(k*Math.PI*4.5))*.05*glatt(0,.12,k)*(1-glatt(.6,.75,k));
 return [b(0,.5,1.9,A[0]),mix(CEY,A[1],glatt(.62,1,k))+schritt,b(CEZ,3.2,.5,A[2])]}
const sitzGeht=()=>SITZ.k!==(SITZ.an?1:0);
function setzen(){if(SITZ.an)return;SITZ.an=true;SITZ.seit=performance.now();SCHILDAN.an=false;K.blick.x=K.blick.y=0;K.nah=1;sitzKnopf()}
function aufstehen(){SITZ.dann=null;if(!SITZ.an)return;SITZ.an=false;SITZ.seit=performance.now();K.blick.x=K.blick.y=0;K.nah=1;WELT.heiss=null;sitzKnopf()}
/* erst setzen, dann f ausführen: true = f kommt später von selbst. false = sofort weitermachen (sitzt schon, Außenansicht, abgeschaltet) */
function sitzDann(f){if(!SITZ.wahl||!tHoch||K.modus!=='bruecke'||LR.runde||SITZ.an&&SITZ.k>=1)return false;setzen();SITZ.dann=f;return true}
function sitzUm(){if(!SITZ.wahl||K.modus!=='bruecke'||LR.runde||!$('dlg').hidden)return;if(SITZ.an)aufstehen();else setzen()}
function sitzWahl(an){SITZ.wahl=an;try{localStorage.setItem('lernraum_sitz',an?'1':'0')}catch(_){}if(!an)aufstehen();sitzKnopf()}
function sitzKnopf(){const b=$('bsitz');if(b){b.textContent=SITZ.an?'Aufstehen':'Hinsetzen';b.hidden=!SITZ.wahl}}
function sitzSchritt(dt,f){SITZ.k=klemm(SITZ.k+(SITZ.an?dt:-dt)/SITZ.dauer);/* in der Runde und draußen führt die gewohnte Kamera */SITZ.f+=((K.modus==='bruecke'&&!LR.runde?1:0)-SITZ.f)*f;
 const o=sitzOrt(SITZ.k);SITZ.jetzt=o.map((x,i)=>mix([0,CEY,CEZ][i],x,SITZ.f));
 /* der Sessel dreht sich nach vorn und folgt im Sitzen dem Blick */const s=BR.sessel;if(s)s.rotation.y=mix(-.68,K.bl.x,glatt(.35,1,SITZ.k));
 /* im Sitzen steckt die Kamera in der Klickfläche: ganz abschalten, sonst fängt sie jeden Klick ab (isPickable genügt nicht, treffer() prüft nur isEnabled) */if(BR.sitzbox&&BR.sitzbox.isEnabled(false)===SITZ.an)BR.sitzbox.setEnabled(!SITZ.an);
 if(SITZ.dann&&SITZ.k>=1){const d=SITZ.dann;SITZ.dann=null;if($('dlg').hidden&&K.modus==='bruecke'&&!LR.runde)d()}}
/* Seitenmonitore im Sitzen: kleiner, links und rechts neben der Fenstermitte über den vorderen Konsolen */
function sitzSchirm(n,hh){const w=(n==='kurs'?1:-1)*Math.max(rad(12),Math.min(rad(33),hh-rad(12.5))),e=rad(-11.5),l=2.9,A=SITZ.auge;return {p:[A[0]+Math.cos(e)*Math.sin(w)*l,A[1]+Math.sin(e)*l,A[2]-Math.cos(e)*Math.cos(w)*l],r:[e,-w],m:.54}}
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='s'||e.ctrlKey||e.altKey||e.metaKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))return;sitzUm()});
