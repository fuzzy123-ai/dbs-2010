// Materialien: Umgebungsverdeckung je Eckpunkt (_ao), Metallic-Lack mit Flakes, Glas mit deckenden Spiegelungen,
// Oberflaechen (Leder, Gusskorn, Kraeusellack ...) als Rechenmuster aus den Objektkoordinaten in Metern
import * as THREE from 'three';
import {LACK,LACKTON} from './studio.js';
export const shared={uOpen:{value:0},uDim:{value:1},uBack:{value:0},uTint:{value:0},uAuf:{value:new THREE.Vector4()},uAufL:{value:0},uRad:{value:new THREE.Vector2()}};          // uAuf: rechte Tür, Haube, Heckdeckel, Tankklappe offen 0..1, uAufL: linke Tür (hellt über _aof nur auf, was dahinter liegt); uRad: Vorderräder eingeschlagen, Räder rollen 0..1; uBack: Rueckseiten von Glas und Linsen, 0 = unsichtbar (Auto zu), 1 = sichtbar (Auto offen oder Einzelteil); uTint: einzeln schwebende Scheiben sind dunkler getoent, sonst sieht man vor dunklem Grund nur ihren Rand
const head=`centroid varying float vAO;varying vec3 vObj;uniform float uOpen,uLicht;
#ifndef H33
#define H33
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
#endif
`;
const AO=`{float ao=mix(pow(clamp(vAO,.0,1.),.85),1.,uOpen);float nv=saturate(dot(normal,normalize(vViewPosition)));float so=computeSpecularOcclusion(nv,ao,material.roughness);ao*=uLicht;so*=uLicht;
reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=so;reflectedLight.directDiffuse*=ao;reflectedLight.directSpecular*=so;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=mix(so,1.,.25);clearcoatSpecularDirect*=so;
#endif
}`;
// Lack: ersetzt die Beleuchtung von three.js ganz (Rechenvorschrift LACK in studio.js). Flakes: Zellgroesse folgt der Pixelgroesse, damit nichts flimmert; einzelne Flakes sieht man erst nah dran
const LACKLICHT=`{
float px=max(length(fwidth(vObj)),1e-6);float zelle=max(.0006,px*1.5);float lv=log2(zelle/.0006);float a=floor(lv),k=lv-a,nah=1.-saturate(lv/2.2);
vec3 n1=h33(floor(vObj/(.0006*exp2(a)))+7.)-.5,n2=h33(floor(vObj/(.0006*exp2(a+1.)))+7.)-.5;vec3 fl=mix(n1,n2,k);
vec3 V=normalize(vViewPosition)*mat3(viewMatrix),N=normalize(nonPerturbedNormal*mat3(viewMatrix)),NF=normalize(N+fl*uLack.x*mix(.002,.19,nah*nah)),P=studioOrt();
float ao=mix(pow(clamp(vAO,.0,1.),.85),1.,uOpen),nv=saturate(dot(N,V)),so=computeSpecularOcclusion(nv,ao,.05),glatt=min(.5,length(fwidth(reflect(-V,N))))*.55;
reflectedLight.directDiffuse=reflectedLight.indirectDiffuse=reflectedLight.directSpecular=vec3(0.);
reflectedLight.indirectSpecular=lack(diffuseColor.rgb,P,N,NF,V,ao,mix(so,1.,.2),.0015+glatt+2.1*max(0.,clearcoatRoughness*clearcoatRoughness-.0009),mix(.75,mix(.36,.22,nah*nah)*roughness/.42,min(1.,metalness*1.6)),uLack.yz*.79,clearcoat,1.-smoothstep(.07,.25,roughness),metalness);material.clearcoat=0.;}`;      // uLack: Flimmern, Helligkeit im flachen und im senkrechten Blick; damit und mit Rauheit, Metallanteil und Klarlack stellt umbau.js die Lackwirkungen ein
// ---------- Oberflaechen: h = Hoehe 0..1, S = Koernung (m), K = Staerke, V = Farbschwankung
const NOISE=`float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h13(i),h13(i+e.yxx),f.x),mix(h13(i+e.xyx),h13(i+e.yyx),f.x),f.y),mix(mix(h13(i+e.xxy),h13(i+e.yxy),f.x),mix(h13(i+e.xyy),h13(i+e.yyy),f.x),f.y),f.z);}
float cell(vec3 p){vec3 i=floor(p-.5);float a=9.,b=9.;for(int k=0;k<8;k++){vec3 c=i+vec3(float(k&1),float((k>>1)&1),float(k>>2));float d=length(c+.5+(h33(c)-.5)*.8-p);if(d<a){b=a;a=d;}else b=min(b,d);}return smoothstep(.02,.42,b-a);}
`;
const SURF={
  leather:{S:.0015,K:.27,V:.10,h:'cell(p+.35*vn(p*.45))*.85+.15*vn(p*2.3)'},
  plastic:{S:.0009,K:.15,V:.05,h:'vn(p)*.7+.3*vn(p*2.1+5.)'},
  crackle:{S:.0013,K:.55,V:.12,h:'1.-abs(2.*vn(p+1.3*vn(p*.6+3.))-1.)'},
  cast:{S:.0011,K:.34,V:.12,h:'vn(p)*.6+.4*vn(p*2.3+9.)'},
  castp:{S:.0010,K:.26,V:.08,h:'vn(p)*.6+.4*vn(p*2.3+9.)'},
  alcantara:{S:.0007,K:.42,V:.26,h:'vn(p*vec3(1.,.55,1.6))'},
  felt:{S:.0011,K:.60,V:.34,h:'vn(p*vec3(.5,1.5,1.))*.6+.4*vn(p*2.2+4.)'},
  carpet:{S:.0019,K:.95,V:.48,h:'cell(p)*.7+.3*vn(p*2.)'},
};
const surface=n=>{const s=SURF[n];if(!s)return null;return{fn:`${NOISE}float relief(vec3 p){return ${s.h};}\n`,
  code:`{ // Relief: Gradient der Hoehe, blendet aus, sobald das Korn kleiner als etwa drei Bildpunkte wird
float px=max(length(fwidth(vObj)),1e-6),near=1.-smoothstep(.24,.64,px/${s.S.toFixed(5)});
float mid=vn(vObj/${(s.S*9).toFixed(5)}+2.)-.5;diffuseColor.rgb*=1.+${s.V.toFixed(3)}*mid*(1.-smoothstep(.2,.8,px/${(s.S*9).toFixed(5)}));roughnessFactor=min(1.,roughnessFactor+${(s.K*.10).toFixed(3)}*(1.-near));
if(near>.01){vec3 p=vObj/${s.S.toFixed(5)};float e=.18,h0=relief(p);vec3 g=vec3(relief(p+vec3(e,0.,0.)),relief(p+vec3(0.,e,0.)),relief(p+vec3(0.,0.,e)))-h0;g=(viewMatrix*vec4(g/e,0.)).xyz;
normal=normalize(normal-${s.K.toFixed(3)}*near*(g-normal*dot(g,normal)));diffuseColor.rgb*=1.+${s.V.toFixed(3)}*near*(h0-.6);}}`};};
const LICHT={auspuffinnen:.25,biw:.50,tyre:.70,reifen:.80,reifenlauf:.70,felgenbett:.85,alusat:.75,castp:.8,cast:.85,mirror:.8};
export function hook(mat,kind){
  const surf=surface(kind);const kraft=mat.userData.uLicht??={value:LICHT[mat.name]??1};      // uLicht: wie viel Studiolicht dieses Material bekommt
  mat.onBeforeCompile=s=>{
    s.uniforms.uOpen=shared.uOpen;s.uniforms.uAuf=shared.uAuf;s.uniforms.uAufL=shared.uAufL;s.uniforms.uRad=shared.uRad;s.uniforms.uProfil={value:mat.name==='reifen'||mat.name==='reifenlauf'?1:0};s.uniforms.uLicht=kraft;s.uniforms.uBack=mat.userData.back?shared.uBack:{value:1};s.uniforms.uTint=mat.name==='glass'?shared.uTint:{value:0};
    s.vertexShader='attribute float _ao;attribute float _aof;uniform vec4 uAuf;uniform float uAufL,uProfil;uniform vec2 uRad;centroid varying float vAO;varying vec3 vObj;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=_ao;{float q=_aof*5.,c=min(floor(q),4.),l=clamp((q-c-.03)/.94,0.,1.);vec3 p=(modelMatrix*vec4(position,1.)).xyz;if(c>3.5){float e=p.x<2.3?uRad.x:0.,t=uProfil*smoothstep(.25,.75,1.-abs(normal.z));vAO=mix(_ao,l*mix(1.,mix(.4,.85,e)*(1.-.75*smoothstep(.36,.64,p.y)),t),max(e,uRad.y));}else{float w=c<.5?(p.z>0.?uAufL:uAuf.x):c<1.5?uAuf.y:c<2.5?uAuf.z:uAuf.w;vAO=max(_ao,mix(_ao,l,w));}}vObj=mat3(modelMatrix)*position;');
    let f=head+s.fragmentShader.replace('#include <aomap_fragment>',AO);
    if(surf)f=f.replace('void main() {',surf.fn+'void main() {').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surf.code);
    if(kind==='paint')s.uniforms.uLack=mat.userData.lack;
    if(kind==='paint')f=f.replace('void main() {','uniform vec3 uLack;void main() {').replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LACK).replace('#include <lights_fragment_maps>','').replace(AO,LACKLICHT);
    s.uniforms.uKey={value:/^(glass|lens|lenssmoke)$/.test(mat.name)?0:1};      // Punktlicht: spiegelt sich in glattem Glas als greller Fleck, die Leuchten des Studios genuegen dort
    if(kind==='glass')f=f.replace(AO,AO+'reflectedLight.directSpecular*=uKey;').replace('void main() {','uniform float uBack,uTint,uKey;void main() {').replace('#include <opaque_fragment>','outgoingLight+=vec3(.010,.013,.014)*uTint;float deck=clamp(max(diffuseColor.a,.72*uTint),0.,1.);outgoingLight=totalSpecular+(outgoingLight-totalSpecular)*deck;\n#include <opaque_fragment>')
     .replace('#include <premultiplied_alpha_fragment>','{float s=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));gl_FragColor.a=1.-(1.-deck)*(1.-s);gl_FragColor*=gl_FrontFacing?1.:uBack;}');      // Spiegelung legt sich ueber das, was dahinter liegt (Farbe schon mit der Deckung verrechnet)
    if(kind==='frit')f=f.replace('void main() {','uniform float uBack;void main() {if(!gl_FrontFacing&&uBack<.5)discard;');                                  // schwarzer Scheibenrand
    s.fragmentShader=f;
  };
  if(kind==='paint')mat.userData.lack??={value:new THREE.Vector3(1,.55,1.55)};
  mat.customProgramCacheKey=()=>'dbs-'+kind;mat.userData.kind=kind;return mat;
}
const P=o=>new THREE.MeshPhysicalMaterial(o);
// Scheiben und Linsen haben im Modell nur eine Seite. Beide zeichnen, aber in einem Durchgang: feste Reihenfolge, nichts springt.
const pane=()=>({side:THREE.DoubleSide,forceSinglePass:true,premultipliedAlpha:true,userData:{back:true}});
// innen: Teile der Kabine. Das Dach haelt das meiste Studiolicht ab; viewer.js hebt uLicht beim Auseinanderziehen wieder auf den vollen Wert
const INNEN={piano:.30,glasschwarz:.35,anzeige:.40,satinblack:.70,lenkleder:1.,plastic:.80,taste:.75,black:.70};      // glatte schwarze Flaechen im Cockpit: sonst liegt eine helle Leuchte hart ueber der Mittelkonsole
export function innen(m){const c=hook(m.clone(),m.userData.kind),v=c.userData.uLicht.value;c.userData.voll=v;c.userData.innen=v*(INNEN[m.name]??(m.metalness>.4?.46:1.15));return c;}
export function convert(src){
  const n=src.name;let m;
  if(n==='paint')return hook(P({name:n,color:new THREE.Color(...LACKTON),metalness:1,roughness:.42,clearcoat:1,clearcoatRoughness:.018}),'paint');
  if(n==='glass'||n==='lens'||n==='lenssmoke'){m=P({name:n,color:n==='glass'?0x050708:0x000000,metalness:0,roughness:.01,transparent:true,opacity:n==='glass'?.40:n==='lens'?.02:src.opacity,depthWrite:false,...pane(),specularIntensity:n==='glass'?.36:n==='lens'?.30:.13,ior:1.52,...(n==='lens'?{iridescence:.08,iridescenceIOR:1.38,iridescenceThicknessMinimum:180,iridescenceThicknessMaximum:320}:{})});return hook(m,'glass');}
  if(n==='optic'){m=P({name:n,color:src.color,metalness:0,roughness:.02,transparent:true,opacity:src.transparent?src.opacity:.38,depthWrite:false,...pane(),ior:1.58,specularIntensity:1});return hook(m,'glass');}
  if(n==='prism'){m=P({name:n,color:src.color,metalness:0,roughness:.07,transparent:true,opacity:src.opacity,depthWrite:false,side:THREE.DoubleSide,premultipliedAlpha:true,ior:1.5,specularIntensity:1});return hook(m,'glass');}
  if(n==='alcantara'||n==='felt'){m=P({name:n,side:n==='alcantara'?THREE.DoubleSide:THREE.FrontSide,color:src.color.clone().multiplyScalar(1.7),metalness:0,roughness:1,specularIntensity:.25,sheen:n==='felt'?.45:.8,sheenRoughness:n==='felt'?.75:.45,sheenColor:src.color.clone().lerp(new THREE.Color(0x8b9099),.35)});return hook(m,n);}
  if(n==='frit'){m=src.clone();m.name=n;m.side=THREE.DoubleSide;m.userData={back:true};return hook(m,'frit');}
  // reifen, reifenlauf: im Modell schon so dunkel wie der alte Reifen nach dem Abdunkeln
  m=src.clone();m.name=n;if(n==='tyre'){m.color.multiplyScalar(.68);m.roughness=.93;}if(n==='reifen'||n==='reifenlauf')m.roughness=n==='reifen'?.88:.95;return hook(m,SURF[n]?n:'std');
}
export const ghost=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(0xc3ccd6)},k:{value:1}},
  vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,(.045+.62*pow(f,2.6))*k);}`});
