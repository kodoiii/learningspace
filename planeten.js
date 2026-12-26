/* LearningSpace – Planetenwelten (Babylon.js): jedes Fach ein Fantasieplanet, jedes Thema eine Umlaufbahn, jede Frage ein Kristall darauf. Immer nur ein Planet, keine Monde.
   Oberflächen vollständig im Shader gerechnet: Gelände, Relief, Wolken mit Schatten, Meere mit Sonnenglanz, Lava, Nachtlichter, Polarlicht, Ringe mit Schatten. */
'use strict';
/* art: 0 Wüste, 1 Eis, 2 Gasriese, 3 Ozean, 4 Lava, 5 Dschungel, 6 Krater (Monde), 7 Kristallwelt.  f = drei Farben, l = Lufthülle, ring = [innen, außen, Farbe] in Planetenradien, abpl = Pol-/Äquatorradius (Gasriesen immer deutlich abgeplattet) */
const PLANETEN={
 eis:{art:1,name:'Eiswelt',f:[0xe8f4ff,0x7fb4dc,0x2c5f92],l:0x7fc4ff,luft:.8,k:1},
 riese:{art:2,name:'Gasriese mit Ring',f:[0xf0d9b0,0xc08a58,0x7d4a30],l:0xffd9a0,luft:.55,ring:[1.52,2.42,0xd9c3a0],k:1,abpl:.87},
 lava:{art:4,name:'Lavawelt',f:[0x2a211f,0x4d3a33,0xff5a14],l:0xff6a2a,luft:.75,k:.95},
 dschungel:{art:5,name:'Dschungelwelt',f:[0x2f6b2c,0x8a9a3c,0x0f5a66],l:0x8fe0c0,luft:.9,k:1},
 ozean:{art:3,name:'Ozeanwelt',f:[0x4f7a3a,0xb59a68,0x0b3a78],l:0x6fb0ff,luft:1,k:1.02},
 wueste:{art:0,name:'Wüstenwelt',f:[0xd9964f,0x9c4f2a,0xf0d2a0],l:0xffb070,luft:.6,k:.98},
 violett:{art:7,name:'Kristallwelt',f:[0x8a4fc0,0x3a2a78,0xff9ae8],l:0xc48aff,luft:.85,ring:[1.75,2.05,0xb090ff],k:.95},
 sturm:{art:2,name:'Blauer Sturmriese',f:[0xbfe4f4,0x3f86c8,0x1d3f8a],l:0x7fc0ff,luft:.7,ring:[1.9,2.08,0x9fb8d0],k:1.02,abpl:.90}};
const PLANETFOLGE=['riese','ozean','eis','wueste','lava','dschungel','violett','sturm'];
const PLANETFACH={mathe:'eis',mathematik:'eis',physik:'riese',chemie:'lava',biologie:'dschungel',bio:'dschungel',englisch:'ozean',deutsch:'violett',geschichte:'wueste',erdkunde:'ozean',geografie:'ozean',geographie:'ozean',latein:'wueste','französisch':'sturm',musik:'violett',informatik:'sturm'};
/* Welt je Fach: bekannte Fächer haben eine feste Welt, doppelte nehmen die nächste freie */
function weltenVerteilen(F){const zu=new Map(),frei=new Set(PLANETFOLGE);for(const f of F){const w=PLANETFACH[f.trim().toLowerCase()];if(w&&frei.has(w)){zu.set(f,w);frei.delete(w)}}
 for(const f of F)if(!zu.has(f)){const w=frei.size?[...frei][0]:PLANETFOLGE[zu.size%8];frei.delete(w);zu.set(f,w)}return zu}

const RAUSCH3=`
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 DR=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fb(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<8;i++){if(i>=o)break;s+=a*n3(p);p=DR*p*2.03+1.3;a*=.5;}return s;}
float grat(vec3 p,int o){float s=0.,a=.5,w=1.;for(int i=0;i<8;i++){if(i>=o)break;float n=1.-abs(n3(p)*2.-1.);n*=n*w;w=clamp(n*1.8,0.,1.);s+=a*n;p=DR*p*2.07+3.1;a*=.5;}return s;}
/* Zellen: x = Abstand, y = Rand, z = Zufall je Zelle */
vec3 zelle(vec3 x){vec3 i=floor(x),f=x-i;float a=9.,b=9.,k=0.;for(int X=-1;X<2;X++)for(int Y=-1;Y<2;Y++)for(int Z=-1;Z<2;Z++){vec3 g=vec3(float(X),float(Y),float(Z)),c=i+g;vec3 o=vec3(h3(c),h3(c+17.),h3(c+31.));float d=length(g+o-f);if(d<a){b=a;a=d;k=o.x;}else if(d<b)b=d;}return vec3(a,b-a,k);}`;
S3.planetVertexShader='precision highp float;attribute vec3 position;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;varying vec3 vO;void main(){vO=position;vec4 w=world*vec4(position,1.);vP=w.xyz;gl_Position=viewProjection*w;}';
S3.planetFragmentShader=`precision highp float;varying vec3 vP;varying vec3 vO;uniform mat4 world;uniform vec3 auge;uniform vec3 so;uniform vec3 mitte;uniform float radius;uniform float t;uniform float seed;uniform float dreh;uniform vec3 f0;uniform vec3 f1;uniform vec3 f2;uniform vec3 luft;uniform float luftK;uniform vec3 ringN;uniform vec4 ring;uniform float fein;uniform float heiss;uniform float abpl;
#ifdef FERN
uniform vec3 licht;uniform vec3 eigen;uniform float nachtK;
#if ART==9
uniform sampler2D karte;uniform sampler2D nacht;
#ifdef WOLKEN
uniform sampler2D wolken;
#endif
#endif
#endif
${RAUSCH3}
float krater(vec3 p,float s,float anteil){vec3 z=zelle(p*s);if(z.z>anteil)return 0.;float r=z.x/(.18+.32*z.z/anteil);return r<1.?mix(-.9,.55,smoothstep(.55,1.,r)):.55*exp(-(r-1.)*5.);}
float tag;vec3 soP;   /* soP: Sonne im gedrehten Kugelsystem */
/* Ort auf der Karte (Mitte = Länge 0); Naht bei 180° ohne Streifen */
vec2 kartenOrt(vec3 p){float lo=-atan(p.z,p.x)/6.2831853,ua=fract(lo+.5),ub=fract(lo)-.5;return vec2(fwidth(ua)<fwidth(ub)+.001?ua:ub+1.,.5+asin(clamp(p.y,-1.,1.))/3.14159265);}
/* Oberfläche an der Stelle p: Farbe, Höhe, Glanz, Leuchten, Wolken */
void welt(vec3 p,out vec3 c,out float h,out float glanz,out float rau,out float relief,out vec3 leucht,out float wolk,out float wolkS,out vec3 wf){vec3 q=p+seed*7.13;int ok=int(fein);c=vec3(0.);h=0.;glanz=0.;rau=30.;relief=1.;leucht=vec3(0.);wolk=0.;wolkS=0.;wf=vec3(1.);
#if ART==0
 /* Wüste: Hochländer, Schluchten, Dünenfelder, Krater, Eiskappen, Staubstürme */
 float w=fb(q*1.6,ok),g=grat(q*2.6+w,ok),sch=smoothstep(.035,.0,abs(fb(q*1.3+w*.9,ok)-.47));float d=sin((q.x*1.3+q.z+fb(q*5.,4)*1.1)*95.)*.5+.5;float duene=smoothstep(.40,.52,w)*(1.-smoothstep(.5,.9,g));
 h=w*.6+g*.42-sch*.35+duene*d*.018+krater(q,3.5,.16)*.06+krater(q+3.,9.,.2)*.022;c=mix(f1,f0,smoothstep(.25,.75,h));c=mix(c,f2,duene*(.35+.25*d));c*=.72+.5*fb(q*16.,4);float sl=sin(h*70.)*.5+.5;c=mix(c,c*vec3(.78,.66,.58),sl*.28*g);c=mix(c,f1*.35,sch*.75);
 float kap=smoothstep(.80,.90,abs(p.y)+(fb(q*7.,4)-.5)*.16);c=mix(c,vec3(.92,.90,.86),kap);h+=kap*.05;wolk=smoothstep(.56,.80,fb(q*2.2+vec3(t*.004,0.,t*.003)+fb(q*4.,4)*.8,ok))*.55;wf=f2;relief=1.15;
#elif ART==1
 /* Eis: Schollen, lange Risse, Gletscherspalten, blaues Tiefeneis, Polarlicht */
 vec3 u=q+vec3(fb(q*3.,4),fb(q*3.+9.,4),fb(q*3.+17.,4))*.35;vec3 z=zelle(u*2.6),z2=zelle(u*8.);float r1=smoothstep(.055,.0,z.y),r2=smoothstep(.07,.0,z2.y)*.6;float lin1=smoothstep(.02,.0,abs(fb(q*1.1+4.,5)-.5))+smoothstep(.014,.0,abs(fb(q*1.7+14.,5)-.47))*.8;float w=fb(q*4.,ok),g=grat(q*5.,ok);
 h=.45*w+.22*z.z+g*.16-r1*.28-r2*.10+lin1*.05;c=mix(f0,f1,smoothstep(.42,.66,w)*.55+.22*z.z);c=mix(c,f2,clamp(r1*.9+r2*.6,0.,1.));c=mix(c,vec3(.50,.32,.25),clamp(lin1,0.,1.)*.42);c*=.82+.34*fb(q*22.,4);c*=.80;glanz=.45*(1.-r1)*(.5+w);rau=60.;relief=.8;
 float pb=exp(-pow((abs(p.y)-.80-.05*sin(atan(p.x,p.z)*4.+t*.2))/.05,2.));leucht+=vec3(.12,1.,.55)*pb*(.35+.65*n3(vec3(atan(p.x,p.z)*14.,p.y*4.,t*.35)))*smoothstep(.25,-.25,tag)*.55;
#elif ART==2
 /* Gasriese: verwirbelte Bänder, Scherströmung, Wirbelsturm, Blitze auf der Nachtseite */
 float b=p.y;float str=fb(vec3(p.x*3.,b*13.,p.z*3.)+seed,ok);vec3 u=p*vec3(4.,16.,4.)+vec3(str*1.7,0.,str*1.2);float tu=fb(u+vec3(sin(b*21.)*t*.02,0.,0.)+fb(u*2.1,5)*1.5,ok);
 vec3 sp=normalize(vec3(.72,-.34,.60));vec2 e=vec2(dot(p,normalize(cross(sp,vec3(0.,1.,0.))))/.24,(p.y-sp.y)/.125);float er=length(e)*(dot(p,sp)>0.?1.:9.);
#ifdef FERN
 er+=9.*step(fract(seed*3.71),.6);   /* Wirbelsturm nur bei manchen */
#endif
 float wb=atan(e.y,e.x)+4.5*exp(-er*1.2)-t*.05;float st=smoothstep(1.15,.75,er);
 float yb=b+(tu-.5)*.085*(1.-st);float ba=.5+.5*sin(yb*24.+seed)*cos(yb*9.7+1.)+.22*sin(yb*61.);c=mix(f1,f0,smoothstep(.15,.85,ba));c=mix(c,f2,smoothstep(.55,1.,sin(yb*13.+2.+seed)*.5+.5)*.65);c*=.74+.52*tu;
 float sw=fb(vec3(cos(wb)*er*3.,sin(wb)*er*3.,er*5.),5);c=mix(c,mix(f2*1.1,f0,smoothstep(.3,.7,sw)),st*.9);c=mix(c,f0*1.15,smoothstep(.16,.0,abs(er-1.12))*.5);c=mix(c,c*vec3(.62,.72,.88),smoothstep(.62,.98,abs(b))*.7);
 h=tu*.05+ba*.02;relief=.30;float zt=floor(t*1.3),bl=step(.80,h3(vec3(zt,seed,3.)));vec3 zo=normalize(vec3(h3(vec3(zt,1.,seed)),.6*h3(vec3(zt,2.,seed))+.2,h3(vec3(zt,4.,seed)))-.5);float zd=length(p-zo);leucht+=vec3(.6,.7,1.)*bl*exp(-zd*zd*220.)*(.3+.7*tu)*(.5+.5*sin(t*47.))*smoothstep(.0,-.2,tag)*1.6;
#elif ART==3||ART==5
 /* Ozean/Dschungel: Kontinente, Küsten, Gebirge mit Schnee, Flüsse, Wolkenwirbel, Nachtlichter bzw. Leuchtpflanzen */
 float w=fb(q*1.35+fb(q*2.7,4)*.55,ok),g=grat(q*4.2,ok);
#if ART==3
 float see=.525;
#else
 float see=.445;
#endif
 float la=w-see+(g-.35)*.045,land=smoothstep(-.002,.004,la);float ho=max(la,0.)*3.2+g*.30*smoothstep(0.,.1,la);float br=abs(p.y),fe=fb(q*3.3+20.,5);
 float fl=smoothstep(.012,.0,abs(fb(q*5.5+7.,5)-.5))*smoothstep(.01,.05,la)*(1.-smoothstep(.18,.3,ho));
 vec3 wald=mix(f0*.55,f0,fb(q*19.,4)),ld=mix(wald,f1,smoothstep(.48,.66,fe)*(1.-smoothstep(.45,.75,br)));ld=mix(ld,vec3(.30,.25,.21),smoothstep(.18,.34,ho));ld=mix(ld,vec3(.62,.66,.72),smoothstep(.36,.44,ho+br*.16));ld=mix(ld,vec3(.80,.72,.52),smoothstep(.022,.0,la)*.7);ld=mix(ld,f2*1.4,fl);
 vec3 me=mix(f2*.55,f2*1.5+vec3(0.,.09,.09),smoothstep(-.085,.0,la));me*=.9+.2*n3(q*40.);c=mix(me,ld,land);float eis=smoothstep(.82,.88,br+(fb(q*6.,4)-.5)*.14);c=mix(c,vec3(.58,.64,.72)*(.85+.3*fb(q*14.,4)),eis);
 h=land*(.30*ho+.06)+eis*.03;glanz=(1.-land)*(1.-eis)*1.5;rau=90.;relief=1.5;
 vec3 wq=q+vec3(t*.006,0.,-t*.004);vec3 wv=vec3(fb(wq*2.,5),fb(wq*2.+5.,5),fb(wq*2.+11.,5));wolk=smoothstep(.55,.86,fb(wq*vec3(2.4,3.6,2.4)+wv*1.7,ok)+.05*sin(p.y*9.));vec3 sq=wq+so*.035;wolkS=smoothstep(.55,.86,fb(sq*vec3(2.4,3.6,2.4)+wv*1.7,ok)+.05*sin(p.y*9.));
#if ART==3
 float sta=smoothstep(.60,.80,fb(q*9.,4))*land;leucht+=vec3(1.,.66,.28)*sta*pow(n3(q*95.),5.)*9.*smoothstep(.06,-.14,tag)*(1.-wolk)*(1.-eis);
#else
 leucht+=vec3(.10,.95,.75)*smoothstep(.50,.72,fb(q*7.,5))*land*pow(n3(q*60.),3.)*2.2*smoothstep(.06,-.14,tag)*(1.-wolk);
#endif
#elif ART==4
 /* Lava: erstarrte Platten, glühende Risse, Lavaseen, Vulkankegel, Aschewolken */
 vec3 u=q+vec3(fb(q*2.6,5),fb(q*2.6+8.,5),fb(q*2.6+15.,5))*.55;vec3 z=zelle(u*3.),z2=zelle(u*9.);float w=fb(q*2.,ok),g=grat(q*4.,ok);float ris=exp(-z.y*26.)*smoothstep(.32,.58,w)+exp(-z2.y*24.)*.45*smoothstep(.45,.62,w);float sea=smoothstep(.63,.70,w+.05*g);float gl=clamp(ris+sea,0.,1.);
 h=.5*w+.32*g-.22*ris-.2*sea+krater(q,4.,.14)*.07;c=mix(f0,f1,g*1.3)*(.6+.7*fb(q*18.,4));c*=1.-.6*gl;float pu=.72+.28*sin(t*.7+w*30.)+.25*n3(q*24.+t*.12);float kr=smoothstep(.38,.62,fb(q*26.+t*.02,4));leucht+=mix(vec3(.9,.07,.01),vec3(1.,.52,.10),pow(gl,1.5)*(1.-.6*kr*sea))*pow(gl,1.35)*pu*3.;wolk=smoothstep(.56,.82,fb(q*2.6+vec3(t*.006),ok))*.6;wf=vec3(.16,.13,.12);relief=1.5;
#elif ART==7
 /* Kristallwelt: Hexagone aus leuchtendem Mineral in dunklem Gestein, Nebelmeere */
 vec3 u=q+fb(q*2.,5)*.3;vec3 z=zelle(u*5.),z2=zelle(u*15.);float w=fb(q*1.7,ok),g=grat(q*3.4,ok);float fe=smoothstep(.44,.56,w);h=.38*w+.2*g+fe*(z.z*.20+z2.z*.05);c=mix(f1,f0,g*1.1)*(.6+.7*fb(q*15.,4));c=mix(c,mix(f0,f2,z.z)*(.55+.55*z2.z),fe*.8);glanz=fe*(.5+z.z);rau=40.;leucht+=mix(f0,f2,z.z)*exp(-z.y*30.)*fe*(.45+.35*sin(t*.8+z.z*20.))*.9;wolk=smoothstep(.55,.80,fb(q*2.3+vec3(0.,t*.004,0.),ok))*.6;wf=mix(f2,vec3(1.),.5);relief=1.4;
#elif ART==9
 /* echte Karte (Sonnensystem) */
 vec2 uk=kartenOrt(p);c=pow(texture2D(karte,uk).rgb,vec3(2.2));glanz=nachtK*smoothstep(.0,.05,c.b-c.r)*.5;rau=70.;leucht+=nachtK*pow(texture2D(nacht,uk).rgb,vec3(2.2))*1.6*smoothstep(.06,-.14,tag);relief=0.;
#ifdef WOLKEN
 /* echtes Wolkenbild; der Schatten fällt von der Sonne weg, bei tiefer Sonne weiter */
 wolk=texture2D(wolken,uk).r;wolkS=texture2D(wolken,kartenOrt(normalize(p+soP*(.004+.010*smoothstep(.5,.05,tag))))).r;leucht*=1.-wolk*.7;
#endif
#elif ART==10
 /* Hülle aus Dunst: zarte Bänder, kaum Muster */
 float w=fb(vec3(q.x*1.2,p.y*7.+seed,q.z*1.2),4),b=.5+.5*sin(p.y*11.+seed+w*1.5);c=mix(f1,f0,b);c=mix(c,f2,smoothstep(.5,.75,w)*.6);c*=.93+.14*fb(vec3(q.x*2.5,p.y*22.,q.z*2.5),5);relief=0.;
#elif ART==11
 /* ferner Mond: nur seine mittlere Farbe */
 c=f0;relief=0.;
#else
 /* Kratermond: Meere, Krater in drei Größen, Strahlenkränze */
 float w=fb(q*1.5,ok);float k=krater(q,2.2,.40)*.13+krater(q+5.,5.5,.42)*.055+krater(q+9.,13.,.45)*.022;h=w*.35+k+fb(q*14.,5)*.06;c=mix(f1,f0,smoothstep(.36,.60,w));c=mix(c,f2,smoothstep(.03,.09,k)*.45);c*=.74+.5*fb(q*17.,5);relief=1.7;
#endif
 }
vec3 zuP(vec3 o,float ca,float sa){return vec3(o.x*ca-o.z*sa,o.y,o.x*sa+o.z*ca);}
void main(){vec3 N=normalize(mat3(world)*(vO/vec3(1.,abpl*abpl,1.))),V=normalize(auge-vP);
#ifdef FERN
 float a=dreh;
#else
 float a=dreh+t*.012;
#endif
 float ca=cos(a),sa=sin(a);vec3 o=normalize(vO);tag=dot(N,so);soP=zuP(normalize(so*mat3(world)),ca,sa);
 vec3 c,leucht,wf;float h,glanz,rau,relief,wolk,wolkS;welt(zuP(o,ca,sa),c,h,glanz,rau,relief,leucht,wolk,wolkS,wf);
#ifdef FERN
#if ART!=4&&ART!=9
 leucht=vec3(0.);   /* keine Stadtlichter, Polarlichter, Blitze erfinden */
#endif
#endif
#if ART==9||ART==10||ART==11
 vec3 nn=N;   /* glatt: die Oberfläche nur einmal rechnen statt dreimal (spart rund zwei Drittel) */
#else
 /* Relief: Höhe an zwei Nachbarstellen, Schrittweite passend zur Bildgröße */
 vec3 T1=normalize(cross(abs(o.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),o)),T2=cross(o,T1);float e=clamp(length(fwidth(o))*.75,.0012,.03);vec3 x1,x2,x3;float h1,h2,y1,y2,y3,y4,y5;
 welt(zuP(normalize(o+T1*e),ca,sa),x1,h1,y1,y2,y3,x2,y4,y5,x3);welt(zuP(normalize(o+T2*e),ca,sa),x1,h2,y1,y2,y3,x2,y4,y5,x3);
 vec3 gl=(T1*(h1-h)+T2*(h2-h))/e*relief*.16;gl*=1.4/(1.4+length(gl));vec3 gr=mat3(world)*gl;vec3 nn=normalize(N-gr);nn=normalize(mix(N,nn,smoothstep(.02,.28,dot(N,V))));
#endif
 float li=max(dot(nn,so),0.)*smoothstep(-.10,.14,tag);
#ifdef FERN
 vec3 son=licht*2.5;
#else
 vec3 son=vec3(1.,.95,.87)*2.5;
#endif

 /* Schatten des Rings auf dem Planeten */
 float sr=1.;if(ring.y>0.){float k=-dot(vP-mitte,ringN)/dot(so,ringN);if(k>0.){float rr=length(vP-mitte+so*k)/radius;float dd=smoothstep(ring.x,ring.x+.05,rr)*(1.-smoothstep(ring.y-.05,ring.y,rr));dd*=1.-.95*smoothstep(.045,.03,abs((rr-ring.x)/(ring.y-ring.x)-.64));sr=1.-.72*dd*(.45+.55*n3(vec3(rr*46.,seed,1.)));}}
 vec3 warmT=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.02,.30,tag));
#ifdef FERN
 warmT=mix(vec3(1.),warmT,min(1.,luftK*3.));   /* ohne Luft kein Abendrot */
#endif
 vec3 rest=vec3(.030,.040,.065);
#ifdef FERN
 rest=mix(vec3(.014),rest,min(1.,luftK*3.));   /* ohne Luft bleibt die Nachtseite grau und fast schwarz */
#endif
 vec3 aus=c*(li*son*warmT*sr*(1.-.55*wolkS)+rest);vec3 H=normalize(so+V);aus+=glanz*pow(max(dot(nn,H),0.),rau)*son*warmT*sr*(1.-wolk);
 float wl=smoothstep(-.12,.35,tag+(wolk-wolkS)*.5);aus=mix(aus,wf*(wl*son*.31*warmT*sr+vec3(.02,.03,.05)),wolk*.9);aus+=leucht*(1.-wolk*.6);
#ifdef FERN
 aus+=eigen*(.25+1.6*dot(c,vec3(.4)))*(.45+.55*max(dot(N,V),0.));
#endif
 float fr=1.-max(dot(N,V),0.);aus=mix(aus,luft*(max(tag+.15,0.)*1.5),clamp(pow(fr,2.6)*luftK*.85,0.,.9)*smoothstep(-.25,.1,tag));aus+=luft*pow(fr,3.)*heiss*.7;
 gl_FragColor=vec4(aus,1.);}`;
/* Lufthülle: Leuchten am Rand, zur Sonne hin hell, am Terminator warm */
S3.huelleVertexShader=S3.planetVertexShader;
S3.huelleFragmentShader='precision highp float;varying vec3 vP;varying vec3 vO;uniform vec3 auge;uniform vec3 so;uniform vec3 mitte;uniform float radius;uniform vec3 luft;uniform float luftK;uniform float heiss;uniform vec3 ringN;uniform float abpl;vec3 rund(vec3 v){return v+ringN*dot(v,ringN)*(1./abpl-1.);}void main(){vec3 D=normalize(rund(vP-auge)),m=rund(mitte-auge);float k=dot(m,D);vec3 q=D*k-m;float d=length(q)/radius;float x=(d-1.)/.16;if(x>1.)discard;vec3 n=q/max(length(q),1e-4);float l=smoothstep(-.35,.75,dot(n,so));float g=x<0.?0.:pow(1.-x,3.2);float rueck=pow(max(dot(D,so),0.),12.)*1.5;vec3 c=mix(vec3(1.,.45,.2)*.6,luft,smoothstep(.05,.45,l));gl_FragColor=vec4(c*g*(l*1.15+rueck+heiss*.8)*luftK,1.);}';
/* Ring: feine Rillen, Teilungen, Eisglitzern, Schatten des Planeten, Durchlicht */
S3.ringVertexShader=S3.planetVertexShader;
S3.ringFragmentShader=`precision highp float;varying vec3 vP;varying vec3 vO;uniform vec3 auge;uniform vec3 so;uniform vec3 mitte;uniform float radius;uniform vec3 farbe;uniform vec4 ring;uniform float seed;uniform float t;uniform vec3 ringN;uniform float abpl;uniform float nachtK;${RAUSCH3}
vec3 rund(vec3 v){return v+ringN*dot(v,ringN)*(1./abpl-1.);}
void main(){vec3 q=vP-mitte;float r=length(q)/radius,x=(r-ring.x)/(ring.y-ring.x);if(x<0.||x>1.)discard;float d=.30+.55*n3(vec3(r*16.,seed,0.))+.38*(n3(vec3(r*70.,seed,2.))-.5)+.25*(n3(vec3(r*260.,seed,5.))-.5);d*=smoothstep(0.,.06,x)*smoothstep(1.,.95,x);/* innen durchscheinend (C-Ring), heller B-Ring, Cassinische Teilung, matter A-Ring mit Encke-Lücke */d*=mix(.35,1.25,smoothstep(.16,.24,x));d*=x>.64?.80:1.;d*=1.-.97*smoothstep(.040,.030,abs(x-.64));d*=1.-.92*smoothstep(.013,.008,abs(x-.88));d=clamp(d,0.,1.);
 vec3 qr=rund(q),sr=normalize(rund(so));float k=dot(qr,sr);float s=1.;if(k<0.){float e=length(qr-sr*k)/radius;s=smoothstep(.97,1.04,e);}float a=atan(vO.x,vO.z)+t*.02/r;float gl=pow(n3(vec3(cos(a)*r*90.,sin(a)*r*90.,3.)),9.)*2.2;vec3 V=normalize(auge-vP);float durch=pow(max(dot(-V,so),0.),6.)*1.6;
 vec3 c=farbe*(.75+.5*n3(vec3(r*40.,seed,9.)))*(1.15+gl+durch)*s+farbe*.012;/* echter Saturn von der unbeleuchteten Seite: nur dünne Stellen lassen Licht durch, der dichte B-Ring wird dunkel */if(nachtK>.5&&dot(so,ringN)*dot(auge-vP,ringN)<0.)c*=.06+1.5*d*pow(1.-d,1.3);gl_FragColor=vec4(c,d*.92);}`;
const PLANETMATS=[];
function planetMat(sh,def,misch){const m=new BB.ShaderMaterial(sh,szene,sh,{attributes:['position'],uniforms:['world','viewProjection','auge','so','mitte','radius','t','seed','dreh','f0','f1','f2','luft','luftK','ringN','ring','fein','heiss','farbe','abpl','licht','eigen','nachtK'],samplers:(def||[]).includes('#define ART 9')?['karte','nacht',...(def.includes('#define WOLKEN')?['wolken']:[])]:[],defines:def||[],needAlphaBlending:!!misch});m.backFaceCulling=false;m.setFloat('t',0);m.setFloat('heiss',0);m.setFloat('fein',6);m.setFloat('abpl',1);if(misch){m.disableDepthWrite=true;m.alphaMode=misch}PLANETMATS.push(m);return m}
/* baut Kugel, Lufthülle und Ring; eltern = Knoten in der Welt */
/* achse = Drehachse: Wolkenbänder, Ring (Äquatorebene) und Mondbahnen richten sich danach */
function planetBauen(P,r,seed,eltern,gross,achse=v3(.15,1,.1).normalize()){const k=BB.MeshBuilder.CreateSphere('planet',{diameter:2*r,segments:gross?64:32},szene),m=planetMat('planet',['#define ART '+P.art,...(P.fern?['#define FERN']:[]),...(P.wolken?['#define WOLKEN']:[])]);k.material=m;k.parent=eltern;const lage=BB.Quaternion.FromUnitVectorsToRef(v3(0,1,0),achse,new BB.Quaternion());k.rotationQuaternion=lage.clone();k.scaling.y=P.abpl||1;
 const q={kugel:k,mats:[m],r,ringN:achse.clone(),achse};m.setFloat('seed',seed);m.setFloat('dreh',seed*1.7);['f0','f1','f2'].forEach((n,i)=>m.setColor3(n,lin(P.f[i])));
 const L=lin(P.l||0),K1=P.luft||0;m.setColor3('luft',L);m.setFloat('luftK',K1);m.setVector4('ring',new BB.Vector4(0,0,0,0));m.setVector3('ringN',q.ringN);
 if(K1){const h=BB.MeshBuilder.CreatePlane('huelle',{size:2*r*1.24,sideOrientation:2},szene),hm=planetMat('huelle',null,BB.Engine.ALPHA_ONEONE);h.billboardMode=7;h.material=hm;h.parent=eltern;h.isPickable=false;h.alphaIndex=6;hm.setColor3('luft',L);hm.setFloat('luftK',K1);q.mats.push(hm)}
 if(P.ring){const g=new BB.Mesh('ring',szene),n=160,p=[],I=[];for(let i=0;i<=n;i++){const a=i/n*TAU;for(const z of [P.ring[0],P.ring[1]])p.push(Math.sin(a)*z*r,0,Math.cos(a)*z*r)}for(let i=0;i<n;i++)I.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);g.setVerticesData('position',p);g.setIndices(I);
  const rm=planetMat('ring',null,BB.Engine.ALPHA_COMBINE);g.material=rm;g.parent=eltern;g.rotationQuaternion=lage.clone();g.isPickable=false;g.alphaIndex=7;
  const rv=new BB.Vector4(P.ring[0],P.ring[1],0,0);rm.setVector4('ring',rv);rm.setColor3('farbe',lin(P.ring[2]));rm.setFloat('seed',seed);m.setVector4('ring',rv);m.setVector3('ringN',q.ringN);q.mats.push(rm)}
 for(const x of q.mats){x.setFloat('radius',r);x.setFloat('abpl',P.abpl||1)}return q}
function planetSetzen(q,t,heiss){if(q.ringN)BB.Vector3.TransformNormalToRef(q.achse,q.kugel.parent.getWorldMatrix(),q.ringN);const w=q.kugel.parent.getAbsolutePosition(),fein=GRAFIK.stufe>2?8:GRAFIK.stufe>1?7:GRAFIK.stufe>0?6:4;for(const m of q.mats){m.setVector3('mitte',w);m.setVector3('ringN',q.ringN);m.setVector3('auge',kam.position);m.setVector3('so',SONNE.richt);m.setFloat('t',t);m.setFloat('heiss',heiss);m.setFloat('fein',fein)}}
function planetenWeg(){while(PLANETMATS.length)PLANETMATS.pop().dispose()}

/* ---------- Sonne: feste Richtung zum Schiff (links hinter dem Betrachter), dazu Sonnenscheibe am Himmel ---------- */
const SONNE={richt:v3(0,1,0)};
function sonneSetzen(az){const s=Math.sin(az),c=Math.cos(az),x=-.78,y=.34,z=.42,l=Math.hypot(x,y,z);SONNE.richt.set((x*c+z*s)/l,y/l,(-x*s+z*c)/l);sonne.direction.copyFrom(SONNE.richt).scaleInPlace(-1);SONNE.m.position.copyFrom(SONNE.richt).scaleInPlace(900)}
{S3.sonneVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=viewProjection*world*vec4(position,1.);}';
 S3.sonneFragmentShader='precision highp float;varying vec2 vU;void main(){float r=length(vU);float a=atan(vU.y,vU.x);float str=.5+.5*sin(a*11.+sin(a*5.)*2.);float k=smoothstep(.052,.045,r)*24.+.055/(r*r*18.+.02)*(1.-smoothstep(.5,1.,r))+pow(max(1.-r,0.),5.)*.16*str;gl_FragColor=vec4(vec3(1.,.88,.70)*k*.6*smoothstep(1.,.8,r),1.);}';
 const m=BB.MeshBuilder.CreatePlane('sonnenscheibe',{size:420,sideOrientation:2},szene),t=new BB.ShaderMaterial('sonne',szene,'sonne',{attributes:['position','uv'],uniforms:['world','viewProjection'],needAlphaBlending:true});t.alphaMode=BB.Engine.ALPHA_ONEONE;t.disableDepthWrite=true;t.backFaceCulling=false;m.material=t;m.billboardMode=7;m.isPickable=false;m.alphaIndex=2;SONNE.m=m}

/* ---------- Kristalle: geschliffener Stein mit innerem Feuer, Lichtbrechung und Sonnenblitz ---------- */
S3.kristallVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;varying vec3 vN;varying vec3 vO;void main(){vO=position;vec4 w=world*vec4(position,1.);vP=w.xyz;vN=mat3(world)*normal;gl_Position=viewProjection*w;}';
S3.kristallFragmentShader=`precision highp float;varying vec3 vP;varying vec3 vN;varying vec3 vO;uniform vec3 auge;uniform vec3 so;uniform vec3 farbe;uniform float glut;uniform float t;${RAUSCH3}
float umg(vec3 r){return .10+.35*smoothstep(-.2,.9,r.y)+1.1*smoothstep(.80,.97,sin(r.x*5.+r.y*9.)*sin(r.z*7.+1.))+3.5*pow(max(dot(r,so),0.),30.);}
void main(){vec3 N=normalize(vN),V=normalize(auge-vP);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),fr=.06+.94*pow(max(1.-nv,0.),4.);
 vec3 T1=refract(-V,N,.62),T2=refract(-V,N,.58),T3=refract(-V,N,.54);vec3 br=vec3(umg(T1),umg(T2),umg(T3));
 float ein=n3(vO*22.+T2*2.5),riss=pow(1.-abs(n3(vO*14.+T1*1.6)*2.-1.),10.);float kern=exp(-dot(vO.xz,vO.xz)*70.-vO.y*vO.y*9.);
 float li=max(dot(N,so),0.);vec3 c=farbe*(br*.42+li*.55+.10)*(.55+.9*ein)+farbe*glut*(.20+1.5*kern+riss*.6)*(.85+.15*sin(t*2.+vP.x*3.));
 c+=mix(vec3(1.),farbe,.25)*fr*umg(reflect(-V,N))*.75+vec3(1.,.96,.9)*pow(max(dot(reflect(-V,N),so),0.),160.)*5.;gl_FragColor=vec4(c,1.);}`;
