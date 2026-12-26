// Kamerafahrt der Seite: Aufnahmen an festen Stellen des Scrollwegs, dazwischen eine ruhige Kurve ohne Überschwingen. Gleiche Scrollposition ergibt immer dieselbe Kamera.
import {THREE,pose,camera,controls,mitte,versatz,kern} from './viewer.js';
const R=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** Richtung vom Ziel zur Kamera. az in Grad: -90 von vorn, 0 linke Seite, 90 von hinten, 180 rechte Seite; el über dem Boden */
export const richtung=(az,el)=>V(Math.sin(az*R)*Math.cos(el*R),Math.sin(el*R),Math.cos(az*R)*Math.cos(el*R));
export const winkel=([x,y,z])=>[Math.atan2(x,z)/R,Math.atan2(y,Math.hypot(x,z))/R];
/** az um ganze Umdrehungen so verschieben, dass er nahe an bezug liegt */
export const nahe=(az,bezug)=>az+Math.round((bezug-az)/360)*360;
export const kasten=([a,b,c],[d,e,f])=>{const L=[];for(const x of[a,d])for(const y of[b,e])for(const z of[c,f])L.push(V(x,y,z));return L;};
// Kanäle: az, el, ln Abstand, Ziel x y z, Bildwinkel, Versatz der Bildmitte x y
// Eine Aufnahme des ganzen Autos rechnet mit gut 2000 Punkten. Kommt nur ein Abschnitt dazu (behalte), gelten die schon gerechneten weiter, bis sich Fenster, Fläche oder Hülle ändern
const merk=new Map();let gilt=false,huelle=null;
export function behalte(f){gilt=true;try{return f();}finally{gilt=false;}}
export function aufnahme(az,el,fov,A,o={}){
 if(o.pts||o.nur)return rechne(az,el,fov,A,o);if(huelle!==kern.huelle){const alt=kern.huelle;kern.huelle=huelle=function(L){merk.clear();return alt.call(this,L);};}
 const n=[az,el,fov,A.l,A.t,A.r,A.b,o.t??0,o.mal,o.rand,innerWidth,innerHeight].join();let k=gilt&&merk.get(n);if(!k){if(merk.size>400)merk.clear();merk.set(n,k=rechne(az,el,fov,A,o));}return k.slice();}
// ohne Angabe gilt das geschlossene Auto, auch wenn gerade ein zerlegtes zu sehen ist
function rechne(az,el,fov,A,o){const g=pose(richtung(az,el),fov,0,A,o.pts||null,{t:0,...o});return[az,el,Math.log(g.d*(o.mal||1)),g.t.x,g.t.y,g.t.z,fov,innerWidth/2-(A.l+A.r)/2,innerHeight/2-(A.t+A.b)/2];}
/** Kurve durch Stützstellen {y,k}, y aufsteigend; monoton je Kanal (Fritsch und Carlson), Halt bei zwei gleichen Aufnahmen */
export function kurve(S){
 const n=S.length,m=S[0].k.length,T=S.map(()=>new Array(m).fill(0)),h=[],d=[];
 for(let i=0;i<n-1;i++){h[i]=Math.max(1e-6,S[i+1].y-S[i].y);d[i]=S[i].k.map((v,j)=>(S[i+1].k[j]-v)/h[i]);}
 for(let i=1;i<n-1;i++)for(let j=0;j<m;j++){const a=d[i-1][j],b=d[i][j];if(a*b>0){const w=2*h[i]+h[i-1],q=h[i]+2*h[i-1];T[i][j]=(w+q)/(w/a+q/b);}}
 if(n>1&&S[0].los)T[0]=d[0].slice();
 return(y,z=new Array(m))=>{if(y<=S[0].y||n<2){for(let j=0;j<m;j++)z[j]=S[0].k[j];return z;}if(y>=S[n-1].y){for(let j=0;j<m;j++)z[j]=S[n-1].k[j];return z;}
  let i=0;while(y>S[i+1].y)i++;const t=(y-S[i].y)/h[i],a=S[i].k,b=S[i+1].k,t2=t*t,t3=t2*t,p=2*t3-3*t2+1,q=t3-2*t2+t,r=3*t2-2*t3,s=t3-t2;for(let j=0;j<m;j++)z[j]=p*a[j]+q*h[i]*T[i][j]+r*b[j]+s*h[i]*T[i+1][j];return z;};
}
const blick=V(0,0,0);
export function stelle(k){const d=Math.exp(k[2]);controls.target.set(k[3],k[4],k[5]);camera.position.copy(richtung(k[0],Math.min(88,k[1]))).multiplyScalar(d).add(controls.target);camera.lookAt(blick.copy(controls.target));camera.fov=k[6];mitte(k[7],k[8]);camera.updateProjectionMatrix();}
/** jetzige Kamera als Kanäle */
export function jetzt(bezug=0){const o=camera.position.clone().sub(controls.target),[az,el]=winkel(o.toArray()),v=camera.view,q=v?.enabled?{x:v.offsetX,y:v.offsetY}:versatz();return[nahe(az,bezug),el,Math.log(Math.max(.05,o.length())),controls.target.x,controls.target.y,controls.target.z,camera.fov,q.x,q.y];}
export const mische=(a,b,k,z=[])=>{for(let j=0;j<b.length;j++)z[j]=a[j]+(b[j]-a[j])*k;return z;};
