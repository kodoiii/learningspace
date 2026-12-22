/* LearningSpace – Endgegner „Schattenfalke“: eigenes Kriegsschiff mit Doppelflügel in Raubvogelform (Babylon.js).
   Enttarnt sich, Schilde leuchten bei Treffern, Rumpf brennt mit sinkender Kraft, feuert bei falschen Antworten, explodiert bei Niederlage. */
'use strict';
const SFLAGGE=`float zack(float x){return abs(fract(x)-.5)*2.;}`;
S3.gegnerVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec4 teil;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;varying vec3 vN;varying vec3 vO;varying vec4 vT;void main(){vO=position;vT=teil;vec4 w=world*vec4(position,1.);vP=w.xyz;vN=mat3(world)*normal;gl_Position=viewProjection*w;}';
/* teil: x = Spannweite −1…1 (Flügel) bzw. Längslage, y = Tiefe 0 (vorn) … 1 (hinten), z = Art (0 Flügel, 1 Rumpf/Kopf, 2 Gondel), w = oben/unten */
S3.gegnerFragmentShader=`precision highp float;varying vec3 vP;varying vec3 vN;varying vec3 vO;varying vec4 vT;uniform vec3 auge;uniform vec3 so;uniform float t;uniform float sicht;uniform float kraft;uniform float blitz;${RAUSCH3}${SFLAGGE}
void main(){vec3 N=normalize(vN),V=normalize(auge-vP);if(dot(N,V)<0.)N=-N;float art=vT.z,s=abs(vT.x),c=vT.y;
 /* Tarnung: Schiff erscheint aus einem flirrenden Rand */
 float n=fb(vO*1.7+vec3(0.,t*.15,0.),5),gr=n*.8+.2*s;if(gr>sicht*1.15)discard;float saum=smoothstep(.10,.0,sicht*1.15-gr)*step(sicht,.995);
 /* Gefieder: überlappende Platten entlang der Tiefe, versetzt über die Spannweite */
 float reihe=c*9.,rz=floor(reihe),sp=s*(art<.5?22.:9.)+.5*mod(rz,2.),fz=fract(sp),bg=.38*(1.-pow(abs(fz*2.-1.),2.));float rr=fract(reihe+bg);float kante=smoothstep(.10,.0,rr)+.7*smoothstep(.05,.0,min(fz,1.-fz));float zuf=h3(vec3(floor(sp),floor(reihe+bg),art*7.+3.));
 vec3 f=mix(vec3(.030,.072,.050),vec3(.050,.108,.070),zuf);f=mix(f,vec3(.078,.092,.055),step(.9,zuf));f*=.78+.45*fb(vO*7.,5);f*=1.-.72*clamp(kante,0.,1.);if(art>1.5)f*=.75;
 vec3 T1=normalize(cross(N,vec3(0.,1.,.01)));N=normalize(N+(rr-.5)*.16*cross(N,T1)+T1*(fz-.5)*.10);
 float li=max(dot(N,so),0.);vec3 H=normalize(so+V);float sch=mix(18.,70.,zuf);vec3 k=f*(li*3.1+vec3(.12,.20,.19))+vec3(.75,.95,.8)*pow(max(dot(N,H),0.),sch)*li*(.22+.25*zuf);
 float fr=pow(1.-max(dot(N,V),0.),3.);k+=vec3(.06,.40,.22)*fr*.30;
 /* Fensterreihen und Lichtlinien */
 float fe=step(.72,h3(floor(vec3(vO.x*30.,vO.y*36.,vO.z*30.))))*smoothstep(.36,.2,abs(fract(vO.y*36.)-.5))*smoothstep(.40,.25,abs(fract(vO.x*30.+vO.z*30.)-.5));k+=vec3(.75,1.,.62)*fe*(art>.5?1.:.22)*step(.35,zuf);
 if(art<.5){k+=vec3(.15,1.,.45)*smoothstep(.012,.0,abs(c-.035))*1.8;}
 if(art>1.5){float sl=smoothstep(.35,.1,abs(vT.w))*smoothstep(.06,.14,c)*smoothstep(.94,.86,c);k+=vec3(.12,1.,.42)*sl*(2.3+.6*sin(t*5.+c*20.));}
 if(art>.5&&art<1.5){vec2 a=vec2(abs(vO.x)-.155,vO.y-.10);float au=smoothstep(.045,.02,length(a*vec2(.7,1.3)))*step(2.05,vO.z);k+=vec3(1.,.42,.08)*au*5.;}
 /* Schäden: verbrannte Stellen mit Glut */
 float br=fb(vO*2.3+9.,5),d=smoothstep(.40+.52*kraft,.50+.52*kraft,br);k*=1.-.88*d;k+=vec3(1.,.32,.05)*smoothstep(.0,.5,d)*smoothstep(1.,.55,d)*(1.6+1.2*n3(vO*14.+t*2.))*2.;
 k+=vec3(.25,1.,.55)*saum*4.+vec3(.8,1.,.85)*blitz*.22;gl_FragColor=vec4(k,1.);}`;
S3.schildeVertexShader='precision highp float;attribute vec3 position;attribute vec3 normal;uniform mat4 world;uniform mat4 viewProjection;varying vec3 vP;varying vec3 vN;varying vec3 vO;void main(){vO=position;vec4 w=world*vec4(position,1.);vP=w.xyz;vN=mat3(world)*normal;gl_Position=viewProjection*w;}';
S3.schildeFragmentShader=`precision highp float;varying vec3 vP;varying vec3 vN;varying vec3 vO;uniform vec3 auge;uniform float a;uniform float t;uniform vec3 ort;
float hex(vec2 p){p*=vec2(1.1547,1.);p.y+=.5*mod(floor(p.x),2.);p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){vec3 V=normalize(auge-vP);float f=pow(max(1.-abs(dot(normalize(vN),V)),0.),2.);vec3 o=normalize(vO);float d=acos(clamp(dot(o,ort),-1.,1.));float w=exp(-pow((d-(1.-a)*2.6)*5.,2.))+.6*exp(-d*3.);float h=smoothstep(.14,.0,hex(vec2(atan(o.x,o.z)*9.,o.y*11.)));gl_FragColor=vec4(vec3(.22,1.,.55)*a*(w*(.35+1.7*h)+f*.35),1.);}`;
S3.strahlVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 viewProjection;uniform vec3 von;uniform vec3 nach;uniform vec3 auge;uniform float dicke;varying vec2 vU;void main(){vU=uv;vec3 p=mix(von,nach,uv.y);vec3 q=normalize(cross(nach-von,auge-p));p+=q*(uv.x-.5)*dicke;gl_Position=viewProjection*vec4(p,1.);}';
S3.strahlFragmentShader='precision highp float;varying vec2 vU;uniform float a;uniform float t;void main(){float x=abs(vU.x-.5)*2.;float w=.8+.2*sin(vU.y*70.-t*60.);gl_FragColor=vec4((vec3(.10,1.,.35)*exp(-x*x*7.)*1.6+vec3(.8,1.,.85)*exp(-x*x*70.)*3.)*a*w*smoothstep(0.,.02,vU.y),1.);}';
S3.wolkeVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 viewProjection;varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=viewProjection*world*vec4(position,1.);}';
S3.wolkeFragmentShader=`precision highp float;varying vec2 vU;uniform float a;uniform float seed;${RAUSCH3}
void main(){float r=length(vU);if(r>1.)discard;float w=pow(a,.4);float n=fb(vec3(vU*2.6/(.35+w),seed+a*1.4),6);float ku=smoothstep(.72*w+.12,.0,r+(n-.5)*.62);float heiss=ku*(1.-a);vec3 c=mix(vec3(.9,.12,.02),vec3(1.,.72,.28),clamp(heiss*1.5,0.,1.))*pow(ku,1.6)*(1.-a)*(1.-a)*3.0*(.35+1.3*n);
 float ri=exp(-pow((r-w*.96)*44.,2.))*(1.-a)*(1.-a);c+=vec3(.45,1.,.7)*ri*1.4;c+=vec3(1.,.95,.85)*exp(-r*r*18.)*max(0.,1.-a*5.)*9.;gl_FragColor=vec4(c,1.);}`;
/* Schlauchkörper aus Querschnitten: ring(u) → {m:[x,y,z], a, b, teil…}; Querschnitt frei (Funktion q(w)→[p,q]) */
function gegnerNetz(){const P=[],D=[],I=[],loft=(nu,nw,f)=>{const b=P.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<nw;j++){const {p,t}=f(i/nu,j/nw*TAU);P.push(...p);D.push(...t)}for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const a=b+i*nw+j,c=b+i*nw+(j+1)%nw;I.push(a,c,a+nw,c,c+nw,a+nw)}};
 const S=2.9,sg=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
 /* Flügel oben und unten, treffen sich an den Gondeln; Vorderkante gepfeilt, Hinterkante gezackt wie Federn */
 for(const o of [1,-1])loft(72,28,(u,w)=>{const s=u*2-1,q=Math.abs(s),y=o>0?.62*Math.pow(1-Math.pow(q,2.1),.8)+.02:-.78*Math.pow(1-Math.pow(q,1.8),.9)-.02,vo=(o>0?1.25:.75)-.95*Math.pow(q,1.35),hi=-1.35-.35*q+(o>0?0:.25)+.16*Math.abs(((q*6)%1)-.5)*(q<.96?1:0),mi=(vo+hi)/2,ti=(vo-hi)/2,di=.115*(1-.45*q);const c=Math.cos(w),n=Math.sin(w),z=mi+ti*c,pr=di*sg(n,.8)*Math.pow(klemm((1-c)/2+.02),.28)*Math.pow(klemm((1+c)/2+.03),.55)*1.7;return {p:[s*S,y+pr,z],t:[s,klemm((vo-z)/(vo-hi)),0,n]}});
 /* Hals und Raubvogelkopf nach vorn */
 loft(46,30,(u,w)=>{const z=-.9+u*4.05,k=glatt(1.7,2.25,z)*(1-Math.pow(klemm((z-2.35)/.8),1.7)),ha=1-glatt(.2,1.6,z);const b=.17+.34*ha*Math.sin(klemm(u*3.2)*Math.PI/2)+.27*k,h=(.13+.16*ha*Math.sin(klemm(u*3.2)*Math.PI/2)+.11*k),e=Math.max(.02,Math.min(1,u*9,Math.pow(klemm((1-u)*7),.6)));const y=.42*(1-glatt(-.2,1.9,z))-.16*glatt(2.3,3.15,z)+.02;return {p:[b*e*sg(Math.cos(w),.85),y+h*e*sg(Math.sin(w),.9),z],t:[Math.cos(w)*.5,u,1,Math.sin(w)]}});
 /* Rumpfkeil am Rücken mit Kommandoturm, unterer Kiel */
 loft(24,22,(u,w)=>{const z=.9-u*2.7,e=Math.pow(Math.sin(klemm(u*.96+.02)*Math.PI),.55);return {p:[.44*e*sg(Math.cos(w),.8),.66+.20*e*Math.sin(w)+.10*Math.exp(-Math.pow((u-.45)*7,2))*Math.max(0,Math.sin(w)),z],t:[Math.cos(w)*.5,u,1,Math.sin(w)]}});
 loft(24,22,(u,w)=>{const z=.55-u*2.1,e=Math.pow(Math.sin(klemm(u*.96+.02)*Math.PI),.6);return {p:[.34*e*sg(Math.cos(w),.8),-.80+.17*e*Math.sin(w),z],t:[Math.cos(w)*.5,u,1,Math.sin(w)]}});
 /* Triebwerksgondeln an den Spitzen */
 for(const q of [-1,1])loft(34,22,(u,w)=>{const z=.95-u*2.75,e=Math.pow(Math.sin(klemm(u*.94+.04)*Math.PI),.42);return {p:[q*S+.19*e*sg(Math.cos(w),.8),.21*e*sg(Math.sin(w),.8),z],t:[q,u,2,Math.sin(w)]}});
 const N=new Float32Array(P.length);BB.VertexData.ComputeNormals(P,I,N);const m=new BB.Mesh('gegner',szene),d=new BB.VertexData();d.positions=P;d.normals=N;d.indices=I;d.applyToMesh(m);m.setVerticesData('teil',D,false,4);return m}
const gegnerMat=(n,at,un,add)=>{const m=new BB.ShaderMaterial(n,szene,n,{attributes:at,uniforms:un,needAlphaBlending:!!add});m.backFaceCulling=false;if(add){m.alphaMode=BB.Engine.ALPHA_ONEONE;m.disableDepthWrite=true}return m};

function bossZeigen(ins){bossWeg();if(!ins)return;const g=new BB.TransformNode('boss',szene);g.parent=ins;g.position.set(0,ins.userData.R*ins.userData.abpl+2.5,0);
 const kern=gegnerNetz();kern.parent=g;kern.isPickable=false;kern.alwaysSelectAsActiveMesh=true;const m=kern.material=gegnerMat('gegner',['position','normal','teil'],['world','viewProjection','auge','so','t','sicht','kraft','blitz']);
 const sm=gegnerMat('schilde',['position','normal'],['world','viewProjection','auge','a','t','ort'],true),sh=BB.MeshBuilder.CreateSphere('schilde',{diameter:2,segments:32},szene);sh.scaling.set(3.7,1.6,2.9);sh.position.z=.35;sh.parent=kern;sh.material=sm;sh.isPickable=false;sh.alphaIndex=310;sh.setEnabled(false);sm.setVector3('ort',v3(0,.1,1).normalize());
 /* Triebwerkskern zwischen den Flügeln und Gondelglut */
 const gl=[[0,-.08,-.75,1.9],[-2.9,0,-1.75,.9],[2.9,0,-1.75,.9]].map(([x,y,z,r])=>{const p=BB.MeshBuilder.CreatePlane('glut',{size:r,sideOrientation:2},szene),q=gegnerMat('glut',['position','uv'],['world','viewProjection','a'],true);p.material=q;p.parent=kern;p.position.set(x,y,z);p.billboardMode=7;p.isPickable=false;p.alphaIndex=305;return p});
 const stm=gegnerMat('strahl',['position','uv'],['viewProjection','von','nach','auge','dicke','a','t'],true),st=[-1,1].map(q=>{const p=BB.MeshBuilder.CreateGround('strahl',{width:1,height:1,subdivisions:2},szene);p.isPickable=false;p.alwaysSelectAsActiveMesh=true;p.alphaIndex=320;p.material=q<0?stm:stm.clone('strahl2');p.setEnabled(false);p.seite=q;return p});
 WELT.boss={g,kern,m,sm,sh,gl,st,kraft:1,t0:performance.now(),hit:-1e9,lach:-1e9}}
S3.glutVertexShader=S3.wolkeVertexShader;S3.glutFragmentShader='precision highp float;varying vec2 vU;uniform float a;void main(){float r=length(vU);gl_FragColor=vec4((vec3(.08,.9,.36)*pow(max(1.-r,0.),3.)*1.1+vec3(.7,1.,.8)*exp(-r*r*60.)*1.6)*a,1.);}';
function bossWeg(){const b=WELT.boss;if(!b)return;for(const x of [b.kern,b.sh,...b.gl,...b.st])if(x.material)x.material.dispose();b.st.forEach(x=>x.dispose());b.g.dispose();WELT.boss=null}
function bossTreffer(){const b=WELT.boss;if(!b)return;b.hit=performance.now();const a=Math.random()*2-1;b.sm.setVector3('ort',v3(a*.7,.25,.8).normalize());ton('treffer');b.g.computeWorldMatrix(true);const w=wo(b.kern),v=kam.position.subtract(w).normalize().scale(1.2);funkenBei(w.add(v),0x6dffa8,70,1.3);setTimeout(()=>WELT.boss===b&&funkenBei(w.add(v3(a*2,0,0)),0xffa040,60,1.1),160)}
function bossLacht(){const b=WELT.boss;if(!b)return;b.lach=performance.now();ton('nok')}
function bossBesiegt(){const b=WELT.boss;if(!b)return;const w=wo(b.kern),r=kam.getDirection(v3(1,0,0));
 [[0,0,8.5],[260,-2.2,5],[420,2.0,5.5],[700,.3,13]].forEach(([z,x,g],i)=>setTimeout(()=>{explosion(w.add(r.scale(x)),g,i);funkenBei(w.add(r.scale(x)),[0xffd75a,0x6dffa8,0xff8a40,0xffffff][i],160,2.4);if(i===3)bossWeg()},z));
 setTimeout(()=>ton('sieg'),500);setTimeout(()=>{weltBauen();feier()},2300)}
function explosion(w,g,seed){const p=BB.MeshBuilder.CreatePlane('explosion',{size:g,sideOrientation:2},szene),m=gegnerMat('wolke',['position','uv'],['world','viewProjection','a','seed'],true);m.setFloat('seed',seed*7.3+Math.random()*50);m.setFloat('a',0);p.material=m;p.position.copyFrom(w);p.billboardMode=7;p.isPickable=false;p.alphaIndex=330+seed;WELT.effekte.push({ex:p,t0:performance.now()})}
/* je Bild: Enttarnen, Schwebeflug, Schaden, Schilde, Beschuss */
function bossBild(b,t,jetzt){const R=LR.runde,an=(jetzt-b.t0)/1000,hp=R&&R.boss?R.boss.hp/R.boss.max:0,tr=Math.max(0,1-(jetzt-b.hit)/900),la=Math.max(0,1-(jetzt-b.lach)/700),h=b.kern;b.kraft+=(hp-b.kraft)*.08;
 h.rotation.set(.16+Math.sin(t*.6)*.05+(tr>0?Math.sin(jetzt*.05)*.05*tr:0),K.az+.42*Math.sin(t*.35)+.25,Math.sin(t*.45)*.13);h.position.set(0,Math.sin(t*.9)*.18,0);h.scaling.setAll(.86);
 const si=glatt(.2,2.2,an);b.m.setFloat('sicht',si);b.m.setFloat('kraft',b.kraft);b.m.setFloat('blitz',tr*tr);b.m.setFloat('t',t);b.m.setVector3('auge',kam.position);b.m.setVector3('so',SONNE.richt);
 b.gl.forEach((p,i)=>p.material.setFloat('a',si*(i?.8:1)*(.85+.15*Math.sin(t*9+i))*(.35+.65*b.kraft)));
 const a=Math.max(tr,an>1.7&&an<2.9?(2.9-an)/1.2*.6:0);b.sh.setEnabled(a>0);if(a>0){b.sm.setFloat('a',a);b.sm.setFloat('t',t);b.sm.setVector3('auge',kam.position)}
 h.computeWorldMatrix(true);for(const p of b.st){p.setEnabled(la>0);if(la>0){const q=p.material,v=BB.Vector3.TransformCoordinates(v3(p.seite*2.6,-.1,.8),h.getWorldMatrix()),z=kam.position.add(K.richt.scale(1)).add(kam.getDirection(v3(1,0,0)).scale(p.seite*.75)).add(v3(0,-.55,0));q.setVector3('von',v);q.setVector3('nach',z);q.setVector3('auge',kam.position);q.setFloat('dicke',.34);q.setFloat('a',la);q.setFloat('t',t)}}}
