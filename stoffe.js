/* LearningSpace – Oberflächen des Cockpits (Holz, Stein, Leder …), vollständig gerechnet. Läuft in Hintergrund-Threads und beginnt, bevor Babylon.js geladen ist; das spart beim Start mehrere Sekunden. */
'use strict';
const STOFFKERN=function(){
const klemm=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
function zufall(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const RAUSCH=(()=>{const r=zufall(11),a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=r();return a})();
/* kachelbares Wertrauschen: px/py = Anzahl Zellen je Kachel */
function rausch(x,y,px,py,k=0){const X=Math.floor(x),Y=Math.floor(y);let u=x-X,w=y-Y;u=u*u*(3-2*u);w=w*w*(3-2*w);
 const a=((X%px)+px)%px,b=(a+1)%px,c=((Y%py)+py)%py,d=(c+1)%py,h=(i,j)=>RAUSCH[(i*37+j*4099+k*977)&65535];
 return (h(a,c)*(1-u)+h(b,c)*u)*(1-w)+(h(a,d)*(1-u)+h(b,d)*u)*w}
function wolke(x,y,px,py,okt=5,k=0){let s=0,a=.5,n=0;for(let i=0;i<okt;i++){s+=a*rausch(x*px,y*py,px,py,k+i);n+=a;a*=.5;px*=2;py*=2}return s/n}
/* f(u,v) → [r,g,b (0–255), Höhe 0–1, Rauheit 0–1, Metall 0–1]; liefert Farbe, Normale, ORM */
function stoff(n,f,tiefe){const F=new Uint8Array(n*n*4),N=new Uint8Array(n*n*4),O=new Uint8Array(n*n*4),H=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=f(i/n,j/n),o=(j*n+i)*4;F[o]=klemm(q[0],0,255);F[o+1]=klemm(q[1],0,255);F[o+2]=klemm(q[2],0,255);F[o+3]=255;H[j*n+i]=q[3];O[o]=255;O[o+1]=klemm(q[4])*255;O[o+2]=klemm(q[5]||0)*255;O[o+3]=255}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const l=H[j*n+(i+n-1)%n],r=H[j*n+(i+1)%n],u=H[((j+n-1)%n)*n+i],d=H[((j+1)%n)*n+i];let x=(l-r)*tiefe,y=(u-d)*tiefe,z=1;const q=1/Math.hypot(x,y,z),o=(j*n+i)*4;N[o]=(x*q*.5+.5)*255;N[o+1]=(y*q*.5+.5)*255;N[o+2]=(z*q*.5+.5)*255;N[o+3]=255}
 return {n,F,N,O}}
const mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const STOFFE={
 nuss(){return stoff(1024,(u,v)=>{/* Nussbaum, Maserung entlang v, 4 Dielen */
  const p=Math.floor(u*4),lu=u*4-p,off=RAUSCH[p*91+7],w=wolke(u+off,v,4,2,4,3);
  const jahr=Math.sin((lu*7+w*9+off*20)*3.1),fein=wolke(u,v,160,5,2,9),pore=wolke(u,v,256,14,1,21);
  let t=.42+.24*jahr+.5*(fein-.5)+(off-.5)*.3;let c=mix3([66,37,20],[172,110,66],klemm(t));const po=pore>.8?.72:1,fuge=Math.min(lu,1-lu)<.006?.25:1;
  return [c[0]*po*fuge,c[1]*po*fuge,c[2]*po*fuge,(fuge<1?0:.75)+.12*fein-(pore>.8?.1:0),.38+.2*fein+(pore>.8?.2:0),0]},3)},
 furnier(){return stoff(1024,(u,v)=>{/* feines, ruhiges Furnier: schmale Fasern entlang v, sanfte Fladerung */
  const w=wolke(u,v,3,2,4,6),b=wolke(u+w*.05,v,46,2,3,13),f=wolke(u+w*.02,v,230,5,2,25),p=wolke(u,v,256,24,1,41);let t=.40+.42*(b-.5)+.34*(f-.5)+.34*(w-.5);const c=mix3([92,54,31],[150,96,58],klemm(t)),q=p>.84?.90:1;
  return [c[0]*q,c[1]*q,c[2]*q,.6+.10*f,.36+.14*f,0]},1.2)},
 stein(){return stoff(1024,(u,v)=>{/* dunkler, polierter Basalt mit feinen Adern */
  const w=wolke(u,v,5,5,6,2),a=Math.abs(wolke(u,v,4,4,6,31)-.5),ader=Math.pow(klemm(1-a*22),3)*wolke(u,v,6,6,3,17),korn=wolke(u,v,220,220,1,5),gl=korn>.86?1:0;
  const g=30+34*(w-.35)+12*(korn-.5),c=[g+ader*62+gl*26,g*1.03+ader*56+gl*26,g*1.1+ader*48+gl*30];return [...c,.5+.06*w,.2+.22*w+gl*.1,0]},.8)},
 leder(){const r=zufall(5),P=[];const Z=26;for(let i=0;i<Z*Z;i++)P.push([r(),r()]);
  return stoff(512,(u,v)=>{const x=u*Z,y=v*Z,X=Math.floor(x),Y=Math.floor(y);let d1=9,d2=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=P[((Y+j+Z)%Z)*Z+(X+i+Z)%Z],d=Math.hypot(X+i+q[0]-x,Y+j+q[1]-y);if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
   const k=klemm((d2-d1)*2.6),w=wolke(u,v,4,4,4,8),h=Math.sqrt(k);const s=.62+.38*h+.35*(w-.5);return [255*s,255*s,255*s,h*.8+w*.3,.42+.2*(1-h)+.16*w,0]},2.2)},
 metall(){return stoff(512,(u,v)=>{const s=wolke(u,v,2,200,2,4),w=wolke(u,v,4,4,4,12),g=205+30*(s-.5)+18*(w-.5);return [g,g,g*1.01,s*.5,.3+.22*s+.1*w,1]},.9)},
 putz(){return stoff(512,(u,v)=>{const a=Math.sin(u*TAU*64)*Math.sin(v*TAU*64)*.5+.5,w=wolke(u,v,6,6,5,14),k=wolke(u,v,128,128,1,3),g=196+26*(w-.5)+20*(a-.5)+14*(k-.5);return [g*1.01,g,g*.97,a*.6+k*.4,.86,0]},1.6)},
 filz(){return stoff(512,(u,v)=>{const a=wolke(u,v,90,24,2,6),b=wolke(u,v,24,90,2,16),w=wolke(u,v,5,5,4,1),g=150+80*(a-.5)+80*(b-.5)+40*(w-.5);return [g,g,g*1.04,(a+b)/2,.93,0]},2.2)},
 karbon(){return stoff(256,(u,v)=>{const x=u*16,y=v*16,X=Math.floor(x),Y=Math.floor(y),q=((X+Y)%4+4)%4<2,t=q?x-X:y-Y,h=Math.sin(t*Math.PI),g=q?52:34;return [g+14*h,g+14*h,g+17*h,h,.32+.12*(1-h),.35]},1.1)}
};
return n=>STOFFE[n]()};
/* längste zuerst; ohne Hintergrund-Thread rechnet stoffDaten() im Haupt-Thread */
const STOFFLADER=(()=>{const namen=['stein','furnier','nuss','leder','putz','filz','metall','karbon'].filter(n=>n!=='karbon'),fertig={},auf={},zu={};let hier=null;
 const selbst=n=>{hier=hier||STOFFKERN();if(!fertig[n]){fertig[n]=1;auf[n](hier(n))}};
 for(const n of namen)zu[n]=new Promise(r=>auf[n]=r);
 try{const url=URL.createObjectURL(new Blob(['const k=('+STOFFKERN+')();onmessage=e=>{const d=k(e.data);d.name=e.data;postMessage(d,[d.F.buffer,d.N.buffer,d.O.buffer])}'],{type:'text/javascript'})),offen=[...namen],z=Math.max(2,Math.min(namen.length,(navigator.hardwareConcurrency||4)-1));
  for(let i=0;i<z;i++){const w=new Worker(url);let jetzt=null;const los=()=>{jetzt=offen.shift();if(jetzt)w.postMessage(jetzt);else w.terminate()};
   w.onmessage=e=>{const n=e.data.name;if(!fertig[n]){fertig[n]=1;auf[n](e.data)}los()};w.onerror=()=>{w.terminate();if(jetzt)selbst(jetzt);while(offen.length)selbst(offen.shift())};los()}
 }catch(_){setTimeout(()=>namen.forEach(selbst))}
 return zu})();
