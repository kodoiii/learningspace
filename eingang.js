/* LearningSpace – Eingang der Höhle, am Ende des hinteren Stegs: 14 Stelen (je Erfolg eine), zwei Lichtsäulen (je Fach ein Ring, leuchtet nach dem Sieg über den Endgegner), Treppe und Tür zu den anderen Welten. eingangBauen(H,stand) hängt ihn an eine laufende Höhle (hoehle.js, H.bau) an; Daten: eingangdaten.js (tools/hoehle/eingang.py), erst nach dem Start geladen.
   stand = {s:[14 × erreicht], r:[8 × besiegt], t:[14 × zwei Zeilen]}. Erreichte Stelen: blauer Lack, Messinglinie, Muster leuchtet; offene: dunkel und matt, aber lesbar. Das Licht ist je Stelenpaar und Säule einzeln vorgerechnet und wird nur mit dem Stand malgenommen: keine Lampen zur Laufzeit. */
'use strict';
/* gerade über den hinteren Steg; Höhe = Auge */
const EINGANG_WEG=[[0,1.74,-2.4],[0,1.75,4.4],[0,1.75,8.2]];
function eingangBauen(H,stand){
 const {B,szene,lade,stoff,netz,entpacken,FELD,HILFE,tUmg,tRau}=H.bau,S=B.Effect.ShadersStore,D=window.EINGANGDATEN,M=D.mitte,U=D.u,Q=D.v,n=D.lampen.length,mix=(a,k,b,l)=>a.map((x,i)=>x+U[i]*k+Q[i]*l),v3=a=>'vec3('+a.map(x=>x.toFixed(4)).join(',')+')',WARM=[1,.73,.43],BLAU=[.35,.66,1];
 HOEHLE_ORTE.eingang={n:'Eingang',p:mix([M[0],1.80,M[2]],-4.7,0,0),z:mix([M[0],1.82,M[2]],4,0,0),weg:EINGANG_WEG};
 const tex=['fels','bau'].map(k=>lade(D[k],'eingang '+k)),tk=['kf','kb'].map(k=>D[k].map((o,i)=>lade(o,'eingang '+k+i)));
 /* eK: 0–6 Stelenpaar (x links, y rechts), 7 Anteil der Ringe links und rechts */
 const KOPF=HILFE+`uniform vec4 eK[8];uniform vec4 eO[${n}];uniform vec4 eF[${n}];uniform sampler2D licht;uniform sampler2D k0;uniform sampler2D k1;uniform sampler2D k2;
vec3 elicht(float m){vec3 a=texture2D(k0,vU).rgb,b=texture2D(k1,vU).rgb,c=texture2D(k2,vU).rgb;a*=a;b*=b;c*=c;float l=smoothstep(-1.5,1.5,dot(vP-${v3(M)},${v3(Q)}));
#define PAAR(i,t) mix(eK[i].y,eK[i].x,l)*t
 float w=PAAR(0,a.r)+PAAR(1,a.g)+PAAR(2,a.b)+PAAR(3,b.r)+PAAR(4,b.g)+PAAR(5,b.b)+PAAR(6,c.r);return (${v3(WARM)}*w+${v3(BLAU)}*(c.g*eK[7].x+c.b*eK[7].y))*m;}
`,SPIEGEL=`/* Spiegelbild der Muster, Ringe und Türfuge: leuchtende senkrechte Strecken */
vec3 espiegel(vec3 p,vec3 r,float rauh){vec3 s=vec3(.012,.016,.026)*(.6+.6*r.y);float k=max(dot(r.xz,r.xz),1e-4);for(int i=0;i<${n};i++){vec4 o=eO[i],f=eF[i];if(f.r+f.b<.01)continue;float t=dot(o.xz-p.xz,r.xz)/k;if(t<=0.)continue;vec2 h=p.xz+r.xz*t-o.xz;float y=p.y+r.y*t,e=max(max(o.y-y,y-o.y-o.w),0.),w=f.a+t*sqrt(k)*rauh;s+=f.rgb*exp(-(dot(h,h)+e*e)/(w*w))*f.a/w;}return s;}
`;
 S.efelsPixelShader=KOPF+`void main(){vec3 n=normalize(vN),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 l=texture2D(licht,vU).rgb;l=l*l*${(D.fels.m*1.7).toFixed(3)}+elicht(${D.kf[0].m.toFixed(2)});
 vec4 a=texture2D(rau,vP.zy*.42)*w.x+texture2D(rau,vP.xz*.42)*w.y+texture2D(rau,vP.xy*.42)*w.z,b=texture2D(rau,vP.zy*1.9)*w.x+texture2D(rau,vP.xz*1.9)*w.y+texture2D(rau,vP.xy*1.9)*w.z;float nah=1.-smoothstep(5.,16.,distance(vP,auge));
 vec3 v=normalize(vP-auge),m=normalize(n+vec3(a.g-.5,b.g-.5,a.b-.5)*1.1);if(dot(m,v)>0.)m=n;float f=.03+.30*pow(1.-clamp(-dot(m,v),0.,1.),5.);
 gl_FragColor=vec4(dunst(l*(1.+(a.r-.5)*1.1+(b.r-.5)*1.1*nah)+vec3(.03,.045,.08)*f*smoothstep(.42,.62,a.a),vP),1.);}`;
 S.ebauPixelShader=KOPF+SPIEGEL+`void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;vec3 e=texture2D(licht,vU).rgb;e=e*e*${(D.bau.m*1.6).toFixed(3)}+elicht(${D.kb[0].m.toFixed(2)});vec3 f=vF.rgb*vF.rgb;float m=vA.x;vec4 k=texture2D(rau,vP.xz*1.3+vP.y*.7);
 float r=clamp(vF.a+(k.r-.5)*.12*(1.-m),.05,1.);n=normalize(n+vec3(k.g-.5,0.,k.b-.5)*.04*(1.-m));vec3 f0=mix(vec3(.05+.07*(1.-smoothstep(.18,.32,vF.a))),f,m);float c=1.-clamp(-dot(n,v),0.,1.);vec3 F=f0+(vec3(1.)-f0)*c*c*c*c*c*(1.-r)*.8;
 gl_FragColor=vec4(dunst(f*e*(1.-.55*m)+F*(espiegel(vP,reflect(v,n),r*.42)+e*mix(.10,.55,m)),vP),1.);}`;
 S.ewasserPixelShader=HILFE+`void main(){vec2 p=vP.xz;vec4 a=texture2D(rau,p*.11+zeit*vec2(.005,.003)),b=texture2D(rau,p*.31+zeit*vec2(-.007,.008));vec3 v=normalize(vP-auge);float d=distance(vP,auge);vec2 g=((a.gb-.5)+(b.gb-.5)*.7)*.42/(1.+d*.05);vec3 n=normalize(vec3(g.x,1.,g.y));float c=1.-clamp(-dot(n,v),0.,1.),f=.03+.97*c*c*c*c*c;vec3 r=reflect(v,n);r.y=abs(r.y);
 float k=smoothstep(5.4,7.2,-dot(vP-${v3(M)},${v3(U)}));gl_FragColor=vec4(dunst(vec3(.003,.010,.016)+mix(vec3(.016,.022,.036),umgebung(vP,r,21.,1.2),k)*f,vP),1.);}`;
 S.eschildPixelShader=HILFE+'uniform sampler2D bild;void main(){vec4 c=texture2D(bild,vU);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*c.rgb*.9,c.a);}';
 const uni=['eK','eO','eF'],T=(a,k)=>({licht:a,k0:k[0],k1:k[1],k2:k[2],umg:tUmg,rau:tRau}),mat=[],neu=(name,tx)=>{const m=stoff(name,tx,{uni});mat.push(m);return m};
 /* Farben je Ecke merken: vA.y trägt die Nummer (1–14 Stele, 15–22 Ring); ausgeschaltet wird umgefärbt */
 const nr=(d,art)=>{const w=Uint8Array.from(atob(d.w),c=>c.charCodeAt(0)),L=[];for(let i=0;i<d.n;i++){const k=w[i*6+5];if(k)L.push([i,k-1,art==='leucht'?2:w[i*6+4]>127?1:0])}return L},WU=Math.sqrt,AUS=[[.008,.011,.020,.16],[.10,.12,.16,.45],[.0022,.0028,.0040,0]].map(a=>[...a.slice(0,3).map(WU),a[3]]),nB=nr(D.netze.bau,'bau'),nL=nr(D.netze.leucht,'leucht');
 const bau=entpacken(D.netze.bau,'ebau',neu('ebau',T(tex[1],tk[1]))),leu=entpacken(D.netze.leucht,'eleucht',stoff('leucht',{})),um=[[bau,nB],[leu,nL]].map(([m,L])=>({m,L,W:Float32Array.from(m.getVerticesData('wert'))}));
 /* die Nummer darf im Schattierer der Lämpchen nichts auslösen (dort nur vA.x) */
 const teile=[entpacken(D.netze.fels,'efels',neu('efels',T(tex[0],tk[0]))),bau,leu];
 {const P=[M[0],-1.19,M[2]],I=[],k=40,r=7.9;for(let i=0;i<k;i++){const a=i/k*2*Math.PI;P.push(M[0]+r*Math.cos(a),-1.19,M[2]+r*Math.sin(a));I.push(0,1+i,1+(i+1)%k)}const e=k+1,N=[];for(let i=0;i<e;i++)N.push(0,1,0);teile.push(netz('ewasser',P,N,new Array(e*2).fill(0),new Array(e*4).fill(0),new Array(e*2).fill(0),I,stoff('ewasser',{umg:tUmg,rau:tRau})))}
 /* ---------- Schrift: je Stele zwei Zeilen, dazu das Schild über der Tür ---------- */
 const c=document.createElement('canvas');c.width=1024;c.height=1160;const x=c.getContext('2d'),kachel=i=>[(i%4)*256,(i>>2)*256,254,254],P=[],Uv=[],I=[],dazu=(E,[gx,gy,w,h])=>{const o=P.length/3;[[0,1],[1,1],[1,0],[0,0]].forEach((q,k)=>{P.push(...E[k]);Uv.push((gx+q[0]*w)/1024,1-(gy+q[1]*h)/1160)});I.push(o,o+1,o+2,o,o+2,o+3)};
 D.texte.forEach((E,i)=>dazu(E,kachel(i)));dazu(D.schild,[0,1040,1024,82]);const t=new B.DynamicTexture('eschild',c,szene,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.hasAlpha=true;t.anisotropicFilteringLevel=8;t.update(true);const mS=stoff('eschild',{bild:t},{alpha:1});
 const schild=netz('eschild',P,P.map(()=>0),Uv,new Array(P.length/3*4).fill(0),new Array(P.length/3*2).fill(0),I,mS);teile.push(schild);
 const malen=s=>{x.clearRect(0,0,1024,1160);x.textAlign='center';x.textBaseline='alphabetic';s.t.forEach((z,i)=>{const [gx,gy,w]=kachel(i);x.fillStyle=s.s[i]?'#ffd58c':'#8b97a8';z.forEach((a,k)=>{let g=k?74:86;do{x.font='600 '+g+'px Antonio, "Arial Narrow", sans-serif';x.letterSpacing='2px';g-=2}while(x.measureText(a).width>w-12&&g>20);x.fillText(a,gx+w/2+1,gy+(k?176:92))})});
  x.fillStyle='#03060f';x.fillRect(0,1040,1024,82);x.fillStyle='#ffdc9a';x.font='600 58px Antonio, "Arial Narrow", sans-serif';x.letterSpacing='18px';x.fillText('ANDERE WELTEN',521,1102);const b=x.measureText('ANDERE WELTEN').width/2+20;x.fillStyle='#c8963f';for(const s of[-1,1])[0,1,2].forEach(i=>{const l=512-b-20-i*46;x.fillRect(s<0?20+i*46:512+b,1062+i*17,l,3)});t.update(true)};
 /* ---------- Stand ---------- */
 let merk='';const G={an:true,m:M,r:9.6,u:U,innen:5.5,teile:()=>teile,stand:()=>merk};
 G.setzen=s=>{const j=JSON.stringify(s);if(j===merk)return false;merk=j;const an=[...s.s,...s.r].map(Boolean);
  for(const {m,L,W} of um){const w=W.slice();for(const [i,k,a] of L)if(!an[k])w.set(AUS[a],i*4);m.setVerticesBuffer(new B.VertexBuffer(H.maschine,w,'wert',false,false,4))}
  const ri=[0,4].map(o=>an.slice(14+o,18+o).filter(Boolean).length/4),K=[];for(let i=0;i<7;i++)K.push(+an[i],+an[7+i],0,0);K.push(...ri,0,0);const O=[],F=[];D.lampen.forEach((l,i)=>{O.push(...l.slice(0,4));const f=i<14?WARM.map(a=>a*.55*an[i]):i<16?BLAU.map(a=>a*1.5*ri[i-14]):[1.6,1.25,.8];F.push(...f,l[4])});
  for(const m of mat){m.setArray4('eK',K);m.setArray4('eO',O);m.setArray4('eF',F)}malen(s);H.wach=Math.max(H.wach,performance.now()-29e3);return true};
 G.setzen(stand);
 /* zum Antippen: 33–46 Stelen, 47 und 48 Säulen, 49 Tür */[...D.stelen,...D.saeulen,D.tuer].forEach((e,i)=>{FELD[33+i]={e,tu:i<14?'erfolg':i<16?'erfolge':'welten',i}});
 for(const m of teile)m.isVisible=false;
 G.fertig=H.bau.geladen().then(()=>Promise.all(teile.map(m=>m.material.forceCompilationAsync(m)))).then(()=>{H.oeffnen(D);H.raum(G);for(const m of teile)m.isVisible=true;return G});
 return G}
