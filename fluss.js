// Damit beim Scrollen nichts stockt: Arbeit, die nicht zum Bild gehört, läuft in kleinen Scheiben zwischen den Bildern oder in einem Worker,
// und alles, was die Grafikkarte zum ersten Mal sieht, wird in kleinen Portionen vorher übergeben.
//  bewegung()            meldet, dass gerade gescrollt wird (für Fahrten ohne scroll-Ereignis)
//  await luft()          in jeder längeren Arbeit nach jedem Stück: geht sofort weiter, solange in diesem Bild noch Zeit ist, sonst nach dem nächsten Bild
//  eile(true)            der sichtbare Abschnitt wartet auf sein Modell: größere Scheiben; dringlich(fn) dasselbe, solange fn läuft
//  ruhe()                wartet, bis nicht gescrollt wird (oder Eile ist)
//  zerlege(b)            GLB entpacken (Worker) und in Scheiben aufbauen
//  netz(auftrag)         Netze im Worker zusammenfassen, siehe fluss-netz.js
//  aeusserste(netze,s)   äußerste Eckpunkte in 26 Richtungen
//  waerme(kern,L)        Programme übersetzen, Geometrien und Texturen hochladen, bevor sie zum ersten Mal zu sehen sind
//  sachte(fn)            Vorrat nacheinander anlegen, nur in Ruhe
//  sparsam(wurzel)       Lage der Teile nur neu rechnen, wenn sich eines bewegt hat
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {verschmelzeRoh,vereinfacheRoh,kugelRoh,netzRoh} from './fluss-netz.js';
const jetzt=()=>performance.now();

// ---------- Scheiben: höchstens so viele Millisekunden je Bild
let bis=0,bewegt=-1e9,seit=0,will=false,draengt=0,bestellt=false;const schlange=[],kanal=new MessageChannel();
/** Es bewegt sich etwas. Scrollen, Rad und Finger meldet der Browser, eigene Fahrten können sich selbst melden */
export const bewegung=()=>{const t=jetzt();if(t-bewegt>260)seit=t;bewegt=t;};
for(const n of['scroll','wheel','touchmove'])addEventListener(n,bewegung,{passive:true,capture:true});
export const inBewegung=()=>jetzt()-bewegt<260;
export const eile=an=>{will=an;},dringend=()=>will||draengt>0;
/** dasselbe für die Dauer einer Arbeit */ export async function dringlich(f){draengt++;try{return await f();}finally{draengt--;}}
const scheibe=()=>dringend()?inBewegung()?20:40:inBewegung()?5:10;
kanal.port1.onmessage=async()=>{bis=jetzt()+scheibe();while(schlange.length&&jetzt()<bis){schlange.shift()();await 0;await 0;}if(schlange.length)bestelle();};
/** nach dem nächsten Bild; im Hintergrund, wo es keine Bilder gibt, nach kurzer Zeit; bei Eile ohne zu warten, der Browser schiebt sein Bild selbst dazwischen */
function bestelle(){if(bestellt)return;bestellt=true;let uhr=0;const los=()=>{if(!bestellt)return;bestellt=false;clearTimeout(uhr);kanal.port2.postMessage(0);};if(dringend())return los();uhr=setTimeout(los,150);requestAnimationFrame(los);}
export function luft(){if(jetzt()<bis)return null;return new Promise(ok=>{schlange.push(ok);bestelle();});}
const danach=f=>{const l=luft();return l?l.then(f):f();};
/** Vorrat wird angelegt, wenn gerade nicht gescrollt wird. Wer ihn schon braucht, wartet nicht, und wer ohne Pause scrollt, bekommt ihn nach einer Sekunde in kleinen Scheiben */
export async function ruhe(){while(inBewegung()&&!dringend()&&jetzt()-seit<1000)await new Promise(ok=>setTimeout(ok,120));}

// ---------- Worker, ohne eigene Datei: so gehen sie auch, wenn die Seite als Paket ausgeliefert wird. Antwortet keiner, rechnet der Hauptfaden in Scheiben
const ausText=t=>{const u=URL.createObjectURL(new Blob([t],{type:'text/javascript'})),w=new Worker(u);setTimeout(()=>URL.revokeObjectURL(u),1e4);return w;};
let geht=false;try{const w=ausText('postMessage(1)');w.onerror=()=>w.terminate();w.onmessage=()=>{w.terminate();geht=true;try{MeshoptDecoder.useWorkers((navigator.hardwareConcurrency||2)>4?3:2);}catch{}};}catch{}      // erst wenn einer geantwortet hat, wird damit gerechnet; dann entpackt auch meshopt neben dem Hauptfaden
const VIELE=(navigator.hardwareConcurrency||2)>2?2:1;let arbeiter=[],nr=0,offen=new Map(),feierabend=0;
function netzArbeiter(){const i=nr%VIELE;if(arbeiter[i])return arbeiter[i];const w=arbeiter[i]=ausText(`const a=${verschmelzeRoh},b=${vereinfacheRoh},c=${kugelRoh},d=${netzRoh};onmessage=e=>{const{nr,auftrag}=e.data;try{const r=d(a,b,c,auftrag);postMessage({nr,r},[r.P,r.N,r.F,r.S,r.I].filter(Boolean).map(x=>x.buffer));}catch(f){postMessage({nr,fehler:String(f)});}};`);
 const ende=(n,r)=>{const q=offen.get(n);offen.delete(n);q?.(r);clearTimeout(feierabend);if(!offen.size)feierabend=setTimeout(()=>{for(const w of arbeiter)w?.terminate();arbeiter=[];},2e4);};
 w.onmessage=({data})=>ende(data.nr,data.r||null);w.onerror=()=>{geht=false;for(const n of[...offen.keys()])ende(n,null);};return w;}
/** {T,glatt,raster} -> {P,N,F,S,I,K}. Die Felder in T dürfen danach nicht mehr benutzt werden */
export async function netz(auftrag){
 if(geht){const n=++nr;const r=await new Promise(ok=>{offen.set(n,ok);try{netzArbeiter().postMessage({nr:n,auftrag});}catch{offen.delete(n);ok(null);}});if(r)return r;}
 await luft();return netzRoh(verschmelzeRoh,vereinfacheRoh,kugelRoh,auftrag);
}

// ---------- GLB
/** sofort: in einem Zug, solange noch gar nichts zu sehen ist */
export async function zerlege(b,sofort=false){
 await MeshoptDecoder.ready;const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);if(!sofort){await luft();l.register(p=>({name:'scheiben',loadMesh:i=>danach(()=>p.loadMesh(i)),loadNode:i=>danach(()=>p.loadNode(i))}));}return l.parseAsync(b,'');
}

// ---------- Äußerste Eckpunkte
/** Zahlenfeld eines Attributs ohne Umweg über getX: [Feld, Schrittweite, Versatz, Faktor] */
export function roh(a){const q=a.isInterleavedBufferAttribute?a.data:a,f=q.array,k=a.normalized?{Int8Array:1/127,Uint8Array:1/255,Int16Array:1/32767,Uint16Array:1/65535}[f.constructor.name]||1:1;return[f,a.isInterleavedBufferAttribute?q.stride:a.itemSize,a.isInterleavedBufferAttribute?a.offset:0,k];}
const RX=[],RY=[],RZ=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(x||y||z){RX.push(x);RY.push(y);RZ.push(z);}      // Richtung k und 25-k sind entgegengesetzt
const sammler=()=>({W:new Float64Array(26).fill(-1e9),A:new Float64Array(78),da:new Uint8Array(26)});
function suche({W,A,da},m,von,bis,st){
 const[f,s,o,q]=roh(m.geometry.attributes.position),e=m.matrixWorld.elements;
 for(let i=von;i<bis;i+=st){const u=i*s+o,x0=f[u]*q,y0=f[u+1]*q,z0=f[u+2]*q,x=e[0]*x0+e[4]*y0+e[8]*z0+e[12],y=e[1]*x0+e[5]*y0+e[9]*z0+e[13],z=e[2]*x0+e[6]*y0+e[10]*z0+e[14];
  for(let k=0;k<13;k++){const d=RX[k]*x+RY[k]*y+RZ[k]*z;if(d>W[k]){W[k]=d;const j=k*3;A[j]=x;A[j+1]=y;A[j+2]=z;da[k]=1;}if(-d>W[25-k]){W[25-k]=-d;const j=(25-k)*3;A[j]=x;A[j+1]=y;A[j+2]=z;da[25-k]=1;}}}}
const punkte=({A,da})=>Array.from(da,(b,k)=>b?new THREE.Vector3(A[k*3],A[k*3+1],A[k*3+2]):null);
/** Netze in Weltlage: je Richtung der äußerste Eckpunkt oder null. schritt(anzahl): nur jeden soundsovielten ansehen */
export function aeusserste(netze,schritt=()=>1){const Z=sammler();for(const m of netze){const n=m.geometry.attributes.position.count;suche(Z,m,0,n,schritt(n));}return punkte(Z);}
/** dasselbe für ein großes Netz in Scheiben. lage() stellt vor jeder Scheibe die Lage her und gibt eine Funktion zurück, die sie zurücknimmt */
export async function aeussersteDann(m,lage){const Z=sammler(),n=m.geometry.attributes.position.count;for(let i=0;i<n;i+=30000){await luft();const zurueck=lage();suche(Z,m,i,Math.min(n,i+30000),1);zurueck();}return punkte(Z);}

// ---------- Lage der Teile
/** three.js setzt die Lage jedes Objekts in jedem Bild neu zusammen, auch wenn sich nichts bewegt hat. Unter wurzel nur noch nach einer Änderung an Ort, Drehung, Größe oder Zugehörigkeit.
 *  Voraussetzung: was über wurzel liegt (die Szene), bewegt sich nie. Neu angehängte Objekte brauchen nichts davon zu wissen */
export function sparsam(wurzel){
 const {updateMatrix:setze,updateMatrixWorld:lege,updateWorldMatrix:hole}=THREE.Object3D.prototype,neu=e=>{e.target.matrixWorldNeedsUpdate=true;};
 wurzel.traverse(o=>{if(!o.matrixAutoUpdate||o.updateMatrix!==setze)return;const W=new Float64Array(10).fill(NaN);let zu=null;o.addEventListener('childadded',neu);
  // Fragt jemand nur die Lage eines Netzes ab, ist die Änderung am Teil damit verbraucht: die Geschwister müssen sie trotzdem noch bekommen
  o.updateWorldMatrix=function(eltern,kinder,muss){const r=hole.call(this,eltern,kinder,muss);if(r&&kinder!==true)for(const k of this.children)k.matrixWorldNeedsUpdate=true;return r;};
  o.updateMatrix=function(){const p=this.position,q=this.quaternion,s=this.scale;
   if(W[0]===p.x&&W[1]===p.y&&W[2]===p.z&&W[3]===q.x&&W[4]===q.y&&W[5]===q.z&&W[6]===q.w&&W[7]===s.x&&W[8]===s.y&&W[9]===s.z&&zu===this.parent)return;
   W[0]=p.x;W[1]=p.y;W[2]=p.z;W[3]=q.x;W[4]=q.y;W[5]=q.z;W[6]=q.w;W[7]=s.x;W[8]=s.y;W[9]=s.z;zu=this.parent;setze.call(this);};});
 wurzel.updateMatrixWorld=function(){lege.call(this,false);};
}

// ---------- Grafikkarte: was zum ersten Mal gezeichnet wird, kostet Zeit (Programm übersetzen, Eckpunkte und Bilder hochladen). Das geschieht hier vorher, Netz für Netz.
// Gezeichnet wird je ein Dreieck in ein winziges Ziel, das für three.js wie die Leinwand aussieht: gleiche Programme, und die Leinwand bleibt unberührt.
const EBENE=30,warm=new WeakMap();let ziel=null,auge=null;
const merkmal=(o,m)=>o.geometry.id+(o.isInstancedMesh?'i':o.morphTargetInfluences?'m':'')+(m.version);
/** L: Object3D (mit allem darunter) oder [Netz, Stoff], wenn der Stoff erst später getauscht wird. nebenher: hält an, solange der sichtbare Abschnitt wartet. knapp: nur die Programme übersetzen, hochgeladen wird beim ersten Zeichnen */
let laeufe=0;export const amWaermen=()=>laeufe>0;
export async function waerme(...a){laeufe++;try{return await waermeEcht(...a);}finally{laeufe--;}}
async function waermeEcht(kern,L,nebenher=false,knapp=false){
 const r=kern.renderer,N=[],nimm=(o,m)=>{if(!m||!o.geometry?.attributes.position)return;for(const s of Array.isArray(m)?m:[m]){let w=warm.get(s);if(!w)warm.set(s,w=new Set());const k=merkmal(o,s);if(!w.has(k)){knapp||w.add(k);N.push([o,s]);}}},weiter=nebenher?async()=>{while(dringend())await new Promise(ok=>setTimeout(ok,60));await luft();}:luft;
 for(const q of Array.isArray(L)?L:[L])Array.isArray(q)?nimm(...q):q.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)nimm(o,o.material);});
 try{
  const da=new Set(),P=[];for(const[o,m]of N){const k=m.uuid+(o.isInstancedMesh?1:0)+(o.morphTargetInfluences?2:0)+Object.keys(o.geometry.attributes);if(da.has(k))continue;da.add(k);await weiter();
   mit(kern.scene,[],merke=>{merke(o,'material',m);merke(o,'children',[]);r.compile(o,kern.camera,kern.scene);});const p=r.properties.get(m).currentProgram;if(p)P.push(p);}
  while(P.some(p=>!p.isReady()))await new Promise(ok=>setTimeout(ok,16));      // der Treiber übersetzt nebenher
  for(const p of new Set(P)){await weiter();p.getUniforms();p.getAttributes();}      // die erste Abfrage wartet auf den Treiber, wenn er nicht nebenher übersetzen kann: höchstens eine je Scheibe
  if(knapp)return;
  // mehrere Netze je Durchgang, so viele, wie in etwa 3 ms gehen; ein Netz mit zwei Stoffen braucht zwei Durchgänge
  for(let i=0,n=4;i<N.length;){await weiter();const S=[],T=new Set();while(i<N.length&&S.length<n&&!T.has(N[i][0])){T.add(N[i][0]);S.push(N[i++]);}const t=jetzt();zeige(kern,r,S);const d=jetzt()-t;n=Math.max(1,Math.min(24,Math.round(n*(S.length<n?1:Math.min(2,3/Math.max(.2,d))))));}
 }catch(e){console.warn(e);}
}
/** f mit vorübergehend geänderten Werten, in der Szene nur die Lichter und die genannten Zweige */
function mit(s,zweige,f){const alt=[],merke=(x,n,v)=>{alt.push([x,n,x[n]]);x[n]=v;};try{merke(s,'children',[...s.children.filter(l=>l.isLight),...zweige]);f(merke);}finally{for(let i=alt.length;i--;)alt[i][0][alt[i][1]]=alt[i][2];}}
function zeige(kern,r,S){
 if(r.getContext().isContextLost())return;const s=kern.scene;for(const l of s.children)if(l.isLight)l.layers.enable(EBENE);
 ziel??=Object.assign(new THREE.WebGLRenderTarget(4,4,{colorSpace:THREE.SRGBColorSpace}),{isXRRenderTarget:true});if(!auge){auge=new THREE.OrthographicCamera(-50,50,50,-50,-50,50);auge.layers.set(EBENE);}
 const Z=new Set(),V=[];for(const[o]of S){let w=o;for(let p=o;p&&p!==s;p=p.parent){if(!p.visible)V.push(p);w=p;}Z.add(w);}
 const t=r.getRenderTarget();
 try{mit(s,Z,merke=>{merke(s,'matrixWorldAutoUpdate',false);merke(s,'overrideMaterial',null);merke(r.shadowMap,'autoUpdate',false);for(const p of V)merke(p,'visible',true);
  for(const[o,m]of S){merke(o,'frustumCulled',false);merke(o,'material',m);merke(o.layers,'mask',o.layers.mask|1<<EBENE);const g=o.geometry.drawRange;if(g.count>3)merke(g,'count',3);if(o.isInstancedMesh&&!o.count)merke(o,'count',1);}
  r.setRenderTarget(ziel);r.render(s,auge);});}finally{r.setRenderTarget(t);}
}
/** Vorrat: eins nach dem anderen und nur, wenn gerade nicht gescrollt wird. Ein Fehler hier ist keiner, der Abschnitt versucht es selbst noch einmal */
let reihe=Promise.resolve();const frei=async()=>{while(dringend())await new Promise(ok=>setTimeout(ok,60));await ruhe();};
export const sachte=f=>reihe=reihe.then(frei).then(f).catch(e=>console.warn(e));
