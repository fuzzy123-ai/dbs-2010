// Bilder zum gemeinsamen Fahrzustand (antrieb.js): Motorinneres, Kupplung, Getriebe, Pedale. Ohne Import von three.js; wer Flammen sehen will, gibt kern mit (kern.THREE, kern.scene).
// motorBild(nodes,dt,opt)     nodes = sammle(motor.glb), dazu wahlweise 'Drosselklappe links/rechts' aus kraft.glb
// getriebeBild(nodes,dt,opt)  nodes = sammle(kraft.glb)
// Wer seine Teile selbst zeichnet (InstancedMesh), gibt faerben:false an und liest brennraum(i) und gangTeile(gang).
import {poseKraft,GANGNAME,DATEN as KD} from './lern/kraft.js';
import {poseMotor,zuendwinkel} from './lern/motor.js';
import {antrieb} from './antrieb-kern.js';
const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,weich=(a,b,x)=>{x=klemm((x-a)/(b-a));return x*x*(3-2*x);},R=Math.PI/180;
// ---------------------------------------------------------------- Brennräume
/** Farben der vier Takte, sRGB 0..1, in der Reihenfolge von motor.js: Arbeiten, Ausstoßen, Ansaugen, Verdichten */
export const TAKTFARBE=[[1,.541,.165],[.592,.553,.502],[.384,.706,.933],[.478,.373,.878]];
const RAUM=Array.from({length:13},()=>({takt:0,anteil:0,winkel:0,farbe:[0,0,0],deckkraft:0,dichte:0,blitz:0,radius:0}));
/** Bild des Gases in Zylinder 1..12: takt (0 Arbeiten, 1 Ausstoßen, 2 Ansaugen, 3 Verdichten), farbe, deckkraft, dichte der Ladung 0..1, blitz 0..1.6 und radius der Flamme in Metern. Mehr Gas = dichtere Ladung, hellere und größere Flamme */
export function brennraum(i){return RAUM[i];}
function rechne(){
 const w=antrieb.werte,phi=antrieb.winkel.phi,f=w.feuer,an=klemm(f*9),lauf=w.laeuft||w.anlasser,rho=lauf?.26+.74*w.fuellung:.22,ruhe=antrieb.ruhigeBewegung;
 for(let i=1;i<=12;i++){const b=RAUM[i],a=((phi-zuendwinkel(i))%720+720)%720,k=Math.floor(a/180)%4,q=(a-180*k)/180,F0=TAKTFARBE[(k+3)%4],F1=TAKTFARBE[k],m=weich(0,.14,q);b.takt=k;b.anteil=q;b.winkel=a;b.dichte=rho;
  for(let j=0;j<3;j++){let c0=F0[j],c1=F1[j];if(k===0)c1=TAKTFARBE[3][j]+(c1-TAKTFARBE[3][j])*an;if(k===1){c0=TAKTFARBE[3][j]+(c0-TAKTFARBE[3][j])*an;c1=TAKTFARBE[2][j]*.8+(c1-TAKTFARBE[2][j]*.8)*an;}b.farbe[j]=c0+(c1-c0)*m;}
  b.deckkraft=k===2?.10+.46*rho*weich(0,.35,q):k===3?.10+.42*rho+.34*rho*q*q:k===0?(.16+.56*f**.5)*(1-.45*q)+.08*(1-an):.12+.30*f*(1-.5*q);
  // Flamme: springt kurz vor dem oberen Totpunkt von der Kerze ab und füllt den Brennraum
  const x=a>=704?a-704:a+16,auf=x<150&&f>0;b.blitz=auf?(ruhe?.45:1)*(.26+1.34*f**.7)*weich(0,20,x)*Math.exp(-Math.max(0,x-24)/(20+30*f)):0;b.radius=auf?(.014+.052*weich(0,62,x))*(.58+.72*f):0;}
}
const KOPF=`varying vec3 n,v;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
p=modelViewMatrix*p;n=normalMatrix*m;v=-p.xyz;gl_Position=projectionMatrix*p;}`;
/** Gas im Zylinder mit Flamme. Uniforms: c Farbe (sRGB), k Deckkraft, g Blitz, f Mitte der Flamme in der Welt und Radius */
export function gasstoff(THREE){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{c:{value:new THREE.Color()},k:{value:.4},g:{value:0},f:{value:new THREE.Vector4(0,0,0,.02)}},vertexShader:KOPF,
 fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float k,g;uniform vec4 f;void main(){float r=1.-abs(dot(normalize(n),normalize(v)));vec3 h=c;float a=k*(.60+.60*r*r);
if(g>0.){vec3 P=-v,D=normalize(P),C=(viewMatrix*vec4(f.xyz,1.)).xyz;float s=clamp(dot(C-P,D),0.,.09),q=length(P+D*s-C)/f.w,e=exp(-q*q*1.25)*g;
h=mix(h,mix(vec3(1.,.40,.07),vec3(1.,.93,.74),smoothstep(.30,1.05,e)),clamp(e*1.5,0.,1.));a+=e*.85;}
gl_FragColor=vec4(h,clamp(a,0.,.97));}`});}
// Lichtschein um die zündenden Zylinder: ein Zeichenaufruf für die beiden hellsten
function schein(THREE){
 const geo=new THREE.BufferGeometry(),P=[],I=[];for(let q=0;q<2;q++){for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.push(x,y,q);const o=q*4;I.push(o,o+1,o+2,o,o+2,o+3);}
 geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setIndex(I);
 const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h0:{value:new THREE.Vector4()},h1:{value:new THREE.Vector4()},s:{value:new THREE.Vector2()}},
  vertexShader:`uniform vec4 h0,h1;uniform vec2 s;varying vec2 q;varying float i;void main(){vec4 h=position.z<.5?h0:h1;i=position.z<.5?s.x:s.y;q=position.xy;vec4 p=viewMatrix*vec4(h.xyz,1.);p.xy+=position.xy*h.w;gl_Position=i>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 q;varying float i;void main(){float d=dot(q,q);if(d>1.)discard;float e=(1.-d);e*=e*e;gl_FragColor=vec4(vec3(1.,.56,.20)*e*i,e*i);}`}));
 m.frustumCulled=false;m.renderOrder=9;m.name='Lichtschein';return m;
}
const MOTOR=new WeakMap(),stelleM={phi:0,ex:0},LEER={};
const netz=n=>{let m=null;n?.traverse?.(o=>{if(!m&&o.isMesh)m=o;});return m;};
function vorMotor(nodes,opt){
 let b=MOTOR.get(nodes);if(!b){b={gas:[],schein:null,wirt:null,neu:true};MOTOR.set(nodes,b);}if(b.neu&&(opt.kern||opt.faerben===false)||!b.gas.length){b.neu=!opt.kern&&opt.faerben!==false;const T=opt.kern?.THREE;b.gas.length=0;
  if(opt.faerben!==false)for(let i=1;i<=12;i++){const s=netz(nodes[`Gas ${i} Säule`]),d=netz(nodes[`Gas ${i} Dach`]);if(!s)continue;const m=T?gasstoff(T):s.material.uniforms?s.material:s.material.clone();s.material=m;if(d)d.material=m;const o=nodes['Zündfunke '+i]||s;b.gas[i]={m,x:o.position.x,y:o.position.y,z:o.position.z};}
  if(!b.gas.length)b.gas.push(null);}
 if(opt.kern&&!b.schein&&opt.schein!==false){b.schein=schein(opt.kern.THREE);(opt.wirt||opt.kern.scene).add(b.schein);}return b;}
/** Stellt das Motorinnere aus dem Fahrzustand: Kurbeltrieb, Ventile, Gasfarben, Flammen, Drosselklappen.
 *  opt: kern (für Flamme und Lichtschein), ex 0..1 auseinandergezogen, faerben:false (nur bewegen), gase [,Material1..12] mit Uniforms c,k,g(,f), schein:false, wirt Gruppe für den Lichtschein. Rückgabe wie poseMotor: Liste der zwölf Takte */
export function motorBild(nodes,dt=0,opt=LEER){
 antrieb.feinheit=18;const b=vorMotor(nodes,opt),w=antrieb.werte;stelleM.phi=antrieb.winkel.phi;stelleM.ex=opt.ex||0;const L=poseMotor(nodes,stelleM);klappen(nodes);rechne();
 const an=w.laeuft,zu=(opt.ex||0)<=.001;let h0=0,h1=0,b0=0,b1=0;
 for(let i=1;i<=12;i++){const r=RAUM[i];if(!an){const f=nodes['Zündfunke '+i];if(f)f.visible=false;}
  if(r.blitz>b0){b1=b0;h1=h0;b0=r.blitz;h0=i;}else if(r.blitz>b1){b1=r.blitz;h1=i;}
  const g=b.gas[i],m=opt.gase?.[i]||g?.m;if(!m)continue;const u=m.uniforms;
  if(u){u.c.value.r=r.farbe[0];u.c.value.g=r.farbe[1];u.c.value.b=r.farbe[2];u.k.value=r.deckkraft;u.g.value=r.blitz;if(u.f){const o=g||ort(nodes,i);u.f.value.set(o.x,o.y,o.z,Math.max(.004,r.radius));}}
  else{m.color.setRGB(r.farbe[0],r.farbe[1],r.farbe[2],'srgb');m.opacity=Math.min(.95,r.deckkraft+r.blitz*.4);m.transparent=true;m.depthWrite=false;if(m.emissive){m.emissive.setRGB(1,.42,.10);m.emissiveIntensity=r.blitz*1.6;}}}
 if(b.schein){const s=b.schein,u=s.material.uniforms;s.visible=zu&&b0>.02&&opt.sichtbar!==false;if(s.visible){const p=(h,i,v)=>{if(!i)return;const o=b.gas[i]||ort(nodes,i);h.value.set(o.x,o.y,o.z,.035+RAUM[i].radius*1.7);};p(u.h0,h0);p(u.h1,h1);u.s.value.set(b0*.42,h1?b1*.42:0);}}
 return L;
}
const NIE={x:0,y:-9,z:0};function ort(nodes,i){return nodes['Zündfunke '+i]?.position||NIE;}
const SEITEN=['links','rechts'];
function klappen(nodes){const a=antrieb.stellung.klappe*KD.pedale.KLAPPE*R/2;for(const s of SEITEN){const n=nodes['Drosselklappe '+s];if(n)n.quaternion.set(0,0,Math.sin(a),Math.cos(a));}}

// ---------------------------------------------------------------- Kupplung, Getriebe, Pedale
const TEILE=[-1,0,1,2,3,4,5,6].map(g=>{if(!g)return[];const n=GANGNAME(g),m=KD.gruppen[KD.schaltung[g][0]];return['Festrad '+n,...(g<0?['Rücklaufrad']:[]),'Losrad '+n,'Schiebemuffe '+m,'Synchronnabe '+m];});
/** Räder und Muffe des Gangs, z. B. zum Hervorheben */
export const gangTeile=g=>TEILE[g+1]||TEILE[1];
const BERNSTEIN=[1,.40,.055];                                           // linear; dieselbe Farbe wie der Kraftweg
const KRAFTB=new WeakMap(),VORN={};
/** Stellt Kupplung, Wellen, Zahnräder, Muffen, Gabeln, Differenzial und Pedale aus dem Fahrzustand und hebt das Räderpaar des Gangs hervor.
 *  opt: ex wie bei poseKraft, schnitt (true), faerben:false (nur bewegen). Rückgabe: Winkel aller Wellen wie poseKraft */
export function getriebeBild(nodes,dt=0,opt=LEER){
 const s=antrieb.stellung;let n=nodes['Festrad 6. Gang'],da=!!n;while(n&&da){da=n.visible;n=n.parent;}antrieb.feinheit=da&&opt.fein!==false?33:18;
 s.ex=opt.ex||VORN;s.schnitt=opt.schnitt??true;const W=poseKraft(nodes,s);if(opt.faerben===false)return W;
 let b=KRAFTB.get(nodes);if(!b){b=new Map();for(const g of[-1,1,2,3,4,5,6])for(const name of gangTeile(g))if(!b.has(name)&&nodes[name])b.set(name,{l:0,m:eigene(nodes[name],nodes)});for(const name of['Kupplungsscheibe vorn','Kupplungsscheibe hinten'])if(nodes[name])b.set(name,{l:0,m:eigene(nodes[name],nodes),h:true});b.liste=[...b].map(([name,e])=>Object.assign(e,{name}));KRAFTB.set(nodes,b);}
 const w=antrieb.werte,g=w.gang||w.wunsch,L=gangTeile(g),stark=w.gang?1:.45,k=1-Math.exp(-dt*7);
 for(const e of b.liste){const soll=e.h?w.hitze:L.includes(e.name)?stark:0;if(e.l===soll)continue;e.l+=(soll-e.l)*(dt>0?k:1);if(Math.abs(e.l-soll)<.004)e.l=soll;for(const x of e.m)e.h?glut(x,e.l):ton(x,e.l);}
 return W;
}
// eigene Materialkopien der Teile, die Farbe annehmen; Kindknoten mit eigenem Namen (Räder auf der Welle) bleiben unberührt
function eigene(n){const L=[],gehe=o=>{if(o.isMesh){const viele=Array.isArray(o.material),M=(viele?o.material:[o.material]).map(m=>{const c=m.clone();if(m.onBeforeCompile)c.onBeforeCompile=m.onBeforeCompile;if(m.customProgramCacheKey)c.customProgramCacheKey=m.customProgramCacheKey;if(c.color)L.push({m:c,r:c.color.r,g:c.color.g,b:c.color.b});return c;});(o.userData.alt??=o.material);o.material=viele?M:M[0];}for(const c of o.children)if(!c.userData?.name||c.isMesh)gehe(c);};gehe(n);return L;}
function ton(x,l){const c=x.m.color,h=(x.r+x.g+x.b)/3,q=l*.86;c.setRGB(x.r+(BERNSTEIN[0]*(.35+h)-x.r)*q,x.g+(BERNSTEIN[1]*(.35+h)-x.g)*q,x.b+(BERNSTEIN[2]*(.35+h)-x.b)*q);if(x.m.emissive){x.m.emissive.setRGB(BERNSTEIN[0],BERNSTEIN[1],BERNSTEIN[2]);x.m.emissiveIntensity=.05*l;}}
function glut(x,l){if(x.m.name==='belag'&&x.m.emissive){x.m.emissive.setRGB(1,.16,.02);x.m.emissiveIntensity=l*.75;}}
/** Lichtschein und eigene Materialien wieder entfernen */
export function loeseBild(nodes){const b=MOTOR.get(nodes);if(b?.schein){b.schein.removeFromParent();b.schein.geometry.dispose();b.schein.material.dispose();}MOTOR.delete(nodes);const k=KRAFTB.get(nodes);if(k)for(const name of k.keys())nodes[name]?.traverse(o=>{if(o.userData.alt){o.material=o.userData.alt;delete o.userData.alt;}});KRAFTB.delete(nodes);}
