// Werkstoffe für den Bereich Technik: dieselben Oberflächen wie im Auto (materials.js), dazu Schnittfront, Systemfarbe, Hervorhebung,
// Durchfluss in Leitungen (UV.x = Meter), wandernde Kraft und Reibwärme. Alles über gemeinsame Uniforms, damit nichts neu übersetzt wird.
import * as THREE from 'three';
export const zeit={value:0},wegKraft={value:0};                       // Sekunden für den Durchfluss, Meter für die Kraft
const V=(x,y,z)=>new THREE.Vector3(x,y,z),F=c=>new THREE.Color(c);
export const KRAFT=F(0xffa733),HELL=F(0xffffff);
/** Satz von Uniforms eines Stils; gleiche Objekte dürfen mehrfach benutzt werden */
export function werte(o={}){return{uOpen:{value:0},tSchnitt:{value:new THREE.Vector4(0,0,0,1)},tSaum:{value:0},tDa:{value:1},tFarbe:{value:F(0xffffff)},tTon:{value:0},tGlut:{value:0},tLicht:{value:0},
  tFluss:{value:new THREE.Vector4(.14,0,0,0)},tMedium:{value:F(0xffffff)},tKraft:{value:0},tKraftFarbe:{value:KRAFT.clone()},tHitze:{value:0},tBereich:{value:new THREE.Vector2(-99,99)},tZeit:zeit,tWeg:wegKraft,...o};}
const KOPF=`uniform vec4 tSchnitt,tFluss;uniform vec2 tBereich;uniform vec3 tFarbe,tMedium,tKraftFarbe;uniform float tSaum,tDa,tTon,tGlut,tLicht,tKraft,tHitze,tZeit,tWeg;varying vec3 vWelt;varying float vLauf;\n`;
// Farbton: dunkle Schläuche werden heller, helles Metall behält seinen Glanz
const TON=`if(tTon>0.){float hl=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,tFarbe*mix(.42,1.,smoothstep(0.,.55,hl)),tTon);}`;
const LICHT=`{float tn=1.-saturate(dot(normal,normalize(vViewPosition))),tr=tn*tn*tn;
outgoingLight+=tFarbe*tGlut*(.10+1.1*tr);
outgoingLight=mix(outgoingLight,outgoingLight*1.25+tFarbe*(.12+1.6*tr),tLicht);
if(tFluss.z>0.){float q=fract(vLauf/tFluss.x-tZeit*tFluss.y),p=smoothstep(0.,.18,q)*smoothstep(.62,.30,q);outgoingLight=mix(outgoingLight,tMedium*(.55+.9*(1.-tn)),p*tFluss.z);}
if(tKraft>0.&&vWelt.x>tBereich.x&&vWelt.x<tBereich.y){float s=vWelt.x+max(0.,abs(vWelt.z)-.05)*step(3.52,vWelt.x),q=fract((s-tWeg)/.62),p=smoothstep(0.,.55,q)*smoothstep(1.,.80,q);outgoingLight+=tKraftFarbe*tKraft*(.05+.95*p)*(.16+.95*tr);}
if(tHitze>0.)outgoingLight+=vec3(1.7,.30,.035)*tHitze*(.35+.65*tn);
}`;
const FRONT=`float tFront=dot(vWelt,tSchnitt.xyz)+tSchnitt.w;if(tFront<0.)discard;if(tDa<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=tDa)discard;`;
/** src Material aus dem GLB, u Werte, schnitt = mit Schnittfront und Auflösen (nur solange nötig, kostet auf Handys Zeit) */
export function stoff(kern,src,u,schnitt=false,fertig=false){
 const m=fertig?src.clone():kern.convert(src),alt=fertig?src.onBeforeCompile:m.onBeforeCompile,art=(fertig?src:m).userData.kind||'std';m.userData.kind=art;
 m.onBeforeCompile=(s,r)=>{alt.call(m,s,r);Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vWelt;varying float vLauf;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{vec4 w=vec4(transformed,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;vObj=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#endif
vWelt=(modelMatrix*w).xyz;vLauf=uv.x;}`);
  let f=KOPF+s.fragmentShader;if(schnitt)f=f.replace('void main() {','void main() {'+FRONT);
  f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+TON).replace('#include <opaque_fragment>',LICHT+(schnitt?'outgoingLight+=vec3(1.,.93,.88)*tSaum*smoothstep(.007,0.,tFront);':'')+'\n#include <opaque_fragment>');s.fragmentShader=f;};
 m.customProgramCacheKey=()=>'dbs-'+art+'-t'+(schnitt?1:0);return m;
}
// ---------- Durchsichtig: zuerst nur die Tiefe, dann die vorderste Fläche. So bleibt das Glasauto auch bei vielen Schichten klar.
const VG=`varying vec3 n,v;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
p=modelViewMatrix*p;n=normalMatrix*m;v=-p.xyz;gl_Position=projectionMatrix*p;}`;
export const tiefe=new THREE.ShaderMaterial({colorWrite:false,depthWrite:true,transparent:true,vertexShader:VG,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
export function glas(farbe=0xaab4c0,k=1){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:F(farbe)},k:{value:k}},vertexShader:VG,
 fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float k;void main(){vec3 N=normalize(n),b=normalize(v);float f=1.-abs(dot(N,b)),o=.5+.5*N.y;gl_FragColor=vec4(c*(.80+.45*o),(.040+.085*o*o+.78*pow(f,2.6))*k);}`});}
/** Gas im Zylinder: Farbe steht fest im Bild (gleich der Legende), am Rand dichter */
export function gasstoff(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{c:{value:F(0xffffff)},k:{value:.5},g:{value:0}},vertexShader:VG,
 fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float k,g;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));vec3 h=mix(c,vec3(1.,.86,.55),g*.75*(1.-f));gl_FragColor=vec4(h,clamp(k*(.62+.55*f*f)+g*.35,0.,1.));}`});}
