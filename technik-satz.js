// Lädt ein Lernteil (GLB) mit Fortschritt und zeichnet es sparsam: gleiche Teile werden zusammengefasst (InstancedMesh),
// der Knotenbaum selbst hängt nicht in der Szene. Jedes Netz hat einen Stil ('normal','geist','hell','kraft','hitze','sys:…') oder ist aus (null).
import * as THREE from 'three';
import {zerlege,luft,waerme,dringend} from './fluss.js';
import {stoff,tiefe,glas,gasstoff,werte} from './technik-stoff.js';
export async function lade(url,laenge,melde){
 const stop=new AbortController();let uhr;const lebt=()=>{clearTimeout(uhr);uhr=setTimeout(()=>stop.abort(),25000);};
 try{lebt();const r=await fetch(url,{signal:stop.signal});if(!r.ok)throw new Error(url+' '+r.status);const alles=+r.headers.get('content-length')||laenge||5e6,rd=r.body.getReader(),teile=[];let da=0;
  for(;;){lebt();const{done,value}=await rd.read();if(done)break;teile.push(value);da+=value.length;melde?.(Math.min(.97,da/alles));}
  const b=new Uint8Array(da);let o=0;for(const t of teile){b.set(t,o);o+=t.length;}
  clearTimeout(uhr);return await zerlege(b.buffer);}
 finally{clearTimeout(uhr);}
}
const geistGlas=glas(0xa9b3bf,.8);
export class Satz{
 /** art: Name für die Stoffe, stile: Funktion Stil -> Werte (siehe werte()) */
 constructor(kern,gltf,{stilWerte,feste=()=>false}){
  this.kern=kern;this.wurzel=gltf.scene;this.stilWerte=stilWerte;this.knoten=Object.create(null);this.teile=[];this.eimer=new Map();this.stoffe=new Map();this.gase=[];this.schnitt=false;this.neu=true;
  this.bild=new THREE.Group();this.bild.matrixAutoUpdate=false;this.bild.visible=false;kern.scene.add(this.bild);
  const w=this.wurzel;w.updateMatrixWorld(true);
  w.traverse(o=>{const k=o.userData?.name;if(k&&!(k in this.knoten))this.knoten[k]=o;});
  w.traverse(m=>{if(!m.isMesh)return;let p=m;while(p&&!p.userData?.name)p=p.parent;const name=p?p.userData.name:'';let q=p,x=p?.userData||{};while(q&&!x.zyl&&!x.gruppe&&q.parent?.userData?.name){q=q.parent;if(q.userData.zyl||q.userData.gruppe)x=q.userData;}
   const t={mesh:m,name,node:p,x:p?.userData||{},gruppe:x.gruppe||'',zyl:x.zyl||0,stil:null,fest:feste(name,p)};this.teile.push(t);
   const gas=/^gas \d+$/.test(m.material.name),form=!!m.morphTargetInfluences,k=gas||form?m.uuid:m.geometry.uuid+m.material.uuid;let e=this.eimer.get(k);
   if(!e){e={geo:m.geometry,mat:m.material,teile:[],bilder:new Map(),form,gas:gas?+m.material.name.slice(4):0};this.eimer.set(k,e);if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();}
   e.teile.push(t);t.eimer=e;});
  for(const e of this.eimer.values())e.fest=e.teile.every(t=>t.fest);
 }
 stoffFuer(e,stil,schnitt){
  if(stil==='geist')return geistGlas;if(e.gas)return this.gase[e.gas]??=gasstoff();
  const k=e.mat.uuid+stil+(schnitt?'!':'');let m=this.stoffe.get(k);if(!m){m=stoff(this.kern,e.mat,this.stilWerte(stil),schnitt);this.stoffe.set(k,m);}return m;
 }
 bildFuer(e,stil){
  let b=e.bilder.get(stil);if(b)return b;const n=e.teile.length;
  const mach=(mat,ord)=>{let o;if(e.form){o=new THREE.Mesh(e.geo,mat);o.matrixAutoUpdate=false;o.morphTargetInfluences=e.teile[0].mesh.morphTargetInfluences;o.morphTargetDictionary=e.teile[0].mesh.morphTargetDictionary;}
   else{o=new THREE.InstancedMesh(e.geo,mat,n);o.matrixAutoUpdate=false;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);}
   o.frustumCulled=false;o.renderOrder=ord;o.userData.eimer=e;o.matrixWorldAutoUpdate=e.form;this.bild.add(o);return o;};
  b={liste:[],stil};if(stil==='geist'){b.o=mach(tiefe,10);b.o2=mach(geistGlas,11);if(!e.form){b.o2.instanceMatrix=b.o.instanceMatrix;}}
  else b.o=mach(this.stoffFuer(e,stil,this.schnitt),e.gas?4:0);
  b.o.userData.b=b;b.o.userData.satz=this;if(stil!=='geist'&&!e.gas)b.o.layers.enable(1);e.bilder.set(stil,b);return b;
 }
 /** fn(teil) liefert den Stil oder null */
 stile(fn){let anders=false;for(const t of this.teile){const s=fn(t)||null;if(s!==t.stil){t.stil=s;t.eimer.um=true;anders=true;}}if(!anders)return;
  let da=false;for(const e of this.eimer.values()){if(e.um){e.um=false;for(const b of e.bilder.values())b.liste.length=0;for(const t of e.teile)if(t.stil)this.bildFuer(e,t.stil).liste.push(t);
    for(const b of e.bilder.values()){const n=b.liste.length;b.o.visible=n>0;if(b.o2)b.o2.visible=n>0;if(!e.form){b.o.count=n;if(b.o2)b.o2.count=n;}b.neu=true;}}
   for(const b of e.bilder.values())da||=b.liste.length>0;}
  this.bild.visible=da;this.neu=true;}
 /** Schnittfront an oder aus: tauscht nur die Stoffe */
 front(an){if(an===this.schnitt)return;this.schnitt=an;for(const e of this.eimer.values())for(const b of e.bilder.values())if(b.stil!=='geist'&&!e.gas)b.o.material=this.stoffFuer(e,b.stil,an);}
 /** nach jeder Bewegung; alles=true auch die ruhenden Teile */
 lege(alles=false){
  if(!this.bild.visible)return;this.wurzel.updateMatrixWorld();
  for(const e of this.eimer.values())for(const b of e.bilder.values()){const L=b.liste,n=L.length;if(!n||(e.fest&&!alles&&!b.neu&&!this.neu))continue;b.neu=false;
   if(e.form){const w=L[0].mesh.matrixWorld;b.o.matrix.copy(w);b.o.matrixWorld.copy(w);if(b.o2){b.o2.matrix.copy(w);b.o2.matrixWorld.copy(w);}b.o.visible=sichtbar(L[0].mesh);continue;}
   const a=b.o.instanceMatrix.array;for(let i=0;i<n;i++){const m=L[i].mesh;if(sichtbar(m)){const q=m.matrixWorld.elements;for(let j=0;j<16;j++)a[i*16+j]=q[j];}else for(let j=0;j<16;j++)a[i*16+j]=0;}
   const im=b.o.instanceMatrix;im.clearUpdateRanges();im.addUpdateRange(0,n*16);im.needsUpdate=true;}
  this.neu=false;
 }
 /** Teil zu einem gezeichneten Objekt und seiner Nummer (siehe Kennbild) */
 static von(o,i){const u=o.userData;return u.b?u.b.liste[u.eimer.form?0:i]||null:null;}
 /** Netze anlegen und zeichenfertig machen, ohne und mit Schnittfront, damit der Wechsel nicht ruckt. Wartet schon jemand auf das Bild, kommt die Schnittfront hinterher. knapp: nur die Programme abwarten, der Rest folgt nebenher */
 async bereit(knapp){const L=[[],[]];for(const e of this.eimer.values()){await luft();const b=this.bildFuer(e,'normal');if(!b.liste.length)b.o.visible=false;for(const an of[0,1])L[an].push([b.o,this.stoffFuer(e,'normal',!!an)]);}
  if(knapp){await waerme(this.kern,L[0],false,true);waerme(this.kern,[...L[0],...L[1]],true);return;}
  await waerme(this.kern,L[0]);const rest=waerme(this.kern,L[1],dringend());if(!dringend())await rest;}
}
function sichtbar(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true;}
