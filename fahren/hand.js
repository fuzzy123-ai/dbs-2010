// Hand des Fahrers: Zeiger und Tastatur. Antippen schaltet, Ziehen bewegt Hebel, Knöpfe, Lenkrad, Schalthebel und Pedale auf ihrer echten Bahn; daneben gezogen schaut man sich um.
import {KULISSE,gangname,kmh} from './antrieb.js';
import {uhrsinn,wippsinn,ende} from './kennung.js';
const klemm=(x,a,b)=>x<a?a:x>b?b:x;
export function hand(kern,bord,G,liste,sichten,{canvas,zeige,hilfe,weiter}){
 const {THREE}=kern,A=bord.A,T=bord.tu,Z=new Map(),W=new THREE.Vector2(),W2=new THREE.Vector2(),M=new THREE.Vector3(),taste=new Set(),blickP=new THREE.Vector3(),blickR=new THREE.Quaternion();let gewandert=false,aktiv=false,schwebt=null,maus=null,neuMaus=false,abstand=0;
 const innen=()=>sichten.sicht==='cockpit';
 const ziehbar=e=>e&&!e.gross&&(e.griff.ziehbar||e.griff.stick)&&(innen()||!/^scheibe/.test(e.id));
 const lokal=(e,v)=>v.clone().applyMatrix4(IM.copy(e.node.matrixWorld).invert()),IM=new THREE.Matrix4();
 const bahn=(e,punkt,frac=0)=>{G.weg(e,punkt,W);const L=Math.hypot(W.x,W.y),sp=Math.abs((e.x.bis||0)-(e.x.von||0))||1,weit=Math.max(L*sp,96)/sp,n=frac?1/Math.abs(ende(e.x)||1):1;return L*sp>3?[W.x/L/weit*n,W.y/L/weit*n]:[0,-Math.sign(ende(e.x)||1)*sp/110*n];};      // Bildpunkte -> Wert; kurze Hebelwege werden auf mindestens 96 Bildpunkte gestreckt
 function fasse(e,q,ev){                                                // Teil berührt: Haltetaster wirken sofort
  const g=e.griff;q.e=e;q.t=performance.now();q.x0=ev.clientX;q.y0=ev.clientY;q.gezogen=false;q.w0=e.w;q.punkt=G.punkt(e,ev.clientX,ev.clientY);
  if(g.fremd==='lenkrad'){if(bord.s.lenkfrei){q.art='saeule';return;}q.art='lenkrad';winkelstart(q,e,ev);return;}
  if(g.fremd==='innenspiegel'){q.art='innenspiegel';return;}
  if(g.duese){q.art='duese';q.d=g.stand();return;}
  if(g.wippe){q.art='wippe';const d=lokal(e,q.punkt);const v=[d.x-e.x.p[0],d.y-e.x.p[1],d.z-e.x.p[2]];q.oben=v[1]>=0;g.r=wippsinn(e.x,v);g.gedrueckt=1;return;}
  if(g.stick){q.art='stick';const d=lokal(e,q.punkt),v=[d.x-e.mitte[0],d.y-e.mitte[1],d.z-e.mitte[2]],l=Math.hypot(...v);q.seite=l>.004&&Math.hypot(v[1],v[2])>.003?(Math.abs(v[1])>Math.abs(v[2])*.8?[0,Math.sign(v[1])]:[-Math.sign(v[2]),0]):[0,1];return;}
  if(g.fremd==='schalthebel'){q.art='kulisse';kulissenstart(q,e);return;}
  if(g.fremd==='spiegelglas'){q.art='spiegel';return;}
  if(g.pedal){q.art='pedal';q.p=.35;g.ziehe(e.voll*.35);return;}
  if(g.druck){q.art='druck';g.gedrueckt=1;g.druck(true);return;}
  if(g.halte){q.art='halte';g.gedrueckt=g.druckRichtung();return;}
  q.art=ziehbar(e)?'zug':'tipp';if(e.x.taster)g.gedrueckt=1;
  if(q.art==='zug'){if(g.drehknopf||g.rund){const n=(e.x.bis-e.x.von)/(g.rund?120:210)*uhrsinn(e.x);q.k=[n,-n];}else{q.k=bahn(e,q.punkt);if(g.quer&&e.quer)q.kq=bahn(e.quer,q.punkt,1);}}
 }
 function winkelstart(q,e,ev){e.nabe(M);G.bildpunkt(M,M);q.cx=M.x;q.cy=M.y;q.a=Math.atan2(ev.clientY-q.cy,ev.clientX-q.cx);q.fern=Math.hypot(ev.clientX-q.cx,ev.clientY-q.cy);bord.lenkhand=true;}
 function kulissenstart(q,e){const P=q.punkt.clone(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();G.bildpunkt(P,a);G.bildpunkt(P.clone().add(new THREE.Vector3(-.05,0,0)),b);G.bildpunkt(P.clone().add(new THREE.Vector3(0,0,.05)),c);
  W.set(b.x-a.x,b.y-a.y);W2.set(c.x-a.x,c.y-a.y);const l1=Math.max(34,W.length()),l2=Math.max(26,W2.length()*.55);W.normalize();W2.normalize();q.v=[W.x/l1,W.y/l1];q.q=[W2.x/l2,W2.y/l2];q.h=[...KULISSE[A.wunsch.gang]];q.b=[...q.h];bord.hebelhand=q.h;}
 function ziehe(q,ev){
  const e=q.e,g=e.griff,dx=ev.clientX-q.x0,dy=ev.clientY-q.y0;if(!q.gezogen&&Math.hypot(dx,dy)<(ev.pointerType==='touch'?7:4))return;q.gezogen=true;
  switch(q.art){
   case'lenkrad':{const a=Math.atan2(ev.clientY-q.cy,ev.clientX-q.cx),r=Math.hypot(ev.clientX-q.cx,ev.clientY-q.cy);let d=a-q.a;d-=Math.round(d/2/Math.PI)*2*Math.PI;q.a=a;if(r>18)A.wunsch.lenk=klemm(A.wunsch.lenk+d*180/Math.PI/540,-1,1);break;}
   case'kulisse':{const h=q.h;let l=klemm(q.b[1]+dx*q.v[0]+dy*q.v[1],-1,1),s=klemm(q.b[0]+dx*q.q[0]+dy*q.q[1],-1,2);const gasse=Math.round(s);if(gasse===2&&l<0)l=0;
     if(Math.abs(h[1])>.35)s=h[0];else if(Math.abs(l)>.35)s=gasse;h[0]=s;h[1]=l;const ziel=Math.abs(l)>.72?Number(Object.keys(KULISSE).find(k=>k!=='0'&&KULISSE[k][0]===Math.round(s)&&KULISSE[k][1]===Math.sign(l))??0):Math.abs(l)<.5?0:null;
     if(ziel!==null&&ziel!==A.wunsch.gang&&!q.zu){if(!T.gang(ziel)){q.zu=true;h[1]=0;}}else if(ziel===0)q.zu=false;if(q.zu)h[1]=klemm(h[1],-.3,.3);kern.wake();break;}
   case'spiegel':{T.spiegel((ev.clientX-(q.x1??q.x0))/90,-(ev.clientY-(q.y1??q.y0))/90,g.lr);q.x1=ev.clientX;q.y1=ev.clientY;break;}
   case'pedal':q.p=klemm(.35+dy/110,.05,1);g.ziehe(e.voll*q.p);break;
   case'saeule':bord.set('saeule_hoehe',klemm(bord.s.saeule_hoehe-(ev.clientY-(q.y1??q.y0))/90,-1,1));bord.set('saeule_laenge',klemm(bord.s.saeule_laenge+(ev.clientX-(q.x1??q.x0))/120,-1,1));q.x1=ev.clientX;q.y1=ev.clientY;break;
   case'innenspiegel':bord.set('isx',klemm(bord.s.isx+(ev.clientX-(q.x1??q.x0))/140,-1,1));bord.set('isy',klemm(bord.s.isy-(ev.clientY-(q.y1??q.y0))/140,-1,1));q.x1=ev.clientX;q.y1=ev.clientY;break;
   case'duese':g.lenke(q.d[0]+dx/60,q.d[1]+dy/60);break;      // Lamellen: seitlich und in der Höhe zugleich
   case'stick':g.stelle(klemm(dx/34,-1,1),klemm(-dy/34,-1,1));break;
   case'halte':q.hoch=g.hoch&&Math.abs(dy)>Math.abs(dx);g.gedrueckt=q.hoch?(dy<0?1:-1):Math.abs(dy)>Math.abs(dx)?(dy>0?1:-1):(dx>0?1:-1);break;
   case'zug':if(q.kq&&q.richtung==null){const n=k=>Math.abs(dx*k[0]+dy*k[1])/Math.hypot(...k);q.richtung=n(q.kq)>n(q.k)*1.15?'quer':'haupt';}if(q.richtung==='quer'){g.quer.ziehe(klemm(dx*q.kq[0]+dy*q.kq[1],0,1));break;}g.ziehe(klemm(q.w0+dx*q.k[0]+dy*q.k[1],Math.min(e.x.von,e.x.bis),Math.max(e.x.von,e.x.bis)));break;
   case'tipp':if(e.umher&&Math.hypot(dx,dy)>5){g.gedrueckt=0;fasse(e.umher,q,ev);q.gezogen=true;if(q.art==='stick'||q.art==='zug')zeige(e.umher,ev.clientX,ev.clientY,ev.pointerType!=='mouse');break;}      // Taste in der Mitte eines Drehknopfs: Ziehen dreht den Knopf
     if(Math.hypot(dx,dy)>14&&innen()){g.gedrueckt=0;q.art='blick';q.x=ev.clientX;q.y=ev.clientY;zeige(null);}}
 }
 const ev0={x:0,y:0};
 function lass(q,abbruch,ev){if(ev){ev0.x=ev.clientX;ev0.y=ev.clientY;}
  const e=q.e,g=e?.griff;if(!g)return;const kurz=!q.gezogen&&!abbruch;
  switch(q.art){case'lenkrad':bord.lenkhand=false;break;case'saeule':case'innenspiegel':if(kurz&&q.art==='innenspiegel')g.tippe();break;
   case'wippe':g.gedrueckt=0;if(!abbruch)g.wippe(q.oben);break;case'stick':g.stelle(0,0);if(kurz&&g.stoss){g.stelle(...q.seite);bord.stickruhe=.16;g.stoss(...q.seite);}else if(q.gezogen&&/joy/.test(e.id)&&g.stoss)g.stoss((ev0.x-q.x0),(q.y0-ev0.y));break;
   case'kulisse':bord.hebelhand=null;if(kurz){const w=A.wunsch.gang;T.gang(w===-1||w===6?0:w+1);}else A.hebel[0]=q.h[0],A.hebel[1]=q.h[1];break;
   case'pedal':g.los();break;case'druck':g.gedrueckt=0;g.druck(false);break;case'halte':g.gedrueckt=0;if(kurz&&(q.lief||0)<2)g.tippe();break;
   default:g.gedrueckt=0;if(q.war){/* langes Drücken hat schon gewirkt */}else if(kurz&&g.tippe)g.tippe();else if(q.richtung==='quer')g.quer.los();else g.los?.();}
  bord.version++;kern.wake();
 }
 const D={
  pointerdown(ev){if(ev.pointerType==='mouse'&&ev.button)return;const mausig=ev.pointerType==='mouse',e=sichten.fliegt?null:G.finde(ev.clientX,ev.clientY,!mausig),q={art:'',x:ev.clientX,y:ev.clientY,sx:ev.clientX,sy:ev.clientY};
   if(innen()){Z.set(ev.pointerId,q);canvas.setPointerCapture(ev.pointerId);if(e&&!e.gross)fasse(e,q,ev);else q.art='blick';if(q.art!=='blick'){canvas.classList.add('greift');zeige(e,ev.clientX,ev.clientY,!mausig);}ev.stopImmediatePropagation();canvas.focus({preventScroll:true});abstand=0;return;}
   if(e&&ziehbar(e)){Z.set(ev.pointerId,q);kern.controls.enabled=false;canvas.setPointerCapture(ev.pointerId);fasse(e,q,ev);zeige(e,ev.clientX,ev.clientY,!mausig);return;}
   if(e&&e.griff.tippe){q.nur=true;q.e=e;q.art='nur';Z.set(ev.pointerId,q);if(e.griff.druck)e.griff.druck(true);}},                    // außen: Ziehen dreht weiter das Auto, nur Antippen bedient
  pointermove(ev){const q=Z.get(ev.pointerId);maus=ev.pointerType==='mouse'?[ev.clientX,ev.clientY]:null;neuMaus=!ev.buttons;if(!q)return;
   if(q.art==='nur')return;if(q.art!=='blick'){ziehe(q,ev);if(q.e&&q.art!=='blick')zeige(q.e,ev.clientX,ev.clientY,ev.pointerType!=='mouse');return;}
   const B=[...Z.values()].filter(p=>p.art==='blick');const dx=ev.clientX-q.x,dy=ev.clientY-q.y;q.x=ev.clientX;q.y=ev.clientY;if(sichten.fliegt)return;if(B.length>1){const d=Math.hypot(B[0].x-B[1].x,B[0].y-B[1].y);if(abstand)sichten.zoom(d/abstand);abstand=d;sichten.schau(dx/2,dy/2);}else sichten.schau(dx,dy);},
  pointerup(ev){const q=Z.get(ev.pointerId);if(!q)return;Z.delete(ev.pointerId);abstand=0;canvas.classList.remove('greift');if(q.art==='nur'){if(q.e.griff.druck)q.e.griff.druck(false);if(Math.hypot(ev.clientX-q.sx,ev.clientY-q.sy)<8){q.e.griff.tippe();zeige(q.e,ev.clientX,ev.clientY,ev.pointerType!=='mouse');bord.version++;kern.wake();}return;}
   if(q.art!=='blick'){lass(q,false,ev);if(ev.pointerType!=='mouse')zeige(q.e,ev.clientX,ev.clientY,true,1.6);}if(!innen()&&!Z.size)kern.controls.enabled=true;},
  pointercancel(ev){const q=Z.get(ev.pointerId);if(!q)return;Z.delete(ev.pointerId);abstand=0;canvas.classList.remove('greift');if(q.art==='nur'){if(q.e.griff.druck)q.e.griff.druck(false);}else if(q.art!=='blick')lass(q,true);zeige(null);if(!innen()&&!Z.size)kern.controls.enabled=true;},
  pointerleave(){maus=null;if(!Z.size)zeige(null);},
  wheel(ev){if(!innen())return;ev.preventDefault();ev.stopImmediatePropagation();const g=schwebt?.griff;if(g?.drehknopf&&g.schritt){g.schritt((ev.deltaY<0?1:-1)*(/temp/.test(schwebt.id)?.5:/hell/.test(schwebt.id)?.05:1));return;}sichten.zoom(Math.exp(-ev.deltaY*.0011));}
 };
 // ---------- Tastatur
 const FAHR={w:'gas',arrowup:'gas',s:'bremse',arrowdown:'bremse',a:'links',arrowleft:'links',d:'rechts',arrowright:'rechts',k:'kupplung',shift:'kupplung',h:'hupe'};
 const EIN={' ':()=>T.hand(),m:()=>T.start(),n:()=>T.gang(0),0:()=>T.gang(0),r:()=>T.gang(-1),q:()=>T.blinker(bord.s.blinker<0?0:-1),e:()=>T.blinker(bord.s.blinker>0?0:1),l:()=>T.licht((bord.s.licht+1)%3),f:()=>T.fern(),c:weiter,'?':()=>{hilfe.hidden=!hilfe.hidden;bord.version++;},escape:()=>{hilfe.hidden=true;bord.version++;}};
 for(let i=1;i<7;i++)EIN[i]=()=>T.gang(i);
 const nah=e=>{const t=e.target;return t.closest?.('input,select,textarea,[role=slider],[role=tab]')||((e.key===' '||e.key==='Enter')&&t.closest?.('button'));};
 const K={
  keydown(e){if(e.ctrlKey||e.metaKey||e.altKey||nah(e))return;const k=e.key.toLowerCase();if(FAHR[k]){e.preventDefault();const f=FAHR[k];if(taste.has(f))return;taste.add(f);if(f==='hupe')T.hupe(true);else if(f==='kupplung'||f==='gas'||f==='bremse')A.wunsch[f]=1;kern.wake();return;}if(EIN[k]&&!e.repeat){e.preventDefault();EIN[k]();bord.version++;kern.wake();}},
  keyup(e){const f=FAHR[e.key.toLowerCase()];if(!f||!taste.delete(f))return;if(f==='hupe')T.hupe(false);else if(f==='kupplung'||f==='gas'||f==='bremse')A.wunsch[f]=0;},
  blur(){for(const f of taste)if(f in A.wunsch)A.wunsch[f]=0;taste.clear();T.hupe(false);}
 };
 return{Z,get schwebt(){return schwebt;},
  an(){aktiv=true;for(const n in D)canvas.addEventListener(n,D[n],{capture:true,passive:false});for(const n in K)window.addEventListener(n,K[n]);},
  aus(){aktiv=false;for(const n in D)canvas.removeEventListener(n,D[n],{capture:true});for(const n in K)window.removeEventListener(n,K[n]);K.blur();for(const q of Z.values())if(q.art&&q.art!=='blick'&&q.art!=='nur')lass(q,true);Z.clear();maus=null;schwebt=null;bord.lenkhand=false;bord.hebelhand=null;canvas.classList.remove('greift','greifbar');zeige(null);},
  takt(dt){
   if(taste.has('gas'))A.wunsch.gas=Math.min(1,A.wunsch.gas);const l=(taste.has('rechts')?1:0)-(taste.has('links')?1:0);if(l){A.wunsch.lenk=klemm(A.wunsch.lenk+l*dt*.75,-1,1);bord.tastlenkt=true;}else bord.tastlenkt=false;
   if(!bord.lenkhand&&!l&&kmh(A)>4&&A.wunsch.lenk){const r=dt*Math.min(1.1,kmh(A)/45);A.wunsch.lenk=Math.abs(A.wunsch.lenk)<=r?0:A.wunsch.lenk-Math.sign(A.wunsch.lenk)*r;}      // losgelassen stellt sich die Lenkung beim Fahren von selbst zurück
   for(const q of Z.values())if(q.art==='halte'&&(q.gezogen||performance.now()-q.t>340)){q.lief=(q.lief||0)+1;(q.hoch?q.e.griff.hoch:q.e.griff.halte)(q.e.griff.gedrueckt,dt);kern.wake();}else if(q.art==='stick'&&q.gezogen){q.e.griff.halte(1,dt);kern.wake();}
   for(const q of Z.values())if(q.art==='tipp'&&q.e.griff.lang&&!q.gezogen&&q.e.griff.lang((performance.now()-q.t)/1000)){q.war=true;kern.wake();}
   if(bord.stickruhe>0&&(bord.stickruhe-=dt)<=0)for(const k in bord.stick)bord.stick[k]=0;
   if(maus&&!Z.size){const c=kern.camera;if(blickP.distanceToSquared(c.position)>1e-8||1-Math.abs(blickR.dot(c.quaternion))>1e-8){blickP.copy(c.position);blickR.copy(c.quaternion);gewandert=true;}else if(gewandert){gewandert=false;neuMaus=true;}}      // Die Ansicht hat sich unter der ruhenden Maus bewegt: neu nachsehen
   if(neuMaus&&maus&&!Z.size&&!sichten.fliegt&&!G.wartet){neuMaus=false;const[x,y]=maus;G.schwebe(x,y).then(e=>{if(e===undefined||!aktiv||Z.size)return;schwebt=e&&(e.griff.tippe||e.griff.ziehbar||e.griff.druck)?e:null;canvas.classList.toggle('greifbar',!!schwebt);zeige(schwebt,x,y,false);});}
  }};
}
