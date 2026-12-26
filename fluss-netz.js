// Netze zusammenfassen und vergröbern, reine Rechnung ohne three.js. Läuft im Worker (fluss.js übergibt den Text der Funktionen) und als Ersatz auch im Hauptfaden.
// Darum benutzt jede Funktion nur, was sie als Wert bekommt.
/** T: [{p,n,ao: [Feld, Schrittweite, Versatz, Faktor], c Eckpunkte, m Lage, q Lage der Normalen, spiegel, w Stoffwerte, still, x Index oder null}] */
export function verschmelzeRoh(T,glatt){
 let nv=0,ni=0;for(const t of T){nv+=t.c;ni+=t.x?t.x.length:t.c;}
 const P=new Float32Array(nv*3),N=new Int8Array(nv*4),F=glatt?null:new Uint8Array(nv*4),S=glatt?null:new Uint8Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let a=0,b=0;
 for(const{p,n,ao,c,m,q,spiegel,w,still,x}of T){const[pa,ps,po,pk]=p,[na,ns,no,nk]=n;
  for(let i=0,j=a*3,k=a*4;i<c;i++,j+=3,k+=4){const u=i*ps+po,x=pa[u]*pk,y=pa[u+1]*pk,z=pa[u+2]*pk;P[j]=m[0]*x+m[4]*y+m[8]*z+m[12];P[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13];P[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   const v=i*ns+no,d=na[v]*nk,e=na[v+1]*nk,f=na[v+2]*nk,X=q[0]*d+q[3]*e+q[6]*f,Y=q[1]*d+q[4]*e+q[7]*f,Z=q[2]*d+q[5]*e+q[8]*f,l=127/(Math.sqrt(X*X+Y*Y+Z*Z)||1);N[k]=X*l;N[k+1]=Y*l;N[k+2]=Z*l;}
  if(F){const[aa,as,av,ak]=ao||[];for(let i=0,k=a*4;i<c;i++,k+=4){F[k]=w[0];F[k+1]=w[1];F[k+2]=w[2];F[k+3]=ao?aa[i*as+av]*ak*255:255;S[k]=w[3];S[k+1]=w[4];S[k+2]=still?0:255;}}
  const o=x?x.length:c;for(let i=0;i<o;i+=3){I[b++]=a+(x?x[i]:i);const y=a+(x?x[i+1]:i+1),z=a+(x?x[i+2]:i+2);I[b++]=spiegel?z:y;I[b++]=spiegel?y:z;}a+=c;}
 return{P,N,F,S,I};
}
/** Eckpunkte im selben Rasterfeld (Meter) mit ähnlicher Normale werden einer. Spart zwei Drittel der Dreiecke, die Umrisse bleiben. */
export function vereinfacheRoh(P,N,I,raster){
 const n=P.length/3,K=new Map(),ziel=new Uint32Array(n),p=[],q=[],c=[];
 for(let i=0;i<n;i++){const a=i*3,b=i*4,x=N[b],y=N[b+1],z=N[b+2],X=Math.abs(x),Y=Math.abs(y),Z=Math.abs(z),r=X>Y&&X>Z?(x>0?0:1):Y>Z?(y>0?2:3):(z>0?4:5);
  const k=((Math.round(P[a]/raster)+4096)*8192+Math.round(P[a+1]/raster)+4096)*8192*8+(Math.round(P[a+2]/raster)+4096)*8+r;let j=K.get(k);if(j===undefined){j=c.length;K.set(k,j);c.push(0);p.push(0,0,0);q.push(0,0,0);}
  ziel[i]=j;c[j]++;const e=j*3;p[e]+=P[a];p[e+1]+=P[a+1];p[e+2]+=P[a+2];q[e]+=x;q[e+1]+=y;q[e+2]+=z;}
 const Q=new Float32Array(p.length),M=new Int8Array(c.length*4),J=[];for(let j=0;j<c.length;j++){const e=j*3,l=127/(Math.hypot(q[e],q[e+1],q[e+2])||1);for(let k=0;k<3;k++){Q[e+k]=p[e+k]/c[j];M[j*4+k]=q[e+k]*l;}}
 for(let i=0;i<I.length;i+=3){const a=ziel[I[i]],b=ziel[I[i+1]],d=ziel[I[i+2]];if(a!==b&&b!==d&&a!==d)J.push(a,b,d);}
 return{P:Q,N:M,F:null,S:null,I:c.length>65535?new Uint32Array(J):new Uint16Array(J)};
}
/** umschließende Kugel wie BufferGeometry.computeBoundingSphere: [x,y,z,r] */
export function kugelRoh(P){
 let a=1e9,b=1e9,c=1e9,d=-1e9,e=-1e9,f=-1e9;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z;}
 const X=(a+d)/2,Y=(b+e)/2,Z=(c+f)/2;let r=0;for(let i=0;i<P.length;i+=3){const x=P[i]-X,y=P[i+1]-Y,z=P[i+2]-Z,q=x*x+y*y+z*z;if(q>r)r=q;}return[X,Y,Z,Math.sqrt(r)];
}
/** ein Auftrag: zusammenfassen und, wenn raster>0, vergröbern */
export function netzRoh(verschmelzeRoh,vereinfacheRoh,kugelRoh,{T,glatt,raster}){let r=verschmelzeRoh(T,glatt);if(raster)r=vereinfacheRoh(r.P,r.N,r.I,raster);r.K=kugelRoh(r.P);return r;}
