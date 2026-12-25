// Riementrieb vorn am Motor: die Riemenscheiben des Hauptmodells drehen sich im genauen Verhältnis ihrer Durchmesser, der Aufdruck läuft mit dem Riemen um.
// Teile aus dem Modell (py/engine.py, py/funk.py): riemen_0 sitzt auf der Kurbelwelle, riemen_1.. sind die übrigen Scheiben, riemen_marken der Aufdruck. extras.riemen = Radius in Metern.
// Fehlen sie, gibt riementrieb() null zurück und alles bleibt, wie es ist.
const STRICHE=16,LANG=.42,TEILE=6,BREIT=.0013,HOCH=.0065;            // HOCH: Riemenrücken über dem Scheibenradius
export function riementrieb(kern){
 const{THREE}=kern,F=kern.funktion,L=[];if(!F)return null;
 for(const[id,T]of F.teile)if(/^riemen_\d+$/.test(id)&&T[0].x.riemen)L.push({nr:+id.slice(7),t:T[0]});
 L.sort((a,b)=>a.nr-b.nr);if(!L.length||L[0].nr!==0)return null;
 const r0=L[0].t.x.riemen,S=L.map(({t})=>{                           // eigener Drehknoten zwischen Teil und Netz, damit funktion.js das Teil weiter frei setzen kann
  const d=new THREE.Group();for(const c of[...t.node.children])d.add(c);t.node.add(d);return{d,p:t.x.p,r:t.x.riemen};});
 // Weg des Riemens: Hüllkurve um alle Scheiben, y nach oben, z nach links; wachsender Winkel ist die Laufrichtung der Kurbelwelle
 const W=[];for(let g=0;g<=720;g++){const w=g*Math.PI/360,c=Math.cos(w),s=Math.sin(w);let b=null,m=-9;for(const q of S){const h=q.p[1]*c+q.p[2]*s+q.r;if(h>m){m=h;b=q;}}const R=b.r+HOCH+.0004;W.push([b.p[1]+R*c,b.p[2]+R*s,c,s,0]);}
 for(let i=1;i<W.length;i++)W[i][4]=W[i-1][4]+Math.hypot(W[i][0]-W[i-1][0],W[i][1]-W[i-1][1]);
 const lang=W.at(-1)[4],x=S[0].p[0];let marken=null;
 const M=F.teile.get('riemen_marken')?.[0];
 if(M){let m=null;M.node.traverse(o=>{if(o.isMesh)m=o;});if(m){
  const alt=m.geometry,n=STRICHE*TEILE*2,g=new THREE.BufferGeometry(),index=[];
  for(let i=0;i<STRICHE;i++)for(let k=0;k<TEILE-1;k++){const a=(i*TEILE+k)*2;index.push(a,a+1,a+2,a+1,a+3,a+2, a,a+2,a+1,a+1,a+2,a+3);}      // beide Seiten, dann ist die Blickrichtung gleich
  for(const[k,q]of Object.entries(alt.attributes)){if(k==='position'||k==='normal')continue;const z=q.itemSize,f=new Float32Array(n*z);for(let i=0;i<n;i++)for(let j=0;j<z;j++)f[i*z+j]=q.getComponent(0,j);g.setAttribute(k,new THREE.BufferAttribute(f,z));}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setIndex(index);
  m.position.set(0,0,0);m.quaternion.identity();m.scale.set(1,1,1);m.updateMatrix();m.geometry=g;m.frustumCulled=false;marken=g;
 }}
 const V=[0,0,0,0];
 function ort(s){s=((s%lang)+lang)%lang;let a=0,b=W.length-1;while(b-a>1){const c=a+b>>1;if(W[c][4]<=s)a=c;else b=c;}const p=W[a],q=W[b],f=(s-p[4])/(q[4]-p[4]||1);for(let i=0;i<4;i++)V[i]=p[i]+(q[i]-p[i])*f;return V;}
 function zeichne(weg){
  if(!marken)return;const P=marken.attributes.position,N=marken.attributes.normal,ab=lang/STRICHE;let i=0;
  for(let k=0;k<STRICHE;k++)for(let j=0;j<TEILE;j++){const v=ort(weg+ab*(k+LANG*j/(TEILE-1)));for(const e of[-1,1]){P.setXYZ(i,x+e*BREIT,v[0],v[1]);N.setXYZ(i,0,v[2],v[3]);i++;}}
  P.needsUpdate=N.needsUpdate=true;if(!marken.boundingSphere)marken.computeBoundingSphere();if(!marken.boundingBox)marken.computeBoundingBox();
 }
 const Q=new THREE.Quaternion(),E=new THREE.Vector3(1,0,0),Z=new THREE.Vector3();let weg=0,vor=null;
 function lege(){for(const q of S){Q.setFromAxisAngle(E,weg*r0/q.r%(2*Math.PI));Z.fromArray(q.p).applyQuaternion(Q);q.d.quaternion.copy(Q);q.d.position.set(q.p[0]-Z.x,q.p[1]-Z.y,q.p[2]-Z.z);}zeichne(weg*(r0+HOCH/2));}
 lege();
 return{
  /** Kurbelwelle um so viel Grad weiterdrehen */
  dreh(grad){if(!grad)return false;weg+=grad*Math.PI/180;lege();return true;},
  /** Stellung aus dem gemeinsamen Fahrzustand (0 bis 720 Grad) übernehmen, der Umlauf wird mitgezählt */
  folge(phi){if(vor===null)vor=phi;const d=((phi-vor)%720+720)%720;vor=phi;return this.dreh(d>360?d-720:d);},
  laenge:lang,scheiben:S,get weg(){return weg;}
 };
}
