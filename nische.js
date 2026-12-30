/* LearningSpace – Lesenische der Höhle, am Ende des rechten Stegs: Lesepult, Muschelsessel, Regal mit Schriftrollen, Tür zur Grammatikbibliothek, Öffnung zum Meer. nischeBauen(H) hängt sie an eine laufende Höhle (hoehle.js, H.bau) an; Daten: nischedaten.js (tools/hoehle/nische.py), erst nach dem Start geladen.
   Art déco: nachtblauer Lack, Messing nur als feine Linie. Das Licht ist fertig vorgerechnet; live sind nur Himmel, Meer und die Spiegelungen der Lampen und der Öffnung. Die Sterne stehen, wo sie wirklich stehen (tools/hoehle/nische.py). */
'use strict';
/* Weg vom Platz in der Mitte zwischen Schirmwand und Werkbank hindurch auf den rechten Steg; Höhe = Auge */
const NISCHE_WEG=[[1.7,1.72,-7.3],[3.2,1.72,-8.35],[5.0,1.72,-9.2],[6.5,1.72,-9.5],[13.7,1.75,-10.98]];
function nischeBauen(H){
 const {B,szene,lade,stoff,netz,entpacken,FELD,HILFE,tUmg,tRau}=H.bau,S=B.Effect.ShadersStore,D=window.NISCHEDATEN,M=D.mitte,U=D.u,Q=D.v,n=D.lampen.length,mix=(a,k,b,l)=>a.map((x,i)=>x+U[i]*k+Q[i]*l),v3=a=>'vec3('+a.map(x=>x.toFixed(4)).join(',')+')';
 HOEHLE_ORTE.nische={n:'Lesenische',p:mix([M[0],1.72,M[2]],-4.5,0,.50),z:mix([M[0],1.42,M[2]],3.2,0,-.30),weg:NISCHE_WEG};
 const tF=lade(D.fels,'nische fels'),tB=lade(D.bau,'nische bau'),mond=(()=>{const a=24*Math.PI/180,m=[0,1,2].map(i=>U[i]*Math.cos(a)+Q[i]*.10+(i===1?Math.sin(a):0)),l=Math.hypot(...m);return m.map(x=>x/l)})();
 const KOPF=HILFE+`uniform vec4 nO[${n}];uniform vec4 nF[${n}];
vec3 himmel(vec3 d){float h=1.-clamp(d.y*1.5,0.,1.);return vec3(.010,.022,.055)+vec3(.026,.050,.082)*h*h*h*h;}
/* was sich spiegelt: Lampen (leuchtende senkrechte Strecken), die Öffnung mit Himmel und Mond, sonst dunkler Fels */
vec3 nspiegel(vec3 p,vec3 r,float rauh){vec3 s=vec3(.017,.016,.017)*(.6+.6*r.y);vec3 q=${v3(D.oeff)}-p;float a=dot(q,${v3(U)}),b=dot(r,${v3(U)}),f=a<0.?1.:0.;if(a>0.&&b>.01){vec3 h=r*(a/b)-q;float w=.05+rauh*.9;f=1.-smoothstep(1.-w,1.+w,length(vec2(dot(h,${v3(Q)})/3.4,h.y/3.1)));}
 float m=.0012+rauh*rauh*.16;s=mix(s,himmel(r)+vec3(.62,.78,1.)*exp(-(1.-dot(r,${v3(mond)}))/m)*min(1.1,.012/m),f);
 float k=max(dot(r.xz,r.xz),1e-4);for(int i=0;i<${n};i++){vec4 o=nO[i];float t=dot(o.xz-p.xz,r.xz)/k;if(t<=0.)continue;vec2 h=p.xz+r.xz*t-o.xz;float y=p.y+r.y*t,e=max(max(o.y-y,y-o.y-o.w),0.),d=nF[i].a,w=d+t*sqrt(k)*rauh;s+=nF[i].rgb*exp(-(dot(h,h)+e*e)/(w*w))*d/w;}return s;}
/* Wasser und Meer: ein und dieselbe Fläche, drinnen spiegelt sie Fels und Lampen, draußen Himmel und Mond */
vec3 meer(vec3 p,vec3 v){float d=distance(p,auge);vec4 a=texture2D(rau,p.xz*.11+zeit*vec2(.005,.003)),b=texture2D(rau,p.xz*.31+zeit*vec2(-.007,.008));vec2 g=((a.gb-.5)+(b.gb-.5)*.7)*.42/(1.+d*.05);vec3 n=normalize(vec3(g.x,1.,g.y));float c=1.-clamp(-dot(n,v),0.,1.),f=.03+.97*c*c*c*c*c;vec3 r=reflect(v,n);r.y=abs(r.y);
 float k=smoothstep(4.8,6.6,-dot(p-${v3(M)},${v3(U)}));vec3 s=nspiegel(p,r,.10);if(k>0.)s=mix(s,umgebung(p,r,21.,1.2),k);
 /* Mondglitzern auf den Wellen */vec3 z=normalize(vec3(g.x*3.2,1.,g.y*3.2));float gl=pow(max(dot(reflect(v,z),${v3(mond)}),0.),70.)*smoothstep(-1.5,1.,dot(p-${v3(D.oeff)},${v3(U)}));return vec3(.003,.010,.018)+s*f+vec3(.62,.78,1.)*gl*.55;}
`;
 S.nfelsPixelShader=KOPF+`uniform sampler2D licht;void main(){vec3 n=normalize(vN),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 l=texture2D(licht,vU).rgb;l=l*l*${(D.fels.m*1.3).toFixed(3)};
 vec4 a=texture2D(rau,vP.zy*.42)*w.x+texture2D(rau,vP.xz*.42)*w.y+texture2D(rau,vP.xy*.42)*w.z,b=texture2D(rau,vP.zy*1.9)*w.x+texture2D(rau,vP.xz*1.9)*w.y+texture2D(rau,vP.xy*1.9)*w.z;float nah=1.-smoothstep(5.,16.,distance(vP,auge));
 vec3 v=normalize(vP-auge),m=normalize(n+vec3(a.g-.5,b.g-.5,a.b-.5)*1.1);if(dot(m,v)>0.)m=n;float f=.03+.30*pow(1.-clamp(-dot(m,v),0.,1.),5.);
 gl_FragColor=vec4(dunst(l*(1.+(a.r-.5)*1.1+(b.r-.5)*1.1*nah)+nspiegel(vP,reflect(v,m),.45)*f*smoothstep(.42,.62,a.a),vP),1.);}`;
 /* vA.y = Samt: heller Saum am Rand, keine Spiegelung */
 S.nbauPixelShader=KOPF+`uniform sampler2D licht;void main(){vec3 n=normalize(vN),v=normalize(vP-auge);if(dot(n,v)>0.)n=-n;vec3 e=texture2D(licht,vU).rgb;e=e*e*${D.bau.m.toFixed(2)};vec3 f=vF.rgb*vF.rgb;float m=vA.x;vec4 k=texture2D(rau,vP.xz*1.3+vP.y*.7);
 float r=clamp(vF.a+(k.r-.5)*.12*(1.-m),.05,1.);n=normalize(n+vec3(k.g-.5,0.,k.b-.5)*.04*(1.-m));vec3 f0=mix(vec3(.05+.07*(1.-smoothstep(.18,.32,vF.a))),f,m);float c=1.-clamp(-dot(n,v),0.,1.);vec3 F=f0+(vec3(1.)-f0)*c*c*c*c*c*(1.-r)*.8;
 vec3 s=f*e*(1.-.55*m)+F*(nspiegel(vP,reflect(v,n),r*.42)+e*mix(.10,.35,m))*(1.-vA.y);s+=vA.y*e*vec3(.05,.09,.20)*c*c*c;gl_FragColor=vec4(dunst(s,vP),1.);}`;
 S.nwasserPixelShader=KOPF+'void main(){gl_FragColor=vec4(meer(vP,normalize(vP-auge)),1.);}';
 /* Leinwand hinter der Öffnung: über dem Horizont Himmel, darunter Meer bis zum Horizont, beides nach der Blickrichtung gerechnet */
 S.nhimmelPixelShader=KOPF+'void main(){vec3 v=normalize(vP-auge);vec3 h=himmel(vec3(v.x,max(v.y,0.),v.z));if(v.y<0.){float t=(auge.y+1.19)/max(-v.y,1e-4);h=mix(meer(auge+v*min(t,3000.),v),h,smoothstep(400.,3000.,t)*.6);}gl_FragColor=vec4(h,1.);}';
 S.nsternPixelShader=KOPF+'void main(){gl_FragColor=vec4(vF.rgb*vF.a*exp(-dot(vU,vU)*3.5),1.);}';
 S.nschildPixelShader=KOPF+'uniform sampler2D bild;void main(){vec3 c=texture2D(bild,vU).rgb;gl_FragColor=vec4(c*c*.9,1.);}';
 const uni=['nO','nF'],mat=[],neu=(name,tx,o={})=>{const m=stoff(name,{...tx,umg:tUmg,rau:tRau},{uni,...o});m.setArray4('nO',D.lampen.flatMap(l=>l.slice(0,4)));m.setArray4('nF',D.lampen.flatMap(l=>[...l.slice(5),l[4]]));mat.push(m);return m},feld=(name,E,I,m)=>netz(name,E.flat(),E.flatMap(()=>[0,1,0]),new Array(E.length*2).fill(0),new Array(E.length*4).fill(0),new Array(E.length*2).fill(0),I,m);
 const teile=[entpacken(D.netze.fels,'nfels',neu('nfels',{licht:tF})),entpacken(D.netze.bau,'nbau',neu('nbau',{licht:tB})),entpacken(D.netze.leucht,'nleucht',stoff('leucht',{}))],at=(a,b,y)=>mix([M[0],y,M[2]],a,0,b);
 teile.push(feld('nwasser',[at(-7.4,-5,-1.19),at(-7.4,5,-1.19),at(-3,8,-1.19),at(14.2,24,-1.19),at(14.2,-24,-1.19),at(-3,-8,-1.19)],[0,1,2,0,2,5,5,2,3,5,3,4],neu('nwasser',{})));
 teile.push(feld('nhimmel',[at(14,-26,-9),at(14,26,-9),at(14,26,26),at(14,-26,26)],[0,1,2,0,2,3],neu('nhimmel',{})));
 /* Sterne: je ein weiches Scheibchen vor der Leinwand, gleiche Richtung wie am Himmel */
 {const P=[],Uv=[],W=[],I=[],m=stoff('nstern',{},{alpha:1});m.alphaMode=B.Constants.ALPHA_ADD;D.sterne.forEach(([x,y,z,g,...f])=>{const l=13.5/(x*U[0]+z*U[2]);if(l>32)return;const o=P.length/3,h=l*(.0021+.0006*Math.max(0,3-g)),q=Math.hypot(x,z),a=[-z/q,0,x/q],b=[-y*x/q,q,-y*z/q];for(const [i,k]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(M[0]+x*l+(a[0]*i+b[0]*k)*h,1.72+y*l+b[1]*k*h,M[2]+z*l+(a[2]*i+b[2]*k)*h);Uv.push(i,k);W.push(...f,Math.min(4,2.6*10**(-.26*(g-2.2))))}I.push(o,o+1,o+2,o,o+2,o+3)});
  teile.push(netz('nstern',P,P.map(()=>0),Uv,W,new Array(P.length/3*2).fill(0),I,m))}
 /* Schrift über der Tür */
 {const c=document.createElement('canvas');c.width=1024;c.height=108;const x=c.getContext('2d');x.fillStyle='#03060f';x.fillRect(0,0,1024,108);x.font='600 74px Antonio, "Arial Narrow", sans-serif';x.letterSpacing='22px';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffdc9a';x.fillText('GRAMMATIK',523,58);const b=x.measureText('GRAMMATIK').width/2+26;x.fillStyle='#c8963f';for(const s of[-1,1])[0,1,2].forEach(i=>{const l=512-b-20-i*46;x.fillRect(s<0?20+i*46:512+b,33+i*20,l,4)});
  const t=new B.DynamicTexture('nschild',c,szene,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.anisotropicFilteringLevel=8;t.update(true);teile.push(netz('nschild',D.schild.flat(),new Array(12).fill(0),[0,0,1,0,1,1,0,1],new Array(16).fill(0),new Array(8).fill(0),[0,1,2,0,2,3],stoff('nschild',{bild:t})))}
 /* zum Antippen */[['pult','pult'],['tuer','grammatik'],['regal','pult']].forEach(([e,tu],i)=>{FELD[30+i]={e:D[e],tu}});
 const G={an:true,m:M,r:8.6,u:U,innen:5.0,teile:()=>teile};for(const m of teile)m.isVisible=false;
 G.fertig=H.bau.geladen().then(()=>Promise.all(teile.map(m=>m.material.forceCompilationAsync(m)))).then(()=>{H.oeffnen(D);H.raum(G);for(const m of teile)m.isVisible=true;return G});
 return G}
