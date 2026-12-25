// Körperliche Pfeile für den Kraftweg. Eine einzige Geometrie, die der Grafikprozessor streckt und biegt: alle Pfeile zusammen sind ein Zeichenaufruf.
// Runder Querschnitt = Kraft, flaches Band mit abgerundeten Kanten = Bewegung.
import * as THREE from 'three';
import {TONKURVE} from './kraftweg-bild.js';
/** Längsprofil: h 0 Schaft | 1 Spitze, t Anteil im Abschnitt, f Breite (Schaft 1), d Dicke, na/nr Normale, k Rundung längs in Schaftdicken */
function geometrie(){
 const P=[],add=(h,t,f,d,na,nr,k=0)=>P.push([h,t,f,d,na,nr,k]);
 add(0,0,0,0,-1,0);for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;add(0,0,i?.45+.55*Math.sin(a):.45,i?.45+.55*Math.sin(a):.45,-Math.cos(a),Math.sin(a),.55*(1-Math.cos(a)));}
 const n=34;for(let i=1;i<=n;i++)add(0,i/n,1,1,0,1);
 add(1,0,1,1,-1,0);add(1,0,1.86,1,-1,0);for(let i=1;i<=3;i++){const a=i/3*Math.PI/2*.80;add(1,0,1.86+.24*Math.sin(a),1,-Math.cos(a),Math.sin(a),.24*(1-Math.cos(a)));}
 for(let i=0;i<=9;i++)add(1,.05+i/9*.90,2.1*(1-(.02+i/9*.90)),1,2,1);
 add(1,.985,.07,.5,1,.55);add(1,1,0,0,1,0);
 // Ring: vier Viertelkreise mit verdoppelten Nahtstellen, damit aus dem Kreis ein Band mit runden Kanten wird
 const Q=[];for(let q=0;q<4;q++)for(let i=0;i<=3;i++){const a=(q+i/3)*Math.PI/2;Q.push([Math.cos(a),Math.sin(a),q===0||q===3?1:-1,q<2?1:-1]);}
 const m=Q.length,A=new Float32Array(P.length*m*3),N=new Float32Array(P.length*m*3),B=new Float32Array(P.length*m*4),C=new Float32Array(P.length*m*2),I=[];let j=0;
 P.forEach((p,i)=>Q.forEach((q,k)=>{A.set([p[1],q[0],q[1]],j*3);N.set([p[4],p[5],p[6]],j*3);B.set([p[0],p[2],p[3],0],j*4);C.set([q[2],q[3]],j*2);j++;if(i<P.length-1){const a=i*m+k,b=i*m+(k+1)%m,c=a+m,d=b+m;I.push(a,b,c,b,d,c);}}));
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('pProf',new THREE.BufferAttribute(B,4));g.setAttribute('pEck',new THREE.BufferAttribute(C,2));g.setIndex(I);return g;
}
const KOPF=`attribute vec4 pProf,pForm,pTon;attribute vec2 pEck,pArt;varying vec4 vTon;varying float vLauf;
vec3 pOrt,pNorm;
// pForm: Länge, Biegeradius (0 gerade), halbe Dicke, Verjüngung am Ende; pArt: Band 0..1, Bandbreite im Verhältnis zur Dicke
void biege(){float L=pForm.x,w=pForm.z,fl=pArt.x,br=mix(1.,pArt.y,fl),kopf=min(w*mix(5.0,pArt.y*2.9,fl),L*.62),l=pProf.x<.5?position.x*(L-kopf)+normal.z*w:L-kopf+position.x*kopf+normal.z*w;
 float tail=pProf.x<.5?mix(pForm.w,1.,smoothstep(0.,1.,position.x)):mix(1.,.72,fl),fb=pProf.y*tail,rund=w*mix(fb,pProf.x<.5?pProf.z*min(1.,.35+.65*tail):br*fb*.36,fl),breit=max(0.,w*br*fb-rund)*fl;
 vec2 q=position.yz,uv=vec2(q.x*rund,q.y*rund+pEck.y*breit);float na=normal.x,nr=normal.y;if(na>1.5){float st=2.1*mix(1.,.72,fl)*w*br/kopf*mix(1.,.36+.64*abs(q.y),fl);na=st;nr=1.;}
 vec3 n=normalize(vec3(na,nr*q.x,nr*q.y)+1e-5);
 if(pForm.y>0.){float a=l/pForm.y,c=cos(a),s=sin(a);pOrt=vec3((pForm.y+uv.x)*c,(pForm.y+uv.x)*s,-uv.y);pNorm=vec3(-s*n.x+c*n.y,c*n.x+s*n.y,-n.z);}
 else{pOrt=vec3(l,uv.x,uv.y);pNorm=n;}vTon=pTon;vLauf=l/L;}
`;
export class Pfeile{
 constructor(max=64){
  const g=geometrie();this.max=max;const neu=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a.array;};
  this.form=neu('pForm',4);this.ton=neu('pTon',4);this.art=neu('pArt',2);this.attr=[g.attributes.pForm,g.attributes.pTon,g.attributes.pArt];
  const m=this.stoff=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.52,metalness:0,envMapIntensity:.72,toneMapped:false});
  m.onBeforeCompile=s=>{s.vertexShader=KOPF+s.vertexShader.replace('#include <beginnormal_vertex>','biege();vec3 objectNormal=pNorm;').replace('#include <begin_vertex>','vec3 transformed=pOrt;');
   s.fragmentShader='varying vec4 vTon;varying float vLauf;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vTon.rgb*(.55+.45*smoothstep(0.,.55,vLauf));')
    .replace('#include <opaque_fragment>','{float nv=saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=vTon.rgb*vTon.a*(.35+.65*nv)*(.45+.55*vLauf);}\n#include <opaque_fragment>').replace('#include <tonemapping_fragment>',TONKURVE);};
  m.customProgramCacheKey=()=>'kraftweg-pfeil';
  // Verdeckte Stücke scheinen schwach durch: so bleibt auch ein Pfeil zwischen den Zahnrädern ganz lesbar
  const h=this.hinten=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth,uniforms:{},vertexShader:KOPF+'varying float vK,vN;void main(){biege();vK=pArt.x;vec4 p=modelViewMatrix*instanceMatrix*vec4(pOrt,1.);vN=abs(normalize(normalMatrix*mat3(instanceMatrix)*pNorm).z);gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec4 vTon;varying float vLauf,vK,vN;void main(){gl_FragColor=vec4(vTon.rgb*(.75+.35*vN),mix(.66,.10,vK)*(.35+.65*vLauf));\n#include <colorspace_fragment>\n}'});
  const o=this.bild=new THREE.InstancedMesh(g,m,max);o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.raycast=()=>{};o.name='Pfeile';this.n=0;this.M=o.instanceMatrix.array;o.count=0;
  const d=this.durch=new THREE.InstancedMesh(g,h,max);d.instanceMatrix=o.instanceMatrix;d.frustumCulled=false;d.raycast=()=>{};d.renderOrder=9;d.count=0;}
 beginne(){this.n=0;}
 /** o Ursprung, x/y/z Achsen (gerade: x = Richtung; gebogen: z = Drehachse, x = Richtung zum Pfeilende) */
 lege(ox,oy,oz,x,y,z,laenge,radius,dicke,schwund,band,breite,rgb,glut){
  if(this.n>=this.max)return;const i=this.n++,M=this.M,k=i*16;M[k]=x.x;M[k+1]=x.y;M[k+2]=x.z;M[k+3]=0;M[k+4]=y.x;M[k+5]=y.y;M[k+6]=y.z;M[k+7]=0;M[k+8]=z.x;M[k+9]=z.y;M[k+10]=z.z;M[k+11]=0;M[k+12]=ox;M[k+13]=oy;M[k+14]=oz;M[k+15]=1;
  const f=this.form,t=this.ton;f[i*4]=laenge;f[i*4+1]=radius;f[i*4+2]=dicke;f[i*4+3]=schwund;t[i*4]=rgb[0];t[i*4+1]=rgb[1];t[i*4+2]=rgb[2];t[i*4+3]=glut;this.art[i*2]=band;this.art[i*2+1]=breite;}
 fertig(){const o=this.bild;o.count=this.durch.count=this.n;o.visible=this.durch.visible=this.n>0;if(!this.n)return;o.instanceMatrix.needsUpdate=true;for(let i=0;i<3;i++)this.attr[i].needsUpdate=true;}
 weg(){this.bild.geometry.dispose();this.stoff.dispose();this.hinten.dispose();this.bild.dispose();}
}
