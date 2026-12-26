// Greifen im Bild: findet das Funktionsteil unter Maus oder Finger (kleines Kennungsbild auf der Grafikkarte, mit Verdeckung und Fingerbreite) und führt es entlang seiner Bewegung.
import {istDeckel} from './deckel.js';
export function greifer(kern,liste,{canvas,deckel}){
 const {THREE,scene,camera}=kern,RAD=Math.PI/180,G=2;                   // Ebene G: alles, was anfassbar ist oder verdeckt
 const kenn=new THREE.ShaderMaterial({uniforms:{id:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float id;void main(){gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,0.,1.);}'});
 let sucht=false;const vor=function(){if(!sucht)return;kenn.side=this.userData.klappe?.w?THREE.DoubleSide:this.userData.mat.side;kenn.uniforms.id.value=this.userData.griff||0;kenn.uniformsNeedUpdate=true;};
 const NICHT=/^(lens|lenssmoke|glass|frit)$/;                          // Scheiben und Lampengläser verdecken nichts, nur die Türscheibe selbst ist anfassbar
 for(const p of kern.parts)for(const m of p.meshes){m.onBeforeRender=vor;if(!NICHT.test(m.userData.mat.name))m.layers.enable(G);}
 if(deckel)for(const q of deckel.mulden.children)q.onBeforeRender=vor;
 for(const gross of[false,true])liste.forEach((e,i)=>{if(e.gross!==gross||!e.bedienbar)return;for(const m of e.netze){if(istDeckel(e))m.userData.klappe=e;      // aufgeklappt sieht man die Rückseite, auch die ist anfassbar
   if(m.userData.griff)continue;m.userData.griff=i+1;if(/^scheibe/.test(e.id))m.layers.enable(G);}});
 const N=49,rt=new THREE.WebGLRenderTarget(N,N,{depthBuffer:true}),puf=new Uint8Array(N*N*4),cam=new THREE.PerspectiveCamera(),frei=new THREE.Color();
 function bild(x,y,r,mulden=false){                                                  // Umkreis r Bildpunkte um x,y, auf N x N Punkte
  const v=camera.view,R=kern.renderer,t=R.getRenderTarget(),a=R.getClearAlpha(),d=2*r+1;R.getClearColor(frei);cam.copy(camera);cam.layers.set(G);cam.setViewOffset(innerWidth,innerHeight,(v?.enabled?v.offsetX:0)+x-r,(v?.enabled?v.offsetY:0)+y-r,d,d);cam.updateMatrixWorld();
  const o=scene.overrideMaterial;scene.overrideMaterial=kenn;sucht=true;if(mulden)deckel.mulden.visible=true;R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(scene,cam);sucht=false;if(mulden)deckel.mulden.visible=false;scene.overrideMaterial=o;R.setRenderTarget(t);R.setClearColor(frei,a);
 }
 function werte(r){let best=null,bd=1e9;const h=(N-1)/2,k=(2*r+1)/N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=(j*N+i)*4,n=puf[q]+puf[q+1]*256;if(!n)continue;const e=liste[n-1],d=Math.hypot(i-h,j-h)*k+(e.gross?(r>10?14:3):0);if(e.gross&&Math.hypot(i-h,j-h)*k>1.6)continue;if(d<bd){bd=d;best=e;}}return best;}
 const S=new THREE.Vector3(),W=new THREE.Vector3(),P=new THREE.Vector3(),AX=new THREE.Vector3(),ray=new THREE.Raycaster(),nd=new THREE.Vector2();
 const px=(v,z)=>{z.copy(v).project(camera);z.x=(z.x+1)/2*innerWidth;z.y=(1-z.y)/2*innerHeight;return z;};
 return{
  /** Netz eines Umbauteils: verdeckt wie die Serie und gehört zu Eintrag i-1 der Liste (0 = zu keinem) */
  dazu(m,i){m.onBeforeRender=vor;if(!NICHT.test(m.userData.mat.name))m.layers.enable(G);m.userData.griff=i||undefined;},
  finde(x,y,finger){const r=finger?21:3;camera.updateMatrixWorld();bild(x,y,r);kern.renderer.readRenderTargetPixels(rt,0,0,N,N,puf);const e=werte(r);if(e&&!e.gross||!deckel?.bereit())return e;
   bild(x,y,r,true);kern.renderer.readRenderTargetPixels(rt,0,0,N,N,puf);return werte(r)||e;},
  wartet:false,
  async schwebe(x,y){if(this.wartet)return undefined;this.wartet=true;try{camera.updateMatrixWorld();bild(x,y,3);await kern.renderer.readRenderTargetPixelsAsync(rt,0,0,N,N,puf);const e=werte(3);if(e&&!e.gross||!deckel?.bereit())return e;bild(x,y,3,true);await kern.renderer.readRenderTargetPixelsAsync(rt,0,0,N,N,puf);return werte(3)||e;}catch{return null;}finally{this.wartet=false;}},
  punkt(e,x,y){nd.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(nd,camera);const h=ray.intersectObjects(e.netze,false)[0];return h?h.point.clone():e.mitteWelt(new THREE.Vector3());},
  // Bildweg je Einheit (Grad oder Meter) am Greifpunkt; der Punkt wandert mit dem Teil mit
  weg(e,punkt,ziel){const x=e.x,A=e.achse;if(x.art==='schieben')AX.copy(A);else AX.crossVectors(A,P.copy(punkt).sub(e.dreh)).multiplyScalar(RAD);const n=x.art==='schieben'?.02:2;px(punkt,S);const ax=S.x,ay=S.y;W.copy(punkt).addScaledVector(AX,n);px(W,S);ziel.x=(S.x-ax)/n;ziel.y=(S.y-ay)/n;return ziel;},
  bildpunkt:px,
  weg_(){rt.dispose();kenn.dispose();}
 };
}
