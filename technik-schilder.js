// Kennbild: ein kleines, unsichtbares Bild, in dem jedes Teil seine Nummer und Tiefe trägt. Damit ist bekannt, welche Teile wirklich zu sehen sind
// (Beschriftung ohne Raten) und was angetippt wurde, ohne Strahlen durch Millionen Dreiecke zu schicken.
import * as THREE from 'three';
import {luft} from './fluss.js';
const mat=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,blending:THREE.NoBlending,uniforms:{basis:{value:0},weit:{value:20}},
 vertexShader:`flat out int nr;out float z;uniform float basis;
#include <morphtarget_pars_vertex>
void main(){vec3 transformed=position;
#include <morphtarget_vertex>
vec4 p=vec4(transformed,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;nr=int(basis)+gl_InstanceID;
#else
nr=int(basis);
#endif
p=modelViewMatrix*p;z=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`flat in int nr;in float z;uniform float weit;out vec4 o;void main(){float t=clamp(z/weit,0.,.99999)*65536.;o=vec4(float(nr&255),float(nr>>8),floor(t/256.),floor(mod(t,256.)))/255.;}`});
export class Kennbild{
 constructor(kern){this.kern=kern;this.cam=new THREE.PerspectiveCamera();this.gross=new THREE.WebGLRenderTarget(4,4,{magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter});this.klein=new THREE.WebGLRenderTarget(9,9,{magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter});this.pix9=new Uint8Array(9*9*4);this.eintrag=[];}
 /** beide Programme vorab übersetzen, sonst stockt es bei der ersten Beschriftung */
 async vorab(){const r=this.kern.renderer,s=new THREE.Scene(),g=new THREE.BufferGeometry();for(const n of['position','normal'])g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(9),3));s.add(new THREE.Mesh(g,mat),new THREE.InstancedMesh(g,mat,1));
  const mit=f=>{const alt=r.getRenderTarget();r.setRenderTarget(this.klein);try{return f();}finally{r.setRenderTarget(alt);}};await mit(()=>r.compileAsync(s,this.cam));for(const o of[...s.children]){await luft();s.clear();s.add(o);o.frustumCulled=false;mit(()=>r.render(s,this.cam));}g.dispose();}
 /** zeichnet alle Objekte der Ebene 1; fang = [x,y] in CSS-Pixeln: nur die 9 Punkte darum */
 male(ziel,fang){const{renderer:r,scene:s,camera:c}=this.kern,k=this.cam;k.copy(c,false);k.layers.set(1);const v=c.view,w=v.fullWidth,h=v.fullHeight;
  if(fang)k.setViewOffset(w,h,v.offsetX+fang[0]-4.5,v.offsetY+fang[1]-4.5,9,9);k.updateMatrixWorld();
  this.eintrag.length=1;let n=1;const L=this.eintrag;
  s.traverseVisible(o=>{if(!o.isMesh||!(o.layers.mask&2))return;const b=n;o.onBeforeRender=()=>{mat.uniforms.basis.value=b;mat.uniformsNeedUpdate=true;};const m=o.isInstancedMesh?o.count:1;for(let i=0;i<m;i++)L.push(o,i);n+=m;});
  const alt=[r.getRenderTarget(),r.getClearAlpha(),s.background,s.environment];s.overrideMaterial=mat;s.environment=null;r.setRenderTarget(ziel);r.setClearAlpha(0);r.clear();r.render(s,k);
  s.overrideMaterial=null;s.environment=alt[3];r.setClearAlpha(alt[1]);r.setRenderTarget(alt[0]);
  s.traverseVisible(o=>{if(o.isMesh&&(o.layers.mask&2))o.onBeforeRender=leer;});}
 objekt(nr){return nr>0?[this.eintrag[nr*2-1],this.eintrag[nr*2]]:null;}
 /** Was liegt unter dem Finger? nächster Treffer um den Punkt */
 tippe(x,y){this.male(this.klein,[x,y]);this.kern.renderer.readRenderTargetPixels(this.klein,0,0,9,9,this.pix9);const p=this.pix9;let best=null,d0=99;for(let i=0;i<81;i++){const nr=p[i*4]+p[i*4+1]*256;if(!nr)continue;const d=Math.hypot(i%9-4,(i/9|0)-4);if(d<d0){d0=d;best=nr;}}return best?this.objekt(best):null;}
 /** ganzes Bild lesen: liefert {w,h,p} */
 async lies(){const r=this.kern.renderer,w=Math.round(innerWidth/4),h=Math.round(innerHeight/4);if(this.gross.width!==w||this.gross.height!==h){this.gross.setSize(w,h);this.pix=new Uint8Array(w*h*4);}
  this.male(this.gross);const c=this.cam.clone(),L=this.eintrag.slice();await r.readRenderTargetPixelsAsync(this.gross,0,0,w,h,this.pix);return{w,h,p:this.pix,cam:c,L};}
}
const leer=()=>{};

// ---------- Schilder: Name am Rand, dünne Linie zum Teil. Text steht still, die Linie folgt bewegten Teilen.
const E=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p?.append(e);return e;},SVG='http://www.w3.org/2000/svg';
export class Schilder{
 constructor(kern,kenn,wer){this.kern=kern;this.kenn=kenn;this.wer=wer;this.box=E('div','schilder');this.box.setAttribute('aria-hidden','true');document.getElementById('view').after(this.box);
  this.svg=document.createElementNS(SVG,'svg');this.box.append(this.svg);this.pool=[];this.marken=[];this.an=true;this.liste=[];this.lauf=0;this.steht=false;this.v=new THREE.Vector3();}
 eintrag(i){let s=this.pool[i];if(!s){s=this.pool[i]={el:E('span','',this.box),li:document.createElementNS(SVG,'path'),pt:document.createElementNS(SVG,'circle'),p:new THREE.Vector3(),n0:new THREE.Vector3(),q:new THREE.Vector3(),node:null,an:false,x:0,y:0,kx:0};s.pt.setAttribute('r','2.6');this.svg.append(s.li,s.pt);}return s;}
 weg(){if(this.steht){this.steht=false;this.box.classList.remove('da');}this.lauf++;}
 /** neu bestimmen, was zu sehen ist; A freie Fläche */
 async bestimme(A){const nr=++this.lauf;if(!this.an||!this.liste.length){this.box.classList.remove('da');this.steht=false;return;}
  const B=await this.kenn.lies();if(nr!==this.lauf)return;const{w,h,p,cam,L}=B,sx=innerWidth/w,sy=innerHeight/h,wahl=new Int16Array((L.length>>1)+1).fill(-2),K=this.liste.map((e,i)=>({e,i,n:0,x:0,y:0,b:1e9,px:-1,nr:0}));
  const welche=k=>{let z=wahl[k];if(z===-2){const t=this.wer(L[k*2-1],L[k*2]);z=wahl[k]=t?this.liste.findIndex(e=>e.k.test(t.schluessel)):-1;}return z;};
  const x0=Math.max(0,A.l/sx|0),x1=Math.min(w,A.r/sx|0),y0=Math.max(0,(innerHeight-A.b)/sy|0),y1=Math.min(h,(innerHeight-A.t)/sy|0);let l=1e9,r=-1e9,o=1e9,u=-1e9;const zl=new Float32Array(h).fill(1e9),zr=new Float32Array(h).fill(-1e9);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4,k=p[i]+p[i+1]*256;if(!k)continue;if(x<l)l=x;if(x>r)r=x;if(x<zl[y])zl[y]=x;if(x>zr[y])zr[y]=x;if(y<o)o=y;if(y>u)u=y;const z=welche(k);if(z>=0){const q=K[z];q.n++;q.x+=x;q.y+=y;}}
  if(r<l){this.box.classList.remove('da');return;}
  for(const q of K)if(q.n){q.x/=q.n;q.y/=q.n;}
  for(let y=y0+1;y<y1-1;y++)for(let x=x0+1;x<x1-1;x++){const i=(y*w+x)*4,k=p[i]+p[i+1]*256;if(!k)continue;const z=welche(k);if(z<0)continue;const q=K[z];let d=(x-q.x)**2+(y-q.y)**2;const f=(a)=>{const m=p[a]+p[a+1]*256;return m&&welche(m)===z;};if(!(f(i-4)&&f(i+4)&&f(i-w*4)&&f(i+w*4)))d+=260;if(d<q.b){q.b=d;q.px=x;q.py=y;q.nr=k;q.t=(p[i+2]*256+p[i+3])/65536*20;}}
  const schmal=A.r-A.l<620,max=schmal?(A.b-A.t<330?4:6):A.b-A.t<420?8:11;const da=K.filter(q=>q.n>(q.e.klein?3:9)&&q.px>=0).slice(0,max),P=cam.projectionMatrix.elements;
  this.pool.forEach(s=>s.an=false);const S=da.map((q,i)=>{const s=this.eintrag(i),nx=(q.px+.5)/w*2-1,ny=(q.py+.5)/h*2-1;s.p.set((nx+P[8])*q.t/P[0],(ny+P[9])*q.t/P[5],-q.t).applyMatrix4(cam.matrixWorld);const T=this.wer(L[q.nr*2-1],L[q.nr*2]);s.node=q.e.fest?null:T.node||null;if(s.node){s.node.updateWorldMatrix?.(true,false);s.n0.setFromMatrixPosition(s.node.matrixWorld);}
   if(s.txt!==q.e.n){s.txt=s.el.textContent=q.e.n;}s.el.style.display='';s.b=s.el.offsetWidth;s.an=true;s.ax=(nx+1)/2*innerWidth;s.ay=(1-ny)/2*innerHeight;return s;});
  const ml=l*sx,mr=r*sx,mo=innerHeight-u*sy,mu=innerHeight-o*sy;schmal?this.zeilen(S,A,mo,mu):this.spalten(S,A,ml,mr,(y,links)=>{let e=links?1e9:-1e9;for(let q=Math.floor((innerHeight-y-28)/sy);q<=Math.ceil((innerHeight-y+2)/sy);q++)if(q>=0&&q<h)e=links?Math.min(e,zl[q]*sx):Math.max(e,(zr[q]+1)*sx);return e;});
  for(const s of this.pool){s.el.style.display=s.li.style.display=s.pt.style.display=s.an?'':'none';if(s.an)s.el.style.transform=`translate(${Math.round(s.x)}px,${Math.round(s.y)}px)`;}
  this.steht=true;this.folge(true);this.box.classList.add('da');}
 spalten(S,A,ml,mr,rand){const H=30;S.sort((a,b)=>a.ax-b.ax);const n=Math.ceil(S.length/2);for(const[L,links]of[[S.slice(0,n),true],[S.slice(n),false]]){L.sort((a,b)=>a.ay-b.ay);const o=A.t+12,u=A.b-38;let vor=o-H;
   L.forEach((s,i)=>{const bis=Math.max(vor+H,u-(L.length-1-i)*H);let best=1e9;for(let y=vor+H;y<=bis;y+=5){const x=links?Math.max(Math.min(A.l+12,Math.max(12,A.l-14)),ml-30-s.b):Math.min(A.r-12-s.b,mr+30),e=rand(y,links),ueber=links?x+s.b+10-e:e-x+10,k=Math.abs(y+13-s.ay)+Math.max(0,ueber)*2.6;if(k<best){best=k;s.y=y;s.x=x;}}vor=s.y;
    s.kx=links?s.x+s.b+3:s.x-3;s.ky=s.y+13;s.kn=links?12:-12;});}}
 zeilen(S,A,mo,mu){const H=27;S.sort((a,b)=>a.ay-b.ay);const n=Math.ceil(S.length/2);for(const[L,oben]of[[S.slice(0,n),true],[S.slice(n),false]]){L.sort((a,b)=>a.ax-b.ax);const li=L.slice(0,Math.ceil(L.length/2)),re=L.slice(li.length);li.sort((a,b)=>b.ax-a.ax);re.sort((a,b)=>a.ax-b.ax);const z=Math.max(li.length,re.length);
   const y0=oben?Math.max(A.t+8,mo-16-z*H):Math.min(A.b-8-z*H,mu+14);for(const[M,links]of[[li,true],[re,false]])M.forEach((s,i)=>{s.x=links?A.l+10:A.r-10-s.b;s.y=y0+(oben?i:z-1-i)*H;s.kx=links?Math.min(s.x+s.b-10,Math.max(s.x+12,s.ax)):Math.max(s.x+10,Math.min(s.x+s.b-12,s.ax));s.ky=oben?s.y+25:s.y-1;s.kn=0;});}}
 /** Linienenden nachführen */
 folge(immer=false){if(!this.steht)return;const v=this.v,c=this.kern.camera;for(const s of this.pool){if(!s.an||!immer&&!s.node)continue;v.copy(s.p);if(s.node){s.q.setFromMatrixPosition(s.node.matrixWorld);v.add(s.q).sub(s.n0);}v.project(c);const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;
   s.li.setAttribute('d',`M${s.kx.toFixed(1)} ${s.ky.toFixed(1)}h${s.kn}L${x.toFixed(1)} ${y.toFixed(1)}`);s.pt.setAttribute('cx',x.toFixed(1));s.pt.setAttribute('cy',y.toFixed(1));}}
 /** runde Nummern direkt am Teil: [{v:Vector3,n,f:Farbe,stark}] oder null */
 nummern(L){const n=L?L.length:0;for(let i=0;i<Math.max(n,this.marken.length);i++){let e=this.marken[i];if(i>=n){if(e.da){e.da=false;e.el.style.display='none';}continue;}if(!e)e=this.marken[i]={el:E('b','',this.box),da:true};if(!e.da){e.da=true;e.el.style.display='';}
   const m=L[i];if(e.n!==m.n)e.el.textContent=e.n=m.n;if(e.f!==m.f){e.f=m.f;e.el.style.setProperty('--f',m.f);}if(e.s!==m.stark){e.s=m.stark;e.el.classList.toggle('stark',!!m.stark);}this.v.copy(m.v).project(this.kern.camera);e.el.style.transform=`translate(${((this.v.x+1)/2*innerWidth-13).toFixed(1)}px,${((1-this.v.y)/2*innerHeight-13).toFixed(1)}px)`;}}
 aus(){this.weg();this.nummern(null);this.liste=[];}
}
