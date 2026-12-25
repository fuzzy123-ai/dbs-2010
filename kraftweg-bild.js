// Kraftweg, Bildteil: eigene, zusammengefasste Netze der Teile im Kraftfluss (die Vorlagen bleiben unberührt), Glasauto, Straße und der Stoff,
// der Teile nach Drehmoment tönt und Lichtpulse hindurchlaufen lässt. Ein Programm für alle Teile, je Zone nur andere Werte.
import * as THREE from 'three';
const NAME=o=>o.userData?.name||'';
/** Zahlenfeld eines Attributs ohne Umweg über getX: [Feld, Schrittweite, Versatz, Faktor] */
function roh(a){const q=a.isInterleavedBufferAttribute?a.data:a,f=q.array,k=a.normalized?{Int8Array:1/127,Uint8Array:1/255,Int16Array:1/32767,Uint16Array:1/65535}[f.constructor.name]||1:1;return[f,a.isInterleavedBufferAttribute?q.stride:a.itemSize,a.isInterleavedBufferAttribute?a.offset:0,k];}
/** Fasst Netze zu einer Geometrie zusammen: Farbe, Rauheit, Metall und Verdeckung stehen je Eckpunkt. teile [{mesh,matrix,still}], still = trägt kein Drehmoment und bleibt dunkel, glatt = nur Form */
export function verschmelze(teile,glatt=false){
 let nv=0,ni=0;for(const{mesh:{geometry:g}}of teile){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
 const P=new Float32Array(nv*3),N=new Int8Array(nv*4),F=glatt?null:new Uint8Array(nv*4),S=glatt?null:new Uint8Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni),nm=new THREE.Matrix3();let a=0,b=0;
 for(const{mesh,matrix,still}of teile){const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,w=stoffwerte(mesh),spiegel=matrix.determinant()<0,m=matrix.elements,q=nm.getNormalMatrix(matrix).elements,c=p.count;
  const[pa,ps,po,pk]=roh(p),[na,ns,no,nk]=roh(n);
  for(let i=0,j=a*3,k=a*4;i<c;i++,j+=3,k+=4){const u=i*ps+po,x=pa[u]*pk,y=pa[u+1]*pk,z=pa[u+2]*pk;P[j]=m[0]*x+m[4]*y+m[8]*z+m[12];P[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13];P[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   const v=i*ns+no,d=na[v]*nk,e=na[v+1]*nk,f=na[v+2]*nk,X=q[0]*d+q[3]*e+q[6]*f,Y=q[1]*d+q[4]*e+q[7]*f,Z=q[2]*d+q[5]*e+q[8]*f,l=127/(Math.sqrt(X*X+Y*Y+Z*Z)||1);N[k]=X*l;N[k+1]=Y*l;N[k+2]=Z*l;}
  if(F){const ao=g.attributes._ao,[aa,as,av,ak]=ao?roh(ao):[];for(let i=0,k=a*4;i<c;i++,k+=4){F[k]=w[0];F[k+1]=w[1];F[k+2]=w[2];F[k+3]=ao?aa[i*as+av]*ak*255:255;S[k]=w[3];S[k+1]=w[4];S[k+2]=still?0:255;}}
  const x=g.index?.array,o=x?x.length:c;for(let i=0;i<o;i+=3){I[b++]=a+(x?x[i]:i);const y=a+(x?x[i+1]:i+1),z=a+(x?x[i+2]:i+2);I[b++]=spiegel?z:y;I[b++]=spiegel?y:z;}a+=c;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));if(F){g.setAttribute('kFarbe',new THREE.BufferAttribute(F,4,true));g.setAttribute('kArt',new THREE.BufferAttribute(S,4,true));}g.setIndex(new THREE.BufferAttribute(I,1));return g;
}
/** Gröberes Netz für Glas: Eckpunkte im selben Rasterfeld (Meter) mit ähnlicher Normale werden einer. Spart zwei Drittel der Dreiecke, die Umrisse bleiben. */
export function vereinfache(g,raster){
 const P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index.array,n=P.length/3,K=new Map(),ziel=new Uint32Array(n),p=[],q=[],c=[];
 for(let i=0;i<n;i++){const a=i*3,b=i*4,x=N[b],y=N[b+1],z=N[b+2],X=Math.abs(x),Y=Math.abs(y),Z=Math.abs(z),r=X>Y&&X>Z?(x>0?0:1):Y>Z?(y>0?2:3):(z>0?4:5);
  const k=((Math.round(P[a]/raster)+4096)*8192+Math.round(P[a+1]/raster)+4096)*8192*8+(Math.round(P[a+2]/raster)+4096)*8+r;let j=K.get(k);if(j===undefined){j=c.length;K.set(k,j);c.push(0);p.push(0,0,0);q.push(0,0,0);}
  ziel[i]=j;c[j]++;const e=j*3;p[e]+=P[a];p[e+1]+=P[a+1];p[e+2]+=P[a+2];q[e]+=x;q[e+1]+=y;q[e+2]+=z;}
 const Q=new Float32Array(p.length),M=new Int8Array(c.length*4),J=[];for(let j=0;j<c.length;j++){const e=j*3,l=127/(Math.hypot(q[e],q[e+1],q[e+2])||1);for(let k=0;k<3;k++){Q[e+k]=p[e+k]/c[j];M[j*4+k]=q[e+k]*l;}}
 for(let i=0;i<I.length;i+=3){const a=ziel[I[i]],b=ziel[I[i+1]],d=ziel[I[i+2]];if(a!==b&&b!==d&&a!==d)J.push(a,b,d);}
 const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(Q,3));h.setAttribute('normal',new THREE.BufferAttribute(M,4,true));h.setIndex(new THREE.BufferAttribute(c.length>65535?new Uint32Array(J):new Uint16Array(J),1));g.dispose();return h;
}
const ANDERS={schnitt:[.17,.175,.18,.5,.6],carbon2:[.050,.054,.060,.34,.55],tyre:[.030,.030,.032,.78,0]};      // Schnittflächen hier neutral: Rot ist die Kraft
function stoffwerte(mesh){const m=(mesh.userData.mat||mesh.material),n=m.name,x=ANDERS[n],c=x||[m.color.r,m.color.g,m.color.b,m.roughness??.5,m.metalness??0];return[255*Math.sqrt(Math.min(1,c[0])),255*Math.sqrt(Math.min(1,c[1])),255*Math.sqrt(Math.min(1,c[2])),255*c[3],255*c[4]];}
/** Netze unter einem Knoten mit ihrer Lage relativ zu ihm; weiter() entscheidet, ob ein benannter Kindknoten dazugehört */
export function netze(wurzel,weiter=()=>true,aus=[],M=new THREE.Matrix4()){
 for(const c of wurzel.children){if(NAME(c)&&!weiter(NAME(c),c))continue;const X=c.matrixAutoUpdate?new THREE.Matrix4().compose(c.position,c.quaternion,c.scale):c.matrix.clone();const L=c.userData?.fn?M.clone():M.clone().multiply(X);if(c.isMesh)aus.push({mesh:c,matrix:L});netze(c,weiter,aus,L);}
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
