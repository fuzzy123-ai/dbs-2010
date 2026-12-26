// Kraftweg, Bildteil: eigene, zusammengefasste Netze der Teile im Kraftfluss (die Vorlagen bleiben unberührt), Glasauto, Straße und der Stoff,
// der Teile nach Drehmoment tönt und Lichtpulse hindurchlaufen lässt. Ein Programm für alle Teile, je Zone nur andere Werte.
import * as THREE from 'three';
import {verschmelzeRoh,vereinfacheRoh} from './fluss-netz.js';
import {roh,netz} from './fluss.js';
const NAME=o=>o.userData?.name||'';
/** Auftrag für fluss-netz.js. eigen=true: nur die benutzten Stücke, kopiert, damit sie in den Worker übergehen können */
function auftrag(teile,glatt,eigen){
 return teile.map(({mesh,matrix,still})=>{const g=mesh.geometry,c=g.attributes.position.count,x=g.index?.array||null,f=n=>{const a=g.attributes[n];if(!a)return null;const r=roh(a);if(eigen){r[0]=r[0].slice(r[2],r[2]+(c-1)*r[1]+a.itemSize);r[2]=0;}return r;};
  return{c,p:f('position'),n:f('normal'),ao:glatt?null:f('_ao'),m:matrix.elements.slice(),q:new THREE.Matrix3().getNormalMatrix(matrix).elements,spiegel:matrix.determinant()<0,w:glatt?null:stoffwerte(mesh),still:!!still,x:eigen&&x?x.slice():x};});}
function fuelle(g,{P,N,F,S,I,K}){const A=(n,f,k,norm)=>g.setAttribute(n,new THREE.BufferAttribute(f,k,norm));A('position',P,3);A('normal',N,4,true);if(F){A('kFarbe',F,4,true);A('kArt',S,4,true);}g.setIndex(new THREE.BufferAttribute(I,1));if(K)g.boundingSphere=new THREE.Sphere(new THREE.Vector3(K[0],K[1],K[2]),K[3]);return g;}
/** Fasst Netze zu einer Geometrie zusammen: Farbe, Rauheit, Metall und Verdeckung stehen je Eckpunkt. teile [{mesh,matrix,still}], still = trägt kein Drehmoment und bleibt dunkel, glatt = nur Form */
export const verschmelze=(teile,glatt=false)=>fuelle(new THREE.BufferGeometry(),verschmelzeRoh(auftrag(teile,glatt),glatt));
/** Dasselbe im Worker: die Geometrie kommt sofort und leer zurück und ist gefüllt, wenn fertig() erfüllt ist. raster (Meter) >0 vergröbert, das reicht für Glas */
const laufend=new Set();
export function verschmelzeDann(teile,glatt=false,raster=0){const g=new THREE.BufferGeometry(),p=netz({T:auftrag(teile,glatt,true),glatt,raster}).then(r=>fuelle(g,r));laufend.add(p);p.finally(()=>laufend.delete(p)).catch(()=>{});return g;}
export const fertig=()=>Promise.all(laufend);
const ANDERS={schnitt:[.17,.175,.18,.5,.6],carbon2:[.050,.054,.060,.34,.55],tyre:[.030,.030,.032,.78,0]};      // Schnittflächen hier neutral: Rot ist die Kraft
function stoffwerte(mesh){const m=(mesh.userData.mat||mesh.material),n=m.name,x=ANDERS[n],c=x||[m.color.r,m.color.g,m.color.b,m.roughness??.5,m.metalness??0];return[255*Math.sqrt(Math.min(1,c[0])),255*Math.sqrt(Math.min(1,c[1])),255*Math.sqrt(Math.min(1,c[2])),255*c[3],255*c[4]];}
/** Netze unter einem Knoten mit ihrer Lage relativ zu ihm; weiter() entscheidet, ob ein benannter Kindknoten dazugehört. Die Hilfsnetze der durchsichtigen Karosserie (technik-haupt.js, userData.tiefe) sind keine Bauteile und bleiben draußen */
export function netze(wurzel,weiter=()=>true,aus=[],M=new THREE.Matrix4()){
 for(const c of wurzel.children){if(c===wurzel.userData.tiefe||NAME(c)&&!weiter(NAME(c),c))continue;const X=c.matrixAutoUpdate?new THREE.Matrix4().compose(c.position,c.quaternion,c.scale):c.matrix.clone();const L=c.userData?.fn?M.clone():M.clone().multiply(X);if(c.isMesh)aus.push({mesh:c,matrix:L});netze(c,weiter,aus,L);}
 return aus;
}

// ---------------------------------------------------------------- Stoff der Zonen
const linear=(q,z)=>z.setRGB(q[0],q[1],q[2],THREE.SRGBColorSpace);
export {linear};
/** Eigene Tonkurve: die des Autos zieht kräftiges Rot ins Rosa. Hier bleibt die Farbe satt, dunkle Teile bekommen denselben Kontrast. */
export const TONKURVE=`{vec3 x=max(gl_FragColor.rgb,0.);float m=max(max(x.r,x.g),max(x.b,1e-4)),g=1.-exp(-m*1.45);vec3 e=pow(mix(vec3(1.)-exp(-x*1.45),x*(g/m),.72),vec3(1./2.2));e=mix(e,e*e*(3.-2.*e),.45);gl_FragColor.rgb=pow(e,vec3(2.2));}`;
export function zone(){return{kTon:{value:new THREE.Color(1,.5,.1)},kKraft:{value:0},kSicht:{value:1},kMisch:{value:.95},kPuls:{value:new THREE.Vector4(2,0,0,.03)},kA:{value:new THREE.Vector3()},kB:{value:new THREE.Vector4()},kGlut:{value:1}};}
const VK=`attribute vec4 kFarbe;attribute vec4 kArt;varying vec4 vF;varying vec2 vS;varying vec3 vW;varying float vE;
#ifdef EINZEL
attribute float kE;
#endif
`,FK=`varying vec4 vF;varying vec2 vS;varying vec3 vW;varying float vE;uniform vec3 kTon,kA;uniform vec4 kPuls,kB;uniform float kKraft,kMisch,kSicht,kGlut;\n`;
export function stoff(z,einzel=false){
 const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.4,metalness:1,envMapIntensity:1,toneMapped:false});if(einzel)m.defines.EINZEL='';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,z);
  s.vertexShader=VK+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{vec4 w=vec4(transformed,1.);vF=kFarbe;vS=kArt.xy;
vE=kArt.z;
#ifdef EINZEL
vE*=kE;
#endif
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
vW=(modelMatrix*w).xyz;}`);
  s.fragmentShader=FK+s.fragmentShader
   .replace('#include <color_fragment>',`float kk=kKraft*vE;{vec3 c=vF.rgb*vF.rgb;float hl=sqrt(dot(c,vec3(.2126,.7152,.0722)));diffuseColor.rgb=mix(c*kSicht,pow(kTon,vec3(1.30))*(.06+.62*hl)+kTon*.03,smoothstep(0.,.62,kk)*kMisch);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vS.x,max(vS.x,.30),kk);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(vS.y,max(vS.y,.92),kk*step(.3,kMisch));')
   .replace('#include <aomap_fragment>',`{float ao=mix(pow(vF.a,.85),1.,.25);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=ao;reflectedLight.directSpecular*=ao;}`)
   .replace('#include <opaque_fragment>',`{ // innere Glut am Rand, dazu Lichtpulse entlang des Wegs: kPuls = 1/Abstand, Phase, Helligkeit, Breite (m)
float nv=saturate(dot(normal,normalize(vViewPosition))),r=1.-nv;vec3 q=vW-kA;float s=dot(q,kB.xyz)+(kB.w>0.?length(q.xy)*kB.w:0.)+(kB.w<0.?length(q.yz)*kB.w:0.);
float d=(fract(s*kPuls.x-kPuls.y)-.62)/kPuls.x,b=kPuls.w,p=d>0.?exp(-d*d/(b*b*.35)):exp(d/(b*1.7));
outgoingLight+=kTon*kk*kGlut*(.050+.42*r*r*r);outgoingLight+=mix(kTon,vec3(1.,.90,.72)*dot(kTon,vec3(.4,.4,.2)),.30)*p*kPuls.z*kk*kGlut*(.25+.75*nv);}
#include <opaque_fragment>`).replace('#include <tonemapping_fragment>',TONKURVE);};
 m.customProgramCacheKey=()=>'kraftweg-teil';return m;
}

// ---------------------------------------------------------------- Glas: erst nur Tiefe, dann die vorderste Fläche
const VG=`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`;
export function glas(geo,ordnung,farbe,staerke){
 const g=new THREE.Group(),a=new THREE.Mesh(geo,new THREE.ShaderMaterial({colorWrite:false,transparent:true,side:THREE.DoubleSide,vertexShader:VG,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(farbe)},k:{value:staerke}},vertexShader:VG,
  fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float k;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float f=1.-abs(dot(N,normalize(v)));gl_FragColor=vec4(c*(.7+.4*max(0.,N.y)),(.018+.030*max(0.,N.y)+.42*pow(f,3.4))*k);}`});
 const b=new THREE.Mesh(geo,m);a.renderOrder=ordnung;b.renderOrder=ordnung+1;a.raycast=b.raycast=()=>{};g.add(a,b);g.k=m.uniforms.k;g.c=m.uniforms.c;return g;
}
/** Straße unter der Hinterachse: körniger Asphalt, läuft unter dem Auto durch, blendet zum Rand aus */
export function strasse(){
 const u={x0:{value:0},k:{value:1},weit:{value:new THREE.Vector4(2.3,0,2.5,1.45)}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying vec3 w;uniform float x0,k;uniform vec4 weit;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vec2(w.x-x0,w.z);float px=length(fwidth(p));float korn=mix(.5,n(p*230.),smoothstep(.008,.002,px)),grob=n(p*9.)*.6+n(p*31.)*.4;
 vec3 c=vec3(.034,.036,.040)*(.80+.20*grob+.34*korn);
 float strich=smoothstep(.055,.050,abs(abs(w.z)-1.24))*step(fract(p.x/.9),.5);c=mix(c,vec3(.30,.31,.32)*(.8+.3*grob),strich*.75);
 vec2 e=(w.xz-weit.xy)/weit.zw;float a=1.-smoothstep(.45,1.,length(e));gl_FragColor=vec4(c,a*.92*k);
 #include <colorspace_fragment>
}`});
 const o=new THREE.Mesh(new THREE.PlaneGeometry(8,4.4).rotateX(-Math.PI/2),m);o.position.set(2.3,-.002,0);o.renderOrder=-3;o.raycast=()=>{};o.u=u;return o;
}
