/* LearningSpace – eigenes Foto auf einem Display neben der Turbolift-Tür (Einstellungen → Foto, Klick aufs Display). 20 × 30 cm in der Größe der Figuren.
   Das Foto bleibt auf dem Gerät: verkleinert unter eigenem Schlüssel im Browser, nie in LR.daten, also auch nicht beim Weitergeben von Fragen; in die Sicherung nur mit Häkchen.
   Das Bild selbst wird nicht verändert, nur das Display lebt (Einschalten, feine Bildzeilen, Schimmer). */
'use strict';
const FOTO={bild:null,netze:null,tex:null,an:0,zeigen:false,w:138.5,r:5.46,y:2.62},FOTOKEY='lernraum_foto',FOTOB=640,FOTOH=960;
try{FOTO.bild=localStorage.getItem(FOTOKEY)}catch(_){}
const fotoGueltig=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s)&&s.length<2e6;
if(!fotoGueltig(FOTO.bild))FOTO.bild=null;
function fotoSetzen(s){try{if(s)localStorage.setItem(FOTOKEY,s);else localStorage.removeItem(FOTOKEY)}catch(e){toast('Kein Platz mehr für das Foto.',true);return false}FOTO.bild=s||null;fotoZeigen();return true}

/* ---------- Display ---------- */
S3.fotoVertexShader=S3.bildVertexShader;
S3.fotoFragmentShader='precision highp float;varying vec2 vU;uniform sampler2D bild;uniform float t;uniform float an;uniform float heiss;uniform float zu;void main(){/* einschalten: erst ein Strich, dann öffnet sich das Bild */float y=abs(vU.y-.5)*2.,x=abs(vU.x-.5)*2.,oy=smoothstep(.35,1.,zu),ox=smoothstep(0.,.35,zu);if(y>max(oy,.006)||x>ox)discard;vec3 c=pow(max(texture2D(bild,vU).rgb,0.),vec3(2.2));float blitz=(1.-smoothstep(.5,1.,zu));c=mix(c,vec3(.55,.75,1.),blitz*.8);/* feine Zeilen und ein Schimmer, der langsam darüber läuft */float z=.965+.035*sin(vU.y*1500.);float s=fract(t*.07)*1.8-.4,b=exp(-pow((vU.y+vU.x*.25-s)*7.,2.));c=c*z+vec3(.35,.55,1.)*b*.035;gl_FragColor=vec4(c*1.05*an*(1.+.15*heiss),1.);}';
function fotoBauen(){const g=new BB.TransformNode('foto',szene),b=.2*MASS,h=.3*MASS;g.parent=BR.g;g.position.set(...ort(FOTO.w,FOTO.r,FOTO.y));/* am Wandarm zum Captain gedreht (zwischen Standplatz und Sessel), sonst sieht man es nur schräg */{const p=g.position,wand=-rad(FOTO.w);g.rotation.y=wand+nahWinkel(0,Math.atan2(-p.x,3.6-p.z)-wand)*.75}const n=[],teil=(name,w,k,d,r,m,x,y,z,o={})=>{const q=polster(name,w,k,d,r,5,m,null,{eltern:g,...o});q.position.set(x,y,z);n.push(q)};
 teil('fotorahmen',b+.075,h+.075,.05,.018,BR.mat.metall,0,0,0,{uv:1.2});teil('fotogrund',b+.03,h+.03,.012,.004,BR.mat.schwarz,0,0,.026);
 teil('fotolicht',b*.55,.010,.008,.003,neon(0xffa75a,1.6),0,-h/2-.028,.026,{schatten:false});
 {const q=polster('fotoarm',.12,.16,.26,.02,5,BR.mat.metall,null,{});q.position.set(...ort(FOTO.w,FOTO.r+.15,FOTO.y));q.rotation.y=-rad(FOTO.w);q.setParent(g)}
 const m=new BB.ShaderMaterial('foto',szene,'foto',{attributes:['position','uv'],uniforms:['world','viewProjection','t','an','heiss','zu'],samplers:['bild']});m.backFaceCulling=false;for(const k of ['t','an','heiss','zu'])m.setFloat(k,0);
 const q=BB.MeshBuilder.CreatePlane('fotobild',{width:b,height:h,sideOrientation:2},szene);q.parent=g;q.position.z=.034;q.material=m;q.isPickable=true;q.userData={art:'konsole',aktion:'foto',tip:'Dein Foto · Klick zum Ändern'};BR.schirme.push(q);n.push(q);FOTO.netze=n;FOTO.g=g;FOTO.m=m}
function fotoZeigen(){if(!BR.g||!tHoch)return;FOTO.zeigen=true;if(!FOTO.bild){if(FOTO.g)FOTO.g.setEnabled(false);if(FOTO.tex){FOTO.tex.dispose();FOTO.tex=null}neuMalen=true;return}
 if(!FOTO.netze)fotoBauen();const alt=FOTO.tex,t=FOTO.tex=new BB.Texture(FOTO.bild,szene,false,true,BB.Texture.TRILINEAR_SAMPLINGMODE,()=>{if(FOTO.tex!==t){t.dispose();return}t.anisotropicFilteringLevel=16;t.wrapU=t.wrapV=BB.Texture.CLAMP_ADDRESSMODE;FOTO.m.setTexture('bild',t);if(alt)alt.dispose();FOTO.g.setEnabled(true);FOTO.an=performance.now();TAKTE.wach=Math.max(TAKTE.wach,FOTO.an+1500);neuMalen=true});if(!alt)FOTO.g.setEnabled(false)}
function fotoSchritt(jetzt){if(!FOTO.zeigen&&FOTO.bild&&tHoch&&jetzt-tHoch>1500)fotoZeigen();if(FOTO.g&&FOTO.g.isEnabled(false))FOTO.m.setFloat('zu',klemm((jetzt-FOTO.an)/1100))}

/* ---------- Prüfung: nur formale Merkmale des gewählten Ausschnitts, alles auf dem Gerät ---------- */
/* liefert [{name, stufe: 2 gut · 1 geht · 0 schlecht, text}]; pixel = Breite des Ausschnitts im Original */
function fotoPruefen(c,pixel){const b=240,h=360,k=document.createElement('canvas');k.width=b;k.height=h;const x=k.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,b,h);const p=x.getImageData(0,0,b,h).data,G=new Float32Array(b*h);let s=0,weiss=0,schwarz=0;
 for(let i=0;i<G.length;i++){const g=.299*p[i*4]+.587*p[i*4+1]+.114*p[i*4+2];G[i]=g;s+=g;if(g>250)weiss++;if(g<8)schwarz++}const n=G.length,m=s/n;let v=0;for(const g of G)v+=(g-m)*(g-m);const kon=Math.sqrt(v/n);
 /* Schärfe: Kantenstärke der schärfsten Felder, damit ein unscharfer Hintergrund nicht stört; auf den Kontrast bezogen */const F=[];for(let j=0;j<9;j++)for(let i=0;i<6;i++){let q=0,z=0;for(let y=j*40+1;y<j*40+39;y++)for(let a=i*40+1;a<i*40+39;a++){const o=y*b+a,l=4*G[o]-G[o-1]-G[o+1]-G[o-b]-G[o+b];q+=l*l;z++}F.push(Math.sqrt(q/z))}F.sort((a,c)=>c-a);const sch=F.slice(0,8).reduce((a,c)=>a+c,0)/8/Math.max(12,kon);
 const E=(name,st,t)=>({name,stufe:st,text:t});return Object.assign([
  pixel>=400?E('Auflösung',2,'fein genug'):pixel>=200?E('Auflösung',1,'etwas grob, weniger heranzoomen hilft'):E('Auflösung',0,'zu klein, das Bild wird pixelig'),
  sch>=.22?E('Schärfe',2,'scharf'):sch>=.11?E('Schärfe',1,'etwas weich'):E('Schärfe',0,'unscharf oder verwackelt'),
  m<45?E('Helligkeit',0,'zu dunkel'):m<75?E('Helligkeit',1,'eher dunkel'):m>220?E('Helligkeit',0,'zu hell'):m>195||weiss/n>.25?E('Helligkeit',1,'eher hell'):E('Helligkeit',2,'passt'),
  kon<16?E('Kontrast',0,'flau, kaum etwas zu erkennen'):kon<30?E('Kontrast',1,'eher flau'):E('Kontrast',2,'passt')],{werte:{m,kon,sch}})}

/* ---------- Dialog: aussuchen, Ausschnitt schieben, prüfen, aufhängen ---------- */
function dlgFoto(){const da=!!FOTO.bild;dlg('<h2>Dein Foto</h2><div>Es hängt auf dem Display neben der Turbolift-Tür. Das Foto bleibt '+pcOder('auf diesem PC','auf diesem Gerät')+' und wird nie hochgeladen.</div><div id="fobox"'+(da?'':' hidden')+'><canvas id="focan" width="'+FOTOB+'" height="'+FOTOH+'"></canvas><div id="fore"><div id="foerg"></div></div></div><div id="fomeld" class="hwarn"></div><div class="zeile"><button id="fowahl"'+(da?'':' class="haupt"')+'>'+(da?'Anderes Foto':'Foto aussuchen')+'</button><button class="haupt" id="fook" hidden>Aufhängen</button>'+(da?'<button id="foweg">Entfernen</button>':'')+'<button id="dzu">Schließen</button><input type="file" id="fofile" accept="image/*" hidden></div>',()=>{
  const c=$('focan'),x=c.getContext('2d');x.imageSmoothingQuality='high';if(da){const i=new Image();i.onload=()=>{if(c.isConnected&&!c.dataset.neu)x.drawImage(i,0,0,FOTOB,FOTOH)};i.src=FOTO.bild}
  $('dzu').onclick=dlgZu;$('fowahl').onclick=()=>$('fofile').click();if($('foweg'))$('foweg').onclick=()=>{fotoSetzen(null);dlgZu();toast('Foto entfernt')};
  $('fofile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);if(c.isConnected)fotoAusschnitt(i)};i.onerror=()=>{URL.revokeObjectURL(u);if(c.isConnected)$('fomeld').textContent='Dieses Bild kann der Browser nicht öffnen. Nimm am besten JPG oder PNG.'};i.src=u}})}
function fotoAusschnitt(img){const c=$('focan'),x=c.getContext('2d'),B=img.naturalWidth,H=img.naturalHeight,S0=Math.max(FOTOB/B,FOTOH/H);let z=1,mx=B/2,/* Hochformat-Ausschnitt eher oben: dort ist bei Porträts der Kopf */my=Math.max(FOTOH/S0/2,Math.min(H-FOTOH/S0/2,H*.45)),warte=0;c.dataset.neu=1;
 $('fobox').hidden=false;$('fook').hidden=false;$('fomeld').textContent='';$('fowahl').className='';$('fowahl').textContent='Anderes Foto';
 $('fore').innerHTML='<label class="ff">Größe<input type="range" id="fozoom" min="1" max="4" step=".01" value="1"></label><div class="m">Bild verschieben: '+pcOder('mit der Maus ziehen','mit dem Finger ziehen')+'</div><div id="foerg"></div>';
 const pruef=()=>{if(!$('foerg'))return;const E=fotoPruefen(c,FOTOB/(S0*z)),n=Math.min(...E.map(e=>e.stufe));$('foerg').innerHTML='<div class="fourt s'+n+'">'+['Nicht so gut geeignet','Geht, könnte besser sein','Gut geeignet'][n]+'</div>'+E.map(e=>'<div class="fopr s'+e.stufe+'"><i></i><b>'+e.name+'</b> '+e.text+'</div>').join('')};
 const malen=()=>{const s=S0*z,b=FOTOB/s/2,h=FOTOH/s/2;mx=Math.max(b,Math.min(B-b,mx));my=Math.max(h,Math.min(H-h,my));x.fillStyle='#000';x.fillRect(0,0,FOTOB,FOTOH);x.drawImage(img,mx-b,my-h,2*b,2*h,0,0,FOTOB,FOTOH);clearTimeout(warte);warte=setTimeout(pruef,120)};
 $('fozoom').oninput=e=>{z=+e.target.value;malen()};c.onwheel=e=>{e.preventDefault();z=Math.max(1,Math.min(4,z*Math.exp(-e.deltaY*.0012)));$('fozoom').value=z;malen()};let p=null;
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);p=[e.clientX,e.clientY]};c.onpointermove=e=>{if(!p)return;const k=FOTOB/c.getBoundingClientRect().width/(S0*z);mx-=(e.clientX-p[0])*k;my-=(e.clientY-p[1])*k;p=[e.clientX,e.clientY];malen()};c.onpointerup=c.onpointercancel=()=>p=null;
 $('fook').onclick=()=>{if(fotoSetzen(c.toDataURL('image/jpeg',.88))){dlgZu();ton('piep');toast('Dein Foto hängt neben dem Turbolift')}};malen();pruef()}
