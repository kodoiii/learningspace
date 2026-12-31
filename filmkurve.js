/* LearningSpace – Belichtung, Filmkurve, Gamma und dunkler Rand für ältere Grafikchips (iPad von 2014).
   Kann der Chip nicht in Gleitkomma-Bilder zeichnen (EXT_color_buffer_float fehlt), lässt Babylon.js diesen Schritt der Nachbearbeitung ohne Meldung weg: Labor und Höhle waren dort fast schwarz.
   Dann rechnet ihn jeder Schattierer selbst, mit denselben Formeln; Nachbearbeitung und Glühen entfallen (spart Rechenarbeit), Kanten glättet die Zeichenfläche. Mit FILM.direkt = false ändert sich nichts. */
'use strict';
const FILM={direkt:(()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const da=!!g.getExtension('EXT_color_buffer_float'),w=g.getExtension('WEBGL_lose_context');if(w)w.loseContext();return !da}catch(_){return false}})(),
 KOPF:`precision highp float;uniform vec4 film;
vec3 filmkurve(vec3 c){c=max(c,vec3(0.))*film.x;vec2 q=(gl_FragCoord.xy/film.zw*2.-1.)*.2553419*vec2(film.z/film.w,1.);c*=pow(dot(q,q)+1.,-3.2);
 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 c=pow(c,vec3(1./2.2));return mix(c,c*c*(3.-2.*c),film.y-1.);}
`,
 /* hängt die Filmkurve ans Ende des Schattierers, je Schattierer einmal */
 einbauen(S,name){const k=name+'PixelShader',q=S[k];if(!this.direkt||q.startsWith(this.KOPF))return;const e=q.lastIndexOf('}');S[k]=this.KOPF+q.slice(0,e)+'\ngl_FragColor.rgb=filmkurve(gl_FragColor.rgb);}'},
 /* vor jedem Bild: Helligkeit, Kontrast, Bildgröße */
 setzen(m,ip,maschine){if(this.direkt)m.setVector4('film',new BABYLON.Vector4(ip.exposure,ip.contrast,maschine.getRenderWidth(),maschine.getRenderHeight()))}};
