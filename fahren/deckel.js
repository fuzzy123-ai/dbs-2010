// Aufklappbare Deckel (Ablagefach, Handschuhfach, Klappen von Navigation und Tank, Sonnenblenden): Innenseite, wo das Modell keine hat, und Zuklappen über die offene Mulde.
export const istDeckel=e=>!e.gross&&e.x.art==='drehen'&&!e.x.taster&&Math.abs(e.voll)>=45&&/fach|klappe|blende/.test(e.id);
const OHNE_INNENSEITE=/^ablagefach$/,DUNKEL=/^(satinblack|black|plastic|filzschwarz)$/;
export function deckel(kern,liste){
 const {THREE}=kern,D=liste.filter(e=>istDeckel(e)&&e.bedienbar),innen=[],mulden=new THREE.Group(),I=new THREE.Matrix4();mulden.visible=false;mulden.matrixAutoUpdate=false;kern.scene.add(mulden);
 for(const e of D){
  // Innenseite: dieselbe Fläche, umgedreht, in einem dunklen Stoff desselben Bauteils. Eigenes Netz, damit Farben aus der Werkstatt nur die Außenseite treffen
  if(OHNE_INNENSEITE.test(e.id)){const teil=e.netze[0].userData.part,m0=teil.meshes.find(m=>!e.netze.includes(m)&&DUNKEL.test(m.userData.mat.name))||e.netze.find(m=>DUNKEL.test(m.userData.mat.name));
   if(m0)for(const m of e.netze){const g=m.geometry,n=new THREE.BufferGeometry(),N=g.attributes.normal,ix=g.index,z=ix?ix.count:g.attributes.position.count,J=new Uint32Array(z),R=new Float32Array(N.count*3);
    for(let i=0;i<z;i+=3){J[i]=ix?ix.getX(i):i;J[i+1]=ix?ix.getX(i+2):i+2;J[i+2]=ix?ix.getX(i+1):i+1;}for(let i=0;i<N.count;i++){R[i*3]=-N.getX(i);R[i*3+1]=-N.getY(i);R[i*3+2]=-N.getZ(i);}
    for(const k in m0.geometry.attributes)if(g.attributes[k])n.setAttribute(k,g.attributes[k]);n.setAttribute('position',g.attributes.position);n.setAttribute('normal',new THREE.BufferAttribute(R,3));n.setIndex(new THREE.BufferAttribute(J,1));
    const q=new THREE.Mesh(n,m0.userData.mat);q.name='Innenseite '+e.id;q.userData.hilfs=true;q.position.copy(m.position);q.quaternion.copy(m.quaternion);q.scale.copy(m.scale);q.visible=false;m.parent.add(q);innen.push({e,q,m0});}}
  // Mulde: der Deckel in geschlossener Lage, nie gezeichnet, nur für den Suchlauf in griff.js
  if(!/blende/.test(e.id))for(const m of e.netze){const q=new THREE.Mesh(m.geometry,m.userData.mat);q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false;q.frustumCulled=false;q.layers.set(2);q.userData={mat:{side:THREE.DoubleSide},griff:liste.indexOf(e)+1,e,m};mulden.add(q);}
 }
 const offen=e=>Math.abs(e.w)>Math.abs(e.voll)*.25;
 return{mulden,innen,
  /** Mulden offener Klappen für einen Suchlauf bereitstellen; false, wenn keine offen ist */
  bereit(){let da=false;for(const q of mulden.children){const{e,m}=q.userData;q.visible=offen(e)&&e.node.visible&&!!m.parent&&!!e.node.parent;if(!q.visible)continue;da=true;      // ein Umbau kann das Netz ausgebaut haben
    // Lage relativ zum Teil, dann in den geschlossenen Zustand: das Teil steht dort ohne eigene Drehung in seinem Elternknoten
    let n=m;while(n.parent&&n!==e.node&&!n.userData.fn)n=n.parent;I.copy(n.matrixWorld).invert().multiply(m.matrixWorld);q.matrixWorld.multiplyMatrices(n.parent.matrixWorld,I);}return da;},
  takt(zeigen){for(const{e,q,m0}of innen){const v=zeigen&&Math.abs(e.w)>.5;if(q.visible!==v)q.visible=v;if(v&&q.material!==m0.userData.mat)q.material=m0.userData.mat;}}
 };
}
