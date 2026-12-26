// Blickwinkel im Bereich Fahren: Sitzplatz des Fahrers mit freiem Umsehen, sonst Kameras um das Auto. Dazu der Weg durch die Fahrertür.
import {calm} from '../app.js';
export const SICHTEN={cockpit:'Cockpit',aussen:'Außen',vorderrad:'Vorderrad',heck:'Heck',roentgen:'Röntgen'};
const AUGE=[2.640,1.052,.385],RUHE={yaw:0,pitch:-13.5};
export function ansichten(kern,bord){
 const {THREE,camera,controls}=kern,V=(x,y,z)=>new THREE.Vector3(x,y,z),R=Math.PI/180;
 const blick={yaw:0,pitch:RUHE.pitch,zoom:1,vy:0,vp:0},auge=V(),ziel=V(),o=V(),alt={max:controls.maxPolarAngle,min:controls.minDistance,maxD:controls.maxDistance,pan:controls.enablePan};
 let sicht='',flug=null,motorraum=false,raumK=0;                                  // raumK: Platz für offene Klappen, 0..1
 // Der Kopf geht mit: beim Blick nach unten beugt sich der Fahrer vor, zur Seite lehnt er sich hinüber; so sind auch Pedale, Konsole und Sitzschalter zu sehen
 const sanft=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const augenpunkt=p=>{const y=blick.yaw,u=sanft((-blick.pitch-24)/40),q=sanft((Math.abs(y)-18)/60),h=sanft((Math.abs(y)-100)/50),r=y>0?-1:1;return p.set(AUGE[0]-bord.ist.sitz_l*.07-bord.ist.lehne_l*.03-u*.10*(1-q)-q*u*.10+h*.06,AUGE[1]+bord.ist.hoehe_l*.03-u*.06,AUGE[2]+r*q*(r<0?.15+u*.10:.11)+u*.15*sanft((-y-3)/12)*(1-q));};      // nach unten links: am Lenkrad vorbei auf die Kupplung
 // Bildwinkel: in der freien Fläche sollen Lenkrad, Instrumente und ein Stück Scheibe liegen
 function weite(){const A=kern.free(),w=A.r-A.l,h=Math.max(120,A.b-A.t),px=Math.max(.64/(w/2),.49/(h/2))/blick.zoom;return Math.min(125,2*Math.atan(px*innerHeight/2)/R);}
 function richtung(z){const c=Math.cos(blick.pitch*R);return z.set(-Math.cos(blick.yaw*R)*c,Math.sin(blick.pitch*R),-Math.sin(blick.yaw*R)*c);}      // yaw 0 = nach vorn (-x), + = nach rechts (-z)
 const FEST={
  aussen:{d:[-.80,.25,.62],r:0},heck:{d:[.80,.24,-.60],r:0},roentgen:{d:[-.42,.40,.82],r:0},
  vorderrad:{t:[.92,.36,.74],d:[-.72,.13,.82],r:1.75,fov:34}};
 // Motorraum: von schräg vorn über den Kühler, Ansaugung ganz im Bild, dazwischen der Riementrieb. Im Hochformat näher heran
 function motorLage(){const A=kern.free(),h=Math.max(120,A.b-A.t),w=A.r-A.l,eng=w<h,fov=32,hoch=2*Math.tan(fov/2*R),r=Math.max((eng?.80:1.0)*innerHeight/w,.74*innerHeight/h)/hoch,t=V(1.04,.62,0);return{t,p:V(...(eng?[-.62,.80,.30]:[-.58,.80,.46])).normalize().multiplyScalar(Math.max(1.3,r)).add(t),fov};}
 function lage(n){if(motorraum&&n==='aussen')return motorLage();const v=FEST[n],d=V(...v.d).normalize();if(v.t){const A=kern.free(),h=Math.max(120,A.b-A.t),w=A.r-A.l,k=Math.max(1,innerHeight/h*.62,innerHeight/w*.62);return{t:V(...v.t),p:d.multiplyScalar(v.r*k).add(V(...v.t)),fov:v.fov};}
  const g=kern.pose(d,kern.lens(),0,kern.free()),k=n==='roentgen'?0:raumK;g.t.y+=.16*k;return{t:g.t,p:d.multiplyScalar(g.d*(1+.20*k)).add(g.t),fov:kern.lens()};}
 const klappen=()=>Math.max(bord.s.haube,bord.s.heck,bord.s.tuer_l*.45,bord.s.tuer_r*.45);
 function setze(l){camera.position.copy(l.p);controls.target.copy(l.t);camera.fov=l.fov;camera.updateProjectionMatrix();}
 const innenLage=()=>{augenpunkt(auge);richtung(o);return{p:auge.clone(),t:auge.clone().addScaledVector(o,.7),fov:weite()};};
 const TUER=[V(2.62,1.20,2.30),V(2.66,1.08,1.02)],BLICK=[V(2.25,.92,.45),V(2.05,.88,.39)];
 function fliege(von,nach,dauer,wege=[],blicke=[],ende=null){
  if(calm||dauer<=0){setze(nach());flug=null;ende?.();return;}
  const p=new THREE.CatmullRomCurve3([von.p,...wege,nach().p],false,'centripetal'),t=new THREE.CatmullRomCurve3([von.t,...blicke,nach().t],false,'centripetal');flug={u:0,dauer,p,t,f0:von.fov,nach,ende};
 }
 const jetzt=()=>({p:camera.position.clone(),t:controls.target.clone(),fov:camera.fov});
 // Wegpunkt um das Auto herum, falls die Kamera auf der Beifahrerseite steht
 const herum=p=>p.z>1?[]:[V(p.x<2.3?-1.7:6.2,Math.max(1.5,p.y),1.9)];
 return{
  get sicht(){return sicht;},get motorraum(){return motorraum;},
  /** Blick auf den laufenden Motor bei offener Haube, danach zurück auf das ganze Auto */
  zumMotor(an){if(motorraum===an)return;if(!an&&!this.unberuehrt){motorraum=false;return;}const von=jetzt();motorraum=an;raumK=klappen();if(sicht!=='aussen'){this.gehe('aussen');return;}fliege(von,()=>lage('aussen'),1.5);kern.wake();},get fliegt(){return!!flug;},blick,FEST,
  gehe(n,sofort=false,fertig=null){
   raumK=klappen();if(n!=='aussen'||sicht==='aussen')motorraum=false;else if(sicht==='cockpit'&&bord.s.haube>.5&&bord.A.z.laeuft)motorraum=true;const alt_=sicht,von=jetzt();sicht=n;const innen=n==='cockpit';controls.enabled=!innen;controls.enablePan=false;controls.maxPolarAngle=innen?Math.PI:1.545;controls.minDistance=n==='vorderrad'?.5:innen?.25:1.2;controls.maxDistance=innen?60:14;
   if(innen&&alt_!=='cockpit'){Object.assign(blick,{yaw:0,pitch:RUHE.pitch,zoom:1,vy:0,vp:0});fliege(von,innenLage,sofort?0:2.5,[...herum(von.p),...TUER],[...herum(von.p).map(()=>V(2.4,.8,.3)),...BLICK],fertig);}
   else if(!innen&&alt_==='cockpit'){const z=lage(n);fliege(von,()=>lage(n),sofort?0:2.3,[...TUER].reverse().concat(herum(z.p).reverse()),[...BLICK].reverse().concat(herum(z.p).map(()=>V(2.4,.7,.2))),fertig);}
   else{const z=lage(n),kreis=!innen&&!sofort&&von.p.distanceTo(z.p)>3?bogen(von,z):[];fliege(von,innen?innenLage:()=>lage(n),sofort?0:1.0,kreis,kreis.map((_,i)=>von.t.clone().lerp(z.t,(i+1)/(kreis.length+1))),fertig);}
   kern.wake();
  },
  // Umsehen: Bildpunkte -> Grad, so dass das Gesehene unter dem Finger bleibt
  schau(dx,dy){const k=camera.fov/innerHeight*.9;blick.yaw=Math.max(-160,Math.min(160,blick.yaw-dx*k));blick.pitch=Math.max(-72,Math.min(55,blick.pitch+dy*k));kern.wake();},
  gerade(){Object.assign(blick,{yaw:0,pitch:RUHE.pitch,zoom:1});kern.wake();},
  zoom(f){blick.zoom=Math.max(.62,Math.min(3.2,blick.zoom*f));kern.wake();},
  passt(){if(flug)return;if(sicht==='cockpit')setze(innenLage());else if(sicht){const l=lage(sicht);if(sicht==='vorderrad'||this.unberuehrt)setze(l);else{const q=controls.target.distanceTo(l.t)>1.2;if(q)setze(l);}}},
  unberuehrt:true,
  takt(dt){
   if(flug){flug.u=Math.min(1,flug.u+dt/flug.dauer);const u=flug.u,k=u*u*(3-2*u),n=flug.nach();flug.p.getPoint(k,camera.position);flug.t.getPoint(k,controls.target);const w=k*k*k;camera.position.lerp(n.p,w);controls.target.lerp(n.t,w);camera.fov=flug.f0+(n.fov-flug.f0)*k;camera.updateProjectionMatrix();if(u>=1){const e=flug.ende;flug=null;e?.();}return true;}
   if(sicht==='cockpit'){augenpunkt(auge);richtung(o);ziel.copy(auge).addScaledVector(o,.7);const f=weite();if(auge.distanceToSquared(camera.position)>1e-10||ziel.distanceToSquared(controls.target)>1e-10||Math.abs(f-camera.fov)>.01){camera.position.copy(auge);controls.target.copy(ziel);camera.fov+=(f-camera.fov)*(calm?1:Math.min(1,dt*12));camera.updateProjectionMatrix();return true;}}
   if((sicht==='aussen'||sicht==='heck')&&this.unberuehrt){const z=klappen();if(raumK!==z){raumK=calm||Math.abs(z-raumK)<.004?z:raumK+(z-raumK)*Math.min(1,dt*3.2);setze(lage(sicht));return true;}}
   return false;
  },
  aus(){flug=null;sicht='';motorraum=false;Object.assign(controls,{enabled:true,maxPolarAngle:alt.max,minDistance:alt.min,maxDistance:alt.maxD,enablePan:alt.pan});}
 };
 function bogen(a,b){const m=V(2.35,.6,0),A=new THREE.Spherical().setFromVector3(a.p.clone().sub(m)),B=new THREE.Spherical().setFromVector3(b.p.clone().sub(m));let d=B.theta-A.theta;d-=Math.round(d/2/Math.PI)*2*Math.PI;const n=Math.floor(Math.abs(d)/.6);
  return Array.from({length:n},(_,i)=>{const k=(i+1)/(n+1);return V().setFromSphericalCoords(Math.max(A.radius+(B.radius-A.radius)*k,Math.min(A.radius,B.radius)),A.phi+(B.phi-A.phi)*k,A.theta+d*k).add(m);});}
}
