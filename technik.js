// Bereich Technik: Stationen groß und geöffnet, 13 Fahrzeugsysteme, Lektionen, Beschriftung.
// Aufbau: technik-stationen.js (Motor, Kupplung, Getriebe, Antriebsstrang, Pedale), technik-systeme.js, technik-lektionen.js,
// technik-satz.js (Laden und Zeichnen der Lernteile), technik-haupt.js (Teile des Autos), technik-stoff.js (Oberflächen), technik-schilder.js (Beschriftung, Antippen).
import {$,app,calm} from './app.js';
import {FACTS,fest} from './parts.js';
import {werte,zeit,wegKraft,KRAFT} from './technik-stoff.js';
import {Satz,lade} from './technik-satz.js';
import {dringlich} from './fluss.js';
import {Haupt} from './technik-haupt.js';
import {Kennbild,Schilder} from './technik-schilder.js';
import {stationen} from './technik-stationen.js';
import {SYS,MEDIEN,LANG} from './technik-systeme.js';
import {lektionen} from './technik-lektionen.js';
import {el,nb,knopf,gedrueckt,regler,reihe,insBild} from './technik-ui.js';

const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t),RUHE=.5;
const stil=()=>new Promise((ok,no)=>{const l=el('link');l.rel='stylesheet';l.href=new URL('technik.css',import.meta.url).href;l.onload=ok;l.onerror=no;document.head.append(l);});
export async function start(kern){
 const[daten]=await Promise.all([fetch(new URL('lern/daten.json',import.meta.url)).then(r=>{if(!r.ok)throw new Error('daten.json '+r.status);return r.json();}),stil()]);
 return technik(kern,daten);
}
function technik(kern,daten){
 const{THREE}=kern,V=(x,y,q)=>new THREE.Vector3(x,y,q),C=c=>new THREE.Color(c),feld=$('feld'),karte=$('karte');
 const schmal=matchMedia('(max-width:760px) and (min-height:481px)'),klein=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;
 // ---------- gemeinsamer Zustand
 const z={s:RUHE,sZiel:null,lauf:!calm,phi:20,tempo:26,wahl:null,zyl:1,nummern:false,pedal:0,pedalZiel:null,bremse:0,gas:0,gang:3,kurve:0,nMot:1500,nEin:1500,nAus:0,nRad:0,wEin:0,wAus:0,wRad:[0,0],wR4:[0,0,0,0],waerme:0,schlupf:0,zeitlupe:50,muffe:{R:0,56:0,34:0,12:0},muffen:{R:0,56:0,34:0,12:0},schaltung:null,meldungBis:0};
 const u={innen:{value:new THREE.Vector4(0,0,0,1)},aussen:{value:new THREE.Vector4(0,0,0,1)},saum:{value:0},deckel:{value:1},gehaeuse:{value:1},offen:{value:0},hauptOffen:{value:1},hitze:{value:0},bremsglut:{value:0},kraftWeg:wegKraft};
 const T={THREE,kern,daten,z,u,calm,satz:{},MO:null,KR:null,ex:0,lt:0,station:null,blickJetzt:null,takte:null};
 let aktiv=false,auto=false,lauf=0,lektion=null,neuGezeigt=2,textUhr=0,texte=[],merker=new Map(),wahl=null,istStation=true;
 const systeme=new Map();                                             // eingeschaltete Systeme: id -> {i: gewählte Lernstation oder -1}
 T.merke=(k,f)=>{if(!merker.has(k))merker.set(k,f());return merker.get(k);};
 T.beiText=f=>{texte.push(f);};T.zeig=(stileDazu)=>{neuGezeigt=2;textUhr=0;if(stileDazu)stileNeu();kern.wake();};T.sanft=v=>v;
 // ---------- Stile: Werte je Stil, getrennt für Lernteile und Hauptmodell
 const farbe=new Map(Object.entries(SYS).map(([k,s])=>[k,C(s.f)])),weiss=C(0xffffff);
 const grund=innen=>innen?{uOpen:u.offen,tSchnitt:u.innen,tSaum:u.saum}:{uOpen:u.hauptOffen,tSchnitt:u.aussen,tSaum:u.saum};
 const stilWerte=innen=>s=>{const w=werte(grund(innen));
  if(s==='gehaeuse')w.tDa=u.gehaeuse;else if(s==='deckel'){w.tDa=u.deckel;w.tSchnitt={value:new THREE.Vector4(0,0,0,1)};w.tSaum={value:0};}
  else if(s==='hell'||s==='hell+'){w.tFarbe={value:C(0xffc27a)};w.tLicht={value:.55};}
  else if(s==='hitze'||s==='kraft+hitze')w.tHitze=u.hitze;else if(s==='bremsglut')w.tHitze=u.bremsglut;
  else if(s==='kraft'||s==='kraftE'||s==='kraftA'){w.tKraft={value:1};if(s!=='kraft')w.tBereich=s==='kraftE'?u.bisGang:u.abGang;}
  else if(s.startsWith('sys')){const[a,id,med]=s.split(':'),m=MEDIEN[med];w.tFarbe={value:farbe.get(id)||weiss};w.tTon={value:a==='sysx'?.18:.62};w.tGlut={value:a==='sys+'?.55:a==='sysx'?.05:.16};if(a==='sys+')w.tLicht={value:.5};if(innen)w.uOpen={value:.35};
   if(m){w.tMedium={value:C(m[0])};const l=LANG[med]||.12;w.tFluss={value:new THREE.Vector4(l,(med==='strom'||med==='signal'?1.1:.30)/l*.9,a==='sysx'?.4:.88,0)};}}
  return w;};
 u.bisGang={value:new THREE.Vector2(-9,9)};u.abGang={value:new THREE.Vector2(-9,9)};
 const haupt=T.haupt=new Haupt(kern,stilWerte(false));
 const kenn=new Kennbild(kern);
 // ---------- Name und Erklärung zu allem, was angetippt oder beschriftet wird
 const motorArt=t=>{const e=daten.motor.teile[t.name.replace(/\d+[ab]?/g,'#')];return e||[t.name,t.gruppe];};
 const sysText=new Map();for(const s of daten.texte.systeme)sysText.set(s.id,s);const sysBau=new Map(daten.system.systeme.map(s=>[s.id,s]));
 function wer(o,i){
  const t=Satz.von(o,i);if(!t){const p=o.userData.part;if(!p)return null;return p.info??={schluessel:p.name,n:p.name,text:FACTS[p.name]||'',node:null,part:p};}
  if(t.info)return t.info;const s=t.eimer.satz;let n=t.name,x='',k=t.name;
  if(s==='motor'){const[a]=motorArt(t),e=daten.motor.arten[a]||[t.name,''];n=e[0]+(t.zyl?`, Zylinder ${t.zyl}`:'');x=e[1];k=a+'|'+t.name;}
  else if(s==='kraft'){const e=daten.kraft.teile[t.name]||[t.name,''];n=e[0];x=e[1];}
  else{n=t.x.n||t.name;x='';}
  return t.info={schluessel:k,n,text:fest(x),node:t.node,teil:t,satz:s};}
 T.wer=wer;
 const schilder=new Schilder(kern,kenn,wer);
 // ---------- Laden
 const DATEI={motor:klein?'motor_leicht.glb':'motor.glb',kraft:'kraft.glb',systeme:'systeme.glb'},NAME={motor:'Motorinneres',kraft:'Kupplung und Getriebe',systeme:'Fahrzeugsysteme'},laden={},stand={};
 function paket(n){return laden[n]??=(async()=>{
  try{const holen=lade(new URL('lern/'+DATEI[n],import.meta.url).href,daten.stand[n],p=>{stand[n]=p;ladeText();});
   const modul=n==='motor'?import('./lern/motor.js'):n==='kraft'?import('./lern/kraft.js'):null;const[g,m]=await Promise.all([holen,modul]);if(n==='motor')T.MO=m;if(n==='kraft')T.KR=m;
   const st=n==='motor'?new Set(['Motorblock','Zylinderköpfe','Laufbuchsen','Hauptlager','Zündkerzen','Steuergehäuse','Ölwanne','Zündspulen','Saugrohr','Ventildeckel']):null;
   const s=new Satz(kern,g,{stilWerte:stilWerte(true),feste:(name,p)=>st?st.has(p?.userData.gruppe):n==='systeme'?!p?.userData.achse:false});for(const e of s.eimer.values())e.satz=n;for(const t of s.teile)t.eimer.satz=n;
   if(n==='systeme')for(const t of s.teile){const y=t.x.sys;t.sys=Array.isArray(y)?y:[y];}
   if(n==='kraft'){Object.assign(z.muffe,m.muffen(z.gang,1));Object.assign(z.muffen,z.muffe);}
   stand[n]=1;T.satz[n]=s;return s;}
  catch(e){delete laden[n];delete stand[n];throw e;}})();}
 let ladeZiel=null,ladeListe=[];
 function ladeText(){if(!ladeZiel)return;const o=ladeListe.filter(n=>!T.satz[n]);if(!o.length)return;const p=o.reduce((a,n)=>a+(stand[n]||0),0)/o.length;ladeZiel.p.value=p*100;ladeZiel.t.textContent=`${NAME[o[0]]} wird geladen, ${Math.round(p*100)}${nb}%`;}
 function ladeFeld(k,liste){ladeListe=liste;ladeZiel=null;if(liste.every(n=>T.satz[n]))return;const d=el('div','lade',null,k);d.setAttribute('role','status');const t=el('span','',null,d),p=el('progress','',null,d);p.max=100;ladeZiel={d,t,p};ladeText();}
 async function brauche(liste,nr){try{await Promise.all(liste.map(paket));if(nr===lauf&&aktiv&&ladeZiel){ladeZiel.d.remove();ladeZiel=null;}return nr===lauf&&aktiv;}
  catch(e){console.error(e);if(nr===lauf&&aktiv&&ladeZiel){const d=ladeZiel.d;d.textContent='Das konnte nicht geladen werden. Bitte die Verbindung prüfen.';const b=knopf(d,'Erneut versuchen',()=>{lektion?schrittZeigen():systeme.size?systemNeu():waehleStation(T.station.id);},{cls:'leise'});b.style.marginTop='8px';ladeZiel=null;}return false;}}
 // ---------- Kraftfluss
 const fluss=new Set();
 function flussNeu(){fluss.clear();if(!T.KR)return;for(const n of T.KR.kraftfluss(z.schaltung?0:z.gang,z.pedal,true))fluss.add(n);const g=z.gang,l=T.satz.kraft?.knoten['Losrad '+T.KR.GANGNAME(g)];if(l&&g){u.bisGang.value.set(-9,l.position.x+.012);u.abGang.value.set(l.position.x-.03,9);}else{u.bisGang.value.set(-9,9);u.abGang.value.set(9,99);}}
 T.kraftAn=()=>!!T.KR;T.kraftDa=()=>!!T.KR&&!z.schaltung&&z.gang!==0&&T.KR.anpressung(z.pedal)>0;
 T.imFluss=n=>{if(!fluss.has(n))return null;const t=T.KR&&/^(Kupplungsscheibe|Zwischenplatte|Druckplatte)/.test(n)&&z.waerme>.12;if(t)return 'hitze';return n==='Eingangswelle'?'kraftE':n==='Ausgangswelle'?'kraftA':'kraft';};
 T.fahrtSteht=()=>Math.abs(z.kmh||0)<.3;T.radSinn=()=>{const a=kern.funktion?.gruppen.get('rad_hinten')?.a;return a&&a[2]<0?-1:1;};
 // ---------- Öffnen: 0 zu, bis .45 heben Deckel ab und eine Schnittfront gibt das Innere frei, ab .5 zerlegt
 const bereitS=()=>istStation&&T.station&&T.station.pakete.every(n=>T.satz[n]);
 const N=V(1,.10,.34).normalize();
 function oeffneWerte(){
  const st=T.station,s=bereitS()?z.s:0;let phase=s<=.002?'zu':s<.45?'mitte':'offen';const a=ease(klemm(s/.24)),b=klemm((s-.10)/.35),ex=st?.ganzOffen||st?.id==='pedale'?0:ease(klemm((s-RUHE)/(1-RUHE)));
  u.deckel.value=1-klemm((s-.07)/.15);u.gehaeuse.value=st?.ganzOffen||st?.id==='pedale'?1-klemm((s-.55)/.35):1-klemm((s-.55)/.22);u.saum.value=phase==='mitte'?1:0;
  if(st){const[x0,x1]=st.front,r=Math.sign(x1-x0),x=x0+(x1-x0)*b,o=.36*N.y+x*N.x;const d=N.x*x+N.y*.36;                       // Ebene durch (x,.36,0), Innen auf der Seite, von der sie kommt
   if(phase==='offen')u.innen.value.set(0,0,0,1);else u.innen.value.set(-N.x*r,-N.y*r,-N.z*r,d*r);u.aussen.value.set(N.x*r,N.y*r,N.z*r,-d*r);st.heben(phase==='offen'?0:a);}
  T.ex=ex;const g=st?.ganzOffen?Math.max(ex,klemm((s-.55)/.35)):ex;u.offen.value=Math.max(g,z.wahl?.55:0,.12);return phase;}
 let phase='',stilSchl='';
 function stileNeu(){flussNeu();stilSchl='';anwenden();}
 T.stileNeu=stileNeu;
 function anwenden(){
  if(!aktiv)return;const ph=istStation?oeffneWerte():'offen';
  const k=[ph,istStation?T.station?.id:'sys:'+[...systeme].map(([a,b])=>a+b.i),auto,z.wahl?.n,T.ex>0,wahl?.info.schluessel,z.schaltung?0:z.gang,z.pedal>.02,z.pedal>.02&&T.KR?.anpressung(z.pedal)<=0,z.bremse>.02,z.gas>.02,z.waerme>.12,Object.keys(T.satz).join(),lektion&&lektion.i].join('|');
  if(k!==stilSchl){stilSchl=k;phase=ph;flussNeu();
   if(istStation)stationStile(ph);else systemStile();
   const m=ph==='mitte';haupt.front(m);for(const n in T.satz)T.satz[n].front(m||istStation&&T.ex>0);haupt.lege();schilder.weg();ruhe=0;neuGezeigt=2;}
  else if(ph==='mitte')haupt.lege();}
 function stationStile(ph){const st=T.station,hell=lektion?.S?.hell,glasAn=auto||st.auto||T.blickJetzt?.auto;haupt.schattenAn=glasAn;
  haupt.stile(p=>{const a=ph==='offen'?null:st.aussen(p);if(a)return ph==='zu'?'normal':a;const i=st.immer?.(p);if(i&&bereitS())return wahl?.info.part===p?'hell':i;return glasAn&&haupt.istHaut(p)?'geist':null;});
  for(const n in T.satz){const s=T.satz[n],da=st.pakete.includes(n)||st.spaeter?.includes(n);s.stile(t=>{if(!da||ph==='zu')return null;const r=st.teil(n,t);if(!r||r==='geist')return r;if(wahl&&wahl.info.satz===n&&gleich(wahl.info,t)||hell?.test(t.name))return 'hell';return r;});}
 }
 const gleich=(i,t)=>i.teil===t||t.node===i.node&&t.name===i.teil?.name;
 // ---------- Kamera
 const hochkant=()=>{const a=kern.area||kern.free();return a.r-a.l<a.b-a.t;};
 T.kasten=([a,b,c],[d,e,f])=>{const L=[];for(const x of[a,d])for(const y of[b,e])for(const q of[c,f])L.push(V(x,y,q));return L;};
 T.rahmen=(k,o={})=>{const P=V(...k.pos),Z=V(...k.ziel),d=P.clone().sub(Z);return{n:k.name,kurz:o.kurz||k.name,d:d.toArray(),wert:k.stellung,pts:()=>{const f=d.clone().normalize(),r=V(0,1,0).cross(f).normalize(),h=V().crossVectors(f,r),y=d.length()*Math.tan(k.fov*Math.PI/360)*.80,x=y*(hochkant()?.92:1.42);return[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>Z.clone().addScaledVector(r,a*x).addScaledVector(h,b*y));},...o};};
 const boxPunkte=(b,L)=>{for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const q of[b.min.z,b.max.z])L.push(V(x,y,q));return L;},BX=new THREE.Box3();
 function huelle(n,ex){                                               // Eckpunkte aller gezeigten Teile eines Lernteils bei ex=0 oder 1
  const s=T.satz[n],st=T.station,L=[];if(!s)return null;const e0=T.ex;T.ex=ex;st.pose(ex);s.wurzel.updateMatrixWorld(true);
  for(const t of s.teile){const r=st.teil(n,t);if(!r||r==='geist'||(ex>0&&r==='gehaeuse'))continue;const g=t.mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();boxPunkte(BX.copy(g.boundingBox).applyMatrix4(t.mesh.matrixWorld),L);}
  T.ex=e0;st.pose(e0);neuGezeigt=2;return L.length?L:null;}
 const ganz=(b,ex)=>{const k=[b.ganz,T.station.id,ex,z.wahl?.n].join();let L=merker.get(k);if(!L){L=huelle(b.ganz,ex);if(L)merker.set(k,L);}return L;};
 const GROB={motor:[[.80,.14,-.36],[1.62,.84,.36]],kupplung:[[1.56,.15,-.2],[1.80,.56,.2]],getriebe:[[3.03,.15,-.22],[3.86,.60,.22]]};
 const punkte=(b,ex=T.ex)=>{if(b.ganz){if(b.offen&&!(ex>0))return b.offen();const L=ganz(b,ex>0?1:0);if(L)return L;return T.kasten(...(GROB[T.station.id]||GROB.motor));}const p=b.pts();return Array.isArray(p)?p:boxPunkte(p,[]);};
 const richtung=b=>V(...(b.hoch&&hochkant()?b.hoch:b.d));
 function flaeche(){const a=kern.area||kern.free(),w=a.r-a.l,h=a.b-a.t,s=an.schilder&&w>=620?Math.min(128,w*.13):0;return{l:a.l+s,r:a.r-s,t:a.t+(w<620?8:14),b:a.b-(w<620?6:10)};}
 const bildwinkel=b=>{const a=kern.area||kern.free();return klemm((b.fov||27)*innerHeight/Math.max(160,a.b-a.t),24,46);};
 const zuGrad=()=>istStation&&z.s<.42?1-ease(z.s/.42):0;
 const zuPunkte=()=>T.merke('zu',()=>T.station.zuBox?T.kasten(...T.station.zuBox):kern.parts.filter(p=>T.station.aussen(p)).reduce((L,p)=>boxPunkte(haupt.mitte(p.name,p.side).box,L),[]));
 function ziel(b,dir=richtung(b)){const f=bildwinkel(b),A=flaeche(),zu=b.ganz?zuGrad():0,g=zu>=1?kern.pose(dir,f,0,A,zuPunkte()):kern.pose(dir,f,0,A,punkte(b,0));const mische=(P,k)=>{const h=kern.pose(dir,f,0,A,P);g.d+=(h.d-g.d)*k;g.t.lerp(h.t,k);};
  if(zu>0&&zu<1)mische(zuPunkte(),zu);if(b.ganz&&T.ex>0)mische(punkte(b,1),T.ex);dir.normalize();return{t:g.t,p:dir.clone().multiplyScalar(g.d).add(g.t),f,d:g.d};}
 let halt=null;                                                        // {d,t}: Abstand und Ziel der Ansicht, auf die sich die jetzige Kamera bezieht
 function blick(b,ms=1100){if(!b)return;const autoAlt=T.blickJetzt?.auto,bremsAlt=T.blickJetzt?.bremsen,ausAlt=T.blickJetzt?.aus;T.blickJetzt=b;kern.stopSpin();kern.frei();if(!kern.area)kern.settle();const g=ziel(b);kern.glide({t:g.t,p:g.p},g.f,ms);halt={d:g.d,t:g.t.clone(),b};if(b.phi!=null&&!z.lauf&&!lektion){z.phi=b.phi;neuGezeigt=2;}if(!!b.auto!==!!autoAlt||b.bremsen||bremsAlt||b.aus||ausAlt)stileNeu();textUhr=0;}
 T.blick=blick;
 function passt(sofort){                                               // neue freie Fläche, neue Größe oder anderer Öffnungsgrad: gleiche Sicht, neu eingepasst
  const b=halt?.b;if(!b||!aktiv)return;const fl=kern.fliegt;if(fl){const g=ziel(b);fl.b.copy(g.p);fl.d.copy(g.t);fl.fb=g.f;halt.d=g.d;halt.t.copy(g.t);if(sofort&&!fl.los){fl.los=1;}return;}
  const o=kern.look(),l=o.length(),frei=halt.eigen,dir=frei?o.clone().normalize():richtung(b),g=ziel(b,dir),k=frei?l/halt.d:1,t=!frei?g.t.clone():kern.controls.target.clone().sub(halt.t).multiplyScalar(g.d/halt.d).add(g.t),p=dir.multiplyScalar(g.d*k).add(t);halt.d=g.d;halt.t.copy(g.t);
  if(sofort===true){kern.controls.target.copy(t);kern.camera.position.copy(p);kern.camera.fov=g.f;kern.camera.updateProjectionMatrix();kern.wake();}else kern.glide({t,p},g.f,calm?1:380);}
 let exAlt=0;
 function mitziehen(){const n=T.ex-zuGrad();if(Math.abs(n-exAlt)<1e-4)return;exAlt=n;if(halt?.b?.ganz)passt(true);}
 for(const n of['pointerdown','wheel'])kern.renderer.domElement.addEventListener(n,()=>{if(halt)halt.eigen=true;},{passive:true});       // ab jetzt gehört die Sicht dem Betrachter
 // ---------- Reihen in der Leiste
 const an={schilder:true};
 const rSt=reihe(feld,'Stationen'),rSy=reihe(feld,'Fahrzeugsysteme');rSt.id='t-stationen';rSy.id='t-systeme';
 const S=stationen(T),stBtn=Object.values(S).map(s=>[s.id,knopf(rSt,s.name,b=>{waehleStation(s.id);insBild(b);},{druck:false})]);
 const syBtn=daten.texte.systeme.map(s=>{const b=knopf(rSy,SYS[s.id].kurz,x=>{schalteSystem(s.id);insBild(x);},{druck:false,name:s.name});b.style.setProperty('--f',SYS[s.id].f);return[s.id,b];});
 const autoB=knopf(rSt,'Auto zeigen',()=>{auto=!auto;gedrueckt(autoB,auto);stileNeu();},{druck:false,cls:'schalter erster'}),schB=knopf(rSt,'Beschriftung',()=>{an.schilder=schilder.an=!an.schilder;gedrueckt(schB,an.schilder);if(!an.schilder)schilder.weg();passt();ruhe=0;kern.wake();},{druck:true,cls:'schalter'});
 // Öffnen: ein Regler mit drei Rasten, sitzt in der Karte der Station
 let oe=null,stB=[];
 function oeffner(p){const st=T.station,d=el('div','oeffnen',null,p),kurz=st.ganzOffen||st.id==='pedale';oe=regler(d,{name:'Öffnen',schritt:.005,wert:z.s,zeige:v=>v<.02?'zu':v<.45?'öffnet sich':v<.56?'offen':kurz?'ohne Gehäuse':'zerlegt',on:v=>{if(Math.abs(v-RUHE)<.02)v=RUHE;z.s=v;z.sZiel=null;anwenden();mitziehen();T.zeig();}});
  const s=el('div','stufen',null,d);s.setAttribute('role','group');s.setAttribute('aria-label','Öffnen');stB=[['Zu',0],['Offen',RUHE],[kurz?'Ohne Gehäuse':'Zerlegt',1]].map(([n,v])=>[v,knopf(s,n,()=>{fahre(v);},{druck:false})]);}
 function fahre(v){if(calm){z.s=v;z.sZiel=null;anwenden();mitziehen();}else z.sZiel=v;T.zeig();}
 function leiste(){for(const[k,b]of stBtn)gedrueckt(b,istStation&&T.station?.id===k&&!lektion||lektion?.id===k);for(const[k,b]of syBtn)gedrueckt(b,!istStation&&systeme.has(k));autoB.hidden=!istStation||!!T.station?.auto;for(const[,b]of[...stBtn,...syBtn])if(b.getAttribute('aria-pressed')==='true')insBild(b);rSt.kanten();rSy.kanten();}
 // ---------- Karte
 let knapp=true;
 function neueKarte(){texte=[];oe=null;stB=[];karte.replaceChildren();karte.hidden=false;karte.scrollTop=0;karte.classList.toggle('lektion',!!lektion);karte.classList.toggle('knapp',knapp&&schmal.matches&&!lektion);textUhr=0;return karte;}
 function kopf(k,titel,unter,knoepfe=[]){const h=el('div','kopf',null,k),d=el('div','',null,h);const t=el('h2','',titel,d);for(const b of knoepfe)h.append(b);if(unter)el('p','unter',unter,k);return{h,d,t};}
 const mehr=()=>{const b=knopf(null,knapp?'Mehr':'Weniger',()=>{knapp=!knapp;karte.classList.toggle('knapp',knapp);b.textContent=knapp?'Mehr':'Weniger';b.setAttribute('aria-expanded',!knapp);karte.scrollTop=0;setTimeout(()=>kern.settle(),0);},{cls:'nurschmal leise'});b.setAttribute('aria-expanded',!knapp);return b;};
 function vereinfacht(k,L,titel='Was hier vereinfacht ist'){if(!L?.length)return;const d=el('details','lang',null,k);el('summary','',titel,d);const u=el('ul','',null,d);for(const t of L)el('li','',fest(t),u);d.ontoggle=()=>kern.settle();}
 let teilBox=null;
 function teilInfo(k){teilBox=el('div','teilinfo',null,k);teilBox.hidden=true;teilZeigen();}
 function teilZeigen(){if(!teilBox)return;const i=wahl?.info;if(teilBox.hidden!==!i)teilBox.hidden=!i;if(!i)return;teilBox.replaceChildren();const h=el('div','kopf',null,teilBox),d=el('div','',null,h);el('b','',i.n,d);knopf(h,'Schließen',()=>waehle(null));if(i.text)el('p','',i.text,teilBox);}
 function stationsKarte(){const st=T.station,k=neueKarte();const L=st.lektion&&knopf(null,'Lektion',()=>starteLektion(st.lektion,st.lektionSchritt||0),{cls:'main'});kopf(k,st.titel,st.unter,[mehr(),L]);
  ladeFeld(k,st.pakete);teilInfo(k);const box=el('div','bedien',null,k);box.style.cssText='display:flex;flex-direction:column;gap:10px';if(st.pakete.every(n=>T.satz[n])){oeffner(box);st.karte(box);}else box.dataset.leer=1;
  el('p','lang',st.text,k);vereinfacht(k,st.vereinfacht);}
 // ---------- Stationen
 async function waehleStation(id,{ansicht,von}={}){
  const st=S[id],nr=++lauf;if(!st)return;lektion=null;istStation=true;systeme.clear();wahl=null;const alt=T.station,neu=alt!==st||!phase;T.station=st;merker.clear();z.wahl=null;z.nummern=false;z.schaltung=null;z.pedalZiel=null;T.takte=null;haupt.lagen.clear();
  const fertig=st.pakete.every(n=>T.satz[n]);st.beginn();z.s=fertig&&(von==null)?RUHE:0;z.sZiel=null;if(!fertig&&von==null)von=0;stationsKarte();setzeSchilder(st.schilder);leiste();stileNeu();if(fertig){st.pose(0);}blick(ansicht||st.blicke[0],1200);
  if(!await brauche(st.pakete,nr))return;
  if(karte.querySelector('.bedien')?.dataset.leer)stationsKarte();
  await Promise.all(st.pakete.map(n=>vorbereiten(n)));if(nr!==lauf||!aktiv)return;merker.clear();st.beginn();st.pose(0);if(von!=null){z.s=von;fahre(RUHE);}stileNeu();setTimeout(()=>nr===lauf&&passt(),20);
  if(st.spaeter)brauche(st.spaeter,nr).then(async ok=>{if(ok){for(const n of st.spaeter)await vorbereiten(n);if(nr===lauf&&aktiv)stileNeu();}});
 }
 const vorbereitet=new Set();
 async function vorbereiten(n){if(vorbereitet.has(n))return;vorbereitet.add(n);if(aktiv)await dringlich(()=>T.satz[n].bereit(true));else await T.satz[n].bereit();}
 function setzeSchilder(L){schilder.liste=L||[];schilder.weg();ruhe=0;}
 // ---------- Systeme
 function systemKnoten(id){return T.merke('kn'+id,()=>{const s=sysBau.get(id),d=SYS[id],t=sysText.get(id),weg=t.weg.map((w,i)=>({n:w.teil,was:fest(w.was),k:d.weg[i]||[]}));if(d.mehr)weg.push({...d.mehr,k:d.mehr.k});
   for(const w of weg){w.sys=new Set();w.haupt=new Set();w.kraft=[];for(const k of w.k){if(typeof k==='number')s.schritte[k].knoten.forEach(n=>w.sys.add(n));else if(k.startsWith('H:'))w.haupt.add(k.slice(2));else if(k.startsWith('K:'))w.kraft.push(k.slice(2));else w.sys.add(k);}}
   return{s,d,t,weg,haupt:new Set([...s.teile.filter(n=>!s.ersetzt.includes(n)&&!d.ghost?.includes(n)),...weg.flatMap(w=>[...w.haupt])]),kraft:!!d.kraft};});}
 const inWeg=(w,name,art)=>art==='haupt'?w.haupt.has(name):art==='kraft'?w.kraft.some(k=>name.startsWith(k)):w.sys.has(name);
 async function schalteSystem(id,nur=false){const war=!istStation&&systeme.has(id);if(istStation||nur)systeme.clear();if(war&&!nur){systeme.delete(id);if(!systeme.size)return waehleStation(T.station?.id||'motor');}else{systeme.delete(id);systeme.set(id,{i:-1});}await systemNeu(!war);}
 async function systemNeu(fliegen=true){
  const nr=++lauf;lektion=null;istStation=false;wahl=null;z.wahl=null;T.blickJetzt=null;haupt.lagen.clear();haupt.lege();u.offen.value=0;T.ex=exAlt=0;
  const br=[...systeme.keys()].some(k=>SYS[k].kraft)?['systeme','kraft']:['systeme'];z.nMot=z.nEin=900;z.pedal=z.bremse=z.gas=0;z.gang=3;z.kurve=0;z.zeitlupe=40;z.rollt=true;if(T.KR){z.muffe=T.KR.muffen(3,1);Object.assign(z.muffen,z.muffe);}z.schaltung=null;
  systemKarte(br);leiste();stileNeu();systemSchilder();if(fliegen)systemBlick();if(!await brauche(br,nr))return;await Promise.all(br.map(vorbereiten));if(nr!==lauf||!aktiv)return;if(!karte.querySelector('.legende')||karte.querySelector('.lade'))systemKarte();stileNeu();systemSchilder();if(T.satz.kraft&&br.includes('kraft'))T.legeKraft();if(fliegen)systemBlick();}
 function systemStile(){haupt.schattenAn=true;const A=[...systeme].map(([id,e])=>({id,e,k:systemKnoten(id)})),kraftAn=A.some(a=>a.k.kraft)&&T.satz.kraft,ghost=new Set(A.flatMap(a=>SYS[a.id].ghost||[])),D=daten.system.doppelt;
  const st=(a,name,art,med)=>{const i=a.e.i,w=i>=0?a.k.weg[i]:null,p=!w?'sys':inWeg(w,name,art)?'sys+':'sysx';return p+':'+a.id+(med?':'+med:'');};
  haupt.stile(p=>{for(const a of A)if(a.k.haupt.has(p.name)&&!(SYS[a.id].nur?.includes(p.name)&&!(a.e.i>=0&&a.k.weg[a.e.i].haupt.has(p.name)))&&!(kraftAn&&/^(Pedalerie|Torque Tube|Transaxle)/.test(p.name)))return st(a,p.name,'haupt');return haupt.istHaut(p)?'geist':ghost.has(p.name)&&!(p.name==='V12-Motor'&&systeme.has('antrieb'))?'geist':null;});
  T.satz.systeme?.stile(t=>{if(kraftAn&&D[t.name])return null;for(const a of A)if(t.sys.includes(a.id)||a.k.weg.some(w=>w.sys.has(t.name))){const s=st(a,t.name,'sys',medium(t,a));return s;}return null;});
  T.satz.kraft?.stile(t=>{if(!kraftAn)return null;for(const a of A){if(!a.k.kraft)continue;const y=t.x.sys;if(y===a.id||Array.isArray(y)&&y.includes(a.id))return st(a,t.name,'kraft',a.id==='kupplung'&&/leitung|flüssigkeit/i.test(t.name)?'kupplung':null);}return null;});}
 const medium=(t,a)=>{const f=t.x.flow;return f&&t.x.lauf>0&&MEDIEN[f]?f:null;};
 const NB=()=>{const B=new THREE.Box3();for(const[id,e]of systeme){const w=e.i>=0?systemKnoten(id).weg[e.i]:null;
   const nimm=(L,art)=>{for(const t of L){const n=t.name,sk=systemKnoten(id);const da=art==='haupt'?sk.haupt.has(n):art==='kraft'?sk.kraft&&[].concat(t.x.sys).includes(id):t.sys.includes(id);if(!da||w&&!inWeg(w,n,art)||!w&&art==='haupt'&&SYS[id].nur?.includes(n))continue;for(const m of t.meshes||[t.mesh]){const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();B.union(BX.copy(g.boundingBox).applyMatrix4(m.matrixWorld));}}};
   nimm(kern.parts,'haupt');if(T.satz.systeme){nimm(T.satz.systeme.teile,'systeme');}if(systemKnoten(id).kraft&&T.satz.kraft)nimm(T.satz.kraft.teile,'kraft');}
  if(B.isEmpty())B.set(V(.2,.1,-.8),V(4.5,1.1,.8));const c=B.getCenter(V()),g=B.getSize(V()),m=.16;B.expandByVector(V(Math.max(0,m-g.x/2),Math.max(0,m-g.y/2),Math.max(0,m-g.z/2)));return B;};
 function systemBlick(){const id=[...systeme.keys()].at(-1);if(!id)return;const s=sysBau.get(id),d=[...s.kamera.d],e=systeme.get(id),eins=e.i>=0;let B=NB();if(eins){const e2=SYS[id].dir?.[e.i];if(e2)d.splice(0,3,...e2);const c=B.getCenter(V());if(e2);else if(Math.abs(c.z)>.25&&B.max.z*B.min.z>=0)d[2]=Math.sign(c.z)*Math.abs(d[2]);if(e2);else if(c.x>3)d[0]=Math.abs(d[0]);else if(c.x<1.4)d[0]=-Math.abs(d[0]);}
  const q=B.getSize(V());B=B.expandByScalar(eins?.07:.02);blick({n:s.id,d,hoch:q.x>1.8?[d[0]*1.35,d[1]*1.5,d[2]*.42]:d,pts:()=>B,sys:true,fov:28},1100);}
 function systemSchilder(){const L=[];const viele=systeme.size>1;for(const[id,e]of systeme){const k=systemKnoten(id);k.weg.forEach((w,i)=>{if(e.i>=0&&e.i!==i)return;L.push({n:w.n,klein:true,fest:true,k:{test:s=>inWeg(w,s,'sys')||w.haupt.has(s)||k.kraft&&inWeg(w,s,'kraft')}});});}setzeSchilder(viele?L.slice(0,14):L);}
 function systemKarte(br=[]){const k=neueKarte();let erst=true;ladeFeldSpaeter=null;
  for(const[id,e]of[...systeme].reverse()){const y=systemKnoten(id),box=el('section','',null,k);box.style.cssText=`--f:${SYS[id].f};display:flex;flex-direction:column;gap:8px`;if(!erst)k.insertBefore(el('hr'),box);
   const h=el('div','kopf',null,box),d=el('div','',null,h),t=el('h2','sysname',null,d);el('i','punkt',null,t).style.cssText='width:15px;height:15px;margin-right:10px';el('span','',y.t.name,t);el('p','unter',y.t.kurz,box);if(erst)h.append(mehr());const x=knopf(h,'',()=>schalteSystem(id),{cls:'zu',name:y.t.name+' ausblenden'});el('span','voll','Ausblenden',x);el('span','kurz','\u00d7',x);
   if(erst){ladeFeld(box,br);teilInfo(box);}
   if(systeme.size===1)el('p','lang',fest(y.t.text),box);
   const med=new Set();T.satz.systeme?.teile.forEach(t=>{if(t.sys.includes(id)&&medium(t))med.add(t.x.flow);});if(med.size){const l=el('div','legende'+(erst?'':' lang'),null,box);for(const m of med){const s=el('span','',null,l);el('i','punkt',null,s).style.setProperty('--f',MEDIEN[m][0]);s.append(MEDIEN[m][1]);}}
   const o=el('ol','weg lang',null,box);y.weg.forEach((w,i)=>{const b=knopf(el('li','',null,o),'',()=>{e.i=e.i===i?-1:i;for(const q of o.querySelectorAll('button'))q.setAttribute('aria-expanded',q===b&&e.i>=0);stileNeu();systemSchilder();systemBlick();kern.settle();});b.append(w.n);el('small','',w.was,b);b.setAttribute('aria-expanded',e.i===i);});
   const schritt=el('div','zeile nurschmal',null,box);knopf(schritt,'Nächste Station',()=>{const n=o.querySelectorAll('button');e.i=(e.i+1)%n.length;n.forEach((q,j)=>q.setAttribute('aria-expanded',j===e.i));kl.textContent=`${e.i+1}. ${y.weg[e.i].n}: ${y.weg[e.i].was}`;stileNeu();systemSchilder();systemBlick();kern.settle();},{cls:'leise'});const kl=el('p','klein',null,schritt);kl.style.cssText='flex:1 1 100%;font-size:15px';if(!erst)schritt.remove();
   const b=sysBau.get(id);vereinfacht(box,[...new Set([y.t.vereinfacht,...(b.vereinfacht||[]),b.hinweis].filter(Boolean))]);erst=false;}
  const zl=el('div','zeile lang',null,k);T.bausteine.laufKnopf(zl);}
 let ladeFeldSpaeter=null;
 // ---------- Lektionen
 const LK=lektionen(T);
 function starteLektion(id,i=0){lektion={id,i,L:daten.texte.lektionen.find(l=>l.id===id),letzte:null};schrittZeigen();}
 async function schrittZeigen(){
  const le=lektion,nr=++lauf,{L}=le,n=L.schritte.length,frage=le.i>=n,S0=LK[le.id][Math.min(le.i,n-1)],s=L.schritte[Math.min(le.i,n-1)],st=S[S0.s];le.S=S0;T.lt=calm?-1:0;T.eigen=false;
  istStation=true;systeme.clear();wahl=null;const wechsel=T.station!==st||!phase;T.station=st;if(wechsel){merker.clear();haupt.lagen.clear();T.takte=null;}
  z.pedalZiel=null;z.schaltung=null;z.nummern=false;if(wechsel)st.beginn();z.wahl=S0.wahl||null;
  const setz=()=>{const w=S0.w||{};for(const k in w){if(k==='lauf')z.lauf=!calm&&!!w.lauf;else if(k==='gang'){z.gang=w.gang;if(T.KR){z.muffe=T.KR.muffen(w.gang,1);Object.assign(z.muffen,z.muffe);const i=T.KR.raten(w.gang).i;z.nAus=i?z.nEin/i:0;}}else z[k]=typeof w[k]==='number'&&k==='nummern'?!!w[k]:w[k];}if(S0.phi)z.phi=S0.phi[0]+(calm?(S0.phi[1]-S0.phi[0])*.22:0);S0.ein?.();};setz();
  const k=neueKarte(),x=knopf(null,'Beenden',()=>beendeLektion(),{cls:'leise'});kopf(k,frage?'Frage zum Schluss':s.titel,`${L.titel}, ${frage?'Frage':`Schritt${nb}${le.i+1}${nb}von${nb}${n}`}`,[x]);
  const p=el('div','schritte',null,k);p.setAttribute('aria-hidden','true');for(let i=0;i<=n;i++)el('i',i<=le.i?'war':'',null,p);
  ladeFeld(k,st.pakete);
  if(frage){el('p','text',fest(L.frage.frage),k);const a=el('p','text',fest(L.frage.antwort),k);a.hidden=true;const b=knopf(k,'Antwort zeigen',()=>{a.hidden=false;b.hidden=true;kern.settle();},{cls:'main'});b.style.alignSelf='flex-start';if(L.vereinfacht)el('p','klein',fest(L.vereinfacht),k);}
  else{el('p','text',fest(s.text),k);const r=el('div','',null,k);r.style.cssText='display:flex;flex-direction:column;gap:6px';lektionRegler(r,s.regler,S0);}
  const f=el('div','zeile fuss',null,k);const zu=knopf(f,'Zurück',()=>{le.i--;schrittZeigen();},{cls:'leise'});zu.disabled=le.i===0;if(zu.disabled)zu.style.opacity=.35;knopf(f,frage?'Fertig':le.i===n-1?'Zur Frage':'Weiter',()=>{if(frage)return beendeLektion();le.i++;schrittZeigen();},{cls:'main'}).style.minWidth='112px';
  k.addEventListener('input',eigen,{once:true});
  z.s=st.pakete.every(q=>T.satz[q])?S0.o:0;z.sZiel=null;exAlt=T.ex=0;setzeSchilder(S0.n?st.schilder.filter(q=>S0.n.includes(q.n)):st.schilder);leiste();stileNeu();const b=S0.rahmen||st.blicke.find(b=>b.kurz===S0.b)||st.blicke[0];blick(b,wechsel?1300:1000);
  if(!await brauche(st.pakete,nr))return;await Promise.all(st.pakete.map(vorbereiten));if(nr!==lauf||!aktiv)return;if(!z.s||wechsel){merker.clear();if(wechsel)st.beginn();setz();z.s=S0.o;stileNeu();exAlt=T.ex;st.pose(T.ex);blick(b,600);if(k.querySelector('[data-leer]')){}}
  if(st.spaeter)brauche(st.spaeter,nr).then(async ok=>{if(ok){for(const n of st.spaeter)await vorbereiten(n);if(nr===lauf&&aktiv)stileNeu();}});
 }
 const eigen=()=>{T.eigen=true;};
 function lektionRegler(r,art,S0){const B=T.bausteine;if(S0.zahlen){const w=el('div','werte',null,r);const a=['Motor','Hinterrad'].map(n=>{const d=el('div','wert',null,w);el('span','',n,d);return el('b','',null,d);});T.beiText(()=>{a[0].textContent=Math.round(z.nMot)+nb+'U/min';a[1].textContent=Math.round(Math.abs(z.nRad))+nb+'U/min';});}
  if(art==='gang')B.gang(r);else if(art&&B[art])B[art](r);if(art==='phi'||!art){const q=el('div','zeile',null,r);B.laufKnopf(q);if(art==='phi'&&S0.s==='motor'){const t=el('span','klein',null,q);t.style.fontSize='15px';T.beiText(()=>{const L=T.takte;if(L){const y=L[(z.zyl||1)-1];t.textContent=z.nummern?`Es zündet Zylinder ${zuendet()}`:`Takt: ${y.takt}`;}});}}}
 const zuendet=()=>{let b=1,w=999;for(let i=0;i<12;i++){const t=T.takte[i];if(t.winkel<w){w=t.winkel;b=i+1;}}return b;};
 function beendeLektion(){const id=T.station?.id;lektion=null;waehleStation(id||'motor');}
 function lektionTakt(dt){const S0=lektion.S;if(calm){if(T.lt<0){T.lt=3;S0.tut?.(0);T.folgen?.();neuGezeigt=2;}return;}T.lt+=dt;if(T.eigen)return;if(S0.phi&&!calm){const[a,b,d]=S0.phi;const t=T.lt%(d+1.2);z.phi=a+(b-a)*klemm(t/d)-.01;neuGezeigt=2;}S0.tut?.(dt);if(S0.eis){z.kurve=0;const k=6*dt/z.zeitlupe*z.nRad;z.wRad[0]+=k*1.6;z.wRad[1]-=k*.62;}}
 // ---------- Antippen
 function waehle(w){wahl=w;stileNeu();teilZeigen();setTimeout(()=>kern.settle(),0);}
 function tipp(ray,e){if(phase==='mitte')return;const r=kern.renderer.domElement.getBoundingClientRect(),h=kenn.tippe(e.clientX-r.left,e.clientY-r.top),i=h&&wer(h[0],h[1]);if(!i)return wahl&&waehle(null);
  if(istStation&&i.part&&phase==='zu'){return fahre(RUHE);}
  if(wahl&&(wahl.info===i))return waehle(null);
  if(!istStation){for(const[id,q]of systeme){const y=systemKnoten(id),w=y.weg.find(w=>inWeg(w,i.schluessel,i.part?'haupt':i.satz==='kraft'?'kraft':'sys'));if(w){waehle({info:{...i,n:i.n,text:(i.satz==='systeme'||!i.text)?w.was:i.text}});return;}}}
  waehle({info:i});}
 // ---------- Takt
 const kp=V(),kt=V();let ruhe=0,unruhig=true,kf=0;
 function drehLuefter(dt){const s=T.satz.systeme;if(!s)return;for(const n of['Lüfterrad links','Lüfterrad rechts','Gebläserad']){const k=s.knoten[n],a=k?.userData.achse;if(!a)continue;k.userData.w=(k.userData.w||0)+dt*(n==='Gebläserad'?5:4);QA.set(a[0],a[1],a[2]);k.quaternion.setFromAxisAngle(QA,k.userData.w);}}
 const QA=V();
 function takt(dt){
  if(!aktiv)return false;let neu=false;
  if(z.sZiel!=null){const d=z.sZiel-z.s,s=dt/(Math.abs(z.s)<RUHE&&z.sZiel<=RUHE?5.0:3.6);if(Math.abs(d)<=s){z.s=z.sZiel;z.sZiel=null;}else z.s+=Math.sign(d)*s;anwenden();mitziehen();neu=true;}
  const da=istStation?bereitS():true;
  if(da&&istStation){if(lektion)lektionTakt(dt);const st=T.station;const b=st.takt(dt);if(b||neuGezeigt>0||neu){anwenden();st.pose(T.ex);for(const n in T.satz)T.satz[n].lege(T.ex>0||neu);neu=true;}}
  else if(!istStation&&z.lauf){zeit.value+=dt;drehLuefter(dt);if(T.satz.kraft?.bild.visible&&T.KR){T.kupple(dt);T.dreheKraft(dt);T.legeKraft();}for(const n in T.satz)T.satz[n].lege();neu=true;}
  else if(neuGezeigt>0&&!istStation){for(const n in T.satz)T.satz[n].lege();neu=true;}
  if(istStation&&z.lauf)zeit.value+=dt;if(neuGezeigt>0){neuGezeigt--;neu=true;}
  // Kamera in Ruhe? Dann Schilder bestimmen
  const c=kern.camera,q=kern.controls.target;if(kp.distanceToSquared(c.position)>1e-8||kt.distanceToSquared(q)>1e-8||kf!==c.fov){kp.copy(c.position);kt.copy(q);kf=c.fov;ruhe=0;if(schilder.steht)schilder.weg();unruhig=true;}
  else if(phase==='mitte'||z.sZiel!=null)ruhe=0;else if(ruhe<.28&&(ruhe+=dt)>=.28){unruhig=false;if(schilder.an)schilder.bestimme(kern.area||kern.free());}
  const L=istStation&&da&&phase!=='zu'?T.station.dazu?.():null;schilder.box.classList.toggle('zahlen',!!L);schilder.nummern(L);if(neu)schilder.folge();
  if((textUhr-=dt)<=0){textUhr=.12;for(const f of texte)f();oe?.setze(z.s);for(const[v,b]of stB)gedrueckt(b,Math.abs(z.s-v)<.03);}
  return neu;}
 kern.haken.takt.push(takt);kern.haken.apply.push(()=>{if(aktiv)haupt.anwenden();});kern.haken.layout.push(()=>{if(aktiv)haupt.lege();});
 new ResizeObserver(()=>{if(aktiv&&!karte.hidden)kern.settle();}).observe(karte);schmal.addEventListener('change',()=>karte.classList.toggle('knapp',knapp&&schmal.matches&&!lektion));
 T.api={waehleStation,schalteSystem,starteLektion,fahre,schilder,haupt,kenn};
 // Vorrat für den Abschnitt Systeme: Modelle holen und zeichenfertig machen, bevor jemand dort ankommt
 const vorrat=async()=>{const L=['systeme','kraft'];await Promise.all(L.map(paket));for(const n of L)await vorbereiten(n);const ghost=new Set(Object.values(SYS).flatMap(s=>s.ghost||[]));await haupt.bereit(kern.parts.filter(p=>haupt.istHaut(p)||ghost.has(p.name)).map(p=>[p,'geist',false]),true);};
 window.dbs.technik=T;const bereich={T,karte,offen:1,vorrat,
  an(zl){aktiv=true;if(zl?.system)schalteSystem(zl.system,true);else if(zl?.lektion)starteLektion(zl.lektion,zl.schritt||0);else waehleStation(zl?.station&&S[zl.station]?zl.station:T.station?.id||'motor',{von:zl?.station?0:undefined});},
  aus(){aktiv=false;lauf++;lektion=null;wahl=null;phase='';stilSchl='';for(const n in T.satz)T.satz[n].stile(()=>null);schilder.aus();schilder.box.classList.remove('zahlen','da');haupt.loesen();if(kern.funktion?.gruppen.has('rad_hinten'))for(const s of['links','rechts'])kern.stelle('rad_hinten',0,s);karte.hidden=true;karte.replaceChildren();karte.className='karte';texte=[];halt=null;T.blickJetzt=null;},
  zeigt:p=>haupt.stil.get(p)?'normal':'aus',tipp,passt,
  taste(e){if(e.key==='Escape'&&wahl){waehle(null);return true;}if(e.key===' '){e.preventDefault();z.lauf=!z.lauf;T.zeig();return true;}if(lektion&&(e.key==='PageDown'||e.key==='PageUp')){e.preventDefault();const n=lektion.L.schritte.length;lektion.i=klemm(lektion.i+(e.key==='PageDown'?1:-1),0,n);schrittZeigen();return true;}return false;}};
 return bereich;
}
