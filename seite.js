// Seite: übersetzt die Scrollposition in Bild und Kamera. Welche Stelle gezeigt wird und wie eine Seite umblättert, sagt rollen.js.
// Aufbau: laden.js Dateien, viewer.js Bühne, rollen.js Scrollgefühl, fahrt.js Kamerakurve, bedienen.js Tasten am Auto, einzelteile.js Teileliste.
// Bereiche technik.js, fahren.js, kraftweg.js und antrieb.js kommen erst kurz vor ihrem Abschnitt dazu.
import * as B from './viewer.js';
import {buehne,weg,state,parts,kern,canvas,anteil,wake,layout,apply,setT,ease} from './viewer.js';
import {aufnahme,behalte,kurve,stelle,jetzt,mische,nahe,winkel,kasten} from './fahrt.js';
import {einzelteile} from './einzelteile.js';
import {bedienen} from './bedienen.js';
import {werkstatt} from './werkstatt.js';
import {datei} from './laden.js';
import {sachte,eile,ruhe as scrollpause} from './fluss.js';
import {$,app,calm,say,sichthoehe,messeBild} from './app.js';
import {rollen} from './rollen.js';

const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,rampe=(x,a,b)=>ease(klemm((x-a)/(b-a))),nb='\u00a0';
const quer=matchMedia('(max-height:480px)'),hoch=matchMedia('(max-width:760px) and (min-height:481px)');
const AB=[...document.querySelectorAll('main>section')].map(el=>({id:el.id,el,tafel:el.querySelector('.tafel'),saetze:[...el.querySelectorAll('.satz')],y:0,h:0,A:null})),NR=Object.fromEntries(AB.map((a,i)=>[a.id,i]));
const MOTOR=new Set(['V12-Motor','Ansauganlage','Abgaskrümmer']),ACHSE=new Set(['Transaxle-Getriebe','Antriebswellen']),ROHR=new Set(['Torque Tube mit Kardanwelle']);
// Bei geschlossenem Auto ist davon nichts zu sehen: nicht zeichnen
const VERDECKT=new Set(['V12-Motor','Motorraumverkleidung','Behälter und Leitungen','Ansauganlage','Domstrebe','Kofferraumwanne','Torque Tube mit Kardanwelle','Kraftstofftank']);
let V=0,W=0,H=0,teile=null,tasten=null,ws=null,bereit=false;

// ---------- Maße: Abschnitte, freie Flächen neben den Tafeln
const leisteMass=()=>+document.body.dataset.leiste||0,oben=()=>quer.matches?0:leisteMass(),rechts=()=>quer.matches?leisteMass():0;      // Leiste der Rundfahrt (fuehrung.js): am Rechner oben, am Handy quer rechts, sonst 0
function flaeche(a){
 const t=a.tafel,w=t.offsetWidth,satz=a.saetze.length?Math.max(...a.saetze.map(s=>s.offsetHeight)):0,h=satz||t.offsetHeight,rand=t.offsetLeft,breit=a.id==='start'||a.id==='drehung'||a.id==='explosion';
 if(BM[a.id])return BM[a.id].flaeche();
 if(quer.matches){if(breit)return{l:10,t:6,r:W-Math.max(34,rechts()),b:V-h-24};if(a.id==='motor')return{l:138,t:8,r:W-140,b:V-8};if(a.id==='getriebe')return{l:144,t:8,r:W-226,b:V-8};return{l:rand+w+8,t:6,r:W-Math.max(40,rechts()),b:V-6};}
 if(hoch.matches)return{l:0,t:56,r:W,b:V-h-(a.id==='start'?34:26)};
 if(breit)return{l:W*.035,t:a.id==='explosion'?Math.max(20,oben()):58,r:W*.965,b:V-h-klemm(V*.06,28,64)-18};
 return{l:rand+w+W*.02,t:Math.max(22,oben()),r:W-(W>1100?96:56),b:V-22};
}
function messen(){
 B.resize();V=$('mass').offsetHeight;W=document.documentElement.clientWidth;H=innerHeight;for(const a of AB){a.y=a.el.offsetTop;a.h=a.el.offsetHeight;a.A=flaeche(a);}
  modellRand();if(parts.length)baueFahrt();letztes=null;
}
/** Unterkante des Modells am Handy: dort läuft das Bild vor der Tafel ins Dunkle aus */
const modellRand=()=>document.body.style.setProperty('--modell',AB[NR[document.body.dataset.ab==='schluss'?'schluss':'systeme']].A.b+'px');
/** Ort auf der Seite: Abschnitt i mit Weg p 0..1, danach u 0..1 der Übergang zum nächsten */
function ort(y){let i=AB.length-1;while(i>0&&y<AB[i].y)i--;const a=AB[i],s=a.h-V,d=y-a.y;return s>0&&d<=s?{i,id:a.id,p:klemm(d/s),u:0}:{i,id:a.id,p:1,u:i<AB.length-1?klemm((d-Math.max(0,s))/V):0};}
const yBei=(id,p,u=0)=>{const a=AB[NR[id]];return a.y+p*Math.max(0,a.h-V)+u*V;};
const ruhe=id=>{const a=AB[NR[id]];return a.y-parseFloat(getComputedStyle(a.el).scrollMarginTop||0);};

// ---------- Kamerafahrt: vier Szenen, dazwischen ein kurzes Abdunkeln
let szenen=[],sysWunsch=null,sysAlt=null,sysU=1;
const DUNKEL=.13,SCHNITT=['getriebe','kraftweg','systeme'];                               // nach diesen Abschnitten wechselt die Szene in der Mitte des Übergangs
function kiste(name,seite,plus=0,f=null){const p=parts.find(q=>q.name===name&&(!seite||q.side===seite));if(!p)return kasten([1,0,-.9],[4,1.2,.9]);const a=p.box.min.toArray(),b=p.box.max.toArray();for(let i=0;i<3;i++){a[i]-=plus;b[i]+=plus;}f?.(a,b);return kasten(a,b);}
const M_BOX=kasten([.80,.16,-.35],[1.60,.84,.35]),G_BOX=kasten([3.03,.15,-.30],[3.86,.60,.30]),Z_BOX=kasten([.42,.10,-.62],[3.95,.86,.62]);
function baueFahrt(){
 const s=innerWidth/innerHeight<1,F=B.lens(),A=id=>AB[NR[id]].A,voll={l:0,t:0,r:W,b:hoch.matches?A('drehung').b:V},S1=[],k=(id,p,u,k,x)=>S1.push({y:yBei(id,p,u),k,...x});
 const a0=s?-60:-44,start=aufnahme(a0,s?13:9,F,A('start'));k('start',0,0,start,{los:1});
 const D=A('drehung'),nahZu=hoch.matches?{...D,l:-W*.14,r:W*1.14}:{l:W*.08,t:V*.06,r:W*.92,b:D.b};
 k('drehung',0,0,aufnahme(-6,6,F,D));
 k('drehung',.27,0,aufnahme(s?52:44,17,26,nahZu,{pts:kiste('Seitenwand hinten','links',0,(a,b)=>{a[0]+=.35;a[1]=.45;}),rand:0}));
 k('drehung',.35,0,aufnahme(s?60:55,13,26,nahZu,{pts:kiste('Seitenwand hinten','links',0,(a,b)=>{a[0]+=.55;a[1]=.45;}),rand:0}));
 const nahR=hoch.matches?nahZu:{...nahZu,l:W*.40,r:W*.97};k('drehung',.52,0,aufnahme(66,9,24,nahR,{pts:kiste('Rückleuchte','links',.12),rand:0}));
 k('drehung',.60,0,aufnahme(82,9,26,nahR,{pts:kiste('Rückleuchte','links',.20),rand:0}));
 k('drehung',.71,0,aufnahme(150,10,F,D,{mal:1.02}));
 k('drehung',.84,0,aufnahme(203,3,26,nahZu,{pts:kiste('Reifen vorn','rechts',.05),rand:.02}));
 k('drehung',.92,0,aufnahme(218,4,26,nahZu,{pts:kiste('Reifen vorn','rechts',.09),rand:.02}));
 const a1=a0+360,an=aufnahme(a1,15,F,A('animation'),{mal:1.05});k('animation',0,0,an);k('animation',1,0,aufnahme(a1+3,15,F,A('animation'),{mal:1.05}));
 const E=A('explosion'),eAz=a1+(s?6:10),eEl=s?26:20;
 for(const p of[.08,.22,.36,.5,.64,.8])k('explosion',p,0,aufnahme(a1+(eAz-a1)*p,15+(eEl-15)*p,F,E,{t:grad(p)}));
 k('explosion',1,0,aufnahme(eAz,eEl,F,E,{t:1}));k('teile',0,0,aufnahme(eAz,eEl,F,A('teile'),{t:1}));k('teile',1,0,aufnahme(eAz+14,eEl,F,A('teile'),{t:1}));
 // Motor und Getriebe: Blickrichtungen wie im Bereich Technik
 const[mz,me]=winkel(s?[-1.35,.75,.72]:[-1.18,.62,1.03]),[gz,ge]=winkel(s?[-.98,.75,.42]:[-.62,.62,.80]),bw=A=>klemm(27*innerHeight/Math.max(160,A.b-A.t),24,46),MA=A('motor'),GA=A('getriebe'),mAz=nahe(mz,eAz),gAz=nahe(gz,mAz);
const vomModul=(id,p,b)=>{const q=BM[id].aufnahme(p);return[nahe(q.az,b),q.el,q.ld??Math.log(q.d),q.t.x,q.t.y,q.t.z,q.fov??q.f,q.x,q.y];};
 let mEnde=mAz;if(BM.motor){let z=eAz;for(const p of[0,.2,.45,.8,1]){const q=vomModul('motor',p,z);z=q[0];k('motor',p,0,q);}mEnde=z;}
 else{k('motor',0,0,aufnahme(mAz-8,me-5,bw(MA),MA,{pts:M_BOX}));k('motor',.34,0,aufnahme(mAz,me,bw(MA),MA,{pts:M_BOX,mal:.98}));k('motor',.80,0,aufnahme(mAz+7,me+2,bw(MA),MA,{pts:M_BOX,mal:.98}));k('motor',1,0,aufnahme(mAz+9,me,bw(MA),MA,{pts:M_BOX}));}
 k('motor',1,.5,aufnahme((mEnde+(BM.getriebe?nahe(BM.getriebe.aufnahme(0).az,mEnde):mEnde+16))/2,s?38:26,F,s?voll:{l:W*.06,t:V*.08,r:W*.94,b:V*.92},{pts:Z_BOX}));
 if(BM.getriebe){let z=mEnde;for(const p of[0,.2,.45,.8,1]){const q=vomModul('getriebe',p,z);z=q[0];k('getriebe',p,0,q);}k('getriebe',1,.5,S1.at(-1).k.slice());}
 else{k('getriebe',0,0,aufnahme(gAz-6,ge-6,bw(GA),GA,{pts:G_BOX}));k('getriebe',.34,0,aufnahme(gAz,ge,bw(GA),GA,{pts:G_BOX,mal:.86}));k('getriebe',.80,0,aufnahme(gAz+8,ge+2,bw(GA),GA,{pts:G_BOX,mal:.86}));k('getriebe',1,0,aufnahme(gAz+10,ge,bw(GA),GA,{pts:G_BOX}));
 k('getriebe',1,.5,aufnahme(gAz+16,ge-4,bw(GA),GA,{pts:G_BOX,mal:.9}));}
 // Kraftweg: führt sein Abschnitt selbst. Bis er geladen ist, steht das durchscheinende Auto
 const KA=A('kraftweg'),kg=BM.kraftweg?vomModul('kraftweg',0,0):aufnahme(s?-40:-36,s?46:36,F,KA),S2=[{y:yBei('getriebe',1,.5),k:kg},{y:yBei('kraftweg',1,.5),k:kg}];
 // Schluss: Blick wie auf dem Pressefoto, schräg von hinten oben
 const sy=aufnahme(s?-60:-40,s?34:24,F,A('systeme'));sysGrund=sy;
 szenen=[[yBei('getriebe',1,.5),kurve(S1)],[yBei('kraftweg',1,.5),kurve(S2)],[yBei('systeme',1,.5),null],[1e12,schlussFahrt()]];
}
// Werkstatt: sie nennt die Aufnahme (Platz am Auto), ohne Wunsch bleibt der Blick schräg von hinten oben
let wsBild=null,wsOffen=0;function schlussFahrt(){const s=innerWidth/innerHeight<1,F=B.lens(),CA=AB[NR.schluss].A,ce=wsBild?.()||aufnahme(s?118:134,s?26:22,F,CA);return kurve([{y:yBei('systeme',1,.5),k:aufnahme(nahe(s?100:116,ce[0]),s?20:16,F,CA,{mal:1.12})},{y:yBei('schluss',0),k:ce}]);}
/** weich zu einer neuen Aufnahme; mitHand: der von Hand gedrehte Blick endet damit */
function gleite(neu,mitHand){if(!bereit||app.tief||!szenen.length)return;const alt=eigeneKamera()?null:jetzt(kanaele(ys)[0]);if(alt&&!mitHand){alt[0]-=hand.az;alt[1]-=hand.el;alt[2]-=hand.zoom;}neu();if(!alt)return;const z=kanaele(ys);if(z.every((v,j)=>Math.abs(v-alt[j])<.004))return;if(mitHand)for(const k in hand)hand[k]=handZ[k]=0;alt[0]=nahe(alt[0],z[0]);ueber=calm||app.sofort?null:{k:alt,u:0};wake();}
const wsSeite={her:()=>gehe(ruhe('schluss')),tiefAn:(...a)=>tiefAn(...a),flaeche:()=>AB[NR.schluss].A,hole:n=>B.hole(n),offen(v){wsOffen=v;if(art==='auto')buehne.offen=v;},
 blick(f){wsBild=f;wsFest=null;gleite(()=>{szenen[3][1]=schlussFahrt();},true);},angepasst(){if(bereit)gleite(baueFahrt,false);clearTimeout(wsUhr);wsUhr=setTimeout(()=>{if(bereit&&!app.tief)B.vorbereiten('a',p=>!MOTOR.has(p.name)&&p.meshes.some(m=>m.userData.umbau));},900);}};let wsUhr=0;      // neue Stoffe auch zum Auflösen vorbereiten
let sysGrund=null;const grad=p=>klemm((p-.03)/.92),kwP=i=>BM.kraftweg?BM.kraftweg.pBei(i):(i+.5)/10;
const K=[],K2=[];
function kanaele(y){const z=szenen.find(q=>y<q[0]);if(z[1])return z[1](y,K);
 // Systeme: Aufnahme des Bereichs Technik zum gewählten System, beim Scrollen dreht sie sich langsam weiter
 const o=ort(y),d=(o.id==='kraftweg'?-.5+(o.u-.5)*.6:o.id==='systeme'?-.2+o.p*.7+o.u*.3:0),b=sysWunsch||sysGrund;for(let j=0;j<9;j++)K[j]=sysU<1&&sysAlt?sysAlt[j]+(b[j]-sysAlt[j])*ease(sysU):b[j];K[0]+=d*26;K[2]+=o.id==='kraftweg'?(1-o.u)*.2:0;return K;}

// ---------- Gezeigte Stelle ys: kommt je Bild aus rollen.js. Mit reduzierter Bewegung springt das Bild von Halt zu Halt.
let ys=0,letztes=null,sprungNr=0,dunkel=0;
function halte(y){const o=ort(y);if(o.u)return o.u<.5?yBei(o.id,1):AB[o.i+1].y;const P={drehung:[0,.31,.56,.88],explosion:[0,.27,.52,1],motor:[.5],getriebe:[.5],kraftweg:[0,...Array.from({length:10},(_,i)=>kwP(i))]}[o.id];if(!P)return yBei(o.id,.3);return yBei(o.id,P.reduce((a,b)=>Math.abs(b-o.p)<Math.abs(a-o.p)?b:a));}
const R=rollen({AB,V:()=>V,ort,halte,kamera:y=>kanaele(y),schnitt:i=>SCHNITT.includes(AB[i].id)});R.sprung=y=>gehe(y);
// ---------- Drehen und Zoomen von Hand: ein Versatz auf der Kamerafahrt, der beim Weiterscrollen verschwindet
const hand={az:0,el:0,zoom:0},handZ={az:0,el:0,zoom:0};
function handRuhe(f=0){for(const k in handZ)handZ[k]*=f;}
// Werkstatt: wer selbst dreht, hält die Fahrt zu einem Platz an und behält seinen Blick, auch wenn danach Teile getauscht werden
let wsFest=null;function wsHand(){if(letztes?.id!=='schluss'||letztes.u||!ws)return;ws.selbst();if(wsFest&&!ueber)return;const k=jetzt(kanaele(ys)[0]);k[0]-=hand.az;k[1]-=hand.el;k[2]-=hand.zoom;wsFest??={f:wsBild};wsBild=()=>k;szenen[3][1]=schlussFahrt();ueber=null;}
const drehe=(dx,dy)=>{if(eigeneKamera()){BM[art].zieh(dx,dy);return;}if(teile?.name&&letztes?.id==='teile'){teile.zieh(dx,dy);return;}wsHand();handZ.az-=dx*.32;handZ.el=klemm(handZ.el+dy*.22,-24,50);wake();},zoome=f=>{if(eigeneKamera()){BM[art].zoome(f);return;}wsHand();handZ.zoom=klemm(handZ.zoom+Math.log(f),-.95,.75);wake();};
const blick=(az,el)=>{const k=kanaele(ys);handZ.az=nahe(az,k[0])-k[0];if(handZ.az>200)handZ.az-=360;handZ.el=el-k[1];const A=letztes?.A;handZ.zoom=A?klemm(aufnahme(az,el,k[6],A,{mal:1.10})[2]-k[2],-.4,.6):0;wake();};      // offene Türen und Hauben brauchen etwas mehr Platz

// ---------- Zustand aus dem Ort. Alles hier hängt nur von o ab, nicht vom Weg dorthin.
let art='',uAlt=-1,ueber=null;
const GEHT={zuMotor:p=>MOTOR.has(p.name)?'normal':weg.a.value>=1?'aus':'a',zuGetriebe:p=>MOTOR.has(p.name)?(weg.a.value>=1?'aus':weg.a.value>0?'a':'normal'):ACHSE.has(p.name)?(weg.b.value>=1?'aus':weg.b.value>0?'b':'normal'):ROHR.has(p.name)?(weg.c.value>=1?'aus':weg.c.value>0?'c':'normal'):'aus',
 motor:p=>MOTOR.has(p.name)?'normal':'aus',getriebe:p=>ACHSE.has(p.name)?'normal':'aus',kraftweg:p=>p.g!=='K'?'aus':'geist',systeme:p=>p.g==='K'?'geist':'aus',
 auto:p=>state.t===0&&VERDECKT.has(p.name)&&!(tasten?.offen()||tasten&&!tasten.fertig())?'aus':'normal'};
function artBei(o){const u=o.u;switch(o.id){case'teile':return u>.001?'zuMotor':'auto';case'motor':return u>.001?'zuGetriebe':'motor';case'getriebe':return u<.5?'getriebe':'kraftweg';case'kraftweg':return u<.5?'kraftweg':'systeme';case'systeme':return u<.5?'systeme':'auto';default:return'auto';}}
let schluessel='';
function zustand(o){
 const n=artBei(o),t=n==='zuMotor'?1:o.id==='explosion'?grad(o.p):o.id==='teile'?1:0,u=n==='zuMotor'||n==='zuGetriebe'?o.u:0;
 if(n==='zuMotor'){weg.a.value=rampe(u,.02,.46);}else if(n==='zuGetriebe'){weg.a.value=rampe(u,.58,.92);weg.b.value=1-rampe(u,.05,.38);weg.c.value=Math.max(1-rampe(u,.05,.38),rampe(u,.66,.96));}
 const neuT=setT(t),neuArt=n!==art;art=n;ws?.U.stelleLage(n==='auto'||n==='zuMotor'?'auto':'serie',n==='zuMotor'?1-rampe(u,.05,.72):1);if(neuT||neuArt||u!==uAlt){uAlt=u;layout();}
 // Bereich zeigt selbst: Technik in Motor, Getriebe, Systeme; Fahren im geschlossenen Auto
 const zb=BN.includes(n)&&bmDa(n)||n==='systeme'&&technikDa('systeme')||n==='auto'&&t===0&&B.bereichName()==='fahren';
 if(zb!==buehne.zeigtBereich){buehne.zeigtBereich=zb;layout();}
 const s=[n,zb,t>0,[weg.a,weg.b,weg.c].map(w=>w.value>=1?2:w.value>0?1:0),n==='auto'&&t===0&&(tasten?.offen()||tasten&&!tasten.fertig()),technikStand].join();if(s!==schluessel){schluessel=s;apply();}
 for(const k of BN){const b=BM[k];if(!b)continue;if(zb&&k===n){b.setze(o.id===n?o.p:0);b.pause?.(false);}else if(ist==='bereich:'+k){b.setze(o.id===k?1:0);b.pause?.(true);}}
 buehne.offen=n==='auto'?wsOffen:n==='zuMotor'?.75*rampe(u,0,.4):.75;buehne.schatten=n==='auto'?1:0;
 dunkel=SCHNITT.includes(o.id)&&o.u>0?1-Math.min(1,Math.abs(o.u-.5)/DUNKEL):0;
}
const VL=new B.THREE.Vector3();
buehne.lage=(p,v)=>{if(art==='zuMotor'){v.copy(p.e).multiplyScalar(MOTOR.has(p.name)?1-rampe(uAlt,.05,.72):1+.55*uAlt);return;}if(art==='auto'||app.tief==='werkstatt')v.copy(p.e).multiplyScalar(anteil(p,state.t));else v.set(0,0,0);};
buehne.regel=p=>GEHT[art]?GEHT[art](p):'normal';buehne.flaeche=()=>letztes?.A||AB[ort(ys).i].A||{l:0,t:0,r:innerWidth,b:innerHeight};
buehne.nachLage=()=>teile?.lege();

// ---------- Bereiche: rechtzeitig laden, im Hintergrund vorbereiten, einer nach dem anderen
let ist='',wunsch='',arbeitet=false,technikStand=0,system='antrieb';const fehl={};
// Motor, Getriebe und Kraftweg: eigene Module (bereich-*.js). In ihrem Abschnitt stellen sie Karte und Kamera selbst, an den Übergängen fährt die Seite.
const BM={},BN=['motor','getriebe','kraftweg'];
// Vorrat: was ein bis zwei Abschnitte weiter gebraucht wird, nacheinander und möglichst in einer Scrollpause (fluss.js). Wer Daten sparen will, lädt erst beim Ankommen
const VORRAT=[['drehung',()=>holeBM('motor').then(b=>b.hole())],['explosion',()=>holeBM('getriebe').then(b=>b.hole())],['teile',()=>holeBM('kraftweg').then(b=>b.hole())],['motor',()=>B.hole('technik').then(b=>b.vorrat())]];let geholt=0;
const vorraete=i=>{while(geholt<VORRAT.length&&i>=NR[VORRAT[geholt][0]]&&!navigator.connection?.saveData)sachte(VORRAT[geholt++][1]);};
const holeBM=id=>B.hole('bereich-'+id).then(async b=>{if(!BM[id])await scrollpause();if(!BM[id]){BM[id]=b;if(id==='motor')b.schliesst=true;AB[NR[id]].tafel.append(b.karte);b.karte.hidden=false;if(!app.tief){behalte(messen);const k=jetzt(kanaele(ys)[0]);if(art===id)ueber={k,u:0};}}return b;});
const bmDa=id=>ist==='bereich:'+id&&B.bereichName()==='bereich-'+id;
const T=()=>window.dbs.technik,technikGruppe=new B.THREE.Group(),lernGruppe=new B.THREE.Group();technikGruppe.visible=lernGruppe.visible=false;
function technikDa(n){const t=T();if(!t||B.bereichName()!=='technik'||!ist.startsWith('technik'))return false;return n==='systeme'?ist.startsWith('technik:sys')&&!!t.satz.systeme:ist==='technik:'+n&&t.station?.id===n&&t.station.pakete.every(q=>t.satz[q]);}
function bereichFuer(o){const{id,p,u}=o;switch(id){case'drehung':return'';case'animation':return'fahren';
 case'explosion':return p<.3&&!tasten?.fertig()?'fahren':p>.45?'(motor)':p<.02?'fahren':'';case'teile':return u>.5?'bereich:motor':'(motor)';case'motor':return u>.36?'bereich:getriebe':'bereich:motor';case'getriebe':return u>=.5?'bereich:kraftweg':'bereich:getriebe';case'kraftweg':return u>=.5?'technik:sys:'+system:'bereich:kraftweg';case'systeme':return'technik:sys:'+system;case'schluss':return u||/^(bereich:|fahren$)/.test(ist)||p>=1&&ist.startsWith('technik')&&ys>yBei('schluss',0)-1?'(fahren)':ist;default:return'';}}
async function bereichStellen(){
 vorraete(letztes.i);eile(wunsch!==ist?/^[a-z]/.test(wunsch):ist.startsWith('technik')&&!technikDa('systeme'));      // eilig: der sichtbare Abschnitt wartet auf sein Modell
 if(arbeitet||ist===wunsch||app.tief||fehl[wunsch]>performance.now())return;arbeitet=true;const z=wunsch;
 try{
  if(z===''||z==='(fahren)'){if(B.bereichName())B.bereichAus();if(z)await B.hole('fahren');}
  else if(z==='(motor)'){if(B.bereichName())B.bereichAus();await(await holeBM('motor')).hole();}
  else if(z==='fahren')await B.bereichAn('fahren',{sicht:'aussen'});
  else if(z.startsWith('bereich:')){const id=z.slice(8),a=AB[NR[id]],o=ort(ys);await holeBM(id);const b=await B.bereichAn('bereich-'+id,{wirt:a.tafel,p:o.id===id?o.p:NR[o.id]<NR[id]?0:1,gehe:p=>gehe(yBei(id,p))});if(b){await b.hole();const n=BN[BN.indexOf(id)+1];if(n)setTimeout(()=>holeBM(n).then(m=>m.hole()).catch(console.error),1200);else setTimeout(()=>B.hole('technik').catch(console.error),1500);}}
  else{const[,a,s]=z.split(':'),ziel=a==='sys'?{system:s}:{station:a};if(B.bereichName()==='technik'&&T()?.api){if(a==='sys')await T().api.schalteSystem(s,true);else T().api.waehleStation(a,{von:0});}else await B.bereichAn('technik',ziel);}
  ist=z;delete fehl[z];technikStand++;schluessel='';if(fehlText){say('');fehlText=false;}
 }catch(e){console.error(e);fehl[z]=performance.now()+15000;if(z!=='(fahren)'&&!(z.startsWith('technik')&&NR[ort(ys).id]<NR.motor))meldeFehler(z);}finally{arbeitet=false;wake();}
}
let fehlText=false;function meldeFehler(z){fehlText=true;say(z.includes('fahren')?'Die Bedienung konnte nicht geladen werden.':'Die Technik konnte nicht geladen werden.',null,()=>{delete fehl[z];say('');fehlText=false;});}

function technikTakt(){const t=T();if(!t)return;for(const n in t.satz){const s=t.satz[n];if(s.bild&&s.bild.parent!==technikGruppe)technikGruppe.add(s.bild);}technikGruppe.visible=buehne.zeigtBereich&&art==='systeme';t.z.lauf=!calm;}
function lerngruppe(){const S=(BM.motor||BM.getriebe)?.satz;for(const n in S){const s=S[n];if(s.bild&&s.bild.parent!==lernGruppe)lernGruppe.add(s.bild);}lernGruppe.visible=buehne.zeigtBereich&&(art==='motor'||art==='getriebe');}

// ---------- Systeme
let sysTexte=null;
async function systemeBauen(){
 if(sysTexte)return;sysTexte=[];try{const[d,m]=await Promise.all([datei('lern/daten.json',{merken:true}).then(b=>JSON.parse(new TextDecoder().decode(b))),import('./technik-systeme.js')]),box=$('sys-tasten');sysTexte=d.texte.systeme;
  for(const s of sysTexte){const b=document.createElement('button');b.type='button';b.textContent=m.SYS[s.id]?.kurz||s.name;b.style.setProperty('--f',m.SYS[s.id]?.f||'#fff');b.dataset.id=s.id;b.onclick=()=>systemWaehlen(s.id);box.append(b);}systemText();behalte(messen);}catch(e){console.error(e);sysTexte=null;fehl.systeme=performance.now()+15000;}}
function systemWaehlen(id){system=id;systemText();const b=$('sys-tasten').querySelector(`[data-id=${id}]`);if(b){const r=b.parentElement;if(r.scrollWidth>r.clientWidth)r.scrollTo({left:b.offsetLeft-r.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});}wunsch='technik:sys:'+id;handRuhe();wake();}
function systemText(){for(const b of $('sys-tasten').children)b.setAttribute('aria-pressed',b.dataset.id===system);const s=sysTexte?.find(q=>q.id===system),k=$('sys-info');k.replaceChildren();if(!s)return;const h=document.createElement('h3'),p=document.createElement('p');h.textContent=s.name;p.textContent=(s.kurz||'').replace(/(\d) (?=[a-zA-Zäöü%])/g,'$1'+nb);k.append(h,p);if(!quer.matches&&!hoch.matches&&s.text){const q=document.createElement('p');q.textContent=s.text;q.className='klein';k.append(q);}}
buehne.glide=(g,fov)=>{if(!ist.startsWith('technik:sys')&&!wunsch.startsWith('technik:sys'))return;if(!T()||T().station&&!T().blickJetzt?.sys)return;const o=g.p.clone().sub(g.t),[az,el]=winkel(o.toArray()),A=AB[NR.systeme].A,n=[nahe(az,sysGrund[0]),el,Math.log(o.length()),g.t.x,g.t.y,g.t.z,fov,innerWidth/2-(A.l+A.r)/2,innerHeight/2-(A.t+A.b)/2];sysAlt=sysWunsch?mische(sysAlt||sysWunsch,sysWunsch,ease(sysU)):sysGrund.slice();sysWunsch=n;sysU=calm?1:0;wake();};

// ---------- Texte innerhalb einer Tafel, Abschnitt am body. Tafeln und Wegweiser bewegt rollen.js
let abschnitt=-1;
function tafeln(o){
 for(let i=0;i<AB.length;i++){const a=AB[i];
  if(a.saetze.length&&(i===o.i||i===o.i+1)){const p=i===o.i?o.p:0;for(const s of a.saetze){const an=p>=+s.dataset.von&&(p<+s.dataset.bis||+s.dataset.bis===1);if(s.an!==an){s.an=an;s.classList.toggle('an',an);}}}}
 const n=o.u>.5?o.i+1:o.i;if(n!==abschnitt){abschnitt=n;document.body.dataset.ab=AB[n].id;modellRand();document.body.classList.toggle('schilder-an',W>=1000&&/^(motor|getriebe|systeme)$/.test(AB[n].id));}
}

// ---------- Je Bild
// Das Abdunkeln steht am body und an den drei Ebenen, die es brauchen: vererbt über den body müsste der Browser in jedem Bild die ganze Seite neu berechnen (seite.css, @property)
const SCHILDER=document.getElementsByClassName('schilder'),KWSCHILDER=document.getElementsByClassName('kw-schilder');
let oAlt='',warAnim=false;
buehne.vor=(dt,now)=>{
 if(!bereit)return false;const y=R.folge(ys,now),d=Math.abs(y-ys),neu=y!==ys||!letztes;if(d){handRuhe(Math.exp(-d/(V*.22)));}ys=y;const o=ort(ys),A0=AB[o.i].A;o.A=o.u>.5?AB[Math.min(o.i+1,AB.length-1)].A:A0;letztes=o;
 wunsch=bereichFuer(o);
 // Abschnitt Bedienen: beim Verlassen schließt sich alles, während das Auto schon zerfällt
 const anim=o.id==='animation'&&o.u<.3||o.id==='drehung'&&o.u>.5;if(anim!==warAnim){warAnim=anim;if(!anim)tasten.zu();tasten.sperre(false);}
 if(o.id!=='teile'&&!(o.id==='explosion'&&o.u)||o.u>0&&o.id==='teile'){if(teile.name)teile.waehle('');}
 ws?.da(o.id==='schluss'||o.id==='systeme'&&o.u>.6);
 if(NR[o.id]>=NR.getriebe&&!sysTexte&&!(fehl.systeme>now))systemeBauen();
 bereichStellen();const merk=()=>art+ist+technikStand+(tasten.offen()||!tasten.fertig())+(art==='systeme'&&technikDa(art))+(BN.includes(art)&&bmDa(art));if(neu||oAlt!==merk()){zustand(o);tafeln(o);oAlt=merk();}
 buehne.takt=!!B.bereichName();let b=neu;if(ws?.takt(dt))b=true;
 if(ist==='fahren')tasten.takt(dt);technikTakt();lerngruppe();const wer=ist.startsWith('bereich:')?BM[ist.slice(8)]:null;if(wer)wer.kamera=eigeneKamera();if(teile.takt(dt)){teile.lege();b=true;}
 if(sysU<1){sysU=app.sofort?1:Math.min(1,sysU+dt);b=true;}
 const D=dunkel>=1?0:1-dunkel*dunkel*(3-2*dunkel),dv=D.toFixed(3);if(document.body.dun!==dv){document.body.dun=dv;for(const e of[document.body,canvas,...SCHILDER,...KWSCHILDER])e.style.setProperty('--bild',dv);}
 return b;
};
/** Der Abschnitt führt die Kamera, solange er allein zu sehen ist. Beim Hinausscrollen gleitet die Fahrt der Seite von seinem letzten Bild weiter. */
let warEigen=false;const eigeneKamera=()=>BN.includes(art)&&bmDa(art)&&!ueber&&(letztes?.id!==art||!letztes.u||art!=='motor');
buehne.kamera=dt=>{
 if(!szenen.length)return false;const eg=eigeneKamera();if(eg){warEigen=true;for(const k in hand)hand[k]=handZ[k]=0;buehne.drehung=winkel(B.look().toArray())[0]+44;buehne.nah=B.look().length();return false;}
 if(warEigen){warEigen=false;ueber=calm?null:{k:jetzt(kanaele(ys)[0]),u:0};}const f=calm||app.sofort?1:1-Math.exp(-dt*9);let r=0;for(const k in hand){const x=(handZ[k]-hand[k])*f;hand[k]+=x;r+=Math.abs(x);if(Math.abs(handZ[k])<.0005&&Math.abs(hand[k])<.0005)hand[k]=handZ[k]=0;}
 let k=kanaele(ys);if(ueber){ueber.u=Math.min(1,ueber.u+(calm?1:dt/1.1));k=mische(ueber.k,k,ease(ueber.u),K2);if(ueber.u>=1)ueber=null;r=1;}
 const c=k.slice();c[0]+=hand.az;c[1]=klemm(c[1]+hand.el,letztes&&art==='auto'&&state.t<.02?1:-20,86);c[2]+=hand.zoom;stelle(c);buehne.drehung=c[0]+44;buehne.nah=Math.exp(c[2])*1.0;
 if(teile?.aktiv)teile.lege();return r>1e-4;
};

// ---------- Zeiger auf dem Bild, solange die Seite scrollt: waagerecht drehen, zwei Finger zoomen, tippen wählt. Bereiche sehen diese Ereignisse nicht.
const finger=new Map();let zug=null,spreiz=0;
const auf={
 pointerdown(e){finger.set(e.pointerId,[e.clientX,e.clientY]);if(finger.size===1){zug={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:e.timeStamp,weit:false};if(e.pointerType==='mouse'){canvas.setPointerCapture?.(e.pointerId);}}else{zug=null;spreiz=abstand();}},
 pointermove(e){if(!finger.has(e.pointerId))return;finger.set(e.pointerId,[e.clientX,e.clientY]);if(finger.size===2){const a=abstand();if(spreiz)zoome(spreiz/a);spreiz=a;return;}if(!zug)return;const dx=e.clientX-zug.x,dy=e.clientY-zug.y;if(!zug.weit&&Math.hypot(e.clientX-zug.x0,e.clientY-zug.y0)<(e.pointerType==='mouse'?4:8))return;zug.weit=true;zug.x=e.clientX;zug.y=e.clientY;document.body.classList.add('zieht');drehe(dx,e.pointerType==='mouse'?dy:0);},
 pointerup(e){const z=zug;finger.delete(e.pointerId);if(finger.size)return;zug=null;document.body.classList.remove('zieht');if(z&&!z.weit&&e.button===0&&e.timeStamp-z.t<600)tippe(e);},
 pointercancel(e){finger.delete(e.pointerId);zug=null;document.body.classList.remove('zieht');}
};
const abstand=()=>{const[a,b]=[...finger.values()];return Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]));};
for(const n of['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu'])window.addEventListener(n,e=>{if(e.target!==canvas||app.tief)return;e.stopPropagation();auf[n]?.(e);},true);
window.addEventListener('wheel',e=>{if(app.tief)return;if(e.target===canvas)e.stopPropagation();if(e.ctrlKey&&!e.target.closest?.('.tafel')){e.preventDefault();zoome(Math.exp(e.deltaY*.01));}},{capture:true,passive:false});
canvas.addEventListener('touchmove',e=>{if(!app.tief&&e.touches.length>1&&e.cancelable)e.preventDefault();},{passive:false});
// Tasten auf der Seite gehören der Seite: der Bereich Fahren hört erst im Cockpit zu
document.addEventListener('keydown',e=>{if(!app.tief&&B.bereichName()==='fahren')e.stopPropagation();if(app.tief||e.target!==canvas)return;const s={ArrowLeft:[40,0],ArrowRight:[-40,0]}[e.key],z={'+':.88,'-':1.14}[e.key];if(s)drehe(...s);else if(z&&!e.ctrlKey&&!e.metaKey)zoome(z);else if(e.key==='Escape'&&teile?.name)teile.waehle('');else if(BN.includes(art)&&bmDa(art)&&BM[art].taste(e));else return;e.preventDefault();});
document.addEventListener('keyup',e=>{if(!app.tief&&B.bereichName()==='fahren')e.stopPropagation();});
function tippe(e){
 if(!letztes||letztes.u>.05)return;if(letztes.id==='teile'){const p=B.teilBei(e.clientX,e.clientY,q=>!teile.name||q===teile.teil)||null;if(teile.name){if(!p)teile.waehle('');}else if(p)teile.waehle(p.name,p);}
 else if(letztes.id==='animation'){tasten.tipp(B.teilBei(e.clientX,e.clientY));}
 else if(letztes.id==='schluss')ws?.tippe(B.teilBei(e.clientX,e.clientY));
 else if(BN.includes(letztes.id)&&bmDa(letztes.id))BM[letztes.id].tipp(B.strahl(e.clientX,e.clientY),e);}

// ---------- Sprünge innerhalb der Seite: nah weich scrollen, weit kurz abdunkeln. Jeder neue Sprung löst den vorigen ab und macht dessen Abdunkeln selbst wieder hell
const hell=()=>{if(!canvas.style.opacity)return;canvas.style.opacity='';setTimeout(()=>{if(!canvas.style.opacity)canvas.style.transition='';},260);};
/** laufenden Sprung abbrechen, das Bild bleibt hell und wo es ist */ function bleib(){sprungNr++;hell();}
function gehe(y,fokus=null){
 if(bereit&&(calm||Math.abs(y-scrollY)<V*2.2)){sprungNr++;wegeZu();hell();R.fahre(y);return;}      // nah: rollen.js fährt hin
 const nr=++sprungNr,d=Math.abs(y-scrollY);wegeZu();if(calm||!bereit){scrollTo({top:y,behavior:'instant'});return;}
 if(d<V*2.2){hell();scrollTo({top:y,behavior:'smooth'});return;}
 canvas.style.transition='opacity .22s';canvas.style.opacity=0;setTimeout(()=>{if(nr!==sprungNr)return;scrollTo({top:y,behavior:'instant'});ys=klemm(scrollY,0,AB.at(-1).y);letztes=null;handRuhe();setTimeout(()=>{if(nr===sprungNr)hell();},140);},230);
}
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey)return;const id=a.getAttribute('href').slice(1);if(!(id in NR))return;e.preventDefault();gehe(ruhe(id));try{history.replaceState(history.state,'','#'+id);}catch{}if(!a.closest('#wege')||hoch.matches){const h=AB[NR[id]].el;h.tabIndex=-1;h.focus({preventScroll:true});}});
const wegeZu=()=>{$('wege').classList.remove('auf');$('wege-auf').setAttribute('aria-expanded','false');};
$('wege-auf').onclick=()=>{const a=$('wege').classList.toggle('auf');$('wege-auf').setAttribute('aria-expanded',a);if(a)$('wege').querySelector('[aria-current]')?.focus({preventScroll:true});};
document.addEventListener('pointerdown',e=>{if($('wege').classList.contains('auf')&&!e.target.closest('#wege,#wege-auf'))wegeZu();},true);
$('wege').addEventListener('keydown',e=>{if(e.key==='Escape'){wegeZu();$('wege-auf').focus();return;}const d={ArrowDown:1,ArrowUp:-1}[e.key];if(!d)return;const L=[...$('wege').querySelectorAll('a')],i=L.indexOf(document.activeElement);if(i<0)return;e.preventDefault();L[(i+d+L.length)%L.length].focus({preventScroll:true});});
// Mit der Tabtaste in einen Abschnitt, der gerade nicht zu sehen ist: dorthin scrollen
$('inhalt').addEventListener('focusin',e=>{const s=e.target.closest('main>section');if(!s||e.target===s||!e.target.matches(':focus-visible'))return;const o=ort(scrollY);if(o.id===s.id&&o.u<.2)return;gehe(ruhe(s.id));});

// ---------- Vollbildbereich: Cockpit und Technik im Einzelnen
let vorher=null;
async function tiefAn(n,ziel,knopf){
 if(app.tief||!bereit)return;vorher={y:R.ziel,o:{...ort(R.ziel)},mass,knopf,b:wunsch};teile.waehle('');try{history.scrollRestoration='manual';setTimeout(()=>{history.scrollRestoration='auto';});}catch{}      // sonst springt der Browser beim Zurückgehen zum zuletzt angeklickten Menüpunkt
 app.tief=n;document.documentElement.classList.add('fest');document.body.classList.add('tief');document.body.dataset.bereich=n;$('inhalt').inert=true;$('dock').hidden=false;$('zurueck').hidden=false;canvas.style.opacity='';buehne.zeigtBereich=true;technikGruppe.visible=true;document.body.style.setProperty('--bild','1');document.body.dun='';
 state.t=0;art='tief';const tiefer=ws?.U.stelleLage(n==='werkstatt'?'auto':n==='fahren'?'cockpit':'serie')||0;layout();if(tiefer){kern.camera.position.y+=tiefer;kern.controls.target.y+=tiefer;}handZ.az=handZ.el=handZ.zoom=hand.az=hand.el=hand.zoom=0;B.vollbild(true);dockMessen();$('zurueck').focus({preventScroll:true});
 try{history.pushState({tief:n},'');}catch{}
 if(n==='technik'&&T())T().z.lauf=!calm;
 try{await B.bereichAn(n,ziel);ist=n==='technik'?(ziel.system?'technik:sys:'+ziel.system:'technik:'+ziel.station):n+'+';apply();layout();dockMessen();}catch(e){console.error(e);say('Das konnte nicht geladen werden. Bitte die Verbindung prüfen.');setTimeout(()=>say(''),4000);tiefAus();}
}
function tiefAus(zurueck=false){
 if(!app.tief)return;const hoeher=ws?.U.stelleLage('auto')||0;if(hoeher){kern.camera.position.y+=hoeher;kern.controls.target.y+=hoeher;}const k=jetzt(kanaele(ys)[0]),fahren=app.tief==='fahren';app.tief='';if(!zurueck){try{if(history.state?.tief)history.back();}catch{}}
 document.documentElement.classList.remove('fest');document.body.classList.remove('tief');delete document.body.dataset.bereich;$('inhalt').inert=false;$('dock').hidden=true;$('zurueck').hidden=true;$('karte').hidden=true;B.vollbild(false);
 if(vorher.mass!==mass)vorher.y=yBei(vorher.o.id,vorher.o.p,vorher.o.u);      // inzwischen gedreht oder Fenster geändert: gleiche Stelle, andere Pixelzahl
 scrollTo({top:vorher.y,behavior:'instant'});ys=calm?halte(vorher.y):klemm(vorher.y,0,AB.at(-1).y);B.bereichAus();ist='';art='';schluessel='';uAlt=-1;letztes=null;buehne.zeigtBereich=false;messen();
 const ziel=kanaele(ys).slice();if(fahren&&k[2]<.6||calm){ueber=null;canvas.style.transition='none';canvas.style.opacity=0;requestAnimationFrame(()=>requestAnimationFrame(()=>{canvas.style.transition='opacity .5s';canvas.style.opacity='';setTimeout(()=>canvas.style.transition='',520);}));}else{k[0]=nahe(k[0],ziel[0]);ueber={k,u:0};}
 vorher.knopf?.focus({preventScroll:true});wake();
}
$('zurueck').onclick=()=>tiefAus();addEventListener('popstate',()=>{if(app.tief)tiefAus(true);setTimeout(()=>{try{history.scrollRestoration='auto';}catch{}},600);});
addEventListener('keydown',e=>{if(e.key==='Escape'&&app.tief&&!e.defaultPrevented)setTimeout(()=>{if(app.tief&&!e.defaultPrevented)tiefAus();},0);});
function dockMessen(){const d=$('dock'),r=d.getBoundingClientRect();const st=document.body.style;if(app.tief){st.setProperty('--dock',Math.max(0,sichthoehe()-r.top)+'px');st.setProperty('--top',r.top+'px');}else{st.setProperty('--dock','0px');st.removeProperty('--top');}kern.settle();}
new ResizeObserver(()=>{if(app.tief)dockMessen();}).observe($('dock'));new ResizeObserver(()=>{if(app.tief)kern.settle();}).observe($('karte'));
$('einsteigen').onclick=e=>tiefAn('fahren',{sicht:'cockpit'},e.currentTarget);$('einsteigen2').onclick=e=>tiefAn('fahren',{sicht:'cockpit'},e.currentTarget);
$('mehr-systeme').onclick=e=>tiefAn('technik',{system},e.currentTarget);

/** Platz für die Leiste der Rundfahrt schaffen oder zurückgeben; das Bild gleitet in den neuen Ausschnitt */
function leiste(h){if(leisteMass()===h)return;const k=jetzt(kanaele(ys)[0]),eigen=eigeneKamera();if(eigen)BM[art].gleite?.();document.body.dataset.leiste=h;if(!bereit)return;messen();for(const n in BM)BM[n].passt();if(!eigen&&!calm)ueber={k,u:0};wake();}
// ---------- Größe: nur bei echter Änderung neu rechnen, nicht wenn am Handy die Adressleiste einfährt
let mass='';const groesse=()=>{const m=[document.documentElement.clientWidth,$('mass').offsetHeight,canvas.clientHeight,devicePixelRatio].join();if(m===mass)return;const alt=letztes&&{...letztes};mass=m;if(wsFest){wsBild=wsFest.f;wsFest=null;}if(sysTexte)systemText();messen();if(alt&&!app.tief){const y=yBei(alt.id,alt.p,alt.u);scrollTo({top:y,behavior:'instant'});ys=klemm(scrollY,0,AB.at(-1).y);}if(app.tief)dockMessen();if(ist.startsWith('technik:sys')&&!app.tief&&T())T().api.schalteSystem(system,true);wake();};
new ResizeObserver(groesse).observe($('mass'));addEventListener('resize',groesse);canvas.addEventListener('scroll',()=>{canvas.scrollTop=0;});
if('scrollRestoration'in history)history.scrollRestoration='auto';

// ---------- Laden: zuerst das Auto mit einer ruhigen Linie, dann die Bedienung, wenn nichts anderes ansteht
window.dbs={get werkstatt(){return ws;},parts,state,camera:B.camera,controls:B.controls,kern,app,ort:()=>letztes,AB,yBei,gehe,ruhe,get ready(){return bereit;},get art(){return art;},get bereich(){return ist;},get teile(){return teile;},BM,get kw(){return BM.kraftweg?.kw;},tiefAn,tiefAus,get ys(){return ys;},ruht:()=>bereit&&Math.abs(klemm(scrollY,0,AB.at(-1).y)-ys)<1&&!arbeitet&&(ist===wunsch||app.tief)&&!ueber,bilder:B.gezeichnet};
messeBild();
window.dbs.leiste=leiste;window.dbs.bleib=bleib;
async function lade(){
 const L=$('laden'),t=$('laden-text');L.hidden=false;t.textContent='Das Auto wird geladen';
 try{B.init();const d=await datei('dbs.glb',{laenge:14.5e6,melde:a=>{L.style.setProperty('--p',a);const n='Das Auto wird geladen, '+Math.round(a*100)+nb+'%';if(t.textContent!==n)t.textContent=n;}});t.textContent='Das Auto wird aufgebaut';if(!parts.length)await B.build(d);ws??=werkstatt(kern,wsSeite);
  B.scene.add(technikGruppe,lernGruppe);teile=einzelteile(kern,{flaeche:()=>AB[NR.teile].A,oeffne:id=>gehe(ruhe(id))});teile.start();tasten=bedienen({blick,sage:x=>{say(x);setTimeout(()=>say(''),2500);}});
  messen();mass=[W,V,canvas.clientHeight,devicePixelRatio].join();if(ws.geteilt)scrollTo({top:ruhe('schluss'),behavior:'instant'});ys=calm?halte(scrollY):klemm(scrollY,0,AB.at(-1).y);await B.vorab();bereit=true;zustand(ort(ys));tafeln(ort(ys));B.starte();L.hidden=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{document.body.classList.add('da');canvas.style.transition='opacity .9s';setTimeout(()=>canvas.style.transition='',950);}));
  setTimeout(()=>B.hole('fahren').catch(e=>console.error(e)).then(()=>sachte(()=>B.vorbereiten('a',()=>true))).then(()=>sachte(()=>B.vorbereiten('b',p=>ACHSE.has(p.name)))).then(()=>sachte(()=>B.vorbereiten('c',p=>ROHR.has(p.name)))),1200);
  import('./fuehrung.js').catch(e=>console.error(e));      // Rundfahrt: Play-Knopf
  setTimeout(()=>ws.nachladen(),250);
 }catch(e){console.error(e);t.textContent=e.text||'Das Auto konnte nicht geladen werden. Bitte die Verbindung prüfen.';if(!e.text){const b=document.createElement('button');b.textContent='Erneut versuchen';b.onclick=()=>{b.remove();lade();};t.after(b);}}
}
window.dbs.rollen=R;{const r=window.dbs.ruht;window.dbs.ruht=()=>r()&&(R.ruht||!!app.tief);}
messen();R.setze(scrollY);R.legen();tafeln(ort(scrollY));lade();
