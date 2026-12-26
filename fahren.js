// Bereich Fahren: im Cockpit sitzen, alles bedienen, Motor starten und das Auto wie auf einem Prüfstand laufen lassen.
// Aufteilung: antrieb.js Fahrmodell, bord.js Zustand und Handlungen, kennung.js was jedes Teil bewirkt, griff.js Greifen im Bild, hand.js Zeiger und Tasten,
// ansicht.js Kameras, motorregung.js Motor in seinen Lagern, licht.js Leuchten, luft.js Düsen, anzeige.js Displays, spiegel.js Spiegelbilder, bild.js Radbild, roentgen.js Antriebsstrang, pult.js Leiste.
import {$,say,calm,app} from './app.js';
import {neuerAntrieb,takt as fahre,kmh,drehzahl,ackermann,gangname} from './fahren/antrieb.js';
import {neuerBord} from './fahren/bord.js';
import {griff,ende,uhrsinn} from './fahren/kennung.js';
import {ansichten,SICHTEN} from './fahren/ansicht.js';
import {greifer} from './fahren/griff.js';
import {deckel} from './fahren/deckel.js';
import {leuchten} from './fahren/licht.js';
import {luftstrom} from './fahren/luft.js';
import {anzeigen} from './fahren/anzeige.js';
import {radbild} from './fahren/bild.js';
import {spiegelbilder} from './fahren/spiegel.js';
import {pult} from './fahren/pult.js';
import {hand} from './fahren/hand.js';
import {riementrieb} from './riemen.js';
import {motorregung} from './fahren/motorregung.js';
import {bildtempo} from './antrieb-kern.js';
import {sachte,waerme} from './fluss.js';
const nb='\u00a0';
const stil=()=>new Promise(k=>{if($('fa-stil'))return k();const l=document.createElement('link');l.id='fa-stil';l.rel='stylesheet';l.href='fahren/fahren.css';l.onload=l.onerror=k;document.head.append(l);});
export async function start(kern){
 await stil();kern.riemen??=riementrieb(kern);const {THREE,haken,parts,scene}=kern,F=kern.funktion,canvas=$('view');kern.state.t=0;kern.layout();kern.car.updateMatrixWorld(true);
 const A=neuerAntrieb(),bord=neuerBord(A);
 for(const t of F.teile.get('ablagefach')||[])if(t.x.a[2]*(t.x.bis-t.x.von)<0)t.x.a=t.x.a.map(v=>-v);      // im Modell dreht der Deckel nach unten in die Konsole; er wird angehoben (Scharnier vorn)
 // ---------- Alles, was sich anfassen lässt: Funktionsteile und Gruppen aus dem Modell
 const liste=[],H=new THREE.Matrix4(),B=new THREE.Box3(),B1=new THREE.Box3(),V=new THREE.Vector3();
 const seitlich=(g,links)=>{const x={...g,p:[...g.p],a:[...g.a]};if(links){x.p[2]*=-1;if(x.art==='schieben')x.a[2]*=-1;else x.a=[-x.a[0],-x.a[1],x.a[2]];}return x;};      // Gruppen stehen für rechts und gelten gespiegelt links
 const lage=(node,x)=>{const P=new THREE.Vector3(),X=new THREE.Vector3();return{x,get dreh(){return P.fromArray(x.p).applyMatrix4(node.matrixWorld);},get achse(){return X.fromArray(x.a).transformDirection(node.matrixWorld);}};};
 function eintrag(id,ziel,seite,bauteil,node,x,netze,gross,quer=null){B.makeEmpty();for(const m of netze){let n=m;while(n&&n!==node&&!F.fnOf.has(n))n=n.parent;m.geometry.boundingBox||m.geometry.computeBoundingBox();H.copy((n||node).matrixWorld).invert().multiply(m.matrixWorld);B.union(B1.copy(m.geometry.boundingBox).applyMatrix4(H));}
  const mitte=B.isEmpty()?[...x.p]:B.getCenter(V).toArray(),e=Object.assign(lage(node,x),{id,ziel,seite,bauteil,node,netze,gross,mitte,w:0,mitteWelt:v=>v.fromArray(mitte).applyMatrix4(node.matrixWorld),nabe:v=>v.fromArray(x.p).applyMatrix4(node.matrixWorld)});
  if(quer)e.quer=Object.assign(lage(node,quer.x),{id:quer.id});e.voll=ende(x);e.weit=!B.isEmpty()&&B.getSize(V).length()>.24;const g=e.griff=griff(bord,e);e.lr=g.lr;e.bedienbar=netze.length>0&&!g.leer&&!!(g.tippe||g.ziehbar||g.druck||g.halte||g.wippe||g.stick);liste.push(e);return e;}
 const GR=F.gruppen,GROSS=/^(tuer|haube|heck|lenkung|rad_)/,vergeben=new Set(),bund=new Map();
 for(const[id,L]of F.teile)for(const t of L){const k=[id,t.seite,t.part?.name].join('|');if(!bund.has(k))bund.set(k,[]);bund.get(k).push(t);}      // mehrere Stücke mit einer Kennung (Lamellen einer Düse) gehören zusammen
 for(const L of bund.values()){const t=L.find(q=>q.x.griff)||L[0],id=t.x.fn,links=t.seite==='links',N=[];for(const q of L)q.node.traverse(m=>{if(m.isMesh&&m.userData.mat)N.push(m);});
  const g=t.x.art==='fest'&&GR.has(t.x.gruppe)?t.x.gruppe:null,x=g?{...seitlich(GR.get(g),links&&GR.get(g).seite),n:t.x.n,tut:/Gruppe/.test(t.x.tut)?GR.get(g).tut:t.x.tut||GR.get(g).tut}:t.x,qn=t.x.quer||id+'_hoch',q=GR.has(qn)?{id:qn,x:seitlich(GR.get(qn),links&&GR.get(qn).seite)}:null;if(g)vergeben.add(g+'/'+(GR.get(g).seite?t.seite:''));
  eintrag(id,g||id,t.seite,t.part?.name||'',t.node,x,N,false,q).t=t;}
 for(const[id,g]of GR)for(const seite of g.seite?['rechts','links']:['']){if(vergeben.has(id+'/'+seite))continue;const N=[];let node=null;for(const[n,L]of F.dabei)if(L.some(d=>d.id===id&&(!seite||d.seite===seite))){node??=n;n.traverse(m=>{if(m.isMesh&&m.userData.mat)N.push(m);});}
  eintrag(id,id,seite,'',node||kern.car,seitlich(g,seite==='links'),N,GROSS.test(id));}
 if(GR.get('tuer')?.scheibe)bord.scheibe=GR.get('tuer').scheibe;
 for(const e of liste)if(e.bedienbar&&e.x.taster&&!e.griff.ziehbar)e.umher=liste.find(q=>q!==e&&(q.griff.drehknopf||q.griff.stick)&&q.bedienbar&&Math.hypot(...q.mitte.map((v,i)=>v-e.mitte[i]))<.016)||null;      // Taste sitzt mitten in einem Knopf
 const E=(re,s='')=>liste.find(e=>re.test(e.id)&&(!s||e.lr===s||!e.seite)),alle=re=>liste.filter(e=>re.test(e.id));
 const stelle=(e,v)=>{if(e.w===v)return;e.w=v;kern.stelle(e.ziel,v,e.seite);};
 // ---------- Teile, die der Fahrzustand bewegt
 const lenkrad=E(/^lenkrad$/),hebel=E(/^schalthebel$/)||E(/schalthebel/),nadeln=alle(/^(nadel|zeiger|uhr_)/),wischer=alle(/^wischer/),lenkung=alle(/^lenkung/),radV=alle(/^rad_vorn/),radH=alle(/^rad_hinten/),glas=alle(/^spiegelglas$/),dreher=alle(/^(luefter|riemen|kardan)/);
 const eigene=liste.filter(e=>!e.griff.fremd&&!e.griff.leer&&e.x.art!=='fest'),gross=Math.min(38,...lenkung.map(e=>Math.max(Math.abs(e.x.von),Math.abs(e.x.bis))||38)),AW=[0,0],HB=[0,0];let luefter=0;
 const GASSE=['R',1,3,5],stufe=(P,v)=>{let i=1;while(i<P.length-1&&v>P[i][0])i++;const[a,b]=P[i-1],[c,d]=P[i];return b+(d-b)*Math.min(1,Math.max(0,(v-a)/(c-a)));};      // Skala: [Wert, Grad]
 const uhr=i=>{const d=new Date(),m=d.getMinutes();return/stunde/.test(i)?(d.getHours()%12*60+m)/720:m/60;};
 const zeiger=e=>{const x=e.x,P=x.skala?.punkte,i=e.id;if(/^uhr_/.test(i))return((uhr(i)*360-(x.gebaut_bei||0))%360+360)%360;if(!P)return anteil(e)*e.voll;const a=anteil(e);return stufe(P,/km/.test(x.skala.einheit)?a*320:/min/.test(x.skala.einheit)?a*8000:a*P.at(-1)[0]);};
 const anteil=e=>{const i=e.id;return/tacho|geschw/.test(i)?kmh(A)/320:/dreh/.test(i)?drehzahl(A)/8000:/tank/.test(i)?(bord.s.zuendung===2?bord.tank/80:0):/wasser|temp/.test(i)?(bord.s.zuendung===2?.12+A.warm*.40:0):/oel/.test(i)?(A.z.laeuft?.5:0):0;};
 bord.messwert=id=>/tacho|geschw/.test(id)?Math.round(kmh(A))+nb+'km/h':/dreh/.test(id)?Math.round(drehzahl(A)/10)*10+nb+'U/min':/tank/.test(id)?'etwa '+Math.round(bord.tank)+nb+'Liter':/wasser|temp/.test(id)?(A.warm>.9?'Betriebstemperatur':'wird warm'):'';
 for(const e of glas)if(e.t&&!e.quer)e.t.a2=Math.abs(e.x.a[1])>.7?[0,0,1]:[0,1,0];
 function bewege(dt){
  for(const e of eigene){const z=e.griff.soll()||0;if(e.w===z)continue;const k=calm?1:1-Math.exp(-e.griff.tempo*dt),v=k<1&&e.w===e.w?e.w+(z-e.w)*k:z;stelle(e,Math.abs(z-v)<Math.abs(e.voll||1)*.002?z:v);}
  if(lenkrad)stelle(lenkrad,A.lenk*Math.min(540,Math.abs(lenkrad.voll)||540)*uhrsinn(lenkrad.x));
  ackermann(A.lenk,gross,AW);for(const e of lenkung)stelle(e,(e.seite==='links'?AW[0]:-AW[1])*Math.sign(F.gruppen.get(e.id).a[1]||1));
  for(const e of radV)stelle(e,(e.seite==='links'?A.radVL:A.radVR)%360*Math.sign(e.x.a[2]||1));for(const e of radH)stelle(e,A.z.wRad[e.seite==='links'?0:1]%360*Math.sign(e.x.a[2]||1));
  if(hebel){const h=bord.hebelhand||A.hebel,K=hebel.x.gassen;if(h[0]!==HB[0]||h[1]!==HB[1]){HB[0]=h[0];HB[1]=h[1];const i=Math.min(2,Math.max(0,Math.floor(2-h[0]))),f=2-h[0]-i;stelle(hebel,h[1]*(K?K[1][1]:hebel.voll||9));if(hebel.quer)kern.stelle(hebel.quer.id,K?K[GASSE[i]][0]*(1-f)+K[GASSE[i+1]][0]*f:0);}}
  // Tank und Wasser ändern sich im Stand nur ganz langsam (Abkühlen). Ihre Zeiger folgen darum erst ab einem Grad: Sonst käme das Ruhebild (bild.js) nie zu Ende und das Auto bliebe im Abschnitt Bedienen pixelig
  for(const e of nadeln){const z=zeiger(e),d=Math.abs(z-e.w),traege=/tank|wasser/.test(e.id);if(traege&&!e.folgt&&d<1)continue;e.folgt=d>=.05&&!calm;stelle(e,e.folgt?e.w+(z-e.w)*(1-Math.exp(-dt*(traege?2.2:14))):z);}
  const p=bord.wisch;for(const e of wischer)stelle(e,p?e.voll*(1-Math.cos(2*Math.PI*p))/2:0);
  for(const e of glas){const q=e.griff.lr,m=Math.min(9,Math.abs(e.voll)||8),a=Math.abs(e.x.a[1])>.7,x=-bord.ist['spx_'+q]*m*.8,y=-bord.ist['spy_'+q]*m*.6;stelle(e,a?x*Math.sign(e.x.a[1]):y*Math.sign(e.x.a[2]||1));if(e.quer)kern.stelle(e.quer.id,a?y*Math.sign(e.quer.x.a[2]||1):x*Math.sign(e.quer.x.a[1]||1),e.seite);else kern.stelle(e.id+'~',a?y:x,e.seite);}
  if(dreher.length&&A.z.laeuft&&(A.warm>.93||bord.s.ac&&bord.s.geblaese)){luefter=(luefter+dt*900)%360;for(const e of dreher)stelle(e,/luefter/.test(e.id)?luefter:A.z.phi%360);}
 }
 // ---------- Ansicht, Leuchten, Luft, Displays
 const sichten=ansichten(kern,bord),klappen=deckel(kern,liste),G=greifer(kern,liste,{canvas,deckel:klappen}),licht=leuchten(kern,liste,bord),luft=luftstrom(kern,liste,bord),display=anzeigen(kern,liste,bord),bild=radbild(kern,bord),spiegel=spiegelbilder(kern,liste,bord);
 // Eingeschlagene Räder kommen aus dem Radhaus ins Licht: die eingebackene Verschattung lässt mit dem Lenkwinkel nach
 const licht_={value:0},radstoff=new Map();for(const p of parts)if(/^(Reifen vorn|Felge vorn|Bremsscheibe vorn|Bremssattel vorn)$/.test(p.name))for(const m of p.meshes){const a=m.userData.mat;if(!radstoff.has(a)){const q=kern.hook(a.clone(),a.userData.kind),o=q.onBeforeCompile;q.userData={...a.userData};q.onBeforeCompile=s=>{o(s);s.uniforms.uOpen=licht_;};radstoff.set(a,q);}}
 const raeder=an=>{for(const p of parts)for(const m of p.meshes)if(/vorn$/.test(p.name))for(const[a,q]of radstoff)if(m.userData.mat===(an?a:q)){if(m.material===m.userData.mat)m.material=an?q:a;m.userData.mat=an?q:a;break;}};
 // Umbauten (umbau.js): neue Farben in die abgeleiteten Fassungen übernehmen, neue Netze anfassbar machen, neue Leuchten anmelden
 haken.stoff?.push(b=>{const q=radstoff.get(b),h=hellCache.get(b);if(q)kern.gleiche(q,b);for(const k in h)kern.gleiche(h[k],b);});
 haken.umbau?.push(L=>{nurbild=false;licht.dazu(L);for(const{p,netze}of L){const i=liste.findIndex(e=>e.gross&&e.bedienbar&&e.netze.some(m=>m.userData.part===p));for(const m of netze)G.dazu(m,i+1);}});
 const regung=kern.regung=motorregung(kern);haken.layout.push(()=>aktiv?regung?.nach():regung?.aus());let innen=false,aktiv=false,roent=null,haubeVor=0,liefVor=false,langsam=true,sicht='';
 const NURBILD=new Set();for(const p of parts)if(/^(Felge vorn|Reifen vorn|Bremsscheibe vorn|Bremssattel vorn|Frontschürze|Frontsplitter|Radhausschalen|Radaufhängung vorn|Kühlergrill|Lufteinlass-Gitter|Scheinwerfer|Seitenschweller|Seitenkieme mit Zierstab)$/.test(p.name))NURBILD.add(p);
 const COCKPIT=/^(Dach|Motorhaube|Kotflügel vorn|Tür|Außenspiegel|Fensterzierleiste|Frontscheibe|Heckscheibe|Seitenscheiben|Scheibenwischer|Windlauf und Wischer|Rohkarosserie|Seitenwand hinten|Heckdeckel)$/,HAUBE=/^(Motorraumverkleidung|Behälter und Leitungen|V12-Motor|Ansauganlage|Domstrebe|Abgaskrümmer)$/,KOFFER=/^(Kofferraumwanne)$/;
 const RKLAR=/^(Felge|Reifen|Bremsscheibe|Bremssattel|Radaufhängung|Antriebswellen|Lenkrad|Kühler$|Lenkung)/,RGEIST=/^(Sitze vorn|Armaturenbrett|Abgasanlage|Kraftstofftank|VH-Aluminiumchassis|Hilfsrahmen|Scheinwerfer|Rückleuchte)/;
 const haube=()=>bord.ist.haube>.003||bord.s.haube>0,heck=()=>bord.ist.heck>.003||bord.s.heck>0;let merk='';
 function zeigt(p){
  if(innen)return p.g==='I'&&!KOFFER.test(p.name)||COCKPIT.test(p.name)||(haube()&&HAUBE.test(p.name))?'normal':NURBILD.has(p)&&p.side!=='rechts'?'normal':'aus';
  if(sicht==='roentgen'&&roent)return RKLAR.test(p.name)?'normal':RGEIST.test(p.name)||p.g==='K'&&!/scheibe|Fensterzier|Kennzeichen|Gitter|grill/i.test(p.name)?'geist':'aus';
  if(!haube()&&/^(Motorraumverkleidung|Behälter und Leitungen|Ansauganlage|Domstrebe)$/.test(p.name)||!heck()&&KOFFER.test(p.name)||/^(Torque Tube mit Kardanwelle|Kraftstofftank)$/.test(p.name))return'aus';return'normal';
 }
 const eigenhell=!!kern.shared.uAuf&&parts.some(p=>p.meshes.some(m=>m.geometry.attributes._aof));      // Das Modell bringt für offene Türen und Hauben eigene Helligkeitswerte mit, dann genügt eine kleine Aufhellung
 let nurbild=false;
 function ebenen(){const v=innen;if(v!==nurbild){nurbild=v;for(const p of NURBILD)for(const m of p.meshes)v?m.layers.disable(0):m.layers.enable(0);bild.einrichten(v);}const klar=sicht==='roentgen';for(const p of parts)for(const m of p.meshes)if(m.userData.eb2??=m.layers.isEnabled(2))(klar&&m.material===kern.ghost)||(v&&NURBILD.has(p))?m.layers.disable(2):m.layers.enable(2);licht.anwenden();spiegel.anwenden();hebe(true);}
 // ---------- Hervorheben und Schild mit Namen und Wirkung
 const schild=document.createElement('div'),sb=document.createElement('b'),ss=document.createElement('span'),sd=document.createElement('div'),hellCache=new Map();schild.id='fa-tipp';schild.hidden=true;schild.setAttribute('role','status');schild.append(sb,ss,sd);let gezeigt=null,schildUhr=0,sx=0,sy=0,sf=false;
 const hell=(m,g)=>{const k=g?'g':'t';let c=hellCache.get(m);if(!c)hellCache.set(m,c={});if(!c[k]){const o=m.clone();o.userData.uLicht=m.userData.uLicht;const n=kern.hook(o,m.userData.kind);n.userData={...m.userData};if(n.emissive){n.emissive=new THREE.Color(1,.93,.84);n.emissiveMap=null;n.emissiveIntensity=g?.010:.045;}c[k]=n;}return c[k];};
 let leuchtet=[];
 function hebe(neu=false){const e=gezeigt;if(leuchtet.length&&(neu||leuchtet.e!==e)){if(!neu)for(const m of leuchtet)if(m.material!==kern.ghost)m.material=licht.stoff(m)||m.userData.mat;leuchtet=[];leuchtet.e=null;}
  if(e&&leuchtet.e!==e){leuchtet=e.netze.filter(m=>m.userData.griff===liste.indexOf(e)+1&&m.material!==kern.ghost&&!m.material.emissiveMap&&!licht.stoff(m)&&!spiegel.ist(m)&&m.userData.mat.userData.kind!=='glass');leuchtet.e=e;for(const m of leuchtet)m.material=hell(m.userData.mat,e.gross||e.weit);}}
 function texte(){if(!gezeigt)return;const g=gezeigt.griff,w=g.wirkung,t=g.status();if(sb.textContent!==g.name)sb.textContent=g.name;if(ss.textContent!==t)ss.textContent=t;if(sd.textContent!==w)sd.textContent=w;}
 function zeige(e,x=0,y=0,finger=false,dauer=0){if(e!==gezeigt){gezeigt=e;hebe();kern.wake();}schildUhr=dauer;schild.hidden=!e;if(!e)return;texte();sx=x;sy=y;sf=finger;platz();}
 function platz(){const w=schild.offsetWidth,h=schild.offsetHeight,x=sf?sx-w/2:sx+18,y=sf?sy-h-54:sy+20,X=Math.max(12,Math.min(innerWidth-w-12,x)),Y=y+h>innerHeight-12?sy-h-14:y<8?Math.min(sy+60,innerHeight-h-12):y;schild.style.transform=`translate(${Math.round(X)}px,${Math.round(Y)}px)`;}
 const druecke=re=>{const e=liste.find(q=>!q.gross&&q.x.taster&&re.test(q.id));if(e)bord.pulse(e.id+e.griff.lr);};
 // ---------- Sichten
 async function gehe(n,sofort=false){
  if(n===sicht)return n==='cockpit'?(sichten.gerade(),undefined):(sichten.unberuehrt=true,sichten.gehe(n,sofort));
  if(n==='roentgen'&&!roent){say('Antriebsstrang wird geladen');try{const m=await import('./fahren/roentgen.js');roent=await m.roentgen(kern);lupeWert=m.LUPE;say('');}catch(e){console.error(e);say('Der Antriebsstrang konnte nicht geladen werden. Bitte die Verbindung prüfen.');setTimeout(()=>say(''),4000);return;}if(!aktiv)return;}
  const vor=sicht;sicht=n;zeige(null);bord.sitzt=n==='cockpit';if(bord.sitzt&&bord.s.klapp_l){bord.set('klapp_l',0);if(sofort)bord.ist.klapp_l=0;}      // wer sich hineinsetzt, braucht die Lehne
  sichten.unberuehrt=true;const nach=()=>{innen=sicht==='cockpit'&&sichten.sicht==='cockpit';document.body.classList.toggle('fa-innen',innen);roent?.sichtbar(sicht==='roentgen');kern.apply();};
  if(n==='cockpit'){document.body.classList.add('fa-innen');roent?.sichtbar(false);kern.apply();sichten.gehe(n,sofort,nach);}else{innen=false;nach();sichten.gehe(n,sofort);}
  setzeLupe();bord.version++;
 }
 // Zeitlupe nur im Röntgenbild: die Räder laufen dort genauso langsam wie die Zahnräder
 let lupeWert=1/14,zeitlupe=false;const setzeLupe=()=>{zeitlupe=sicht==='roentgen'&&langsam;};
 const P=pult(bord,{sicht:()=>sicht,gehe,druecke,bild:v=>{if(v==null)return bild.an;bild.an=v;bord.version++;},zeitlupe:v=>{if(v==null)return langsam;langsam=v;setzeLupe();bord.version++;}});
 const Ha=hand(kern,bord,G,liste,sichten,{canvas,zeige,hilfe:P.hilfe,weiter(){const L=Object.keys(SICHTEN);gehe(L[(L.indexOf(sicht)+1)%L.length]);}});
 // Erst wenn wirklich gedreht oder gezoomt wurde, bleibt die Kamera stehen; ein bloßes Antippen zählt nicht
 const stand0=new THREE.Vector3();kern.controls.addEventListener('start',()=>stand0.copy(kern.camera.position));const zug=[0,0,0,0];canvas.addEventListener('pointerdown',e=>{zug[0]=zug[2]=e.clientX;zug[1]=zug[3]=e.clientY;},true);canvas.addEventListener('pointermove',e=>{zug[2]=e.clientX;zug[3]=e.clientY;},true);canvas.addEventListener('wheel',()=>{zug[0]=1e9;},{capture:true,passive:true});
 kern.controls.addEventListener('end',()=>{if(Math.hypot(zug[2]-zug[0],zug[3]-zug[1])<6)return;setTimeout(()=>{if(aktiv&&stand0.distanceTo(kern.camera.position)>.004)sichten.unberuehrt=false;},60);});      // der eigene Kameraflug zählt nicht als Eingriff
 // Haube offen und Motor läuft: der Blick fährt vor den Motorraum. Wer schon selbst gedreht hat, behält beim Starten seinen Blick; im Cockpit bleibt man sitzen
 function blickMotor(){const h=bord.s.haube>.5,l=A.z.laeuft,auf=h&&!haubeVor,an_=l&&!liefVor;haubeVor=h;liefVor=l;if(!app.tief||!sicht||sicht==='cockpit'||sicht==='roentgen')return;
  if(h&&l&&(auf||an_&&sichten.unberuehrt)&&!sichten.motorraum){if(sicht!=='aussen'){sicht='aussen';bord.version++;}sichten.unberuehrt=true;sichten.zumMotor(true);}else if(!h&&sichten.motorraum)sichten.zumMotor(false);}
 // ---------- Takt
 let ruhig=0;
 haken.takt.push(dt=>{
  if(!aktiv){regung?.aus();klappen.takt(false);return false;}licht_.value=Math.max(kern.shared.uOpen.value,Math.min(1,Math.abs(A.lenk)*1.2)*.55);Ha.takt(dt);const vz=A.z.v,vm=A.z.oM,alt=A.lenk;A.anschlag=kern.umbau?.einschlag??1;fahre(A,dt);bord.takt(dt);
  if(zeitlupe){const g=dt*(1-lupeWert)*180/Math.PI,kr=A.lenk*1.587/2/5.2,kh=A.lenk*.0984;A.radVL-=A.z.v/.33975*g*(1+kr);A.radVR-=A.z.v/.33975*g*(1-kr);A.z.wRad[0]-=A.z.v/.3425*g*(1+kh);A.z.wRad[1]-=A.z.v/.3425*g*(1-kh);}
  bewege(dt);klappen.takt(sicht!=='roentgen');P.takt(dt);const key=(haube()?1:0)+(heck()?2:0)+'';if(key!==merk){merk=key;kern.apply();}
  let neu=sichten.takt(dt);neu=licht.takt(dt,innen)||neu;neu=luft.takt(dt,innen,$('fa-klima')&&!$('fa-klima').hidden)||neu;neu=display.takt(dt)||neu;neu=bild.takt(dt,innen&&!sichten.fliegt)||neu;neu=spiegel.takt(dt,innen,sichten.fliegt)||neu;
  if(roent?.wurzel.visible){roent.pose(A,dt*(zeitlupe?lupeWert:1));neu=neu||A.z.oM>.1||A.z.v!==0||ruhig>0;}
  if(kern.riemen&&haube()&&!innen&&A.z.oM>.1)neu=kern.riemen.dreh(bildtempo(drehzahl(A))*dt)||neu;
  if(regung)neu=regung.takt(dt,haube()&&!innen&&sicht!=='roentgen',drehzahl(A),A.z.gang&&A.z.laeuft&&A.kupplung<.4?A.gas:0)||neu;
  blickMotor();
  if(gezeigt){texte();if(schildUhr>0&&(schildUhr-=dt)<=0)zeige(null);}
  const regt=vz!==A.z.v||vm!==A.z.oM&&!innen||alt!==A.lenk;ruhig=regt||neu?6:Math.max(0,ruhig-1);return neu||ruhig>0;
 });
 haken.apply.push(()=>{if(aktiv)ebenen();});haken.bild.push(()=>{if(aktiv)bild.male();});
 sachte(()=>waerme(kern,[...display.L.flatMap(l=>l.netze.map(m=>[m,m.userData.neu])),...licht.L.flatMap(l=>l.netze.map(n=>[n.m,n.q]))],true));      // Anzeigen und Leuchten vorab zeichenfertig
 window.dbs.fahren={A,bord,liste,sichten,licht,luft,display,bild,spiegel,gehe,G,Ha,zeige,get innen(){return innen;},get sicht(){return sicht;},get gezeigt(){return gezeigt;}};
 return{
  get offen(){return innen||sicht==='cockpit'?.42:sicht==='roentgen'&&roent?.75:Math.max(bord.ist.haube,bord.ist.heck,bord.ist.tuer_l,bord.ist.tuer_r)*(eigenhell?.08:.35);},
  zeigt,tipp(){},taste:()=>true,
  an(ziel){const erst=!aktiv;aktiv=true;if(erst){kern.frei();document.body.append(schild);display.an();raeder(true);P.an();Ha.an();if(!bord.s.zuendung)bord.set('zuendung',2);sicht='';for(const e of liste)e.w=NaN;HB[0]=NaN;bewege(1);}
   const n=typeof ziel==='string'?ziel:ziel?.sicht||ziel?.ansicht;gehe(SICHTEN[n]?n:'cockpit',calm);},
  aus(){aktiv=false;Ha.aus();P.aus();schild.remove();zeige(null);innen=false;sicht='';bord.sitzt=false;document.body.classList.remove('fa-innen');roent?.sichtbar(false);licht.aus();luft.aus();display.aus();raeder(false);spiegel.aus();ebenen();bild.einrichten(false);sichten.aus();F.ruhe();kern.layout();Object.assign(A.wunsch,{gas:0,bremse:0,kupplung:0});if(A.z.v){A.z={...A.z,v:0};}},
  passt(){sichten.passt();return true;}
 };
}
