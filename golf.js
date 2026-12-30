/* LearningSpace – Aussicht am Lesepult: Villa über dem Golf von Neapel. Räume, Himmel und Berge sind mit Blender vorgerechnet (tools/golf),
   das Wasser rechnet die Grafikkarte live. Eigener kleiner WebGL-Bereich, nur solange das Pult offen ist; wird mit dem Pult geladen.
   Begehbar: Je Standort (a Säulenhalle, b Bibliothek, c Atrium; alle in einer Achse) ein Rundbild aus drei Teilen (0 zum Meer ±64°, 1 rechts herum, 2 links herum), dazu Decke (o) und Boden (u) für den Blick bis 60° nach oben und unten.
   Im Stand ein Bild je Bildpunkt. Beim Gehen wird jeder Raum aus Ebenen gezeichnet (tools/golf/lagen.py): R Raumhülle, V freistehende Dinge, D/E draußen, jede als Netz in ihrer wahren Entfernung; die Kanten kommen aus dem Alpha der Bilder.
   golfbilder.js (Blick zum Meer) kommt sofort, villabilder.js und villagang.js erst danach im Hintergrund; in den Grafikspeicher kommen die Ebenen nur für die Dauer des Gangs. Neuer Raum: Bilder rechnen, in lagen.py und packen.py eintragen, Zeile in GORTE, GWEG und GTUER. */
'use strict';
/* Römische Villa als Themenwelt (villawelt.js): die Szene läuft dann immer, nicht nur am Lesepult. Alles, was nur dafür dazukommt, steht hinter VW. Die Wände mit dem Lernstand (villawand.js) gibt es seit Version 62 auch am Lesepult der anderen Welten.
   An den Wänden (tools/golf/welt.py): fertige Ausschnitte des Rundbilds mit Rahmen und weißen Malgründen (Alpha 1), dazu live gemalte Bilder, die mit dem Licht dieser Malgründe malgenommen werden. Sturm = zweites Bild der Halle ohne Sonne, dunkler Himmel, dunkles Meer. */
const VW=WELTWAHL==='villa',golfAn=()=>PULT.an||VW,golfHaus=()=>$(VW?'villa':'pult');
/* Wandstücke je Raum: x = Abstand der Wand, m/hb Mitte und halbe Breite des Ausschnitts, e unten/oben (Grad); Malfeld: r0 Mitte (nach rechts gesehen, m), rb halbe Breite, u/o unten/oben über dem Boden */
const GNEU={a:{x:10.17,m:90,hb:19,e:[-7,10],r0:0,rb:2.7,u:1,o:2.6},c:{x:5.972,m:86.2,hb:14,e:[-13,16],r0:.4,rb:1.02,u:.8,o:2.92}},GKRANZ={d:4,x0:2.75,x1:5.95,u:1,o:2.6,m:134,hb:17,e:[-13,14]};
const GOLF_NEU=`
uniform sampler2D pl,pr,il,ir,kr,kl,kq;uniform int neu;uniform vec2 lod;uniform vec4 nw,nf;uniform vec2 ne;
vec3 nlin(vec3 c){c=min(c,.965);return -log(1.-pow(c,vec3(2.2)))/.092;}vec3 nton(vec3 c){return pow(1.-exp(-c*.092),vec3(1./2.2));}
vec4 anbringen(vec4 v,float az,float el){if(neu==0)return v;az=mod(az+3.14159265,6.2831853)-3.14159265;float g=degrees(az),h=degrees(el),s=az<0.?-1.:1.;vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
 vec2 p=vec2((g-s*nw.y)/(2.*nw.z)+.5,(ne.y-h)/(ne.y-ne.x)),r=min(p,1.-p);float w=smoothstep(0.,.025,min(r.x,r.y));
 if(w>0.){vec4 a=s<0.?textureLod(pl,p,0.):textureLod(pr,p,0.);vec3 c=a.rgb;float t=nw.x/abs(d.x);vec2 q=vec2((-s*d.z*t+s*nf.x)/(2.*nf.y)+.5,(nf.w-1.65-d.y*t)/(nf.w-nf.z));
  vec3 i=s<0.?textureLod(il,q,lod.x).rgb:textureLod(ir,q,lod.x).rgb;c=mix(c,nton(nlin(c)*pow(i,vec3(2.2))*(neu==1?5.5:2.6)),clamp(a.a*2.-1.,0.,1.));v=mix(v,vec4(c,1.),w);}
 if(neu==1&&d.z<0.){p=vec2((g-s*${GKRANZ.m}.)/${2*GKRANZ.hb}.+.5,(${GKRANZ.e[1]}.-h)/${GKRANZ.e[1]-GKRANZ.e[0]}.);r=min(p,1.-p);w=smoothstep(0.,.03,min(r.x,r.y));if(w>0.)v=mix(v,vec4((s<0.?textureLod(kl,p,0.):textureLod(kq,p,0.)).rgb,1.),w);
  float t=${GKRANZ.d}./-d.z,x=d.x*t,y=1.65+d.y*t;vec2 q=vec2((abs(x)-2.75)/3.2,(2.6-y)/1.6);if(q==clamp(q,0.,1.)){q.x=x>0.?.5-q.x*.5:.5+q.x*.5;vec4 k=textureLod(kr,q,lod.y);if(k.a>.004)v.rgb=mix(v.rgb,nton(nlin(v.rrr)*2.9*pow(k.rgb/k.a,vec3(2.2))),k.a);}}
 return v;}`;
const GOLF_ENTW=(VW?'uniform float hell;':'')+'vec3 entwickeln(vec3 c){'+(VW?'c=1.-pow(max(1.-c,0.),vec3(hell));':'')+'float g=dot(c,vec3(.24,.66,.10));c=mix(vec3(g),c,1.17);c=mix(c,c*c*(3.-2.*c),.30);vec2 r=gl_FragCoord.xy/bild-.5;return c*(1.-.26*dot(r,r));}';
/* Sturmhimmel: zwei Wolkenlagen aus der Wellenkachel, über dem Horizont ein fahler Streifen, darunter Regenschleier */
const GOLF_STURM=!VW?'':`
uniform float sturm;uniform sampler2D hs;
vec3 wolken(float az,float el){float h=max(el,0.);vec2 q=vec2(sin(az),cos(az))/(h+.16);float a=textureLod(wellen,q*.052+vec2(zeit*.0009,.0),2.).b,b=textureLod(wellen,q*.13+vec2(zeit*.0016,a*.05),1.).a,c=textureLod(wellen,q*.31+vec2(zeit*.0022,b*.04),0.).b;
 float n=smoothstep(.25,.80,a*.55+b*.30+c*.15);vec3 w=mix(vec3(.105,.125,.155),vec3(.40,.435,.47),n);w=mix(vec3(.50,.53,.53),w,smoothstep(.0,.13,h+(a-.5)*.05));
 float r=smoothstep(.45,.75,textureLod(wellen,vec2(az*.35+.2,.3),3.).b+.1*sin(az*7.+1.))*smoothstep(.22,.02,h);return mix(w,vec3(.27,.30,.33),r*.75);}`;
const GOLF_FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D h0,h1,h2,h3,h4,ferne,wellen;uniform vec2 bild;uniform vec4 blick;/* Drehung, halbe Breite (tan), Höhe des Horizonts 0–1, Seitenschritt m */uniform float zeit,an,abstand,misch,nick,kappen;uniform int modus;/* 0 Stand, 2 nur Himmel und Meer */
out vec4 aus;
const float K=.092,PI=3.14159265,AZ=1.11701;/* ±64° */
const vec2 HO=vec2(.698132,1.431170);/* oben 40°, Umfang 82° */const float FH=.802851;/* Umfang Fernblick 46° */
vec3 lin(vec3 c){c=min(c,.965);return -log(1.-pow(c,vec3(2.2)))/K;}
vec3 ton(vec3 c){return pow(1.-exp(-c*K),vec3(1./2.2));}${GOLF_NEU}${GOLF_STURM}
/* Rundbild; außerhalb ±64° sieht man nur Himmel (Fenster, Atrium), dort läuft der Fernblick rückwärts, hinten ohne Naht */
vec4 band(float az,float el){az=mod(az+PI,2.*PI)-PI;float v=(HO.x-el)/HO.y;if(abs(az)<=AZ){vec4 b=textureLod(h0,vec2(az/AZ*.5+.5,v),0.);${VW?'if(sturm>0.)b=mix(b,textureLod(hs,vec2(az/AZ*.5+.5,v),0.),sturm);':''}return b;}if(az>0.)return textureLod(h1,vec2((az-AZ)/(PI-AZ),v),0.);return textureLod(h2,vec2((az+PI)/(PI-AZ),v),0.);}
vec4 raum(float az,float el){if(kappen<.5)return band(az,el);float u=az/(2.*PI)+.5,g=degrees(el);if(g>38.4){vec4 o=textureLod(h3,vec2(u,(90.-g)/52.),0.);return g>39.6?o:mix(band(az,el),o,(g-38.4)/1.2);}if(g<-40.4){vec4 o=textureLod(h4,vec2(u,(-40.-g)/50.),0.);return g<-41.6?o:mix(band(az,el),o,(-40.4-g)/1.2);}return band(az,el);}
vec4 ${VW?'fern0':'fern'}(float az,float el){az=mod(az+PI,2.*PI)-PI;float w=abs(az);if(w>AZ)az=sign(az)*AZ*(PI-w)/(PI-AZ);return textureLod(ferne,vec2(az/AZ*.5+.5,clamp((HO.x-el)/FH,.001,.999)),0.);}${VW?'vec4 fern(float az,float el){vec4 f=fern0(az,el);if(sturm>0.)f.rgb=mix(f.rgb,mix(wolken(az,el),f.rgb*vec3(.30,.35,.40),clamp(f.a*2.-1.,0.,1.)),sturm);return f;}':''}
/* über 40° reicht der Fernblick nicht: dort klarer Himmel, zum Scheitel hin dunkler */
vec3 oben(vec3 c,float el){return mix(c,mix(vec3(.42,.56,.72),vec3(.33,.45,.61),smoothstep(.6,1.5,el)),smoothstep(.52,.69,el)${VW?'*(1.-sturm)':''});}
vec3 himmel(float az,float el){return lin(fern(az,el).rgb);}
vec2 neig(vec2 p,float g,vec2 w,float s){return (texture(wellen,p/g+w*zeit/g,s).rg-.5)*2.;}
vec3 meer(vec3 d,float az,float el){
 float t=min(41./max(-d.y,.0006),60000.);vec2 q0=d.xz*t;
 /* Die Kachel nie sichtbar wiederholen: Lage langsam verbiegen; große dunklere Felder ziehen darüber */
 vec2 bieg=vec2(textureLod(wellen,q0.yx/5200.+.31,4.).b,textureLod(wellen,q0/6100.+.67,4.).b)-.5;vec2 p=q0+bieg*vec2(210.,-170.);
 float feld=smoothstep(.40,.66,texture(wellen,vec2(q0.x*.8+q0.y*.35,q0.y*.6-q0.x*.2)/3700.+vec2(.13+zeit*.0004,.52),0.).b);
 /* Spur einer Galeere, die vor einer Weile vorbeigezogen ist: glatter, etwas hellerer Streifen mit ausgefransten Rändern */
 float sx=(q0.x+260.)/1500.,mitte=880.+430.*sx+210.*sx*sx,breit=26.+34.*smoothstep(1.2,-.6,sx),ab=(q0.y-mitte+bieg.x*70.)/breit;
 float spur=exp(-ab*ab)*smoothstep(-.75,-.3,sx)*smoothstep(1.25,.7,sx)*(.55+.9*texture(wellen,q0/260.,0.).b);
 float offen=smoothstep(.02,.62,az)*smoothstep(1.7,1.1,az);/* rechts, zum offenen Meer: höhere, längere Dünung aus anderer Richtung */
 /* Dünung, Wellen, Kräuseln: Neigungen aus einer gerechneten Kachel, jede Lage zieht für sich */
 vec2 grob=neig(p,310.,vec2(-3.1,-2.2),-.5)*.10*(1.-.4*offen)+neig(p.yx*vec2(1,-1),97.,vec2(2.0,-1.5),-.5)*.12*(1.-.35*offen)+neig(vec2(p.x*.83+p.y*.56,p.y*.83-p.x*.56),523.,vec2(4.2,-3.4),-.5)*.17*offen;
 vec2 fein=neig(p+grob*8.,31.,vec2(-1.3,-1.1),-1.)*.15+neig(p.yx*vec2(-1,1),11.,vec2(.8,-.7),-1.3)*.17;
 float boe=texture(wellen,p/2900.+vec2(zeit*.0011,0)).b;/* Windstreifen */float rauh=mix(.62,1.18,smoothstep(.36,.64,boe))*(1.-.45*min(spur,1.))*mix(1.,.86,feld);
 vec2 s=(grob+fein)*rauh;vec3 n=normalize(vec3(-s.x,1.,-s.y));float c=max(dot(n,-d),.02);
 float f=.02+.98*pow(1.-c,5.);f/=1.+2.6*f;/* raue See spiegelt flach gesehen weniger */
 vec2 sg=(grob*1.2+fein*.35)*rauh/(1.+t/2500.);vec3 r=reflect(d,normalize(vec3(-sg.x,1.,-sg.y)));r.y=abs(r.y)+.10+.10*rauh;r=normalize(r);vec3 sp=min(himmel(atan(r.x,r.z),min(asin(r.y),.66)),vec3(9.,10.5,12.5));
 vec3 tief=mix(vec3(.03,.24,.80),vec3(.05,.46,1.12),smoothstep(-.1,.2,s.x+s.y))*mix(.86,1.12,boe)*mix(1.06,.80,feld)*(1.+.20*spur);
 ${VW?'tief*=mix(vec3(1.),vec3(.55,.22,.13),sturm);':''}vec3 w=tief*(1.-f)+sp*f*vec3(.46,.62,.80);
 /* Glitzern: Welche Neigung bräuchte die Welle, um die Sonne hierher zu spiegeln? */
 vec3 h=normalize(vec3(.3237,.642788,.6943)-d);vec2 z=-h.xz/h.y;
 vec2 e=s*1.3+neig(p,3.7,vec2(-.5,.6),-2.)*.30+neig(p.yx,1.9,vec2(.4,.5),-2.6)*.26,q=e-z;
 /* Nahe Funken folgen den Wellen; weit draußen liegen viele Wellen in einem Bildpunkt, dort funkelt es in festen Winkelkörnern */
 float glanz=exp(-z.x*z.x*5.5-z.y*z.y*1.5),wf=smoothstep(260.,900.,t);
 float nahe=smoothstep(.22,.62,exp(-dot(q,q)*26.))*smoothstep(.36,.60,texture(wellen,p/5.3+vec2(zeit*.21,-zeit*.17),-2.5).a);
 vec2 k=vec2(az*420.,log(t)*150.),kz=floor(k);float ha=fract(sin(dot(kz,vec2(127.1,311.7)))*43758.5453),ph=fract(ha*57.3+zeit*(.35+ha*.7));vec2 kf=fract(k)-.5;
 float weit=step(1.-.62*glanz*smoothstep(.30,.62,boe+.12),ha)*smoothstep(0.,.18,ph)*smoothstep(.62,.2,ph)*smoothstep(.5,.12,length(kf*vec2(1.,1.25)));
 ${VW?'glanz*=1.-sturm;w+=vec3(.9,1.,1.05)*sturm*2.2*smoothstep(.60,.74,texture(wellen,p/vec2(41.,17.)+vec2(zeit*.05,-zeit*.03),-1.).b+.10*(s.x+s.y))*smoothstep(1400.,120.,t);':''}w+=vec3(1.,.95,.84)*(mix(nahe*46.${VW?'*(1.-sturm)':''},weit*58.*glanz${VW?'*(1.-sturm)':''},wf)+vec3(.25,.45,.62)*glanz*mix(.7,1.2,boe));
 /* Spiegelung der Berge am Horizont, dann Dunst */
 float dst=1.-exp(-t/30000.);vec3 hz=lin(fern(az,.006).rgb);return mix(w,hz*vec3(.42,.58,.76),dst*.62);}
${GOLF_ENTW}
void main(){vec2 u=(gl_FragCoord.xy/bild-vec2(.5,blick.z))*2.;u*=blick.y;u.y*=bild.y/bild.x;
 float sb=sin(blick.x),cb=cos(blick.x);float sn=sin(nick),cn=cos(nick),vz=cn-u.y*sn;vec3 d=normalize(vec3(u.x*cb+vz*sb,u.y*cn+sn,vz*cb-u.x*sb));float az=atan(d.x,d.z),el=asin(d.y);
 /* Seitenschritt im Stand: Wände sind einige Meter entfernt, die Ferne praktisch unendlich */
 float ca=cos(az);float azs=az+blick.w*ca*abs(ca)/abstand;vec4 v=modus==2?vec4(0.):anbringen(raum(azs,el),azs,el);vec3 c=v.rgb;
 if(v.a<.996){/* Wasserlinie: Küste bis an die Linie herunterziehen, nur das nahe Ufer reicht tiefer */
  float ufer=el<.0045?smoothstep(.72,.9,fern(az,min(el,-.010)).a):1.;vec3 b=oben(mix(fern(az,max(el,.0045)).rgb,fern(az,el).rgb,ufer),el);
  float na=smoothstep(.0012,.0002,el)*(1.-ufer);if(na>0.)b=mix(b,ton(meer(d,az,min(el,-.0007))),na);c+=b*(1.-v.a);}
 /* Entwicklung: etwas Kontrast und Farbe, Rand leicht dunkler */
 c=entwickeln(c);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;aus=vec4(c*an,misch);}`;
const GOLF_VS0='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
/* Gang: Netz einer Ebene, jede Ecke in ihrer Entfernung. Die Raumhülle (art 0) geht ganz herum, die anderen decken den Ausschnitt lage ab (Grad: links, rechts, unten, oben).
   Freistehendes (art 2, Bäume draußen 3) hängt nie an Dahinterliegendem: Felder über einen Sprung in der Tiefe entfallen */
const GOLF_VS1=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D tief;uniform vec2 bild,stand,auge;uniform vec4 blick,lage;uniform ivec2 netz;uniform int art;uniform float nick,nah;out vec3 ort;
vec2 lies(ivec2 i){if(art==0)i.x%=netz.x;vec4 t=texelFetch(tief,i,0);return vec2(1.5/max((t.r*255.*256.+t.g*255.)/65535.,.0015),t.b);}
void main(){int zl=art==0?netz.y-1:netz.y,q=gl_VertexID/6,k=gl_VertexID%6;ivec2 f=ivec2(q/zl,q%zl),e=ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0),i=f+e;
 vec2 a=lies(f),b=lies(f+ivec2(1,0)),c=lies(f+ivec2(0,1)),d=lies(f+1);float l=lies(i).x,o=max(max(a.x,b.x),max(c.x,d.x)),m=min(min(a.x,b.x),min(c.x,d.x));
 if(max(max(a.y,b.y),max(c.y,d.y))<.5||art>1&&o>(art==2?1.3:1.8)*m+.05){ort=vec3(0.);gl_Position=vec4(0.,0.,-2.,1.);return;}
 float az,el;if(art==0){az=-180.+(float(i.x)+.5)*360./float(netz.x);el=i.y==0?90.:i.y==netz.y-1?-90.:90.-(float(i.y)+.5)*180./float(netz.y);}else{vec2 t=vec2(i)/vec2(netz);az=mix(lage.x,lage.y,t.x);el=mix(lage.w,lage.z,t.y);}
 az=radians(az);el=radians(el);ort=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el))*l;
 vec3 w=ort+vec3(stand.x-auge.x,0.,stand.y-auge.y);float sb=sin(blick.x),cb=cos(blick.x),sn=sin(nick),cn=cos(nick),x=w.x*cb-w.z*sb,z0=w.x*sb+w.z*cb,z=z0*cn+w.y*sn,y=w.y*cn-z0*sn;
 gl_Position=vec4(x/blick.y,y/(blick.y*bild.y/bild.x)+(2.*blick.z-1.)*z,z*1.00004-.10*nah,z);}`;
const GOLF_FS1=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D h0,h1,h3,h4;uniform vec2 bild;uniform vec4 lage;uniform int art;uniform float misch;in vec3 ort;out vec4 aus;
${GOLF_NEU}${GOLF_ENTW}
void main(){vec3 o=normalize(ort);float az=degrees(atan(o.x,o.z)),el=degrees(asin(clamp(o.y,-1.,1.)));vec4 v;
 if(art>0){vec2 t=vec2(mod(az-lage.x+20.,360.)-20.,lage.w-el)/vec2(lage.y-lage.x,lage.w-lage.z);if(t!=clamp(t,0.,1.))discard;v=textureLod(h0,t,0.);}
 else if(el>39.)v=textureLod(h3,vec2(az/360.+.5,(90.-el)/52.),0.);else if(el<-41.)v=textureLod(h4,vec2(az/360.+.5,(-40.-el)/50.),0.);
 else{float t=(40.-el)/82.;v=abs(az)<90.?textureLod(h0,vec2((az+90.)/180.,t),0.):textureLod(h1,vec2((mod(az,360.)-90.)/180.,t),0.);}
 if(art==0&&neu>0)v=anbringen(v,radians(az),radians(el));if(v.a<.02)discard;aus=vec4(entwickeln(v.rgb/v.a),1.)*v.a*misch;}`;
/* Standorte: Lage (rechts, zum Meer), Abstand der Wände, Seitenschritt, halbe Breite der Sicht aufs Meer, Nachbarn, schönster Blick */
const GORTE={a:{x:0,z:0,ab:4.3,sch:.55,meer:1.2,ziel:'In die Säulenhalle',weg:['b'],blick:()=>golfMitte()},b:{x:0,z:-6,ab:4.8,sch:.25,meer:.66,ziel:'In die Bibliothek',weg:['a','c'],blick:()=>rad(golfHoch()?168:158)},c:{x:0,z:-13,ab:4.4,sch:.3,meer:.16,ziel:'Ins Atrium',weg:['b'],blick:()=>rad(golfHoch()?180:172)}};
const GTUER={ab:.36,ba:.55,bc:.24,cb:.46};/* halbe Breite der Türen, in die man tippen kann */
/* Ebenen je Weg, von hinten nach vorn; von der Tür zum Atrium aus gesehen steht der Lesetisch anders da (q) und geht unterwegs in die Sicht der Bibliothek über */
const GWEG={ab:['bE','bR','bT','bV','aR','aV'],ba:['aD','aR','aV','bR','bT','bV'],bc:['cD','cR','cV','bR','bV'],cb:['bD','bR','bT','qV','bV','cD','cR','cV']};
const GNEIG=Math.PI/3;/* so weit nach oben und unten */
const GOLF={c:null,g:null,u:{},v:null,ort:'a',tex:{},rund:false,gang:null,dreh:0,soll:0,neig:0,neigsoll:0,schritt:0,zeit:0,alt:0,letzt:0,wach:0,noetig:false,bereit:false,lauf:0,bilder:0,nah:1,nahsoll:1,sturm:0,sturmsoll:0,hell:1};
/* Kachel für Wellen: rg Neigung, b und a zwei Wolkenmuster */
function golfWellen(){const n=256,r=zufall(77),h=new Float32Array(n*n),D=new Uint8Array(n*n*4),W=[];
 for(let i=0;i<46;i++){const k=2+Math.pow(r(),1.6)*20,a=(r()-.5)*2.5+.7;W.push([Math.round(Math.cos(a)*k),Math.round(Math.sin(a)*k),r()*TAU,1/Math.pow(k,1.05)])}
 let sx=0;const X=new Float32Array(n*n),Y=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=0,y=0;for(const w of W){const p=(w[0]*i+w[1]*j)/n*TAU+w[2],c=Math.cos(p)*w[3];x+=c*w[0];y+=c*w[1]}X[j*n+i]=x;Y[j*n+i]=y;sx=Math.max(sx,Math.abs(x),Math.abs(y))}
 const wo=(z0,okt,s)=>{const G=[];for(let o=0;o<okt;o++){const z=z0<<o,g=new Float32Array(z*z);for(let i=0;i<z*z;i++)g[i]=r();G.push([z,g])}const o=new Float32Array(n*n);let lo=9,hi=-9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=0,a=.5;for(const [z,g] of G){const x=i/n*z,y=j/n*z,A=x|0,B=y|0;let u=x-A,w=y-B;u=u*u*(3-2*u);w=w*w*(3-2*w);const C=(A+1)%z,E=(B+1)%z;v+=a*((g[B*z+A]*(1-u)+g[B*z+C]*u)*(1-w)+(g[E*z+A]*(1-u)+g[E*z+C]*u)*w);a*=s}o[j*n+i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<n*n;i++)o[i]=(o[i]-lo)/(hi-lo);return o},b=wo(5,5,.55),f=wo(32,3,.7);
 for(let i=0;i<n*n;i++){D[i*4]=127.5+127.5*klemm(X[i]/sx*1.5,-1,1);D[i*4+1]=127.5+127.5*klemm(Y[i]/sx*1.5,-1,1);D[i*4+2]=b[i]*255;D[i*4+3]=f[i]*255}return {n,D}}
function golfLaden(datei,feld){if(window[feld])return Promise.resolve();return golfLaden[feld]=golfLaden[feld]||new Promise((ja,nein)=>{const s=document.createElement('script'),weg=()=>{golfLaden[feld]=null;s.remove();nein(Error(datei))};s.src=datei;s.onload=()=>window[feld]?ja():weg();s.onerror=weg;document.head.appendChild(s)})}
const golfEinheit={h0:0,h1:1,h2:2,h3:3,h4:4,ferne:5,wellen:6,tief:7,pl:8,pr:9,il:10,ir:11,kr:12,hs:13,kl:14,kq:15};
async function golfBildHolen(q){const i=new Image();i.src=q;await i.decode();return i}
/* Räume mit vorgerechneter Deckung (premultipliziert), Ferne und Entfernungen unverändert */
function golfTex(n,quelle){const g=GOLF.g,tief=/t$/.test(n),nah=tief?g.NEAREST:g.LINEAR;g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,GOLF.tex[n]=g.createTexture());g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!tief&&n!=='ferne');g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,quelle);for(const [k,w] of [[g.TEXTURE_MIN_FILTER,nah],[g.TEXTURE_MAG_FILTER,nah],[g.TEXTURE_WRAP_S,/^[abc][ou]$/.test(n)?g.REPEAT:g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,w)}
const golfBinde=(e,n)=>{const g=GOLF.g;g.activeTexture(g.TEXTURE0+golfEinheit[e]);g.bindTexture(g.TEXTURE_2D,GOLF.tex[n]||null)},golfFrei=n=>{if(GOLF.tex[n]){GOLF.g.deleteTexture(GOLF.tex[n]);delete GOLF.tex[n]}};
function golfProg(vs,fs=GOLF_FS){const g=GOLF.g,p=g.createProgram(),F=[];for(const [t,q] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const s=g.createShader(t);g.shaderSource(s,q);g.compileShader(s);g.attachShader(p,s);F.push(s)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(F.map(s=>g.getShaderInfoLog(s)).join(' ').trim()||g.getProgramInfoLog(p));
 const u={p};g.useProgram(p);for(const n of ['h0','h1','h2','h3','h4','ferne','wellen','tief','bild','blick','zeit','an','abstand','misch','modus','nick','kappen','stand','auge','lage','netz','art','nah','pl','pr','il','ir','kr','kl','kq','neu','lod','nw','nf','ne',...(VW?['hs','sturm','hell']:[])]){u[n]=g.getUniformLocation(p,n);if(n in golfEinheit)g.uniform1i(u[n],golfEinheit[n])}return u}
/* Aussicht ging nicht auf oder brach ab: Ersatzbild zeigen und es noch dreimal versuchen, solange das Lesepult offen ist. Beim ersten Start laden Szene und Offline-Speicher gleichzeitig, da kann der Browser ein Bild oder die Grafik abweisen. Den Grund nennen die Einstellungen */
function golfOhne(grund,endgueltig){golfZu();golfHaus().classList.add('ohnegolf');GOLF.grund=String(grund).slice(0,120);const n=GOLF.versuch=(GOLF.versuch||0)+1,w=[2000,6000,15000][n-1];if(endgueltig||!w){if(VW)weltFehlt('Die Villa ließ sich nicht zeichnen ('+GOLF.grund+').');return}const lauf=GOLF.lauf;setTimeout(()=>{if(golfAn()&&lauf===GOLF.lauf)golfAuf(true)},w)}
async function golfAuf(nochmal){const P=golfHaus();if(GOLF.c)return;if(!nochmal)GOLF.versuch=0;const lauf=++GOLF.lauf,c=document.createElement('canvas');c.className='pugolf';c.setAttribute('aria-hidden','true');GOLF.c=c;
 const ohne=(grund,fest)=>{if(lauf===GOLF.lauf)golfOhne(grund,fest)};
 try{const g=c.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'low-power'});if(!g){ohne('kein WebGL 2');return}if(g.getParameter(g.MAX_TEXTURE_SIZE)<4096){ohne('Grafikkarte zu klein',true);return}GOLF.g=g;
  await golfLaden('golfbilder.js','GOLFBILD');const [ha,fe]=await Promise.all([golfBildHolen(GOLFBILD.halle),golfBildHolen(GOLFBILD.ferne)]);if(lauf!==GOLF.lauf)return;
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);GOLF.u=golfProg(GOLF_VS0);golfTex('a0',ha);golfTex('ferne',fe);
  const w=GOLF.w=GOLF.w||golfWellen();g.activeTexture(g.TEXTURE0+golfEinheit.wellen);g.bindTexture(g.TEXTURE_2D,GOLF.tex.wellen=g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w.n,w.n,0,g.RGBA,g.UNSIGNED_BYTE,w.D);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameterf(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8);
  c.addEventListener('webglcontextlost',()=>ohne('Grafik vom Browser beendet'));P.classList.remove('ohnegolf');P.insertBefore(c,P.querySelector('header'));GOLF.bereit=true;GOLF.ort='a';GOLF.dreh=GOLF.soll=golfMitte();GOLF.neig=GOLF.neigsoll=0;GOLF.alt=0;golfWach();if(VW)villaBereit();requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('da')));golfTakt();
  /* der Rest der Villa, wenn das erste Bild steht */setTimeout(()=>{if(lauf===GOLF.lauf)golfVilla(lauf)},900)
 }catch(f){console.warn('Aussicht',f);ohne(f&&f.message||f)}}
/* Übrige Halle laden: danach dreht der Blick ganz herum, auch nach oben und unten, und der Weg in die Bibliothek ist offen. Die anderen Räume erst beim Gehen */
/* Scheitert das Laden, kommen zwei neue Versuche; bleibt es dabei, führt der Türknopf ohne Gang in die Bibliothek */
async function golfVilla(lauf,n=0){try{await golfLaden('villabilder.js','VILLABILD');await golfLaden('villagang.js','VILLAGANG');const N=['a1','a2','ao','au'],B=await golfHolen(N);if(lauf!==GOLF.lauf||!GOLF.g)return;GOLF.v=golfProg(GOLF_VS1,GOLF_FS1);N.forEach((n,i)=>golfTex(n,B[i]));GOLF.rund=true;GOLF.noetig=true;golfKnopf();villaRund();if(GOLF.will){GOLF.will=false;if(PULT.seite==='regal'&&!PULT.biblio)golfGehen('b')}}catch(f){console.warn('Villa',f);if(lauf!==GOLF.lauf)return;GOLF.v=null;['a1','a2','ao','au'].forEach(golfFrei);if(n<2)setTimeout(()=>{if(lauf===GOLF.lauf&&GOLF.g)golfVilla(lauf,n+1)},[2000,6000][n]);else{GOLF.villaWeg=true;if(GOLF.will)golfDirekt()}}}
function golfDirekt(){GOLF.will=false;PULT.biblio=true;if(PULT.seite==='regal')pMalen(true);golfKnopf()}
const golfHolen=N=>Promise.all(N.map(n=>golfBildHolen(n==='a0'?GOLFBILD.halle:VILLAGANG[n]||VILLABILD[n])));
const golfRund=o=>[0,1,2,'o','u'].map(i=>o+i),golfEbenen=(von,nach)=>(GWEG[von+nach]||[]).flatMap(n=>n[1]==='R'?[n+0,n+1,n+'t']:[n,n+'t']);
function golfKnopf(){const b=$('pugeh');if(!b)return;$('puum').hidden=VW||!VI.da||PULT.seite!=='regal'||!!GOLF.gang||GOLF.ort==='b';const zu=PULT.seite!=='regal'||!!GOLF.gang||!GOLF.rund&&!!PULT.biblio;b.hidden=zu;if(zu)return;b.innerHTML='';if(!GOLF.rund){/* Villa noch nicht da: Wunsch merken, gleich hingehen, sobald sie geladen ist */const k=document.createElement('button');k.textContent=GOLF.will?'Tür öffnet sich …':GORTE.b.ziel;k.dataset.nach='b';k.onclick=()=>{if(GOLF.villaWeg||!GOLF.bereit||GOLF.will)golfDirekt();else{GOLF.will=true;golfKnopf()}};b.appendChild(k);return}for(const n of GORTE[GOLF.ort].weg){const k=document.createElement('button');k.textContent=GORTE[n].ziel;k.dataset.nach=n;k.onclick=()=>golfGehen(n);b.appendChild(k)}}
/* Gehen: zur Tür drehen, hindurch, am Ziel zum schönsten Blick */
async function golfGehen(nach,ziel){const von=GOLF.ort;if(!GOLF.rund||GOLF.gang||!GORTE[von].weg.includes(nach))return;const lauf=GOLF.lauf,G=GOLF.gang={von,nach,ziel,t:-1,d0:0,d1:0,d2:0,w0:0,z0:GOLF.nah,z2:ziel?ziel.nah:1};golfKnopf();$('pult').classList.add('geht');
 const da=()=>lauf===GOLF.lauf&&GOLF.g,ruhig=GOLF.starr||matchMedia('(prefers-reduced-motion: reduce)').matches;
 try{const N=[...ruhig?[]:golfEbenen(von,nach),nach+'o',nach+'u'],B=await golfHolen(N);if(!da())return;for(let i=0;i<N.length;i++){golfTex(N[i],B[i]);B[i]=null;await new Promise(r=>setTimeout(r,8));if(!da())return}
 }catch(f){console.warn('Villa',f);if(da()){golfEbenen(von,nach).forEach(golfFrei);GOLF.gang=null;$('pult').classList.remove('geht');golfKnopf()}return}
 const tuer=GORTE[nach].z<GORTE[von].z?Math.PI:0;G.d0=GOLF.dreh;G.d1=nahe(G.d0,tuer);G.d2=nahe(G.d1,ziel?ziel.dreh:GORTE[nach].blick());G.z0=GOLF.nah;G.w0=golfSchritt();G.n0=GOLF.neig;GOLF.neigsoll=0;G.dreht=klemm(Math.abs(G.d1-G.d0)*.42,.25,1.25);G.t=0;GOLF.alt=0;golfWach();if(ruhig){/* ohne Gang: das alte Bild bleibt stehen, bis das neue da ist */G.t=-1;G.steht=true;golfRund(von).slice(0,3).forEach(golfFrei);await golfZiel(G);if(G.da)golfDa()}}
/* gleiche Richtung wie z, aber auf dem kürzesten Weg von x aus */
const nahe=(x,z)=>z+Math.round((x-z)/TAU)*TAU;
/* Das Rundbild des Ziels kommt erst in den Grafikspeicher, wenn das alte weg ist */
async function golfZiel(G){const lauf=GOLF.lauf,N=[0,1,2].map(i=>G.nach+i);try{G.bilder=G.bilder||golfHolen(N);const B=await G.bilder;for(let i=0;i<3;i++){if(lauf!==GOLF.lauf||!GOLF.g)return;golfTex(N[i],B[i]);await new Promise(r=>setTimeout(r,8))}if(lauf===GOLF.lauf)G.da=true}catch(f){console.warn('Villa',f);if(lauf===GOLF.lauf)golfOhne(f&&f.message||f)}}
/* Ohne Gang an einen anderen Platz: abblenden, laden, aufblenden (Endgegner) */
async function golfSprung(nach,ziel){const lauf=GOLF.lauf,G=GOLF.gang={von:GOLF.ort,nach,ziel,t:-1,steht:true,d2:ziel.dreh,z2:ziel.nah};golfKnopf();GOLF.c.classList.remove('da');await new Promise(r=>setTimeout(r,500));
 try{const N=[nach+'o',nach+'u'],B=await golfHolen(N);if(lauf!==GOLF.lauf||!GOLF.g)return;golfRund(G.von).forEach(golfFrei);N.forEach((n,i)=>golfTex(n,B[i]))}catch(f){console.warn('Villa',f);if(lauf===GOLF.lauf)golfOhne(f&&f.message||f);return}
 await golfZiel(G);if(lauf!==GOLF.lauf||!G.da)return;G.von='';golfDa();golfBild();GOLF.c.classList.add('da')}
function golfDa(){const G=GOLF.gang;for(const n of [...golfEbenen(G.von,G.nach),...G.von?golfRund(G.von):[]])golfFrei(n);GOLF.neig=GOLF.neigsoll=0;if(VW)GOLF.nah=GOLF.nahsoll=G.z2;GOLF.ort=G.nach;GOLF.dreh=GOLF.soll=G.d2;GOLF.gang=null;GOLF.noetig=true;/* in der Bibliothek liegen die Grammatikrollen, sonst die Texte */PULT.biblio=PULT.lese=false;if(PULT.seite==='regal')pMalen(true);$('pult').classList.remove('geht');golfWach();golfKnopf();if(VW)villaDa(G)}
const golfSchritt=()=>{const o=GORTE[GOLF.ort];return o.sch*Math.sin(GOLF.dreh-o.blick())};
/* Wasser im Blick? Sonst muss nichts laufen */
const golfMeer=()=>{const h=golfHorizont(),k=2*golfWeit()*innerHeight/innerWidth;return GOLF.neig-Math.atan(h*k)<.01&&GOLF.neig+Math.atan((1-h)*k)>-.4&&Math.abs(nahe(0,GOLF.dreh))-Math.atan(golfWeit())<GORTE[GOLF.ort].meer};
function golfZu(){GOLF.lauf++;viWeg();GOLF.bereit=false;if(GOLF.g){const x=GOLF.g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}if(GOLF.c)GOLF.c.remove();GOLF.c=GOLF.g=GOLF.v=GOLF.t=GOLF.gang=null;GOLF.u={};GOLF.tex={};GOLF.ort='a';GOLF.rund=false;GOLF.will=GOLF.villaWeg=false;$('pult').classList.remove('geht');golfKnopf()}
/* Blick: hochkant auf Vesuv und linke Säule, quer der ganze Bogen neben der Tafel */
const golfHoch=()=>innerWidth<innerHeight,golfRand=()=>GOLF.rund?Infinity:Math.max(0,rad(62)-Math.atan(golfWeit()));
function golfWeit(){return GOLF.nah*(golfHoch()?Math.min(.62,.31*Math.sqrt(innerWidth/innerHeight/.46)):klemm(.46*innerWidth/innerHeight,.6,1.15))}
const golfMische=(a,b,t)=>a+(b-a)*t;
/* Blickrichtung zu einem Punkt des Fensters: [Drehung, Höhe] */
function golfRicht(px,py){const wt=golfWeit(),x=(px/innerWidth*2-1)*wt,y=((1-py/innerHeight)-golfHorizont())*2*wt*innerHeight/innerWidth,s=Math.sin(GOLF.neig),c=Math.cos(GOLF.neig),z=c-y*s,h=y*c+s;return [GOLF.dreh+Math.atan2(x,z),Math.atan2(h,Math.hypot(x,z))]}
const golfHorizont=()=>GOLF.nah<1?golfMische(golfHor1(GOLF.nah),.5,klemm((1-GOLF.nah)*2.5)):golfHor1(1),golfHor1=nah=>golfHoch()?golfMische(Math.min(.70,.88/(2*golfWeit()/nah*innerHeight/innerWidth)),.5,Math.sin(GOLF.neig)**2):.53;/* gerade aus nie unter den Bildrand der Halle (−42°) */
function golfMitte(){const r=golfRand();return klemm(rad(golfHoch()?-13:-14),-r,r)}
function golfWach(){GOLF.wach=performance.now()+(TAKTE.sparsam?20000:60000);GOLF.noetig=true}
/* Darf sich das Wasser bewegen? In einer Runde nur beim Endgegner */
const golfFrei_=()=>PULT.an?PULT.seite==='regal':VW&&$('dlg').hidden&&(!LR.runde||!!LR.runde.boss);
/* Beim Lesen steht das Wasser still, im Regal läuft es eine Minute nach der letzten Berührung aus */
function golfTakt(){if(!GOLF.bereit||!golfAn())return;requestAnimationFrame(golfTakt);const j=performance.now();if(GOLF.gang&&GOLF.gang.steht)return;if(GOLF.gang&&GOLF.gang.t>=0){golfGangTakt(j);return}const da=istDa()&&!document.hidden,ruhig=GOLF.starr||matchMedia('(prefers-reduced-motion: reduce)').matches,rest=golfFrei_()&&da&&!ruhig&&golfMeer()?klemm((GOLF.wach-j)/3000):0,zieht=Math.abs(GOLF.soll-GOLF.dreh)+Math.abs(GOLF.neigsoll-GOLF.neig)+Math.abs(GOLF.nahsoll-GOLF.nah)>.0004,wetter=GOLF.sturm!==GOLF.sturmsoll;
 if(!GOLF.noetig&&!zieht&&!wetter&&rest<=0){GOLF.alt=0;return}const fps=zieht?60:TAKTE.sparsam?15:30;if(!GOLF.noetig&&j-GOLF.letzt<1000/fps-4)return;const dt=GOLF.alt?Math.min(.1,(j-GOLF.alt)/1000):0;GOLF.alt=GOLF.letzt=j;GOLF.noetig=false;GOLF.zeit+=dt*rest;const f=ruhig?1:1-Math.exp(-dt*7);GOLF.dreh+=(GOLF.soll-GOLF.dreh)*f;GOLF.neig+=(GOLF.neigsoll-GOLF.neig)*f;GOLF.nah+=(GOLF.nahsoll-GOLF.nah)*f;if(wetter)GOLF.sturm=ruhig?GOLF.sturmsoll:GOLF.sturm+klemm(GOLF.sturmsoll-GOLF.sturm,-dt/2.4,dt/2.4);golfBild()}
/* Erst drehen (dabei gehen Rundbild und Ebenen unmerklich ineinander über), dann gehen, am Ziel wieder ins Rundbild */
function golfGangTakt(j){const G=GOLF.gang,dt=GOLF.alt?Math.min(.05,(j-GOLF.alt)/1000):0;GOLF.alt=GOLF.letzt=j;G.t+=dt;GOLF.zeit+=dt;const w=x=>x*x*(3-2*x),a=klemm(G.t/G.dreht,0,1),b=klemm((G.t-G.dreht)/2.6,0,1);
 GOLF.dreh=GOLF.soll=b>0?G.d1+(G.d2-G.d1)*w(b):G.d0+(G.d1-G.d0)*w(a);GOLF.neig=G.n0*(1-w(a));if(VW)GOLF.nah=GOLF.nahsoll=b>0?golfMische(1,G.z2,w(klemm((b-.55)/.45))):golfMische(G.z0,1,w(a));
 if(b>0&&!G.halb){G.halb=true;golfRund(G.von).slice(0,3).forEach(golfFrei);/* schon entpacken, noch nicht hochladen */G.bilder=golfHolen([0,1,2].map(i=>G.nach+i));G.bilder.catch(()=>{})}
 if(b>=1){if(!G.hol){G.hol=true;golfZiel(G)}if(G.da){G.auf=(G.auf||0)+dt/.35;if(G.auf>=1){golfDa();return}}}
 golfBild(w(b),G.w0*(1-w(a)),b>=1?G.auf||0:b>0?0:1-w(klemm((a-.6)/.4,0,1)))}
/* Rundbild mit Wasser; m<1 legt es durchscheinend über die Ebenen */
function golfStand(w,h,ort,sw,m,modus){const g=GOLF.g,u=GOLF.u;g.useProgram(u.p);g.disable(g.DEPTH_TEST);if(m<1){g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE)}else g.disable(g.BLEND);
 g.uniform2f(u.bild,w,h);g.uniform4f(u.blick,GOLF.dreh,golfWeit(),golfHorizont(),sw);g.uniform1f(u.nick,GOLF.neig);g.uniform1f(u.zeit,GOLF.zeit+40);g.uniform1f(u.an,1);g.uniform1f(u.misch,m);g.uniform1f(u.kappen,GOLF.rund?1:0);g.uniform1f(u.abstand,GORTE[ort].ab);g.uniform1i(u.modus,modus);villaMalen(u,ort,false);
 golfBinde('ferne','ferne');golfBinde('wellen','wellen');if(!modus){for(let i=0;i<3;i++)golfBinde('h'+i,i&&!GOLF.rund?'a0':ort+i);golfBinde('h3',GOLF.rund?ort+'o':'a0');golfBinde('h4',GOLF.rund?ort+'u':'a0')}g.drawArrays(g.TRIANGLES,0,3)}
/* s = Stand auf dem Weg 0…1 beim Gehen; sw = Seitenschritt; m = Anteil des Rundbilds */
function golfBild(s=0,sw=golfSchritt(),m=1){const g=GOLF.g,c=GOLF.c,dp=Math.min(devicePixelRatio||1,[1,1.25,1.75,2][GRAFIK.stufe]*(TAKTE.sparsam?.8:1)),w=Math.round(innerWidth*dp),h=Math.round(innerHeight*dp);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);GOLF.bilder++;
 const G=GOLF.gang;if(m<1&&G){golfStand(w,h,G.von,0,1,2);golfNetze(w,h,G,s)}if(m>0)golfStand(w,h,G&&s>=1?G.nach:GOLF.ort,sw,m,0)}
function golfNetze(w,h,G,s){const g=GOLF.g,u=GOLF.v,A=GORTE[G.von],B=GORTE[G.nach],ax=golfMische(A.x,B.x,s),az=golfMische(A.z,B.z,s),tisch=klemm((s-.4)/.3,0,1);
 g.useProgram(u.p);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);
 g.uniform2f(u.bild,w,h);g.uniform4f(u.blick,GOLF.dreh,golfWeit(),golfHorizont(),0);g.uniform1f(u.nick,GOLF.neig);g.uniform2f(u.auge,ax,az);villaMalen(u,'',true);
 GWEG[G.von+G.nach].forEach(n=>{const wechsel=G.von==='c'&&n[1]==='V'&&n[0]!=='c',m=!wechsel?1:n==='bV'?tisch:tisch<1?1:0;if(m<=0)return;
  const o=n[0]==='q'?{x:0,z:-11}:GORTE[n[0]],R=n[1]==='R',N=VILLAGANG.netz[n],l=VILLAGANG.lage[R?n+0:n];golfBinde('h0',R?n+0:n);golfBinde('h1',R?n+1:n);golfBinde('h3',R?n[0]+'o':n);golfBinde('h4',R?n[0]+'u':n);golfBinde('tief',n+'t');if(R)villaMalen(u,n[0],true);
  g.uniform1i(u.art,R?0:'VT'.includes(n[1])?2:n==='aD'?3:1);g.uniform4f(u.lage,...l);g.uniform2i(u.netz,...N);g.uniform2f(u.stand,o.x,o.z);g.uniform1f(u.misch,m);/* Wand und Türrahmen gehören beiden Räumen: der verlassene liegt eine Spur weiter vorn */g.uniform1f(u.nah,n[0]===G.von||wechsel&&n==='bV'?1.02:1);
  g.drawArrays(g.TRIANGLES,0,N[0]*(R?N[1]-1:N[1])*6)});g.disable(g.BLEND);g.disable(g.DEPTH_TEST)}
function golfBedienen(P){let x0=null,y0=0,s0=0,n0=0,weg=0;P.addEventListener('pointerdown',e=>{golfWach();if(!GOLF.bereit||GOLF.gang||e.target.closest('.pub,.pur,.pua,button,header'))return;x0=e.clientX;y0=e.clientY;s0=GOLF.soll;n0=GOLF.neigsoll;weg=0;P.setPointerCapture(e.pointerId)});
 P.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&golfFrei_()&&GOLF.wach-performance.now()<30000)GOLF.wach=Math.max(GOLF.wach,performance.now()+30000);if(x0===null)return;weg=Math.max(weg,Math.abs(e.clientX-x0),Math.abs(e.clientY-y0));if(weg>8)P.classList.add('zieht');const r=golfRand();GOLF.soll=klemm(s0-(e.clientX-x0)/innerWidth*2*Math.atan(golfWeit())*1.15,-r,r);if(GOLF.rund)GOLF.neigsoll=klemm(n0+(e.clientY-y0)/innerHeight*2*Math.atan(golfWeit()*innerHeight/innerWidth)*1.15,-GNEIG,GNEIG);golfWach()});
/* Tippen auf die Tür: hindurchgehen */
 P.addEventListener('pointerup',e=>{if(x0===null||weg>8||!GOLF.rund||(PULT.an?PULT.seite!=='regal':!VW||!$('dlg').hidden||LR.runde&&!LR.runde.ende))return;const [az,el]=golfRicht(e.clientX,e.clientY);
  if(el>-.42&&el<.36)for(const n of GORTE[GOLF.ort].weg)if(Math.abs(nahe(0,az-(GORTE[n].z<GORTE[GOLF.ort].z?Math.PI:0)))<GTUER[GOLF.ort+n]){if(VW&&!PULT.an)villaTuer(n);else golfGehen(n);return}if(!VW)viAnsehen(az,el);else if(!PULT.an)villaTipp(az,el)});
 for(const n of ['pointerup','pointercancel'])P.addEventListener(n,()=>{x0=null;P.classList.remove('zieht')});
 addEventListener('resize',()=>{if(!GOLF.bereit)return;const passt=()=>{if(!GOLF.bereit)return;const r=golfRand();GOLF.soll=klemm(GOLF.soll,-r,r);GOLF.noetig=true};passt();/* das iPad kennt die neue Größe erst kurz nach dem Drehen */for(const t of [100,300,600,1200])setTimeout(passt,t)});addEventListener('focus',()=>{if(GOLF.bereit)golfWach()})}
