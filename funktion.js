// Bewegliche Teile des Hauptmodells: Schalter, Türen, Räder. Beschreibung steht im GLB (extras.fn je Teil, extras.gruppen am Wurzelknoten, erzeugt aus py/funk.py).
// stelle(id, wert, seite) setzt ein Funktionsteil oder eine Gruppe; seite 'rechts' | 'links' | undefined = beide. Werte: Grad beim Drehen, Meter beim Schieben, 0 = wie gebaut.
// Hebel mit zwei Bewegungen (Schalthebel, Blinkerhebel): die zweite Achse ist eine Gruppe, ihr Name steht in extras.quer. Zweite Achse a2 (Spiegelglas): eigener Wert unter id+'~'.
// Ein Teil oder eine Gruppe mit mit:{id,k:[[Wert des Vorbilds, eigener Wert],..]} folgt diesem Vorbild (Gasfeder der Tür), solange es selbst keinen Wert hat. mit.links:-1 kehrt den Wert des Vorbilds auf der linken Seite um (Vorderräder am Lenkrad).
// Ein Funktionsteil mit unter:'andere_id' geht mit diesem Teil mit; Tasten auf dem Lenkrad drehen auch ohne diese Angabe mit dem Kranz.
import {shared} from './materials.js';
export function funktionen(THREE,car,parts){
 const teile=new Map(),gruppen=new Map(),dabei=new Map(),werte=new Map(),NICHTS=[];      // id -> [{node,seite,x}], id -> Beschreibung, node -> [{g,seite}]
 const M=new THREE.Matrix4(),A=new THREE.Matrix4(),B=new THREE.Matrix4(),V=new THREE.Vector3(),W=new THREE.Vector3(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),RAD=Math.PI/180;
 let wurzel=null;car.traverse(o=>{if(o.userData?.gruppen)wurzel=o;if(o.userData?.fn){const x=o.userData;if(!teile.has(x.fn))teile.set(x.fn,[]);teile.get(x.fn).push({node:o,seite:x.s||'',x,part:x.part||null});}});
 const key=(id,s)=>id+'/'+(s||''),wert=(id,s)=>werte.get(key(id,s))??werte.get(key(id,''))??0;
 for(const[id,L]of teile)for(const t of L){let n=t.node.parent;while(n&&!n.userData?.g)n=n.parent;t.part=n?.userData.part;t.k=key(id,t.seite);t.k0=key(id,'');t.k2=key(id+'~',t.seite);if(t.x.mit){t.km=key(t.x.mit.id,t.seite);t.km0=key(t.x.mit.id,'');}
  const u=t.x.unter||(id!=='lenkrad'&&!t.x.gruppe&&t.part?.name==='Lenkrad'&&/^(taste|hupe|knopf|walze|led)/.test(id)?'lenkrad':null);t.unter=u&&(teile.get(u)||[]).find(q=>q.seite===t.seite||!q.seite)||null;}
 const G=wurzel?.userData.gruppen||{};
 for(const[id,g]of Object.entries(G)){gruppen.set(id,g);g.kR=key(id,g.seite?'rechts':'');g.kL=key(id,g.seite?'links':'');g.k0=key(id,'');if(g.mit){g.mR=key(g.mit.id,'rechts');g.mL=key(g.mit.id,'links');g.m0=key(g.mit.id,'');}for(const t of g.teile){const i=t.indexOf('|'),fn=i<0?null:t.slice(i+1);
  const L=fn?(teile.get(fn)||[]).map(e=>[e.node,e.seite]):parts.filter(p=>p.name===t).map(p=>[p.node,p.side||'']);for(const[n,s]of L){if(!dabei.has(n))dabei.set(n,[]);dabei.get(n).push({id,seite:s});}}}
 function matrix(x,v,links,ziel){                                      // Bewegung um Achse a durch p; links = am Mittelschnitt gespiegelt (z -> -z)
  P.set(x.p[0],x.p[1],links?-x.p[2]:x.p[2]);const sch=x.art==='schieben';
  V.set(x.a[0],x.a[1],x.a[2]);if(links){V.z*=-1;if(!sch)V.negate();}V.normalize();if(sch)return ziel.makeTranslation(V.x*v,V.y*v,V.z*v);Q.setFromAxisAngle(V,v*RAD);
  ziel.makeRotationFromQuaternion(Q);V.copy(P).applyQuaternion(Q);return ziel.setPosition(P.x-V.x,P.y-V.y,P.z-V.z);
 }
 function kette(id,seite,ziel){const g=gruppen.get(id);if(g.unter)kette(g.unter,seite,ziel);const l=seite==='links',v=werte.get(l?g.kL:g.kR)??werte.get(g.k0)??(g.mit?folge(g.mit,l?g.mL:g.mR,g.m0,l):0);if(v)ziel.multiply(matrix(g,v,g.seite&&l,A));return ziel;}
 function folge(m,k,k0,l){const K=m.k,g=gruppen.get(m.id),w=(werte.get(k)??werte.get(k0)??(g?.mit?folge(g.mit,l?g.mL:g.mR,g.m0,l):0))*(l?m.links??1:1);let i=1;while(i<K.length-1&&w>K[i][0])i++;const a=K[i-1],b=K[i];return b?a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(w-a[0])/(b[0]-a[0]||1))):a[1];}
 function eigen(t,ziel){if(t.unter)eigen(t.unter,ziel);if(t.x.art==='fest')return;const v=werte.get(t.k)??werte.get(t.k0)??(t.x.mit?folge(t.x.mit,t.km,t.km0,t.seite==='links'):0);if(v)ziel.multiply(matrix(t.x,v,false,A));
  if(t.a2){const q=werte.get(t.k2);if(q){W.fromArray(t.a2);Q.setFromAxisAngle(W,q*RAD);P.fromArray(t.x.p);B.makeRotationFromQuaternion(Q);V.copy(P).applyQuaternion(Q);ziel.multiply(B.setPosition(P.x-V.x,P.y-V.y,P.z-V.z));}}}
 const fnOf=new Map();for(const L of teile.values())for(const t of L)fnOf.set(t.node,t);
 const alle=new Set([...dabei.keys(),...fnOf.keys()]);let neu=true;
 function lege(){                                                       // nach jeder Explosion oder Bewegung: viewer.js setzt vorher position der Bauteile
  for(const n of alle){M.identity();for(const d of dabei.get(n)||NICHTS)kette(d.id,d.seite,M);const t=fnOf.get(n);
   if(t){eigen(t,M);M.decompose(n.position,n.quaternion,n.scale);}
   else{const e=n.userData.lage;if(e)A.makeTranslation(e.x,e.y,e.z).multiply(M).decompose(n.position,n.quaternion,n.scale);else M.decompose(n.position,n.quaternion,n.scale);}}
  // Tür, Haube, Heckdeckel, Tankklappe offen: materials.js hellt dahinter über _aof auf
  if(shared.uAuf){const o=(id,s,b)=>Math.min(1,Math.abs(wert(id,s))/b);shared.uAuf.value.set(o('tuer','rechts',30),o('haube','',25),o('heckdeckel','',30),o('tankklappe','',30));shared.uAufL.value=o('tuer','links',30);}
  // Räder: eingeschlagen sofort, beim Rollen weich, damit der Schatten des Radhauses nicht mitdreht
  if(shared.uRad){const o=(id,s,b)=>Math.min(1,Math.abs(wert(id,s))/b),b=(id,n)=>Math.max(o(id,'rechts',n),o(id,'links',n)),r=shared.uRad.value,d=b('rad_vorn',1)||b('rad_hinten',1)?1:0;r.set(b('lenkung_vorn',12),d?Math.min(1,r.y+.06):0);}
  neu=false;}
 return{teile,gruppen,dabei,fnOf,lege,wert,
  stelle(id,v,seite=''){if(!seite){werte.delete(key(id,'rechts'));werte.delete(key(id,'links'));}const k=key(id,seite);const w=werte.get(k),winzig=w!==undefined&&v!==0&&Math.abs(w-v)<(Math.abs(v)>1?.03:2e-5);if(w===v||winzig)return;      // unsichtbar kleine Schritte (Zeiger beim Abkühlen, Uhr) wecken das Bild nicht
   werte.set(k,v);neu=true;},
  ruhe(){werte.clear();neu=true;},get neu(){return neu;}};
}
