// Der Motor bewegt sich in seinen Lagern: Beim Gasstoß kippt er kurz um die Kurbelwelle, bei Gaswegnahme leicht zur Gegenseite, im Leerlauf zittert er fein.
// Motor und Krümmer kippen als Ganzes. Faltenbälge, Schläuche und Kabel gehen am Motor voll mit und bleiben an der Karosserie stehen (Verformung über morphAttributes, Anteil nach Ort).
// Der Ausschlag folgt dem Drehmoment aus dem Fahrmodell; Größe und Federung sind vereinfacht dargestellt. Domstrebe, Behälter und Verkleidung stehen still.
import {calm} from '../app.js';
const ACHSE=.355,GRAD=Math.PI/180;                                 // Höhe der Kurbelwelle über dem Boden, Längsachse x
const STARR=/^(V12-Motor|Abgaskrümmer)$/,WEICH=/^(Ansauganlage|Behälter und Leitungen|Kühler)$/;
const sanft=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
/** Anteil 0..1, mit dem ein Punkt der Karosserie-Koordinaten der Motorbewegung folgt */
const FOLGT={'Ansauganlage':x=>sanft(.62,.86,x),'Kühler':x=>sanft(.60,.86,x),'Behälter und Leitungen':(x,y,z)=>sanft(.70,.86,x)*(1-sanft(1.52,1.60,x))*(1-sanft(.27,.39,Math.abs(z)))};
/** Schwinger ohne three und ohne DOM, unter node prüfbar. lauf(dt, U/min, läuft) liefert den Kippwinkel in Grad, positiv = Gegenrichtung zur Kurbelwelle */
export function lager(){
 let w=0,v=0,n0=null,zug=0,a=0,b=0;
 return{get winkel(){return w;},ruhe(){w=v=zug=0;n0=null;},
  lauf(dt,n,moment=0){
   if(n0===null)n0=n;const dn=dt>0?(n-n0)/dt:0;n0=n;
   const soll=Math.min(1.5,Math.max(-.8,dn>0?dn/9000*1.5:dn/9000*1.7))+Math.min(1,Math.max(-.3,moment))*.9;      // Rückwirkung: Hochdrehen und Zugkraft kippen gegen die Drehrichtung
   zug+=(soll-zug)*(1-Math.exp(-dt*22));
   for(let k=0,m=Math.max(1,Math.ceil(dt/.004)),h=dt/m;k<m;k++){v+=((zug-w)*900-v*16)*h;w+=v*h;}      // rund 4,8 Schwingungen je Sekunde, klingt in etwa einer halben Sekunde ab
   if(w>2){w=2;v=Math.min(v,0);}else if(w<-1){w=-1;v=Math.max(v,0);}
   if(n<=1){a=b=0;if(Math.abs(w)<.004&&Math.abs(v)<.05&&Math.abs(zug)<.004)w=v=zug=0;return w;}
   const f=Math.min(14,5.5+n/900);a=(a+dt*f)%1;b=(b+dt*f*1.37)%1;                                   // Zittern: schneller und kleiner mit der Drehzahl
   return w+(.05+.17*Math.min(1.4,750/Math.max(n,300)))*(Math.sin(a*2*Math.PI)*.7+Math.sin(b*2*Math.PI)*.3);
  }};
}
export function motorregung(kern){
 const {THREE}=kern,M=lager(),starr=[],weich=[],V=new THREE.Vector3(),I=new THREE.Matrix4(),O=new THREE.Vector3();
 for(const p of kern.parts){if(STARR.test(p.name))starr.push(p.node);else if(WEICH.test(p.name))for(const m of p.meshes)weich.push({p,m,alt:m.geometry,neu:null});}
 if(!starr.length)return null;let an=false,vor=0;
 // Zweite Fassung der Netze mit der Verschiebung je Grad; teilt sich alle Daten mit der ersten. Netze ohne Anteil fallen weg
 function bereite(q){const P=q.alt.attributes.position,n=P.count,D=new Float32Array(n*3),f=FOLGT[q.p.name];let da=false;q.m.updateWorldMatrix(true,false);I.copy(q.p.node.matrixWorld).invert().multiply(q.m.matrixWorld);const zu=new THREE.Matrix3().setFromMatrix4(I).invert();
  for(let i=0;i<n;i++){V.fromBufferAttribute(P,i).applyMatrix4(I);const k=f(V.x,V.y,V.z)*GRAD;if(!k)continue;da=true;O.set(0,V.z*k,-(V.y-ACHSE)*k).applyMatrix3(zu);D[i*3]=O.x;D[i*3+1]=O.y;D[i*3+2]=O.z;}
  if(!da){q.neu=false;return;}const g=new THREE.BufferGeometry();g.setIndex(q.alt.index);for(const k in q.alt.attributes)g.setAttribute(k,q.alt.attributes[k]);for(const r of q.alt.groups)g.addGroup(r.start,r.count,r.materialIndex);
  g.morphAttributes.position=[new THREE.BufferAttribute(D,3)];g.morphTargetsRelative=true;g.boundingBox=q.alt.boundingBox;g.boundingSphere=q.alt.boundingSphere;q.neu=g;}
 function schalte(v){if(v===an)return;an=v;for(const q of weich){if(q.neu===null)bereite(q);if(!q.neu)continue;q.m.geometry=v?q.neu:q.alt;q.m.updateMorphTargets();}if(!v)lege(0);}
 function lege(g){vor=g;const s=Math.sin(-g*GRAD),c=Math.cos(g*GRAD);
  for(const n of starr){const e=n.userData.lage;n.rotation.set(-g*GRAD,0,0);n.position.set(e?.x||0,(e?.y||0)+ACHSE*(1-c),(e?.z||0)-ACHSE*s);}
  for(const q of weich)if(q.neu&&q.m.morphTargetInfluences)q.m.morphTargetInfluences[0]=an?g:0;}
 return{M,get winkel(){return vor;},starr,weich,
  /** offen: Haube offen und von außen zu sehen. Liefert true, solange sich etwas bewegt */
  takt(dt,offen,n,moment){if(calm)return false;if(!offen){if(an||vor){schalte(false);M.ruhe();}return false;}
   const g=M.lauf(dt,n,moment);if(!g&&!vor)return false;schalte(true);lege(g);return true;},
  /** nach layout(): das Hauptmodell setzt die Lage der Teile neu */ nach(){if(vor)lege(vor);},
  /** feste Stellung in Grad zeigen (für Prüfung und Bilder) */ stelle(g){if(g===vor&&an)return false;schalte(true);lege(g);return true;},
  aus(){if(!an&&!vor)return;schalte(false);lege(0);M.ruhe();}
 };
}
