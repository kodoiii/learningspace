/* LearningSpace – lateinische Formen nachrechnen (für das Lesepult, pult.js). Kein Wörterbuch: aus der Grundform mit vollem Genitiv („ancilla, ancillae f.“, „magnus, magna, magnum“) wird die Beugung gebildet.
   Zweck: 1. Widerspruch finden, wenn der Chatbot eine Form falsch bestimmt hat   2. zeigen, was eine Endung sonst noch sein könnte.
   Grundsatz: lieber nichts sagen als falsch warnen. Alles, was die Regeln nicht sicher abdecken, liefert null. */
'use strict';
const LAT={KASUS:[['n','Nominativ',/\bnom/],['g','Genitiv',/\bgen(?!us)/],['d','Dativ',/\bdat/],['a','Akkusativ',/\b(akk|acc)/],['b','Ablativ',/\babl/],['v','Vokativ',/\bvok/]]};
/* Schreibweisen angleichen: Längenzeichen weg, v = u, j = i */
const latNorm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/v/g,'u').replace(/j/g,'i').replace(/[^\p{L}]/gu,'');
const latW=(...a)=>a.join(' ').split(' ').filter(Boolean);
/* Tabelle aus Stamm und Endungen: {n,g,d,a,b} je Singular und Plural, mehrere Endungen durch Leerzeichen, „-“ = keine Endung */
const latT=(st,S,P)=>{const t={},setz=(z,E)=>{if(E)'ngdab'.split('').forEach((k,i)=>{t[k+z]=latW(E[i]).map(e=>e==='-'?st:st+e)})};setz('s',S);setz('p',P);return t};
const latPlus=(t,u)=>{for(const k in u)t[k]=[...new Set([...(t[k]||[]),...u[k]])];return t};
const LATF={a:st=>latT(st,['a','ae','ae','am','a'],['ae','arum um','is abus','as','is abus']),
 o:(st,nom)=>{const t=latT(st,['','i','o','um','o'],['i','orum um','is','os','is']);t.ns=[nom];t.vs=nom.endsWith('us')?[st+'e',...(st.endsWith('i')?[st.slice(0,-1)+'i',st]:[])]:[nom];if(st.endsWith('i'))latPlus(t,{gs:[st]});if(nom==='deus')latPlus(t,{np:['di','dii'],dp:['dis','diis'],bp:['dis','diis'],vs:['deus']});return t},
 on:st=>{const t=latT(st,['um','i','o','um','o'],['a','orum um','is','a','is']);if(st.endsWith('i'))latPlus(t,{gs:[st]});return t},
 /* ohne Genus bleiben beide Möglichkeiten offen */k:(st,nom,g)=>{const t=latT(st,['','is','i','em im','e i'],g==='n'?['a ia','um ium','ibus','a ia','ibus']:['es','um ium','ibus','es is','ibus']);t.ns=[nom];if(g==='n')t.as=[nom];return t},
 u:(st,g)=>g==='n'?latT(st,['u','us','u ui','u','u'],['ua','uum','ibus ubus','ua','ibus ubus']):latT(st,['us','us','ui u','um','u'],['us','uum um','ibus ubus','us','ibus ubus']),
 e:st=>latT(st,['es','ei e','ei e','em','e'],['es','erum','ebus','es','ebus'])};
/* Pronomen und Zahlwörter: ns gs ds as bs | np gp dp ap bp */
const LATP={};for(const z of ['hic|hic haec hoc|huius|huic|hunc hanc hoc|hoc hac|hi hae haec|horum harum|his|hos has haec|his',
 'ille|ille illa illud|illius|illi|illum illam illud|illo illa|illi illae illa|illorum illarum|illis|illos illas illa|illis','iste|iste ista istud|istius|isti|istum istam istud|isto ista|isti istae ista|istorum istarum|istis|istos istas ista|istis',
 'is|is ea id|eius|ei|eum eam id|eo ea|ei ii i eae ea|eorum earum|eis iis is|eos eas ea|eis iis is','ipse|ipse ipsa ipsum|ipsius|ipsi|ipsum ipsam|ipso ipsa|ipsi ipsae ipsa|ipsorum ipsarum|ipsis|ipsos ipsas ipsa|ipsis',
 'idem|idem eadem|eiusdem|eidem|eundem eandem idem|eodem eadem|eidem iidem idem eaedem eadem|eorundem earundem|eisdem iisdem isdem|eosdem easdem eadem|eisdem iisdem isdem',
 'qui|qui quae quod quis quid qua|cuius|cui|quem quam quod|quo qua qui|qui quae|quorum quarum|quibus quis|quos quas quae|quibus quis','quis|quis quid qui quae quod|cuius|cui|quem quid quam quod|quo qua|qui quae qua|quorum quarum|quibus|quos quas quae qua|quibus',
 'ego|ego|mei|mihi mi|me|me|nos|nostri nostrum|nobis|nos|nobis','tu|tu|tui|tibi|te|te|uos|uestri uestrum|uobis|uos|uobis','nos||||||nos|nostri nostrum|nobis|nos|nobis','uos||||||uos|uestri uestrum|uobis|uos|uobis','se||sui|sibi|se sese|se sese||sui|sibi|se sese|se sese']){
 const [k,...R]=z.split('|'),t={};'ngdab'.split('').forEach((c,i)=>{if(R[i])t[c+'s']=latW(R[i]);if(R[i+5])t[c+'p']=latW(R[i+5])});LATP[k]=t}
LATP.sui=LATP.se;
const LATSTARR=new Set(['locus','uis','bos','sus','iuppiter','nemo','nihil','iter','domus','dea','filia','duo','ambo','tres','plus','caro','uas','aer','aether']);   /* unregelmäßig: keine Aussage, außer sie steht in LATP */
/* Genitiv: ganz ausgeschrieben oder eindeutig abgekürzt (ae, i nach us/um, us, ei) */
function latGenitiv(nom,g){if(g.length>=nom.length-1&&g[0]===nom[0]&&g.length>2)return g;
 if(g==='ae'&&nom.endsWith('a'))return nom+'e';if(g==='i'&&/(us|um)$/.test(nom))return nom.slice(0,-2)+'i';if(g==='us'&&nom.endsWith('us'))return nom;if(g==='ei'&&nom.endsWith('es'))return nom.slice(0,-2)+'ei';if(g==='is'&&/(or|ul|al)$/.test(nom))return nom+'is';return null}
/* Grundform → Tabelle {ns:[…],…} oder null */
function latTafel(grund){const roh=String(grund).replace(/\([^)]*\)/g,' '),g=((roh.match(/(?:^|[\s,])([mfn])(?:\.|\s|,|\/|$)/)||[])[1]),T=roh.replace(/(^|[\s,/])([mfn]|pl|sg|plural|mask|fem|neutr|adj|pron)\.?(?=[\s,/]|$)/gi,'$1').split(/[,/]/).map(latNorm).filter(Boolean),nom=T[0];if(!nom)return null;
 const a2=T[1]||'',a3=T[2]||'';
 if(LATP[nom]&&(T.length<2||/^(haec|illa|ista|ea|ipsa|eadem|quae|quid|hoc|a|mei|tui|sui|nostri|uestri|nos|uos|quis|quod|sibi|me|te|se)$/.test(a2)))return LATP[nom];
 if(LATSTARR.has(nom)||T.length<2||/[^\p{L}\s,.\/āēīōūȳăĕĭŏŭ\-–]/u.test(roh.normalize('NFC')))return null;
 if(!g){/* Adjektive */
  if(a3&&/um$/.test(a3)&&/(a)$/.test(a2)&&/(us|er)$/.test(nom)){const st=a2==='a'?(nom.endsWith('us')?nom.slice(0,-2):null):a2.length>=nom.length-1?a2.slice(0,-1):null;if(!st)return null;const t=latPlus(latPlus(LATF.o(st,nom),LATF.a(st)),LATF.on(st));if(/^(un|null|ull|sol|tot|alter|utr|neutr|ali)$/.test(st))latPlus(t,{gs:[st+'ius'],ds:[st+'i']});if(st==='me')latPlus(t,{vs:['mi']});return t}
  if(a3)return /is$/.test(a2)&&/e$/.test(a3)&&/er$/.test(nom)&&a2.length>=nom.length-1?latAdj3(a2.slice(0,-2),nom,a2,a3):null;
  if(/is$/.test(nom)&&(a2==='e'||a2===nom.slice(0,-2)+'e'))return latAdj3(nom.slice(0,-2),nom,nom.slice(0,-2)+'e');
  if(/ior$/.test(nom)&&(a2==='ius'||a2===nom.slice(0,-1)+'s'))return latPlus(latAdj3(nom,nom,nom.slice(0,-2)+'us'),{});
  if(/(ns|x|rs|us|es|er|ps)$/.test(nom)&&/is$/.test(a2)&&a2.length>nom.length-1&&a2[0]===nom[0])return latAdj3(a2.slice(0,-2),nom);
  return null}
 /* nur Plural: castra, castrorum */
 if(/(ae|i|a|es)$/.test(nom)&&/um$/.test(a2)&&a2.length>=nom.length){const E=/arum$/.test(a2)&&/ae$/.test(nom)?LATF.a(a2.slice(0,-4)):/orum$/.test(a2)&&/i$/.test(nom)?LATF.o(a2.slice(0,-4),'x'):/orum$/.test(a2)&&/a$/.test(nom)?LATF.on(a2.slice(0,-4)):/(a|es)$/.test(nom)?LATF.k(/ium$/.test(a2)?a2.slice(0,-3):a2.slice(0,-2),'x',/a$/.test(nom)?'n':'m'):null;if(!E)return null;const t={};for(const k in E)if(k[1]==='p')t[k]=E[k];return t}
 const gen=latGenitiv(nom,a2);if(!gen)return null;
 if(/a$/.test(nom)&&/ae$/.test(gen))return LATF.a(gen.slice(0,-2));
 if(/es$/.test(nom)&&/ei$/.test(gen))return LATF.e(gen.slice(0,-2));
 if(/um$/.test(nom)&&/i$/.test(gen)&&g==='n')return LATF.on(nom.slice(0,-2));
 if(/us$/.test(nom)&&/us$/.test(gen)&&g!=='n')return LATF.u(nom.slice(0,-2),g);if(/u$/.test(nom)&&/us$/.test(gen))return LATF.u(nom.slice(0,-1),'n');
 if(/(us|er|ir)$/.test(nom)&&/i$/.test(gen)&&g!=='n')return LATF.o(/us$/.test(nom)?nom.slice(0,-2):gen.slice(0,-1),nom);
 if(/is$/.test(gen))return LATF.k(gen.slice(0,-2),nom,g);return null}
function latAdj3(st,...N){const t=latT(st,['','is','i','em','i e'],['es ia a','ium um','ibus','es is ia a','ibus']);t.ns=N;t.as.push(...N);return t}
/* Nominalform lesen: „Dativ Plural feminin“ → 'dp'; null, wenn etwas dabei ist, das die Tafel nicht kennt */
function latKasus(form){const f=' '+String(form).toLowerCase().replace(/[.,]/g,' ')+' ';if(/partiz|gerund|komparativ|superlativ|supin|infinit|lokativ|person|\boder\b|\/|adverb|\bppp\b|\bppa\b/.test(f))return null;
 const k=LAT.KASUS.filter(x=>x[2].test(f)),p=/plural|\bpl\b/.test(f),s=/singular|\bsg\b|\bsing\b/.test(f);return k.length===1&&p!==s?k[0][0]+(p?'p':'s'):null}
const latName=k=>LAT.KASUS.find(x=>x[0]===k[0])[1]+(k[1]==='p'?' Plural':' Singular');
/* Personalendungen */
const LATE={akt:{'1s':/(o|m|i)$/,'2s':/([^u]s|[^m]us|sti)$/,'3s':/[^n]t$/,'1p':/mus$/,'2p':/tis$/,'3p':/(nt|ere)$/},pas:{'1s':/r$/,'2s':/(ris|re)$/,'3s':/tur$/,'1p':/mur$/,'2p':/mini$/,'3p':/ntur$/}};
/* {ok, moeglich:[Text]} oder null = keine Aussage */
function latPruefe(wort,grund,form){const w=latNorm(wort),f=String(form).toLowerCase(),W=[w];/* Abkürzung wie „M.“ */if(w.length<2&&!/^[aeio]$/.test(w)||/^.{1,3}\.$/.test(String(wort)))return null;const m=w.match(/^(.{2,}?)(que|ne|ue)$/);if(m)W.push(m[1]);if(/^(me|te|se|nobis|uobis|quibus|quo|qua)cum$/.test(w))W.push(w.slice(0,-3));
 const p=f.match(/\b([123])\s*\.?\s*(?:p\b|pers)/);
 if(p){if(/imperat|partiz|infinit/.test(f))return null;const pl=/plural|\bpl\b/.test(f),sg=/singular|\bsg\b|\bsing\b/.test(f);if(pl===sg)return null;const k=p[1]+(pl?'p':'s'),pas=/passiv/.test(f),dep=/deponen/.test(f)||String(grund).replace(/\([^)]*\)/g,' ').split(/[,/]/).map(latNorm).some(x=>/(or|ri)$/.test(x));
  if(pas&&/perfekt|plusquam|futur ii|futur 2/.test(f)&&!/imperfekt/.test(f)||pas&&/^(sum|es|est|sumus|estis|sunt|er|sim|sit|sint|ess)/.test(w))return null;
  const E=dep||pas&&/perfekt/.test(f)&&!/imperfekt/.test(f)?[LATE.akt,LATE.pas]:[pas?LATE.pas:LATE.akt];if(E.some(e=>W.some(x=>e[k].test(x))))return {ok:true,moeglich:[]};
  const M=[];for(const [art,e] of [['aktiv',LATE.akt],['passiv',LATE.pas]])if(!M.length||art==='aktiv')for(const q in e)if(e[q].test(w)&&!(art==='aktiv'&&/r$|mini$/.test(w)))M.push(q[0]+'. Person '+(q[1]==='p'?'Plural':'Singular'));return {ok:false,moeglich:M}}
 const t=latTafel(grund),k=latKasus(form);if(!t)return null;const M=Object.keys(t).filter(q=>W.some(x=>t[q].includes(x)));
 if(!k)return null;/* Anrede: außer bei -us/-ius gleich dem Nominativ */const da=q=>M.includes(q)||q[0]==='v'&&M.includes('n'+q[1])&&(q[1]==='p'||!t.vs||W.some(x=>t.vs.includes(x)));
 const N=M.filter(q=>q[0]!=='v').sort((a,b)=>(a[1]===b[1]?0:a[1]==='s'?-1:1)||'ngdab'.indexOf(a[0])-'ngdab'.indexOf(b[0])).map(latName);return {ok:da(k),moeglich:N}}
