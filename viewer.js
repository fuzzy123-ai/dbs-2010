// Bühne: zeichnet das Auto, hält Licht, Teile und Bereiche. Was wann zu sehen ist und wo die Kamera steht, sagt seite.js (buehne.*).
// Bereiche (technik.js, fahren.js) bekommen kern und liefern start(kern) -> {karte,an(ziel),aus(),zeigt(teil),tipp,taste,passt}, Beschreibung am Ende.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {studioEnvironment,einbauen,licht} from './studio.js';
import {erzeugeBild} from './bild.js';
import {convert,hook,ghost,innen,shared} from './materials.js';
import {GROUPS} from './parts.js';
import {funktionen} from './funktion.js';
import {datei} from './laden.js';
import {$,app,calm,say,dockH,messeBild} from './app.js';
import {zerlege,aeusserste,luft,waerme,sparsam,inBewegung,dringend,amWaermen} from './fluss.js';

const canvas=$('view');
let renderer=null,bild=null;                            // bild: Hintergrund, Bodenspiegelung, Ruhebild (bild.js)
const coarse=matchMedia('(pointer:coarse)').matches,grenze=()=>Math.min(devicePixelRatio||1,2,Math.sqrt(9e6/(innerWidth*innerHeight))),mindest=()=>Math.min(voll,coarse?1.3:.75),feinheit=()=>Math.round(Math.min(24,Math.max(10,24*3.2e6/(innerWidth*innerHeight*ruhig*ruhig))));
let voll=grenze(),ratio=voll,ruhig=voll;      // Bildpunkte je CSS-Punkt: voll = Obergrenze dieses Fensters, ratio = in Bewegung (sinkt auf langsamen Geräten), ruhig = Leinwand und Ruhebild, nie gröber als das bewegte Bild. Große Fenster bekommen dafür weniger Teilbilder
einbauen();                                             // eigene Filmkurve und Studiospiegelung für alle Materialien (studio.js)

const scene=new THREE.Scene();
const key=new THREE.DirectionalLight(0xfff6ea,.8);key.position.set(-3,6,4);scene.add(key);
const leuchten=[0xfff1e2,0xffe8cc].map(c=>{const l=new THREE.PointLight(c,0);scene.add(l);return l;});      // Raumlicht und Dachleuchte, gestellt von fahren/licht.js
const camera=new THREE.PerspectiveCamera(30,1,.05,120);
const controls=new OrbitControls(camera,canvas);controls.disconnect();      // nur im Vollbildbereich angeschlossen, sonst gehört das Wischen der Seite
Object.assign(controls,{enableDamping:true,dampingFactor:.07,minDistance:.25,maxDistance:60,rotateSpeed:.7,zoomSpeed:.8});
export const ease=t=>t*t*(3-2*t);
export const lens=()=>2*Math.atan(Math.tan(15*Math.PI/180)*Math.max(1,1.2/(innerWidth/innerHeight)))*180/Math.PI;      // im Hochformat weiter, damit das Auto plastisch wirkt

/** Vorgaben von seite.js */
export const buehne={
 flaeche:()=>({l:0,t:0,r:innerWidth,b:innerHeight}),       // freie Fläche neben dem Text, solange die Seite scrollt
 regel:()=>'normal',                                        // je Teil 'aus' | 'normal' | 'geist' | 'a' | 'b' | 'c' (löst sich mit weg.a … auf)
 lage:(p,v)=>v.copy(p.e).multiplyScalar(anteil(p,state.t)), // Verschiebung eines Teils
 nachLage:null,vor:null,kamera:null,glide:null,             // vor(dt,jetzt) vor den Bereichen, kamera(dt) danach; beide true = neu zeichnen
 zeigtBereich:false,                                        // true: der Bereich bestimmt, was zu sehen ist
 drehung:0,schatten:1,offen:0};                             // Studio um das Auto gedreht (Grad), Stärke des Bodenschattens, Aufhellung verdeckter Stellen
export const weg={a:{value:0},b:{value:0},c:{value:0}};

// ---------- Bildausschnitt: alles Sichtbare passt genau in eine freie Fläche
let area=null;
function free(){
 if(!app.tief)return buehne.flaeche();
 const a={l:0,t:0,r:innerWidth,b:innerHeight-dockH()},box=bereich?.karte||$('karte');if(!box||box.hidden||!box.offsetParent&&getComputedStyle(box).position!=='fixed')return a;
 const q=box.getBoundingClientRect();if(!q.width)return a;if(q.left>innerWidth*.3)a.r=q.left;else a.b=Math.min(a.b,q.top);return a;
}
const hull=[];                                         // {p Teil, v äußerste Eckpunkte im zusammengesetzten Auto}
function shell(){                                      // je Teil die äußersten Punkte in 26 Richtungen, das reicht für den Ausschnitt
 for(const p of parts){p.node.updateWorldMatrix(true,true);p.box=new THREE.Box3();const L=aeusserste(p.meshes,n=>Math.max(1,Math.floor(n/900))).filter(Boolean);for(const e of L)p.box.expandByPoint(e);p.mitte=p.box.getCenter(new THREE.Vector3());hull.push({p,v:L});}
 for(const m of panes){m.geometry.computeBoundingSphere();m.userData.mid=m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);}
}
export const anteil=(p,t)=>ease(Math.min(1,Math.max(0,(t-p.w[0])/(p.w[1]-p.w[0]))));      // wie weit dieses Teil bei Explosionsgrad t schon weg ist
/** Ziel und Abstand für Blickrichtung dir (vom Ziel zur Kamera), so dass alle Punkte in A liegen. pts: eigene Punkte statt des Autos; o.t Explosionsgrad, o.nur(teil) Auswahl, o.rand Randanteil */
export function pose(dir,fov,floor=0,A=area,pts=null,o={}){
 const f=dir.clone().normalize().negate(),r=new THREE.Vector3().crossVectors(f,camera.up).normalize(),u=new THREE.Vector3().crossVectors(r,f),px=Math.tan(fov*Math.PI/360)*2/innerHeight;
 const w=A.r-A.l,h=A.b-A.t,rd=o.rand??.035,tx=px*(w/2-Math.max(10,w*rd)),ty=px*(h/2-Math.max(10,h*rd)),v=new THREE.Vector3();let l=-1e9,q=-1e9,ob=-1e9,n=-1e9,z0=1e9,z1=-1e9;
 for(const{p,v:list}of pts?[{p:null,v:pts}]:hull){if(p&&(o.nur?!o.nur(p):state.only&&p.name!==state.only))continue;const k=p?anteil(p,o.t??state.t):0;
  for(const e of list){if(p){v.copy(p.e).multiplyScalar(k).add(e);if(p.ul)v.add(p.ul);}else v.copy(e);const x=v.dot(r),y=v.dot(u),z=v.dot(f);q=Math.max(q,x-tx*z);l=Math.max(l,-x-tx*z);ob=Math.max(ob,y-ty*z);n=Math.max(n,-y-ty*z);z0=Math.min(z0,z);z1=Math.max(z1,z);}}
 const mid=(z0+z1)/2,cz=Math.min(-(q+l)/2/tx,-(ob+n)/2/ty,mid-floor,z0-.15),d=mid-cz;
 return{d,t:new THREE.Vector3().addScaledVector(r,(q-l)/2).addScaledVector(u,(ob-n)/2).addScaledVector(f,mid)};
}
const look=()=>camera.position.clone().sub(controls.target);
let fly=null;
function glide(g,fov,ms){if(!app.tief)return buehne.glide?.(g,fov);fly={t0:performance.now(),ms:calm?1:ms,a:camera.position.clone(),b:g.p,c:controls.target.clone(),d:g.t,fa:camera.fov,fb:fov};wake();}

// ---------- Zustand
export const state={t:0,aim:null,layers:new Set(Object.keys(GROUPS)),xray:false,only:null,hidden:new Set(),sel:null};
export const parts=[],panes=[];let car=null,shadow=null,open=0,dirty=2;
export const wake=()=>{dirty=2;};
function settle(){if(!car)return;area=free();if(app.tief&&bereich?.passt)bereich.passt();wake();}

// ---------- Aufbau (Laden und Fehlermeldungen: seite.js)
export function init(){
 if(renderer)return;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}
 catch(e){throw Object.assign(e,{text:'3D ist hier nicht verfügbar: Der Browser stellt kein WebGL bereit.'});}
 renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=1;const light=()=>{scene.environment=studioEnvironment(renderer,256);};light();
 bild=erzeugeBild({renderer,scene,camera,vorZeigen:()=>schaerfe(ruhig)});bild.N=feinheit();bild.danach=()=>{for(const f of haken.bild)sicher(f);};
 renderer.debug.checkShaderErrors=/[?&]pruefen/.test(location.search);      // das Protokoll jedes Programms abzufragen hält das Bild bei der ersten Benutzung an; zum Suchen von Fehlern ?pruefen an die Adresse hängen
 // Handys nehmen einer Seite im Hintergrund den Grafikspeicher weg: danach Spiegelungen neu rechnen und neu zeichnen
 let gone=0;canvas.addEventListener('webglcontextlost',()=>{say('Das 3D-Bild wird wiederhergestellt.');clearTimeout(gone);gone=setTimeout(()=>say('Der Browser hat das 3D-Bild beendet. Bitte die Seite neu laden.'),8000);});
 canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(gone);say('');light();bild.verloren();wake();});
}
export async function build(data){
 assemble(await zerlege(data,true));
}
function assemble(gltf){
 const cache=new Map();car=gltf.scene;
 car.traverse(o=>{
  if(o.userData&&o.userData.g){const u=o.userData;parts.push({node:o,name:u.n,side:u.s||'',g:u.g,e:new THREE.Vector3(...u.e),w:u.w,meshes:[]});o.userData.part=parts.at(-1);}
 });
 for(const p of parts)p.node.traverse(m=>{if(!m.isMesh)return;const s=m.material,k=p.g==='I'?s.uuid+'i':s;if(!cache.has(s))cache.set(s,convert(s));if(k!==s&&!cache.has(k)){const c=innen(cache.get(s));cache.set(k,c);kabine.push(c);}m.material=cache.get(k);m.userData.mat=m.material;m.userData.part=p;p.meshes.push(m);
  if(m.material.userData.kind==='glass'){let f=m;while(f&&f!==p.node&&!f.userData.fn)f=f.parent;m.renderOrder=m.userData.order=/scheibe/.test(p.name+(f?.userData.fn||''))?3:m.material.name==='optic'?1.9:2;panes.push(m);}});
 scene.add(car);sparsam(car);shell();fkt=funktionen(THREE,car,parts);
 const tex=new THREE.TextureLoader().load(new URL('shadow.png',import.meta.url).href,wake);tex.colorSpace=THREE.NoColorSpace;
 shadow=bild.traeger;bild.u.schatten.value=tex;bild.weg=()=>nurAussen;bild.zu=()=>geschlossen()?drinnen:[];
 for(const p of parts){if(!AUSSEN.test(p.name))nurAussen.push(p.node);if(DRINNEN.test(p.name))drinnen.push(p.node);if(p.g==='K')for(const m of p.meshes)if(!m.material.transparent)m.renderOrder=m.userData.order=-.5;}
}

// ---------- Was das geschlossene Auto bis auf Schlitze verdeckt (fehlt nur in Bewegung) und was der Boden spiegelt
const DRINNEN=/^(V12-Motor|Ansauganlage|Abgaskrümmer|Domstrebe|Kofferraumwanne|Kraftstofftank|Torque Tube)/,AUSSEN=/^(Dach|Motorhaube|Heckdeckel|Kotflügel|Seitenwand|Tür|Seitenschweller|Frontschürze|Frontsplitter|Heckschürze|Heckdiffusor|Kühlergrill|Lufteinlass|Kennzeichen|Außenspiegel|Seitenkieme|Fensterzier|Frontscheibe|Heckscheibe|Seitenscheiben|Felge|Reifen|Unterboden)/;
const KABINE=.7;      // sitzt die Kamera im Auto, bekommt der Innenraum so viel mehr Licht
const drinnen=[],nurAussen=[],kabine=[];let ganz=false;
const geschlossen=()=>ganz&&state.t===0&&!offenes();
function offenes(){if(fkt)for(const id of fkt.gruppen.keys())if(!/^(rad|lenk)/.test(id)&&(fkt.wert(id,'')||fkt.wert(id,'links')||fkt.wert(id,'rechts')))return true;return false;}      // Haube, Tür oder Kofferraum offen: dann ist nichts mehr sicher verdeckt

// ---------- Lage und Sichtbarkeit
export function layout(){
 for(const p of parts){const l=p.node.userData.lage??=new THREE.Vector3();buehne.lage(p,l);kern.umbauLage?.(p,l);p.node.position.copy(l);}fkt?.lege();if(shadow){const l=kern.umbau?.lage;shadow.position.y=.001-(l?.cockpit?l.hub:0);}
 if(buehne.zeigtBereich)for(const f of haken.layout)f();buehne.nachLage?.();wake();
}
export function apply(){
 ganz=true;for(const p of parts){const w=buehne.zeigtBereich&&bereich?.zeigt?bereich.zeigt(p):buehne.regel(p);if(p.g==='K'&&w!=='normal')ganz=false;p.node.visible=w!=='aus';if(!p.node.visible)continue;const x=w==='geist',s=weg[w];
  for(const m of p.meshes){const b=m.userData.mat;m.material=x?ghost:s?wegStoff(b,w):b;m.visible=!(x&&b.userData.kind==='glass');}}
 if(shadow)shadow.visible=true;if(buehne.zeigtBereich)for(const f of haken.apply)f();wake();
}
// Auflösen: eigene Fassungen der Stoffe, nur während des Übergangs im Einsatz. Punktmuster statt Durchsichtigkeit, damit nichts durcheinander sortiert wird
const wegCache=new Map();
function wegStoff(b,k){
 const n=b.uuid+k;let m=wegCache.get(n);if(m)return m;m=b.clone();const alt=b.onBeforeCompile,art=b.customProgramCacheKey();m.userData={...b.userData};
 m.onBeforeCompile=(s,r)=>{alt.call(b,s,r);s.uniforms.uWeg=weg[k];s.fragmentShader='uniform float uWeg;\n'+s.fragmentShader.replace('void main() {','void main() {if(uWeg>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<uWeg*1.12)discard;');};
 m.customProgramCacheKey=()=>art+'-weg';wegCache.set(n,m);return m;
}
/** Alles für das erste Bild vorab übersetzen, solange noch das Ladebild steht; wartet höchstens 6 s */
export async function vorab(){apply();const w=bild.vorab();await Promise.race([Promise.all([renderer.compileAsync(scene,camera),w]).catch(()=>{}),new Promise(r=>setTimeout(r,6000))]);try{studio();bild.probe();}catch(e){console.warn(e);}}
/** Programme zum Auflösen vorab übersetzen, damit der Übergang nicht ruckt */
export async function vorbereiten(k,nur){const L=[];for(const p of parts)if(nur(p))for(const m of p.meshes){await luft();L.push([m,m.userData.mat],[m,wegStoff(m.userData.mat,k)]);}await waerme(kern,L,true);}
export function setT(t){t=Math.min(1,Math.max(0,t));if(t===state.t)return false;state.t=t;return true;}

// ---------- Bild
let off={x:0,y:0};
function aim(k){                                        // nur im Vollbildbereich: Bildmitte in die Mitte der freien Fläche rücken
 const w=innerWidth,h=innerHeight,x=w/2-(area.l+area.r)/2,y=h/2-(area.t+area.b)/2,dx=x-off.x,dy=y-off.y;if(k<1&&!dx&&!dy)return;
 if(k>=1||Math.abs(dx)+Math.abs(dy)<.5)off={x,y};else{off.x+=dx*k;off.y+=dy*k;}camera.setViewOffset(w,h,off.x,off.y,w,h);wake();
}
export const versatz=()=>off;
/** Bildmitte setzen (Kamerafahrt) */ export function mitte(x,y){off.x=x;off.y=y;camera.setViewOffset(innerWidth,innerHeight,x,y,innerWidth,innerHeight);}
// Die Leinwand behält ihre Größe (ruhig); ist das bewegte Bild gröber, entsteht es daneben und wird vergrößert (bild.js)
let gesetzt=0,mass='';
function schaerfe(q){const g=innerWidth+'x'+innerHeight;if(q===gesetzt&&g===mass)return;gesetzt=q;mass=g;renderer.setPixelRatio(q);renderer.setSize(innerWidth,innerHeight,false);}      // leert das Bild, darum nur unmittelbar vor dem Zeichnen
export function resize(){
 messeBild();if(!renderer)return;const w=innerWidth,h=innerHeight,g=grenze();if(g!==voll){ratio*=g/voll;ruhig*=g/voll;voll=g;}ratio=Math.max(ratio,mindest());ruhig=Math.max(ruhig,ratio);bild.N=feinheit();
 camera.aspect=w/h;area=free();if(app.tief){aim(1);if(car)bereich?.passt?.(true);}camera.updateProjectionMatrix();wake();
}
const eye=new THREE.Vector3(),V1=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
function studio(){                                       // Licht und Reihenfolge der Scheiben je Bild
 // Von oben läge die Deckenleuchte als weiße Fläche auf Haube und Dach. Je steiler der Blick, desto weiter rückt sie zur Seite: der Lack bleibt dunkel, die Kante bekommt den Glanz.
 const s=Math.min(1,Math.max(0,(look().normalize().y-.72)/.22)),k=ease(s);scene.environmentRotation.set(k*.52,0,0);key.position.set(-3,6-2.5*k,4+4*k);licht.seit=k*2.6;licht.decke=1-.25*k;      // die Leuchten stehen fest um das Auto (buehne.drehung entfällt): ihre Kanten wandern beim Drehen von selbst über das Blech
 bild.schatten=app.tief||buehne.schatten||buehne.zeigtBereich?1:0;bild.spiegelung=app.tief?+(name==='fahren'):buehne.schatten?1:0;      // kein Autoschatten und keine Spiegelung unter Motor, Getriebe und Antriebsstrang
 licht.nah=1-.8*ease(state.t);renderer.toneMappingExposure=1+.32*ease(state.t);const h=ease(Math.min(1,state.t*1.8)),a=camera.position,sitz=(1-ease(Math.min(1,state.t*8)))*(1-ease(Math.min(1,Math.hypot(Math.max(0,1.7-a.x,a.x-3.1),Math.max(0,.5-a.y,a.y-1.2),Math.max(0,Math.abs(a.z)-.7))/.4)));for(const m of kabine)m.userData.uLicht.value=(m.userData.innen+(m.userData.voll-m.userData.innen)*h)*(1+KABINE*sitz);
 if(bereich?.vonUnten){const u=ease(Math.min(1,Math.max(0,(.02-look().normalize().y)/.30))),q=look().normalize();scene.environmentRotation.x+=u*Math.PI*.92;key.position.lerp(V1.set(q.x*3+1,-5,q.z*3+1.5),u);key.intensity=.8+1.5*u;renderer.toneMappingExposure*=1+.9*u;}else if(key.intensity!==.8)key.intensity=.8;      // Werkstatt: unter dem Auto liegt das Licht unten
 const apart=state.t>0;if(apart)camera.getWorldPosition(eye);for(const m of panes){m.renderOrder=m.userData.vorn?52:apart?3-Math.min(.9,m.userData.mid.distanceTo(eye.clone().sub(m.userData.part.node.position))*.01):m.userData.order;}
}
let finger=0;for(const[n,v]of[['touchstart',1],['touchmove',1],['touchend',0],['touchcancel',0]])addEventListener(n,e=>{finger=v||e.touches.length;},{passive:true,capture:true});
let last=0,slow=0,zaeh=0,looping=false,takt=0,leer=false,lang=false,gut=0,pause=4,gehoben=-1e9;const takte=[];      // takt: Bildabstand, den das Gerät von sich aus liefert (Stromsparmodus: 33 ms), gemessen, solange nichts zu zeichnen ist
// Ein Fehler in einem Bereich darf Seite und Kamera nicht anhalten: einmal melden, weiterlaufen
const gemeldet=new Set(),sicher=(f,...a)=>{try{return f(...a);}catch(e){if(!gemeldet.has(e.message)){gemeldet.add(e.message);console.error(e);}return false;}};
export function starte(){if(!looping){looping=true;last=performance.now();requestAnimationFrame(loop);}}
function loop(now){
 requestAnimationFrame(loop);const roh=(now-last)/1000,dt=Math.min(.05,roh);last=now;if(document.hidden||!car)return;const tief=app.tief;
 if(!tief&&buehne.vor?.(dt,now))wake();
 if(tief||buehne.takt)for(const f of haken.takt)if(sicher(f,dt,now))wake();
 if(fkt?.neu){layout();}
 if(tief){
  if(fly){const u=Math.min(1,(now-fly.t0)/fly.ms),k=ease(u);const ta=new THREE.Vector3().lerpVectors(fly.c,fly.d,k),oa=fly.a.clone().sub(fly.c),ob=fly.b.clone().sub(fly.d),A=new THREE.Spherical().setFromVector3(oa),B=new THREE.Spherical().setFromVector3(ob);let dth=B.theta-A.theta;dth-=Math.round(dth/(2*Math.PI))*2*Math.PI;
   camera.position.setFromSphericalCoords(A.radius+(B.radius-A.radius)*k,A.phi+(B.phi-A.phi)*k,A.theta+dth*k).add(ta);controls.target.copy(ta);camera.fov=fly.fa+(fly.fb-fly.fa)*k;camera.updateProjectionMatrix();if(u>=1)fly=null;wake();}
  if(area)aim(calm?.9999:1-Math.exp(-dt*7));controls.update(dt);
 }else if(buehne.kamera?.(dt))wake();
 const T=state.t,want=Math.max(tief||buehne.zeigtBereich?bereich?.offen??0:0,ease(Math.min(1,T*1.6))*.80,tief?0:buehne.offen),tint=ease(Math.min(1,T*1.6)),back=T>0?1:0;
 if(Math.abs(shared.uTint.value-tint)>.001){shared.uTint.value=tint;wake();}
 if(Math.abs(want-open)>.002){open+=(want-open)*Math.min(1,dt*6);shared.uOpen.value=open;wake();}
 if(shared.uBack.value!==back){const v=shared.uBack.value+Math.sign(back-shared.uBack.value)*(calm?1:dt*4);shared.uBack.value=Math.min(1,Math.max(0,v));wake();}
 if(shadow&&!(buehne.zeigtBereich||tief)){const o=.92*(1-Math.min(1,T*2.2))*buehne.schatten;if(shadow.material.opacity!==o){shadow.material.opacity=o;wake();}shadow.visible=o>.004;}else if(shadow){const o=.92*(bereich?.schatten??1);if(shadow.material.opacity!==o){shadow.material.opacity=o;wake();}if(bereich?.schatten!=null)shadow.visible=o>.004;}
 // Auflösung in Bewegung: sinkt, wenn mehrere Bilder hintereinander deutlich länger brauchen als der Takt des Geräts, und steigt wieder, wenn es eine Weile gleichmäßig läuft (nach jedem Fehlversuch doppelt so lange)
 if(leer&&roh<.06){takte.push(roh);if(takte.length>24)takte.shift();if(takte.length>11)takt=[...takte].sort((a,b)=>a-b)[takte.length>>1];}
 bild.regler=[takt,gut,slow,ratio,pause];leer=false;if(dirty>0&&roh<3&&!amWaermen()&&!dringend()){
  if(roh>(takt?Math.max(.036,takt*1.5):.045)){if(lang)slow+=roh>.085?9:2;lang=true;gut=Math.max(0,gut-.5);}else{lang=false;slow=Math.max(0,slow-3);if(roh<(takt?Math.max(.021,takt*1.25):.021))gut+=roh;}
  if(slow>(coarse?14:26)){slow=gut=0;lang=false;bild.stufe=Math.min(3,bild.stufe+1);ratio=Math.max(mindest(),ratio*.78);if(now-gehoben<8000)pause=Math.min(64,pause*2);}
  else if(gut>pause&&ratio<voll){gut=0;gehoben=now;ratio=Math.min(voll,ratio/.78);if(ratio>ruhig){ruhig=ratio;bild.N=feinheit();}if(!coarse)bild.stufe=Math.max(0,bild.stufe-1);}}
 if(dirty>0){const d=camera.position.distanceTo(controls.target),near=Math.min(.4,Math.max(.05,Math.min(d,buehne.nah||1e9)*.03));if(Math.abs(near-camera.near)>.01){camera.near=near;camera.updateProjectionMatrix();}studio();const leicht=bilder<3,q=leicht?ratio*.6:ratio;schaerfe(ruhig);bild.bewegt(leicht,Math.floor(innerWidth*q),Math.floor(innerHeight*q));dirty--;bilder++;if(leicht||bild.gleitet)dirty=Math.max(dirty,1);}
 else if(!inBewegung()&&!finger&&bild.ruhe(Math.floor(innerWidth*ruhig),Math.floor(innerHeight*ruhig))&&bild.n>2){if(dt>=.05&&++zaeh>5){zaeh=0;const g=Math.max(ratio,Math.min(voll,1));if(ruhig>g)ruhig=Math.max(g,ruhig*.8);else bild.N=Math.max(8,bild.N-6);}else if(dt<.036)zaeh=Math.max(0,zaeh-.25);}      // Stillstand: Bild für Bild feiner
 else leer=bild.n>=bild.N||bild.n===0;
}
let bilder=0;export const gezeichnet=()=>bilder;

// ---------- Was liegt unter dem Finger?
const ray=new THREE.Raycaster();
export function strahl(x,y){camera.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);return ray;}
export function teilBei(x,y,darf=()=>true){const L=[];for(const p of parts)if(p.node.visible&&darf(p))L.push(...p.meshes);return strahl(x,y).intersectObjects(L,false)[0]?.object.userData.part||null;}
// Vollbildbereich: Antippen und Tasten gehen an den Bereich
let down=null;
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,e.timeStamp];if(app.tief)fly=null;});
canvas.addEventListener('pointerup',e=>{if(!app.tief||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6||e.timeStamp-down[2]>500||!car)return;bereich?.tipp?.(strahl(e.clientX,e.clientY),e);});
canvas.addEventListener('wheel',()=>{if(app.tief)fly=null;},{passive:true});
canvas.addEventListener('keydown',e=>{if(!app.tief)return;const s={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key],z={'+':.88,'-':1.14}[e.key];if(bereich?.taste?.(e)||!s&&!z)return;e.preventDefault();fly=null;
 const o=new THREE.Spherical().setFromVector3(look());if(s){o.theta+=s[0];o.phi=Math.min(3.1,Math.max(.05,o.phi+s[1]));}else o.radius*=z;camera.position.setFromSpherical(o).add(controls.target);wake();});
controls.addEventListener('change',wake);

// ---------- Bereiche: Module, die ein Stück Auto übernehmen. Ein Bereich exportiert start(kern) und liefert
//  an(ziel)/aus()  ein- und ausblenden; eigene Reihen stehen in #feld, die Erklärung in #karte (beide nur im Vollbildbereich sichtbar)
//  karte    Element, dem das Modell im Vollbild ausweicht      offen   0..1 hellt verdeckte Stellen auf
//  zeigt    'aus' | 'geist' | 'normal' je Hauptteil            tipp    Antippen im Bild      taste(e)  Tasten
//  passt    Kamera nach neuer freier Fläche selbst nachführen
// Solange die Seite scrollt, bestimmt seite.js die Kamera: kern.glide() wird dann nur als Wunsch weitergereicht (buehne.glide).
let bereich=null,name='',lauf=0,fkt=null;const module={};export const haken={takt:[],layout:[],apply:[],bild:[],stoff:[],umbau:[]};      // stoff(b): Farbe oder Oberfläche von b hat sich geändert, umbau(liste): andere Teile am Auto
export const kern={THREE,leuchten,scene,camera,controls,parts,state,shared,haken,ease,convert,hook,ghost,free,pose,glide,look,apply,layout,settle,wake,lens,setT(t){setT(t);layout();},go(){},select(){},stopSpin(){},frei(){},
 get funktion(){return fkt;},stelle:(id,v,seite)=>fkt.stelle(id,v,seite),      // Schalter, Türen, Räder: siehe funktion.js
 // Umbauten (umbau.js): Scheiben an- und abmelden, geänderte Stoffe auch im Überblenden erneuern, äußerste Punkte für den Bildausschnitt
 scheibe(L,an){for(const m of L){const i=panes.indexOf(m);if(!an){if(i>=0)panes.splice(i,1);continue;}if(i>=0||m.userData.mat.userData.kind!=='glass')continue;m.geometry.computeBoundingSphere();m.updateWorldMatrix(true,false);m.userData.mid=m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld).sub(m.userData.part.node.position);m.renderOrder=m.userData.order??=3;panes.push(m);}},
 /** Farbe und Oberfläche von b auf eine abgeleitete Fassung übertragen */
 gleiche(m,b){m.color.copy(b.color);for(const k of['metalness','roughness','clearcoat','clearcoatRoughness','specularIntensity','opacity'])if(b[k]!=null)m[k]=b[k];},
 stoffNeu(b){for(const[n,m]of wegCache)if(n.startsWith(b.uuid)){kern.gleiche(m,b);if(b.emissive)m.emissive.copy(b.emissive);}for(const f of haken.stoff)f(b);wake();},
 /** äußerste Punkte der Umbauteile {p,netze}; Maße der betroffenen Bauteile für Kamera und Infobox neu */
 huelle(L){const alt=new Set();for(let i=hull.length;i--;)if(hull[i].umbau){alt.add(hull[i].p);hull.splice(i,1);}
  const q=new THREE.Box3(),M=new THREE.Matrix4(),kiste=(p,netze)=>{const b=new THREE.Box3();for(const m of netze){m.geometry.boundingBox||m.geometry.computeBoundingBox();M.identity();for(let n=m;n&&n!==p.node;n=n.parent){n.updateMatrix();M.premultiply(n.matrix);}b.union(q.copy(m.geometry.boundingBox).applyMatrix4(M));}return b;};
  for(const{p,netze}of L){const b=kiste(p,netze);if(b.isEmpty())continue;alt.add(p);const v=[];for(let i=0;i<8;i++)v.push(new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z));hull.push({p,v,umbau:true});}
  for(const p of parts){if(!alt.has(p)&&!p.umgebaut)continue;p.box0??=p.box;const um=p.meshes.some(m=>m.userData.umbau),b=um?kiste(p,p.meshes):p.box0;p.umgebaut=um;p.box=b.isEmpty()?p.box0:b;p.mitte=p.box.getCenter(new THREE.Vector3());}},
 get renderer(){return renderer;},get bild(){return bild;},get car(){return car;},get area(){return app.tief?area:buehne.flaeche();},get fliegt(){return fly;},
 datei,async glb(url,melde){return zerlege(await datei(url,{melde}));}};
export const derBereich=()=>bereich,bereichName=()=>name;
/** Modul laden, ohne es zu zeigen */
// Technik hängt Hilfsnetze (userData.tiefe) an die Teile. Startet ein anderer Bereich erst danach, soll er nur die echten Netze finden.
const ohneHilfsnetze=async f=>{const L=[];for(const p of parts)for(const m of p.meshes){const t=m.userData.tiefe;if(t?.parent===m){m.remove(t);L.push([m,t]);}}try{return await f();}finally{for(const[m,t]of L)m.add(t);}};
const reihen={};      // Reihen, die ein Bereich beim Start in #feld gelegt hat: jeder bekommt beim Einschalten seine eigenen zurück
export const hole=n=>module[n]??=(async()=>{const m=await import(`./${n}.js`),F=$('feld'),alt=new Set(F.children),b=await(kern.umbau?.alsSerie??(f=>f()))(()=>ohneHilfsnetze(()=>m.start(kern)));const fremd=new Set(Object.values(reihen).flat());reihen[n]=[...F.children].filter(e=>!alt.has(e)&&!fremd.has(e)&&!e.matches(n==='werkstatt'?'.fa':'.fa,.ws-dock,.ws-zieh'));for(const e of reihen[n])e.remove();return b;})().catch(e=>{delete module[n];throw e;});
/** Bereich einschalten; liefert ihn oder null, wenn inzwischen etwas anderes gewählt wurde */
export async function bereichAn(n,ziel){
 const nr=++lauf;if(bereich&&name!==n)raeume();const b=await hole(n);if(nr!==lauf)return null;if(bereich!==b)$('feld').replaceChildren(...reihen[n]||[]);bereich=b;name=n;b.an(ziel);return b;}
export function bereichAus(){lauf++;raeume();}
function raeume(){if(!bereich)return;const b=bereich;bereich=null;name='';b.aus();}
/** Vollbildbereich: Fläche neu bestimmen und Steuerung anschließen */
export function vollbild(an){fly=null;if(an){controls.connect(canvas);controls.enabled=true;area=free();}else{controls.disconnect();}canvas.style.touchAction='';wake();}
export {canvas,camera,controls,scene,ghost,THREE,look};
