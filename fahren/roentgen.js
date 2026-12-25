// Röntgen: das Auto wird durchsichtig, im Inneren laufen Motor, Kupplung, Getriebe und Pedale aus den Lernmodellen mit dem Fahrzustand mit. Erst beim ersten Antippen geladen.
import {poseKraft,sammle as sammleK,ZAEHNE} from '../lern/kraft.js';
import {poseMotor,sammle as sammleM,buendeln} from '../lern/motor.js';
const GEIST=/^(Zylinderkopf (links|rechts)|Motorblock|Ölwanne|Steuergehäuse|Getriebegehäuse|Torque Tube|Kupplungsglocke|Seitendeckel des Differenzials)$/,WEG=/^(Gas |Zündfunke|Nockenwellen-Lagerdeckel|Zylinderkopfdichtung|Hauptlager|Laufbuchse|Ventilsitz|Ventilführ|Zündkerze|Lagerring|Wellendichtring|Leitungshalter|Signalleitung|Stellleitung|Drosselklappe)/;
export const LUPE=1/14;
export async function roentgen(kern){
 const {THREE,scene}=kern,[k,m]=await Promise.all([kern.glb('lern/kraft.glb'),kern.glb('lern/motor_leicht.glb')]),wurzel=new THREE.Group(),cache=new Map();wurzel.add(k.scene,m.scene);
 const name=n=>n.userData?.name||n.name,holen=o=>{for(let p=o;p&&p!==wurzel;p=p.parent){const s=name(p);if(GEIST.test(s))return'geist';if(WEG.test(s))return'aus';}return'';};
 wurzel.traverse(o=>{if(!o.isMesh)return;const art=holen(o);if(art==='aus'){o.visible=false;return;}if(art==='geist'){o.material=kern.ghost;o.renderOrder=4;return;}const s=o.material;if(!cache.has(s))cache.set(s,kern.convert(s));o.material=cache.get(s);});
 const K=sammleK(k.scene),M=sammleM(m.scene);poseMotor(M,{phi:0});const b=buendeln(THREE,m.scene,{mindestens:6});wurzel.visible=false;scene.add(wurzel);const Z={schnitt:false};let phi=0,ein=0,aus=0;const rad=[0,0];
 return{wurzel,
  pose(A,d){const z=A.z,q=180/Math.PI*d;phi=(phi+z.oM*q)%7200;ein+=z.oE*q;const r=z.v/.3425*q,w=A.lenk*.0984;rad[0]+=r*(1+w);rad[1]+=r*(1-w);aus+=r*ZAEHNE.achse[1]/ZAEHNE.achse[0];Object.assign(Z,{pedal:A.kupplung,bremse:A.bremse,gas:A.gas,gang:z.gang,muffen:z.muffen,phi,wEin:ein,wAus:aus,wRad:rad});poseKraft(K,Z);poseMotor(M,{phi:phi%720});b.aktualisiere();},
  sichtbar(v){wurzel.visible=v;}};
}
