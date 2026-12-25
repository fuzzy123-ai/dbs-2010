// Luft aus den Düsen: wenige, sehr zarte Bänder in einem einzigen Zeichenaufruf. Farbe folgt der Temperatur, Tempo dem Gebläse.
export function luftstrom(kern,liste,bord){
 const {THREE,scene}=kern,aus=[];                                    // [x,y,z, Richtung, Gruppe 0 Gesicht 1 Scheibe 2 Füße, id]
 const N0=new Map();for(const e of liste)if(/^duese/.test(e.id)&&!/_(seite|menge)$/.test(e.id)&&e.netze.length)N0.set(e.id.replace(/_hoehe$/,''),e);for(const[n,e]of N0)aus.push({p:[e.mitte[0]+.02,e.mitte[1],e.mitte[2]],d:[1,.10,e.mitte[2]>.4?-.10:e.mitte[2]<-.4?.10:0],b:.036,h:.016,g:0,kh:[n,n+'_hoehe'],ks:n+'_seite',km:n+'_menge'});
 if(!aus.length)for(const z of[.655,.07,-.07,-.655])aus.push({p:[z*z>.2?1.885:1.925,.773,z],d:[1,.10,z>.4?-.1:z<-.4?.1:0],b:.040,h:.018,g:0});
 for(const z of[-.42,-.14,.14,.42])aus.push({p:[1.60,.885,z],d:[.62,.80,0],b:.10,h:.01,g:1});for(const z of[.50,.32,-.32,-.50])aus.push({p:[1.80,.52,z],d:[.35,-1,0],b:.05,h:.02,g:2});
 const JE=7,N=aus.length*JE,SEG=22,geo=new THREE.InstancedBufferGeometry(),pos=[],idx=[];for(let i=0;i<=SEG;i++)pos.push(i/SEG,-1,0,i/SEG,1,0);for(let i=0;i<SEG;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);const P=new Float32Array(N*3),D=new Float32Array(N*3),Q=new Float32Array(N*4);let rnd=7;const z=()=>(rnd=rnd*16807%2147483647)/2147483647;
 aus.forEach((a,k)=>{for(let j=0;j<JE;j++){const i=k*JE+j;P.set([a.p[0],a.p[1]+(z()-.5)*2*a.h,a.p[2]+(z()-.5)*2*a.b],i*3);D.set(a.d,i*3);Q.set([z(),z(),a.g,.7+.6*z()],i*4);}});
 geo.setAttribute('ort',new THREE.InstancedBufferAttribute(P,3));const ri=new THREE.InstancedBufferAttribute(D,3);geo.setAttribute('dir',ri);const qi=new THREE.InstancedBufferAttribute(Q,4);geo.setAttribute('art',qi);geo.instanceCount=N;
 const u={t:{value:0},kraft:{value:new THREE.Vector3()},farbe:{value:new THREE.Color()},wucht:{value:0}};
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:u,
  vertexShader:`attribute vec3 ort,dir;attribute vec4 art;uniform float t,wucht;uniform vec3 kraft;varying float s,k,q;
   vec3 bahn(float x){float len=(art.z<.5?.62:.40)*art.w*(.75+.35*wucht);vec3 d=normalize(dir),v=abs(d.y)>.9?vec3(0.,0.,1.):normalize(cross(d,vec3(0.,1.,0.))),w=cross(v,d);float a=x*x*len;
    return ort+d*x*len+v*a*(.20*(art.x-.5)+.055*sin(x*5.+art.y*40.-t*(1.2+art.x)))+w*a*(.20*(art.y-.5)+.05*sin(x*4.3+art.x*31.-t*1.5));}
   void main(){s=position.x;q=position.y;float g=art.z<.5?kraft.x:art.z<1.5?kraft.y:kraft.z;float lauf=fract(t*(.35+.45*wucht)*art.w+art.x*7.);float puls=.45+.55*smoothstep(.42,0.,abs(fract(s-lauf+.5)-.5));k=g*puls*step(.05,art.w)*smoothstep(0.,.10,s)*pow(1.-s,1.35);
    vec3 a=bahn(s),b=bahn(s+.03);vec4 m=modelViewMatrix*vec4(a,1.);vec3 r=normalize(cross((modelViewMatrix*vec4(b,1.)).xyz-m.xyz,m.xyz));m.xyz+=r*q*(.0015+.0062*s);gl_Position=projectionMatrix*m;}`,
  fragmentShader:'uniform vec3 farbe;varying float s,k,q;void main(){float r=1.-q*q;gl_FragColor=vec4(farbe*k*r*r,1.);}'});
 const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.visible=false;m.renderOrder=12;scene.add(m);const kalt=new THREE.Color(.42,.66,.95),lau=new THREE.Color(.74,.77,.80),heiss=new THREE.Color(1,.52,.27),ZF=new THREE.Color(),V=new THREE.Vector3();let frisch=0,alt=0,version=-1;const W0=Q.slice();
 function duesen(){const q=bord.s.duese;let neu=false;aus.forEach((e,i)=>{if(!e.kh)return;const y=.10-(q[e.kh[1]]||q[e.kh[0]]||0)*.38,z=e.d[2]-(q[e.ks]||0)*.5,k=1-(q[e.km]||0);if(e.y===y&&e.z===z&&e.k===k)return;neu=true;e.y=y;e.z=z;e.k=k;for(let n=i*JE;n<(i+1)*JE;n++){D[n*3+1]=y;D[n*3+2]=z;Q[n*4+3]=W0[n*4+3]*k;}});if(neu)ri.needsUpdate=qi.needsUpdate=true;}
 return{m,
  takt(dt,innen,offen){const s=bord.s,an=s.zuendung===2&&s.geblaese>0&&innen,w=s.geblaese/7;
   if(bord.version!==version){version=bord.version;const key=s.geblaese+s.temp*10+(s.ac?1e3:0)+(s.luft_scheibe?2e3:0)+(s.luft_gesicht?4e3:0)+(s.luft_fuss?8e3:0);if(key!==alt){if(alt)frisch=7;alt=key;}duesen();}
   frisch=Math.max(0,frisch-dt);const st=an&&(offen||frisch>0)?.11+.07*w:0,K=u.kraft.value;V.set(s.luft_gesicht?st:st*.12,s.luft_scheibe?st:0,s.luft_fuss?st:0);K.lerp(V,Math.min(1,dt*3));if(K.x+K.y+K.z<.004&&!st){m.visible=false;return false;}u.wucht.value+=(w-u.wucht.value)*Math.min(1,dt*3);u.t.value+=dt;      // sichtbar nur, solange jemand an der Klima stellt
   const T=(s.temp-22)/6,f=T<0?kalt:heiss,k=T<0&&!(s.ac&&bord.A.z.laeuft)?Math.abs(T)*.35:Math.abs(T);u.farbe.value.lerp(ZF.copy(lau).lerp(f,Math.min(1,k)),Math.min(1,dt*2.5));
   m.visible=innen&&K.x+K.y+K.z>.004;return m.visible;},
  aus(){m.visible=false;}};
}
