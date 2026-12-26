// Spiegel im Cockpit: jeder zeigt das echte Bild nach hinten. Gezeichnet wird nur, wenn sich Kopf, Spiegel oder Licht geändert haben und wieder Ruhe ist, höchstens ein Spiegel je Bild.
// Der Ausschnitt entsteht vor dem Hauptbild in einer Ecke der Zeichenfläche und wird von dort kopiert; so braucht kein Material ein zweites Programm.
export function spiegelbilder(kern,liste,bord){
 const {THREE,scene,camera}=kern,R=kern.renderer,s=bord.ist,L=[],cam=new THREE.PerspectiveCamera(),grund=new THREE.Color(0x202226),alt=new THREE.Color();
 const V=()=>new THREE.Vector3(),n=V(),c=V(),zu=V(),e1=V(),v=V(),re=V(),ho=V(),eb=new THREE.Plane(),eb4=new THREE.Vector4(),q4=new THREE.Vector4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),alteLage=new THREE.Vector4(),alterSchnitt=new THREE.Vector4(),ort=new THREE.Vector2();
 const flaeche=(B,H)=>{const t=new THREE.FramebufferTexture(B,H);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;};
 for(const e of liste){const innen=/^innenspiegel/.test(e.id),aussen=e.id==='spiegelglas';if(!innen&&!aussen)continue;const netze=e.netze.filter(m=>/mirror/.test(m.userData.mat.name));if(!netze.length)continue;
  const box=new THREE.Box3();for(const m of netze){m.geometry.computeBoundingBox();const h=m.matrixWorld.clone().premultiply(e.node.matrixWorld.clone().invert());box.union(m.geometry.boundingBox.clone().applyMatrix4(h));}
  const B=innen?512:256,H=innen?144:192,tex=flaeche(B,H);
  // blend: Der Blick streift außen flach über den Lack, der dann das helle Studiolicht spiegelt; gedämpft bleibt die Wagenfarbe erkennbar
  const mat=new THREE.ShaderMaterial({uniforms:{bild:{value:tex},pm:{value:new THREE.Matrix4()},hell:{value:0},blend:{value:innen?0:1.7}},vertexShader:'uniform mat4 pm;varying vec4 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=pm*w;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:'uniform sampler2D bild;uniform float hell,blend;varying vec4 p;void main(){vec2 u=p.xy/p.w*.5+.5;vec3 c=texture2D(bild,clamp(u,.004,.996)).rgb;c/=1.+blend*dot(c,vec3(.3,.59,.11));gl_FragColor=vec4(mix(vec3(.05,.052,.056),c*vec3(.90,.93,.96)+vec3(.012,.014,.016),hell),1.);}',toneMapped:false});
  L.push({e,innen,q:e.lr,netze,box,B,H,voll:[B,H],tex,mat,auge:V().set(1e9,0,0),k:'',ort:V()});}
 let an=false,ruhe=0,version=-1;const letzt=V();
 function richte(l){                                                   // Spiegelebene: in Mittelstellung sieht der Fahrer gerade nach hinten, die Verstellung dreht sie
  l.box.getCenter(c).applyMatrix4(l.e.node.matrixWorld);zu.copy(camera.position).sub(c).normalize();n.set(1,l.innen?-.03:-.05,l.innen?-.05:l.q==='l'?.06:-.09).normalize().add(zu).normalize();
  const x=l.innen?bord.s.isx*7:s['spx_'+l.q]*6,y=l.innen?bord.s.isy*5+(Math.abs(bord.s.innenspiegel)>.4?5:0):s['spy_'+l.q]*5;n.applyQuaternion(Q.setFromAxisAngle(Y,-x*Math.PI/180)).applyQuaternion(Q.setFromAxisAngle(v.crossVectors(Y,n).normalize(),-y*Math.PI/180));
 }
 function male(l){
  richte(l);const d=v.copy(camera.position).sub(c).dot(n);if(d<.02)return false;e1.copy(camera.position).addScaledVector(n,-2*d);cam.position.copy(e1);cam.up.copy(Y);cam.lookAt(c);cam.updateMatrixWorld();
  re.setFromMatrixColumn(cam.matrixWorld,0);ho.setFromMatrixColumn(cam.matrixWorld,1);let bx=.01,by=.01;for(let i=0;i<8;i++){v.set(i&1?l.box.max.x:l.box.min.x,i&2?l.box.max.y:l.box.min.y,i&4?l.box.max.z:l.box.min.z).applyMatrix4(l.e.node.matrixWorld).sub(c);bx=Math.max(bx,Math.abs(v.dot(re)));by=Math.max(by,Math.abs(v.dot(ho)));}
  const w=e1.distanceTo(c);cam.fov=2*Math.atan(by*1.12/w)*180/Math.PI;cam.aspect=bx/by;cam.near=.05;cam.far=20;cam.updateProjectionMatrix();
  // Vordere Schnittebene schräg auf die Spiegelfläche legen, damit das Gehäuse nicht im Bild steht
  l.mat.uniforms.pm.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);eb.setFromNormalAndCoplanarPoint(n,v.copy(c).addScaledVector(n,l.innen?.022:.035)).applyMatrix4(cam.matrixWorldInverse);eb4.set(eb.normal.x,eb.normal.y,eb.normal.z,eb.constant);const P=cam.projectionMatrix.elements;
  q4.set((Math.sign(eb4.x)+P[8])/P[0],(Math.sign(eb4.y)+P[9])/P[5],-1,(1+P[10])/P[14]);eb4.multiplyScalar(2/eb4.dot(q4));P[2]=eb4.x;P[6]=eb4.y;P[10]=eb4.z+1-.002;P[14]=eb4.w;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const a=R.getClearAlpha(),pr=R.getPixelRatio();R.getClearColor(alt);R.getViewport(alteLage);R.getScissor(alterSchnitt);const st=R.getScissorTest(),b=l.B/pr,h=l.H/pr;R.setViewport(0,0,b,h);R.setScissor(0,0,b,h);R.setScissorTest(true);R.setClearColor(grund,1);
  for(const m of l.netze)m.visible=false;R.render(scene,cam);for(const m of l.netze)m.visible=true;R.copyFramebufferToTexture(l.tex,ort);R.setScissorTest(st);R.setScissor(alterSchnitt);R.setViewport(alteLage);R.setClearColor(alt,a);l.mat.uniforms.hell.value=l.innen&&Math.abs(bord.s.innenspiegel)>.4?.38:1;return true;
 }
 // Auch wenn nur der Rand des Spiegels ins Bild ragt (Handy hochkant)
 const imBild=l=>{let x0=9,x1=-9,y0=9,y1=-9;for(let i=0;i<8;i++){v.set(i&1?l.box.max.x:l.box.min.x,i&2?l.box.max.y:l.box.min.y,i&4?l.box.max.z:l.box.min.z).applyMatrix4(l.e.node.matrixWorld).project(camera);if(v.z>1)return false;x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}return x1>-1&&x0<1&&y1>-1&&y0<1;};
 // Schmale Zeichenfläche (Handy mit gesenkter Auflösung): kleineres Spiegelbild statt gar keinem
 const passe=l=>{const[B0,H0]=l.voll,f=Math.min(1,R.domElement.width/B0,R.domElement.height/H0),B=Math.max(1,Math.floor(B0*f)),H=Math.max(1,Math.floor(H0*f));if(B===l.B&&H===l.H)return;l.tex.dispose();l.B=B;l.H=H;l.mat.uniforms.bild.value=l.tex=flaeche(B,H);l.k='';};
 return{L,
  an(){if(an)return;an=true;version=-1;for(const l of L)l.k='';},
  aus(){if(!an)return;an=false;for(const l of L)for(const m of l.netze)m.material=m.userData.mat;},
  anwenden(){if(an)for(const l of L)if(l.k)for(const m of l.netze)if(m.material!==kern.ghost)m.material=l.mat;},
  ist:m=>an&&L.some(l=>l.netze.includes(m)),
  takt(dt,innen,fliegt){if(!innen||fliegt||!L.length){this.aus();return false;}this.an();
   if(letzt.distanceToSquared(camera.position)>1e-6||version!==bord.version){letzt.copy(camera.position);version=bord.version;ruhe=0;}ruhe+=dt;if(ruhe<.12)return false;
   const S=bord.licht,licht=[S.innen>.5,S.armatur>.3,S.brems,S.stand,bord.s.tuer_l,bord.s.tuer_r].join();
   for(const l of L){passe(l);const k=[camera.position.x.toFixed(2),camera.position.y.toFixed(2),camera.position.z.toFixed(2),l.innen?[bord.s.isx.toFixed(2),bord.s.isy.toFixed(2),bord.s.innenspiegel]:[s['spx_'+l.q].toFixed(2),s['spy_'+l.q].toFixed(2),s.angeklappt,s['tuer_'+l.q].toFixed(1)],licht].join('|');if(k===l.k)continue;
    if(!imBild(l))continue;l.k=k;if(male(l))for(const m of l.netze)m.material=l.mat;return true;}
   return false;}
 };
}
