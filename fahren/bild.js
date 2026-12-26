// Kleines zweites Kamerabild: linkes Vorderrad von außen, solange im Cockpit gelenkt wird. Gleicher Zeichner, eigener Ausschnitt; gezeichnet werden nur die Teile um das Rad (Ebene 1).
import {calm} from '../app.js';
const RAD=/^(Felge vorn|Reifen vorn|Bremsscheibe vorn|Bremssattel vorn)$/,UM=/^(Kotflügel vorn|Frontschürze|Frontsplitter|Motorhaube|Scheinwerfer|Radhausschalen|Seitenkieme mit Zierstab|Seitenschweller|Tür|Außenspiegel|Radaufhängung vorn|Kühlergrill|Lufteinlass-Gitter)$/;
export function radbild(kern,bord){
 const {THREE,scene}=kern,cam=new THREE.PerspectiveCamera(30,1.5,.1,40),box=document.createElement('div'),zu=document.createElement('button'),wort=document.createElement('span'),C=new THREE.Color(),alt=new THREE.Color();
 box.id='fa-bild';box.hidden=true;zu.type='button';zu.textContent='×';zu.setAttribute('aria-label','Radbild ausblenden');wort.textContent='Vorderrad links';box.append(wort,zu);cam.layers.set(1);cam.fov=27;cam.position.set(-1.15,.56,2.45);cam.lookAt(.94,.37,.80);cam.updateMatrixWorld();
 const licht=scene.children.filter(o=>o.isLight||o.renderOrder===-1&&!o.layers.isEnabled(31)),netze=[],sammle=()=>{netze.length=0;for(const p of kern.parts){const r=RAD.test(p.name);if((r||UM.test(p.name))&&p.side!=='rechts')for(const m of p.meshes)netze.push(m);}};sammle();
 let an=true,zeit=0,da=false,alt_=0;zu.onclick=()=>{an=false;zeit=0;bord.version++;};
 return{box,netze,RAD,UM,get an(){return an;},set an(v){an=v;zeit=v?2:0;},get sichtbar(){return da;},
  einrichten(v){if(v)sammle();for(const m of netze)v?m.layers.enable(1):m.layers.disable(1);for(const l of licht)v?l.layers.enable(1):l.layers.disable(1);if(v)document.body.append(box);else{box.remove();box.hidden=true;da=false;zeit=0;}},
  takt(dt,innen){const l=bord.A.lenk;if(Math.abs(l-alt_)>.002){alt_=l;zeit=2.6;}else zeit=Math.max(0,zeit-dt);const w=innen&&an&&zeit>0;if(w!==da){da=w;box.hidden=!w;return true;}return false;},
  male(){if(!da)return;const r=box.getBoundingClientRect(),R=kern.renderer,a=R.getClearAlpha();if(!r.width)return;R.getClearColor(alt);C.set(0x24262a);cam.aspect=r.width/r.height;cam.updateProjectionMatrix();const y=innerHeight-r.bottom;R.setScissorTest(true);R.setScissor(r.left,y,r.width,r.height);R.setViewport(r.left,y,r.width,r.height);R.setClearColor(C,1);const inf=R.info.autoReset;R.render(scene,cam);R.setScissorTest(false);R.setViewport(0,0,innerWidth,innerHeight);R.setClearColor(alt,a);R.info.autoReset=inf;}
 };
}
