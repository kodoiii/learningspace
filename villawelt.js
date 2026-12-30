/* LearningSpace – Römische Villa als Themenwelt: verbindet den Lernkern (lernraum.html) mit der Villa (golf.js). Stellt dieselben Namen bereit wie das Raumschiff, siehe Kopf von welten.js; Vorbild laborwelt.js. Ohne Babylon.js.
   Säulenhalle (a): Blick aufs Meer bleibt frei (Wunsch des Nutzers). Linke Wand Steckkalender und Punktestand, rechte Wand das gewählte Fach und was dran ist; Rückwand 14 Lorbeerkränze = 14 Erfolge. Bibliothek (b): Schriftrolle = Lesepult, Regale = Grammatikbibliothek.
   Atrium (c): je Fach ein Mosaik mit 100 Feldern, links Fach 1–4, rechts 5–8; ein farbiges Feld = 1 % sitzt (abgerundet, streng linear). Sitzt alles: feine Goldlinie. Die Lampe darunter brennt nach dem Sieg über den Endgegner.
   Endgegner = Sturm über dem Golf, er klart mit jedem Treffer im selben Verhältnis auf. Gemalt wird eine Wand nur, wenn sich ihr Inhalt ändert. Maße der Wände: GNEU, GKRANZ in golf.js. */
'use strict';
const WELT={inseln:new Map(),kristalle:new Map(),aktiv:null,boss:null,fach:'',gewaehlt:false,ladezeit:0};
/* der Lernkern fragt damit nach Brücke, Sessel, Himmel und Besuch: hier immer „drinnen“ und nichts davon */
const K={modus:'bruecke',feldAuf:null,soll:{ziel:{y:0},el:0}},HA={an:false},HB={wahl:0,namen:false},SITZ={wahl:false,an:false},CREW={an:false},BR={},S3={};
let tHoch=0,tAlt=0;
/* Rechenhelfer wie in raum.js, golf.js braucht sie */
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const viGrafik=()=>{try{const g=JSON.parse(localStorage.getItem('lernraum_grafik')||'{}');return g&&typeof g==='object'?g:{}}catch(_){return {}}};
const viMerken=o=>{try{localStorage.setItem('lernraum_grafik',JSON.stringify({...viGrafik(),...o}))}catch(_){}};
const GRAFIK={stufe:(g=>!g.auto&&[0,1,2,3].includes(g.stufe)?g.stufe:pcOder(2,1))(viGrafik())},TAKTE={ruhe:0,wach:0,sparsam:false};
function grafikWahl(s){GRAFIK.stufe=klemm(+s||0,0,3);viMerken({stufe:GRAFIK.stufe,auto:false});golfWach()}
function sparsam(an){TAKTE.sparsam=!!an}
function sparsamWahl(an){sparsam(an);viMerken({sparsam:TAKTE.sparsam})}
const unterwegs=()=>!!(GOLF.gang||VI.folge),sitzDann=()=>false,sitzKnopf=()=>{},uniformArt=()=>Promise.resolve('');
const weltHell=f=>{GOLF.hell=f;GOLF.noetig=true};
{const d=document.createElement('div');d.id='villa';d.setAttribute('aria-hidden','true');$('c').before(d);$('c').style.background='none'}

/* ---------- Plätze ---------- */
const VI={o:'meer',s:0,folge:null,wunsch:'',da:false,vor:null,stand:{},sturm:null},VIORTE={meer:['Meer','a'],tafeln:['Tafeln','a'],erfolge:['Erfolge','a'],bibliothek:['Bibliothek','b'],mosaike:['Mosaike','c']};
const viWeit=()=>golfWeit()/GOLF.nah,viAz=(r,s,x)=>Math.atan2(s*x,-s*r);
/* So hinsehen, dass ein Stück Wand (Richtung az, Mitte z m über dem Boden, b × h m, d m entfernt) eine freie Bildfläche [x0,y0,x1,y1] füllt */
function viZeig(az,z,b,h,d,F){const W=innerWidth,H=innerHeight,k=([x0,y0,x1,y1])=>Math.min((x1-x0)/b,(y1-y0)/h);
 if(!F){/* neben der Leiste oder unter Leiste und Knöpfen, je nachdem, wo es größer wird */const l=$('feld').getBoundingClientRect(),s=$('stat').getBoundingClientRect(),A=[l.right+12,s.bottom+10,W-10,H-14],B=[10,Math.max(l.bottom,s.bottom)+10,W-10,H-14];F=k(A)>k(B)?A:B}
 const nah=klemm(W/2/(k(F)*d*viWeit()),.28,1),f=W/2/(viWeit()*nah);return {dreh:az-Math.atan(((F[0]+F[2])/2-W/2)/f),nah,neig:Math.atan((z-1.65)/d)+Math.atan(((F[1]+F[3])/2-H/2)/f)}}
/* Blicke je Platz; ein zweiter Druck auf den Knopf zeigt den nächsten (links, rechts; hochkant jede Tafel einzeln) */
function viBlicke(o){
 if(o==='tafeln')return golfHoch()?[[-1.45,-1],[1.45,-1],[-1.45,1],[1.45,1]].map(([r,s])=>viZeig(viAz(r,s,10.17),1.8,2.6,1.75,10.27)):[-1,1].map(s=>viZeig(viAz(0,s,10.17),1.8,5.5,1.75,10.17));
 if(o==='erfolge')return [1,-1].map(s=>viZeig(s*rad(135.5),1.8,2.95,2.1,5.6));
 if(o==='mosaike')return [-1,1].map(s=>viZeig(viAz(-s*.4,s,5.972),1.86,2.25,2.3,5.98));
 return [{dreh:GORTE[VIORTE[o][1]].blick(),nah:1}]}
const weltKnoepfe=()=>Object.keys(VIORTE).map(o=>'<button data-ort="'+o+'"'+(VI.o===o?' aria-current="true"':'')+'>'+VIORTE[o][0]+'</button>').join('');
$('stat').addEventListener('click',e=>{const b=e.target.closest('[data-ort]');if(b&&tHoch&&!unterwegs()&&!LR.runde)viGehe(b.dataset.ort)});
function viDrehen(z){GOLF.soll=nahe(GOLF.dreh,0)+z.dreh;GOLF.soll=GOLF.dreh+(nahe(GOLF.dreh,z.dreh)-GOLF.dreh);GOLF.nahsoll=z.nah;GOLF.neigsoll=z.neig||0;golfWach()}
const viSeite=()=>faecherListe().findIndex(o=>o.fach===WELT.fach)>3?1:0;
function viGehe(o,s){const [,ort]=VIORTE[o],B=viBlicke(o);
 if(!GOLF.rund&&o!=='meer'||!VI.da&&['tafeln','erfolge','mosaike'].includes(o)){VI.wunsch=o;toast('Die Villa wird geladen …');return}VI.wunsch='';
 /* zum ersten Mal: bei den Mosaiken auf die Seite des gewählten Fachs, sonst links */
 s=s??(VI.o===o?(VI.s+1)%B.length:o==='mosaike'?viSeite():0);VI.s=s%B.length;VI.o=o;viReise(ort,B[VI.s]);feldMalen();
 if(o==='bibliothek')try{if(!localStorage.getItem('lernraum_villa')){localStorage.setItem('lernraum_villa','1');toast(pcOder('Klick','Tipp')+' auf die Schriftrolle: Lesepult. Auf die Regale: Grammatik',false,true)}}catch(_){}}
function viReise(ort,z){if(GOLF.ort===ort){viDrehen(z);return}if(GORTE[GOLF.ort].weg.includes(ort)){golfGehen(ort,z);return}
 /* durch die Bibliothek hindurch */VI.folge={ort,z};golfGehen('b',{dreh:ort==='c'?Math.PI:0,nah:1})}
const viOrtName=()=>({a:'meer',b:'bibliothek',c:'mosaike'})[GOLF.ort];
/* golf.js: ein Gang ist zu Ende */
function villaDa(G){const F=VI.folge;VI.folge=null;if(F){golfGehen(F.ort,F.z);if(GOLF.gang)return}if(G.z2===1&&!G.ziel)VI.o=viOrtName();if(G.ziel&&G.ziel.neig)GOLF.neigsoll=G.ziel.neig;if(VI.danach){const f=VI.danach;VI.danach=null;f()}feldMalen()}
/* golf.js: Tür angetippt */
function villaTuer(n){if(LR.runde)rundeZu();VI.o=({a:'meer',b:'bibliothek',c:'mosaike'})[n];golfGehen(n,viBlicke(VI.o)[n==='c'?viSeite():0]);if(n==='c')VI.s=viSeite();feldMalen()}

/* ---------- Fach wechseln, Runde, Endgegner ---------- */
function weltBauen(){const G=gliederung(),F=faecherListe();if(!F.some(o=>o.fach===WELT.fach)||G.size&&!G.has(WELT.fach)&&!WELT.gewaehlt)WELT.fach=(F.find(o=>G.has(o.fach))||F[0]).fach;konsolenMalen()}
function reise(fach){if(fach===WELT.fach||!faecherListe().some(o=>o.fach===fach))return false;WELT.fach=fach;WELT.gewaehlt=true;if(!LR.runde)ton('piep');konsolenMalen();return true}
function kristallSetzen(){konsolenMalen()}
function feier(){konsolenMalen()}
/* Runde: im Atrium sieht man über der Fragekarte das Mosaik des Fachs wachsen, sonst lernt man mit Blick aufs Meer (in der Bibliothek bleibt man) */
function flieg(){if(WELT.boss||unterwegs())return;if(!VI.vor)VI.vor={ort:GOLF.ort,o:VI.o,s:VI.s,dreh:GOLF.soll,nah:GOLF.nahsoll,neig:GOLF.neigsoll};
 if(GOLF.ort==='c'){/* seine Reihe, hochkant nur sein Mosaik, in den Streifen über der Karte */VI.o='mosaike';VI.s=viSeite();const i=Math.max(0,faecherListe().findIndex(o=>o.fach===WELT.fach))%4,s=VI.s?1:-1,h=golfHoch(),r=-s*.4+(h?i%2-.5:0);viDrehen(viZeig(viAz(r,s,5.972),i<2?2.4:1.34,h?1.05:2.1,1.08,5.98,[8,innerHeight*.02,innerWidth-8,innerHeight*(h?innerWidth<560?.28:.42:.47)]))}
 else if(GOLF.ort==='a'){VI.o='meer';viDrehen(viBlicke('meer')[0])}}
function heim(){const V=VI.vor;if(!V||unterwegs()&&!GOLF.gang)return;VI.vor=null;const zurueck=()=>{VI.o=V.o;VI.s=V.s;if(GOLF.ort===V.ort)viDrehen(V);else golfSprung(V.ort,V);feldMalen()};if(GOLF.gang)VI.danach=zurueck;else zurueck()}
function bossZeigen(){VI.vor=VI.vor||{ort:GOLF.ort,o:VI.o,s:VI.s,dreh:GOLF.soll,nah:GOLF.nahsoll,neig:GOLF.neigsoll};WELT.boss={};const z=viBlicke('meer')[0];VI.o='meer';
 viSturmHolen().then(()=>{if(WELT.boss)viSturm()});if(GOLF.ort==='a')viDrehen(z);else if(!GOLF.gang)golfSprung('a',z)}
function viSturm(){const b=LR.runde&&LR.runde.boss;GOLF.sturmsoll=WELT.boss&&b&&!LR.runde.ende?b.hp/b.max:0;golfWach()}
function bossWeg(){if(!WELT.boss)return;WELT.boss=null;GOLF.sturmsoll=0;golfWach()}
function bossTreffer(){ton('treffer');viSturm()}
function bossLacht(){ton('nok');golfWach()}
function bossBesiegt(){bossWeg();feier()}
/* Halle ohne Sonne erst beim ersten Sturm; fehlt das Bild, stürmt es nur draußen */
function viSturmHolen(){return VI.sturm=VI.sturm||golfLaden('villasturm.js','VILLASTURM').then(()=>golfBildHolen(VILLASTURM.as)).then(b=>{if(GOLF.g)golfTex('hs',b)}).catch(f=>{console.warn('Sturm',f);VI.sturm=null})}

/* ---------- Was an den Wänden steht ---------- */
function viInhalt(){const j=Date.now(),Q=LR.daten.fragen,s=spiel(),mi=mittag(),woche=Array.from({length:7},(_,i)=>{const d=new Date(mi);d.setDate(d.getDate()+i);return {k:tagKey(+d),w:['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()],n:0,p:[]}});
 let dran=0;const F=faecherListe().map(({fach})=>{const t=pruefTage(fach);return {n:fach,alle:0,sitzt:0,dran:0,pruef:t!=null&&t>=0?t:null,sieg:!!s.erfolge['boss:'+fach]}}),M=new Map(F.map(f=>[f.n,f]));
 for(const q of Q){const f=M.get(q.fach);if(!f)continue;const jetzt=!q.box||faellig(q,j)||eilig(q.fach,3)&&q.box<4;f.alle++;if(q.box>=4)f.sitzt++;if(jetzt){f.dran++;dran++}if(q.box){const k=tagKey(Math.max(q.faellig,j)),t=woche.find(x=>x.k===k);if(t)t.n++}}
 for(const f of F)if(f.pruef!=null&&f.pruef<7)woche[f.pruef].p.push(f.n);
 for(const f of F)f.p=f.alle?Math.floor(100*f.sitzt/f.alle):0;const lv=level(s.xp),f=M.get(WELT.fach)||F[0];
 return {L:{woche:woche.map(({w,n,p})=>({w,n,p})),lv,xp:(s.xp-levelXp(lv))/(levelXp(lv+1)-levelXp(lv)),serie:serie(),heute:s.tage[woche[0].k]||0,ziel:+s.ziel||20},R:{f,dran,alle:Q.length},
  mL:F.slice(0,4).map(viKurz),mR:F.slice(4,8).map(viKurz),kr:ERFOLGE.map(e=>s.erfolge[e[0]]?1:0)}}
const viKurz=f=>({n:f.n,p:f.p,leer:!f.alle,sieg:f.sieg,an:f.n===WELT.fach});
const VIKURZ={erste:'Erste|Runde',perfekt:'Perfekte|Runde',ziel:'Tagesziel|erreicht',serie3:'3 Tage|in Folge',serie7:'7 Tage|in Folge',serie30:'30 Tage|in Folge',gold1:'1 goldener|Mosaikstein',gold25:'25 goldene|Mosaiksteine',ant100:'100|Antworten',ant500:'500|Antworten',ant1000:'1000|Antworten',boss:'Endgegner|besiegt',lv5:'Level 5|erreicht',lv10:'Level 10|erreicht'};
const VIWAND={L:['iaL',2160,640,viTafelnL],R:['iaR',2160,640,viTafelnR],mL:['icL',1224,1272,viMosaike],mR:['icR',1224,1272,viMosaike],kr:['ikr',2048,512,viKraenze]};
function konsolenMalen(){if(!VI.da||!GOLF.g)return;const I=viInhalt();for(const k in VIWAND){const t=JSON.stringify(I[k]);if(t===VI.stand[k])continue;VI.stand[k]=t;const [n,w,h,f]=VIWAND[k],c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),I[k],w,h);viTex(n,c,k==='kr');c.width=c.height=1;GOLF.noetig=true}}
function viTex(n,q,alpha){golfFrei(n);const g=GOLF.g;g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,GOLF.tex[n]=g.createTexture());g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!alpha);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,q);const mal=n[0]==='i';if(mal)g.generateMipmap(g.TEXTURE_2D);
 for(const [k,w] of [[g.TEXTURE_MIN_FILTER,mal?g.LINEAR_MIPMAP_LINEAR:g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,w)}

/* ---------- Schrift und Wachs ---------- */
const VISCHRIFT='"Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif',VF={hell:'#fbeecb',matt:'#cdb88c',tinte:'#3a2a1c',rot:'#a03a26',gold:'#e0b04a',gruen:'#5d7a3c'};
function viText(x,t,X,Y,gr,f,o={}){x.font=(o.fett||600)+' '+gr+'px '+VISCHRIFT;x.fillStyle=f;x.textAlign=o.wo||'left';x.textBaseline='alphabetic';t=String(t);let g=gr;if(o.breit)while(x.measureText(t).width>o.breit&&g>gr*.62){g-=2;x.font=(o.fett||600)+' '+g+'px '+VISCHRIFT}const Z=[...t];while(o.breit&&Z.length>1&&x.measureText(t).width>o.breit){Z.pop();t=Z.join('').trimEnd()+'…'}x.fillText(t,X,Y)}
function viWachs(x,X,Y,B,H,seed){const R=zufall(seed);x.fillStyle='#33231a';x.fillRect(X,Y,B,H);x.save();x.beginPath();x.rect(X,Y,B,H);x.clip();for(let i=0;i<90;i++){x.strokeStyle=R()<.5?'rgba(255,220,170,.035)':'rgba(0,0,0,.09)';x.lineWidth=2+R()*16;const y=Y+R()*H,a=X+R()*B;x.beginPath();x.moveTo(a,y);x.lineTo(a+80+R()*340,y+(R()-.5)*26);x.stroke()}x.restore()}
const viBalken=(x,X,Y,B,H,k,f)=>{x.strokeStyle=VF.matt;x.lineWidth=3;x.strokeRect(X,Y,B,H);x.fillStyle=f;x.fillRect(X+5,Y+5,Math.max(0,(B-10)*klemm(k)),H-10)};
/* zwei Felder je Wand, 2,28 × 1,38 m, Mitte 1,45 m links und rechts; 400 Bildpunkte je Meter */
const VIF=[[40,40,920,560],[1200,40,920,560]];
function viTafelnL(x,d){{const [X,Y,B,H]=VIF[0];x.fillStyle='#cfc5ae';x.fillRect(X-10,Y-10,B+20,H+20);viText(x,'Die nächsten 7 Tage',X+B/2,Y+66,50,VF.rot,{wo:'center'});const b=(B-60)/7,max=Math.max(1,...d.woche.map(t=>t.n)),u=Y+H-108,ho=250;
  /* Steckkalender: je Tag ein Loch mit Pflock, darüber eine Säule genau im Verhältnis zur Zahl der Fragen */
  d.woche.forEach((t,i)=>{const m=X+30+b*(i+.5);if(!i){x.fillStyle='#e6cf98';x.fillRect(m-b/2+3,Y+92,b-6,H-108)}const h=ho*t.n/max;x.fillStyle=t.p.length?VF.rot:'#6f8a4a';x.fillRect(m-30,u-h,60,h);x.fillStyle=VF.tinte;x.fillRect(m-42,u,84,3);viText(x,t.n,m,u-h-12,42,VF.tinte,{wo:'center'});viText(x,i?t.w:'heute',m,Y+H-44,i?46:38,t.p.length?VF.rot:VF.tinte,{wo:'center'});
   x.beginPath();x.arc(m,Y+H-20,i?7:13,0,7);x.fillStyle=i?'#8b7a5a':'#8a4f22';x.fill();if(!i){x.beginPath();x.arc(m-3,Y+H-24,5,0,7);x.fillStyle='#d79a55';x.fill()}if(t.p.length)viText(x,'Prüfung',m,Y+122,30,VF.rot,{wo:'center',breit:b-4})})}
 {const [X,Y,B,H]=VIF[1];viWachs(x,X-10,Y-10,B+20,H+20,5);viText(x,'Level '+d.lv,X+50,Y+120,104,VF.hell);viBalken(x,X+50,Y+160,B-100,34,d.xp,VF.matt);viText(x,'Heute',X+50,Y+320,64,VF.matt);viText(x,d.heute+' / '+d.ziel,X+B-50,Y+328,96,d.heute>=d.ziel?VF.gold:VF.hell,{wo:'right'});viBalken(x,X+50,Y+362,B-100,34,d.heute/d.ziel,VF.hell);viText(x,d.serie+(d.serie===1?' Tag':' Tage')+' in Folge',X+50,Y+H-46,70,VF.hell)}}
function viTafelnR(x,d){const f=d.f;{const [X,Y,B,H]=VIF[0];viWachs(x,X-10,Y-10,B+20,H+20,9);viText(x,f.n,X+50,Y+120,100,VF.hell,{breit:B-100});if(!f.alle){viText(x,'noch keine Fragen',X+50,Y+270,66,VF.matt);viText(x,'Fragen holen',X+50,Y+H-50,72,VF.gold)}else{viText(x,f.p+' % sitzt',X+50,Y+260,92,VF.hell);viBalken(x,X+50,Y+296,B-100,40,f.sitzt/f.alle,f.sitzt===f.alle?VF.gold:VF.hell);viText(x,f.pruef!=null?'Prüfung '+(f.pruef===0?'heute':f.pruef===1?'morgen':'in '+f.pruef+' Tagen'):f.dran+' dran',X+50,Y+418,60,f.pruef!=null&&f.pruef<=3?'#ff9a7a':VF.matt,{breit:B-100});viText(x,'Runde starten',X+50,Y+H-46,72,VF.gold)}}
 {const [X,Y,B,H]=VIF[1];viWachs(x,X-10,Y-10,B+20,H+20,13);viText(x,'Heute dran',X+B/2,Y+110,80,VF.matt,{wo:'center'});if(!d.alle)viText(x,'noch keine Fragen',X+B/2,Y+330,80,VF.hell,{wo:'center'});else if(!d.dran)viText(x,'alles geschafft',X+B/2,Y+340,104,VF.gold,{wo:'center'});else{viText(x,d.dran,X+B/2,Y+390,270,VF.hell,{wo:'center'});viText(x,d.dran===1?'Frage':'Fragen',X+B/2,Y+H-54,76,VF.hell,{wo:'center'})}}}

/* ---------- Mosaike: 100 × 100 Steine, 10 × 10 Felder; gefüllt von unten links Reihe für Reihe ---------- */
const VP=[[226,214,184],[42,38,38],[150,58,38],[200,142,54],[62,112,138],[96,120,74],[156,188,190],[238,232,214],[120,84,56]];
/* Bilder je Fach auf 100 × 100: f = Farbe aus VP, v = Vieleck, o = Ellipse, l = Linie */
const VIB=(()=>{const mal=(g,F)=>x=>{const f=n=>'rgb('+VP[n]+')',v=(n,...P)=>{x.fillStyle=f(n);x.beginPath();for(let i=0;i<P.length;i+=2)x.lineTo(P[i],P[i+1]);x.fill()},o=(n,X,Y,a,b=a,w=0,s=0,e=7)=>{x.fillStyle=f(n);x.beginPath();x.ellipse(X,Y,a,b,w,s,e);x.fill()},l=(n,b,...P)=>{x.strokeStyle=f(n);x.lineWidth=b;x.lineCap='round';x.lineJoin='round';x.beginPath();for(let i=0;i<P.length;i+=2)x.lineTo(P[i],P[i+1]);x.stroke()},r=(n,b,X,Y,a,s=0,e=7)=>{x.strokeStyle=f(n);x.lineWidth=b;x.beginPath();x.arc(X,Y,a,s,e);x.stroke()};x.fillStyle=f(g);x.fillRect(0,0,100,100);F({f,v,o,l,r,x})};
 const wellen=(l,y,n=7)=>{for(let j=0;j<3;j++)for(let i=0;i<8;i++)l(n,2,10+i*12-j*5,y+j*8,13+i*12-j*5,y-2+j*8,17+i*12-j*5,y+j*8)};
 return {mathe:mal(0,({v,r,l,o})=>{r(2,4,50,50,34);v(3,50,16,79.5,67,20.5,67);v(7,50,30,67,60,33,60);r(4,3,50,50,17);o(1,50,50,3)}),
  physik:mal(6,({v,o,l,r})=>{l(8,5,22,16,78,16);l(1,2,50,16,30,66);l(1,2,50,16,70,66);l(8,3,50,16,50,74);o(6,50,74,1);o(3,30,68,10);o(2,50,76,10);o(3,70,68,10);r(1,2,50,16,66,.95,2.2)}),
  chemie:mal(0,({v,o,l})=>{v(6,43,18,57,18,57,42,79,80,74,86,26,86,21,80,43,42);v(2,35.5,57,64.5,57,78,81,74,85,26,85,22,81);l(1,3,43,18,43,42,21,80,26,86,74,86,79,80,57,42,57,18);l(8,5,39,17,61,17);o(3,42,70,4);o(3,56,76,5);o(3,52,63,3)}),
  biologie:mal(4,({v,o,l})=>{wellen(l,16,6);v(2,76,50,93,34,89,50,93,66);o(3,48,50,33,18);v(2,40,33,58,24,64,35);v(2,42,67,56,75,60,65);for(let i=0;i<4;i++)l(2,2,42+i*9,40,46+i*9,50,42+i*9,60);l(1,2,30,38,34,50,30,62);o(7,25,46,5);o(1,25,46,2.4)}),
  englisch:mal(6,({v,o,l})=>{v(4,0,72,100,72,100,100,0,100);wellen(l,78);v(8,12,62,88,58,78,78,24,78);v(2,14,66,86,63,84,68,17,70);l(1,3,50,16,50,62);v(7,26,22,74,22,69,52,31,52);v(2,38,22,46,22,46,52,40,52);v(2,54,22,62,22,60,52,54,52);l(1,3,24,22,76,22);v(2,50,10,62,14,50,17)}),
  deutsch:mal(5,({v,o,l})=>{v(0,22,24,78,24,78,78,22,78);v(8,16,18,84,18,84,28,16,28);v(8,16,74,84,74,84,84,16,84);for(let i=0;i<5;i++)l(1,2,30,37+i*8,i===4?52:70,37+i*8);v(7,58,68,86,30,92,34,66,72);l(1,2,56,72,88,33)}),
  geschichte:mal(6,({v,o,l})=>{v(5,0,82,100,82,100,100,0,100);v(7,12,74,88,74,92,84,8,84);for(let i=0;i<5;i++){v(7,17+i*15,42,24+i*15,42,24+i*15,74,17+i*15,74);l(8,1.6,20.5+i*15,44,20.5+i*15,73)}v(7,12,34,88,34,88,42,12,42);l(2,3,13,38,87,38);v(3,10,34,50,12,90,34);v(2,24,31,50,17,76,31)}),
  erdkunde:mal(6,({v,o,l})=>{o(3,78,20,9);v(8,4,66,34,34,42,26,56,26,64,35,96,66);v(5,4,66,24,46,36,54,50,46,66,55,78,47,96,66);v(2,42,26,49,34,56,26);v(4,0,66,100,66,100,100,0,100);wellen(l,74);v(7,58,84,62,72,70,84)}),
  latein:mal(3,({v,o,l,r})=>{r(1,4,34,34,11,1.6,4.9);r(1,4,66,34,11,4.5,8);v(1,42,14,58,14,58,20,55,22,55,34,45,34,45,22,42,20);o(2,50,54,21,25);v(1,44,76,56,76,60,87,40,87);v(1,31,44,69,44,71,50,29,50);for(let i=0;i<5;i++)l(0,2,33+i*8,60,37+i*8,55,41+i*8,60)}),
  spanisch:mal(4,({v,o,l})=>{for(let i=0;i<16;i++){const a=i*Math.PI/8,b=.16;v(i%2?2:3,50+42*Math.cos(a),50+42*Math.sin(a),50+22*Math.cos(a+b),50+22*Math.sin(a+b),50+22*Math.cos(a-b),50+22*Math.sin(a-b))}o(2,50,50,24);o(3,50,50,20);o(0,50,50,8)}),
  sport:mal(0,({v,o,l,r})=>{for(let i=0;i<22;i++){const a=2+i*.228;o(i%3?5:4,50+33*Math.cos(a),50+33*Math.sin(a),8,3.4,a+1.2+(i%2?.5:-.5))}v(2,44,80,50,84,56,80,60,94,50,88,40,94);o(8,50,48,17);o(3,50,48,13);o(8,50,48,4)}),
  musik:mal(2,({v,o,l,r})=>{l(3,6,36,74,24,52,28,34,22,18);l(3,6,64,74,76,52,72,34,78,18);l(3,5,22,28,78,28);v(8,30,66,70,66,66,86,34,86);for(let i=0;i<5;i++)l(0,1.6,38+i*6,29,38+i*6,72)}),
  rest:mal(0,({o,r,v})=>{for(let i=0;i<8;i++){const a=i*Math.PI/4;o(i%2?2:4,50+22*Math.cos(a),50+22*Math.sin(a),15,8,a)}o(3,50,50,9);r(1,3,50,50,42)})}})();
const VIART={mathematik:'mathe',bio:'biologie',erdkunde:'erdkunde',geografie:'erdkunde',geographie:'erdkunde',chor:'musik',italienisch:'spanisch',informatik:'mathe'},viArt=n=>{const k=fachNorm(n);return VIB[k]?k:VIART[k]||'rest'};
/* fertige Steinbilder je Motiv: farbig und blass, einmal gerechnet */
const viSteine=art=>viSteine[art]=viSteine[art]||(()=>{const k=document.createElement('canvas');k.width=k.height=100;const y=k.getContext('2d',{willReadFrequently:true});VIB[art](y);const D=y.getImageData(0,0,100,100).data,s=504/100,R=zufall(art.length*77+art.charCodeAt(0));
 return [0,1].map(blass=>{const c=document.createElement('canvas');c.width=c.height=504;const x=c.getContext('2d');x.fillStyle=blass?'#a59b87':'#6d6353';x.fillRect(0,0,504,504);
  for(let j=0;j<100;j++)for(let i=0;i<100;i++){const o=(j*100+i)*4;let b=0,m=1e9;VP.forEach((p,n)=>{const d=(p[0]-D[o])**2+(p[1]-D[o+1])**2+(p[2]-D[o+2])**2;if(d<m){m=d;b=n}});let f=VP[b];const h=.86+R()*.24;if(blass){const g=(f[0]*.3+f[1]*.6+f[2]*.1-128)*.13+192;f=[g,g*.965,g*.89]}/* Fuge zwischen den 100 Feldern etwas breiter, damit man zählen kann */
   const l=i%10===0?1.5:.45,ob=j%10===0?1.5:.45;x.fillStyle='rgb('+f.map(q=>Math.min(255,q*(blass?.95+(h-.98)*.35:h))|0)+')';x.fillRect(i*s+l,j*s+ob,s-l-.35,s-ob-.35)}return c})})();
/* links Fach 1–4, rechts 5–8, je von oben links nach unten rechts */
function viMosaike(x,L){for(let i=0;i<4;i++){const f=L[i],X=(i%2)*600+60,Y=(i<2?0:1)*636+30;x.fillStyle='#8b8272';x.fillRect(X-12,Y-12,528,630);if(!f)continue;const [bunt,blass]=viSteine(viArt(f.n));x.drawImage(blass,X,Y);
  const voll=Math.floor(f.p/10),rest=f.p%10,s=50.4;if(voll)x.drawImage(bunt,0,504-voll*s,504,voll*s,X,Y+504-voll*s,504,voll*s);if(rest)x.drawImage(bunt,0,504-(voll+1)*s,rest*s,s,X,Y+504-(voll+1)*s,rest*s,s);
  if(f.p===100){x.strokeStyle='#ffd25e';x.lineWidth=6;x.strokeRect(X+3,Y+3,498,498)}
  /* Band mit Namen; die Flamme steht über der Lampe rechts */const y=Y+504+6;x.fillStyle=f.an?'#6d2418':'#241e1b';x.fillRect(X-8,y,520,102);viText(x,f.leer?'leer':f.p+' %',X+380,y+64,f.leer?42:56,f.p===100?'#ffd25e':VF.hell,{wo:'right'});x.font='600 '+(f.leer?42:56)+'px '+VISCHRIFT;viText(x,f.n,X+12,y+64,50,VF.hell,{breit:368-x.measureText(f.leer?'leer':f.p+' %').width-30});
  if(f.sieg){const m=X+252+204-39.6,u=y+72,g=x.createRadialGradient(m,u-16,2,m,u-16,74);g.addColorStop(0,'rgba(255,190,90,.75)');g.addColorStop(1,'rgba(255,150,50,0)');x.save();x.beginPath();x.rect(X-8,y,520,102);x.clip();x.fillStyle=g;x.fillRect(m-80,y,160,102);x.fillStyle='#ffc04a';x.beginPath();x.moveTo(m,u-52);x.quadraticCurveTo(m+17,u-18,m,u);x.quadraticCurveTo(m-17,u-18,m,u-52);x.fill();x.fillStyle='#fffbe6';x.beginPath();x.ellipse(m,u-14,5,12,0,0,7);x.fill();x.restore()}}}

/* ---------- Lorbeerkränze: gemalt = erreicht, nur Umriss = offen ---------- */
/* Rückwand: links von der Tür 1–7, rechts 8–14, je vier oben und drei unten; Plätze in Metern im Malfeld einer Seite (3,2 × 1,6) */
const VIK=i=>{const j=i%7,o=j<4,S=[.39,1.07,2.13,2.81],d=i<7?o?S[3-j]:S[6-j]:o?S[j]:S[j-4];return [1024+(i<7?-1:1)*d*320,(o?.40:1.12)*320]};/* je zwei nebeneinander in einem roten Wandfeld */
function viKraenze(x,E){E.forEach((da,i)=>{const [X,Y]=VIK(i),r=72,B=(n,f)=>{for(const s of [-1,1])for(let k=0;k<n;k++){const a=Math.PI/2+s*(.28+k*2.45/n),lx=X+r*Math.cos(a),ly=Y+r*Math.sin(a);for(const q of [-1,1]){x.beginPath();x.ellipse(lx+q*8*Math.cos(a),ly+q*8*Math.sin(a),16,5.4,a+s*(Math.PI/2+q*.5),0,7);f(q)}}};
  if(da){B(11,q=>{x.fillStyle=q>0?'#7f9a4c':'#58763a';x.fill()});x.strokeStyle='#b98f3c';x.lineWidth=3;x.beginPath();x.arc(X,Y,r,Math.PI/2+.25,Math.PI/2-.25+TAU);x.stroke();x.fillStyle='#d9b45c';x.beginPath();x.moveTo(X-4,Y+r);x.lineTo(X-26,Y+r+22);x.lineTo(X-12,Y+r+24);x.lineTo(X,Y+r+4);x.lineTo(X+12,Y+r+24);x.lineTo(X+26,Y+r+22);x.lineTo(X+4,Y+r);x.fill()}
  else{x.strokeStyle='rgba(250,228,186,.85)';x.lineWidth=2.4;B(11,()=>x.stroke())}
  const f=da?'#fff0c4':'#fbeecb',T=VIKURZ[ERFOLGE[i][0]].split('|');viText(x,T[0],X,Y-3,T[0].length>7?25:30,f,{wo:'center',breit:112});viText(x,T[1],X,Y+25,25,f,{wo:'center',breit:98})})}

/* ---------- golf.js: Bilder binden und Maße übergeben ---------- */
function villaMalen(u,ort,gang){const g=GOLF.g,T=GOLF.tex,M=VI.da&&GNEU[ort];g.uniform1f(u.hell,GOLF.hell);if(u.sturm){g.uniform1f(u.sturm,T.hs?GOLF.sturm:GOLF.sturm);golfBinde('hs',T.hs?'hs':'a0')}g.uniform1i(u.neu,M?ort==='a'?1:2:0);if(!M)return;
 g.uniform4f(u.nw,M.x,M.m,M.hb,0);g.uniform4f(u.nf,M.r0,M.rb,M.u,M.o);g.uniform2f(u.ne,...M.e);const s=GOLF.c.width/2/golfWeit(),lod=(p,d)=>Math.max(0,Math.log2(p/(s/d))-.35);g.uniform2f(u.lod,lod(ort==='a'?400:600,M.x),lod(320,5.4));
 golfBinde('pl','p'+ort+'L');golfBinde('pr','p'+ort+'R');golfBinde('il','i'+ort+'L');golfBinde('ir','i'+ort+'R');golfBinde('kr','ikr');golfBinde('kl','pkL');golfBinde('kq','pkR')}
/* die übrige Villa ist da: jetzt die Wandstücke holen und bemalen */
async function villaRund(n=0){const lauf=GOLF.lauf;try{await golfLaden('villaneu.js','VILLANEU');for(const k of ['aL','aR','kL','kR','cL','cR']){const b=await golfBildHolen(VILLANEU[k]);if(lauf!==GOLF.lauf||!GOLF.g)return;viTex('p'+k,b);await new Promise(r=>setTimeout(r,8))}
  VI.stand={};VI.da=true;konsolenMalen();weltVorrat()}catch(f){console.warn('Villa',f);if(n<2&&lauf===GOLF.lauf)setTimeout(()=>villaRund(n+1),[2000,6000][n]);else if(VI.wunsch){VI.wunsch='';toast('Die Wände der Villa lassen sich gerade nicht laden'+(WEB?' – beim ersten Mal braucht es Internet':''),true)}return}
 if(VI.wunsch&&!LR.runde&&!PULT.an&&$('dlg').hidden)viGehe(VI.wunsch)}

/* ---------- Antippen ---------- */
/* Was liegt in dieser Richtung? Gegenstück zu „anbringen“ in golf.js */
function viTreffer(az,el){const o=GOLF.ort,M=GNEU[o];az+=golfSchritt()*Math.cos(az)*Math.abs(Math.cos(az))/GORTE[o].ab;az=nahe(0,0)+((az+Math.PI)%TAU+TAU)%TAU-Math.PI;const g=az*180/Math.PI,dx=Math.sin(az)*Math.cos(el),dz=Math.cos(az)*Math.cos(el),dy=Math.sin(el),s=az<0?-1:1;
 if(o==='b'){const h=el*180/Math.PI;if(g>126&&g<157&&h>-42&&h<-3)return {art:'rolle'};if(Math.abs(g)>58&&Math.abs(g)<164&&h>-24&&h<13)return {art:'regal'};return null}
 if(!VI.da||!M)return null;if(Math.abs(dx)>.3){const t=M.x/Math.abs(dx),r=-s*dz*t+s*M.r0,z=1.65+dy*t;if(Math.abs(r)<M.rb&&z>M.u&&z<M.o)if(o==='a'){if(Math.abs(r)>.2)return {art:s<0?r<0?'kalender':'stand':r<0?'fach':'dran'}}else return {art:'mosaik',i:(s>0?4:0)+(z>1.86?0:2)+(r>0?1:0)}}
 if(o==='a'&&dz<0){const t=GKRANZ.d/-dz,x=dx*t,z=1.65+dy*t,q=(Math.abs(x)-2.75)/3.2;if(q>0&&q<1&&z>1&&z<2.6){const X=(x>0?.5-q*.5:.5+q*.5)*2048,Y=(2.6-z)*320;for(let i=0;i<14;i++){const [a,b]=VIK(i);if(Math.hypot(a-X,b-Y)<105)return {art:'kranz',i}}}}
 return null}
function villaTipp(az,el){if(!tHoch||unterwegs())return;const t=viTreffer(az,el);if(!t)return;if(LR.runde)rundeZu();
 if(t.art==='kalender')dlgKalender();else if(t.art==='stand')dlgZiel();else if(t.art==='fach')fachWaehlen(WELT.fach);else if(t.art==='dran'){if(LR.daten.fragen.length)rundeStarten({});else dlgHinzufuegen()}
 else if(t.art==='mosaik'){const o=faecherListe()[t.i];if(o)fachWaehlen(o.fach)}
 else if(t.art==='kranz'){const [id,,n]=ERFOLGE[t.i],w=spiel().erfolge[id];toast(n+(w?' · '+w.split('-').reverse().join('.'):' · noch offen'))}
 else{pultAuf();if(PULT.an){PULT.lese=t.art==='rolle';PULT.biblio=!PULT.lese;pMalen(true)}}}

/* ---------- Start ---------- */
function weltStarten(){sparsam(viGrafik().sparsam===true);GOLF.hell=hellWert();pultBauen();golfBedienen($('c'));golfAuf();
 if(!TOUCH)$('c').addEventListener('pointermove',e=>{if(e.buttons)return;const t=GOLF.rund&&!GOLF.gang&&!LR.runde&&viTreffer(...golfRicht(e.clientX,e.clientY));$('c').style.cursor=t&&(t.art!=='mosaik'||faecherListe()[t.i])?'pointer':'grab'});
 let n0=0,t0=performance.now();setInterval(()=>{const j=performance.now(),b=Math.round((GOLF.bilder-n0)/(j-t0)*1000),x=b+' Bilder/s · '+(GOLF.c?GOLF.c.width+' × '+GOLF.c.height:'')+(TAKTE.sparsam?' · sparsam':'')+' · '+(b?'Bewegung':istDa()?'Ruhe':'Hintergrund');if($('fps').textContent!==x)$('fps').textContent=x;n0=GOLF.bilder;t0=j},1000)}
/* golf.js: das erste Bild steht (auch nach einem Neuaufbau) */
function villaBereit(){VI.da=false;VI.stand={};VI.sturm=null;VI.folge=null;VI.o='meer';GOLF.nah=GOLF.nahsoll=1;if(tHoch)return;tHoch=performance.now();WELT.ladezeit=tHoch/1000;feldMalen();$('start').classList.add('weg');setTimeout(()=>$('start').remove(),900);webSpeicher();setTimeout(sicherungErinnern,12000);setTimeout(bilderAufraeumen,20000)}
