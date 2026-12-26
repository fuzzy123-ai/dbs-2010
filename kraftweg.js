// Kraftweg: zeigt am durchsichtigen Auto, wie die Kraft vom Kolben bis zur Straße läuft. Teile im Kraftfluss leuchten nach Drehmoment,
// flache helle Bänder zeigen Bewegung, runde Pfeile zeigen Kraft. Alles folgt dem gemeinsamen Fahrzustand (antrieb.js).
// Einbau in einem Bereich (lädt kraftweg.css selbst):
//  const kw=await kraftweg(kern,{motor,kraft});            schon geladene lern/motor.glb und lern/kraft.glb (gltf oder scene), sonst lädt es sie selbst; lern/wellen.glb kommt dazu
//  kw.leiste(feld); kw.karte(karte);                       eine Reihe mit allen Stationen, Karte mit Satz und Legende; beide geben {weg()} zurück
//  kw.an();  je Bild: neu=kw.takt(dt,antrieb);  kw.aus();  antrieb.takt vorher aufrufen; mit antrieb.last='strasse' fährt das Auto wirklich
//  im Bereich: zeigt:p=>kw.zeigt(p), passt:s=>kw.passt(s), taste:e=>kw.taste(e), tipp:(ray,e)=>kw.tipp(ray,e)
//  kw.waehle(i) Station 0..9, -1 ganzer Weg; kw.pfeile(b), kw.farben(b), kw.zahlen(b); kw.hoer(fn) meldet jeden Wechsel; kw.kette alle Zahlen
import * as THREE from 'three';
import * as K from './lern/kraft.js';
import {DATEN as DM,poseMotor,schubkurbel,zuendwinkel} from './lern/motor.js';
import * as R from './kraftweg-rechnung.js';
import {Pfeile} from './kraftweg-pfeile.js';
import {verschmelze,verschmelzeDann,fertig,netze,zone,stoff,glas,strasse,linear} from './kraftweg-bild.js';
import {luft,waerme,dringend} from './fluss.js';
import {STUFEN,GANZ,VEREINFACHT,satz,leistung,zahlen as zahlenFuer,zahl,nm,dreh,kraftText} from './kraftweg-texte.js';
import {Schilder} from './kraftweg-schilder.js';
const NAME=o=>o.userData?.name||'',calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),wurzel=q=>q?.scene||q||null;
const HAUT=/^(Dach|Motorhaube|Heckdeckel|Kotflügel vorn|Seitenwand hinten|Tür|Seitenschweller|Frontschürze|Heckschürze|Außenspiegel|Scheinwerfer|Rückleuchte|Frontscheibe|Heckscheibe|Seitenscheiben|Reifen vorn)$/,HAUTSTOFF=/^(paint|glass|lens|lenssmoke|tyre)$/;
const klein=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;      // Handy: gröberes Glas, leichter Motor
const stil=()=>new Promise(ok=>{const u=new URL('kraftweg.css',import.meta.url).href;if([...document.styleSheets].some(s=>s.href===u))return ok();const l=document.createElement('link');l.rel='stylesheet';l.href=u;l.onload=l.onerror=()=>ok();document.head.append(l);});
const GAENGE=[1,2,3,4,5,6,-1],pause=async()=>{await luft();};

export async function kraftweg(kern,{motor,kraft,systeme,wellen}={}){
 const blatt=stil();motor=wurzel(motor)||(await kern.glb(klein?'lern/motor_leicht.glb':'lern/motor.glb')).scene;kraft=wurzel(kraft)||(await kern.glb('lern/kraft.glb')).scene;wellen=wellen===null?null:wurzel(wellen)||undefined;
 const gruppe=new THREE.Group();gruppe.name='Kraftweg';gruppe.visible=false;
 // ---------- Zonen: jede hat eigene Werte (Ton, Stärke, Puls), aber dasselbe Programm
 const Z={},zoneFuer=n=>Z[n]??=Object.assign(zone(),{name:n,k:0,kZiel:0,ton:new THREE.Color(1,.5,.1),s0:0,laenge:0});
 const stoffe=new Map(),stoffFuer=(n,einzel)=>{const k=n+(einzel?'!':'');if(!stoffe.has(k))stoffe.set(k,stoff(zoneFuer(n),einzel));return stoffe.get(k);};
 const ruhig=[],nK=Object.create(null),nM=Object.create(null);
 const quelle=(w,name)=>{let r=null;w.traverse(o=>{if(!r&&NAME(o)===name)r=o;});return r;};
 function teil(w,name,zn,eltern=gruppe,ziel=nK,weiter=()=>false,ruhe=K.DATEN.ruhe[name]){           // ein starres Teil: leerer Knoten (wird gestellt) mit einem Netz
  const q=quelle(w,name);if(!q)return null;const o=new THREE.Object3D();o.name=name;if(ruhe)o.position.fromArray(ruhe);ziel[name]=o;eltern.add(o);
  const L=netze(q,weiter);if(L.length){const f=L.find(l=>l.mesh.morphTargetInfluences),m=new THREE.Mesh(f?new THREE.BufferGeometry():verschmelzeDann(L),stoffFuer(zn));m.userData.zone=zn;o.add(m);o.netz=m;if(zn==='ruhe')ruhig.push(o);
   if(f){o.remove(m);for(const l of L){const g=l.mesh.geometry.clone(),n=g.attributes.position.count,e=verschmelze([l]);g.setAttribute('kFarbe',e.attributes.kFarbe);g.setAttribute('kArt',e.attributes.kArt);const x=new THREE.Mesh(g,stoffFuer(zn));x.userData.zone=zn;x.matrixAutoUpdate=false;x.matrix.copy(l.matrix);o.add(x);o.morphTargetInfluences=x.morphTargetInfluences;}}}
  return o;}
 // Kurbeltrieb
 teil(motor,'Kurbelwelle','kurbel',gruppe,nM,()=>true,[1.235,R.K0,0]);await pause();
 const reihe=(art,zn)=>{const q=quelle(motor,art+' 1'),L=netze(q,()=>true),g=verschmelzeDann(L);g.setAttribute('kE',new THREE.InstancedBufferAttribute(new Float32Array(12),1));const m=new THREE.InstancedMesh(g,stoffFuer(zn,true),12);m.frustumCulled=false;m.userData.zone=zn;gruppe.add(m);const N=[];for(let i=1;i<=12;i++){const o=new THREE.Object3D();nM[art+' '+i]=o;N.push(o);}return{m,N,e:g.attributes.kE};};
 const kolben=reihe('Kolben','kolben'),pleuel=reihe('Pleuel','pleuel');await pause();
 // Kupplung
 for(const n of['Schwungrad geschnitten','Zwischenplatte geschnitten','Druckplatte geschnitten','Kupplungsdeckel geschnitten','Tellerfeder']){teil(kraft,n,'schwung');await pause();}
 for(const n of['Kupplungsscheibe vorn','Kupplungsscheibe hinten','Kupplungswelle'])teil(kraft,n,'scheiben');
 for(const n of['Ausrücklager Laufring','Ausrücklager','Nehmerkolben','Nehmerzylinder','Kupplungspedal','Druckstange Kupplung','Geberzylinder Kupplung','Geberkolben Kupplung','Kupplungsleitung']){teil(kraft,n,'ruhe');await pause();}
 teil(kraft,'Kardanwelle','kardan');await pause();
 // Getriebe
 const ein=teil(kraft,'Eingangswelle','ein'),aus=teil(kraft,'Ausgangswelle','aus',gruppe,nK,n=>/^Synchronring/.test(n));
 for(const g of GAENGE){const n=K.GANGNAME(g),z='gang'+g;teil(kraft,'Festrad '+n,z,ein);teil(kraft,'Losrad '+n,z);await pause();}teil(kraft,'Rücklaufrad','gang-1');await pause();
 for(const[k,n]of Object.entries(K.DATEN.gruppen)){teil(kraft,'Synchronnabe '+n,'muffe'+k,aus);teil(kraft,'Schiebemuffe '+n,'muffe'+k,aus);teil(kraft,'Schaltstange '+n,'ruhe');await pause();}
 // Achsantrieb und Differenzial
 teil(kraft,'Tellerrad','teller');const diff=teil(kraft,'Ausgleichsgehäuse','diff',gruppe,nK,()=>false);for(let i=1;i<5;i++)teil(kraft,'Ausgleichskegelrad '+i,'diff',diff);teil(kraft,'Ausgleichsachsen','diff',diff);
 for(const[s,z]of[['links','achsL'],['rechts','achsR']]){teil(kraft,'Achswellenrad '+s,z);teil(kraft,'Innenlamellen '+s,z);teil(kraft,'Ausgangsflansch '+s,z);await pause();}
 // An der Station Differenzial werden Gehäuse und Sperrlamellen zu getöntem Glas: das Fenster des Gehäuses dreht sich weg, die Kegelräder bleiben so immer sichtbar
 const korbGlas=[];for(const[n,z]of[['Ausgleichsgehäuse','diff'],['Innenlamellen links','achsL'],['Innenlamellen rechts','achsR']]){const q=nK[n];if(!q?.netz)continue;const g=glas(q.netz.geometry,16,0xffffff,1);g.visible=false;q.add(g);korbGlas.push({g,netz:q.netz,z});}await pause();
 // Antriebswellen und Räder aus dem Hauptmodell, um die Radmitte drehbar; genauere Wellen, falls vorhanden
 const RAD=[R.DIFF[0],.3425],dreher={links:[],rechts:[]};
 const ausHaupt=(name,seite,zn,dazu=[])=>{const L=[];for(const p of kern.parts){if(p.name!==name||p.side!==seite)continue;for(const l of netze(p.node))L.push(l);const e=p.node.parent;e.updateWorldMatrix(true,false);for(const l of L)l.matrix.premultiply(e.matrixWorld);}
  const M=[...L,...dazu];if(!M.length)return null;const T=new THREE.Matrix4().makeTranslation(-RAD[0],-RAD[1],0);for(const l of M)l.matrix.premultiply(T);const o=new THREE.Object3D();o.position.set(RAD[0],RAD[1],0);const m=new THREE.Mesh(verschmelzeDann(M),stoffFuer(zn));m.userData.zone=zn;o.add(m);gruppe.add(o);return o;};
 // Antriebswellen mit Gelenken aus lern/wellen.glb; ohne diese Datei die einfacheren aus dem Hauptmodell
 if(wellen===undefined)try{wellen=(await kern.glb('lern/wellen.glb')).scene;}catch{wellen=null;}
 const wTeile=[];wellen?.traverse(q=>{if(/^(Antriebswelle|Radnabe)( |$)/.test(NAME(q)))wTeile.push(q);});
 const STEHT=/Radträger|Lageraußenring|Kugelreihe|Befestigungsschrauben|Raddrehzahlsensor/,STILL=/Faltenbalg|Schelle|Käfig|Blechkappe|Geberring|Mutter|Lagerinnenring/,INNEN=[.2155,.345],AUSSEN=[.6625,RAD[1]];
 const gruppiert=(L,y,z,zn,achse)=>{const T=new THREE.Matrix4().makeTranslation(-RAD[0],-y,-z);for(const l of L)l.matrix.premultiply(T);const o=new THREE.Object3D();o.position.set(RAD[0],y,z);o.achse=achse;const m=new THREE.Mesh(verschmelzeDann(L),stoffFuer(zn));m.userData.zone=zn;o.add(m);gruppe.add(o);return o;};
 for(const[s,x,v]of[['links','L',1],['rechts','R',-1]]){
  const achse=V(0,(AUSSEN[1]-INNEN[1])*v,AUSSEN[0]-INNEN[0]).normalize(),W=[],N=[];             // Die Welle liegt innen 2,5 mm höher als außen und dreht um ihre eigene Achse
  for(const q of wTeile){const n=NAME(q);if(!n.endsWith(' '+s)&&n!=='Antriebswelle '+s||STEHT.test(n))continue;q.updateMatrix();for(const l of netze(q)){l.matrix.premultiply(q.matrix);l.still=STILL.test(n);(n.startsWith('Radnabe')?N:W).push(l);}}
  if(W.length){dreher[s].push(gruppiert(W,INNEN[1],INNEN[0]*v,'welle'+x,achse));}
  else dreher[s].push(ausHaupt('Antriebswellen',s,'welle'+x));
  dreher[s].push(ausHaupt('Felge hinten',s,'felge'+x,N),ausHaupt('Reifen hinten',s,'reifen'+x));await pause();}
 for(const s in dreher)dreher[s]=dreher[s].filter(Boolean);
 // Gehäuse und Karosserie als Glas
 const gehaeuse=[];for(const n of['Kupplungsglocke','Torque Tube','Getriebegehäuse','Seitendeckel des Differenzials']){const q=quelle(kraft,n);if(!q)continue;const T=new THREE.Matrix4().makeTranslation(...K.DATEN.ruhe[n]);for(const l of netze(q)){l.matrix.premultiply(T);gehaeuse.push(l);}}
 const block=[];for(const n of['Motorblock','Ölwanne','Zylinderkopf rechts','Zylinderkopf links']){const q=quelle(motor,n);if(!q)continue;const T=new THREE.Matrix4().compose(q.position,q.quaternion,q.scale);for(const l of netze(q,()=>true)){if(/^(schraube|steel|kanal|wasser|oelkanal|schwarz)$/.test(l.mesh.material.name))continue;l.matrix.premultiply(T);block.push(l);}}await pause();
 const gBlock=glas(verschmelzeDann(block,true,klein?.010:.006),20,0xb4bfca,.75),gGeh=glas(verschmelzeDann(gehaeuse,true,klein?.007:.004),22,0xb4bfca,.85);await pause();
 const haut=[];for(const p of kern.parts){if(!HAUT.test(p.name))continue;p.node.parent.updateWorldMatrix(true,false);for(const l of netze(p.node)){if(!HAUTSTOFF.test((l.mesh.userData.mat||l.mesh.material).name))continue;l.matrix.premultiply(p.node.parent.matrixWorld);haut.push(l);}}
 const gHaut=glas(verschmelzeDann(haut,true,klein?.022:.014),26,0xaab6c4,1);gruppe.add(gBlock,gGeh,gHaut);const weg3=strasse();gruppe.add(weg3);
 const pfeilBild=new Pfeile(72);gruppe.add(pfeilBild.bild,pfeilBild.durch);
 await fertig();const war=gruppe.visible;gruppe.visible=false;kern.scene.add(gruppe);await waerme(kern,gruppe,false,dringend());gruppe.visible=war;

 // ---------- Zustand der Darstellung
 const o=R.neueKette(),L=R.neuePfeile(),bew={pedal:0,muffe:0,key:null,lage:0},st={pfeile:true,farben:true,zahlen:true,wahl:-1,an:false},pose={phi:0,schnitt:true,wRad:[0,0]},anzeige={phi:0,wEin:0,wAus:0,wRad:[0,0]};
 let schatten=null,moment=0,phase=0,phiAlt=0,neu=true,letzte=null,schilder=null,leisteBau=null,karteBau=null,pedalAlt=0,muffeAlt=0,sprung=true;
 for(const p of L)p.k0=0;                                                    // weiche Stärke der Pfeile
 const tief=(z,s0,l)=>{z.s0=s0;z.laenge=l;};

 // Wegstrecke je Zone für die Lichtpulse: Ursprung kA, Richtung kB (w: Abstand von der Achse)
 const wegZone=(n,A,B)=>{const z=zoneFuer(n);z.kA.value.fromArray(A);z.kB.value.fromArray(B);};
 for(const n of['kolben','pleuel'])wegZone(n,[0,R.K0,0],[0,0,0,-1]);
 for(const n of['kurbel','schwung','scheiben','kardan','ein','aus'])wegZone(n,[0,0,0],[1,0,0,0]);
 for(const g of GAENGE)wegZone('gang'+g,[0,0,0],[0,0,1,0]);for(const k in K.DATEN.gruppen)wegZone('muffe'+k,[0,0,0],[1,0,0,0]);
 wegZone('teller',[RAD[0],.345,0],[0,0,0,1]);wegZone('diff',[0,0,0],[0,0,1,0]);
 for(const[x,s]of[['L',1],['R',-1]]){wegZone('achs'+x,[0,0,0],[0,0,s,0]);wegZone('welle'+x,[0,0,0],[0,0,s,0]);wegZone('felge'+x,[RAD[0],RAD[1],0],[0,0,0,1]);wegZone('reifen'+x,[RAD[0],RAD[1],0],[0,0,0,1]);}
 zoneFuer('ruhe').kSicht.value=.40;for(const g of GAENGE)zoneFuer('gang'+g).kSicht.value=.42;for(const x of['L','R']){const z=zoneFuer('reifen'+x);z.kMisch.value=.16;z.kGlut.value=.55;}

 const rgb=[0,0,0],hilf=new THREE.Color();
 // Verbunden, aber ohne Kraft: kühler Stahl in der Farbe der Bewegung. Bernstein bis Rot erst mit übertragenem Drehmoment, dazwischen weich
 const RUHT=linear([.66,.73,.78],new THREE.Color());let mitKraft=0;const GLASGRAU=new THREE.Color(.62,.68,.74);
 function zielZone(n,k,t,schub){const z=zoneFuer(n);z.kZiel=st.farben?k:0;if(k>0){linear(R.farbe(R.staerke(t),schub,rgb),z.ton);if(mitKraft<1)z.ton.lerp(RUHT,1-mitKraft);}}
 let pg=0,pl=0;                                                             // Phase am Ende der letzten Zone, 1/Abstand
 function puls(n,von,bis,dreh,hell,breite){const z=zoneFuer(n),l=Math.min(.95,Math.max(.13,.52*Math.pow(Math.abs(dreh)/Math.max(400,o.nMot||400),.62))),i=1/l,q=z.kPuls.value;q.x=i;q.y=pl*0+von*i-pg;q.z=hell;q.w=breite;return pg+(bis-von)*i;}
 function zonen(dt){
  const zug=o.tKup,ist=zug!==0,schub=zug<0,s=R.staerke(zug),f=x=>.55+.45*x,k=ist?1:0,laeuft=o.laeuft?.42:0,gr=o.greift&&o.laeuft?.34:0,ingang=o.gang?gr:0;{const x=R.klemm((Math.abs(zug)-3)/15,0,1);mitKraft=x*x*(3-2*x);}
  const kM=Math.max(k*f(s),laeuft),kE=Math.max(k*f(s),gr),kH=Math.max(k*f(s),o.gang&&Math.abs(o.v)>.1?ingang:0);
  zielZone('kolben',kM,zug,schub);zielZone('pleuel',kM,zug,schub);zielZone('kurbel',kM,zug,schub);zielZone('schwung',kM,zug,schub);
  zielZone('scheiben',kE,zug,schub);zielZone('kardan',kE,zug,schub);zielZone('ein',kE,zug,schub);
  for(const g of GAENGE)zielZone('gang'+g,g===o.gang?kH:0,(o.tEin+Math.abs(o.tAus))/2,schub);for(const key in K.DATEN.gruppen)zielZone('muffe'+key,o.gang&&K.DATEN.schaltung[o.gang][0]===key?kH:0,o.tAus,schub);
  zielZone('aus',kH,o.tAus,schub);zielZone('teller',kH,o.tKorb,schub);zielZone('diff',kH,o.tKorb,schub);
  for(const x of['L','R']){const t=x==='L'?o.tL:o.tR;zielZone('achs'+x,kH,t,schub);zielZone('welle'+x,kH,t,schub);zielZone('felge'+x,kH,t,schub);zielZone('reifen'+x,kH*.8,t,schub);}
  // Pulse: gleiche Zahl je Sekunde auf dem ganzen Weg; wo die Welle langsamer dreht, liegen sie enger
  const p=Math.min(1,Math.abs(o.pMot)/330),hell=ist?.35+1.0*Math.sqrt(p):0,xg=o.gang?R.xGang(o.gang):3.3;pg=-phase;
  let e=puls('kolben',-.24,-.04,o.nMot,hell,.022);puls('pleuel',-.24,-.04,o.nMot,hell,.022);pg=e;pg=puls('kurbel',.95,1.584,o.nMot,hell,.040);const a=pg;pg=puls('schwung',1.584,1.65,o.nMot,hell*.45,.012);pg=a;pg=puls('scheiben',1.584,1.75,o.nEin,hell,.022);pg=puls('kardan',1.75,3.05,o.nEin,hell,.052);pg=puls('ein',3.05,xg,o.nEin,hell,.035);
  const b=pg;for(const g of GAENGE)puls('gang'+g,0,.0713,o.nAus,hell,.012);pg=puls('gang'+(o.gang||1),0,.0713,o.nAus,hell,.012);const c=pg;pg=puls('aus',xg,3.56,o.nAus,hell,.024);{const d=pg;pg=c;for(const key in K.DATEN.gruppen)puls('muffe'+key,xg,3.56,o.nAus,hell,.018);pg=d;}
  {const n=o.nKorb,z=zoneFuer('teller');pg=puls('teller',-.10,0,n,hell,.020);z.kB.value.w=1;const d=pg;puls('diff',.04,.10,n,hell,.02);
   for(const x of['L','R']){pg=d;const nn=x==='L'?o.nL:o.nR;pg=puls('achs'+x,0,.19,nn,hell,.026);pg=puls('welle'+x,.19,.70,nn,hell,.030);const q=pg;pg=puls('felge'+x,0,.27,nn,hell,.022);puls('reifen'+x,.27,.3425,nn,hell*.6,.022);pg=q;}}
  const kk=calm||sprung?1:1-Math.exp(-dt/.13);let anders=false;
  for(const n in Z){const z=Z[n];if(Math.abs(z.k-z.kZiel)>.002)anders=true;z.k+=(z.kZiel-z.k)*kk;z.kKraft.value=z.k;hilf.copy(z.kTon.value);z.kTon.value.lerp(z.ton,sprung?1:kk);if(Math.abs(hilf.r-z.kTon.value.r)+Math.abs(hilf.b-z.kTon.value.b)>.002)anders=true;}
  for(const x of korbGlas)if(x.g.visible){const z=Z[x.z];x.g.k.value=1.8+z.k;x.g.c.value.copy(z.kTon.value).convertLinearToSRGB().lerp(GLASGRAU,1-.85*Math.min(1,z.k*1.6));}
  return anders;
 }
 // ---------- Pfeile in das gemeinsame Netz schreiben
 const ex=V(),ey=V(),ez=V(),auge=V(),n1=V(),ton=new THREE.Color(),tonA=[0,0,0],KUEHL=linear(R.FARBE_BEWEGUNG,new THREE.Color()).toArray(),BREMS=linear(R.FARBE_BREMSE,new THREE.Color()).toArray();
 const GR={ganz:{band:1.35,kraft:1.35},nah:{band:1,kraft:1}};
 function malePfeile(dt){
  const B=pfeilBild;B.beginne();const stufe=st.wahl<0?null:STUFEN[st.wahl],kk=calm||sprung?1:1-Math.exp(-dt/.10),G=stufe?GR.nah:GR.ganz;let anders=false;
  for(const p of L){const sicht=st.pfeile&&p.an&&(stufe?stufe.pfeile.test(p.id):GANZ.pfeile.test(p.id)),z=sicht?(p.art==='bewegung'?1:Math.max(.16,p.s)):0;
   if(Math.abs(z-p.k0)>.003)anders=true;p.k0+=(z-p.k0)*kk;const k=p.k0;if(k<.012)continue;
   let c;if(p.art==='bewegung')c=KUEHL;else if(p.art==='bremse')c=BREMS;else{linear(R.farbe(p.s,p.schub,rgb),ton);ton.toArray(tonA);c=tonA;}
   if(p.form==='dreh'){
    ez.fromArray(p.a);ex.set(ez.y||0,ez.z,ez.x).cross(ez).normalize();                       // Bezug quer zur Achse
    if(Math.abs(ez.x)>.5)ex.set(0,1,0);else ex.set(-1,0,0);ey.crossVectors(ez,ex);
    if(p.art==='bewegung'){const w=(p.w%360)*Math.PI/180,d=.0062*Math.pow(p.r/.1,.55)*G.band*Math.min(1,k*1.2),gross=p.r>.3,bo=gross?1.5:4.5,n=gross?2:1;
     for(let i=0;i<n;i++){drehe(w*p.sinn+i*2*Math.PI/n);B.lege(p.p[0],p.p[1],p.p[2],n1,ey2,ez,bo*p.r,p.r,d,.14,1,3.4,c,.10);}}
    else{const d=(.007+.021*k)*G.kraft,bo=p.bogen*(.62+.38*k);drehe(Math.PI*.5+.55);B.lege(p.p[0],p.p[1],p.p[2],n1,ey2,ez,bo*p.r,p.r,d,.55,0,1,c,.16);}
   }else{
    ex.fromArray(p.a);ez.copy(auge.copy(kern.camera.position).sub(n1.fromArray(p.p))).cross(ex).normalize();ey.crossVectors(ez,ex);          // Band liegt quer zum Blick
    if(p.form==='doppel'){const l=p.id==='pedal'?.13:.075,w=p.v||0,b=.0068*Math.min(1,k*1.2);ez.crossVectors(ex,ey);for(let i=0;i<2;i++){const vz=i?-1:1,akt=w*vz>0?1:.55;ex.multiplyScalar(i?-1:1);ey.multiplyScalar(i?-1:1);n1.fromArray(p.p);B.lege(n1.x+ex.x*.012,n1.y+ex.y*.012,n1.z+ex.z*.012,ex,ey,ez,l*(.7+.5*akt),0,b*.8,.7,1,2.2,c,.05+.12*akt);}}
    else{const m=mass(p,G),l=m[0]*(.42+.75*k),w=m[1]*(.45+.75*k);n1.fromArray(p.p);if(m[2])n1.addScaledVector(ex,-l*m[2]);B.lege(n1.x,n1.y,n1.z,ex,ey,ez,l,0,w,.8,0,1,c,.16);}
   }}
  B.fertig();return anders;
 }
 const ey2=V(),drehe=a=>{const c=Math.cos(a),s=Math.sin(a);n1.copy(ex).multiplyScalar(c).addScaledVector(ey,s);ey2.copy(ex).multiplyScalar(-s).addScaledVector(ey,c);};
 const masse=[0,0,0,0];      // Länge, halbe Dicke, Versatz (1: Spitze sitzt am Berührpunkt), umgeklappt
 function mass(p,G){const g=G.kraft;masse[2]=R.versatz(p);masse[3]=0;if(p.id.startsWith('druck')){masse[0]=G===GR.nah?.17:.15;masse[1]=.0118*g;masse[3]=1-masse[2];}
  else if(p.id==='kurbel-t'){masse[0]=.18;masse[1]=.0125*g;}else if(p.id.startsWith('zahn')){masse[0]=.18;masse[1]=.0095*g;masse[3]=1-masse[2];}
  else{masse[0]=.62;masse[1]=.021*g;}return masse;}
 const api={gruppe,stufen:STUFEN,
  ganz:GANZ,an(){st.an=true;schatten=kern.scene.children.find(x=>x.isMesh&&x.renderOrder===-1)||null;gruppe.visible=true;neu=sprung=true;schilder?.zeige(true);api.waehle(st.wahl,true);kern.wake();},
  aus(){st.an=false;if(schatten){schatten.visible=true;schatten=null;}gruppe.visible=false;schilder?.zeige(false);kern.wake();},
  takt(dt,antrieb){
   if(!st.an)return false;if(schatten?.visible)schatten.visible=false;             // der Bodenschatten des Autos würde das Glas schwärzen
   const z=antrieb.zustand,w=antrieb.winkel||z,m=z.moment||0;letzte=antrieb;
   moment=calm||sprung||Math.abs(m)<3&&R.klemm(1-(z.pedal||0),0,1)<.5?m:moment+(m-moment)*(1-Math.exp(-dt/.14));R.kette(z,o,moment);o.schaltet=!!z.muffe&&(z.ziel!==z.gang||z.muffe.key!=null&&Math.abs(z.muffe.weg)<.98);o.vorgang=antrieb.vorgang||'';
   const phi=w.phi??z.phi,wEin=w.wEin??w.ein??z.wEin,wAus=w.wAus??w.aus??z.wAus,rad=w.wRad??z.wRad;let dreht=phi!==anzeige.phi||wAus!==anzeige.wAus||wEin!==anzeige.wEin;
   let d=phi-phiAlt;d-=Math.round(d/720)*720;phiAlt=phi;if(sprung||calm)d=0;phase=(phase+(o.tKup<0?-1:1)*Math.max(0,d)/360*.9)%1e4;
   Object.assign(anzeige,{phi,wEin,wAus});anzeige.wRad[0]=rad[0]??rad;anzeige.wRad[1]=rad[1]??rad;
   Object.assign(pose,{phi,slip:w.slip??phi-wEin,wEin,wAus,pedal:z.pedal||0,bremse:z.bremse||0,gas:z.gas||0,gang:z.gang||0,muffen:antrieb.stellung?.muffen||z.muffen});pose.wRad[0]=anzeige.wRad[0];pose.wRad[1]=anzeige.wRad[1];
   const mu=z.muffe||{key:null,weg:0};bew.pedal+=(((z.pedal||0)-pedalAlt)/Math.max(dt,.004)-bew.pedal)*(1-Math.exp(-dt/.18));pedalAlt=z.pedal||0;const vm=mu.key===bew.key?(mu.weg-muffeAlt)/Math.max(dt,.004):0;muffeAlt=mu.weg;if(mu.key)bew.key=mu.key;bew.muffe=Math.abs(vm)>.01?vm:0;bew.lage=mu.weg;
   if(dreht||neu||Math.abs(bew.pedal)>.01||bew.muffe){stelle();dreht=true;}
   R.pfeile(L,o,W,phi,bew);
   const a=zonen(dt),b=malePfeile(dt);weg3.u.x0.value=(anzeige.wRad[0]+anzeige.wRad[1])/2*Math.PI/180*R.RADIUS%180;
   if(beschrifte(dt)){leisteBau?.zahlen();karteBau?.neu();}sprung=false;const j=neu||dreht||a||b;neu=false;return j;},
  waehle(i,sofort=false){st.wahl=i==null||i<0?-1:Math.min(i,STUFEN.length-1);neu=true;const nah=st.wahl>=0;gHaut.k.value=nah?.35:1.8;gBlock.k.value=nah?.45:.75;gGeh.k.value=nah?.5:.85;for(const o of ruhig)o.visible=nah&&(!/pedal|Druckstange|Geber|leitung/.test(o.name)||STUFEN[st.wahl].pedale===true);for(const x of korbGlas){x.g.visible=nah&&STUFEN[st.wahl].id==='diff';x.netz.visible=!x.g.visible;}const ohne=nah&&STUFEN[st.wahl].ohne;gruppe.traverse(x=>{if(x.isMesh&&/^(felge|reifen)/.test(x.userData.zone||''))x.visible=!ohne||!ohne.test(x.userData.zone);});leisteBau?.marke();karteBau?.neu();if(!sofort)kern.settle?.();kamera(sofort?0:1);for(const f of hoerer)f(st.wahl);kern.wake();},
  get wahl(){return st.wahl;},pfeile(v=!st.pfeile){st.pfeile=v;neu=true;leisteBau?.marke();kern.wake();},farben(v=!st.farben){st.farben=v;neu=true;leisteBau?.marke();kern.wake();},zahlen(v=!st.zahlen){st.zahlen=v;neu=true;leisteBau?.marke();kern.wake();},
  kette:o,liste:L,zeigt:()=>'aus',passt(sofort){kamera(sofort?0:.5);return true;},
  weg(){api.aus();kern.scene.remove(gruppe);pfeilBild.weg();gruppe.traverse(x=>{x.geometry?.dispose();});for(const m of stoffe.values())m.dispose();schilder?.weg();}};
 let W=K.winkel(pose);
 function stelle(){W=K.poseKraft(nK,pose);poseMotor(nM,pose);for(let i=0;i<12;i++){for(const r of[kolben,pleuel]){const n=r.N[i];n.updateMatrix();r.m.setMatrixAt(i,n.matrix);}}
  for(let i=0;i<12;i++){const a=((pose.phi-zuendwinkel(i+1))%720+720)%720,nr=Math.floor(a/180)%4,akt=o.tKup<0?(nr===2?Math.sin((a-360)*Math.PI/180):0):(nr===0?R.lage(a):0),k=.22+.78*Math.min(1,akt*1.25);kolben.e.array[i]=pleuel.e.array[i]=k;}
  kolben.e.needsUpdate=pleuel.e.needsUpdate=kolben.m.instanceMatrix.needsUpdate=pleuel.m.instanceMatrix.needsUpdate=true;
  for(const[s,w]of SEITEN){const h=(anzeige.wRad[w]%360)*Math.PI/360;for(const r of dreher[s])if(r.achse)r.quaternion.setFromAxisAngle(r.achse,h*2);else r.quaternion.set(0,0,Math.sin(h),Math.cos(h));}}
 const SEITEN=[['links',0],['rechts',1]];
 // ---------- Kamera
 const eck=[];for(let i=0;i<8;i++)eck.push(V());
 function kamera(weich){
  const s=st.wahl<0?GANZ:STUFEN[st.wahl],A=kern.area||kern.free();if(A.b-A.t<120||A.r-A.l<120)return;                    // Karte deckt noch alles zu
  const hoch=(A.r-A.l)<(A.b-A.t),d=V(...(hoch&&s.dh||s.d)).normalize(),b=hoch&&s.boxh||s.box,fov=hoch?(s.fovh||34):(s.fov||26);
  const n=s.pkt?s.pkt.length:8;while(eck.length<n)eck.push(V());eck.length=n;for(let i=0;i<n;i++)if(s.pkt)eck[i].fromArray(s.pkt[i]);else eck[i].set(b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]);const g=kern.pose(d,fov,0,A,eck);kern.frei();kern.glide({t:g.t,p:d.multiplyScalar(g.d).add(g.t)},fov,weich?900*weich:1);}
 // ---------- Beschriftung, Leiste, Karte
 const cssRgb=new Map(),css=(s,schub)=>{const k=Math.round(s*24)*2+(schub?1:0);if(!cssRgb.has(k)){R.farbe(Math.round(s*24)/24,schub,rgb);cssRgb.set(k,`rgb(${rgb.map(x=>Math.round(x*255)).join(' ')})`);}return cssRgb.get(k);};
 const KUEHLCSS='#cfe9f8',BREMSCSS='#c07cff',GRAU='#7b8188',eintrag=(id,r,fn)=>({id,name:'',zahl:'',p:V(),r,farbe:GRAU,sicht:true,fn});
 const tk=()=>css(R.staerke(o.tKup),o.tKup<0),spitze=(e,id,k)=>{const p=L.nach[id];e.p.fromArray(p.p);n1.fromArray(p.a);const m=mass(p,st.wahl<0?GR.ganz:GR.nah),l=m[0]*(.42+.75*p.k0);e.p.addScaledVector(n1,l*(m[3]?1-k:k-m[2]));e.sicht=p.an&&p.k0>.05;};      // k Anteil vom Schaft zur Spitze; wo der Pfeil umklappt, bleibt der Punkt am selben Ende im Freien
 // Gasdruck: am Schaft des stärksten Druckpfeils; der Punkt wechselt erst, wenn dieser Pfeil verblasst ist
 let druckP=L.nach['druck-7'];const staerkster=()=>{if(!druckP.an||druckP.k0<.10)for(let i=1;i<=12;i++){const p=L.nach['druck-'+i];if(p.an&&p.k0>druckP.k0||!druckP.an&&p.an&&p.s>druckP.k0)druckP=p;}return druckP;};
 // Ausgleichskegelrad, das gerade zur Kamera zeigt; wechselt erst, wenn ein anderes deutlich näher ist
 const kegelR=[1,2,3,4].map(i=>nK['Ausgleichskegelrad '+i]).filter(n=>n?.netz);for(const n of kegelR)n.netz.geometry.computeBoundingSphere();let kegelN=0;
 const kegelOrt=z=>{let best=-1,bi=0;for(let i=0;i<kegelR.length;i++){const n=kegelR[i];n.updateWorldMatrix(true,true);n1.copy(n.netz.geometry.boundingSphere.center).applyMatrix4(n.netz.matrixWorld);const d=n1.distanceTo(kern.camera.position)-(i===kegelN?.02:0);if(best<0||d<best){best=d;bi=i;z.copy(n1);}}kegelN=bi;};
 const nahDiff=()=>st.wahl>=0&&STUFEN[st.wahl].id==='diff';
 // Schilder: Name, Zahl, Ort, Farbe; r Vorzugsrichtung im Bild
 const S={
  motor:eintrag('motor',[-.3,-1],e=>{e.name=o.tKup<0?'Motorbremse':o.laeuft?'Motor':'Motor steht';e.zahl=o.laeuft?(o.tKup?nm(o.tKup):dreh(o.nMot)):'';e.farbe=o.tKup?tk():GRAU;e.p.set(.842,R.K0+.045,.045);}),
  kupplung:eintrag('kupplung',[.2,-1],e=>{e.name=o.modus==='getrennt'?'Kupplung getreten':o.schleift&&o.laeuft?'Kupplung schleift':'Kupplung';e.zahl='';e.farbe=o.modus==='getrennt'?'#f1f2f3':o.tKup?tk():GRAU;e.p.set(1.60,.513,0);}),
  kardan:eintrag('kardan',[0,-1],e=>{e.name='Kardanwelle';e.zahl=dreh(o.nEin);e.farbe=o.tKup?tk():GRAU;e.p.set(2.4,.395,0);}),
  getriebe:eintrag('getriebe',[.2,1.2],e=>{e.name=o.gang?K.GANGNAME(o.gang):'Leerlauf';e.zahl=o.gang?'Drehmoment × '+zahl(Math.abs(o.i),2):'';e.farbe=o.tKup?css(R.staerke(o.tAus),o.tKup<0):GRAU;e.p.set(o.gang?R.xGang(o.gang):3.33,.30,.09);}),
  achse:eintrag('achse',[.5,-1],e=>{e.name='Achsantrieb';e.zahl='× '+zahl(R.ACHSE,2);e.farbe=o.tKup?css(R.staerke(o.tKorb),o.tKup<0):GRAU;e.p.set(3.70,.445,.04);}),
  zug:eintrag('zug',[.9,-.4],e=>{e.name=o.tKup<0?'Rad treibt an':'Drehmoment am Rad';e.zahl=nm(o.tL);e.farbe=css(R.staerke(o.tL),o.tKup<0);e.sicht=o.tKup!==0;e.p.set(3.78,.5125,.955);}),
  aufAuto:eintrag('aufAuto',[-.7,.8],e=>{e.name=o.tKup<0?'Straße bremst Auto':'Straße schiebt Auto';e.zahl=st.wahl<0?kraftText(o.fStr):kraftText(o.fL)+' je Rad';spitze(e,'auto-l',.80);e.farbe=css(L.nach['auto-l'].s,o.tKup<0);}),
  aufStrasse:eintrag('aufStrasse',[.7,.8],e=>{e.name=o.tKup<0?'Reifen schiebt Straße':'Reifen drückt Straße';e.zahl=st.wahl<0?kraftText(o.fStr):kraftText(o.fL)+' je Rad';spitze(e,'strasse-l',.80);e.farbe=css(L.nach['strasse-l'].s,o.tKup<0);}),
  bremse:eintrag('bremse',[.7,-.9],e=>{e.name=st.wahl<0?'Bremsen, alle vier Räder':'Bremskraft hinten';e.zahl=st.wahl<0?kraftText(2*(o.bremsV+o.bremsH)):kraftText(o.bremsH)+' je Rad';spitze(e,st.wahl<0?'bremse-vl':'bremse-hl',.85);e.farbe=BREMSCSS;}),
  druck:eintrag('druck',[-.2,-1],e=>{const p=staerkster();e.name=o.tKup<0?'Unterdruck hält zurück':'Gasdruck';e.zahl=o.tKup>0?zahl(o.druck,1)+'\u00a0bar im Mittel':'';spitze(e,p.id,.45);e.sicht=o.tKup!==0&&p.k0>.05;e.farbe=tk();}),
  kolben:eintrag('kolben',[-1,.1],e=>{const p=L.nach.hub;e.name='Kolben';e.zahl='auf und ab';e.p.set(p.p[0],R.K0+.19*p.a[1],.19*p.a[2]);e.farbe=KUEHLCSS;}),
  pleuel:eintrag('pleuel',[-1,.5],e=>{const n=nM['Pleuel 7'];e.name='Pleuel';e.p.set(0,-.5*DM.pleuel,0).applyQuaternion(n.quaternion).add(n.position);e.farbe=o.tKup?tk():GRAU;}),
  zapfen:eintrag('zapfen',[.2,1],e=>{e.sicht=o.tKup!==0;e.name=o.tKup<0?'Kraft gegen die Drehung':'Kraft am Hubzapfen';e.zahl='';spitze(e,'kurbel-t',.55);e.farbe=tk();}),
  kurbel:eintrag('kurbel',[-1,.3],e=>{e.name='Kurbelwelle';e.zahl=dreh(o.nMot);e.p.set(.858,R.K0+.05,.06);e.farbe=KUEHLCSS;}),
  schwung:eintrag('schwung',[.1,-1],e=>{e.name='Schwungrad';e.zahl=dreh(o.nMot);e.p.set(1.592,R.K0+.155,.02);e.farbe=KUEHLCSS;}),
  scheiben:eintrag('scheiben',[.6,.9],e=>{e.name=o.modus==='getrennt'?'Welle hinter der Kupplung':'Kupplungswelle';e.zahl=dreh(o.nEin);e.p.set(1.755,R.K0-.02,.03);e.farbe=o.tKup?tk():KUEHLCSS;}),
  pedal:eintrag('pedal',[-.6,.4],e=>{e.name='Kupplungspedal';e.zahl=o.pedal>.02?zahl(o.pedal*100)+'\u00a0% getreten':'oben';const q=o.pedal*K.DATEN.kupplung.ALK*Math.PI/180;e.p.set(1.735-.36*Math.sin(q),.735-.36*Math.cos(q)+.02,.48);e.farbe=KUEHLCSS;}),
  lager:eintrag('lager',[.7,-.8],e=>{e.name='Ausrücklager';e.zahl=o.pedal>.13?'drückt auf die Feder':'';e.p.set(L.nach.lager.p[0]+.004,R.K0+.038,0);e.farbe=KUEHLCSS;}),
  ein:eintrag('ein',[-.4,-1],e=>{e.name='Eingangswelle';e.zahl=dreh(o.nEin);e.p.set(3.10,R.K0+.02,.01);e.farbe=o.tKup?tk():KUEHLCSS;}),
  aus:eintrag('aus',[.5,1],e=>{e.name='Ausgangswelle';e.zahl=dreh(o.nAus);e.p.set(3.545,R.AUS[0]-.012,R.AUS[1]+.02);e.farbe=o.tKup?css(R.staerke(o.tAus),o.tKup<0):KUEHLCSS;}),
  paar:eintrag('paar',[-.2,1],e=>{e.name=o.gang?'Zahnradpaar '+K.GANGNAME(o.gang):'Leerlauf';e.zahl=o.gang?'× '+zahl(Math.abs(o.i),2):'kein Rad verbunden';e.p.set(o.gang?R.xGang(o.gang):3.33,R.AUS[0]-.035,R.AUS[1]+.03);e.farbe=o.tKup?css(R.staerke(o.tAus),o.tKup<0):GRAU;}),
  zahn:eintrag('zahn',[.2,-1],e=>{e.name='Zahnkraft';e.zahl='';spitze(e,'zahn-1',.12);e.farbe=css(L.nach['zahn-1'].s,o.tKup<0);}),
  muffe:eintrag('muffe',[.2,-1],e=>{const p=L.nach.muffe;e.name='Schiebemuffe';e.zahl='schaltet';e.sicht=p.k0>.2;e.p.fromArray(p.p);e.farbe=KUEHLCSS;}),
  ritzel:eintrag('ritzel',[-.8,.7],e=>{e.name='Kegelrad';e.zahl=dreh(o.nAus);e.p.set(3.555,.33,.095);e.farbe=o.tKup?css(R.staerke(o.tAus),o.tKup<0):GRAU;}),
  teller:eintrag('teller',[.7,-.8],e=>{e.name='Tellerrad';e.zahl=dreh(o.nKorb);e.p.set(3.72,.43,.04);e.farbe=o.tKup?css(R.staerke(o.tKorb),o.tKup<0):GRAU;}),
  zahnT:eintrag('zahnT',[-.3,-1],e=>{e.name='Zahnkraft';e.zahl='';spitze(e,'zahn-teller',.12);e.farbe=css(L.nach['zahn-teller'].s,o.tKup<0);}),
  kegel:eintrag('kegel',[-1,.2],e=>{e.name='Ausgleichskegelräder';e.zahl=Math.abs(o.nL-o.nR)>.6?'gleichen aus':'laufen im Block mit';kegelOrt(e.p);e.farbe=o.tKup?css(R.staerke(o.tKorb),o.tKup<0):GRAU;}),
  links:eintrag('links',[.6,.8],e=>{e.name='Linkes Rad';e.zahl=dreh(o.nL);e.p.set(3.66,.375,nahDiff()?.36:.52);e.farbe=o.tKup?css(R.staerke(o.tL),o.tKup<0):KUEHLCSS;}),
  rechts:eintrag('rechts',[-.6,-.8],e=>{e.name='Rechtes Rad';e.zahl=dreh(o.nR);e.p.set(3.66,.375,nahDiff()?-.36:-.52);e.farbe=o.tKup?css(R.staerke(o.tR),o.tKup<0):KUEHLCSS;}),
  raddreh:eintrag('raddreh',[-.8,-.5],e=>{e.name=Math.abs(o.nL)>.5?(o.nL>0?'Rad dreht vorwärts':'Rad dreht rückwärts'):'Rad steht';e.zahl=dreh(o.nL);e.p.set(3.40,.60,.90);e.farbe=KUEHLCSS;})};
 const FOLGE={z:['motor','getriebe','aufAuto','aufStrasse','zug','kupplung','achse','kardan'],k:['kupplung','motor','getriebe','aufAuto','aufStrasse','kardan'],b:['bremse','motor','getriebe','aufAuto','aufStrasse','zug','kupplung']},reihenfolge=()=>o.modus==='getrennt'||o.schleift&&o.laeuft?FOLGE.k:o.bremsV?FOLGE.b:FOLGE.z;
 // Punkte auf dem Weg, die kein Schild verdecken soll
 const hind={n:0,p:new Float32Array(150),t:new Uint8Array(50),m:0,fest:0,s:new Float32Array(64)},HP=[[3.66,0,.955,260],[3.57,0,.90,260],[3.75,0,.90,260],[.86,.355,0],[1.0,.5,.08],[1.2,.5,.08],[1.45,.5,.05],[1.59,.355,0],[1.59,.45,.1],[1.9,.355,0],[2.2,.355,0],[2.5,.355,0],[2.8,.355,0],[3.1,.355,0],[3.3,.35,.05],[3.48,.35,.05],[3.66,.42,.03],[3.66,.345,.35],[3.66,.345,-.35],[3.66,.34,.95],[3.5,.5,.95],[3.82,.5,.95],[3.5,.18,.95],[3.82,.18,.95],[3.66,.62,.95],[3.66,.5,-.8],[3.5,.4,-.8],[3.66,.345,-.55],[3.4,.03,-.95],[3.1,.03,-.95],[3.2,.03,.95],[4.1,.03,.95],[1.1,.03,.965],[1.4,.03,.965]];
 const FEST=[...L.filter(p=>/^(zahn|strasse|auto|bremse)/.test(p.id)),...L.filter(p=>/^druck/.test(p.id))],n2=V();       // Kraftpfeile, deren Schäfte frei bleiben; die Druckpfeile (ab hind.fest) wechseln ständig und zählen nur für ihr eigenes Schild
 const zeige=[],kam=new Float32Array(16);let uhr=0;
 function beschrifte(dt){
  if(!schilder)return false;uhr+=dt;const e=kern.camera.matrixWorld.elements,schlag=neu||uhr>.12;let bewegt=schlag||Math.abs(bew.pedal)>.01||bew.muffe!==0;for(let i=0;i<16;i++){if(Math.abs(kam[i]-e[i])>1e-5)bewegt=true;kam[i]=e[i];}if(!bewegt)return false;if(schlag)uhr=0;
  zeige.length=0;if(st.zahlen){const F=st.wahl<0?reihenfolge():STUFEN[st.wahl].schilder;for(const id of F){const x=S[id];const n=x.name,q=x.zahl;x.sicht=true;x.fn(x);if(!schlag&&n){x.name=n;x.zahl=q;}if(x.sicht)zeige.push(x);}}
  kern.camera.updateMatrixWorld();hind.n=0;const w=innerWidth,h=innerHeight;for(const q of HP){n1.fromArray(q).project(kern.camera);if(n1.z<1&&Math.abs(n1.x)<1&&Math.abs(n1.y)<1){hind.p[hind.n*3]=(n1.x+1)/2*w;hind.p[hind.n*3+1]=(1-n1.y)/2*h;hind.p[hind.n*3+2]=q[3]||70;hind.t[hind.n]=Math.abs(q[2])<.6?1:0;hind.n++;}}
  hind.m=hind.fest=0;for(const p of FEST){if(p.k0<.05||hind.m>15)continue;const m=mass(p,st.wahl<0?GR.ganz:GR.nah),l=m[0]*(.42+.75*p.k0);n2.fromArray(p.a);n1.fromArray(p.p).addScaledVector(n2,-l*m[2]);n2.multiplyScalar(l).add(n1);n1.project(kern.camera);n2.project(kern.camera);if(n1.z>1||n2.z>1)continue;const j=hind.m++*4;hind.s[j]=(n1.x+1)/2*w;hind.s[j+1]=(1-n1.y)/2*h;hind.s[j+2]=(n2.x+1)/2*w;hind.s[j+3]=(1-n2.y)/2*h;if(!p.zyl)hind.fest=hind.m;}
  schilder.setze(zeige,zeige.length,kern.free(),n1,hind);return schlag;}      // true: Zahlen neu, Leiste und Karte ziehen im selben Bild mit

 // ---------- Leiste: Ganzer Weg, Schalter, eine Reihe mit allen Stationen und Zahlen
 const hoerer=new Set(),TON={kolben:'tKup',kurbel:'tKup',kupplung:'tEin',kardan:'tEin',getriebe:'tAus',achse:'tKorb',diff:'tKorb',wellen:'tL',rad:'tL',strasse:'tKorb'};
 api.leiste=el=>{
  const box=document.createElement('div');box.className='kw';box.innerHTML='<div class="kw-kopf"><button type="button" class="kw-ganz">Ganzer Weg</button><div class="kw-schalter" role="group" aria-label="Anzeige"></div></div><div class="kw-reihe" role="group" aria-label="Stationen vom Motor zur Straße"></div>';
  const ganz=box.querySelector('.kw-ganz'),sch=box.querySelector('.kw-schalter'),reihe=box.querySelector('.kw-reihe');ganz.onclick=()=>api.waehle(-1);
  const S3=[['pfeile','Pfeile'],['farben','Farben'],['zahlen','Zahlen']].map(([k,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>api[k]();sch.append(b);return[k,b];});
  const T=STUFEN.map((s,i)=>{const b=document.createElement('button');b.type='button';b.className='kw-stufe';b.dataset.id=s.id;b.innerHTML='<b></b><span></span><span></span>';b.firstChild.textContent=s.name;b.onclick=()=>api.waehle(st.wahl===i?-1:i);reihe.append(b);return{b,a:b.children[1],c:b.children[2],ta:'',tc:'',f:''};});
  reihe.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const i=T.findIndex(t=>t.b===document.activeElement);if(i<0)return;e.preventDefault();T[(i+d+T.length)%T.length].b.focus();});
  const rand=()=>{const m=(reihe.scrollLeft>4?'l':'')+(reihe.scrollLeft+reihe.clientWidth<reihe.scrollWidth-4?'r':'');if((reihe.dataset.mehr||'')!==m)reihe.dataset.mehr=m;};reihe.addEventListener('scroll',rand,{passive:true});const ro=new ResizeObserver(rand);ro.observe(reihe);
  let alt=-1;const marke=()=>{ganz.setAttribute('aria-pressed',st.wahl<0);for(const[k,b]of S3)b.setAttribute('aria-pressed',st[k]);T.forEach((t,i)=>t.b.setAttribute('aria-pressed',i===st.wahl));if(st.wahl!==alt){alt=st.wahl;const b=alt<0?ganz:T[alt].b;let c=alt<0?reihe:b.parentElement;while(c&&c!==document.body&&(c.scrollWidth<=c.clientWidth+1||getComputedStyle(c).overflowX==='visible'))c=c.parentElement;if(c&&c!==document.body){if(alt<0)c.scrollLeft=0;else{const R=c.getBoundingClientRect(),q=b.getBoundingClientRect();if(q.left<R.left+34)c.scrollLeft-=R.left+34-q.left;else if(q.right>R.right-34)c.scrollLeft+=q.right-R.right+34;}}}rand();};
  leisteBau={marke,zahlen(){if(box.classList.contains('schub')!==(o.tKup<0))box.classList.toggle('schub',o.tKup<0);T.forEach((t,i)=>{const id=STUFEN[i].id,[a,c]=zahlenFuer(id,o),f=o.tKup?css(R.staerke(o[TON[id]]),o.tKup<0):'';if(t.ta!==a)t.a.textContent=t.ta=a;if(t.tc!==c)t.c.textContent=t.tc=c;if(t.f!==f){t.f=f;t.b.style.setProperty('--f',f||'#4a4e54');}});}};
  el.append(box);marke();leisteBau.zahlen();return{aktualisiere:leisteBau.zahlen,weg(){ro.disconnect();box.remove();leisteBau=null;}};};
 api.karte=el=>{
  const box=document.createElement('div');box.className='kw-karte';box.innerHTML='<span class="kw-marke" hidden></span><h2></h2><p class="kw-satz"></p><p class="kw-wert" aria-live="off"></p><details><summary>Farben und Pfeile</summary><div class="kw-legende"></div><p class="kw-klein"></p></details>';
  const[mk,h,p,w]=box.children,leg=box.querySelector('.kw-legende');for(const[f,t]of[['linear-gradient(90deg,#ffb233,#ff731a,#e61713)','Kraft vom Motor: Bernstein wenig, Rot viel Drehmoment'],['linear-gradient(90deg,#6bc7ff,#3380ff,#3d45f2)','Motorbremse: Kraft läuft rückwärts'],['#c07cff','Bremskraft'],['#cfe9f8','Bewegung: flaches Band, Tempo wie die Welle']]){const i=document.createElement('i'),s=document.createElement('span');i.style.background=f;s.textContent=t;leg.append(i,s);}
  box.querySelector('.kw-klein').textContent=VEREINFACHT;let a='',b='',c='',d='';
  const neuK=()=>{const s=st.wahl<0?GANZ:STUFEN[st.wahl],t=s.titel||'Vom Kolben zur Straße',x=satz(s.id,o),y=leistung(s.id,o),m=o.bremsV?'Bremse':o.tKup<0?'Motorbremse':o.gang===-1&&o.tKup?'Rückwärtsgang':'';if(a!==t)h.textContent=a=t;if(b!==x)p.textContent=b=x;if(c!==y){w.textContent=c=y;w.hidden=!y;}if(d!==m){mk.textContent=d=m;mk.hidden=!m;mk.classList.toggle('bremse',m==='Bremse');}};
  karteBau={neu:neuK};el.append(box);neuK();box.querySelector('details').addEventListener('toggle',()=>{if(st.an)kern.settle?.();});      // Legende auf oder zu: Kamera passt sich der neuen freien Fläche an
  return{aktualisiere:neuK,weg(){box.remove();karteBau=null;}};};
 /** Taste im Bild: Esc zeigt den ganzen Weg, Bild auf/ab wechselt die Station */
 api.taste=e=>{const d={PageDown:1,PageUp:-1}[e.key];if(e.key==='Escape'&&st.wahl>=0){api.waehle(-1);return true;}if(!d)return false;e.preventDefault();const n=st.wahl+d;api.waehle(n<-1?STUFEN.length-1:n>=STUFEN.length?-1:n);return true;};
 const ZU=[[/^kolben/,'kolben'],[/^(pleuel|kurbel)/,'kurbel'],[/^(schwung|scheiben)/,'kupplung'],[/^kardan/,'kardan'],[/^(ein|aus|gang|muffe)/,'getriebe'],[/^teller/,'achse'],[/^(diff|achs)/,'diff'],[/^welle/,'wellen'],[/^felge/,'rad'],[/^reifen/,'strasse']];
 /** Antippen im Bild: Station des getroffenen Teils */
 api.tipp=ray=>{const M=[];gruppe.traverse(x=>{if(x.isMesh&&x.visible&&x.userData.zone&&x.userData.zone!=='ruhe')M.push(x);});for(const x of M)if(x.isInstancedMesh)x.computeBoundingSphere();const t=ray.intersectObjects(M,false)[0];if(!t)return;const z=ZU.find(q=>q[0].test(t.object.userData.zone));if(z)api.waehle(STUFEN.findIndex(s=>s.id===z[1]));};
 /** fn(i) bei jedem Wechsel der Station, -1 = ganzer Weg */
 api.hoer=f=>{hoerer.add(f);return()=>hoerer.delete(f);};
 await blatt;schilder=new Schilder(kern);
 return api;
}
