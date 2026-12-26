/* LearningSpace – Kybernetischer Besucher aus dem Turbolift (Umschalt+B, am Tablet Knopf „Besuch“). Eigener Entwurf: kein Name, kein Logo, kein Nachbau einer Filmfigur.
   Körper und Skelett: offizier.js (erst dann geladen), fahle Haut und schwarzer Anzug werden im Browser aus dessen Texturen gerechnet, Panzer, Schläuche, Augenaufsatz und Werkzeugarm hängen als Teile an den Knochen.
   Schritte: fuss()/knoechel()/beckenHoehe() aus crew.js über CREW.weg; Arme, Rumpf und Kopf sind absichtlich starr und ruckartig.
   Ablauf in s (DR.t): herein – umwenden – abtasten – Frage (die Uhr steht bei DZ.halt, bis geantwortet ist, höchstens DZ.geduld) – Urteil – hinaus. */
'use strict';
const DR={figur:null,laedt:false,t:0,letzt:0,halt:false,teile:{},q:null,phase:'',gruen:0,wort:'',warteT:0,tritt:-1};
const DZ={start:-1,ab:-.2,da:5,dreh:[4.7,5.7],scan:[6.1,8.7],halt:9.2,weg:11.4,dreh2:[11.4,13.6],los:13.4,fort:18.3,schluss:19.1,geduld:90};
const FLACH=matchMedia('(orientation:landscape) and (max-height:520px)');
const DPLATZ=[2.35,2.2],DTEXT={gruss:['Widerstand ist zwecklos.','Widerstand ist zwecklos. Aber berechenbar.','Widerstand ist zwecklos. Wir haben trotzdem eine Frage dazu.'],richtig:'Korrekt. Dein Wissen wird hinzugefügt.',falsch:'Fehler. Dein Widerstand war zu gering.',zu:'Dein Widerstand wurde gemessen. Beachtlich.'};

/* ---------- Texturen ---------- */
function drohneHaut(img){const n=1024,t=new BB.DynamicTexture('drohnehaut',n,szene,true),x=t.getContext(),r=zufall(77);x.drawImage(img,0,0,n,n);const D=x.getImageData(0,0,n,n),p=D.data;
 for(let i=0;i<p.length;i+=4){const l=(.35*p[i]+.45*p[i+1]+.2*p[i+2])/255,rot=klemm((p[i]-p[i+1]-60)/120),w=Math.pow(l,1.5)*1.12;p[i]=(w*.90-rot*.05)*255;p[i+1]=(w*.95-rot*.10)*255;p[i+2]=(w*.95-rot*.02)*255}x.putImageData(D,0,0);
 /* feine dunkle Adern */x.lineCap='round';const ader=(a,b,w,d,z)=>{for(let i=0;i<z;i++){w+=(r()-.5)*.7;const c=a+Math.cos(w)*7,e=b+Math.sin(w)*7;x.strokeStyle='rgba(38,50,66,'+(.16+.10*r())+')';x.lineWidth=d*(1-i/z)+.4;x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke();a=c;b=e;if(d>1&&r()<.14)ader(a,b,w+(r()<.5?.8:-.8),d*.6,z*.5|0)}};
 for(let i=0;i<34;i++)ader(660+r()*340,190+r()*680,r()*TAU,1.9,14+r()*16|0);for(let i=0;i<14;i++)ader(r()*740,30+r()*200,r()*TAU,2.2,20);t.update();return t}
/* kachelbares Rauschen (Zellen je Kachel px/py), okt Lagen, 0…1 */
function drohneRausch(n,px,py,okt,saat){const r=zufall(saat),A=new Float32Array(n*n);let g=.5,su=0;for(let o=0;o<okt;o++){const Z=new Float32Array(px*py).map(()=>r()),gl=u=>u*u*(3-2*u);for(let j=0;j<n;j++){const y=j/n*py,J=y|0,v=gl(y-J),J1=(J+1)%py;for(let i=0;i<n;i++){const x=i/n*px,I=x|0,u=gl(x-I),I1=(I+1)%px;A[j*n+i]+=g*((Z[J*px+I]*(1-u)+Z[J*px+I1]*u)*(1-v)+(Z[J1*px+I]*(1-u)+Z[J1*px+I1]*u)*v)}}su+=g;g*=.55;px*=2;py*=2}return A.map(x=>x/su)}
/* f(o,i,j) → [r,g,b 0–255, Höhe, Rauheit, Metall]; liefert Farbe, Relief, ORM als Texturen */
function drohneBelag(n,tiefe,kachel,f){const F=new Uint8Array(n*n*4),N=new Uint8Array(n*n*4),O=new Uint8Array(n*n*4),H=new Float32Array(n*n),k8=x=>klemm(x,0,255);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=j*n+i,q=f(o,i,j),k=o*4;F[k]=k8(q[0]);F[k+1]=k8(q[1]);F[k+2]=k8(q[2]);H[o]=q[3];O[k]=255;O[k+1]=k8(q[4]*255);O[k+2]=k8(q[5]*255);F[k+3]=O[k+3]=N[k+3]=255}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const dx=(H[j*n+(i+n-1)%n]-H[j*n+(i+1)%n])*tiefe,dy=(H[((j+n-1)%n)*n+i]-H[((j+1)%n)*n+i])*tiefe,l=1/Math.hypot(dx,dy,1),k=(j*n+i)*4;N[k]=128+dx*l*127;N[k+1]=128+dy*l*127;N[k+2]=128+l*127}
 return [[F,true],[N,false],[O,false]].map(([D,g])=>{const t=rohTextur(D,n,n,g);t.uScale=kachel[0];t.vScale=kachel[1];t.anisotropicFilteringLevel=8;return t})}
function drohneAuftragen(m,[farbe,relief,orm]){m.albedoTexture=farbe;m.albedoColor=BB.Color3.White();m.bumpTexture=relief;m.metallicTexture=orm;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=true;m.metallic=m.roughness=1;return m}
/* Anzug: Sehnen und Fasern, dazwischen Risse mit feuchtem Glanz und einzelne eingewachsene Metallstücke */
function drohneStoff(){const n=512,w=drohneRausch(n,4,4,4,5),f=drohneRausch(n,40,5,3,9),e=drohneRausch(n,7,7,3,21),k=drohneRausch(n,128,128,1,3);
 return drohneBelag(n,5,[4,4],(o,i,j)=>{const q=Math.abs(Math.sin((i/n*11+(w[o]-.5)*2.4)*Math.PI)),strang=Math.pow(q,.55),riss=klemm(1-q*5),m=glatt(.70,.75,e[o]),h=mix(strang*.75+f[o]*.35,.95+.12*k[o],m),g=mix(10+30*strang*f[o]+8*k[o],58+46*k[o],m),rot=(1-m)*klemm((w[o]-.45)*3)*4;return [g+rot,g*.96,g*.98+(1-m)*3,h,mix(.50-.28*riss+.12*(f[o]-.5),.38+.4*k[o],m),m*.95]})}
/* Panzer: narbiges, angelaufenes Metall mit Kratzern, Schmutz in den Vertiefungen, etwas Rost und grünlicher Belag. hell = Grundton */
function drohneMetall(hell,saat,kachel){const n=512,w=drohneRausch(n,5,5,5,saat),b=drohneRausch(n,14,14,4,saat+1),k=drohneRausch(n,100,100,2,saat+2),r=zufall(saat+3),K=new Float32Array(n*n);
 for(let z=0;z<130;z++){let x=r()*n,y=r()*n;const a=r()*TAU,l=10+r()*70,t=.3+r()*.7;for(let i=0;i<l;i++){K[((y|0)+n)%n*n+((x|0)+n)%n]=t;x+=Math.cos(a);y+=Math.sin(a);x=(x+n)%n;y=(y+n)%n}}
 return drohneBelag(n,4.5,kachel,o=>{const narbe=glatt(.56,.70,b[o]),schm=glatt(.58,.80,w[o])*.8,kr=K[o]*(1-schm),g=hell*(.72+.55*k[o])*(1-.55*narbe)+kr*70,rost=schm*narbe*.55,gr=schm*(1-narbe);return [mix(g,62+30*k[o],rost*.8)*(1-.5*gr),mix(g*1.01,38+16*k[o],rost*.8)*(1-.46*gr),mix(g*1.06,26+8*k[o],rost*.8)*(1-.42*gr),.7-.55*narbe+.16*k[o]-.3*kr+.10*schm,klemm(.27+.34*schm+.22*narbe+.16*(k[o]-.5)-.12*kr,.2,.95),1-.7*schm*narbe]})}
/* asketischer Körper: Rumpf und Glieder rücken an ihre Knochen, Wangen und Schläfen fallen ein. Gewichtet nach den Knochen jedes Punkts, darum ohne Kanten; Gesichtsformen wandern mit */
function drohneSchlank(R){const eng={root:[.98,1.04],spine05:[.95,.98],spine04:[.90,.90],spine03:[.87,.87],spine02:[.88,.86],spine01:[.93,.86],neck01:[.90,.90],neck02:[.88,.90],neck03:[.90,.92]},glied={upperarm01:['lowerarm01',.80],lowerarm01:['wrist',.80],lowerarm02:['wrist',.82],upperleg01:['lowerleg01',.88],lowerleg01:['foot',.82]},
 B=R.name.map((n,i)=>{const [k,s]=n.split('.'),g=glied[k];if(eng[n])return {t:eng[n]};if(!g)return null;const a=R.ort[k==='lowerarm02'?R.idx['lowerarm01.'+s]:i],z=R.ort[R.idx[g[0]+'.'+s]];return {a,r:vk.n(vk.sub(z,a)),k:g[1]}});
 return a=>{const p=a.p,D=new Float32Array(p.length);for(let v=0;v<p.length/3;v++){const q=[p[v*3],p[v*3+1],p[v*3+2]],d=[0,0,0];for(let c=0;c<4;c++){const w=a.g[v*4+c],b=w&&B[a.b[v*4+c]];if(!b)continue;if(b.t){d[0]+=w*q[0]*(b.t[0]-1);d[2]+=w*(q[2]-.030)*(b.t[1]-1)}else{const u=vk.sub(q,b.a),l=vk.dot(u,b.r);for(let i=0;i<3;i++)d[i]+=w*(u[i]-b.r[i]*l)*(b.k-1)}}
   const y=q[1],x=Math.abs(q[0]);/* Gesäß runder */if(y>.75&&y<1.1&&q[2]<0)d[2]-=.028*Math.exp(-Math.pow((y-.935)/.065,2)-Math.pow((x-.075)/.062,2))*glatt(.01,.06,-q[2]);if(y>1.60&&y<1.80&&q[2]>.02){const wange=Math.exp(-Math.pow((y-1.668)/.022,2))*glatt(.028,.050,x)*glatt(.03,.07,q[2]),schl=Math.exp(-Math.pow((y-1.755)/.022,2))*glatt(.045,.065,x);d[0]-=Math.sign(q[0])*(.0085*wange+.005*schl);d[2]-=.004*wange}
   D.set(d,v*3)}for(let i=0;i<p.length;i++)p[i]+=D[i];for(const [P] of Object.values(a.form))for(let i=0;i<P.length;i++)P[i]+=D[i]}}

/* ---------- Figur ---------- */
function drohneTeile(R){const M={panzer:drohneAuftragen(pbr('drpanzer'),drohneMetall(128,31,[1.6,1.6])),metall:drohneAuftragen(pbr('drmetall'),drohneMetall(178,57,[1.3,1.3])),gummi:drohneAuftragen(pbr('drgummi'),drohneMetall(34,83,[5,1.2]))};
 const L=DR.licht={rot:leucht('drrot',0xff1408,5),gruen:leucht('drgruen',0x54ff74,2.2),blink:leucht('drblink',0xff5a2a,2.5)};
 const an=n=>{if(DR.teile[n])return DR.teile[n].i;const k=new BB.TransformNode('dr_'+n,szene),i=new BB.TransformNode('dri_'+n,szene);k.parent=CREW.g;i.parent=k;k.rotationQuaternion=new BB.Quaternion();i.position.set(...R.ort[R.idx[n]].map(q=>-q));DR.teile[n]={k,i,b:R.idx[n]};return i};
 const kasten=(b,w,h,d,p,m=M.panzer,form,dreh)=>{const q=polster('drteil',w,h,d,Math.min(w,h,d)*.28,7,m,form,{eltern:an(b)});q.position.set(...p);if(dreh)q.rotation.set(...dreh);return q};
 const schlauch=(b,P,r=.009,m=M.gummi)=>rohr('drschlauch',P,r,m,{eltern:an(b),seg:10,stufen:10,rf:m===M.gummi?k=>r*(1+.12*Math.cos(k*TAU*Math.round(P.length*9))):null});
 /* Hülse um ein Glied von A nach B, prof = [[Anteil, Halbmesser] …] */
 const huelse=(b,A,B,prof,m=M.panzer)=>rohr('drhuelse',prof.map(([k])=>vk.mix(A,B,k)),1,m,{eltern:an(b),seg:20,weich:false,rf:k=>prof[Math.round(k*(prof.length-1))][1]});
 const lampe=(b,p,g,m)=>{const q=BB.MeshBuilder.CreateSphere('drlampe',{diameter:g,segments:8},szene);q.parent=an(b);q.position.set(...p);q.material=m;q.isPickable=false;BR.alle.push(q);return q};
 const O=n=>R.ort[R.idx[n]],K='head';
 /* Kopf: Augenaufsatz rechts (Figur), Schläfenplatte, Schläuche */
 huelse(K,[-.031,1.722,.118],[-.036,1.723,.196],[[0,.031],[.3,.031],[.31,.027],[.6,.027],[.61,.023],[.62,.028],[.8,.028],[.81,.022],[1,.021]],M.panzer);
 huelse(K,[-.0355,1.723,.186],[-.0364,1.723,.1985],[[0,.0235],[.6,.0245],[1,.0205]],M.metall);DR.linse=lampe(K,[-.0362,1.723,.193],.030,L.rot);
 kasten(K,.022,.105,.12,[-.086,1.735,.055],M.panzer,null,[0,-.12,.10]);kasten(K,.014,.05,.055,[-.099,1.745,.045],M.metall,null,[0,-.12,.10]);
 rohr('drbuegel',[[-.045,1.735,.150],[-.078,1.742,.128],[-.096,1.742,.085]],.008,M.metall,{eltern:an(K),seg:10});kasten(K,.05,.016,.03,[-.045,1.765,.142],M.metall,null,[0,-.5,.1]);
 schlauch(K,[[-.098,1.765,.03],[-.122,1.79,-.02],[-.10,1.74,-.085],[-.055,1.62,-.085]],.0095);schlauch(K,[[-.095,1.71,.03],[-.125,1.67,.0],[-.10,1.61,-.05],[-.05,1.575,-.07]],.008);schlauch(K,[[-.06,1.80,.09],[-.035,1.852,.045],[-.02,1.835,-.03],[-.02,1.70,-.085]],.007);
 kasten(K,.012,.034,.05,[.083,1.70,.05],M.metall,null,[0,.10,-.06]);schlauch(K,[[.088,1.70,.04],[.112,1.66,.01],[.085,1.60,-.03],[.05,1.57,-.06]],.007);lampe(K,[-.108,1.758,.055],.009,L.blink);
 /* Brust, Kragen, Rücken: schmale, ungleiche Platten; links liegen Schläuche und Sehnen offen */const S='spine01',biege=(k,tief)=>p=>[p[0],p[1],p[2]-k*p[0]*p[0]-tief*Math.max(0,p[1])];
 /* Bogen um den Rumpf: von Winkel w0 bis w1 (0 = vorn, Grad), Halbachsen w/d um z, neig = Gefälle nach vorn; an den Enden dünner */
 const bogen=(b,y,w,d,z,w0,w1,rr,neig=0,m=M.panzer)=>{const P=[];for(let i=0;i<=30;i++){const a=rad(mix(w0,w1,i/30));P.push([Math.sin(a)*w,y-neig*(1+Math.cos(a))/2,z+Math.cos(a)*d])}return rohr('drbogen',P,1,m,{eltern:an(b),seg:9,weich:false,rf:k=>rr*(.45+.55*Math.pow(Math.sin(klemm(k,.02,.98)*Math.PI),.5))})};
 huelse(S,[0,1.525,.010],[0,1.578,.020],[[0,.094],[.25,.090],[.26,.082],[.7,.079],[.71,.074],[1,.070]]);
 kasten(S,.125,.150,.034,[-.078,1.410,.122],M.panzer,p=>[p[0]*(1+1.1*p[1]),p[1],p[2]-3.6*Math.pow(Math.max(0,.03-p[0]),2)-.25*Math.max(0,p[1])],[.05,-.08,.05]);
 kasten(S,.085,.085,.030,[.080,1.440,.116],M.panzer,p=>[p[0]*(1+1.4*p[1]),p[1],p[2]-3.6*Math.pow(Math.max(0,p[0]+.02),2)-.3*Math.max(0,p[1])],[.05,.10,-.09]);
 kasten(S,.034,.120,.030,[.006,1.385,.136],M.metall,biege(1,.2),[.05,0,.03]);lampe(S,[.006,1.412,.153],.013,L.gruen);lampe(S,[-.042,1.362,.142],.007,L.blink);lampe(S,[.082,1.457,.128],.006,L.gruen);lampe(S,[.097,1.455,.123],.006,L.gruen);
 /* freie Rippen, zur Mitte hin abfallend */for(const [y,w,d,r1] of [[1.335,.146,.106,.0085],[1.300,.139,.102,.008],[1.265,.129,.096,.0075]])for(const s of [-1,1])bogen(y>1.28?S:'spine02',y,w,d,.022,s*150,s*(s>0?16:22),r1,.030);
 for(const [y,w,d] of [[1.222,.132,.098],[1.180,.128,.096]])bogen('spine02',y,w,d,.026,-165,-35,.0068,.022);bogen('spine03',1.150,.129,.097,.028,38,170,.0075,.018,M.metall);
 /* Sehnen und Schläuche am schmalen Bauch */for(const [x0,x1,z,q] of [[-.040,-.030,.118,.0065],[-.014,-.012,.124,.0055],[.022,.016,.124,.007],[.050,.040,.115,.0055]])schlauch('spine03',[[x0,1.315,z+.006],[x0*1.05,1.24,z+.005],[(x0+x1)/2,1.16,z+.004],[x1,1.07,z+.010]],q);
 schlauch('spine03',[[.105,1.36,.095],[.132,1.27,.092],[.124,1.17,.098],[.134,1.07,.080]],.0095);schlauch('spine03',[[-.118,1.30,.070],[-.144,1.20,.088],[-.140,1.10,.092],[-.122,1.03,.098]],.008);
 for(const [y,z] of [[1.33,-.050],[1.28,-.044],[1.23,-.044],[1.18,-.045],[1.13,-.050],[1.08,-.062]])kasten(y>1.28?S:y>1.2?'spine02':y>1.12?'spine03':'spine04',.034,.030,.036,[0,y,z],M.metall);
 kasten(S,.150,.205,.050,[-.012,1.415,-.088],M.panzer,p=>[p[0]*(1+1.2*p[1]),p[1],p[2]]);kasten(S,.045,.15,.035,[.012,1.41,-.120],M.metall);for(const s of [-1,1])schlauch(S,[[s*.045,1.33,-.105],[s*.10,1.40,-.125],[s*.085,1.51,-.085],[s*.098,1.555,-.01],[s*.108,1.505,.07],[s*.085,1.455,.118]],s<0?.0095:.0075);
 bogen('root',1.020,.172,.130,.024,-180,180,.012);bogen('root',.992,.177,.134,.022,-120,150,.008,.02,M.metall);kasten('root',.060,.062,.028,[-.018,1.008,.158],M.metall,biege(3,0),[0,-.1,.04]);lampe('root',[-.018,1.012,.174],.010,L.blink);
 /* Glieder: kurze Schalen auf der Außenseite statt geschlossener Röhren, dazwischen Anzug, Sehnen und Schläuche */
 const schale=(b,A,B,k0,k1,rr,aussen,weit=1.15,m=M.panzer)=>{const u=vk.n(vk.sub(B,A)),h=vk.n(vk.add(aussen,u,-vk.dot(aussen,u))),q=vk.x(u,h),P=[],nI=22,nJ=14,V=[],Ix=[];for(let j=0;j<=nJ;j++)for(let i=0;i<=nI;i++){const t=j/nJ,a=(i/nI*2-1)*weit*(1-.35*Math.pow(Math.abs(t*2-1),3)),rand=Math.max(Math.abs(i/nI*2-1),Math.abs(t*2-1)),f=rr*(1-.10*t)+.007*Math.sqrt(Math.max(0,1-Math.pow(rand,5)))+(j===4||j===10?-.0035:0),c=Math.cos(a)*f,e=Math.sin(a)*f,o=vk.mix(A,B,mix(k0,k1,t));P.push(o[0]+h[0]*c+q[0]*e,o[1]+h[1]*c+q[1]*e,o[2]+h[2]*c+q[2]*e);V.push(i/nI,t)}
  for(let j=0;j<nJ;j++)for(let i=0;i<nI;i++){const x=j*(nI+1)+i,y=x+nI+1;Ix.push(x,x+1,y,x+1,y+1,y)}const N=[];BB.VertexData.ComputeNormals(P,Ix,N);if(N[(nI+1)*7*3+33]*h[0]+N[(nI+1)*7*3+34]*h[1]+N[(nI+1)*7*3+35]*h[2]<0)for(let i=0;i<N.length;i++)N[i]=-N[i];return netz('drschale',P,N,V,Ix,m,{eltern:an(b)})};
 const strang=(b,A,B,k0,k1,ab,h,rr)=>{const u=vk.n(vk.sub(B,A)),g=vk.n(vk.add(h,u,-vk.dot(h,u)));return schlauch(b,[0,.3,.7,1].map((k,i)=>vk.add(vk.mix(A,B,mix(k0,k1,k)),g,ab+(i%3?.010:0))),rr)};
 for(const [s,n] of [['.L',1],['.R',-1]]){const U=O('upperarm01'+s),E=O('lowerarm01'+s),W=O('wrist'+s),H=O('upperleg01'+s),Kn=O('lowerleg01'+s),F=O('foot'+s),A=[n,.35,.1],V=[n*.35,0,1];
  /* Schulter: kleine, gestufte Schalen */for(const [q,x,y] of [[.128,0,.010],[.106,.026,-.022]]){const sch=BB.MeshBuilder.CreateSphere('drschulter',{diameter:1,segments:20,slice:.46},szene);sch.parent=an('upperarm01'+s);sch.scaling.set(q,q*.86,q*1.06);sch.position.set(U[0]+n*(x-.010),U[1]+y,U[2]);sch.rotation.z=-n*(.62+x*9);sch.material=x?M.metall:M.panzer;sch.isPickable=false;sch.receiveShadows=true;BR.alle.push(sch)}
  schale('upperarm01'+s,U,E,.38,.86,.048,A,n<0?1.25:1.0);strang('upperarm01'+s,U,E,.30,.95,.046,[0,-.3,1],.0065);strang('upperarm01'+s,U,E,.34,.98,.045,[-n,.2,-.4],.0055);
  schale('upperleg01'+s,H,Kn,n<0?.26:.40,.80,.080,[n,0,.55],n<0?1.2:.95);strang('upperleg01'+s,H,Kn,.18,.92,.079,[-n*.4,0,1],.0085);strang('upperleg01'+s,H,Kn,.25,.95,.076,[n*.3,0,-1],.0075);
  schale('lowerleg01'+s,Kn,F,.14,.74,.054,V,1.25);strang('lowerleg01'+s,Kn,F,.10,.80,.056,[-n,0,-.3],.0065);huelse('lowerleg01'+s,vk.mix(Kn,F,.80),vk.mix(Kn,F,.90),[[0,.044],[.5,.048],[1,.044]],M.metall);
  const knie=BB.MeshBuilder.CreateSphere('drknie',{diameter:1,segments:14},szene);knie.parent=an('lowerleg01'+s);knie.scaling.set(.074,.096,.052);knie.position.set(Kn[0],Kn[1],Kn[2]+.030);knie.material=M.metall;knie.isPickable=false;BR.alle.push(knie);
  if(n<0){schale('lowerarm01'+s,E,W,.12,.74,.037,[-1,.5,.2],1.35);huelse('lowerarm01'+s,vk.mix(E,W,.80),vk.mix(E,W,.92),[[0,.033],[.5,.036],[1,.032]],M.metall);strang('lowerarm01'+s,E,W,.02,.86,.036,[.3,1,.2],.0065)}
  else{/* Werkzeugarm statt der linken Hand: Hülse, drei Greifer, drehender Kopf */const r=vk.n(vk.sub(W,E)),z=k=>vk.add(W,r,k);
   huelse('lowerarm01'+s,vk.mix(E,W,.30),z(.10),[[0,.036],[.05,.042],[.30,.044],[.31,.037],[.40,.037],[.41,.046],[.70,.045],[.71,.038],[.80,.038],[.81,.044],[1,.040]]);schale('lowerarm01'+s,E,W,.08,.52,.042,[1,.6,0],1.1);
   const t=new BB.TransformNode('drbohrer',szene);t.parent=an('lowerarm01'+s);t.position.set(...z(.10));const q=qk.rahmen([0,0,1],[0,1,0],r,[0,1,0]);t.rotationQuaternion=new BB.Quaternion(...q);const d=DR.bohrer=new BB.TransformNode('drdreh',szene);d.parent=t;
   const R0=(P,rr,m)=>rohr('drwerkzeug',P,rr,m,{eltern:d,seg:10});rohr('drachse',[[0,0,-.01],[0,0,.05],[0,0,.11]],1,M.metall,{eltern:d,seg:16,weich:false,rf:k=>[.026,.022,.007][Math.round(k*2)]});for(let i=0;i<3;i++){const a=i*TAU/3,c=Math.cos(a),e=Math.sin(a);R0([[c*.028,e*.028,-.005],[c*.046,e*.046,.045],[c*.038,e*.038,.095],[c*.013,e*.013,.138]],.0055,M.metall)}
   const g=lampe('lowerarm01'+s,z(.16),.016,L.gruen);g.name='drspitze';strang('lowerarm01'+s,E,W,.0,1.1,.050,[0,1,.2],.0075);strang('lowerarm01'+s,E,W,.1,1.0,.044,[-.4,-1,.2],.006)}}
 /* Laserstrahl und Blendfleck */const st=(n,b)=>{const m=new BB.StandardMaterial(n,szene);m.disableLighting=true;m.emissiveColor=new BB.Color3(1,.05,.02);m.alphaMode=BB.Engine.ALPHA_ADD;m.alpha=b;m.backFaceCulling=false;m.disableDepthWrite=true;return m};
 const s=DR.strahl=BB.MeshBuilder.CreateCylinder('drstrahl',{height:1,diameterTop:.007,diameterBottom:.004,tessellation:8},szene);s.bakeTransformIntoVertices(BB.Matrix.Translation(0,.5,0).multiply(BB.Matrix.RotationX(Math.PI/2)));s.parent=CREW.g;s.material=st('drstrahl',.55);s.rotationQuaternion=new BB.Quaternion();s.isPickable=false;s.alphaIndex=60;
 const t=leinwand(128,128),x=t.getContext(),v=x.createRadialGradient(64,64,0,64,64,64);v.addColorStop(0,'rgba(255,190,170,1)');v.addColorStop(.12,'rgba(255,50,24,.8)');v.addColorStop(.4,'rgba(255,16,8,.18)');v.addColorStop(1,'rgba(255,0,0,0)');x.fillStyle=v;x.fillRect(0,0,128,128);t.update();
 const f=DR.fleck=BB.MeshBuilder.CreatePlane('drfleck',{size:.34},szene);f.parent=CREW.g;f.billboardMode=7;f.isPickable=false;f.alphaIndex=61;const fm=f.material=st('drfleck',1);fm.emissiveTexture=t;fm.opacityTexture=t;fm.emissiveColor=BB.Color3.White();
 return Object.values(DR.teile).flatMap(o=>o.i.getChildMeshes())}
function drohneBauen(dann){if(DR.figur){dann();return}if(DR.laedt)return;DR.laedt=true;const aus=()=>{DR.laedt=false;toast('Der Lift ist gerade gestört. Dafür wird einmal Internet gebraucht.')};
 offizierLaden().then(()=>new Promise((r,f)=>{const i=new Image();i.onload=()=>r(i);i.onerror=f;i.src=OFFIZIER.tex.haut})).then(img=>new Promise((r,f)=>{const a=new BB.Texture(OFFIZIER.tex.auge,szene,false,true,BB.Texture.TRILINEAR_SAMPLINGMODE,()=>r([img,a]),f)})).then(([img,auge])=>{
  const anzug=drohneStoff(),leer=()=>rohTextur(new Uint8Array([20,20,22,255]),1,1,true),N={};for(const k of ['haut','stoff','stofffrei','auge','schuh'])N[k]=OFFIZIER.netze[k];
  const F=figurBauen({...OFFIZIER,netze:N,umformen:drohneSchlank},[.1,.12,.14],{haut:drohneHaut(img),stoff:anzug[0],haar:leer(),auge,wimper:leer(),braue:leer()}),R=F.rig;
  for(const m of [F.mat.stoff,F.mat.stofffrei]){drohneAuftragen(m,anzug);m.sheen.isEnabled=false;m.transparencyMode=0;m.useAlphaFromAlbedoTexture=false}F.mat.haut.albedoColor=new BB.Color3(.80,.88,.90);F.mat.haut.roughness=.42;F.mat.auge.albedoColor=new BB.Color3(.62,.70,.74);
  /* der Werkzeugarm ersetzt die linke Hand */R.klein={};R.name.forEach((n,i)=>{if(n==='wrist.L')R.klein[i]=.02});
  const alt=CREW.rig;CREW.rig=R;rigRechnen();const T=drohneTeile(R);CREW.rig=alt;F.extra=T;for(const m of T)m.setEnabled(false);DR.strahl.setEnabled(false);DR.fleck.setEnabled(false);
  const alle=[...Object.values(F.netze),...T];for(const m of Object.values(F.netze))BR.alle.push(m);CREW.anmelden(alle);
  const los=()=>{DR.figur=F;DR.laedt=false;dann()};Promise.race([Promise.all(alle.map(m=>m.material.forceCompilationAsync(m).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))]).then(los)}).catch(e=>{console.warn(e);aus()})}

/* ---------- Bewegung ---------- */
/* Servo: hält eine Stellung und fährt dann in kurzer Zeit zur nächsten, mit kleinem Nachfedern */
const servo=(P,t,d=.16)=>{let w=P[0][1];for(const [z,x] of P){if(t<z)break;const k=klemm((t-z)/d);w=w+(x-w)*(k<1?k*k*(3-2*k):1+.10*Math.exp(-(t-z-d)*14)*Math.sin((t-z-d)*38))}return w};
const drZiel=()=>[SITZ.jetzt[0]/MASS,SITZ.jetzt[1]/MASS,SITZ.jetzt[2]/MASS],drWinkel=(a,b)=>nahWinkel(a,b);
const DWEG={rein:[pm(LK[0],LK[2]),pm(LP[0],LP[2]),pm((LP[0]+DPLATZ[0])/2,(LP[2]+DPLATZ[1])/2),pm(...DPLATZ)]};DWEG.raus=[...DWEG.rein].reverse();
function drohneWeg(t){const P=DWEG.rein[3],richt=(W,s)=>{const q=bez(W,Math.min(1,s+.02)),r=bez(W,Math.max(0,s-.02));return Math.atan2(q[0]-r[0],q[1]-r[1])},hE=richt(DWEG.rein,.98),hC=drWinkel(hE,DR.blickH),hA=drWinkel(hC,richt(DWEG.raus,.02));
 if(t<DZ.da){const a=klemm((t-DZ.ab)/(DZ.da-DZ.ab)),{s,v}=fahrt(a,.10,.12),h=richt(DWEG.rein,s);return {p:bez(DWEG.rein,s),h:h+(hC-h)*glatt(...DZ.dreh,t),v}}
 if(t<DZ.los)return {p:P,h:t<DZ.dreh2[0]?hE+(hC-hE)*glatt(...DZ.dreh,t):hC+(hA-hC)*glatt(...DZ.dreh2,t),v:0};
 const a=klemm((t-DZ.los)/(DZ.fort-DZ.los)),{s,v}=fahrt(a,.10,.10);return {p:bez(DWEG.raus,s),h:drWinkel(hA,richt(DWEG.raus,s)),v}}
function drohneHaltung(t,uhr){const R=CREW.rig,I=R.idx,O=R.ort,b=bodenPunkt(t),v=b.v,ph=t/TAKT*Math.PI,yq=w=>qk.achse(YACHSE,w),xq=w=>qk.achse([1,0,0],w),zq=w=>qk.achse([0,0,1],w),lok=R.lok=[],F=R.fertig=[];
 /* Becken: schwer, kippt über das Standbein, sackt bei jedem Auftritt kurz ein */const seitl=-Math.sin(ph-.35)*v,stoss=Math.exp(-((t/TAKT)%1+1)%1*7)*v,hoch=beckenHoehe(t)-O[0][1]-.010-.008*stoss,hv=O[I['upperleg01.L']][2],sx=seitl*.030;
 R.q[0]=qk.mul(yq(b.h),qk.mul(zq(seitl*.045),xq(.03+.02*v)));R.x[0]=vk.add([b.p[0]+Math.cos(b.h)*sx,O[0][1]+hoch,b.p[1]-Math.sin(b.h)*sx],qk.rot(yq(b.h),[0,0,HUEFTVOR-(hv-O[0][2])]));
 for(const n of ['spine05','spine04','spine03','spine02','spine01'])lok[I[n]]=qk.mul(xq((.05+.015*stoss)/5),zq(-seitl*.05/5));rigRechnen();
 /* Kopf: hält still und springt dann weiter; ab dem Umwenden auf den Captain gerichtet */const kopf=vk.add(R.x[I.head],[0,.06,0]),d=vk.n(qk.rot(qk.inv(R.q[I.spine01]),vk.sub(drZiel(),kopf))),zx=klemm(Math.atan2(d[0],d[2]),-1.1,1.1),zy=klemm(-Math.asin(klemm(d[1],-1,1)),-.4,.5);
 const zu=servo([[-9,0],[4.5,.55],[5.75,1],[DZ.weg+.5,0]],t,.22),dx=servo([[-9,0],[.9,.30],[1.8,-.22],[2.7,0],[6.0,-.05],[8.9,.10],[9.9,0],[14.4,.25],[15.4,0]],t),dn=servo([[-9,.06],[6.0,.10],[8.8,0],[10.2,.12],[10.6,0]],t),kipp=servo([[-9,0],[5.9,.10],[8.9,-.09],[10.4,0]],t);
 const w=DR.halt?servo([[0,0],[2.5,.10],[4.2,-.06],[6.5,.05],[8,0]],uhr%9):0,gy=zx*zu+dx+w,gx=zy*zu+dn;[['neck01',.2],['neck02',.2],['neck03',.2],['head',.4]].forEach(([n,k])=>lok[I[n]]=qk.mul(yq(gy*k),qk.mul(xq(gx*k),zq(kipp*k))));
 for(const n of ['eye.L','eye.R'])lok[I[n]]=qk.mul(yq((zx*zu*.12)-dx*.3),xq(-dn*.5));
 /* Beine wie in crew.js */for(const [s,n] of [['.L',1],['.R',0]]){const H=I['upperleg01'+s],Kn=I['lowerleg01'+s],A=I['foot'+s],Ze=I['toe2-1'+s];rigRechnen();const hk=vk.sub(O[Kn],O[H]),ka=vk.sub(O[A],O[Kn]),{f,qf,ort:ziel}=knoechel(n,t),a=mix(b.h,f.h,.6),q=gelenk2(R.x[H],ziel,vk.len(hk),vk.len(ka),[Math.sin(a),.05,Math.cos(a)],.022);
  R.q[H]=qk.rahmen(hk,[0,0,1],vk.sub(q.m,R.x[H]),q.p);F[H]=1;R.q[Kn]=qk.rahmen(ka,[0,0,1],vk.sub(q.z,q.m),q.p);F[Kn]=1;R.q[A]=qf;F[A]=1;lok[Ze]=xq(-Math.max(0,f.nick)*.6)}
 rigRechnen();
 /* Arme: starr am Rumpf; der Werkzeugarm hebt sich beim Abtasten in Stufen */const br=R.q[I.spine01],arm=(s,ziel,pol)=>{const U=I['upperarm01'+s],E=I['lowerarm01'+s],ue=vk.sub(O[E],O[U]),eh=vk.sub(O[I['wrist'+s]],O[E]),r=vk.n(ue),p0=vk.n(vk.add(eh,r,-vk.dot(eh,r)).map(q=>-q)),q=gelenk2(R.x[U],vk.add(R.x[U],qk.rot(br,ziel)),vk.len(ue),vk.len(eh),qk.rot(br,pol)),r2=vk.n(eh);
  R.q[U]=qk.rahmen(ue,p0,vk.sub(q.m,R.x[U]),q.p);R.q[E]=qk.rahmen(eh,vk.add(p0,r2,-vk.dot(p0,r2)),vk.sub(q.z,q.m),q.p);F[U]=F[E]=1};
 const heb=servo([[-9,0],[5.9,.45],[6.5,1],[8.9,.55],[DZ.weg,0]],t,.28),wo=Math.sin(ph)*.02*v;arm('.R',[-.075,-.475,.12+wo],[-.5,0,-1]);arm('.L',vk.mix([.085,-.36,.26-wo],[.02,-.13,.44],heb),[.75,-.5,-.6]);
 for(let i=2;i<=5;i++)for(let j=1;j<=3;j++){const a=I['finger'+i+'-'+j+'.R'],n=j<3?vk.sub(O[I['finger'+i+'-'+(j+1)+'.R']],O[a]):null;if(n){const q=vk.n(vk.sub(O[I['finger5-1.R']],O[I['finger2-1.R']]));lok[a]=qk.achse(q,j===1?-.25:-.45)}}
 rigRechnen();knochenGeben();
 for(const o of Object.values(DR.teile)){o.k.position.set(...R.x[o.b]);o.k.rotationQuaternion.set(...R.q[o.b])}
 /* Gesicht: Maske. Halb gesenkte Lider, alle sieben Sekunden ein langsamer Lidschlag */const l=Math.exp(-Math.pow(((uhr+3)%7-3.5)/.16,2));CREW.morph.zu.forEach(m=>m.influence=.16+.8*l);/* unter 0: die Mundwinkel sinken */CREW.morph.lach.forEach(m=>m.influence=-.45);CREW.morph.brau.forEach(m=>m.influence=0);
 /* Laser: immer ein Glimmen, beim Abtasten der Strahl; fährt zweimal über den Captain */const an=glatt(DZ.scan[0],DZ.scan[0]+.15,t)*(1-glatt(DZ.scan[1]-.15,DZ.scan[1],t)),a=(t-DZ.scan[0])/(DZ.scan[1]-DZ.scan[0]),schw=Math.cos(klemm(a)*TAU*1.0)*.30,q=R.q[I.head],o=vk.add(R.x[I.head],qk.rot(q,vk.sub([-.0366,1.723,.206],O[I.head]))),zc=vk.sub(drZiel(),o),hc=Math.atan2(zc[0],zc[2])+schw,nc=-Math.asin(klemm(zc[1]/vk.len(zc),-1,1))+.05+.05*Math.sin(klemm(a)*TAU*2);
 DR.strahl.setEnabled(an>.01);DR.strahl.position.set(...o);const sq=qk.mul(yq(hc),xq(nc));DR.strahl.rotationQuaternion.set(...sq);DR.strahl.scaling.set(1,1,vk.len(zc)*1.25);DR.strahl.material.alpha=.55*an*(.85+.15*Math.sin(uhr*70));
 const vorn=Math.max(0,vk.dot(qk.rot(q,[0,0,1]),vk.n(zc)));DR.fleck.setEnabled(vorn>.05);DR.fleck.position.set(...vk.add(o,qk.rot(q,[0,0,.012])));DR.fleck.material.alpha=klemm(Math.pow(vorn,4)*(.38+.05*Math.sin(uhr*9)+an*.5*Math.exp(-Math.pow(schw/.10,2))));DR.fleck.scaling.setAll(.7+.9*an*Math.exp(-Math.pow(schw/.12,2)));
 DR.licht.blink.albedoColor=DR.licht.blink.basis.scale((uhr%1.1)<.16?3:.25);DR.licht.gruen.albedoColor=DR.licht.gruen.basis.scale(1.6+.8*Math.sin(uhr*2.4));DR.bohrer.rotation.z=servo([[-9,0],[6.6,4.2],[7.3,8.4],[8.0,12.6],[10,14.7]],t,.5);
 $('drscan').style.opacity=an?Math.min(1,.15+.85*Math.exp(-Math.pow(schw/.2,2))):0;$('drscan').style.transform='translateX('+(50-schw/.30*70)+'vw)'}

/* ---------- Licht und Ton ---------- */
const DLICHT={warm:[...LICHT.warm],decke:[...LICHT.decke]};
function drohneLicht(g){DR.gruen=g;const w=[.10,.85,.34],d=[.34,.78,.46];LICHT.warm=DLICHT.warm.map((x,i)=>mix(x,w[i]*.75,g*.62));LICHT.decke=DLICHT.decke.map((x,i)=>mix(x,d[i]*.72,g*.55))}
function drohneTon(art){if(!spiel().ton)return;ton('');if(!AC)return;try{const t=AC.currentTime+.01,k=(typ,f0,f1,d,l,ab=0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=typ;o.frequency.setValueAtTime(f0,t+ab);o.frequency.exponentialRampToValueAtTime(f1,t+ab+d);g.gain.setValueAtTime(0,t+ab);g.gain.linearRampToValueAtTime(l,t+ab+.015);g.gain.exponentialRampToValueAtTime(.0008,t+ab+d);o.connect(g).connect(AC.destination);o.start(t+ab);o.stop(t+ab+d+.02)};
  if(art==='tritt'){k('sine',95,38,.22,.26);k('square',310,190,.05,.018,.02)}else if(art==='servo')k('sawtooth',240,420,.16,.018);else if(art==='laser'){k('sine',1900,1250,1.2,.022);k('sine',1250,1900,1.3,.022,1.25)}else if(art==='stimme')for(const f of [82,83.4,123,164.6])k('sawtooth',f,f*.94,1.5,.035)}catch(_){}}

/* ---------- Ablauf ---------- */
function drohneRufen(){if(CREW.an||HA.an||unterwegs()||LR.runde||!$('dlg').hidden)return;if(!aufBruecke()){toast('Der Besuch kommt auf die Brücke.');return}if(!crewBauen()){toast('Einen Moment, der Lift ist noch unterwegs.');return}
 if(!DR.figur){if(!DR.laedt)toast('Unbekanntes Signal im Turbolift');drohneBauen(drohneRufen);return}
 Object.assign(CREW,DR.figur);CREW.wer=4;CREW.weg=drohneWeg;CREW.zuSitz=SITZ.an;[TAKT,HUB]=[.86,2.1];CREW.an=true;CREW.schwenk=true;CREW.blick0={x:K.blick.x,y:K.blick.y};DR.t=DZ.start;DR.letzt=performance.now();DR.halt=false;DR.q=null;DR.phase='';DR.wort='';DR.pause=0;DR.tritt=-1;DR.blickH=Math.atan2(SITZ.jetzt[0]-DPLATZ[0],SITZ.jetzt[2]-DPLATZ[1]);
 crewZeigen(true);BR.schatten.getShadowMap().refreshRate=1;liftTuer(true);drohneTon('stimme')}
/* eigene Fragen (drohnenfragen.js): jede erst einmal, dann von vorn; jede vierte ist ein Witz. Stand in spiel().besuch, der Lernstand der Fächer bleibt unberührt */
function drohneFrage(){const S=spiel(),B=S.besuch||(S.besuch={n:0,da:[]}),witz=B.n%4===3,art=q=>(q[0][0]==='X')===witz;let L=DFRAGEN.filter(q=>art(q)&&!B.da.includes(q[0]));if(!L.length){B.da=B.da.filter(k=>(k[0]==='X')!==witz);L=DFRAGEN.filter(q=>art(q)&&q[0]!==B.letzt)}const [id,f,a,x,y,z,e]=L[Math.random()*L.length|0];return {id,f,a,x:[x,y,z],e}}
function drohneSchritt(jetzt){const dt=Math.min(.25,(jetzt-DR.letzt)/1000);DR.letzt=jetzt;if(K.modus!=='bruecke'||LR.runde||HA.an||unterwegs()){crewEnde();return}
 if(CREW.fest!=null)DR.t=CREW.fest;else{const alt=DR.t;DR.t+=dt;if(alt<=DZ.halt&&DR.t>=DZ.halt&&DR.q&&(!DR.wort||DR.pause>0)){DR.t=DZ.halt;DR.halt=true;if(DR.wort)DR.pause-=dt;else{if($('dlg').hidden)DR.warteT+=dt;if(DR.warteT>DZ.geduld)drohneAntwort(-1)}}else DR.halt=false;
  for(const [z,a] of [[4.5,'servo'],[5.9,'servo'],[DZ.scan[0],'laser'],[DZ.weg,'servo']])if(alt<z&&DR.t>=z)drohneTon(a);
  /* Auftritt: neuer Schritt beginnt */const n=Math.floor(DR.t/TAKT);if(n!==DR.tritt){DR.tritt=n;const v=bodenPunkt(DR.t).v;if(v>.3)drohneTon('tritt')}}
 const t=DR.t;if(t>DZ.schluss){crewEnde();return}
 if(t>=5.8&&!DR.phase){DR.phase='gruss';DR.warteT=0;DR.q=drohneFrage();drohneSagt(DTEXT.gruss[(spiel().besuch.n||0)%3]);drohneTon('stimme')}
 if(t>=8.9&&DR.phase==='gruss'){DR.phase='frage';drohneFragt()}
 if(t>=DZ.weg+.9&&DR.phase!=='fort'){DR.phase='fort';$('dro').hidden=true}
 liftTuer(t<2.4||t>DZ.los+.7&&t<DZ.fort-.3);drohneHaltung(t,jetzt/1000);drohneLicht(glatt(-.8,1.2,t)*(1-glatt(DZ.fort-1.2,DZ.schluss,t)));
 if(zieh)CREW.schwenk=false;if(CREW.schwenk){/* Blick folgt dem Kopf der Figur */const k=glatt(-1,.2,t)*(1-glatt(DZ.fort-.2,DZ.schluss-.05,t)),p=CREW.rig.x[CREW.rig.idx.head],a=SITZ.jetzt,x=Math.atan2(a[0]-p[0]*MASS,a[2]-p[2]*MASS),l=Math.hypot(p[0]*MASS-a[0],p[2]*MASS-a[2]),y=Math.atan2(p[1]*MASS-.75-a[1],l)-(DR.halt?.10:0);/* iPhone quer: Fragefeld rechts, die Figur rückt links daneben */DR.seite=mix(DR.seite||0,FLACH.matches&&!$('dro').hidden?.27:0,CREW.fest!=null?1:1-Math.exp(-dt*3));K.blick.x=mix(CREW.blick0.x,x-DR.seite,k);K.blick.y=mix(CREW.blick0.y,y,k)}}
function drohneSagt(s){$('dro').hidden=false;$('drot').textContent=s;$('droa').innerHTML='';$('dro').classList.remove('fragt')}
function drohneFragt(){const q=DR.q;DR.opt=mischen([q.a,...q.x.slice(0,3)]);$('dro').classList.add('fragt');$('drot').textContent=q.f;$('droa').innerHTML=DR.opt.map((o,i)=>'<button data-i="'+i+'"><span class="k">'+(i+1)+'</span><span class="t">'+esc(o)+'</span></button>').join('');$('droa').querySelectorAll('button').forEach(b=>b.onclick=()=>drohneAntwort(+b.dataset.i))}
/* i = -1: keine Antwort (Esc oder zu lange gewartet), zählt nicht */
function drohneAntwort(i){if(DR.wort||DR.phase!=='frage'||!DR.q)return;const q=DR.q;if(i<0){DR.wort='zu';drohneSagt(DTEXT.zu)}else{const ok=DR.opt[i]===q.a;DR.wort=ok?'richtig':'falsch';const B=spiel().besuch;B.n++;B.letzt=q.id;if(!B.da.includes(q.id))B.da.push(q.id);if(ok)punkte(15);erfolgePruefen();speichern();ton(ok?'ok':'nok');drohneSagt(ok?DTEXT.richtig+' +15 XP':DTEXT.falsch);$('droa').innerHTML='<div class="drl">'+(ok?'':'Richtig ist: <b>'+esc(q.a)+'</b>')+'<div class="dre">'+esc(q.e)+'</div></div>';feldMalen()}
 /* Zeit zum Lesen, bevor er geht */DR.pause=DR.wort==='zu'?.6:DR.wort==='falsch'?3+q.e.length/24:1.6+q.e.length/24}
function drohneEnde(){drohneLicht(0);$('dro').hidden=true;$('drscan').style.opacity=0;CREW.weg=null;DR.halt=false;DR.strahl.setEnabled(false);DR.fleck.setEnabled(false)}
addEventListener('keydown',e=>{/* solange der Besucher da ist, gehören Zahlen, Enter und Esc ihm */if(!CREW.an||CREW.wer!==4||!$('dlg').hidden||e.ctrlKey||e.altKey||e.metaKey)return;const z=+e.key;if(z>=1&&z<=9||/^(Escape|Enter|ArrowLeft|ArrowRight)$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();if(DR.phase==='frage'&&!DR.wort&&DR.q){if(e.key==='Escape')drohneAntwort(-1);else if(z<=DR.opt.length&&z>0)drohneAntwort(z-1)}}},true);
