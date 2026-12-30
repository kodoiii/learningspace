/* LearningSpace – Kristallgrotte der Höhle, am Ende des linken Stegs. grotteBauen(H,stand) hängt sie an eine laufende Höhle (hoehle.js, H.bau) an; Daten: grottedaten.js (tools/hoehle/grotte.py), erst nach dem Start geladen.
   Je Fach eine Kristallgruppe. stand = [{p:Anteil 0…1, der sitzt, leer:true ohne Fragen}, …] für acht Plätze von links nach rechts. Höhe und Leuchten wachsen genau im Verhältnis zu p, nichts wird beschönigt.
   Das Licht jedes Kristalls ist einzeln vorgerechnet (acht Graubilder in drei Texturen) und wird hier nur mit seinem Stand malgenommen: keine Lampen zur Laufzeit, neu gerechnet wird nur bei einer Änderung. */
'use strict';
const GROTTE_HOCH=2.6,GROTTE_FARBE={blau:[.06,.33,1],gold:[1,.44,.06],grau:[.30,.36,.42]};
/* Weg vom Platz in der Mitte zwischen Labortisch und Schirmwand hindurch auf den Steg; Höhe = Auge */
const GROTTE_WEG=[[-1.7,1.72,-7.3],[-3.0,1.72,-8.1],[-4.75,1.72,-9.15],[-6.2,1.72,-10.05],[-13.4,1.75,-13.35]];
function grotteBauen(H,stand){
 const {B,szene,lade,stoff,netz,entpacken,FELD,HILFE,tUmg,tRau}=H.bau,S=B.Effect.ShadersStore,D=window.GROTTEDATEN,V3=a=>new B.Vector3(...a),n=D.kristalle.length;
 const M=D.mitte,U=D.u,mix=(a,k,b,l)=>a.map((x,i)=>x+U[i]*k+D.v[i]*l);
 HOEHLE_ORTE.grotte={n:'Kristallgrotte',p:mix([M[0],1.85,M[2]],-5.9,0,.10),z:mix([M[0],.95,M[2]],4,0,0),weg:GROTTE_WEG};
 const tex=['fels','bau'].map(k=>lade(D[k],'grotte '+k)),tk=['kf','kb'].map(k=>D[k].map((o,i)=>lade(o,'grotte '+k+i)));
 /* vK = Ort und Höhe, vF = Farbe mal Stand */
 const KOPF=HILFE+`uniform vec4 kO[${n}];uniform vec4 kF[${n}];
/* Spiegelbild der Kristalle: Strahl gegen eine leuchtende senkrechte Strecke, mit der Rauheit weicher */
vec3 kspiegel(vec3 p,vec3 r,float rauh){vec3 s=vec3(.004,.009,.020)*(.6+.6*r.y);float q=max(dot(r.xz,r.xz),1e-4);for(int i=0;i<${n};i++){vec4 o=kO[i];if(o.w<.02)continue;float t=dot(o.xz-p.xz,r.xz)/q;if(t<=0.)continue;vec2 h=p.xz+r.xz*t-o.xz;float y=p.y+r.y*t,e=max(max(o.y-y,y-o.y-o.w),0.),b=.10+.10*o.w,w=b+t*sqrt(q)*rauh;s+=kF[i].rgb*1.9*exp(-(dot(h,h)+e*e)/(w*w))*b/w;}return s;}
`,LICHT=(m)=>`uniform sampler2D licht;uniform sampler2D k0;uniform sampler2D k1;uniform sampler2D k2;
vec3 klicht(){vec3 a=texture2D(k0,vU).rgb,b=texture2D(k1,vU).rgb,c=texture2D(k2,vU).rgb;a*=a;b*=b;c*=c;return (kF[0].rgb*a.r+kF[1].rgb*a.g+kF[2].rgb*a.b+kF[3].rgb*b.r+kF[4].rgb*b.g+kF[5].rgb*b.b+kF[6].rgb*c.r+kF[7].rgb*c.g)*${m.toFixed(2)};}
`;
 S.gfelsPixelShader=KOPF+LICHT(D.kf[0].m)+`void main(){vec3 n=normalize(vN),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 l=texture2D(licht,vU).rgb;l=l*l*${D.fels.m.toFixed(2)}+klicht();
 vec4 a=texture2D(rau,vP.zy*.42)*w.x+texture2D(rau,vP.xz*.42)*w.y+texture2D(rau,vP.xy*.42)*w.z,b=texture2D(rau,vP.zy*1.9)*w.x+texture2D(rau,vP.xz*1.9)*w.y+texture2D(rau,vP.xy*1.9)*w.z;float nah=1.-smoothstep(5.,16.,distance(vP,auge));
 vec3 v=normalize(vP-auge),m=normalize(n+vec3(a.g-.5,b.g-.5,a.b-.5)*1.1);if(dot(m,v)>0.)m=n;float f=.03+.30*pow(1.-clamp(-dot(m,v),0.,1.),5.);
 gl_FragColor=vec4(dunst(l*(1.+(a.r-.5)*1.1+(b.r-.5)*1.1*nah)+kspiegel(vP,reflect(v,m),.45)*f*smoothstep(.42,.62,a.a),vP),1.);}`;
 S.gbauPixelShader=KOPF+LICHT(D.kb[0].m)+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;vec3 e=texture2D(licht,vU).rgb;e=e*e*${D.bau.m.toFixed(2)}+klicht();vec3 f=vF.rgb*vF.rgb;float m=vA.x;vec4 k=texture2D(rau,vP.xz*1.3+vP.y*.7);
 float r=clamp(vF.a+(k.r-.5)*.16,.05,1.);n=normalize(n+vec3(k.g-.5,0.,k.b-.5)*.05);vec3 f0=mix(vec3(.05+.12*(1.-smoothstep(.18,.32,vF.a))),f,m);float c=1.-clamp(-dot(n,v),0.,1.);vec3 F=f0+(vec3(1.)-f0)*c*c*c*c*c*(1.-r)*.8;
 gl_FragColor=vec4(dunst(f*e*(1.-.55*m)+F*(kspiegel(vP,reflect(v,n),r*.42)+e*.10),vP),1.);}`;
 /* Wasser: am Rand der Grotte weich in das Wasser der Höhle übergehen */
 S.gwasserPixelShader=KOPF+`void main(){vec2 p=vP.xz;vec4 a=texture2D(rau,p*.11+zeit*vec2(.005,.003)),b=texture2D(rau,p*.31+zeit*vec2(-.007,.008));vec3 v=normalize(vP-auge);float d=distance(vP,auge);vec2 g=((a.gb-.5)+(b.gb-.5)*.7)*.42/(1.+d*.05);vec3 n=normalize(vec3(g.x,1.,g.y));
 float c=1.-clamp(-dot(n,v),0.,1.),f=.03+.97*c*c*c*c*c;vec3 r=reflect(v,n);r.y=abs(r.y);float k=smoothstep(5.6,7.4,distance(p,vec2(${M[0].toFixed(3)},${M[2].toFixed(3)})))*smoothstep(-.2,.4,dot(p-vec2(${M[0].toFixed(3)},${M[2].toFixed(3)}),vec2(${(-U[0]).toFixed(4)},${(-U[2]).toFixed(4)}))/7.);
 gl_FragColor=vec4(dunst(vec3(.003,.010,.016)+mix(kspiegel(vP,r,.10),umgebung(vP,r,21.,1.2),k)*f,vP),1.);}`;
 /* Kristall: innen hell, an der Kante heller Saum, wolkig; ohne Durchsicht, das spart einen Durchgang */
 S.gkristallPixelShader=KOPF+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;float c=clamp(-dot(n,v),0.,1.),g=1.-c;vec3 q=vP+refract(v,n,.68)*.22;float w=texture2D(rau,q.xy*.55+q.zz*.37).r*.65+texture2D(rau,q.zy*1.5+q.xx).r*.35;
 vec3 f=vF.rgb*vF.rgb;float s=vF.a;float ka=min(vU.x,1.-vU.x),kb=fwidth(vU.x);ka=1.-smoothstep(.0,.05+kb*1.5,ka);float ader=smoothstep(.52,.70,w);
 vec3 i=f*(.12+1.25*c*c*c)*(.25+1.5*w)*mix(1.5,.70,smoothstep(0.,.9,vU.y))+(f*.8+.10)*(ka*.55+ader*.35)+(f*.6+.12)*pow(g,3.)*.5;vec3 r=reflect(v,n);float h=pow(max(dot(r,normalize(vec3(.25,.9,.2))),0.),18.);
 gl_FragColor=vec4(dunst(i*mix(.10,.62,s)+(f*.5+.10)*h*.22+kspiegel(vP,r,.2)*(.04+.4*g*g*g),vP),1.);}`;
 const T=(a,k)=>({licht:a,k0:k[0],k1:k[1],k2:k[2],umg:tUmg,rau:tRau}),mU=['kO','kF'],KO=new Array(n*4).fill(0),KF=new Array(n*4).fill(0),mat=[];
 const neu=(name,tx)=>{const m=stoff(name,tx,{uni:mU});mat.push(m);return m},teile=[entpacken(D.netze.fels,'gfels',neu('gfels',T(tex[0],tk[0]))),entpacken(D.netze.bau,'gbau',neu('gbau',T(tex[1],tk[1]))),entpacken(D.netze.leucht,'gleucht',stoff('leucht',{}))];
 {const P=[...[M[0],-1.19,M[2]]],I=[],k=40,r=8.4;for(let i=0;i<k;i++){const a=i/k*2*Math.PI;P.push(M[0]+r*Math.cos(a),-1.19,M[2]+r*Math.sin(a));I.push(0,1+i,1+(i+1)%k)}const e=k+1,N=[];for(let i=0;i<e;i++)N.push(0,1,0);teile.push(netz('gwasser',P,N,new Array(e*2).fill(0),new Array(e*4).fill(0),new Array(e*2).fill(0),I,neu('gwasser',{umg:tUmg,rau:tRau})))}
 /* ---------- Kristalle: sechseckige Säulen mit Spitze, Form je Platz immer dieselbe ---------- */
 const mK=neu('gkristall',{umg:tUmg,rau:tRau});let kris=null,merk='';
 const bauen=L=>{const P=[],N=[],Uv=[],W=[],A=[],I=[];
  L.forEach((o,i)=>{let s=(i+1)*7919;const z=()=>{s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0;return s/4294967296},zw=(a,b)=>a+z()*(b-a),p=o.leer?0:Math.max(0,Math.min(1,o.p)),f=o.leer||!p?GROTTE_FARBE.grau:p>=1?GROTTE_FARBE.gold:GROTTE_FARBE.blau,O=D.kristalle[i],h=GROTTE_HOCH*p;
   KO.splice(i*4,4,O[0],O[1],O[2],h);const k=p*(p>=1?1.15:1);KF.splice(i*4,4,f[0]*k,f[1]*k,f[2]*k,p);
   const saeule=(x,z_,h,r,neig,a)=>{const zug=zw(.75,.9),ring=[0,1].map(t=>Array.from({length:6},(_,q)=>{const w=q*Math.PI/3,k=r*(t?1:.78);return[k*Math.cos(w)*zw(.88,1.1),t?h*zug+zw(-.05,.05)*h:-.30,k*Math.sin(w)*zw(.88,1.1)]})),sp=[r*zw(-.25,.25),h,r*zw(-.25,.25)],c=Math.cos(neig),t=Math.sin(neig),ca=Math.cos(a),sa=Math.sin(a);
    const lage=q=>{const y=q[1]*c,k=q[1]*t;return[O[0]+x+q[0]+ca*k,O[1]+y-(q[0]*ca+q[2]*sa)*t,O[2]+z_+q[2]+sa*k]},R=ring.map(L=>L.map(lage)),s0=lage(sp);
    const flaeche=(...E)=>{const b=P.length/3,u=E[1].map((v,k)=>v-E[0][k]),v=E[2].map((q,k)=>q-E[0][k]);let m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...m)||1;m=m.map(q=>q/l);for(const e of E){P.push(...e);N.push(...m);Uv.push(E.length===3&&e===E[2]?.5:e===E[0]||e===E[3]?0:1,Math.max(0,Math.min(1,(e[1]-O[1])/Math.max(h,.1))));W.push(...f.map(Math.sqrt),p);A.push(0,0)}for(let q=2;q<E.length;q++)I.push(b,b+q-1,b+q)};
    for(let q=0;q<6;q++){const w=(q+1)%6;flaeche(R[0][q],R[0][w],R[1][w],R[1][q]);flaeche(R[1][q],R[1][w],s0)}};
   /* leer oder noch nichts sitzt: nur ein grauer Stumpf */const m=p?11:4,g=p?h:.10;saeule(0,0,g,.12+.17*p,.03,1);
   for(let k=0;k<m;k++){const a=k*2.4+zw(-.3,.3),q=.17+.05*k;saeule(Math.cos(a)*q,Math.sin(a)*q,p?h*zw(.2,.6)*(1-k*.035):zw(.04,.09),.045+.10*p*zw(.6,1.1),zw(.14,.5),a)}});
  if(kris)kris.dispose();kris=netz('gkristall',P,N,Uv,W,A,I,mK);kris.setEnabled(G.an);for(const m of mat){m.setArray4('kO',KO);m.setArray4('kF',KF)}};
 /* ---------- Schilder: eine kleine Tafel für alle, gemalt wie die Schirme; dahinter unsichtbare Flächen zum Antippen der Kristalle ---------- */
 const c=document.createElement('canvas');c.width=1024;c.height=800;const x=c.getContext('2d'),ab=14,P=[],N=[],Uv=[],W=[],A=[],I=[];x.fillStyle='#030e1a';x.fillRect(0,0,1024,800);const t=new B.DynamicTexture('schilder',c,szene,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.anisotropicFilteringLevel=8;t.update(true);
 D.schilder.forEach((e,i)=>{const gx=(i%2)*514,gy=(i>>1)*200,w=510,h=197,o=P.length/3;FELD[ab+i]={x:gx,y:gy,w,h,e,eigen:true,x2:x,t};[[0,0],[1,0],[1,1],[0,1]].forEach((q,k)=>{P.push(...e[k]);N.push(0,0,1);Uv.push((gx+1+q[0]*(w-2))/1024,1-(gy+1+(1-q[1])*(h-2))/800);W.push(q[0],q[1],0,0);A.push(w/h,500)});I.push(o,o+1,o+2,o,o+2,o+3)});
 teile.push(netz('schilder',P,N,Uv,W,A,I,stoff('schirm',{bild:t})));
 D.schilder.forEach((e,i)=>{const O=D.kristalle[i],q=[e[1][0]-e[0][0],0,e[1][2]-e[0][2]],l=Math.hypot(...q),r=q.map(a=>a/l*.6),u=O[1]-.1;FELD[ab+n+i]={e:[[O[0]-r[0],u,O[2]-r[2]],[O[0]+r[0],u,O[2]+r[2]],[O[0]+r[0],u+GROTTE_HOCH*.7,O[2]+r[2]],[O[0]-r[0],u+GROTTE_HOCH*.7,O[2]-r[2]]]}});
 const G={an:true,schild:ab,plaetze:n,kristalle:()=>merk,platz:i=>D.kristalle[i]};
 G.setzen=L=>{const s=JSON.stringify(L);if(s===merk)return false;merk=s;bauen(L);H.wach=Math.max(H.wach,performance.now()-29e3);return true};
 /* innen: ab hier (Meter vor der Mitte, zum Steg hin) liegt die Höhle ganz hinter dem Felsbogen */Object.assign(G,{m:M,r:9.6,u:U,innen:6.3,teile:()=>kris?[...teile,kris]:teile});
 G.setzen(stand);
 /* erst zeigen, wenn alle Bilder da und die Schattierer übersetzt sind */for(const m of [...teile,kris])m.isVisible=false;
 G.fertig=H.bau.geladen().then(()=>Promise.all([...teile,kris].map(m=>m.material.forceCompilationAsync(m)))).then(()=>{H.oeffnen(D);H.raum(G);for(const m of [...teile,kris])m.isVisible=true;H.wach=performance.now();return G});
 return G}
