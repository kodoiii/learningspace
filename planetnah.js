/* LearningSpace – Anflug auf einen Planeten (aus system.js): Kugel mit Tag- und Nachtseite, sein Stern in richtiger Größe am Himmel.
   Fremde Planeten: Aussehen aus Größe und Temperatur abgeleitet, immer als „So könnte er aussehen“ gekennzeichnet; keine Lichter, keine Ringe, keine Monde.
   Unser Sonnensystem: echte Karten (sonnensystem.js, erst beim ersten Anflug), Lage der Achse und Drehung nach IAU, also die Seite, die gerade wirklich beleuchtet ist.
   PN.ziel: Planet (Nr. in SY.P) oder -1. Kamera kreist dann um ihn; Abstand weiter SY.d (AE). Gezeichnet wird mit planetBauen in Schiffsnähe, im richtigen Blickwinkel. */
'use strict';
const PN={ziel:-1,q:null,welt:null,reise:null,v:0,danach:-1,sys:0,gegen:false,laedt:false,RE:4.2635e-5};   /* RE: Erdradius in AE */
/* Nordpol (Rektaszension, Deklination), Nullmeridian und Drehung in Grad je Tag: IAU WGCCRE, ohne kleine Schwankungen */
const PN_DREH={Merkur:[281.01,61.42,329.6,6.1385108],Venus:[272.76,67.16,160.2,-1.4813688],Erde:[0,90,190.147,360.9856235],Mars:[317.68,52.89,176.63,350.89198226],Jupiter:[268.06,64.5,284.95,870.536],Saturn:[40.59,83.54,38.9,810.7939024],Uranus:[257.31,-15.18,203.81,-501.1600928],Neptun:[299.36,43.46,253.18,536.3128492]};
const PN_SONNE={Merkur:{art:9,karte:'merkur',text:'Karte aus Aufnahmen der Raumsonde MESSENGER.'},Venus:{art:10,f:[0xc8bc9c,0xbcac88,0xb4a27c],l:0xfff0d0,luft:.7,text:'Dichte Wolken verdecken die ganze Oberfläche. Nachgezeichnet, im sichtbaren Licht ist fast nichts zu erkennen.'},Erde:{art:9,karte:'erde',nacht:1,l:0x6fb0ff,luft:1,text:'Karte aus Satellitenbildern, ohne Wolken. Tag und Nacht wie gerade jetzt.'},Mars:{art:9,karte:'mars',l:0xe0a888,luft:.25,text:'Karte aus Aufnahmen der Viking-Sonden.'},
 Jupiter:{art:9,karte:'jupiter',l:0xffe0b8,luft:.3,abpl:.935,text:'Karte des Hubble-Teleskops von 2025. Die Wolken haben sich seitdem weiterbewegt.'},Saturn:{art:9,karte:'saturn',l:0xffe6b8,luft:.2,abpl:.902,ring:[1.24,2.27,0xd9c8a8],text:'Karte der Raumsonde Cassini; Ringe nachgezeichnet.'},Uranus:{art:10,f:[0x8fb2b8,0x83a8b0,0x99b8bc],l:0xa8e4f0,luft:.45,abpl:.977,text:'Nachgezeichnet: Auf Fotos ist er fast ohne Muster. Er liegt auf der Seite.'},Neptun:{art:10,f:[0x6488b4,0x587cac,0x7698c0],l:0x8cc0f4,luft:.45,abpl:.983,text:'Nachgezeichnet, blassblau wie auf farbrichtig bearbeiteten Fotos.'}};
/* Gleichgewichtstemperatur in K (30 % des Lichts zurückgeworfen, ohne Treibhauseffekt); fotografierte Planeten: Eigenwärme laut Archiv */
function pnWarm(p){const s=sySys(SY.stern);if(p.art===3&&s){const t=s[7][SY.P.indexOf(p)][8];if(t)return {T:t,eigen:true}}const L=!s?1:s[5]!=null?Math.pow(10,s[5]):s[3]&&s[4]?s[3]*s[3]*Math.pow(s[4]/5772,4):0;return L&&p.a?{T:254.6*Math.pow(L,.25)/Math.sqrt(p.a),eigen:false}:null}
/* Vermutliches Aussehen: Größe entscheidet über Gestein oder Gas (Grenze um 1,7 Erdradien), Temperatur über Eis, Gestein, Lava bzw. Wolkenart (Gasriesen nach Sudarsky u. a. 2000) */
function pnKlasse(p){if(p.sonne)return {...PN_SONNE[p.n],fern:true,eigen:0};const w=pnWarm(p),T=w?w.T:250,R=p.R||(p.m?p.m<5?Math.pow(p.m,.28):p.m<120?Math.pow(p.m,.59)*.8:12:1),z=SY.z,zone=z&&p.a>=z[0]&&p.a<=z[1],F=(art,f,l,luft,name,text)=>({art,f,l,luft,name,text,fern:true,abpl:1,eigen:0});
 /* dichter als die Erde (Größe und Masse gemessen): Gestein, auch wenn er etwas größer ist */
 if(R<1.7||R<2.3&&p.f&4&&p.ma===1&&p.m>R*R*R*.85){if(T>1100)return F(4,[0x2a211f,0x4d3a33,0xff5a14],0xff6a2a,.35,'Gesteinsplanet, glühend heiß','So heiß, dass Gestein auf der Tagseite schmelzen könnte.');
  if(zone)return F(3,[0x6a5a42,0x786850,0x12406c],0x8fb8e8,.55,'Gesteinsplanet, gemäßigt','Gezeichnet mit Meeren. Ob er Wasser oder Luft hat, ist nicht bekannt.');
  if(T>330)return F(6,[0x8d8078,0x5c5049,0xb0a296],0,0,'Gesteinsplanet, heiß','Vermutlich trocken und voller Krater wie Merkur.');
  if(T>215)return F(0,[0xc49a6c,0x86583a,0xdcc4a0],0xe0b090,.35,'Gesteinsplanet, kühl','Vermutlich eine trockene Steinwüste, ähnlich wie Mars.');return F(1,[0xe4eef6,0x9fc0d8,0x5b86a8],0xa8d0f0,.3,'Gesteinsplanet, eiskalt','Vermutlich mit Eis bedeckt.')}
 if(R<6){const k=R<3.2?'Mini-Neptun':'Planet wie Neptun';return T>900?F(10,[0x9a8f8c,0x7f7472,0xaaa09a],0xc8b0a0,.6,k+', heiß','Dichte Hülle aus Gas und Dunst.'):T>320?F(10,[0xc3ccd6,0xa9b6c6,0xd4dae0],0xb8d0f0,.7,k+', warm','Dichte Hülle aus Gas und hellem Dunst.'):F(10,[0x8cc4e0,0x6aa8d0,0xa4d4e8],0x90ccf8,.7,k+', kalt','Dichte Hülle aus Wasserstoff und Helium; Methan färbt sie blau.')}
 const o=w&&w.eigen;if(o)return {...F(2,[0x7a3a30,0x4a2024,0x9a5238],0xff7050,.6,'Junger Gasriese','Noch heiß von seiner Entstehung: Er glüht von selbst dunkelrot.'),eigen:.6*klemm((T-450)/900)};
 if(T>1400)return {...F(2,[0x6e5a58,0x3c3034,0x8a6a5c],0xff9070,.7,'Heißer Gasriese','So heiß, dass er schwach glüht. Wolken aus Gesteinsstaub sind möglich.'),eigen:klemm((T-1000)/1600)};
 if(T>850)return F(2,[0x4c4a58,0x2e2c3a,0x625c68],0x9090c0,.6,'Heißer Gasriese','Vermutlich sehr dunkel: Natrium und Kalium in der Luft schlucken das Licht.');if(T>350)return F(2,[0x6c98cc,0x4a78b4,0x88b0dc],0x90b8ff,.8,'Warmer Gasriese','Zu warm für Wasserwolken; ein klarer Himmel sähe blau aus.');
 if(T>160)return F(2,[0xe8ecf0,0xc4ced8,0xf4f4f2],0xc0dcff,.7,'Gasriese, gemäßigt','Helle Wolken aus Wasser sind möglich.');return F(2,[0xf0d9b0,0xc08a58,0x9a6444],0xffd9a0,.5,'Kalter Gasriese','Vermutlich ähnlich wie Jupiter, mit Wolken aus Ammoniak.')}
/* zeigt dem Stern vermutlich immer dieselbe Seite */
const pnGebunden=p=>!p.sonne&&p.art!==3&&p.u>0&&p.u<15;
/* ---------- Hin und zurück ---------- */
const pnRadius=p=>(p.R||1)*PN.RE;
/* halber Bildwinkel des Planeten bei der Ankunft, in Grad (Hochformat kleiner, Ringe brauchen Platz) */
function pnWinkel(){const asp=$('c').clientWidth/$('c').clientHeight,b=Math.min(13,Math.atan(Math.tan(rad(SY.FOV)/2)*asp)*180/Math.PI*.72);return PN.welt&&PN.welt.ring?b*.62:b}
/* Blick bei der Ankunft: Sonnenseite schräg von vorn, oder Gegenlicht mit dem Stern neben dem Planeten */
function pnBlick(p,gegen){const o=syOrt(p),[ra,de]=sfGrad(sfEin(o).map(x=>-x));if(!gegen){const s=haWinkel(SY.ra-(ra+180-58))**2<haWinkel(SY.ra-(ra+180+58))**2?-58:58;
  /* Ringe: von der beleuchteten Seite, gut 20° über der Ringebene */
  if(PN.welt&&PN.welt.ring){const D=PN_DREH[p.n],N=sfRichtung(D[0],D[1]),z=(sySkal(N,sfEin(o))<0?1:-1)*.37;let b=[0,0],g=9;for(let d=-60;d<=60;d+=2){const x=Math.abs(-sySkal(N,sfRichtung(ra+180+s,d))-z);if(x<g){g=x;b=[ra+180+s,d]}}return b}
  return [ra+180+s,klemm(-de*.6-8,-60,60)]}
 const st=Math.asin(klemm(sfRadius(SY.stern)*SF.RS/SF.AE/sfLen(o),0,.9))*180/Math.PI,ab=pnWinkel()*(PN.welt&&PN.welt.ring?2.2:1)+Math.min(st,12)+4;return $('c').clientWidth>$('c').clientHeight?[ra+ab/Math.max(.2,Math.cos(rad(de))),de]:[ra,klemm(de+ab*.9,-85,85)]}
const pnMitte=()=>PN.ziel>=0&&SY.P[PN.ziel]?syOrt(SY.P[PN.ziel]):[0,0,0];
function pnHin(k){const p=SY.P[k];if(!SY.an||!p||!p.a||PN.reise)return;if(PN.ziel>=0){if(PN.ziel===k)return;PN.danach=k;pnZurueck();return}
 PN.ziel=k;SY.wahl=k;PN.welt=pnKlasse(p);PN.gegen=false;PN.sys=SY.ds;pnBauen(p);const R=pnRadius(p),d=R/Math.sin(rad(pnWinkel())),[ra,de]=pnBlick(p);
 PN.reise={hin:true,t:0,dauer:4.6,d0:SY.d,d1:d,nah:d,fern:SY.d,ra0:SY.ra,de0:SY.de,ra,de};$('tip').style.display='none';ton('warp');syTempo();flugKarte();$('fkarte').scrollTop=0;haLeiste();hbWach()}
function pnZurueck(){if(PN.ziel<0||PN.reise)return;PN.reise={hin:false,t:0,dauer:3.2,d0:SY.d,d1:PN.sys,nah:SY.d,fern:PN.sys,ra0:SY.ra,de0:SY.de,ra:SY.ra,de:sySteil()};ton('piep');flugKarte();haLeiste();hbWach()}
function pnWeg(){PN.ziel=-1;PN.reise=null;PN.danach=-1;PN.v=0;pnAbbau()}
function pnUmsehen(){if(PN.ziel<0||PN.reise)return;PN.gegen=!PN.gegen;const p=SY.P[PN.ziel],[ra,de]=pnBlick(p,PN.gegen);haZiel(ra,de);SY.ds=pnRadius(p)/Math.sin(rad(pnWinkel()));haLeiste();hbWach()}
/* Kamera, wenn ein Planet das Ziel ist; true = erledigt. Der Mittelpunkt wandert mit dem Abstand vom Stern zum Planeten */
function pnKamera(dt){if(PN.ziel<0)return false;const p=SY.P[PN.ziel],P=syOrt(p),r=PN.reise,s=HA.soll;let k=0;
 if(r){const halt=r.hin&&!pnFertig()?.5:1;r.t=Math.min(r.t+Math.min(dt,.1)/r.dauer,Math.max(r.t,halt));const u=r.t*r.t*(3-2*r.t),w=Math.exp;SY.d=w(Math.log(r.d0)+(Math.log(r.d1)-Math.log(r.d0))*u);SY.ds=SY.d;const dr=haWinkel(r.ra-r.ra0);SY.ra=r.ra0+dr*u;SY.de=r.de0+(r.de-r.de0)*u;
  haZiel(SY.ra,SY.de);HA.ra=s.ra;HA.de=s.de;const h=x=>Math.pow(x,1.5);k=klemm((h(SY.d)-h(r.nah))/(h(r.fern)-h(r.nah)));PN.v=klemm(Math.log(r.fern/SY.d)/Math.log(r.fern/r.nah));
  if(r.t>=1){PN.reise=null;if(r.hin){PN.v=1;k=0;ton('ok');syTempo()}else{const n=PN.danach;SY.ds=SY.d=PN.sys;pnWeg();P.fill(0);syTempo();if(n>=0)setTimeout(()=>pnHin(n),0)}flugKarte();haLeiste();hbWach()}}
 else{const g=1-Math.exp(-7.7*dt);SY.ra+=haWinkel(s.ra-SY.ra)*g;SY.de+=(s.de-SY.de)*g;SY.d*=Math.exp(Math.log(SY.ds/SY.d)*(1-Math.exp(-6*dt)))}
 const l=sfRichtung(SY.ra,SY.de);SY.rel=[0,1,2].map(i=>l[i]*SY.d-P[i]*(1-k));SF.pos=sfPlus(sfOrt(SF.bei),SY.rel,-SF.AE);return true}
/* ---------- Kugel ---------- */
function pnAbbau(){const q=PN.q;if(!q)return;PN.q=null;for(const m of q.mats){const i=PLANETMATS.indexOf(m);if(i>=0)PLANETMATS.splice(i,1);m.dispose()}for(const m of q.knoten.getChildMeshes())m.dispose();for(const t of q.bilder)t.dispose();q.knoten.dispose()}
function pnBauen(p){pnAbbau();const W=PN.welt;if(W.karte&&!window.SONNENSYSTEM){if(!PN.laedt){PN.laedt=true;const s=document.createElement('script');s.src='sonnensystem.js';s.onload=()=>{PN.laedt=false;if(PN.ziel>=0&&!PN.q)pnBauen(SY.P[PN.ziel]);hbWach()};s.onerror=()=>{PN.laedt=false;s.remove();toast('Die Planetenkarten sind gerade nicht erreichbar.',true);if(PN.reise)PN.reise.t=1;PN.danach=-1;if(PN.reise)PN.reise={...PN.reise,hin:false,t:0,d0:SY.d,d1:PN.sys,nah:SY.d,ra0:SY.ra,de0:SY.de,ra:SY.ra,de:sySteil()}};document.head.appendChild(s)}return}
 let h=7;for(const c of p.voll)h=(h*31+c.charCodeAt(0))%9973;const D=PN_DREH[p.n],ach=p.sonne?sfRichtung(D[0],D[1]):sfRichtung(0,90),kn=new BB.TransformNode('pnah',szene),q=planetBauen({f:[0xffffff,0xffffff,0xffffff],...W},3,1+h%89*.41,kn,true,v3(...ach));q.knoten=kn;q.bilder=[];q.kugel.isPickable=false;kn.setEnabled(false);
 const m=q.mats[0],s=sySys(SY.stern),l=s?kFarbe(s[4]||5772,-1):[1,.95,.87],mx=Math.max(...l);m.setVector3('licht',v3(...l.map(x=>.45+.55*Math.pow(x/mx,1.6))));m.setVector3('eigen',v3(1.1*W.eigen,.16*W.eigen,.05*W.eigen));m.setFloat('nachtK',W.nacht||0);
 if(W.art===9)for(const [n,b] of [['karte',W.karte],['nacht',W.nacht?'nacht':W.karte]]){const t=new BB.Texture(SONNENSYSTEM[b],szene,{noMipmap:false,invertY:true,samplingMode:BB.Texture.TRILINEAR_SAMPLINGMODE});t.wrapV=BB.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=8;m.setTexture(n,t);q.bilder.push(t)}
 PN.q=q}
function pnFertig(){const q=PN.q;return !!q&&q.bilder.every(t=>t.isReady())&&q.knoten.getChildMeshes().every(m=>m.material.isReady(m))}
/* je Bild; r = Planet relativ zur Kamera in AE */
function pnMalen(t){const q=PN.q;if(!q)return;const p=SY.P[PN.ziel],an=PN.ziel>=0&&SF.an&&SY.v>0&&pnFertig(),P=an?syOrt(p):null,r=an?[0,1,2].map(i=>P[i]+SY.rel[i]):null,R=pnRadius(p),d=an?sfLen(r)/R:0,zeig=an&&d<300;if(q.knoten.isEnabled(false)!==zeig)q.knoten.setEnabled(zeig);if(!zeig)return;
 q.knoten.position.copyFrom(kam.position).addInPlace(v3(...sfEin(r)).scaleInPlace(d*3));q.knoten.computeWorldMatrix(true);q.kugel.computeWorldMatrix(true);planetSetzen(q,t,0);const so=v3(...sfEin(P).map(x=>-x));for(const m of q.mats)m.setVector3('so',so);
 /* Drehung: Richtung des Nullmeridians in die Kugel zurückrechnen */
 let mer=null;if(p.sonne){const [ra,de,W0,W1]=PN_DREH[p.n],W=rad((W0+W1*SY.T)%360),A=sfRichtung(ra+90,0),N=sfRichtung(ra,de);mer=syKomb(A,Math.cos(W),pnKreuz(N,A),Math.sin(W))}else if(pnGebunden(p))mer=[so.x,so.y,so.z];
 if(mer){const inv=BB.Quaternion.Inverse(q.kugel.rotationQuaternion),o=v3(...mer).applyRotationQuaternion(inv);q.mats[0].setFloat('dreh',-Math.atan2(o.z,o.x))}else q.mats[0].setFloat('dreh',t*.012%TAU)}
/* N × A im gleichen Drehsinn wie die Himmelsrichtungen (Rektaszension wächst nach Osten) */
function pnKreuz(N,A){const X=sfRichtung(0,0),Y=sfRichtung(90,0),Z=sfRichtung(0,90),k=v=>[sySkal(v,X),sySkal(v,Y),sySkal(v,Z)],n=k(N),a=k(A),c=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];return [0,1,2].map(i=>X[i]*c[0]+Y[i]*c[1]+Z[i]*c[2])}
/* ---------- Karte ---------- */
function pnKarte(){const p=SY.P[PN.ziel],W=PN.welt,k=$('fkarte'),w=pnWarm(p),L=[];if(p.sonne)L.push(W.text);else{L.push('<b class="u">So könnte er aussehen.</b> '+(p.art===3?'Auf echten Aufnahmen ist er nur ein Lichtpunkt.':'Eine Aufnahme von ihm gibt es nicht.'),'<b>'+W.name+'.</b> '+W.text)}
 if(!p.sonne&&w)L.push('Temperatur: etwa '+haZahl(Math.round((w.T-273)/10)*10||0).replace('-','−')+' °C '+(w.eigen?'(aus seinem Licht bestimmt)':'(gerechnet, ohne Wärmestau durch Luft)'));
 const x=2*Math.asin(klemm(sfRadius(SY.stern)*SF.RS/SF.AE/p.a,0,1))*180/Math.PI/.533;if(p.n!=='Erde')L.push((p.sonne?'Die Sonne':'Sein Stern')+' steht dort '+(x>.93&&x<1.07?'so groß am Himmel wie bei uns die Sonne.':(x>=10?haZahl(Math.round(x)):haZahl(+x.toPrecision(2)))+'-mal so groß am Himmel wie bei uns die Sonne.'));if(pnGebunden(p))L.push('Vermutlich zeigt er seinem Stern immer dieselbe Seite: dort ist immer Tag, gegenüber immer Nacht.');
 k.innerHTML='<b>'+esc(p.voll)+'</b>'+L.map(t=>'<div>'+t+'</div>').join('')+'<div class="sya pn">'+syAngaben(p)+'</div><button id="fkzu" title="Schließen">×</button>';$('fkzu').onclick=()=>{k.hidden=true}}
