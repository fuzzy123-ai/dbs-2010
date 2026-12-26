// Abschnitt Einzelteile: Liste, Antippen, Infobox. Das gewählte Teil kommt nach vorn, der Rest tritt hinter einen dunklen Schleier zurück.
import {THREE,parts,camera,controls,state,wake,ease,layout} from './viewer.js';
import {GROUPS,FACTS,OEFFNEN} from './parts.js';
import {$,app,calm} from './app.js';
const nb='\u00a0',R=Math.PI/180,el=(t,txt,p)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;p?.append(e);return e;};
export function einzelteile(kern,{flaeche,oeffne}){
 const gruppen=new Map(),liste=$('teil-liste'),info=$('teil-info');
 for(const p of parts){if(!gruppen.has(p.name))gruppen.set(p.name,[]);gruppen.get(p.name).push(p);}
 const namen=[];for(const[g,n]of Object.entries(GROUPS)){const L=[...gruppen].filter(([,q])=>q[0].g===g).map(([k])=>k).sort((a,b)=>a.localeCompare(b,'de'));if(!L.length)continue;const og=el('optgroup',null,liste);og.label=n;for(const k of L){const o=el('option',k,og);o.value=k;namen.push(k);}}
 let name='',teil=null,vor=null,k=0,ziel=0,dreh=[0,0],soll=[0,0];
 // Schleier: füllt das Bild hinter dem gewählten Teil
 const schleier=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x15171a,transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false}));schleier.renderOrder=50;schleier.visible=false;schleier.frustumCulled=false;kern.scene.add(schleier);
 const DURCHMESSER={'Bremsscheibe vorn':398,'Bremsscheibe hinten':360};      // Nennmaß wie im Text darüber; das gemessene Maß weicht um wenige Millimeter ab und ist auf 5 mm gerundet
 const masse=p=>{const g=p.box.getSize(new THREE.Vector3()),D=p.meshes.some(m=>m.userData.umbau)?0:DURCHMESSER[p.name],r=x=>{const m=x*1000;return D&&Math.abs(m-D)<6?D:m<60?Math.round(m):Math.round(m/5)*5;};return[g.x,g.z,g.y].map(r).join(nb+'×'+nb)+nb+'mm';};
 function zeigeInfo(){
  info.replaceChildren();if(!name){el('p',`${namen.length} Bauteile. Ein Teil im Bild antippen oder aus der Liste wählen.`,info);return;}
  // umgebaut: Name und Text des Umbauteils
  const L=gruppen.get(name),um=kern.umbau?.info(teil||L[0]);el('h3',um?.ganz?um.name:name,info);el('p',um?.haupt?`Ein Stück davon. Das größere steht unter „${um.haupt}“.`:um?.ganz?um.text:FACTS[name]||'',info);const d=el('dl',null,info),z=(a,b)=>{el('dt',a,d);el('dd',b,d);};
  if(um?.ganz)z('Ersetzt',name);else if(um)z('Umbau',um.name);if(um)z('Satz',um.satz);z('Baugruppe',GROUPS[L[0].g]);z('Maße',masse(teil||L[0]));if(L.length>1)z('Anzahl',L.length===2&&L.some(p=>p.side)?'2, links und rechts':String(L.length));
  const r=el('div',null,info);r.className='leiste';const zu=el('button','Zurücklegen',r);zu.onclick=()=>{waehle('');liste.focus({preventScroll:true});};
  const o=OEFFNEN[name];if(o==='motor'||o==='getriebe'){const b=el('button','Geöffnet ansehen',r);b.onclick=()=>oeffne(o);}
 }
 // Ein Teil kommt mit seiner Außenseite nach vorn: Heckteile schräg von hinten, rechte Teile schräg von rechts
 function schoensteSeite(p){const re=p.side==='rechts',hinten=p.mitte.x>3.9,will=hinten?(re?128:52):re?214:null;if(will==null)return[0,0];const l=P.copy(camera.position).sub(controls.target),d=(Math.atan2(l.x,l.z)/R-will)%360;return[(d>180?d-360:d<-180?d+360:d)*R,0];}
 function waehle(n,genau=null){
  if(n&&!da(n))return;if(n===name&&(!genau||genau===teil))return;if(teil&&teil!==genau){vor=teil;entlassen(vor);}name=n;liste.value=n;
  if(!n){ziel=0;}else{const L=gruppen.get(n);teil=genau||L.find(p=>p.side==='links'&&p.meshes.length)||L.find(p=>p.meshes.length)||L[0];k=0;ziel=1;dreh=schoensteSeite(teil);soll=dreh.slice();for(const m of teil.meshes)m.userData.vorn=true;}
  zeigeInfo();layout();}
 function entlassen(p){for(const m of p.meshes){m.userData.vorn=false;m.renderOrder=m.userData.order||0;}p.node.quaternion.identity();}
 // Ein Umbau kann Teile ganz ersetzen (Leuchten, Spiegel): was nicht am Auto ist, steht nicht zur Wahl
 const da=n=>gruppen.get(n)?.some(p=>p.meshes.length);
 const schritt=d=>{let i=namen.indexOf(name);if(i<0)i=d>0?-1:namen.length;for(let q=0;q<namen.length;q++){i=(i+d+namen.length)%namen.length;if(da(namen[i])){waehle(namen[i]);return;}}};
 kern.umbau?.hoer(()=>{for(const o of liste.querySelectorAll('option'))if(o.value)o.hidden=o.disabled=!da(o.value);if(name&&teil){for(const m of teil.meshes)m.userData.vorn=true;zeigeInfo();}});
 liste.onchange=()=>waehle(liste.value);$('teil-vor').onclick=()=>schritt(-1);$('teil-nach').onclick=()=>schritt(1);
 const Q=new THREE.Quaternion(),Q1=new THREE.Quaternion(),P=new THREE.Vector3(),F=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),C=new THREE.Vector3(),Z=new THREE.Vector3();
 function lege(){                                       // nach kern.layout(): Teil auf dem Weg nach vorn, Schleier dahinter
  if(!teil||k<=0){schleier.visible=false;return;}
  const A=flaeche(),q=ease(k),r=teil.box.getSize(P).length()/2,th=Math.tan(camera.fov*R/2),px=innerHeight/2/th,frei=Math.min(A.r-A.l,(A.b-A.t))*.5*.94,D=Math.max(r*1.6,r*px/frei/.92);      // Abstand, bei dem die Hüllkugel in die freie Fläche passt
  camera.updateMatrixWorld();const e=camera.matrixWorld.elements;X.set(e[0],e[1],e[2]);Y.set(e[4],e[5],e[6]);F.set(-e[8],-e[9],-e[10]);const v=camera.view,ox=v?.enabled?v.offsetX:0,oy=v?.enabled?v.offsetY:0,mx=(A.l+A.r)/2-innerWidth/2+ox,my=(A.t+A.b)/2-innerHeight/2+oy;
  C.copy(camera.position).addScaledVector(F,D).addScaledVector(X,mx/px*D).addScaledVector(Y,-my/px*D);
  Q.setFromAxisAngle(Y,dreh[0]).premultiply(Q1.setFromAxisAngle(X,dreh[1]));
  const n=teil.node,l=n.userData.lage;Z.copy(teil.mitte).add(l).lerp(C,q);n.quaternion.identity().slerp(Q,q);n.position.copy(Z).sub(P.copy(teil.mitte).applyQuaternion(n.quaternion));
  const Ds=Math.max(D,F.dot(Z.sub(camera.position)))+r*1.15,hoehe=2*th*Ds*1.6;schleier.visible=true;schleier.position.copy(camera.position).addScaledVector(F,Ds);schleier.quaternion.copy(camera.quaternion);schleier.scale.set(hoehe*camera.aspect*1.2,hoehe*1.2,1);schleier.material.opacity=.80*q;schleier.position.addScaledVector(X,ox/px*Ds).addScaledVector(Y,-oy/px*Ds);
 }
 return{
  namen,waehle,schritt,lege,get name(){return name;},get teil(){return teil;},get aktiv(){return!!teil;},
  zieh(dx,dy){if(!name)return false;soll[0]+=dx*.008;soll[1]=Math.max(-1.3,Math.min(1.3,soll[1]+dy*.008));wake();return true;},
  start:zeigeInfo,
  takt(dt){if(!teil)return false;const v=calm||app.sofort?1:dt/.55,a=k;k=ziel>k?Math.min(ziel,k+v):Math.max(ziel,k-v);const f=calm?1:1-Math.exp(-dt*14),x=(soll[0]-dreh[0])*f,y=(soll[1]-dreh[1])*f;dreh[0]+=x;dreh[1]+=y;
   if(k<=0&&!ziel){entlassen(teil);teil=null;schleier.visible=false;layout();return true;}return a!==k||Math.abs(x)+Math.abs(y)>1e-4;}
 };
}
