// Bildaufbau: dunkler Studioboden mit Schatten und Spiegelung, bewegtes Bild direkt in die Leinwand, Ruhebild aus vielen leicht versetzten Bildern.
// In Bewegung: ein Durchgang mit 4facher Kantenglaettung. Steht alles still, werden nach und nach N Bilder mit versetztem Raster gemittelt (glatte Kanten, weiche Bodenspiegelung,
// feine Verdeckung in Fugen und Gittern). Sobald sich etwas bewegt, zeichnet die naechste Bildfolge sofort wieder direkt.
import * as THREE from 'three';
import {BODEN,FILM,licht} from './studio.js';
const VOLL=`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`;
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
/** Ziel fuer ein Bild, das genauso aussieht wie auf der Leinwand: gleiche Filmkurve, gleiche Programme (three.js behandelt es wie die Anzeige) */
export function anzeigeZiel(w,h,o={}){const t=new THREE.WebGLRenderTarget(w,h,{type:THREE.UnsignedByteType,colorSpace:THREE.SRGBColorSpace,...o});t.isXRRenderTarget=true;return t;}
export function erzeugeBild({renderer,scene,camera,N=24,vorZeigen=()=>{}}){
 const raum=new THREE.Scene(),quadGeo=new THREE.BufferGeometry();quadGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const flach=m=>{const o=new THREE.Mesh(quadGeo,m);o.frustumCulled=false;return o;};
 // ---------- Hintergrund
 const u={inv:{value:new THREE.Matrix4()},auge:{value:camera.position},schatten:{value:null},staerke:{value:1},spiegel:{value:null},svp:{value:new THREE.Matrix4()},glanz:{value:0},streu:{value:new THREE.Vector3(0,0,1)},boden:{value:1},same:{value:0}};
 raum.add(flach(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,vertexShader:VOLL,fragmentShader:`varying vec2 q;uniform mat4 inv,svp;uniform vec3 auge,streu;uniform sampler2D schatten,spiegel;uniform float staerke,glanz,boden,same;
${FILM}${BODEN}
float korn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 e=inv*vec4(q,.5,1.);vec3 d=normalize(e.xyz/e.w-auge);float s=1.;vec3 w=vec3(0.);
 if(d.y<-.0005&&auge.y>0.){w=auge-d*(auge.y/d.y);vec2 t=vec2((w.x+.65)/6.,.5-w.z/3.);if(all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.))))s=1.-staerke*texture2D(schatten,t).a;}
 vec3 c=film(hinten(auge,d,s,boden));
 if(glanz>0.&&w!=vec3(0.)){vec4 k=svp*vec4(w,1.);vec2 t=k.xy/k.w*.5+.5;float nah=clamp(1.-length((w.xz-vec2(2.36,0.))*vec2(.36,.62)),0.,1.);
  if(nah>0.&&k.w>0.){float f=.05+.95*pow(1.-clamp(-d.y,0.,1.),5.);vec2 px=vec2(dFdx(t.x),dFdy(t.y));vec3 m=textureLod(spiegel,t+streu.xy,streu.z).rgb;c+=m*m*glanz*(.06+.50*f)*smoothstep(0.,.35,nah);}}
 c=pow(c,vec3(1./2.2));gl_FragColor=vec4(c+(korn(gl_FragCoord.xy+same)-.5)/255.,1.);}`})));
 // ---------- Spiegelung des Autos im Boden: gespiegelte Kamera, halbe Aufloesung, ueber Stufen weichgezeichnet
 const spieg=anzeigeZiel(8,8,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});u.spiegel.value=spieg.texture;const sk=new THREE.PerspectiveCamera(),v=new THREE.Vector3(),z=new THREE.Vector3();let frisch='';
 function spiegeln(weg){
  camera.updateMatrixWorld();camera.getWorldPosition(v);sk.position.set(v.x,-v.y,v.z);camera.getWorldDirection(z);z.y*=-1;sk.up.set(0,1,0).applyQuaternion(camera.quaternion);sk.up.y*=-1;sk.lookAt(z.add(sk.position));
  sk.projectionMatrix.copy(camera.projectionMatrix);sk.projectionMatrix.elements[8]*=-1;sk.projectionMatrix.elements[9]*=-1;sk.projectionMatrixInverse.copy(sk.projectionMatrix).invert();sk.updateMatrixWorld();sk.near=camera.near;sk.far=camera.far;
  u.svp.value.multiplyMatrices(sk.projectionMatrix,sk.matrixWorldInverse);const L=[];for(const o of weg())if(o.visible){o.visible=false;L.push(o);}
  renderer.setRenderTarget(spieg);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,sk);for(const o of L)o.visible=true;
 }
 // ---------- Ruhebild
 const gl=renderer.getContext(),kann=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');let einzel=null,summe=null,klein=null;
 const ab={A:{value:null},T:{value:null},anteil:{value:1},P:{value:new THREE.Matrix4()},I:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},dreh:{value:new THREE.Vector2()},ao:{value:.8},r:{value:.09}};
 const sammeln=new THREE.Scene();sammeln.add(flach(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,toneMapped:false,premultipliedAlpha:false,uniforms:ab,vertexShader:VOLL,fragmentShader:`varying vec2 q;uniform sampler2D A;uniform highp sampler2D T;uniform mat4 P,I;uniform vec2 px,dreh;uniform float anteil,ao,r;
float tiefe(vec2 t){return textureLod(T,t,0.).r;}vec3 ort(vec2 t,float z){vec4 p=I*vec4(vec3(t,z)*2.-1.,1.);return p.xyz/p.w;}
float korn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Verdeckung aus der Tiefe: je Bild 6 Strahlen, zufaellig gedreht; ueber alle Ruhebilder ergibt das eine rauschfreie, feine Kontaktschattierung
float enge(vec2 t){float z=tiefe(t);if(z>=1.||ao<=0.||any(lessThan(t,px*2.))||any(greaterThan(t,1.-px*2.)))return 1.;vec3 p=ort(t,z);vec2 e=px;
 float zl=tiefe(t-vec2(e.x,0.)),zr=tiefe(t+vec2(e.x,0.)),zu=tiefe(t-vec2(0.,e.y)),zo=tiefe(t+vec2(0.,e.y));
 vec3 dx=abs(zl-z)<abs(zr-z)?p-ort(t-vec2(e.x,0.),zl):ort(t+vec2(e.x,0.),zr)-p,dy=abs(zu-z)<abs(zo-z)?p-ort(t-vec2(0.,e.y),zu):ort(t+vec2(0.,e.y),zo)-p;vec3 n=normalize(cross(dx,dy));if(dot(n,p)>0.)n=-n;
 float R=min(r,-p.z*.05),s=R*P[1][1]/-p.z*.5,w0=(korn(gl_FragCoord.xy)+dreh.x)*6.2832,o=0.;float asp=px.x/px.y;
 for(int i=0;i<6;i++){float f=(float(i)+fract(korn(gl_FragCoord.yx+17.)+dreh.y))/6.,w=w0+float(i)*2.39996;vec2 k=t+vec2(cos(w)*asp,sin(w))*s*f;float zk=tiefe(k);if(zk>=1.)continue;vec3 g=ort(k,zk)-p;float l=length(g);o+=max(0.,dot(n,g)/max(l,1e-5)-.10)*smoothstep(R*1.6,R*.4,l);}
 return clamp(1.-o/6.*1.9,0.,1.);}
void main(){vec2 t=q*.5+.5;vec3 c=texture2D(A,t).rgb;float h=max(c.r,max(c.g,c.b));c*=mix(1.,mix(enge(t),1.,h*h),ao);gl_FragColor=vec4(c,anteil);}`})));
 const zeig={A:{value:null},same:{value:0}},anzeigen=new THREE.Scene();anzeigen.add(flach(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:zeig,vertexShader:VOLL,fragmentShader:`varying vec2 q;uniform sampler2D A;
float korn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){gl_FragColor=vec4(texture2D(A,q*.5+.5).rgb+(korn(gl_FragCoord.xy)-.5)/255.,1.);}`})));
 const plan=new THREE.Camera(),groesse=new THREE.Vector2(),P0=new THREE.Matrix4(),farbe=new THREE.Color();
 let folge=0;
 // Stellvertreter fuer den Bodenschatten: wird nie gezeichnet. Bereiche finden ihn wie bisher ueber renderOrder -1 und stellen visible und material.opacity, daraus folgt die Staerke von Schatten und Spiegelung
 const traeger=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));traeger.renderOrder=-1;traeger.layers.set(31);scene.add(traeger);
 let weich={s:-1,g:-1,t:0};      // Schatten und Spiegelung blenden beim Wechsel zwischen Abschnitten in etwa 0,3 s ueber statt zu springen; das erste Bild springt
 const fuss=()=>{const jetzt=performance.now(),k=weich.s<0?1:Math.min(100,Math.max(16,jetzt-weich.t))/1000*3.2,nahe=(a,z)=>a<0||k>=1?z:Math.abs(z-a)<=k?z:a+Math.sign(z-a)*k,s=traeger.visible?traeger.material.opacity*b.schatten:0;weich.t=jetzt;weich.s=nahe(weich.s,s);weich.g=nahe(weich.g,b.spiegelung);b.gleitet=weich.s!==s||weich.g!==b.spiegelung;u.staerke.value=weich.s;licht.fuss=Math.min(1,u.staerke.value/.9);};
 const b={n:0,N,u,traeger,danach:()=>{},schatten:1,spiegelung:1,ao:.8,aktiv:true,kann,stufe:matchMedia('(pointer:coarse)').matches?3:0,      // stufe 0..3: je hoeher, desto seltener und kleiner die Bodenspiegelung in Bewegung
  /** weg(): Teile, die der Boden nicht spiegeln muss; zu(): Teile, von denen man gerade hoechstens durch Schlitze etwas sieht; sie fehlen nur in Bewegung, das Ruhebild zeigt alles */
  weg:()=>[],zu:()=>[],
  szene(ziel){camera.updateMatrixWorld();renderer.setRenderTarget(ziel);renderer.setClearColor(0,1);renderer.clear();u.inv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);renderer.render(raum,camera);renderer.render(scene,camera);},
  rahmen(f,alles){                                                                 // Einstellungen von three.js nur fuer unser Zeichnen aendern, andere Bereiche zeichnen selbst
   const a=renderer.autoClear,t=renderer.getRenderTarget(),L=[],fa=renderer.getClearAlpha();renderer.getClearColor(farbe);renderer.autoClear=false;if(!alles)for(const o of b.zu())if(o.visible){o.visible=false;L.push(o);}
   try{f();}finally{for(const o of L)o.visible=true;renderer.autoClear=a;renderer.setClearColor(farbe,fa);renderer.setRenderTarget(t);}},
  spiegel(jetzt,W,H){const an=weich.g*u.staerke.value;u.glanz.value=an;if(an<=.01||camera.position.y<.02)return;if(!jetzt&&folge++%(b.stufe+1)&&spieg.width>8)return;      // Zwischenbilder nehmen die letzte Spiegelung, sie haengt am Boden und nicht am Bild
   const g=b.stufe>1?3:2,w=Math.max(64,Math.round(W/g)),h=Math.max(64,Math.round(H/g));if(spieg.width!==w||spieg.height!==h)spieg.setSize(w,h);spiegeln(b.weg);},
  /** eigene Programme (Hintergrund, Ruhebild) vorab übersetzen */
  vorab(){return Promise.all([[raum,camera],[sammeln,plan],[anzeigen,plan]].map(([s,k])=>renderer.compileAsync(s,k)));},
  /** Bild in Bewegung mit w x h Punkten: in voller Groesse direkt in die Leinwand, sonst in ein kleineres Ziel und vergroessert, damit die Leinwand ihre Groesse behaelt */
  bewegt(leicht,w,h){b.n=0;fuss();renderer.getDrawingBufferSize(groesse);const kl=w<groesse.x-1||h<groesse.y-1;if(kl){if(!klein)klein=anzeigeZiel(w,h,{samples:4,internalFormat:'RGBA8'});      // gleiches Format wie die Leinwand: dieselben Zeichenprogramme, gleiche Mischung hinter Glas
    else if(klein.width!==w||klein.height!==h)klein.setSize(w,h);}else{w=groesse.x;h=groesse.y;if(klein){klein.dispose();klein=null;}}
   b.mass=w;b.rahmen(()=>{if(leicht)u.glanz.value=0;else b.spiegel(false,w,h);u.streu.value.set(0,0,2.6);b.szene(kl?klein:null);if(kl){zeig.A.value=klein.texture;renderer.setRenderTarget(null);renderer.render(anzeigen,plan);}});b.danach();},
  /** Spiegelung und ein kleines Bild hinter dem Ladebild zeichnen und auf die Grafikkarte warten: sonst haelt das erste Bild und das erste mit Spiegelung das Rollen an */
  probe(){const p=camera.position.clone(),q=camera.quaternion.clone(),alt=weich.g,s=u.staerke.value,steht=p.y>.02;if(!steht){camera.position.set(-4,1.6,5);camera.lookAt(2.4,.5,0);}camera.updateMatrixWorld();camera.updateProjectionMatrix();
   renderer.getDrawingBufferSize(groesse);const w=Math.max(64,groesse.x>>1),h=Math.max(64,groesse.y>>1);if(!klein)klein=anzeigeZiel(w,h,{samples:4,internalFormat:'RGBA8'});
   try{b.rahmen(()=>{weich.g=1;u.staerke.value=1;b.spiegel(true,groesse.x,groesse.y);b.szene(klein);renderer.readRenderTargetPixels(spieg,0,0,1,1,new Uint8Array(4));});}finally{weich.g=alt;u.staerke.value=s;if(!steht){camera.position.copy(p);camera.quaternion.copy(q);camera.updateMatrixWorld();}}},
  /** ein weiteres Ruhebild; false = fertig, es gibt nichts mehr zu tun */
  ruhe(w,h){
   if(!b.aktiv||!kann||b.n>=b.N)return false;
   if(!einzel){einzel=anzeigeZiel(w,h,{depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});summe=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false});}
   if(einzel.width!==w||einzel.height!==h){einzel.setSize(w,h);summe.setSize(w,h);b.n=0;}
   const i=b.n+1,jx=halton(i,2)-.5,jy=halton(i,3)-.5;b.rahmen(()=>{
    if(!b.n){fuss();b.spiegel(true,w,h);}const a=halton(i,5)*6.2832,s=Math.sqrt(halton(i,7));u.streu.value.set(Math.cos(a)*s*.006,Math.sin(a)*s*.012*w/h,1.2);u.same.value=i*5.588;
    P0.copy(camera.projectionMatrix);const E=camera.projectionMatrix.elements;E[8]+=jx*2/w;E[9]+=jy*2/h;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();b.szene(einzel);
    ab.A.value=einzel.texture;ab.T.value=einzel.depthTexture;ab.anteil.value=1/i;ab.P.value.copy(camera.projectionMatrix);ab.I.value.copy(camera.projectionMatrixInverse);ab.px.value.set(1/w,1/h);ab.dreh.value.set(halton(i,2),halton(i,3));ab.ao.value=b.ao;
    camera.projectionMatrix.copy(P0);camera.projectionMatrixInverse.copy(P0).invert();renderer.setRenderTarget(summe);renderer.render(sammeln,plan);
    },true);if(i>=4||i>=b.N)b.zeigen();
   b.n=i;return true;},
  zeigen(){vorZeigen();const a=renderer.autoClear;renderer.autoClear=false;zeig.A.value=summe.texture;renderer.setRenderTarget(null);renderer.render(anzeigen,plan);renderer.autoClear=a;b.danach();},      // danach(): was andere Bereiche ueber das fertige Bild zeichnen (Radbild)
  verloren(){einzel=summe=klein=null;b.n=0;}};      // Puffer nicht freigeben: sie gehoeren dem verlorenen Zusammenhang
 return b;
}
