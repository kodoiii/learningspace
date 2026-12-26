/* LearningSpace – Anflug auf einen Planeten (aus system.js): Kugel mit Tag- und Nachtseite, sein Stern in richtiger Größe am Himmel.
   Fremde Planeten: Aussehen aus Größe und Temperatur abgeleitet, immer als „So könnte er aussehen“ gekennzeichnet; keine Lichter, keine Ringe, keine Monde erfunden.
   Unser Sonnensystem: echte Karten (sonnensystem.js, erst beim ersten Anflug), Lage der Achse und Drehung nach IAU, also die Seite, die gerade wirklich beleuchtet ist.
   Große Monde (PN_MOND): echte Bahnen, Größen und Abstände; von seinem Planeten aus fliegt man zu ihnen (PN.mond), Karten in monde.js, erst dann geladen.
   PN.ziel: Planet (Nr. in SY.P) oder -1; PN.um: alle gezeichneten Körper (Planet und seine Monde). Kamera kreist dann um ihn; Abstand weiter SY.d (AE). Gezeichnet wird mit planetBauen in Schiffsnähe, im richtigen Blickwinkel. */
'use strict';
const PN={ziel:-1,q:null,welt:null,reise:null,v:0,danach:-1,sys:0,gegen:false,laedt:{},mond:null,um:[],namen:false,RE:4.2635e-5};   /* RE: Erdradius in AE */
/* Nordpol (Rektaszension, Deklination), Nullmeridian und Drehung in Grad je Tag: IAU WGCCRE, ohne kleine Schwankungen */
const PN_DREH={Merkur:[281.01,61.42,329.6,6.1385108],Venus:[272.76,67.16,160.2,-1.4813688],Erde:[0,90,190.147,360.9856235],Mars:[317.68,52.89,176.63,350.89198226],Jupiter:[268.06,64.5,284.95,870.536],Saturn:[40.59,83.54,38.9,810.7939024],Uranus:[257.31,-15.18,203.81,-501.1600928],Neptun:[299.36,43.46,253.18,536.3128492],Pluto:[132.993,-6.163,302.695,56.3625225],Arrokoth:[317.5,-24.9,40,542.71]};
const PN_SONNE={Merkur:{art:9,karte:'merkur',text:'Karte aus Aufnahmen der Raumsonde MESSENGER.'},Venus:{art:10,f:[0xc8bc9c,0xbcac88,0xb4a27c],l:0xfff0d0,luft:.7,text:'Dichte Wolken verdecken die ganze Oberfläche. Nachgezeichnet, im sichtbaren Licht ist fast nichts zu erkennen.'},Erde:{art:9,karte:'erde',nacht:1,wolken:true,l:0x6fb0ff,luft:1,text:'Karte aus Satellitenbildern. Tag und Nacht wie gerade jetzt; die Wolken stammen von einem Beispieltag, nicht von heute.'},Mars:{art:9,karte:'mars',l:0xe0a888,luft:.25,text:'Karte aus Aufnahmen der Viking-Sonden.'},
 Jupiter:{art:9,karte:'jupiter',l:0xffe0b8,luft:.3,abpl:.935,text:'Karte des Hubble-Teleskops von 2025. Die Wolken haben sich seitdem weiterbewegt.'},Saturn:{art:9,karte:'saturn',l:0xffe6b8,luft:.2,abpl:.902,ring:[1.24,2.27,0xd9c8a8],text:'Karte der Raumsonde Cassini; Ringe nachgezeichnet.'},Uranus:{art:10,f:[0x8fb2b8,0x83a8b0,0x99b8bc],l:0xa8e4f0,luft:.45,abpl:.977,text:'Nachgezeichnet: Auf Fotos ist er fast ohne Muster. Er liegt auf der Seite.'},Neptun:{art:10,f:[0x6488b4,0x587cac,0x7698c0],l:0x8cc0f4,luft:.45,abpl:.983,text:'Nachgezeichnet, blassblau wie auf farbrichtig bearbeiteten Fotos.'},
 Pluto:{art:9,karte:'pluto',datei:'pluto.js',l:0x6fa4f0,luft:.32,dunstring:true,text:'Karte aus Aufnahmen der Raumsonde New Horizons, Farben nachempfunden. Der Süden lag im Dunkeln und ist hier einfarbig.'},Charon:{art:9,karte:'charon',datei:'pluto.js',grau:0x888582,text:'Karte aus Aufnahmen der Raumsonde New Horizons, Farben nachempfunden. Der Süden lag im Dunkeln und ist hier einfarbig.'},Arrokoth:{art:11,f:[0x9a6a50,0x9a6a50,0x9a6a50],l:0,luft:0,brocken:true,text:'Form und Farbe nach den Fotos von New Horizons nachgezeichnet.'},
 Mond:{art:9,karte:'mond',grau:0x8e8c87,text:'Karte aus Aufnahmen der Raumsonde LRO.'},Io:{art:9,karte:'io',grau:0xa28a5d,text:'Karte aus Aufnahmen der Raumsonden Galileo und Voyager.'},Europa:{art:9,karte:'europa',grau:0x938778,text:'Karte aus Aufnahmen der Raumsonden Galileo und Voyager.'},Ganymed:{art:9,karte:'ganymed',grau:0x6b655d,text:'Karte aus Aufnahmen der Raumsonden Galileo und Voyager, aufgehellt.'},Kallisto:{art:9,karte:'kallisto',grau:0x625748,text:'Karte aus Aufnahmen der Raumsonden Galileo und Voyager, aufgehellt.'},
 Titan:{art:10,f:[0xc89a4c,0xbd8e42,0xd0a65a],l:0xe0a860,luft:.8,grau:0xc49648,text:'Dichter Dunst verdeckt die ganze Oberfläche. Nachgezeichnet nach Fotos der Raumsonde Cassini.'},
 Mimas:{art:9,karte:'mimas',datei:'saturnmonde.js',grau:0x9e9c98,text:'Karte aus Aufnahmen der Raumsonde Cassini.'},Enceladus:{art:9,karte:'enceladus',datei:'saturnmonde.js',grau:0xd7dade,text:'Karte aus Aufnahmen der Raumsonde Cassini.'},Tethys:{art:9,karte:'tethys',datei:'saturnmonde.js',grau:0xbcbab6,text:'Karte aus Aufnahmen der Raumsonde Cassini.'},Dione:{art:9,karte:'dione',datei:'saturnmonde.js',grau:0xa7a5a1,text:'Karte aus Aufnahmen der Raumsonden Cassini und Voyager.'},Rhea:{art:9,karte:'rhea',datei:'saturnmonde.js',grau:0xa8a59f,text:'Karte aus Aufnahmen der Raumsonden Cassini und Voyager.'},Iapetus:{art:9,karte:'iapetus',datei:'saturnmonde.js',grau:0x7a7064,text:'Karte aus Aufnahmen der Raumsonden Cassini und Voyager. Farben nachempfunden.'},
 Triton:{art:9,karte:'triton',grau:0x968f84,text:'Karte aus Aufnahmen von Voyager 2 (1989). Der Norden wurde nie fotografiert und ist hier einfarbig.'}};
/* Große Monde: Planet, Halbmesser km, Abstand km, Bahnnormale (Rektaszensionssystem J2000, Reihe in t/11000), Länge und Bewegung (rad, rad je Tag), Schwankung [Frequenz, sin, cos, …]; t = Tage seit J2000 - 11000.
   Aus Ortsreihen von JPL Horizons 2000–2060 bestimmt, Fehler höchstens 0,6° (kleine Saturnmonde und Iapetus: tools/mondbahn-bauen.py, Bahnebene bei Mimas und Tethys bis 1,6° daneben); der Erdmond nach der Kurzreihe des Astronomical Almanac (0,4°). Alle zeigen ihrem Planeten immer dieselbe Seite. */
const PN_MOND={Mond:['Erde',1737.4,384400,,,,,'Größe und Entfernung passen so genau, dass er bei einer Sonnenfinsternis die Sonne gerade verdeckt. 1969 landeten hier zum ersten Mal Menschen.'],
 Io:['Jupiter',1821.6,421773,[[-.014579,-.430355,.902542],[-.000152,-4.1e-05,-2.2e-05],[-6.1e-05,.000129,6e-05]],[-1.45325,3.55155231437],[3.56445909,.000855,.008206],,'Mehr als 400 aktive Vulkane, so viele wie auf keinem anderen Mond oder Planeten im Sonnensystem. Schwefel färbt ihn gelb.'],
 Europa:['Jupiter',1560.8,671088,[[-.014523,-.431861,.901825],[-.004409,-3.6e-05,-8.8e-05],[-.000268,.004301,.002047]],[.95502,1.76932272084],[1.782229545,.013795,.012423],,'Eine Kruste aus Eis, voller Risse. Darunter liegt vermutlich ein Ozean aus Salzwasser.'],
 Ganymed:['Jupiter',2631.2,1070433,[[-.015244,-.432056,.901719],[-.003384,.001418,.000622],[.000995,.002137,.001038]],[.58839,.878207925491],[.8781114524,.002662,.002947],,'Der größte Mond im Sonnensystem, größer als der Planet Merkur.'],
 Kallisto:['Jupiter',2410.3,1882793,[[-.013373,-.426119,.904568],[7.8e-05,.001062,.000502],[8.4e-05,-.000294,-.000137]],[2.11206,.376486246533],[.3764562152,-.004578,.013768],,'Übersät mit Kratern: eine der ältesten Oberflächen im Sonnensystem.'],
 Mimas:['Saturn',198.2,185539,[[.085439,.073115,.993275],[.000379,-.000173,-2.5e-5],[.000215,.000405,-4.4e-5]],[-.86402,6.667061896262],[.000243763,.308165,-.691217,6.64958812,-.036011,-.001473,6.649867839,-.005716,.012624,.000727095,-.012144,.003592,6.649361266,.006667,.012278,6.650181551,.002183,.000642],,'Der Krater Herschel ist ein Drittel so breit wie der ganze Mond. Ein etwas stärkerer Einschlag hätte ihn vermutlich zerbrochen.'],
 Enceladus:['Saturn',252.1,238042,[[.085512,.073218,.993643],[4e-5,1.1e-5,-4e-6],[1.1e-5,-1.2e-5,0]],[-1.32805,4.585536665761],[4.579637994,-.006815,-.006572,.00155755,.004121,-.001911,.00442766,-.002211,-.002433],,'Aus Spalten am Südpol schießen Fontänen aus Eis und Wasserdampf. Sie kommen aus einem Ozean unter der Kruste.'],
 Tethys:['Saturn',531.1,294672,[[.085429,.073378,.993456],[.001408,.00057,-.000163],[.000327,-.000786,3e-5]],[-1.46283,3.328306415656],[.000243363,-.014887,.033396,.000732892,.000567,-.000154,3.324850092,-.000278,-1.6e-5],,'Fast reines Wassereis. Eine Schlucht, Ithaca Chasma, zieht sich weit um den Mond herum.'],
 Dione:['Saturn',561.4,377415,[[.085522,.073151,.993647],[7.9e-5,5.1e-5,-1.1e-5],[7.2e-5,-.000137,4e-6]],[-.14103,2.295717617878],[2.294246321,-.004121,.001526,.00155475,-.000329,.000153,.00442826,.000173,.000191],,'Helle Streifen überziehen eine Seite. Aus der Nähe zeigte Cassini: Es sind steile Klippen aus Eis.'],
 Rhea:['Saturn',763.8,527068,[[.085685,.072991,.993628],[-.002185,-6.5e-5,.000193],[-4.2e-5,-.003825,.000284]],[3.02706,1.390853670059],[1.390828974,-.001926,-.000103,1.390373795,-.000213,-.000191,.000197363,5.1e-5,.000224],,'Der zweitgrößte Mond des Saturn: eine kalte Kugel aus Eis und etwas Gestein, voller Krater.'],
 Titan:['Saturn',2574.7,1222374,[[.088406,.066358,.993872],[.001098,-.000908,-3.7e-05],[-.000207,-.000172,3e-05]],[1.48414,.394042565678],[.3940177371,-.004711,.057185],,'Der einzige Mond mit dichter Lufthülle. Unter dem Dunst gibt es Seen, aber aus flüssigem Methan statt Wasser.'],
 Iapetus:['Saturn',734.5,3560851,[[.192944,-.179934,.96457],[7e-5,-.007666,-.001445],[-.00037,-.000114,2.2e-5]],[1.67604,.079201997481],[.079197556,.006671,.056512,.158395366,-.000984,.000234,.000588299,-.000941,.000564],,'Eine Hälfte ist dunkel wie Kohle, die andere hell wie Schnee. Um seinen Äquator läuft ein Gebirgskamm, bis zu 20 Kilometer hoch.'],
 Charon:['Pluto',606,19596,[[-.678053,.726921,-.108764],[0,0,0],[0,0,0]],[-3.04099,.983710452527],null,,'Halb so groß wie Pluto. Beide zeigen einander immer dieselbe Seite.'],
 Triton:['Neptun',1353.4,354759,[[.537058,-.765348,.35473],[.082861,.066565,.018487],[-.004839,.002533,.01261]],[-2.43442,-1.0691402483],null,,'Er kreist gegen die Drehrichtung von Neptun: vermutlich wurde er einst eingefangen. Geysire schleudern Stickstoff und Staub hoch.']};
const PN_KM=149597870.7;
/* Mondobjekte eines Planeten, einmal je Planet angelegt */
function pnMonde(p){return !p||!p.sonne||p.eltern?[]:p.monde||(p.monde=Object.keys(PN_MOND).filter(n=>PN_MOND[n][0]===p.n).map(n=>{const M=PN_MOND[n],w=M[4]?Math.abs(M[4][1]):TAU/27.321661;return {n,voll:n,eltern:p,sonne:true,R:M[1]/6371,a:p.a,km:M[2],u:TAU/w,f:4,text:M[7]}}))}
/* Richtung vom Planeten zum Mond (Rektaszensionssystem, Einheitsvektor) und Abstand in km; mittel: ohne Schwankung, dorthin zeigt die Rückseite */
function pnMondBahn(m,T,mittel){if(FB.an)return fbMond(m.n);const M=PN_MOND[m.n],c=Math.cos,s=Math.sin;
 if(!M[4]){const J=T/36525,S=(a,b)=>s(rad((a+b*J)%360)),C=(a,b)=>c(rad((a+b*J)%360)),L=218.32+481267.881*J-1.397*J,e=rad(23.43928);let l=L,b=0,r=M[2];
  if(!mittel){l+=6.29*S(135,477198.87)-1.27*S(259.3,-413335.36)+.66*S(235.7,890534.22)+.21*S(269.9,954397.74)-.19*S(357.5,35999.05)-.11*S(186.5,966404.03);b=5.13*S(93.3,483202.02)+.28*S(228.2,960400.89)-.28*S(318.3,6003.15)-.17*S(217.6,-407332.21);r=6378.14/s(rad(.9508+.0518*C(135,477198.87)+.0095*C(259.3,-413335.36)+.0078*C(235.7,890534.22)+.0028*C(269.9,954397.74)))}
  l=rad(l%360);b=rad(b);const x=c(b)*c(l),y=c(b)*s(l),z=s(b);return {v:[x,y*c(e)-z*s(e),y*s(e)+z*c(e)],r,N:[0,-s(e),c(e)]}}
 const t=T-11000,u=t/11000,K=M[3];let N=[0,1,2].map(i=>K[0][i]+K[1][i]*u+K[2][i]*u*u);const nl=Math.hypot(...N);N=N.map(x=>x/nl);const q=M[5],l=M[4][0]+M[4][1]*t%TAU+(q&&!mittel?q.reduce((a,f,i)=>i%3?a:a+q[i+1]*s(f*t)+q[i+2]*c(f*t),0):0);
 let A=[1-N[0]*N[0],-N[0]*N[1],-N[0]*N[2]];const al=Math.hypot(...A);A=A.map(x=>x/al);const B=[N[1]*A[2]-N[2]*A[1],N[2]*A[0]-N[0]*A[2],N[0]*A[1]-N[1]*A[0]];return {v:[0,1,2].map(i=>A[i]*c(l)+B[i]*s(l)),r:M[2],N}}
/* aus dem Rektaszensionssystem in den Raum */
function pnRaum(v,k=1){const X=sfRichtung(0,0),Y=sfRichtung(90,0),Z=sfRichtung(0,90);return [0,1,2].map(i=>(X[i]*v[0]+Y[i]*v[1]+Z[i]*v[2])*k)}
/* Ort eines Monds, AE relativ zum Stern (von syOrt aufgerufen) */
function pnMondOrt(m,T){const b=pnMondBahn(m,T),o=syOrt(m.eltern,T),d=pnRaum(b.v,b.r/PN_KM);return [o[0]+d[0],o[1]+d[1],o[2]+d[2]]}
/* der Körper, um den die Kamera kreist */
const pnP=()=>PN.mond||SY.P[PN.ziel];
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
function pnBlick(p,gegen){const o=gegen==='planet'?sfAb(syOrt(p),syOrt(p.eltern)):syOrt(p),[ra,de]=sfGrad(sfEin(o).map(x=>-x));if(!gegen){const s=haWinkel(SY.ra-(ra+180-58))**2<haWinkel(SY.ra-(ra+180+58))**2?-58:58;
  /* Ringe: von der beleuchteten Seite, gut 20° über der Ringebene */
  if(PN.welt&&PN.welt.ring){const D=PN_DREH[p.n],N=sfRichtung(D[0],D[1]),z=(sySkal(N,sfEin(o))<0?1:-1)*.37;let b=[0,0],g=9;for(let d=-60;d<=60;d+=2){const x=Math.abs(-sySkal(N,sfRichtung(ra+180+s,d))-z);if(x<g){g=x;b=[ra+180+s,d]}}return b}
  return [ra+180+s,klemm(-de*.6-8,-60,60)]}
 const st=Math.asin(klemm((gegen==='planet'?pnRadius(p.eltern):sfRadius(SY.stern)*SF.RS/SF.AE)/sfLen(o),0,.9))*180/Math.PI,ab=pnWinkel()*(PN.welt&&PN.welt.ring?2.2:1)+Math.min(st,12)+4;return $('c').clientWidth>$('c').clientHeight?[ra+ab/Math.max(.2,Math.cos(rad(de))),de]:[ra,klemm(de+ab*.9,-85,85)]}
/* größter Abstand beim Herausgehen, in Halbmessern: bis alle Monde ins Bild passen */
const pnFern=p=>Math.max(60,...pnMonde(p).map(m=>2.9*m.km/6371/p.R));
/* k = Planet; m = einer seiner Monde (ohne m: der Planet selbst) */
function pnHin(k,m=null){const p=SY.P[k];if(!SY.an||!p||!p.a||PN.reise)return;if(PN.ziel>=0){if(PN.ziel===k){if(m!==PN.mond)pnQuer(m);return}PN.danach=k;pnZurueck();return}
 PN.ziel=k;PN.mond=null;SY.wahl=k;PN.welt=pnKlasse(p);PN.gegen=false;PN.sys=SY.ds;pnBauen(p);const R=pnRadius(p),d=R/Math.sin(rad(pnWinkel())),[ra,de]=pnBlick(p);
 PN.reise={hin:true,t:0,dauer:4.6,d0:SY.d,d1:d,nah:d,fern:SY.d,ra0:SY.ra,de0:SY.de,ra,de};$('tip').style.display='none';ton('warp');syTempo();flugKarte();$('fkarte').scrollTop=0;haLeiste();hbWach()}
function pnZurueck(){if(PN.ziel<0||PN.reise)return;PN.reise={hin:false,t:0,dauer:3.2,d0:SY.d,d1:PN.sys,nah:SY.d,fern:PN.sys,ra0:SY.ra,de0:SY.de,ra:SY.ra,de:sySteil()};ton('piep');flugKarte();haLeiste();hbWach()}
/* zwischen einem Planeten und seinen Monden: herausziehen, hinüber, heran (glatter Weg nach van Wijk und Nuij 2003) */
function pnQuer(m){const von=pnP(),A=syOrt(von),d0=SY.d;PN.mond=m;const p=pnP(),S=sfLen(sfAb(syOrt(p),A));PN.welt=pnKlasse(p);PN.gegen=false;pnZielNetz();const d1=pnRadius(p)/Math.sin(rad(pnWinkel())),[ra,de]=pnBlick(p),q=1.7,b0=(d1*d1-d0*d0+q*q*S*S)/(2*d0*q*S),b1=(d1*d1-d0*d0-q*q*S*S)/(2*d1*q*S),r0=-Math.asinh(b0),r1=-Math.asinh(b1);
 PN.reise={hin:true,quer:true,t:0,dauer:5.2,von,weg:u=>{const x=(r1-r0)*u+r0;return [d0/(q*S)*(Math.cosh(r0)*Math.tanh(x)-Math.sinh(r0)),d0*Math.cosh(r0)/Math.cosh(x)]},d0,d1,nah:d1,fern:d0,ra0:SY.ra,de0:SY.de,ra,de};$('tip').style.display='none';ton('warp');syTempo();flugKarte();$('fkarte').scrollTop=0;haLeiste();hbWach()}
function pnWeg(){PN.ziel=-1;PN.mond=null;PN.reise=null;PN.danach=-1;PN.v=0;pnAbbau()}
function pnUmsehen(w='stern'){if(PN.ziel<0||PN.reise)return;PN.gegen=PN.gegen===w?false:w;const p=pnP(),[ra,de]=pnBlick(p,PN.gegen);haZiel(ra,de);SY.ds=pnRadius(p)/Math.sin(rad(pnWinkel()));haLeiste();hbWach()}
/* Kamera, wenn ein Planet das Ziel ist; true = erledigt. Der Mittelpunkt wandert mit dem Abstand vom Stern zum Planeten */
function pnKamera(dt){if(FB.an){fbSchritt(dt);return true}if(CA.an)caSchritt(dt);if(PN.ziel<0)return false;const p=pnP(),r=PN.reise,s=HA.soll;let P=syOrt(p),k=0;
 if(r){const halt=r.hin&&!pnFertig()?.5:1;r.t=Math.min(r.t+Math.min(dt,.1)/r.dauer,Math.max(r.t,halt));const u=r.t*r.t*(3-2*r.t),w=Math.exp;SY.d=w(Math.log(r.d0)+(Math.log(r.d1)-Math.log(r.d0))*u);SY.ds=SY.d;if(r.quer){const [f,d]=r.weg(u),A=syOrt(r.von);P=[0,1,2].map(i=>A[i]+(P[i]-A[i])*f);SY.d=SY.ds=d}const dr=haWinkel(r.ra-r.ra0);SY.ra=r.ra0+dr*u;SY.de=r.de0+(r.de-r.de0)*u;
  haZiel(SY.ra,SY.de);HA.ra=s.ra;HA.de=s.de;if(!r.quer){const h=x=>Math.pow(x,1.5);k=klemm((h(SY.d)-h(r.nah))/(h(r.fern)-h(r.nah)));PN.v=klemm(Math.log(r.fern/SY.d)/Math.log(r.fern/r.nah))}
  if(r.t>=1){PN.reise=null;if(r.hin){PN.v=1;k=0;ton('ok');syTempo();pnAufraeumen()}else{const n=PN.danach;SY.ds=SY.d=PN.sys;pnWeg();P.fill(0);syTempo();if(n>=0)setTimeout(()=>pnHin(n),0)}flugKarte();haLeiste();hbWach()}}
 else{const g=1-Math.exp(-7.7*dt);SY.ra+=haWinkel(s.ra-SY.ra)*g;SY.de+=(s.de-SY.de)*g;SY.d*=Math.exp(Math.log(SY.ds/SY.d)*(1-Math.exp(-6*dt)))}
 const l=CA.an?sfRichtung(SY.ra-CA.ora,SY.de-CA.ode):sfRichtung(SY.ra,SY.de);SY.rel=[0,1,2].map(i=>l[i]*SY.d-P[i]*(1-k));
 /* nie durch den Planeten hindurch */
 if(PN.mond||r&&r.quer){const e=SY.P[PN.ziel],E=syOrt(e),v=[0,1,2].map(i=>-SY.rel[i]-E[i]),L=sfLen(v),m=pnRadius(e)*1.3;if(L<m)SY.rel=[0,1,2].map(i=>-E[i]-v[i]*m/L)}
 SF.pos=sfPlus(sfOrt(SF.bei),SY.rel,-SF.AE);return true}
/* ---------- Kugel ---------- */
/* PN.um: {p, q Kugel, neu Kugel mit Karte (noch nicht fertig), bild [x, y, px]}; PN.q = Kugel des Ziels. Nur Planet und Ziel tragen ihre Karte, andere Monde ihre mittlere Farbe */
function pnQweg(q){if(!q)return;for(const m of q.mats){const i=PLANETMATS.indexOf(m);if(i>=0)PLANETMATS.splice(i,1);m.dispose()}for(const m of q.knoten.getChildMeshes())m.dispose();for(const t of q.bilder)t.dispose();q.knoten.dispose()}
function pnAbbau(){soEis(null);for(const b of PN.um){pnQweg(b.q);pnQweg(b.neu)}PN.um=[];PN.q=null;const el=$('pnnamen');if(el){el.hidden=true;el.textContent=''}}
/* Datei mit Karten einmal laden */
function pnLade(datei,dann,sonst){if(PN.laedt[datei])return;PN.laedt[datei]=true;const s=document.createElement('script');s.src=datei;s.onload=()=>{PN.laedt[datei]=false;dann();hbWach()};s.onerror=()=>{PN.laedt[datei]=false;s.remove();toast('Die Karten sind gerade nicht erreichbar.',true);sonst();hbWach()};document.head.appendChild(s)}
function pnBauen(p){pnAbbau();const W=PN.welt;if(W.karte&&!(W.datei?pnKarteDa(W):window.SONNENSYSTEM)){pnLade(W.datei||'sonnensystem.js',()=>{if(PN.ziel>=0&&!PN.um.length)pnBauen(SY.P[PN.ziel])},()=>{PN.danach=-1;if(PN.reise)PN.reise={...PN.reise,hin:false,t:0,d0:SY.d,d1:PN.sys,nah:SY.d,ra0:SY.ra,de0:SY.de,ra:SY.ra,de:sySteil()}});return}
 PN.q=pnKugel(p,W);const M=pnMonde(p).filter(m=>!FB.an||FB.D.monde[m.n]);PN.um=[{p,q:PN.q},...M.map(m=>({p:m,q:pnSchlicht(m)}))];$('pnnamen').innerHTML=M.length?PN.um.map(b=>'<span>'+esc(b.p.n)+'</span>').join(''):''}
const pnSchlicht=m=>{const g=PN_SONNE[m.n].grau;return pnKugel(m,{art:11,f:[g,g,g],l:0,luft:0,fern:true,eigen:0,schlicht:true})};
/* Kugel des Ziels mit Karte vorbereiten; bis sie fertig ist, bleibt die schlichte zu sehen */
/* Karte eines Monds schon geladen? */
const pnKarteDa=W=>!W.karte||!!(window.MONDKARTEN&&MONDKARTEN[W.karte]),pnDatei=W=>W.datei||'monde.js';
function pnZielNetz(){const b=PN.um.find(b=>b.p===pnP());if(!b)return;PN.q=b.q;if(!b.q.schlicht||b.neu)return;const W=PN.welt;if(!pnKarteDa(W)){pnLade(pnDatei(W),pnZielNetz,()=>{b.q.schlicht=false});return}b.neu=pnKugel(b.p,W)}
/* nach der Ankunft: Karten der verlassenen Monde wieder freigeben */
function pnAufraeumen(){for(const b of PN.um)if(b.p.eltern&&b.p!==PN.mond&&!b.q.schlicht){pnQweg(b.q);b.q=pnSchlicht(b.p)}}
function pnKugel(p,W){let h=7;for(const c of p.voll)h=(h*31+c.charCodeAt(0))%9973;const D=PN_DREH[p.n],ach=p.eltern?pnRaum(pnMondBahn(p,SY.T).N):p.sonne?sfRichtung(D[0],D[1]):sfRichtung(0,90),kn=new BB.TransformNode('pnah',szene),q=planetBauen({f:[0xffffff,0xffffff,0xffffff],...W},3,1+h%89*.41,kn,!W.schlicht,v3(...ach));q.knoten=kn;q.bilder=[];q.schlicht=!!W.schlicht;q.kugel.isPickable=false;kn.setEnabled(false);if(W.brocken)soBrocken(q);
 const m=q.mats[0],s=sySys(SY.stern),l=s?kFarbe(s[4]||5772,-1):[1,.95,.87],mx=Math.max(...l);q.licht=l.map(x=>.45+.55*Math.pow(x/mx,1.6));m.setVector3('licht',v3(...q.licht));m.setVector3('eigen',v3(1.1*W.eigen,.16*W.eigen,.05*W.eigen));m.setFloat('nachtK',W.nacht||0);
 if(W.ring)q.mats[q.mats.length-1].setFloat('nachtK',1);const K=p.eltern||W.datei?window.MONDKARTEN:window.SONNENSYSTEM;if(W.art===9)for(const [n,b] of [['karte',W.karte],['nacht',W.nacht?'nacht':W.karte],...(W.wolken?[['wolken','wolken']]:[])]){if(n==='nacht'&&!W.nacht){m.setTexture(n,q.bilder[0]);continue}const t=new BB.Texture(K[b],szene,{noMipmap:false,invertY:true,samplingMode:BB.Texture.TRILINEAR_SAMPLINGMODE});t.wrapV=BB.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=8;m.setTexture(n,t);q.bilder.push(t)}
 return q}
const pnBereit=q=>!!q&&q.bilder.every(t=>t.isReady())&&q.knoten.getChildMeshes().every(m=>m.material.isReady(m));
/* Ziel samt Karte fertig? */
const pnFertig=()=>!!PN.q&&!PN.q.schlicht&&pnBereit(PN.q);
/* Kugel des Planeten selbst zu sehen (dann ohne Lichtpunkt)? */
const pnDa=()=>PN.um.length>0&&pnBereit(PN.um[0].q);
/* wie viel Licht ein Mond bekommt: im Schatten seines Planeten fast keins; beim Erdmond kupferrot durch die Erdluft */
function pnFinster(m,O,E){const so=sfEin(O).map(x=>-x),v=sfAb(O,E),x=-sySkal(v,so);if(x<=0)return 0;const q=sfLen(sfPlus(v,so,x)),w=sfRadius(0)*SF.RS/SF.AE/sfLen(O),R=pnRadius(m.eltern);return 1-glatt(R-x*w,R+x*w,q)}
/* je Bild. Maßstab: Ziel mit Halbmesser 3 in Schiffsnähe, alles andere im gleichen Verhältnis; sehr Fernes rückt heran und wird im selben Maß kleiner (sieht gleich aus) */
function pnMalen(t){const U=PN.um;if(!U.length)return;for(const b of U)if(b.neu&&pnBereit(b.neu)){pnQweg(b.q);b.q=b.neu;b.neu=null}const z=U.find(b=>b.p===pnP());if(z)PN.q=z.q;
 const E=PN.ziel>=0?syOrt(U[0].p):null,an=!!E&&!!z&&SF.an&&SY.v>0&&pnDa()&&(FB.an&&MI.nr===3||!!PN.mond||!!PN.reise&&!!PN.reise.quer||sfLen([0,1,2].map(i=>E[i]+SY.rel[i]))<300*pnRadius(U[0].p)),RZ=z?pnRadius(z.p):1,f=$('c').clientHeight/2/Math.tan(kam.fov/2);
 let eis=null;for(const b of U){const q=b.q,p=b.p,P=an?p.eltern?syOrt(p):E:null,r=an?[0,1,2].map(i=>P[i]+SY.rel[i]):null,D=an?sfLen(r):1,zeig=an&&pnBereit(q)&&!caEile(p);b.bild=null;if(q.knoten.isEnabled(false)!==zeig)q.knoten.setEnabled(zeig);if(!zeig)continue;
  let e=D/RZ*3,g=pnRadius(p)/RZ;const px=pnRadius(p)/D*f;if(px<1.8)g*=1.8/px;if(e>900){const n=900+500*(1-900/e);g*=n/e;e=n}
  q.knoten.position.copyFrom(kam.position).addInPlace(v3(...sfEin(r)).scaleInPlace(e));q.knoten.scaling.setAll(g);q.knoten.computeWorldMatrix(true);q.kugel.computeWorldMatrix(true);planetSetzen(q,t,0);const so=v3(...sfEin(P).map(x=>-x));for(const m of q.mats){m.setVector3('so',so);m.setFloat('radius',q.r*g)}
  if(p.eltern){b.fin=pnFinster(p,P,E);const c=p.n==='Mond'?[.09,.03,.012]:[.012,.012,.014];const hell=(1+2*klemm(1-px/5))*(FB.hu?.55:1);/* als Punkt so hell wie ein Stern */q.mats[0].setVector3('licht',v3(...q.licht.map((x,i)=>x*(1-b.fin+b.fin*c[i])*hell)))}
  const o=flugBildort(r);b.bild=o?[o[0],o[1],Math.max(1.8,px)]:null;b.D=D;b.r=r;if(!q.schlicht)pnDrehen(q,p,so,t);if(p.n==='Enceladus'&&px>30)eis=[b,q.r*g,so]}
 if(eis)soEis(...eis);else soEis(null)
 pnNamen(an)}
/* Drehung: Richtung des Nullmeridians in die Kugel zurückrechnen */
function pnDrehen(q,p,so,t){let mer=null;if(p.eltern)mer=pnRaum(pnMondBahn(p,SY.T,true).v,-1);else if(p.sonne){const [ra,de,W0,W1]=PN_DREH[p.n],W=rad((W0+W1*SY.T)%360),A=sfRichtung(ra+90,0),N=sfRichtung(ra,de);mer=syKomb(A,Math.cos(W),pnKreuz(N,A),Math.sin(W))}else if(pnGebunden(p))mer=[so.x,so.y,so.z];
 if(mer){const inv=BB.Quaternion.Inverse(q.kugel.rotationQuaternion),o=v3(...mer).applyRotationQuaternion(inv);q.mats[0].setFloat('dreh',-Math.atan2(o.z,o.x))}else q.mats[0].setFloat('dreh',t*.012%TAU)}
/* Namen von Planet und Monden (auf Wunsch); verdeckte nicht */
const pnVerdeckt=b=>PN.um.some(c=>c!==b&&c.bild&&b.bild&&c.D<b.D&&Math.hypot(c.bild[0]-b.bild[0],c.bild[1]-b.bild[1])<c.bild[2]);
function pnNamen(an){const el=$('pnnamen'),z=an&&PN.namen&&!PN.reise&&PN.um.length>1;if(el.hidden===z)el.hidden=!z;if(!z)return;const frei=[];for(let i=PN.um.length-1;i>=0;i--){const b=PN.um[i],e=el.children[i],B=b.bild;let s=B&&(FB.an||b.p!==pnP())&&B[0]>0&&B[1]>0&&B[0]<innerWidth-30&&B[1]<innerHeight&&!pnVerdeckt(b);if(s){const x=B[0]+Math.min(B[2]*.75,innerWidth)+6,y=B[1]-Math.min(B[2]*.75,innerHeight)-9,w=e.offsetWidth||40;/* übereinander: der äußere Mond geht vor */s=!frei.some(q=>x<q[0]+q[2]+4&&q[0]<x+w+4&&Math.abs(y-q[1])<17);if(s){frei.push([x,y,w]);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}}e.style.visibility=s?'visible':'hidden'}}
/* Mond (oder Planet) unter der Maus; null = nichts */
function pnTreffer(x,y){if(PN.reise)return null;let s=null,b=TOUCH?30:16;for(const c of PN.um){if(!c.bild||c.p===pnP()||pnVerdeckt(c))continue;const w=Math.max(0,Math.hypot(c.bild[0]-x,c.bild[1]-y)-c.bild[2]);if(w<b){b=w;s=c}}const z=PN.um.find(c=>c.p===pnP());if(s&&z&&z.bild&&z.D<s.D&&Math.hypot(z.bild[0]-x,z.bild[1]-y)<z.bild[2])return null;return s?s.p:null}
function pnTip(x,y){const p=pnTreffer(x,y),tip=$('tip');$('c').style.cursor=p?'pointer':'grab';if(!p){tip.style.display='none';return null}
 tip.innerHTML='<b>'+esc(p.voll)+'</b><br><span class="m">'+pcOder('Klick','Tippen')+' = hinfliegen</span>';tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,x+14))+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,y+14)+'px';return p}
function pnKlick(x,y){const p=pnTip(x,y);$('tip').style.display='none';if(p)pnHin(PN.ziel,p.eltern?p:null)}
/* N × A im gleichen Drehsinn wie die Himmelsrichtungen (Rektaszension wächst nach Osten) */
function pnKreuz(N,A){const X=sfRichtung(0,0),Y=sfRichtung(90,0),Z=sfRichtung(0,90),k=v=>[sySkal(v,X),sySkal(v,Y),sySkal(v,Z)],n=k(N),a=k(A),c=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];return [0,1,2].map(i=>X[i]*c[0]+Y[i]*c[1]+Z[i]*c[2])}
/* ---------- Karte ---------- */
function pnKarte(){if(PN.mond){pnMondKarte();return}const p=SY.P[PN.ziel],W=PN.welt,M=pnMonde(p),k=$('fkarte'),w=pnWarm(p),L=[];if(p.sonne)L.push(W.text);else{L.push('<b class="u">So könnte er aussehen.</b> '+(p.art===3?'Auf echten Aufnahmen ist er nur ein Lichtpunkt.':'Eine Aufnahme von ihm gibt es nicht.'),'<b>'+W.name+'.</b> '+W.text)}
 if(!p.sonne&&w)L.push('Temperatur: etwa '+haZahl(Math.round((w.T-273)/10)*10||0).replace('-','−')+' °C '+(w.eigen?'(aus seinem Licht bestimmt)':'(gerechnet, ohne Wärmestau durch Luft)'));
 const x=2*Math.asin(klemm(sfRadius(SY.stern)*SF.RS/SF.AE/p.a,0,1))*180/Math.PI/.533;if(p.n!=='Erde')L.push((p.sonne?'Die Sonne':'Sein Stern')+' steht dort '+(x>.93&&x<1.07?'so groß am Himmel wie bei uns die Sonne.':(x>=10?haZahl(Math.round(x)):haZahl(+x.toPrecision(2)))+'-mal so groß am Himmel wie bei uns die Sonne.'));if(pnGebunden(p))L.push('Vermutlich zeigt er seinem Stern immer dieselbe Seite: dort ist immer Tag, gegenüber immer Nacht.');
 k.innerHTML='<b>'+esc(p.voll)+'</b>'+pnListe(M,p.n==='Erde'?'Flug zum Mond':/Jupiter|Saturn/.test(p.n)?'Flug zu den großen Monden':'Flug zum größten Mond')+L.map(t=>'<div>'+t+'</div>').join('')+'<div class="sya pn">'+syAngaben(p)+'</div>'+'<button id="fkzu" title="Schließen">×</button>';pnKnoepfe()}
const pnListe=(M,t)=>M.length?'<div class="pnm"><b>'+t+'</b></div><div class="syl">'+M.map(m=>'<button data-m="'+m.n+'"><span>'+esc(m.n)+'</span><span>'+syDauer(m.u)+'</span></button>').join('')+'</div>':'';
function pnKnoepfe(){const k=$('fkarte'),M=pnMonde(SY.P[PN.ziel]);$('fkzu').onclick=()=>{k.hidden=true};k.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>pnHin(PN.ziel,M.find(m=>m.n===b.dataset.m)||null))}
function pnMondKarte(){const m=PN.mond,e=m.eltern,k=$('fkarte'),g=2*Math.asin(e.R*6371/m.km)*180/Math.PI/.518,b=pnMondBahn(m,SY.T),x=m.R*2*6371,z=haZahl(+g.toPrecision(2)),E=e.n==='Erde'?'der Erde':e.n;
 const L=[m.text,'Durchmesser: '+haZahl(Math.round(x/10)*10)+' Kilometer','Abstand '+(e.n==='Erde'?'zur Erde':'zu '+e.n)+(m.n==='Mond'?' heute: ':': ')+haZahl(Math.round(b.r/1000)*1000)+' Kilometer','Ein Umlauf: '+syDauer(m.u)+'. Er zeigt '+E+' immer dieselbe Seite.',(e.n==='Erde'?'Die Erde':e.n)+' steht dort '+z+'-mal so groß am Himmel wie bei uns der Mond.'];
 if(pnFinster(m,syOrt(m),syOrt(e))>.5)L.push('<b class="u">Gerade Mondfinsternis:</b> Er steht im Schatten '+(e.n==='Erde'?'der Erde':'von '+e.n)+'.');const M=pnMonde(e).filter(q=>q!==m);
 L.push('<small>'+PN.welt.text+'</small>');k.innerHTML='<b>'+esc(m.n)+'</b>'+pnListe(M,'Weiter zu')+L.map(t=>'<div>'+t+'</div>').join('')+'<button id="fkzu" title="Schließen">×</button>';pnKnoepfe()}

