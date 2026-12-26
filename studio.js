// Dunkles Fotostudio als Rechenvorschrift: rechteckige Leuchtflaechen, Horizont und Boden in echten Metern um das Auto.
// Klarlack, Chrom, Glas und Linsen rechnen die Spiegelung je Bildpunkt direkt aus dieser Vorschrift (scharfe Kanten bei jeder Naehe, Licht wandert am Blech entlang).
// Rauhe Oberflaechen nehmen dieselbe Vorschrift als vorgefilterte Umgebungskarte (studioEnvironment).
import * as THREE from 'three';
const MITTE=[2.36,0,0];                                             // Automitte am Boden (x hinten, y hoch, z links)
// Gemeinsame Regler. uebergabe als Struktur: alle Materialien zeigen auf dasselbe Objekt, ein Wert wirkt ueberall sofort
export const licht={nah:1,seit:0,decke:1,rand:1,fuss:1};       // nah: 1 = Leuchten stehen wirklich im Raum, kleiner = weiter weg (Explosion); seit: Deckenflaeche rueckt zur Seite (Blick von oben); decke, rand: Helligkeit der Deckenleuchten und der Seiten; fuss: Schatten des Autos auf dem gespiegelten Boden
export const STUDIO=`
#ifndef STUDIO_LICHT
#define STUDIO_LICHT
struct Studio{float nah,seit,decke,rand,fuss;};
uniform Studio studio;
// Anteil einer Strecke [-s,s] unter einer weichen Blende der Breite w um q: scharf bei w=0, richtig gemittelt bei grossem w
float strecke(float q,float s,float w){vec2 t=clamp(vec2(q+s,q-s)/max(w,1e-5),-1.,1.);t=t*(1.5-.5*t*t);return .5*(t.x-t.y);}
// Leuchtflaeche: Ebene n.x=h, Mitte c, halbe Groesse s, b = Oeffnung des Spiegelkegels (tan), g = Helligkeitsverlauf laengs v
float flaeche(vec3 p,vec3 r,vec3 n,float h,vec3 u,vec3 v,vec2 c,vec2 s,float b,float weich,float g,float ende){
  float k=dot(r,n);if(k<.004)return 0.;float t=(h-dot(p,n))/k;if(t<=0.)return 0.;vec3 a=p+r*t;vec2 q=vec2(dot(a,u),dot(a,v))-c;float w=b*t+weich;
  return strecke(q.x,s.x,w/max(k,.35)+ende)*strecke(q.y,s.y,w)*(1.+g*clamp(q.y/s.y,-1.,1.));}
const vec3 AUTO=vec3(${MITTE.map(v=>v.toFixed(3)).join()});
// Raum ohne Leuchten: Boden mit Lichtschein, scharfer Horizont, Wandverlauf
vec3 raum(vec3 p,vec3 r,float b){
  vec3 f=normalize(r*15.+(p-AUTO)*vec3(1.,.55,1.));float e=f.y,h=b*.9+.007;
  float wand=.205*exp(-max(e,0.)*5.2)+.020;                                                      // beleuchtete Rueckwand, faellt nach oben ins Schwarze
  float t=-p.y/min(r.y,-.02);vec2 q=p.xz+r.xz*t-AUTO.xz;float d2=dot(q*vec2(.80,1.),q*vec2(.80,1.));
  float schein=.115*exp(-d2/26.)+.012;                                                             // Lichtkreis auf dem Boden
  float fuss=strecke(q.x,2.15,.45+b*t)*strecke(q.y,.80,.40+b*t);schein*=1.-.93*fuss*studio.fuss;   // Schatten unter dem Auto spiegelt sich in Schweller und Schuerzen
  return vec3(.965,.985,1.03)*mix(schein,wand,smoothstep(-h,h,e));}
vec3 studioLicht(vec3 p0,vec3 r,float b){
  vec3 p=mix(vec3(AUTO.x,.75,0.),p0,studio.nah);const vec3 X=vec3(1.,0.,0.),Y=vec3(0.,1.,0.),Z=vec3(0.,0.,1.);
  vec3 c=raum(p,r,b);float s=studio.seit;
  c+=vec3(1.,.985,.96)*studio.decke*3.6*flaeche(p,r,Y,4.7,X,Z,vec2(.6,1.05+s),vec2(4.6,.95),b,1.9,.45,2.6);    // zwei lange Deckenleuchten: Glanz auf Dachkante, Schulter und Haube, die Mitte bleibt dunkel
  c+=vec3(1.,.985,.96)*studio.decke*4.0*flaeche(p,r,Y,4.7,X,Z,vec2(.6,-1.05+s),vec2(4.6,.95),b,1.9,-.45,2.6);
  c+=vec3(.95,.975,1.)*studio.rand*2.6*flaeche(p,r,Z,6.4,X,Y,vec2(2.36,1.35),vec2(7.5,1.05),b,.014,-.92,4.5);     // Lichtwaende links und rechts: scharfe Unterkante gibt der Flanke ihre Linie, nach oben laufen sie aus
  c+=vec3(.95,.975,1.)*studio.rand*2.6*flaeche(p,r,-Z,6.4,X,Y,vec2(2.36,1.35),vec2(7.5,1.05),b,.014,-.92,4.5);
  c+=vec3(.96,.98,1.)*studio.rand*1.05*(flaeche(p,r,Z,6.2,X,Y,vec2(2.36,3.95),vec2(8.,.75),b,.75,0.,2.)+flaeche(p,r,-Z,6.2,X,Y,vec2(2.36,3.95),vec2(8.,.75),b,.75,0.,2.));   // weiches Oberlicht an den Seiten: Schein auf der Haube bei Blick von schraeg vorn, bewusst ohne harte Kante
  c+=vec3(.97,.985,1.)*1.5*flaeche(p,r,-X,5.6,Z,Y,vec2(0.,2.3),vec2(3.0,.9),b,.45,-.6,1.6);                     // Kopfwaende vorn und hinten, schwach: Schuerzen und Leuchten bleiben sauber
  c+=vec3(.97,.985,1.)*1.5*flaeche(p,r,X,10.3,Z,Y,vec2(0.,2.3),vec2(3.0,.9),b,.55,-.6,1.6);
  c+=vec3(1.,.985,.965)*studio.decke*3.4*flaeche(p,r,X,10.6,Z,Y,vec2(0.,4.75),vec2(3.4,.85),b,.5,-.75,2.2);          // hohe Endleuchten: heller Zug ueber Haube und Heckdeckel bei tiefem Blick
  c+=vec3(1.,.985,.965)*studio.decke*1.6*flaeche(p,r,-X,5.9,Z,Y,vec2(.6,4.75),vec2(2.1,.85),b,.70,-.75,1.2);
  return c;}
float kegel(float roughness){return 2.1*roughness*roughness;}                                          // Rauheit in Oeffnung des Spiegelkegels
#endif
`;
export const LACKTON=[.0322,.0343,.0382];                                 // Grundton der Flake-Schicht (linear), dunkelgrau metallic
// ---------- Metallic-Lack: scharfer Klarlack ueber weicher Flake-Schicht. p Ort, n glatte Normale, nf Normale der Flake-Schicht, v zum Auge, ao Verdeckung, so Verdeckung der Spiegelung, b Kantenglaettung, fein Oeffnung des Flake-Schimmers
export const LACK=`
vec3 lackGrund(vec3 ton,vec3 p,vec3 nf,vec3 v,float ao,float fein,vec2 hell,float blank,float metall){
  float m=smoothstep(0.,.4,metall);vec3 uni=ton*hell.y*ao;if(m<1.){uni*=.50+.80*studioLicht(p,nf,1.4);if(m<=0.)return uni;}       // Unilack streut: heller ist, was dem Licht zugewandt ist, nicht was es spiegelt
  float nv=clamp(dot(nf,v),0.,1.);vec3 r=reflect(-v,nf);
  vec3 eng=studioLicht(p,r,fein),weit=studioLicht(p,normalize(mix(r,nf,.35)),.75);                      // Flakes liegen fast flach: enger Schimmer plus breiter Schein
  float flop=mix(hell.x,hell.y,smoothstep(.05,.95,nv));                                                     // Metallic wird zur Flanke hin dunkler
  return mix(uni,ton*flop*(eng*mix(.80,1.15,blank)+weit*1.05*(1.-blank))*ao,m);}
float klarF(float nv){return .043+.957*pow(1.-nv,5.);}
vec3 lack(vec3 ton,vec3 p,vec3 n,vec3 nf,vec3 v,float ao,float so,float b,float fein,vec2 hell,float klar,float blank,float metall){
  float nv=clamp(dot(n,v),0.,1.),F=klarF(nv)*klar;vec3 c=lackGrund(ton,p,nf,v,ao,fein,hell,blank,metall)*(1.-F)*(1.-F)+studioLicht(p,reflect(-v,n),b)*F*so;
  if(klar<.95)c+=studioLicht(p,normalize(reflect(-v,n)+n*.25),.8)*(1.-klar)*(.028+.25*pow(1.-nv,4.))*so;return c;}      // matter Klarlack: breiter farbloser Schimmer, sonst verliert Schwarz jede Form
`;
// ---------- Filmkurve: satte Tiefen, weiche Lichter, Farbe bleibt im Mittelton erhalten
export const FILM=`vec3 film(vec3 x){x=max(x,0.)*.92;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}`;
// ---------- Sichtbarer Hintergrund: dunkler Studioboden mit Lichtschein, weicher Horizont, schwarze Tiefe
export const BODEN=`
vec3 hinten(vec3 o,vec3 d,float schatten,float boden){
  const vec3 T=vec3(.0095,.0100,.0110);float e=d.y;vec3 wand=T+vec3(.012,.0125,.0135)*exp(-max(e,0.)*7.);
  if(e>-.0005||o.y<=0.)return wand;float t=-o.y/e;vec2 q=o.xz+d.xz*t-vec2(2.36,0.);float d2=dot(q*vec2(.85,1.),q*vec2(.85,1.));
  vec3 bod=(T+vec3(.052,.0535,.0565)*exp(-d2/13.)+vec3(.012,.0125,.0135)*exp(e*9.))*schatten;      // der Schein der Wand laeuft im Boden aus: kein Band ueber dem Horizont
  return mix(wand,bod,smoothstep(0.,.055,-e)*boden);}
`;
export const studioUniform={value:licht};
export function studioEnvironment(renderer,size=512){
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{studio:studioUniform},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;${STUDIO}void main(){gl_FragColor=vec4(studioLicht(vec3(2.36,.75,0.),normalize(d),.004),1.);}`});
  const scene=new THREE.Scene();scene.add(new THREE.Mesh(new THREE.SphereGeometry(10,64,32),mat));
  const alt={...licht};Object.assign(licht,{nah:1,seit:0,decke:1,rand:1,fuss:1});const g=new THREE.PMREMGenerator(renderer),t=g.fromScene(scene,0,.1,100,{size});Object.assign(licht,alt);g.dispose();mat.dispose();return t.texture;
}

// ---------- Einbau in three.js: eigene Filmkurve, und alle Standardmaterialien spiegeln das Studio unterhalb Rauheit 0,3 scharf statt aus der Karte
let drin=false;
export function einbauen(){
  if(drin)return;drin=true;const C=THREE.ShaderChunk;
  C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,FILM+'vec3 CustomToneMapping(vec3 color){return film(color*toneMappingExposure);}');
  const alt=C.envmap_physical_pars_fragment,a=alt.indexOf('vec3 getIBLRadiance('),e=alt.indexOf('#ifdef USE_RETROREFLECTION');if(a<0||e<0){console.warn('studio.js: Schnittstelle von three.js hat sich geaendert, Spiegelungen kommen nur aus der Karte');return;}
  C.envmap_physical_pars_fragment='#if defined(STANDARD)&&defined(USE_ENVMAP)\n'+STUDIO+'vec3 studioOrt(){return cameraPosition-vViewPosition*mat3(viewMatrix);}\n#endif\n'+alt.slice(0,a)+`vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
  #ifdef ENVMAP_TYPE_PMREM
    vec3 r=normalize(mix(reflect(-viewDir,normal),normal,pow4(roughness)));r=transformDirectionByInverseViewMatrix(r,viewMatrix);
    #ifdef STANDARD
      float glatt=min(.5,length(fwidth(r)))*.55,k=smoothstep(.24,.36,roughness);vec3 c=vec3(0.);
      if(k<1.)c=studioLicht(studioOrt(),r,kegel(roughness)+glatt)*(1.-k);
      if(k>0.)c+=textureLod(envMap,envMapRotation*r,roughnessToMip(roughness)).rgb*k;
      return c*envMapIntensity;
    #else
      return textureLod(envMap,envMapRotation*r,roughnessToMip(roughness)).rgb*envMapIntensity;
    #endif
  #else
    return vec3(0.);
  #endif
  }
  `+alt.slice(e);
  for(const n of['standard','physical'])THREE.ShaderLib[n].uniforms.studio=studioUniform;
}
