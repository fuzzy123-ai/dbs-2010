// Leuchten: die Leuchtteile glühen auf (Glühlampen träge, LED sofort), dazu ein weicher Hof und Lichtflecken auf dem Studioboden. Nur im Innenraum gibt es zwei kleine echte Lichtquellen ohne Schatten.
export function leuchten(kern,liste,bord){
 const {THREE,scene,camera}=kern;
 // Licht addiert nur Farbe und lässt die Deckkraft stehen: hinter dem durchsichtigen Bild liegt der Studiogrund der Seite
 const PLUS={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
 const FARBE={weiss:[1,.965,.90],warm:[1,.80,.52],rot:[1,.022,.014],gelb:[1,.33,.012],gruen:[.12,1,.32],blau:[.16,.42,1]},REGEL=/^(ledw|needle|druck|zeiger)$/;
 // Kennung -> Schlüssel im Bordnetz, Farbe, Stärke, Hofgröße in m, Anstieg in s
 const art=e=>{const i=e.id,h=/^(Rück|Heck|Kennz)/.test(e.bauteil),q=e.lr;if(/^(kl|led)_/.test(i))return[i,e.x.farbe||'gelb',1.05,.016,.03];if(!/^(licht|leuchte|leselicht|innenlicht|innenleuchte|kennzeichen|ambiente|einstieg|fussraum)/.test(i))return null;
  if(/lese/.test(i))return['lese_'+q,'warm',2.2,.10,.06];if(/innen|ambiente|fussraum|einstieg|tuerlicht/.test(i))return['innen','warm',1.8,.12,.12];
  if(/blink/.test(i))return['blink_'+q,'gelb',1.25,/^Seiten/.test(e.bauteil)?.07:h?.17:.20,h?.02:.06];if(/rueckfahr/.test(i))return['rueckfahr','weiss',7,.20,.05];if(/nebel/.test(i))return['nebel','rot',1.2,.18,.03];
  if(/brems/.test(i))return['brems','rot',1.2,/3$/.test(i)?.10:.15,.02];if(/kennz/.test(i))return['stand','weiss',.8,.05,.05];if(/fern/.test(i))return['fern','weiss',9,.42,.07];if(/abblend/.test(i))return['abblend','weiss',8,.36,.16];
  if(/stand|tagfahr|begrenz/.test(i))return h?['rueck','rot',.42,.10,.03]:['stand','weiss',2.4,.09,.05];if(/rueck|schluss/.test(i))return['rueck','rot',.42,.12,.03];return null;};
 const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);for(const[p,a]of[[0,1],[.05,.80],[.12,.40],[.25,.155],[.45,.052],[.7,.013],[1,0]])g.addColorStop(p,`rgba(255,255,255,${a})`);c.fillStyle=g;c.fillRect(0,0,128,128);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.NoColorSpace;
 const L=[],D=new THREE.Vector3(),M=new THREE.Vector3(),kopie=b=>{const c=b.clone();c.userData.uLicht=b.userData.uLicht;return kern.hook(c,b.userData.kind);};      // bekommt so viel Studiolicht wie das Vorbild, auch wenn es im Cockpit angehoben wird
 const nimm=(e,fremd=false)=>{const a=!e.gross&&e.netze.length&&art(e);if(!a)return;const f=FARBE[a[1]],hinten=e.mitte[0]>2.4&&!/lese|innen/.test(e.id),innen=/lese|innen|ambiente|fuss|einstieg|^kl_|^led_/.test(e.id),vorn_=/^(kl|led)_/.test(e.id);
  const netze=e.netze.map(m=>{const b=m.userData.mat,q=kopie(b);q.userData={...b.userData};if(!/weiss|warm/.test(a[1]))q.toneMapped=false;if(a[1]==='rot')q.color.setRGB(.05,0,0);if(a[1]==='gelb'&&!innen)q.color.setRGB(.06,.02,0);      // farbiges Licht bleibt farbig, die Tonkurve würde es ausbleichen
   q.emissive=new THREE.Color(...f);q.emissiveMap=null;return{m,q,b,op:b.opacity,tr:b.transparent};});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:new THREE.Color(...f),...PLUS,depthTest:innen,depthWrite:false,transparent:true,opacity:0}));s.visible=false;s.renderOrder=20;scene.add(s);
  L.push({e,netze,s,fremd,k:a[0],staerke:a[2],hof:a[3],tau:a[4],w:0,an:false,innen,hofpunkt:/^Rück/.test(e.bauteil)&&e.nabe||e.mitteWelt,dir:/^Seiten/.test(e.bauteil)?[0,.1,Math.sign(e.mitte[2])||1]:vorn_?[.9,.3,0]:innen?[0,-1,0]:hinten?[1,0,e.mitte[2]>.55?.35:e.mitte[2]<-.55?-.35:0]:[-1,0,e.mitte[2]>0?.16:-.16]});};
 for(const e of liste)nimm(e);
 /** Eckpunkt der Netze, der c am nächsten liegt (Maße des Bauteils): bei gebogenen und geteilten Leuchten liegt die Mitte des Kastens neben dem Licht */
 const naechster=(netze,wurzel,c)=>{const T=new THREE.Matrix4(),v=new THREE.Vector3(),b=c.clone();let d=Infinity;for(const m of netze){T.identity();for(let q=m;q&&q!==wurzel;q=q.parent){q.updateMatrix();T.premultiply(q.matrix);}const P=m.geometry.attributes.position,s=Math.max(1,Math.floor(P.count/4000));for(let i=0;i<P.count;i+=s){const w=v.fromBufferAttribute(P,i).applyMatrix4(T).distanceToSquared(c);if(w<d){d=w;b.copy(v);}}}return b;};
 // Zündschlüssel aus Glas: rot, sobald er zum Starten bereit ist, weiß bei laufendem Motor
 let stE=null;const st=liste.find(e=>/^start/.test(e.id)&&e.netze.some(m=>/glas|led/.test(m.userData.mat.name)));if(st){const netze=st.netze.filter(m=>/glas|led/.test(m.userData.mat.name)).map(m=>{const b=m.userData.mat,q=kopie(b);q.userData={...b.userData};q.emissive=new THREE.Color();q.emissiveMap=null;return{m,q,b,op:b.opacity,tr:false};}),s=new THREE.Sprite(new THREE.SpriteMaterial());s.visible=false;L.push(stE={e:st,netze,s,k:'start',staerke:.55,hof:0,tau:.18,w:0,an:false,innen:true,dir:[1,0,0]});}
 // Lichtfleck auf dem Boden vor und hinter dem Auto
 const boden=(x0,x1,front)=>{const u={a:{value:0},b:{value:0},l:{value:0},r:{value:0}},m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,6.4),new THREE.ShaderMaterial({transparent:true,depthWrite:false,...PLUS,uniforms:u,
   vertexShader:'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:front?`varying vec2 p;uniform float a,b,l,r;float k(vec2 q,vec2 c,vec2 s){q=(q-c)/s;return exp(-dot(q,q));}
    void main(){float d=-p.x;float seite=abs(p.y);float keil=smoothstep(.25+d*.42,.10+d*.05,seite-.35);                                   // Lichtkegel weitet sich nach vorn
     float nah=smoothstep(.15,1.15,d)*exp(-max(d-1.6,0.)*.62);float ab=keil*nah*(.55+.45*(k(p,vec2(-1.7,.62),vec2(1.1,.55))+k(p,vec2(-1.7,-.62),vec2(1.1,.55))));
     float fe=keil*smoothstep(.4,2.2,d)*exp(-max(d-2.8,0.)*.45);float rand=smoothstep(6.6,4.6,d)*smoothstep(3.2,2.1,seite);
     vec3 c=vec3(1.,.95,.86)*(ab*a*.30+fe*b*.26)*rand+vec3(1.,.40,.04)*(l*k(p,vec2(-.15,1.05),vec2(.55,.5))+r*k(p,vec2(-.15,-1.05),vec2(.55,.5)))*.10*smoothstep(1.05,.05,p.x);gl_FragColor=vec4(c,1.);}`
    :`varying vec2 p;uniform float a,b,l,r;float k(vec2 q,vec2 c,vec2 s){q=(q-c)/s;return exp(-dot(q,q));}
    void main(){float rand=smoothstep(7.4,5.9,p.x)*smoothstep(3.2,2.0,abs(p.y))*smoothstep(4.3,4.75,p.x);vec3 c=vec3(1.,.05,.025)*a*.13*(k(p,vec2(4.95,.62),vec2(.75,.7))+k(p,vec2(4.95,-.62),vec2(.75,.7)));
     c+=vec3(1.,.95,.88)*b*.20*(k(p,vec2(5.2,.7),vec2(.8,.6))+k(p,vec2(5.2,-.7),vec2(.8,.6)));c+=vec3(1.,.40,.04)*.12*(l*k(p,vec2(4.8,.95),vec2(.6,.55))+r*k(p,vec2(4.8,-.95),vec2(.6,.55)));gl_FragColor=vec4(c*rand,1.);}`}));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,.004,0);m.renderOrder=0;m.visible=false;scene.add(m);return{m,u};};
 const vorn=boden(-7,1.1,true),hint=boden(4.2,7.6,false),ist={};
 // Instrumentenbeleuchtung: Ziffern, Striche, Symbole und Zeiger im Innenraum
 const anzeigen=[];{const seen=new Set();for(const p of kern.parts)if(p.g==='I')for(const m of p.meshes){const b=m.userData.mat;if(REGEL.test(b.name)&&b.emissive&&!seen.has(b)){seen.add(b);anzeigen.push({b,i:b.emissiveIntensity});}}}
 // Innenraum: schwacher Raumanteil, damit Himmel und Fußraum nicht schwarz absaufen, und die Leuchte am Dachhimmel
 const[raum,lampe]=kern.leuchten||[0,0].map(()=>new THREE.PointLight());raum.color.set(0xfff1e2);raum.distance=1.9;raum.decay=1.6;lampe.color.set(0xffe8cc);lampe.distance=2.3;lampe.decay=1.1;raum.position.set(2.75,.86,0);lampe.position.set(2.42,1.02,0);scene.add(raum,lampe);let ri=0,li=0,lz=0;
 let boeden=true;
 return{L,vorn,hint,
  /** Leuchten der Umbauteile [{n,p,x:{fn,s},netze}]: ersetzen die vorige Liste und gehorchen denselben Schaltern */
  dazu(U){for(let i=L.length;i--;){const l=L[i];if(!l.fremd)continue;for(const n of l.netze){if(n.m.material===n.q)n.m.material=n.b;n.q.dispose();}scene.remove(l.s);l.s.material.dispose();L.splice(i,1);}
   const B=new THREE.Box3(),b=new THREE.Box3(),T=new THREE.Matrix4();for(const{n,p,x,netze}of U){if(!/^licht/.test(x.fn||''))continue;B.makeEmpty();for(const m of netze){m.geometry.boundingBox||m.geometry.computeBoundingBox();T.identity();for(let q=m;q&&q!==p.node;q=q.parent){q.updateMatrix();T.premultiply(q.matrix);}B.union(b.copy(m.geometry.boundingBox).applyMatrix4(T));}if(B.isEmpty())continue;
    const c=B.getCenter(new THREE.Vector3()),mitte=c.toArray(),h=naechster(netze,p.node,c);nimm({id:x.fn,lr:x.s==='links'?'l':x.s==='rechts'?'r':'',bauteil:/^(Kotflügel|Seiten)/.test(p.name)?'Seitenblinker':c.x>2.36?'Rückleuchte':'Scheinwerfer',gross:false,netze,x,mitte,mitteWelt:v=>v.copy(h).applyMatrix4(p.node.matrixWorld)},true);}},
  stoff(m){for(const l of L)if(l.an)for(const n of l.netze)if(n.m===m)return n.q;return null;},
  anwenden(){for(const l of L)if(l.an)for(const n of l.netze)if(n.m.material!==kern.ghost)n.m.material=n.q;},
  boden(an){boeden=an;},
  takt(dt,innenraum){let neu=false;const S=bord.licht,tief=kern.umbau?.lage.cockpit?kern.umbau.lage.hub:0;vorn.m.position.y=hint.m.position.y=.004-tief;S.start=S.start_rot||S.start_weiss?1:0;if(st&&S.start){const q=stE.netze;for(const n of q){const f=S.start_weiss?FARBE.weiss:FARBE.rot;if(n.f!==f){n.f=f;n.q.emissive.setRGB(...f);neu=true;}}}
   for(const l of L){const z=S[l.k]||0;if(l.w!==z){const v=dt/(z>l.w?l.tau:l.tau*1.7);l.w=Math.abs(z-l.w)<=v?z:l.w+Math.sign(z-l.w)*v;neu=true;const an=l.w>.003;
     for(const n of l.netze){n.q.emissiveIntensity=l.staerke*l.w*l.w;if(n.tr)n.q.opacity=n.op+(.96-n.op)*l.w;if(an!==l.an&&n.m.material!==kern.ghost)n.m.material=an?n.q:n.b;}l.an=an;}
    if(l.an&&(l.fremd||l.netze.some(n=>n.m.parent))){(l.hofpunkt||l.e.mitteWelt)(M);D.copy(camera.position).sub(M).normalize();const d=l.dir,f=(D.x*d[0]+D.y*d[1]+D.z*d[2])/Math.hypot(d[0],d[1],d[2]),sicht=innenraum!==l.innen?0:Math.max(0,(f-.05)/.95);const o=l.w*l.w*(.16*sicht+.84*sicht**3);l.s.visible=o>.004&&l.hof>0;if(l.s.visible){l.s.position.copy(M).addScaledVector(D,.05);const g=l.hof*(.75+.6*sicht)*(.8+.2*l.w);l.s.scale.set(g,g,1);l.s.material.opacity=Math.min(1,o)*(l.hofpunkt===l.e.nabe?.45:1);}}else l.s.visible=false;}
   for(const k of['abblend','fern','rueck','brems','rueckfahr','blink_l','blink_r','nebel']){const z=S[k]||0,a=ist[k]||0;ist[k]=Math.abs(z-a)<.01?z:a+(z-a)*Math.min(1,dt*22);}
   let u=vorn.u;u.a.value=ist.abblend;u.b.value=ist.fern;u.l.value=ist.blink_l;u.r.value=ist.blink_r;vorn.m.visible=boeden&&!innenraum&&ist.abblend+ist.fern+ist.blink_l+ist.blink_r>.01;
   u=hint.u;u.a.value=ist.rueck*.35+ist.brems+ist.nebel*.6;u.b.value=ist.rueckfahr;u.l.value=ist.blink_l;u.r.value=ist.blink_r;hint.m.visible=boeden&&!innenraum&&u.a.value+ist.rueckfahr+ist.blink_l+ist.blink_r>.01;
   {const a=innenraum?.42:0,le=Math.max(S.lese_l,S.lese_r)*.6,b=Math.max(S.innen,le)*.62,z=S.innen>le?0:(S.lese_l-S.lese_r)*.22;if(ri!==a){ri=Math.abs(a-ri)<.002?a:ri+(a-ri)*Math.min(1,dt*3);raum.intensity=ri;neu=true;}if(li!==b||lz!==z){li=Math.abs(b-li)<.003?b:li+(b-li)*Math.min(1,dt*9);lz=z;lampe.intensity=li;lampe.position.z=z;neu=true;}}
   for(const q of anzeigen){const z=q.i*(.10+.90*S.armatur);if(Math.abs(q.b.emissiveIntensity-z)>.004){q.b.emissiveIntensity=z;neu=true;}}
   return neu;},
  aus(){for(const l of L){l.w=0;l.an=false;l.s.visible=false;}vorn.m.visible=hint.m.visible=false;ri=li=raum.intensity=lampe.intensity=0;for(const k in ist)ist[k]=0;for(const q of anzeigen)q.b.emissiveIntensity=q.i;}
 };
}
