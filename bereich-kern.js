// Gemeinsamer Unterbau der Abschnitte Motor und Getriebe (bereich-motor.js, bereich-getriebe.js): Laden, Stoffe, Öffnen, Kamera, Beschriftung, Antippen, Karte.
// Zutaten, unverändert von den anderen Modulen: antrieb*.js (Fahrzustand, Bedienfeld), technik-satz/-stoff/-haupt/-schilder/-ui.js, lern/*.
//
// Jeder Abschnitt: const b=await start(kern) -> {karte, an(ziel), aus(), setze(p), zeigt(teil), tipp, taste, passt, offen}, dazu
//  karte          eigenes Element mit Überschrift, Text und Steuerung; die Seite hängt es in ihre Tafel. Ohne Platz hängt es sich selbst an body.
//  an(ziel)       ziel.p Startstelle 0..1, ziel.wirt Element für die Karte, ziel.selbst=false: Motor nicht von selbst starten
//  setze(p)       Stelle im Abschnitt: 0 geschlossen, öffnet sich, ab etwa .45 offen. Rückwärts genauso.
//  zieh(dx,dy)    Bild von Hand drehen (Bildpunkte), zoome(f)
//  kamera         true: der Abschnitt stellt die Kamera selbst. Führt die Seite die Kamera, auf false setzen und aufnahme(p,A) für die eigene Fahrt benutzen
//  aufnahme(p,A)  {az,el,d,t,fov,x,y}: Winkel in Grad, Abstand, Ziel, Bildwinkel, Versatz der Bildmitte für die freie Fläche A
//  flaeche()      freie Fläche neben der Karte {l,t,r,b}
import {antrieb,bedienfeld,gasstoff} from './antrieb.js';
import {Satz} from './technik-satz.js';
import {Haupt} from './technik-haupt.js';
import {Kennbild,Schilder} from './technik-schilder.js';
import {werte,wegKraft} from './technik-stoff.js';
import {el,knopf,nb} from './technik-ui.js';
import {fest,FACTS} from './parts.js';
import {aeusserste,aeussersteDann,luft,dringend} from './fluss.js';
export {el,knopf,nb,antrieb,wegKraft};
export const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,weich=t=>t*t*(3-2*t),rampe=(x,a,b)=>weich(klemm((x-a)/(b-a)));
export const ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches,quer=matchMedia('(max-height:480px)'),hoch=matchMedia('(max-width:760px) and (min-height:481px)');
const klein=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900,R=Math.PI/180;
let blatt=null;
export const stil=()=>blatt??=Promise.all(['bereich.css','antrieb.css'].map(n=>new Promise(ok=>{const u=new URL(n,import.meta.url).href;if([...document.styleSheets].some(s=>s.href===u))return ok();const l=el('link');l.rel='stylesheet';l.href=u;l.onload=l.onerror=()=>ok();document.head.append(l);})));
/** einzige Ladefunktion für Text: kern.datei der Seite, sonst fetch */
const json=async(kern,n)=>{if(kern.datei)return JSON.parse(new TextDecoder().decode(await kern.datei(n,{merken:true})));const r=await fetch(new URL(n,import.meta.url));if(!r.ok)throw new Error(n+' '+r.status);return r.json();};

/** äußerste Punkte eines Netzes am geschlossenen Auto, einmal gerechnet */
const rand=new WeakMap();
const zuhause=n=>{const l=n.position.clone();n.position.set(0,0,0);n.updateWorldMatrix(true,true);return()=>{n.position.copy(l);n.updateWorldMatrix(true,true);};};
function randpunkte(q,m){let L=rand.get(m);if(!L){const z=zuhause(q.node);rand.set(m,L=aeusserste([m]).filter(Boolean));z();}return L;}
const INNERES=/^(V12-Motor|Ansauganlage|Abgaskrümmer|Transaxle-Getriebe|Antriebswellen)$/;

// ---------------------------------------------------------------- Einmal je Seite: Modelle, Beschriftung, Teile des Autos
const G=new WeakMap(),Q=new WeakMap();
/** Rohmodelle, auch für den Kraftweg: jede Datei wird nur einmal geholt */
export function modell(kern,n){let q=Q.get(kern);if(!q)Q.set(kern,q={});return q[n]??=kern.glb('lern/'+(n==='motor'&&klein?'motor_leicht':n)+'.glb').catch(e=>{delete q[n];throw e;});}
export function gemeinsam(kern){let g=G.get(kern);if(!g){g=neu(kern).catch(e=>{G.delete(kern);throw e;});G.set(kern,g);}return g;}
async function neu(kern){
 const{THREE}=kern,[daten,MO,KR]=await Promise.all([json(kern,'lern/daten.json'),import('./lern/motor.js'),import('./lern/kraft.js'),stil()]);
 const v4=()=>({value:new THREE.Vector4(0,0,0,1)}),C=c=>new THREE.Color(c);
 const u={innen:v4(),aussen:v4(),saum:{value:0},deckel:{value:1},gehaeuse:{value:1},vornDa:{value:0},offen:{value:.12},haupt:{value:1},hitze:{value:0},bis:{value:new THREE.Vector2(-9,9)},ab:{value:new THREE.Vector2(9,99)},paar:{value:0},kraft:{value:0},weg:{value:0}};
 // Stile: normal | hell (gewählt) | paar (Räder des Gangs) | kraft, kraftE, kraftA (wanderndes Licht) | hitze (Reibflächen) | gas; mit v: davor für Teile, die sich beim Öffnen einblenden
 const stilWerte=innen=>s0=>{let s=s0,w=werte(innen?{uOpen:u.offen,tSchnitt:u.innen,tSaum:u.saum}:{uOpen:u.haupt,tSchnitt:u.aussen,tSaum:u.saum});const e=/^v:(.*)/.exec(s);if(e){s=e[1];w.tSchnitt=v4();w.tSaum={value:0};w.tDa=u.vornDa;}
  if(s==='deckel'){w.tDa=u.deckel;w.tSchnitt=v4();w.tSaum={value:0};}
  else if(s==='hell'){w.tFarbe={value:C(0x74c0ff)};w.tLicht={value:.42};w.tTon={value:.82};}
  else if(s==='paar'){w.tFarbe={value:C(0xff9c2a)};w.tTon=u.paar;w.tGlut={value:.16};}
  else if(s==='hitze')w.tHitze=u.hitze;
  else if(s==='kraft'||s==='kraftE'||s==='kraftA'){w.tKraft=u.kraft;w.tFarbe={value:C(0xff9c2a)};w.tTon=u.weg;if(s!=='kraft')w.tBereich=s==='kraftE'?u.bis:u.ab;}
  return w;};
 const g={kern,daten,MO,KR,u,satz:{},laden:{},haupt:new Haupt(kern,stilWerte(false)),kenn:new Kennbild(kern),schilder:null,aktiv:null,THREE};
 const motorArt=t=>daten.motor.teile[t.name.replace(/\d+[ab]?/g,'#')]||[t.name,t.gruppe];
 g.wer=(o,i)=>{const t=Satz.von(o,i);if(!t){const p=o.userData.part;if(!p)return null;return p.infoB??={schluessel:p.name,n:p.name,text:FACTS[p.name]||'',part:p};}
  if(t.infoB)return t.infoB;const s=t.eimer.satz,[a]=s==='motor'?motorArt(t):[t.name.replace(/^(Kardanwelle) .*/,'$1')],e=(s==='motor'?daten.motor.arten:daten.kraft.teile)[a]||[t.name,''];
  return t.infoB={schluessel:s==='motor'?a+'|'+t.name:t.name,n:e[0]+(s==='motor'&&t.zyl?', Zylinder '+t.zyl:''),text:fest(e[1]||''),teil:t,satz:s};};
 g.schilder=new Schilder(kern,g.kenn,g.wer);g.schilder.box.classList.add('ba-schilder');const spalten=g.schilder.spalten;g.schilder.spalten=function(S,A,ml,mr,rand){if(!this.reihen)return spalten.call(this,S,A,ml,mr,rand);let o=1e9,u=-1e9;for(let y=A.t;y<A.b;y+=4){if(rand(y,true)<1e8){o=Math.min(o,y);u=Math.max(u,y+26);}}reihen(S,A,o,u);};const zeilen=g.schilder.zeilen;g.schilder.zeilen=function(S,A,o,u){A.b-A.t>300||A.r-A.l>430?reihen(S,A,o,u):zeilen.call(this,S,A,o,u);};
 /** Lernteil laden und zum Zeichnen vorbereiten */
 g.paket=n=>g.laden[n]??=(async()=>{const f=await modell(kern,n),w=(f.scene||f);if(n==='kraft')reihe(g,w);
  const ruhe=n==='motor'?new Set(['Motorblock','Zylinderköpfe','Laufbuchsen','Hauptlager','Zündkerzen','Steuergehäuse','Ölwanne','Zündspulen','Saugrohr','Ventildeckel']):null;
  const s=new Satz(kern,{scene:w},{stilWerte:stilWerte(true),feste:(name,p)=>ruhe?ruhe.has(p?.userData.gruppe):false}),alt=s.stoffFuer;
  s.stoffFuer=(e,st,schnitt)=>alt.call(s,e,st,schnitt||/^v:/.test(st));for(const e of s.eimer.values())e.satz=n;if(n==='motor')for(let i=1;i<=12;i++)s.gase[i]=gasstoff(THREE);return g.satz[n]=s;})().catch(e=>{delete g.laden[n];throw e;});
 for(const p of kern.parts)if(INNERES.test(p.name))for(const m of p.meshes)if(!rand.has(m))rand.set(m,(await aeussersteDann(m,()=>zuhause(p.node))).filter(Boolean));
 g.kenn.vorab().catch(e=>console.warn(e));
 kern.haken.apply.push(()=>{if(g.aktiv)g.haupt.anwenden();});kern.haken.layout.push(()=>{if(g.aktiv)g.haupt.lege();});
 return g;
}

// Im Auto sitzt die Kupplung vorn am Motor, gut einen Meter vor dem Getriebe. Für den Abschnitt Getriebe rückt sie um VERSATZ nach hinten, die Kardanwelle ist entsprechend kürzer gezeichnet
// (zweimal vorhanden: vorn mitgerückt, hinten an ihrem Platz, bei NAHT geschnitten). So sind Pedal, Kupplung und Zahnräder in einem Bild zu sehen.
export const VERSATZ=.985,NAHT=2.86,KUPP=/^(Schwungrad|Zwischenplatte|Druckplatte|Kupplungsdeckel)( geschnitten)?$|^Kupplungs(scheibe|welle)|^Tellerfeder$|^Ausrücklager|^Nehmer|^Kupplungsflüssigkeit im Nehmer|^(Kugelkäfig|Lagerring) vorn$|^Pilotlager$/;
function reihe(g,w){const{THREE}=g,L=[];w.updateMatrixWorld(true);w.traverse(o=>{if(o.userData?.name&&KUPP.test(o.userData.name)&&!L.includes(o.parent))L.push(o);});let k=null;w.traverse(o=>{if(!k&&o.userData?.name==='Kardanwelle')k=o;});const wo=k.parent;
 g.gruppe=new THREE.Group();g.gruppe.name='Kupplung nach hinten gerückt';g.gruppe.position.x=VERSATZ;g.welle=k;g.stuecke=[['vorn',x=>x<=NAHT-VERSATZ-2.4,NAHT-VERSATZ-2.4],['hinten',x=>x>=NAHT-2.4,NAHT-2.4]].map(([n,drin,x])=>{const o=stueck(THREE,k,drin,x);o.userData={...k.userData,name:'Kardanwelle '+n};return o;});wo.add(g.stuecke[1],g.gruppe);g.gruppe.add(g.stuecke[0]);for(const o of L)g.gruppe.add(o);}
/** Abgeschnittenes Stück der Welle: Dreiecke jenseits der Naht entfallen, die des Rohrs enden genau dort. x längs der Welle, Ursprung des Knotens */
function stueck(THREE,k,drin,naht){
 const n=new THREE.Object3D();n.position.copy(k.position);k.updateMatrixWorld(true);const inv=k.matrixWorld.clone().invert(),M=new THREE.Matrix4(),v=new THREE.Vector3();
 k.traverse(m=>{if(!m.isMesh)return;M.multiplyMatrices(inv,m.matrixWorld);const g=m.geometry.clone(),q=m.geometry.attributes.position,P=new Float32Array(q.count*3),da=new Uint8Array(q.count);for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(M);da[i]=drin(v.x)?1:0;P[i*3]=da[i]?v.x:naht;P[i*3+1]=v.y;P[i*3+2]=v.z;}
  const I=m.geometry.index.array,J=[];for(let i=0;i<I.length;i+=3)if(da[I[i]]||da[I[i+1]]||da[I[i+2]])J.push(I[i],I[i+1],I[i+2]);if(!J.length)return;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(J);g.boundingBox=g.boundingSphere=null;
  let b=null;for(const i of J){v.fromArray(P,i*3);(b??=new THREE.Box3()).expandByPoint(v);}g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());n.add(new THREE.Mesh(g,m.material));});return n;}

// ---------------------------------------------------------------- Freie Fläche neben der Karte. Unabhängig davon, wie weit die Tafel gerade hereingescrollt ist
export function freieFlaeche(karte,feld,sichtH){
 const W=document.documentElement.clientWidth,H=sichtH(),k=karte.getBoundingClientRect(),A={l:0,t:0,r:W,b:H};
 if(quer.matches&&karte.classList.contains('ba-kraftweg')){A.l=k.right+26;A.t=6;A.r=W-Math.max(W>700?34:8,+document.body.dataset.leiste||0);A.b=H-6;return A;}
 if(quer.matches){feld?.frei(A);A.l=Math.max(A.l,8);A.r=Math.min(A.r,W-8);A.t=karte.classList.contains('info')?6:30;A.b=H-(karte.classList.contains('info')?Math.min(150,karte.querySelector('.ba-kopf').offsetHeight)+10:34);return A;}
 if(hoch.matches){A.t=56;A.b=H-k.height-26;return A;}
 A.l=k.right+W*.02;A.r=W-(W>1100?92:52);A.t=Math.max(26,+document.body.dataset.leiste||0);A.b=H-26;return A;
}
export const sichthoehe=()=>document.documentElement.clientHeight;

// ---------------------------------------------------------------- Kamera: feste Aufnahmen über dem Weg p, dazwischen weich. Dazu ein Versatz von Hand, der beim Weiterscrollen verschwindet
export function schildrand(A,q=.115){const w=A.r-A.l,h=A.b-A.t;if(w<620)return{l:A.l,r:A.r,t:A.t+(h<300?16:34),b:A.b-(h<300?4:30)};const s=Math.min(128,w*q);return{l:A.l+s,r:A.r-s,t:A.t+10,b:A.b-10};}
/** sicht(hochkant,quer) -> [{p,d Richtung zur Kamera,pts Punkte im Bild,fov,mal,eng}] */
export function kamerafahrt(kern,{sicht,flaeche,rand=A=>A}){
 const{THREE}=kern,hand={az:0,el:0,z:0},soll={az:0,el:0,z:0};let L=null,LK='',alt='',nah=null,vor=null,u=1,jetzt=null,nahP=null;
 const schuss=(q,A,B,bezug)=>{const d=new THREE.Vector3(...q.d).normalize(),f=klemm((q.fov||27)*innerHeight/Math.max(160,A.b-A.t),20,48),o=kern.pose(d,f,0,B,q.pts);let az=Math.atan2(d.x,d.z)/R;if(bezug!=null)az+=Math.round((bezug-az)/360)*360;return{p:q.p,az,el:Math.asin(d.y)/R,ld:Math.log(o.d*(q.mal||1)),t:o.t,f,x:innerWidth/2-(B.l+B.r)/2,y:innerHeight/2-(B.t+B.b)/2};};
 function sichten(A){const k=[innerWidth,innerHeight,A.l,A.t,A.r,A.b].map(Math.round).join();if(k===LK)return L;let vor=null;
  L=sicht((A.r-A.l)<(A.b-A.t)*.9,quer.matches).map(q=>{const g=schuss(q,A,q.eng?A:rand(A),vor);vor=g.az;return g;});nahP=null;LK=k;return L;}
 function aufnahme(p,A=flaeche()){const L=sichten(A);let i=0;while(i<L.length-2&&p>L[i+1].p)i++;const a=L[i],b=L[i+1],k=weich(klemm((p-a.p)/(b.p-a.p))),m=(x,y)=>x+(y-x)*k;return mische(a,b,k);}
 const mische=(a,b,k)=>{const m=(x,y)=>x+(y-x)*k,ld=m(a.ld,b.ld);return{az:m(a.az,b.az),el:m(a.el,b.el),ld,d:Math.exp(ld),t:a.t.clone().lerp(b.t,k),fov:m(a.fov??a.f,b.fov??b.f),x:m(a.x,b.x),y:m(a.y,b.y)};};
 return{aufnahme,/** Nahsicht {d,pts,fov} oder null: gleitet hin und zurück */ nah(q){if(q===nah)return;nah=q;nahP=null;vor=jetzt;u=vor&&!ruhig?0:1;kern.wake();},get nahe(){return nah;},/** nächste Änderung der Fläche weich statt sofort */ gleite(){vor=jetzt;u=vor&&!ruhig?0:1;},neu(){LK='';alt='';nahP=null;},zurueck(){for(const k in soll)soll[k]=hand[k]=0;},daempfe(f){for(const k in soll)soll[k]*=f;},
  zieh(dx,dy=0){soll.az-=dx*.32;soll.el=klemm(soll.el+dy*.22,-40,50);kern.wake();},zoome(f){soll.z=klemm(soll.z+Math.log(f),-1.1,.5);kern.wake();},
  /** je Bild; true, solange sich die Kamera bewegt */
  stelle(p,dt,an=true){const f=ruhig?1:1-Math.exp(-dt*9);for(const k in hand){hand[k]+=(soll[k]-hand[k])*f;if(Math.abs(soll[k]-hand[k])<1e-3)hand[k]=soll[k];}const k=[p,hand.az,hand.el,hand.z].join();if(!an||k===alt&&u>=1)return false;alt=k;if(u<1)u=Math.min(1,u+dt/1.0);
   let q=aufnahme(p);if(nah){const A=flaeche();nahP??=schuss(nah,A,nah.eng?A:rand(A,true),q.az);q=mische(nahP,nahP,0);}if(u<1&&vor)q=mische(vor,q,weich(u));jetzt=q;const az=(q.az+hand.az)*R,e=klemm(q.el+hand.el,-25,86)*R,c=kern.camera;kern.controls.target.copy(q.t);c.position.set(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e)).multiplyScalar(q.d*Math.exp(hand.z)).add(q.t);c.lookAt(q.t);c.fov=q.fov;c.setViewOffset(innerWidth,innerHeight,q.x,q.y,innerWidth,innerHeight);c.updateProjectionMatrix();c.updateMatrixWorld();kern.wake();return true;}};
}

// ---------------------------------------------------------------- Kopf der Karte: Überschrift und Text, beim Antippen die Erklärung des Teils
export function kopf(karte,{titel,text,teile,waehle,titelId}){
 const k=el('div','ba-kopf',null,karte),grund=el('div','ba-grund',null,k),h=el('h2','',titel,grund);if(titelId)h.id=titelId;const p=el('p','ba-text',text,grund);
 const info=el('div','ba-info',null,k);info.hidden=true;info.setAttribute('aria-live','polite');const z=el('div','ba-zeile',null,info),n=el('h3','',null,z),zu=knopf(z,'',()=>waehle(null),{cls:'ba-zu',name:'Erklärung schließen'});zu.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 2.5l11 11M13.5 2.5l-11 11" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>';
 const t=el('p','',null,info),w=el('div','ba-wechsel',null,k),pf=d=>`<svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
 const vor=knopf(w,'',()=>teile(-1),{name:'Vorheriges Teil'}),mitte=knopf(w,'Teile erklären',()=>teile(1),{cls:'ba-teile'}),nach=knopf(w,'',()=>teile(1),{name:'Nächstes Teil'});vor.innerHTML=pf('M8 1.5L2 8l6 6.5');nach.innerHTML=pf('M2 1.5L8 8l-6 6.5');vor.hidden=nach.hidden=true;
 return{el:k,reihe:w,titel:h,text:p,zeige(i){const an=!!i;karte.classList.toggle('info',an);grund.hidden=an;info.hidden=!an;vor.hidden=nach.hidden=!an;mitte.hidden=an;for(const b of w.querySelectorAll('.ba-nah'))b.hidden=an;if(an){n.textContent=i.n;t.textContent=i.text||'';}}};
}

// ---------------------------------------------------------------- Schilder in zwei Reihen über und unter einem langen Bauteil, nach ihrem Ort sortiert: so kreuzen sich keine Linien
export function reihen(S,A,oben,unten){
 const eng=A.r-A.l<430,gap=eng?12:26,L=[...S].sort((a,b)=>a.ay-b.ay),R=[[],[]],halb=L.reduce((a,s)=>a+s.b+gap,0)/2,platz=A.r-A.l-16,voll=[0,0];let w=0;for(const s of L){let r=w+s.b/2<halb?0:1;w+=s.b+gap;if(voll[r]+s.b>platz)r=1-r;if(voll[r]+s.b>platz){s.an=false;continue;}R[r].push(s);voll[r]+=s.b+gap;}for(const M of R)M.sort((a,b)=>a.ax-b.ax);
 R.forEach((M,r)=>{const y=r?Math.min(A.b-26,unten+(eng?14:34)):Math.max(A.t+2,oben-(eng?40:62)),re=A.r-(eng?8:10);let x=A.l+(eng?8:10);for(const s of M){s.x=Math.max(x,s.ax-s.b/2);x=s.x+s.b+gap;}x=re;for(let i=M.length-1;i>=0;i--){const s=M[i];s.x=Math.min(s.x,x-s.b);x=s.x-gap;s.y=y;s.kx=Math.min(s.x+s.b-8,Math.max(s.x+8,s.ax));s.ky=r?y-1:y+27;s.kn=0;}});}

// ---------------------------------------------------------------- Ein Abschnitt mit geöffnetem Bauteil
/** cfg: id, titel, text, pakete, front [x0,x1], aussen(teil), heben(a), teil(paket,t), stelle(dt,neu), schilder [[Name,RegExp]], sicht(hochkant) -> {zu,offen,ende} je {d,pts,fov}, feld, dazu(element), takt(dt) */
export async function abschnitt(kern,cfg){
 const g=await gemeinsam(kern),{THREE,u,haupt,schilder}=g,V=(x,y,z)=>new THREE.Vector3(x,y,z),karte=el('section','ba ba-'+cfg.id);karte.setAttribute('aria-label',cfg.titel);
 const T={g,kern,karte,p:0,s:0,wahl:null,neu:3};let an=false,feld=null,phase='',stilK='',selbst=true,steht='',pausiert=false;
 const soll=()=>rampe(T.p,cfg.auf?.[0]??.08,cfg.auf?.[1]??.44)*(bereich.schliesst?1-rampe(T.p,.88,.97):1);      // schliesst: am Ende wieder zu, für einen Übergang ohne Schnitt
 const K=kopf(karte,{titel:cfg.titel,text:cfg.text,teile,waehle});const dazu=el('div','ba-dazu',null,karte),steuer=el('div','ba-steuer',null,karte);
 cfg.start?.(T,dazu);
 // ---------- Laden
 const lade=el('p','ba-lade','Das Modell wird geladen',karte);lade.setAttribute('role','status');let geladen=false,holen=null;
 const hole=()=>holen??=(async()=>{lade.hidden=false;lade.textContent='Das Modell wird geladen';try{await Promise.all(cfg.pakete.map(n=>g.paket(n)));for(const n of cfg.pakete)await vorbereiten(n);const rest=haupt.bereit(kern.parts.filter(p=>cfg.aussen(p)).flatMap(p=>[[p,'normal',false],[p,cfg.aussen(p),true]]),dringend());if(!dringend())await rest;geladen=true;lade.hidden=true;stilK='';cfg.oeffnet?.(1);cfg.stelle(0,T);KF.neu();T.neu=3;kern.wake();}
  catch(e){console.error(e);holen=null;lade.textContent='Das Modell konnte nicht geladen werden. ';knopf(lade,'Erneut versuchen',hole);}})();
 const vorbereiten=n=>{const s=g.satz[n];return s.fertig??=s.bereit(dringend());};
 // ---------- Öffnen: Deckel heben ab, eine Schnittfront gibt das Innere frei
 const N=V(1,.10,.34).normalize();
 function oeffne(){
  const s=geladen?T.s:0,a=weich(klemm(s/.46)),b=klemm((s-.12)/.80),ph=s<=.004?'zu':s<.985?'mitte':'offen';u.deckel.value=1-klemm((s-.14)/.30);u.saum.value=ph==='mitte'?1:0;
  const[x0,x1]=cfg.front,r=Math.sign(x1-x0),x=x0+(x1-x0)*b,d=N.x*x+N.y*.36;if(ph==='offen')u.innen.value.set(0,0,0,1);else u.innen.value.set(-N.x*r,-N.y*r,-N.z*r,d*r);u.aussen.value.set(N.x*r,N.y*r,N.z*r,-d*r);
  cfg.heben?.(ph==='offen'?0:a);cfg.oeffnet?.(s);return ph;}
 function stileNeu(){stilK='';}
 function stile(){
  const ph=oeffne(),k=[ph,geladen,T.wahl?.info.schluessel,cfg.schluessel?.()].join('|');if(k===stilK){if(ph==='mitte')haupt.lege();return;}stilK=k;phase=ph;
  haupt.schattenAn=false;haupt.stile(p=>{const a=cfg.aussen(p);return a&&ph!=='offen'?(ph==='zu'?'normal':a):null;});
  for(const n in g.satz){const da=cfg.pakete.includes(n);g.satz[n].stile(t=>{if(!da||ph==='zu')return null;const r=cfg.teil(n,t);if(!r)return null;if(T.wahl&&gleich(T.wahl.info,t))return /^v:/.test(r)?'v:hell':'hell';return r;});g.satz[n].front(ph==='mitte');}
  haupt.front(ph==='mitte');haupt.lege();schilder.weg();ruhe=0;T.neu=2;}
 const gleich=(i,t)=>i.teil===t||t.node===i.teil?.node&&t.name===i.teil?.name;
 // ---------- Kamera
 function flaeche(){return freieFlaeche(karte,feld,sichthoehe);}
 const KF=kamerafahrt(kern,{sicht:(h,q)=>cfg.sicht(h,q),flaeche,rand:(A,nah)=>{const B=schildrand(A,cfg.rand);if(nah){B.t+=34;B.b-=34;}return B;}});
 /** Eckpunkte aller gezeigten Teile: damit füllt das Bauteil die freie Fläche wirklich aus. Vor dem Laden die grobe Kiste ersatz */
 const hk=new Map();T.huelle=(ersatz,nur=()=>true,name='')=>{if(!geladen)return ersatz;if(hk.has(name))return hk.get(name);const P=[],b=new THREE.Box3();cfg.oeffnet?.(1);for(const n of cfg.pakete){const s=g.satz[n];s.wurzel.updateMatrixWorld(true);for(const t of s.teile){if(!cfg.teil(n,t)||!nur(t,n))continue;const q=t.mesh.geometry;if(!q.boundingBox)q.computeBoundingBox();b.copy(q.boundingBox);for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z])P.push(V(x,y,z).applyMatrix4(t.mesh.matrixWorld));}}cfg.oeffnet?.(T.s);hk.set(name,P);return P;};
 /** Punkte auf Teilen des geschlossenen Autos */
 T.aussen=(muster,name)=>{if(hk.has(name))return hk.get(name);const P=[];for(const q of kern.parts){if(!muster.test(q.name))continue;for(const m of q.meshes)P.push(...randpunkte(q,m));}hk.set(name,P);return P;};
 // ---------- Nahsichten: Tasten neben „Teile erklären“; ein gewähltes Teil holt sich selbst näher heran
 let sicht=0;const nahK=()=>karte.classList.toggle('nah',!!KF.nahe);const NB=(cfg.nah||[]).map(([n],i)=>{const b=knopf(K.reihe,n,()=>{if(T.wahl)waehle(null);nimm(i);},{druck:i===0,cls:'ba-nah'});return b;});
 function nimm(i){sicht=i;NB.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));KF.nah(cfg.nah?.[i]?.[1]?.(hochkant())||null);nahK();schilder.reihen=!!cfg.reihen||i>0;schilder.weg();ruhe=0;kern.wake();}
 const hochkant=()=>{const A=flaeche();return(A.r-A.l)<(A.b-A.t)*.9;};
 function heran(i){const t=i?.teil;if(!t){nimm(sicht);return;}const b=t.mesh.geometry.boundingBox.clone().applyMatrix4(t.mesh.matrixWorld),c=b.getCenter(V()),h=b.getSize(V()).multiplyScalar(.5),m=.19;h.set(Math.max(m,h.x*1.15),Math.max(m*.8,h.y*1.15),Math.max(m*.7,h.z*1.15));if(h.x>.5){KF.nah(null);nahK();return;}KF.nah({d:cfg.sicht(hochkant())[2].d,pts:kasten(THREE,c.clone().sub(h).toArray(),c.clone().add(h).toArray()),eng:quer.matches});nahK();}
 // ---------- Teile wählen
 let liste=-1;
 function waehle(info){T.wahl=info?{info}:null;K.zeige(info);if(!info)liste=-1;stileNeu();passt();heran(info);cfg.gewaehlt?.(info);kern.wake();}
 /** der Reihe nach durch die beschrifteten Teile */
 function teile(d){const L=cfg.schilder,n=L.length;if(!geladen||T.s<.98)return;for(let i=0;i<n;i++){liste=((liste<0?(d>0?-1:0):liste)+d+n)%n;for(const q of cfg.pakete){const s=g.satz[q],t=s.teile.find(t=>t.stil&&t.stil!=='geist'&&L[liste][1].test(schl(t)));if(t)return waehle(infoVon(t));}}}
 const attrappe={userData:{b:{liste:[null]},eimer:{form:true}}},infoVon=t=>{attrappe.userData.b.liste[0]=t;return g.wer(attrappe,0);},schl=t=>infoVon(t).schluessel;
 function tipp(ray,e){if(!geladen||phase!=='offen')return false;const h=g.kenn.tippe(e.clientX,e.clientY),i=h&&g.wer(h[0],h[1]);liste=-1;waehle(!i||T.wahl&&T.wahl.info===i?null:i);return!!i;}
 // ---------- Je Bild
 const kp=V();let kq=0,ruhe=0,standA=-1;
 function takt(dt,now){
  if(!an)return false;const sz=soll();let neu=false;if(T.s!==sz){const v=ruhig?9:dt*1.5;T.s=Math.abs(sz-T.s)<=v?sz:T.s+Math.sign(sz-T.s)*v;neu=true;}
  if(kern.fuehrt)selbst=false;      // in der Rundfahrt startet fuehrung.js den Motor sichtbar mit der Taste
  if(selbst&&geladen&&T.s>(cfg.selbstAb??.6)&&!antrieb.laeuft&&!antrieb.startet&&cfg.selbst&&!ruhig){selbst=false;antrieb.start(true);}
  antrieb.takt(dt,now);const lief=antrieb.stand!==standA;standA=antrieb.stand;if(pausiert){standA=-1;return false;}stile();KF.stelle(T.p,dt,bereich.kamera);
  if(geladen&&(lief||neu||T.neu>0)){cfg.stelle(dt,T);for(const n of cfg.pakete)g.satz[n].lege(neu||T.neu>0);if(T.neu>0)T.neu--;neu=true;}
  if(cfg.takt?.(dt,T))neu=true;
  const c=kern.camera;if(kp.distanceToSquared(c.position)>1e-8||kq!==c.fov){kp.copy(c.position);kq=c.fov;ruhe=0;if(schilder.steht)schilder.weg();}
  else if(phase!=='offen')ruhe=0;else if(ruhe<.25&&(ruhe+=dt)>=.25&&!T.wahl||ruhe>=.25&&!schilder.steht&&!T.wahl&&ruhe<9){ruhe=9;const A=flaeche();schilder.bestimme({...A,l:A.l+(KF.nahe&&A.r-A.l>620?56:6),r:A.r-6});}
  if(T.wahl&&schilder.steht)schilder.weg();if(neu)schilder.folge();return neu;}
 function passt(){KF.neu();ruhe=0;schilder.weg();if(an)kern.wake();return true;}
 const waechter=new ResizeObserver(()=>{if(!an)return;const A=flaeche(),m=[innerWidth,innerHeight,A.l,A.t,A.r,A.b].map(Math.round).join();if(m!==steht){steht=m;passt();}});waechter.observe(karte);addEventListener('resize',()=>{if(an)passt();});
 kern.haken.takt.push(takt);
 const bereich={karte,offen:.75,kamera:true,schliesst:false,T,satz:g.satz,
  /** Bild anhalten, solange die Seite selbst überblendet; Karte und Bedienfeld laufen weiter */
  pause(x){if(x===pausiert)return;pausiert=x;if(x){for(const n in g.satz)g.satz[n].stile(()=>null);schilder.weg();haupt.loesen();}T.s=soll();stilK='';phase='';T.neu=3;kern.wake();},
  an(ziel={}){if(an)return;an=true;g.aktiv?.();g.aktiv=()=>bereich.aus();const w=ziel?.wirt;if(w&&karte.parentElement!==w)w.append(karte);else if(!karte.isConnected){karte.classList.add('allein');document.body.append(karte);}karte.hidden=false;if(ziel?.p!=null){T.p=klemm(ziel.p);T.s=soll();}if(ziel?.selbst===false)selbst=false;
   if(!feld){feld=bedienfeld(steuer,cfg.feld);}schilder.liste=cfg.schilder.map(([n,k])=>({n,k}));schilder.an=true;schilder.reihen=!!cfg.reihen;stilK='';T.neu=3;hole();passt();},
  aus(){if(!an)return;an=false;pausiert=false;g.aktiv=null;if(T.wahl)waehle(null);feld?.weg();feld=null;for(const n in g.satz)g.satz[n].stile(()=>null);schilder.aus();schilder.box.classList.remove('da');haupt.loesen();stilK='';phase='';cfg.aus?.();KF.zurueck();if(sicht)nimm(0);if(karte.classList.contains('allein'))karte.hidden=true;kern.wake();},
  setze(p){p=klemm(p);if(p===T.p)return;const d=Math.abs(p-T.p);T.p=p;KF.daempfe(Math.exp(-d*7));if(p<.42){if(T.wahl)waehle(null);if(sicht)nimm(0);}else if(d>.035&&(sicht||T.wahl)&&!ruhig){if(T.wahl)waehle(null);}kern.wake();},
  hole,get bereit(){return geladen;},get p(){return T.p;},zeigt:p=>haupt.stil.get(p)?'normal':'aus',tipp,passt,flaeche,aufnahme:KF.aufnahme,zieh:KF.zieh,zoome:KF.zoome,gleite:KF.gleite,
  taste(e){if(e.key==='Escape'&&T.wahl){waehle(null);return true;}return false;}};
 return bereich;
}
export const kasten=(THREE,[a,b,c],[d,e,f])=>{const L=[];for(const x of[a,d])for(const y of[b,e])for(const z of[c,f])L.push(new THREE.Vector3(x,y,z));return L;};
