/* LearningSpace – Sternbilder am Himmel (Taste H, Einstellungen): feine Linien, dahinter Figuren, Namen von Sternen und Sternbildern.
   Daten in sternbilder.js, werden erst beim ersten Einschalten geladen. Alles nur Licht (addierend) hinter Schiff und Planet; in der Runde und im Warp ausgeblendet.
   HB.wahl: 0 aus, 1 Linien und Namen, 2 dazu die Figuren.
   Himmelsansicht (HA, Knopf „Himmel“, Umschalt+H): freier Blick in alle Richtungen ohne Schiff und Planet, Norden oben, eigene Auswahl.
   Jeder Start zeigt den Himmel ohne Einblendungen (Wunsch des Nutzers); die Auswahl gilt nur, bis die App geschlossen wird. */
'use strict';
const HB={wahl:0,namen:true,v:0,f:0,n:0,da:false,laedt:false,
 LINIE:[.36,.56,.86],FIGUR:[.52,.62,.80],BILD:[.95,.66,.36],STERN:[.70,.80,.95]};
/* Himmelsansicht: Blick in Rektaszension/Deklination (Grad), fov senkrecht in Grad */
const HA={an:false,wahl:0,namen:false,vorher:'bruecke',ra:84,de:4,fov:55,soll:{ra:84,de:4,fov:55},nr:-1,fest:-1,heiss:-1,hv:0,min:10,max:75,wechsel:false};
const hbJetzt=()=>HA.an?HA:HB;
const HB_DREH='uniform vec2 dreh;uniform mat4 view;uniform mat4 projection;vec4 ab(vec3 q){vec4 p=projection*vec4(mat3(view)*vec3(q.x*dreh.x+q.z*dreh.y,q.y,-q.x*dreh.y+q.z*dreh.x),1.);p.z=p.w*.99999;return p;}';
/* Linien: Band mit fester Breite in Bildpunkten, Richtung aus der Ableitung im Bild */
S3.hbLinieVertexShader='precision highp float;attribute vec3 position;attribute vec3 weiter;attribute float seite;attribute float nr;'+HB_DREH+'uniform vec2 bild;uniform float breit;uniform vec2 vor;varying float vS;varying float vH;void main(){vH=1.+(abs(nr-vor.x)<.5?vor.y*1.1:0.);vec4 p=ab(position),t=ab(weiter);vec2 r=(t.xy*p.w-p.xy*t.w)*bild;r/=max(length(r),1e-6);p.xy+=vec2(-r.y,r.x)*seite*(breit*.5+1.)*2./bild*p.w;vS=seite*(breit*.5+1.);gl_Position=p;}';
S3.hbLinieFragmentShader='precision highp float;varying float vS;varying float vH;uniform float breit;uniform float hell;uniform vec3 farbe;void main(){float a=clamp(breit*.5+.5-abs(vS),0.,1.);gl_FragColor=vec4(pow(farbe,vec3(2.2))*a*hell*vH,1.);}';
/* Figuren: ein Viereck je Bild, Helligkeit = Grauwert */
S3.hbFigurVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;attribute float nr;'+HB_DREH+'uniform vec2 vor;varying vec2 vU;varying float vH;void main(){vU=uv;vH=1.+(abs(nr-vor.x)<.5?vor.y*1.2:0.);gl_Position=ab(position);}';
S3.hbFigurFragmentShader='precision highp float;varying vec2 vU;varying float vH;uniform sampler2D bild;uniform float hell;uniform vec3 farbe;void main(){float g=max(texture2D(bild,vU).r-.02,0.);gl_FragColor=vec4(pow(farbe,vec3(2.2))*pow(g,1.35)*hell*vH,1.);}';
/* Namen: feste Größe am Bildschirm; „grenze“ blendet schwächere Sterne erst beim Heranzoomen ein */
S3.hbNameVertexShader='precision highp float;attribute vec3 position;attribute vec2 weg;attribute vec2 uv;attribute float mag;'+HB_DREH+'uniform vec2 bild;uniform float gr;uniform float grenze;varying vec2 vU;varying float vA;void main(){vU=uv;vA=clamp((grenze-mag)*3.,0.,1.);vec4 p=ab(position);p.xy=((floor((p.xy/max(p.w,1e-6)*.5+.5)*bild)+floor(weg*gr+.5))/bild*2.-1.)*p.w;if(vA<=0.||p.w<=0.)p=vec4(2.,2.,2.,1.);gl_Position=p;}';
S3.hbNameFragmentShader='precision highp float;varying vec2 vU;varying float vA;uniform sampler2D tafel;uniform float hell;uniform vec3 bildF;uniform vec3 sternF;void main(){vec4 t=texture2D(tafel,vU);gl_FragColor=vec4((pow(bildF,vec3(2.2))*t.r+pow(sternF,vec3(2.2))*t.g)*vA*hell,1.);}';
function hbNetz(name,shader,daten,I,uni,sam=[]){const m=new BB.Mesh(name,szene);for(const [k,[d,n]] of Object.entries(daten))m.setVerticesData(k,new Float32Array(d),false,n);m.setIndices(I);
 const t=new BB.ShaderMaterial(name,szene,shader,{attributes:Object.keys(daten),uniforms:['view','projection','dreh','hell',...uni],samplers:sam,needAlphaBlending:true});
 t.alphaMode=BB.Engine.ALPHA_ONEONE;t.disableDepthWrite=true;t.backFaceCulling=false;t.setFloat('hell',0);t.setVector2('dreh',HIMMEL.dreh||new BB.Vector2(1,0));
 m.material=t;m.alwaysSelectAsActiveMesh=true;m.isPickable=false;m.alphaIndex=0;m.setEnabled(false);return {m,t}}
const hbFarbe=(t,n,c)=>t.setVector3(n,v3(...c));
function hbBauen(){const D=STERNBILDER,ecken=(I,n)=>{for(let i=0;i<n;i++)I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);return I};
 {const P=[],W=[],S=[],R=[],I=[],L=D.linien;let n=0;
  for(const [ra,de,rb,db,nr] of L){const a=v3(...zuRaum(aeq(ra,de))),b=v3(...zuRaum(aeq(rb,db))),w=Math.acos(klemm(BB.Vector3.Dot(a,b),-1,1)),q=BB.Vector3.Cross(a,b).normalize(),auf=x=>a.scale(Math.cos(x)).add(BB.Vector3.Cross(q,a).scale(Math.sin(x)));
   /* kurz vor den Sternen enden, lange Strecken teilen */
   const l=Math.min(rad(.75),w*.18),k=Math.max(1,Math.ceil((w-2*l)/rad(5)));
   for(let i=0;i<=k;i++){const x=l+(w-2*l)*i/k,p=auf(x),z=auf(x+.01);for(const s of [-1,1]){P.push(p.x,p.y,p.z);W.push(z.x,z.y,z.z);S.push(s);R.push(nr)}if(i<k)I.push(n,n+1,n+2,n+1,n+3,n+2);n+=2}}
  HB.linien=hbNetz('hbLinien','hbLinie',{position:[P,3],weiter:[W,3],seite:[S,1],nr:[R,1]},I,['bild','breit','farbe','vor']);hbFarbe(HB.linien.t,'farbe',HB.LINIE)}
 {const P=[],U=[],R=[];for(const [x,y,s,...e] of D.figuren){for(let i=0;i<4;i++)R.push(e[12]);for(let i=0;i<4;i++)P.push(...zuRaum(v3(e[i*3],e[i*3+1],e[i*3+2])));const a=x/D.breit,b=(x+s)/D.breit,c=y/D.hoch,d=(y+s)/D.hoch;U.push(a,c,b,c,b,d,a,d)}
  HB.figuren=hbNetz('hbFiguren','hbFigur',{position:[P,3],uv:[U,2],nr:[R,1]},ecken([],D.figuren.length),['farbe','vor'],['bild']);hbFarbe(HB.figuren.t,'farbe',HB.FIGUR);
  HB.bild=new BB.Texture(D.bild,szene,{noMipmap:false,invertY:false,samplingMode:BB.Texture.TRILINEAR_SAMPLINGMODE,format:BB.Constants.TEXTUREFORMAT_R});HB.bild.wrapU=HB.bild.wrapV=BB.Texture.CLAMP_ADDRESSMODE;HB.bild.anisotropicFilteringLevel=4;HB.figuren.t.setTexture('bild',HB.bild)}
 /* Namen einmal auf eine Tafel schreiben: rot = Sternbild, grün = Stern */
 {const B=2048,H=1024,Z=40,c=document.createElement('canvas');c.width=B;c.height=H;const x=c.getContext('2d'),P=[],W=[],U=[],M=[];x.fillStyle='#000';x.fillRect(0,0,B,H);x.textBaseline='middle';let X=4,Y=0;
  const dazu=(t,ra,de,mag,gross)=>{x.font=(gross?'400 25':'400 23')+'px Antonio, "Arial Narrow", sans-serif';x.letterSpacing=gross?'5px':'1.2px';const b=Math.ceil(x.measureText(t).width)+4;if(X+b+6>B){X=4;Y+=Z}
   x.fillStyle=gross?'#f00':'#0f0';x.fillText(t,X+2,Y+Z/2);const p=zuRaum(aeq(ra,de)),l=gross?-b/4:7,h=gross?0:-7;   /* Tafel doppelt so fein wie die Anzeige */
   for(const [i,j] of [[0,1],[1,1],[1,0],[0,0]]){P.push(...p);W.push(l+i*b/2,h+(j-.5)*Z/2);U.push((X+i*b)/B,(Y+(1-j)*Z)/H);M.push(mag)}X+=b+6};
  for(const [t,,,,,ra,de] of D.bilder)dazu(t.toUpperCase(),ra,de,-9,true);for(const [t,ra,de,mag] of D.namen)dazu(t,ra,de,mag,false);if(Y+Z>H)console.error('Namenstafel zu klein');
  const T=new BB.DynamicTexture('hbNamen',c,szene,true,BB.Texture.TRILINEAR_SAMPLINGMODE);T.update(false);T.wrapU=T.wrapV=BB.Texture.CLAMP_ADDRESSMODE;
  HB.schrift=hbNetz('hbNamen','hbName',{position:[P,3],weg:[W,2],uv:[U,2],mag:[M,1]},ecken([],M.length/4),['bild','gr','grenze','bildF','sternF'],['tafel']);HB.schrift.t.setTexture('tafel',T);HB.tafel=T;hbFarbe(HB.schrift.t,'bildF',HB.BILD);hbFarbe(HB.schrift.t,'sternF',HB.STERN)}
 STERNBILDER.bild=null;HB.da=true;if(HA.an)haLeiste()}
function hbLaden(){if(HB.da||HB.laedt)return;HB.laedt=true;const s=document.createElement('script');s.src='sternbilder.js';s.onload=()=>{HB.laedt=false;hbBauen();hbWach()};s.onerror=()=>{HB.laedt=false;s.remove();hbJetzt().wahl=0;toast('Die Sternbilder sind gerade nicht erreichbar.',true)};document.head.appendChild(s)}
/* für das Überblenden kurz mit voller Bildrate zeichnen */
function hbWach(){TAKTE.wach=Math.max(TAKTE.wach||0,performance.now()+1500)}
function himmelWahl(w,namen=hbJetzt().namen){const q=hbJetzt();q.wahl=w;q.namen=namen;if(HA.an)haLeiste();hbWach()}
function himmelUm(){const w=SF.an?(HA.wahl?0:1):(hbJetzt().wahl+1)%3;himmelWahl(w,HA.an?w>0:HB.namen);if(!HA.an)toast(['Sternbilder aus','Sternbilder: Linien','Sternbilder: Figuren'][HB.wahl])}
/* je Bild (welt.js): frei = weder Runde noch Warp */
function himmelSchritt(dt,frei){const W=hbJetzt();if((W.wahl||HA.an)&&!HB.da&&tHoch)hbLaden();if(!HB.da)return;
 const zu=(k,z)=>HB[k]=klemm(HB[k]+(z?dt:-dt)/(z?.9:.4)),g=x=>glatt(0,1,x),v=g(zu('v',frei&&W.wahl>0)),f=g(zu('f',frei&&W.wahl>1&&!SF.an)),n=g(zu('n',frei&&W.namen&&(W.wahl>0||HA.an)));
 const b=maschine.getRenderWidth(),h=maschine.getRenderHeight(),px=h/Math.max(1,$('c').clientHeight),bild=new BB.Vector2(b,h);
 const setz=(q,a)=>{const an=a>0;if(q.m.isEnabled(false)!==an)q.m.setEnabled(an);if(an)q.t.setFloat('hell',a)};
 {const z=HA.an?(HA.nr>=0?HA.nr:HA.fest):-1;if(z!==HA.heiss){HA.hv=Math.max(0,HA.hv-dt*6);if(HA.hv===0)HA.heiss=z}else HA.hv=klemm(HA.hv+(z>=0?dt*4:0));const q=new BB.Vector2(HA.heiss,glatt(0,1,HA.hv));HB.linien.t.setVector2('vor',q);HB.figuren.t.setVector2('vor',q)}
 setz(HB.linien,SF.an?0:v*.62);setz(HB.figuren,f*HB.bild.isReady()*.28);setz(HB.schrift,SF.an?0:n);
 HB.linien.t.setVector2('bild',bild);HB.linien.t.setFloat('breit',Math.max(1,1.15*px));
 HB.schrift.t.setVector2('bild',bild);HB.schrift.t.setFloat('gr',px*klemm($('c').clientHeight/800,.8,1.25));HB.schrift.t.setFloat('grenze',2.4+klemm((rad(48)-kam.fov)/rad(22))*1.6);
 flugSchritt(dt,v,n,bild,px)}
/* ---------- Himmelsansicht ---------- */
const haWinkel=d=>((d+180)%360+360)%360-180;
/* Wechsel hinter einer kurzen Schwarzblende */
function himmelAnsicht(an=!HA.an){if(an===HA.an||HA.wechsel||!tHoch||LR.runde||unterwegs()||CREW.an||!WELT.vorn||!$('dlg').hidden)return;HA.wechsel=true;const c=$('c');c.style.transition='opacity .22s';c.style.opacity=0;hbWach();ton('piep');
 setTimeout(()=>{if(!an)flugWeg();HA.an=an;HA.nr=HA.fest=-1;WELT.heiss=null;WELT.zeile=null;$('tip').style.display='none';
  if(an){HA.vorher=K.modus;if(SITZ.an)aufstehen();K.modus='himmel'}else{K.modus=HA.vorher;kam.upVector.set(0,1,0);kam.fov=K.modus==='bruecke'?rad(50):TELE;const n=WELT.inseln.get(WELT.vorn);if(n)n.setEnabled(true);heimNach(true)}
  SONNE.m.setEnabled(!an);document.body.classList.toggle('himmel',an);feldMalen();haLeiste();hbWach();requestAnimationFrame(()=>{c.style.opacity=1;setTimeout(()=>{c.style.transition='';HA.wechsel=false},240)})},240)}
/* Kamera (am Ende von kameraSetzen); Zentrum bleibt, wo die Kamera steht: die Sterne sind unendlich weit weg */
function himmelKamera(f){const s=HA.soll,g=1-Math.pow(1-f,2.2);HA.ra+=haWinkel(s.ra-HA.ra)*g;HA.de+=(s.de-HA.de)*g;HA.fov+=(s.fov-HA.fov)*g;
 K.richt=v3(...zuRaum(aeq(HA.ra,HA.de)));kam.upVector.copyFromFloats(...zuRaum(v3(0,0,1)));kam.setTarget(kam.position.add(K.richt));kam.fov=rad(HA.fov);const n=WELT.inseln.get(WELT.vorn);if(n&&n.isEnabled(false))n.setEnabled(false)}
const himmelZieht=()=>HA.wechsel||!!SF.flug||!!SF.will||syZieht()||HA.an&&(Math.abs(haWinkel(HA.soll.ra-HA.ra))*Math.cos(rad(HA.de))+Math.abs(HA.soll.de-HA.de)+Math.abs(HA.soll.fov-HA.fov)>HA.fov*.0008);
function haZiel(ra,de,fov=HA.soll.fov){HA.soll.ra=((ra%360)+360)%360;HA.soll.de=klemm(de,-89.5,89.5);HA.soll.fov=klemm(fov,HA.min,HA.max)}
/* den Himmel anfassen: der Stern bleibt unter der Maus */
function himmelZiehen(dx,dy){if(SY.an||SY.zurueck){syZiehen(dx,dy);return}const k=HA.fov/$('c').clientHeight;HA.fest=-1;haZiel(HA.soll.ra+dx*k/Math.max(.12,Math.cos(rad(HA.soll.de))),HA.soll.de+dy*k)}
function himmelZoom(k){if(SY.an){syZoom(k);return}haZiel(HA.soll.ra,HA.soll.de,HA.soll.fov/k)}
/* Richtung unter der Maus als Einheitsvektor im Äquatorsystem */
function haRichtung(x,y){const c=$('c'),t=Math.tan(rad(HA.fov)/2),F=aeq(HA.ra,HA.de),r=BB.Vector3.Cross(F,v3(0,0,1)).normalize(),o=BB.Vector3.Cross(r,F);
 return F.add(r.scale((x/c.clientWidth*2-1)*t*c.clientWidth/c.clientHeight)).add(o.scale((1-y/c.clientHeight*2)*t)).normalize()}
/* was liegt dort? Stern mit Namen (nah), sonst das Sternbild mit der nächsten Linie */
function himmelTreffer(x,y){if(!HB.da)return null;const e=haRichtung(x,y),D=STERNBILDER,gr=HA.fov/$('c').clientHeight,wk=p=>Math.acos(klemm(BB.Vector3.Dot(e,p),-1,1))*180/Math.PI;let s=null,b=(TOUCH?26:13)*gr;
 for(const n of D.namen){const w=wk(aeq(n[1],n[2]));if(w<b){b=w;s=n}}if(s)return {stern:s,nr:s[5]};
 if(!HA.wahl)return null;let nr=-1;b=Math.max(2.5,40*gr);for(const [r1,d1,r2,d2,n] of D.linien){const p=aeq(r1,d1),q=aeq(r2,d2).subtractInPlace(p),t=klemm(BB.Vector3.Dot(e.subtract(p),q)/Math.max(1e-9,q.lengthSquared())),w=wk(p.add(q.scale(t)).normalize());if(w<b){b=w;nr=n}}
 return nr<0?null:{nr}}
const haZahl=n=>n.toLocaleString('de-DE');
function himmelTip(x,y){if(SF.an)return flugTip(x,y);const o=himmelTreffer(x,y),tip=$('tip'),nr=o?o.nr:-1;if(nr!==HA.nr){HA.nr=nr;hbWach()}$('c').style.cursor=o?'pointer':'grab';if(!o){tip.style.display='none';return null}
 const b=STERNBILDER.bilder[o.nr],bt=b[0]+(b[3]!==b[0]?' · '+b[3]:'');
 tip.innerHTML=o.stern?'<b>'+esc(o.stern[0])+'</b><br><span class="m">Sternbild '+esc(b[0])+'<br>'+(o.stern[4]<20?'':'etwa ')+haZahl(o.stern[4])+' Lichtjahre entfernt<br>Helligkeit '+haZahl(Math.round(o.stern[3]*10)/10)+' mag<br>'+pcOder('Klick','Tippen')+' = hinfliegen</span>':'<b>'+esc(bt)+'</b><br><span class="m">Sternbild · '+pcOder('Klick','Tippen')+' = heranholen</span>';
 tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,x+14))+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,y+14)+'px';return o}
/* Fernrohr auf ein Sternbild: so nah, dass es ganz im Bild steht */
function himmelHin(nr){const b=STERNBILDER.bilder[nr],asp=Math.min(1,$('c').clientWidth/$('c').clientHeight);HA.fest=nr;haZiel(b[1],b[2],klemm(b[4]*2.5/asp,16,72));hbWach();haLeiste()}
function himmelKlick(e){if(SF.an){flugKlick(e);return}const o=himmelTip(e.clientX,e.clientY);if(!o)return;$('tip').style.display='none';if(o.stern)flugAn(STERNBILDER.namen.indexOf(o.stern));else himmelHin(o.nr)}
function himmelTaste(e){const k=e.key,s=HA.soll,w=s.fov*.12;if(k==='Escape'){if(SY.an)syZurueck();else if(SF.an)flugEnde();else himmelAnsicht(false)}else if(k==='Enter'&&SY.an&&PN.ziel<0&&SY.wahl>=0&&(document.activeElement||{}).tagName!=='BUTTON')pnHin(SY.wahl);else if(k==='Enter'&&SF.an&&!SY.an&&SF.wahl>=0&&(document.activeElement||{}).tagName!=='BUTTON')flugLos(SF.wahl);else if(k==='+'||k==='-')himmelZoom(k==='+'?1.2:1/1.2);else if(/^Arrow/.test(k)){if((document.activeElement||{}).tagName==='SELECT')return;e.preventDefault();const c=Math.max(.12,Math.cos(rad(s.de)));haZiel(s.ra+(k==='ArrowLeft'?w:k==='ArrowRight'?-w:0)/c,s.de+(k==='ArrowUp'?w:k==='ArrowDown'?-w:0))}}
/* Leiste unten: Sternbild wählen, Linien, Figuren, Namen, zurück */
function haLeiste(){flugLeiste();const l=$('hleiste');l.hidden=!HA.an||SF.an;if(!HA.an||SF.an)return;const D=window.STERNBILDER,alt=l.querySelector('select');
 if(!alt||HB.da&&alt.options.length<3){l.innerHTML='<select id="hsuche" title="Sternbild suchen"></select><button data-w="linien">Linien</button><button data-w="figuren">Figuren</button><button data-w="namen">Namen</button><button id="hflug" title="Sternenflug: zu den Sternen fliegen"><span class="breit">Sternen</span>flug</button><button id="hzu">Zurück</button>';
  const L=HB.da?D.bilder.map((b,i)=>[b[0],i]).concat([['Großer Wagen','w'],['Polarstern','p']]).sort((a,b)=>a[0].localeCompare(b[0],'de')):[];$('hsuche').innerHTML='<option value="">Sternbild suchen …</option>'+L.map(([t,i])=>'<option value="'+i+'">'+esc(t)+'</option>').join('');
  $('hsuche').onchange=()=>{const v=$('hsuche').value;$('hsuche').blur();if(v==='')return;/* gesucht heißt: zeigen */if(!HA.wahl)himmelWahl(1,true);if(v==='w'||v==='p'){HA.fest=D.namen.find(n=>n[0]===(v==='w'?'Dubhe':'Polarstern'))[5];if(v==='w')haZiel(183,56,34);else haZiel(37.95,89.26,50);hbWach();return}himmelHin(+v)};
  l.querySelectorAll('button[data-w]').forEach(b=>b.onclick=()=>{const w=b.dataset.w;b.blur();if(w==='namen')himmelWahl(HA.wahl,!HA.namen);else if(w==='linien')himmelWahl(HA.wahl?0:1);else himmelWahl(HA.wahl>1?1:2)});$('hflug').onclick=()=>{$('hflug').blur();flugAn()};$('hzu').onclick=()=>himmelAnsicht(false)}
 for(const [w,an] of [['linien',HA.wahl>0],['figuren',HA.wahl>1],['namen',HA.namen]])l.querySelector('[data-w='+w+']').classList.toggle('aus',!an);$('hsuche').value=HA.fest>=0?String(HA.fest):''}
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='h'||e.ctrlKey||e.altKey||e.metaKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')||!$('dlg').hidden||LR.runde)return;if(e.shiftKey)himmelAnsicht();else himmelUm()});
