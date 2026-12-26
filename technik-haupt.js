// Teile des Hauptmodells im Bereich Technik: Stil je Teil (ganz, durchsichtig, in Systemfarbe), Abheben und Drehen.
// viewer.js setzt in apply() seine eigenen Stoffe und ruft danach haken.apply auf; hier werden sie ersetzt.
import * as THREE from 'three';
import {stoff,tiefe,glas} from './technik-stoff.js';
import {luft,waerme} from './fluss.js';
const HAUT=/^(Dach|Motorhaube|Heckdeckel|Kotflügel vorn|Seitenwand hinten|Tür|Seitenschweller|Frontschürze|Frontsplitter|Heckschürze|Heckdiffusor|Außenspiegel|Scheinwerfer|Rückleuchte|Frontscheibe|Heckscheibe|Seitenscheiben|Felge|Reifen)/;
const hautGlas=glas(0xaab6c4,1),scheibe=glas(0xaab6c4,.45),innenGlas=glas(0xb8c2cc,.55);
export class Haupt{
 constructor(kern,stilWerte,klein=false){this.klein=klein;this.kern=kern;this.stilWerte=stilWerte;this.stoffe=new Map();this.stil=new Map();this.schnitt=false;this.lagen=new Map();this.dreher=[];
  this.schatten=kern.scene.children.find(o=>o.isMesh&&o.renderOrder===-1)||null;this.parts=kern.parts;this.B=new Map();
  for(const p of this.parts)for(const m of p.meshes)m.userData.eimer=null;
  kern.haken.stoff?.push(b=>{for(const[k,m]of this.stoffe)if(k.startsWith(b.uuid)){m.dispose();this.stoffe.delete(k);}});}      // umgefärbt: beim nächsten Zeigen neu ableiten
 finde(name){return this.parts.filter(p=>p.name===name);}
 istHaut(p){return HAUT.test(p.name);}
 /** fn(part) liefert Stil oder null */
 stile(fn){let anders=false;for(const p of this.parts){const s=fn(p)||null;if(s!==(this.stil.get(p)??null)){this.stil.set(p,s);anders=true;}}if(anders)this.kern.apply();return anders;}
 stoffFuer(basis,stil,schnitt){const k=basis.uuid+stil+(schnitt?'!':'');let m=this.stoffe.get(k);if(!m){m=stoff(this.kern,basis,this.stilWerte(stil),schnitt,true);this.stoffe.set(k,m);}return m;}
 front(an){if(an===this.schnitt)return;this.schnitt=an;this.anwenden();}
 /** vorab zeichenfertig machen. L: [Teil, Stil, mit Schnittfront] */
 async bereit(L,nebenher){const W=[];for(const[p,s,an]of L)for(const m of p.meshes){await luft();if(s!=='geist'){W.push([m,this.stoffFuer(m.userData.mat,s,an)]);continue;}
   const innen=!this.istHaut(p);let t=m.userData.tiefe;if(!t){t=m.userData.tiefe=new THREE.Mesh(m.geometry,tiefe);t.renderOrder=innen?5:10;t.matrixAutoUpdate=false;t.raycast=()=>{};t.visible=false;m.add(t);}W.push([m,innen?innenGlas:/scheibe/.test(p.name)?scheibe:hautGlas],[t,tiefe]);}
  await waerme(this.kern,W,nebenher);}
 anwenden(){for(const p of this.parts){const s=this.stil.get(p)||null;p.node.visible=!!s;if(!s)continue;
   for(const m of p.meshes){const b=m.userData.mat,glasig=b.userData.kind==='glass';let t=m.userData.tiefe;
    if(s==='geist'){const leuchte=/^(Scheinwerfer|Rückleuchte)/.test(p.name);const zahl=m.geometry.index?.count||0;m.visible=(!leuchte||glasig)&&!(this.klein&&leuchte&&zahl>9e4);const innen=!this.istHaut(p);m.material=innen?innenGlas:/scheibe/.test(p.name)?scheibe:hautGlas;m.renderOrder=innen?6:11;
     if(!t){t=m.userData.tiefe=new THREE.Mesh(m.geometry,tiefe);t.renderOrder=innen?5:10;t.matrixAutoUpdate=false;t.raycast=()=>{};m.add(t);}t.visible=!(this.klein&&(innen||p.name.startsWith('Felge')));m.layers.disable(1);}
    else{m.visible=true;if(t)t.visible=false;m.renderOrder=m.userData.order??0;m.material=this.stoffFuer(b,s,this.schnitt);glasig?m.layers.disable(1):m.layers.enable(1);}}}
  if(this.schatten){this.schatten.visible=!!this.schattenAn;this.schatten.material.opacity=.42;}this.kern.wake();}
 schattenAn=true;
 /** zurück an viewer.js: Reihenfolge und Zusatznetze aufräumen */
 loesen(){for(const p of this.parts){for(const m of p.meshes){if(m.userData.tiefe)m.userData.tiefe.visible=false;m.renderOrder=m.userData.order??0;m.visible=true;m.layers.disable(1);}p.node.quaternion.identity();}this.stil.clear();this.lagen.clear();this.schnitt=false;if(this.schatten){this.schatten.visible=true;this.schatten.material.opacity=.92;}}
 /** Verschiebung eines Teils in Metern, zusätzlich zu viewer.js */
 versatz(name,v,seite=''){for(const p of this.parts)if(p.name===name&&(!seite||p.side===seite)){let e=this.lagen.get(p);if(!e)this.lagen.set(p,e={v:new THREE.Vector3(),d:null,w:0});e.v.set(v[0],v[1],v[2]);}}
 /** Drehung eines Teils um eine Achse z durch die Mitte c (Räder, Bremsscheiben, Wellen) */
 drehung(name,seite,c,grad){for(const p of this.parts)if(p.name===name&&p.side===seite){let e=this.lagen.get(p);if(!e)this.lagen.set(p,e={v:new THREE.Vector3(),d:null,w:0});e.d=c;e.w=grad;}}
 lege(){for(const[p,e]of this.lagen){const n=p.node,L=n.userData.lage;n.position.copy(e.v);if(L)n.position.add(L);
   if(e.d){const h=e.w%360*Math.PI/360;n.quaternion.set(0,0,Math.sin(h),Math.cos(h));Q.set(e.d[0],e.d[1],e.d[2]);R.copy(Q).applyQuaternion(n.quaternion);n.position.add(Q).sub(R);}else n.quaternion.identity();}}
 mitte(name,seite){const k=name+seite;if(this.B.has(k))return this.B.get(k);const b=new THREE.Box3();for(const p of this.parts)if(p.name===name&&(!seite||p.side===seite)){p.node.updateWorldMatrix(true,true);M.copy(p.node.matrixWorld).invert();for(const m of p.meshes){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();b.union(q.copy(m.geometry.boundingBox).applyMatrix4(N.multiplyMatrices(M,m.matrixWorld)));}}const c=b.getCenter(new THREE.Vector3());const r=[c.x,c.y,c.z];r.box=b;this.B.set(k,r);return r;}
}
const Q=new THREE.Vector3(),R=new THREE.Vector3(),q=new THREE.Box3(),M=new THREE.Matrix4(),N=new THREE.Matrix4();
