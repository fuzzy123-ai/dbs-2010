// Beschriftung im Bild: kleine Schilder mit Bezugslinie. Sie suchen sich selbst einen freien Platz, überdecken sich nie und bleiben in der freien Fläche.
// Keine Linie läuft hinter einem fremden Schild; findet sich kein solcher Platz, entfällt das unwichtigste Schild.
const RICHT=[[0,-1],[.8,-.8],[-.8,-.8],[1,0],[-1,0],[.8,.8],[-.8,.8],[0,1]],WEITE=[46,78,116,160,215],ZUVIEL=2000;      // ZUVIEL: Kosten je Linie hinter einem fremden Schild; ab da gilt der Platz als unbrauchbar
/** Trifft die Strecke a-b das Rechteck x,y,w,h samt Rand m? Genau gerechnet (Beschnitt nach Liang und Barsky) */
export function trifft(ax,ay,bx,by,x,y,w,h,m=0){
 const dx=bx-ax,dy=by-ay;let u=0,v=1;x-=m;y-=m;w+=2*m;h+=2*m;
 for(let k=0;k<4;k++){const p=k===0?-dx:k===1?dx:k===2?-dy:dy,q=k===0?ax-x:k===1?x+w-ax:k===2?ay-y:y+h-ay;if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>v)return false;if(r>u)u=r;}else{if(r<u)return false;if(r<v)v=r;}}}
 return true;}
/** Beginn der Bezugslinie am Rand des Schildes */
const linieX=(x,y,w,h,ax,ay)=>ay>y&&ay<y+h?(ax>x?x+w:x):Math.min(x+w-10,Math.max(x+10,ax)),linieY=(y,h,ay)=>ay>y+h?y+h:ay<y?y:y+h/2;
export class Schilder{
 constructor(kern,eltern=document.body){
  this.kern=kern;const b=this.box=document.createElement('div');b.className='kw-schilder';b.setAttribute('aria-hidden','true');b.hidden=true;const NS='http://www.w3.org/2000/svg';this.svg=document.createElementNS(NS,'svg');b.append(this.svg);this.L=[];
  this.sperre={an:false,x:0,y:0,w:0,h:0,W:0};
  for(let i=0;i<9;i++){const e=document.createElement('div');e.className='kw-schild';const n=document.createElement('b'),z=document.createElement('span');e.append(n,z);b.append(e);const l=document.createElementNS(NS,'path'),c=document.createElementNS(NS,'circle');c.setAttribute('r','3');this.svg.append(l,c);
   this.L.push({e,n,z,l,c,id:'',tn:'',tz:'',w:0,h:0,x:0,y:0,ax:0,ay:0,sx:0,sy:0,kx:0,ky:0,wahl:-1,an:false,farbe:'',warte:0});}
  eltern.append(b);}
 zeige(an){this.box.hidden=!an;this.kopf=document.querySelector('header');for(const s of this.L)s.wahl=-1;}
 weg(){this.box.remove();}
 /** Liste {id,name,zahl,p:Vector3,r:Vorzugsrichtung,farbe} nach Wichtigkeit; A freie Fläche; hindernis: Punkte n/p (x,y,Gewicht; t=1 auf dem Antriebsstrang) und Strecken m/s (Pfeile; ab fest nur für das Schild 'druck'), die frei bleiben sollen */
 setze(liste,n,A,v,hindernis){
  const c=this.kern.camera,W=innerWidth,H=innerHeight,eng=Math.min(W,H)<480,l=A.l+8,r=A.r-8,t=A.t+(eng?8:8),b=A.b-8,max=Math.max(4,Math.min(8,Math.floor((A.r-A.l)*(A.b-A.t)/38000)));let da=0;const K=this.sperre;K.an=!!this.kopf&&!eng&&!document.body.matches('.near,.inside');if(K.an&&K.W!==W){const q=this.kopf.getBoundingClientRect();K.W=W;K.x=q.left;K.y=q.top;K.w=q.width;K.h=q.height;}
  for(let i=0;i<this.L.length;i++){const s=this.L[i],q=i<n&&da<max?liste[i]:null;let ok=!!q;
   if(q){v.copy(q.p).project(c);s.ax=(v.x+1)/2*W;s.ay=(1-v.y)/2*H;ok=v.z<1&&s.ax>l-4&&s.ax<r+4&&s.ay>t-4&&s.ay<b+4;}
   if(ok){if(s.id!==q.id){s.id=q.id;s.wahl=-1;}
    if(s.tn!==q.name){s.tn=q.name;s.n.textContent=q.name;s.w=0;}if(s.tz!==q.zahl){const la=s.tz.length!==q.zahl.length;s.tz=q.zahl;s.z.textContent=q.zahl;if(la)s.w=0;}
    if(s.farbe!==q.farbe){s.farbe=q.farbe;s.e.style.setProperty('--f',q.farbe);s.l.style.stroke=q.farbe;s.c.style.fill=q.farbe;}
    if(!s.an){s.an=true;s.e.classList.add('an');s.l.style.display=s.c.style.display='';}
    if(!s.w){s.w=Math.ceil(s.e.offsetWidth);s.h=Math.ceil(s.e.offsetHeight);}ok=this.platz(s,i,q.r,l,r,t,b,hindernis,eng);}
   if(!ok){if(s.an){s.an=false;s.e.classList.remove('an');s.l.style.display=s.c.style.display='none';}s.wahl=-1;}else da++;}
 }
 platz(s,i,vor,l,r,t,b,hind,eng){
  let best=1e9,bw=-1,bx=0,by=0;
  for(let k=0;k<40;k++){const d=RICHT[k&7],w=WEITE[k>>3]*(eng?.72:1);const x=Math.min(r-s.w,Math.max(l,s.ax+d[0]*w-s.w/2+d[0]*s.w*.42)),y=Math.min(b-s.h,Math.max(t,s.ay+d[1]*w-s.h/2));
   let k0=w*.35+(k===s.wahl?-9:0)-(vor?(d[0]*vor[0]+d[1]*vor[1])*46:0);if(s.ax>x-6&&s.ax<x+s.w+6&&s.ay>y-6&&s.ay<y+s.h+6)k0+=400;
   const sx=linieX(x,y,s.w,s.h,s.ax,s.ay),sy=linieY(y,s.h,s.ay);
   for(let j=0;j<i;j++){const q=this.L[j];if(!q.an)continue;const ox=Math.min(x+s.w,q.x+q.w)-Math.max(x,q.x)+8,oy=Math.min(y+s.h,q.y+q.h)-Math.max(y,q.y)+6;if(ox>0&&oy>0)k0+=1e4;if(q.ax>x-5&&q.ax<x+s.w+5&&q.ay>y-5&&q.ay<y+s.h+5)k0+=160;
    if(trifft(sx,sy,s.ax,s.ay,q.x,q.y,q.w,q.h,3))k0+=ZUVIEL;if(trifft(q.sx,q.sy,q.ax,q.ay,x,y,s.w,s.h,3))k0+=ZUVIEL;}      // Linien laufen nie hinter fremden Schildern
   {const q=this.sperre;if(q.an&&x<q.x+q.w+8&&x+s.w>q.x-8&&y<q.y+q.h+6&&y+s.h>q.y-6)k0+=5000;}
   for(let j=0;j<hind.n;j++){const hx=hind.p[j*3],hy=hind.p[j*3+1];if(hx>x-10&&hx<x+s.w+10&&hy>y-8&&hy<y+s.h+8)k0+=hind.p[j*3+2];
    else if(hind.t[j]&&Math.abs(hx-s.ax)+Math.abs(hy-s.ay)>34&&trifft(sx,sy,s.ax,s.ay,hx-11,hy-11,22,22))k0+=170;}      // Bezugslinien möglichst nicht quer über den Antriebsstrang
   for(let j=0,m=s.id==='druck'?hind.m:hind.fest;j<m;j++)if(trifft(hind.s[j*4],hind.s[j*4+1],hind.s[j*4+2],hind.s[j*4+3],x,y,s.w,s.h,8))k0+=260;
   if(k0<best){best=k0;bw=k;bx=x;by=y;}}
  if(best>=ZUVIEL)return false;s.wahl=bw;s.x=bx;s.y=by;s.sx=linieX(bx,by,s.w,s.h,s.ax,s.ay);s.sy=linieY(by,s.h,s.ay);
  const X=Math.round(bx*2)/2,Y=Math.round(by*2)/2;if(X!==s.kx||Y!==s.ky||s.ax!==s.lx||s.ay!==s.ly){s.kx=X;s.ky=Y;s.lx=s.ax;s.ly=s.ay;s.e.style.transform=`translate(${X}px,${Y}px)`;
   s.l.setAttribute('d',`M${linieX(X,Y,s.w,s.h,s.ax,s.ay).toFixed(1)} ${linieY(Y,s.h,s.ay).toFixed(1)}L${s.ax.toFixed(1)} ${s.ay.toFixed(1)}`);s.c.setAttribute('cx',s.ax.toFixed(1));s.c.setAttribute('cy',s.ay.toFixed(1));}
  return true;}
}
