// Rundfahrt: der Play-Knopf auf der Startseite fährt die ganze Seite von selbst ab und bedient sie dabei über dieselben Tasten und Pedale, die auch der Besucher hat.
// Kommt aus seite.js, sobald das Auto geladen ist, und benutzt nur window.dbs, kern und antrieb. Knopf: index.html, Aussehen: fuehrung.css.
//
// Aufbau: HALTE ist die Liste der Stationen {id Abschnitt, p Stelle, …}. lauf() geht sie der Reihe nach durch: hinfahren, warten bis der Abschnitt da ist, vorführen (tun), lesen lassen.
// Alles hängt an einer eigenen Uhr z (Sekunden), die nur läuft, solange die Führung läuft. Anhalten bricht den Schritt ab (HALT), Weiter fängt bei derselben Station und demselben Schritt wieder an.
// Prüfschnittstelle: dbs.fuehrung {starte, halte, weiter, ende, sprung, tempo, geduld, zustand, abschnitt, nr, anzahl, zeit}
import {$,app,calm,reveal} from './app.js';
import {kern} from './viewer.js';
import {antrieb} from './antrieb-kern.js';

const D=window.dbs,AB=D.AB,BM=D.BM,V=()=>$('mass').offsetHeight,klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const eins=(s,w=document)=>w.querySelector(s),nr=id=>AB.findIndex(a=>a.id===id),ENDE=AB.at(-1).id;
const HALT=Symbol('angehalten'),ZEICHEN=14,MIN=2.5;let GEDULD=12;                 // Lesetempo in Zeichen je Sekunde, kürzeste Lesezeit und längstes Warten auf einen Abschnitt in Sekunden

// ---------------------------------------------------------------- Uhr: zählt Zeit, nicht Bilder. Ein einzelner Ruckler zählt nicht voll, dauerhaft langsame Bilder schon
let zustand='aus',tempo=1,z=0,echt=0,alt=0,mittel=16,wartet=null,nummer=0,bild=0;         // zustand: aus | laeuft | haelt
const jeBild=fn=>new Promise((ok,nein)=>{wartet={fn,ok,nein};});
const warte=s=>{const e=z+s;return jeBild(()=>z>=e);};
/** wartet, bis etwas eingetreten ist, höchstens max wirkliche Sekunden; liefert, ob es eingetreten ist */
const bis=async(fn,max)=>{const e=echt+max;let da=false;await jeBild(()=>(da=!!fn())||echt>=e);return da;};
function takt(jetzt){
 if(zustand==='aus')return;bild=requestAnimationFrame(takt);const roh=Math.max(0,jetzt-alt);alt=jetzt;const dt=Math.min(roh,Math.max(120,mittel*3));mittel+=(dt-mittel)*.15;
 if(zustand==='laeuft'){z+=dt/1000*tempo;echt+=dt/1000;wache();if(soll!=null&&Math.abs(scrollY-soll)>3)eingriff();else if(wartet){const w=wartet;let fertig=false;try{fertig=w.fn();}catch(e){wartet=null;w.nein(e);}if(fertig&&wartet===w){wartet=null;w.ok();}}}
 else if(ortHalt&&!app.tief&&wo(scrollY)!==ortHalt)raeume();                       // angehalten und weitergescrollt: aufräumen
 zeige();
}

// ---------------------------------------------------------------- Fahren
/** Weg 0..1 über der Zeit 0..1: sanft anfahren, gleichmäßig, sanft halten */
const R=.4,sanft=x=>{const q=x=>x<R?.5*(x-R/Math.PI*Math.sin(Math.PI*x/R)):x-R/2;return x<=0?0:x>=1?1:(x<=1-R?q(x):1-R-q(1-x))/(1-R);};
const dauer=d=>klemm(.95+.78*d**.86,1.1,4.2);                                       // d in Bildhöhen
let soll=null,masse='',neuBis=0;const groesse=()=>[innerWidth,V()].join();
/** Scrollwache: soll ist die Stelle, an der die Führung die Seite gelassen hat. Steht die Seite woanders (Rollbalken, Suche im Text), hat jemand eingegriffen */
function wache(){if(soll==null&&!springt&&!gast&&echt>neuBis)soll=scrollY;}
function setze(y){scrollTo({top:y,behavior:'instant'});soll=scrollY;}
/** Fährt zu einer Station, die Dauer richtet sich nach dem Weg. Bei reduzierter Bewegung ein Sprung */
async function fahre(ziel,melde){
 if(Math.abs(ziel()-scrollY)<1.5){soll=scrollY;return;}if(calm){setze(ziel());return;}
 let y0=scrollY,t0=z,T=dauer(Math.abs(ziel()-y0)/V());masse=groesse();soll=y0;
 await jeBild(()=>{if(masse!==groesse()){masse=groesse();y0=scrollY;t0=z;T=dauer(Math.abs(ziel()-y0)/V());}      // Fenster gedreht: vom neuen Ort aus weiter
  const x=(z-t0)/T;setze(y0+(ziel()-y0)*sanft(x));melde(klemm(x));return x>=1;});
}
/** Abschnitt an einer Scrollposition; mitten im Übergang zählt der nähere */
const wo=y=>{let i=AB.length-1;while(i>0&&y<AB[i].y)i--;const a=AB[i];return AB[i<AB.length-1&&y-a.y-Math.max(0,a.h-V())>V()/2?i+1:i].id;};

// ---------------------------------------------------------------- Bedienen: echte Tasten und Pedale der Seite. eigen: diese Ereignisse kommen von der Führung und halten sie nicht an
let eigen=false;
function tat(fn){const f=document.activeElement;eigen=true;try{fn();}finally{if(document.activeElement!==f&&f?.isConnected&&f!==document.body)f.focus({preventScroll:true});else if(document.activeElement!==f)document.activeElement.blur();eigen=false;}}
/** Taste zuerst hervorheben, dann drücken: so sieht man, was die Führung tut */
async function druecke(b,fn=()=>b.click(),vor=.5){
 if(!b||b.disabled||!b.isConnected)return false;reveal(b);b.classList.add('fg-zeigt');
 try{await warte(vor);b.classList.add('fg-druck');tat(fn);await warte(.25);}finally{b.classList.remove('fg-zeigt','fg-druck');}return true;
}
const feld=n=>eins(`.bf[data-station="${n}"]`),getreten=new Map();
/** Pedal mit Zeigerereignissen treten, wie mit Maus oder Finger. Gas: v ist die Stelle auf dem Weg. Kupplung: berühren tritt sie ganz, nach oben schieben lässt sie kommen */
function pedal(e,art,v){
 if(!e?.isConnected)return;const r=e.getBoundingClientRect(),neu=!getreten.has(art),halb=r.top+r.height/2,y=art==='kupplung'?halb-(neu?0:(1-v)*Math.max(84,r.height*.8)):r.top+r.height*(.10+.68*v);
 sende(e,neu?'pointerdown':'pointermove',r.left+r.width/2,y);if(neu){getreten.set(art,e);if(art==='kupplung'&&v<1)pedal(e,art,v);}
}
function sende(e,typ,x=0,y=0){e.focus=()=>{};      // das Bedienfeld würde sich den Tastaturfokus holen
 try{tat(()=>e.dispatchEvent(new PointerEvent(typ,{bubbles:true,cancelable:true,pointerId:7101,pointerType:'touch',isPrimary:true,button:typ==='pointermove'?-1:0,clientX:x,clientY:y})));}finally{delete e.focus;}}
function loslassen(art){for(const[k,e]of getreten)if(!art||k===art){getreten.delete(k);if(e.isConnected)sende(e,'pointerup');else antrieb.eingabe[k==='kupplung'?'pedal':'gas']=0;}}
/** Pedal in s Sekunden von a nach b bewegen */
const trete=async(n,art,a,b,s)=>{const e=eins('.bf-p-'+art+' .bf-mulde',feld(n)||undefined);if(!feld(n)||!e)return;const t=z;await jeBild(()=>{const x=klemm((z-t)/s);pedal(e,art,a+(b-a)*x*x*(3-2*x));return x>=1;});};
const taste=t=>[...$('tasten').querySelectorAll('button')].find(b=>b.textContent.trim()===t),an=b=>b?.getAttribute('aria-pressed')==='true';
const stelle=k=>D.fahren?.bord.ist[k]??0;
/** Taste im Abschnitt Bedienen auf an oder aus stellen, egal wie sie gerade steht */
const schalte=async(t,wie)=>{const b=taste(t);if(b&&an(b)!==wie){if(wie)offen.add(t);await druecke(b);if(!wie)offen.delete(t);}};
const offen=new Set();                                                            // was die Führung geöffnet oder eingeschaltet hat
const motorAn=async n=>{if(antrieb.laeuft)return;if(!antrieb.startet)await druecke(eins('.bf-start',feld(n)||undefined),()=>{fremd=false;eins('.bf-start',feld(n)).click();},.7);const e=echt+1;await bis(()=>antrieb.laeuft||!antrieb.startet&&echt>e,GEDULD);};
/** Vor Gas und Gang: hat der Besucher den Motor in der Pause abgestellt, wieder starten. Mit eingelegtem Gang geht das nur mit getretener Kupplung */
const laufLassen=async n=>{if(antrieb.laeuft)return;const k=eins('.bf-p-kupplung',feld(n)||undefined);if(k)await trete(n,'kupplung',1,1,.5);await motorAn(n);if(k){await trete(n,'kupplung',1,0,1);loslassen('kupplung');}};
const gang=async g=>{const b=eins(`.bf-gaenge button[aria-label="${g}. Gang"]`,feld('getriebe')||undefined);if(!b||antrieb.gang===g)return;await druecke(b,()=>b.click(),.35);await bis(()=>antrieb.gang===g,GEDULD);};

// ---------------------------------------------------------------- Lesen
const text=(...L)=>L.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()).join(' ');
const lesezeit=(...L)=>Math.max(MIN,text(...L).length/ZEICHEN);
const lies=(...L)=>warte(lesezeit(...L));

// ---------------------------------------------------------------- Stationen
// p Stelle im Abschnitt (0..1), nach: so weit rollt das Bild beim Lesen langsam weiter, lesen: Texte, deren Länge die Lesezeit bestimmt, tun: Schritte der Vorführung, sek: geschätzte Dauer für den Fortschritt
const teil=n=>async()=>{const L=$('teil-liste');if(!D.teile.namen.includes(n)||[...L.options].find(o=>o.value===n)?.disabled)return;await druecke(L,()=>{L.value=n;L.dispatchEvent(new Event('change',{bubbles:true}));},.4);await warte(.45);await lies('#teil-info p');await warte(1);};      // danach ein Blick auf Maße und Anzahl
const system=id=>async()=>{const b=eins(`#sys-tasten [data-id="${id}"]`);if(!an(b)){await druecke(b);await bis(()=>D.bereich==='technik:sys:'+id,GEDULD/2);await warte(.6);}await lies('#sys-info h3','#sys-info p:not(.klein)');};
const station=i=>({id:'kraftweg',p:()=>BM.kraftweg?.pBei?.(i)??(i+.5)/10,lesen:['#kraftweg .ba-text'],sek:8});
const HALTE=[
 {id:'start',p:0,sek:1,kurz:.6},
 {id:'drehung',p:.07,nach:.12,lesen:['#drehung .satz.an p']},
 {id:'drehung',p:.29,nach:.36,lesen:['#drehung .satz.an p']},
 {id:'drehung',p:.52,nach:.585,lesen:['#drehung .satz.an p']},
 {id:'drehung',p:.84,nach:.91,lesen:['#drehung .satz.an p']},
 {id:'animation',p:.35,lesen:['#animation .zusatz'],sek:14,tun:[
  async()=>{await warte(.5);await schalte('Tür links',true);await bis(()=>stelle('tuer_l')>.95,GEDULD/2);await warte(1.1);},()=>schalte('Tür links',false),
  async()=>{await schalte('Motorhaube',true);await bis(()=>stelle('haube')>.95,GEDULD/2);await warte(1.5);},async()=>{await schalte('Motorhaube',false);await bis(()=>stelle('haube')<.06,3);},
  async()=>{await schalte('Licht',true);await warte(1.8);},()=>schalte('Licht',false)]},
 {id:'explosion',p:.27,nach:.35,lesen:['#explosion .satz.an p']},
 {id:'explosion',p:.52,nach:.60,lesen:['#explosion .satz.an p']},
 {id:'explosion',p:.90,nach:1,lesen:['#explosion .satz.an p']},
 {id:'teile',p:.35,sek:19,tun:[()=>lies('#teil-info p'),teil('Bremsscheibe vorn'),teil('V12-Motor'),async()=>{await druecke(eins('#teil-info .leiste button'));await warte(.7);}]},
 {id:'motor',p:.6,lesen:['#motor .ba-text'],sek:14,tun:[async()=>{await warte(.9);await motorAn('motor');await warte(.9);},
  async()=>{await laufLassen('motor');await trete('motor','gas',.06,.42,1);await warte(.7);await trete('motor','gas',.42,.82,1.1);await warte(1.6);loslassen('gas');await warte(.9);},
  async()=>{await laufLassen('motor');const b=[...document.querySelectorAll('#motor .ba-nah')][1];if(b&&!an(b))await druecke(b);await warte(3);},
  async()=>{const b=eins('#motor .ba-nah');if(b&&!an(b))tat(()=>b.click());}]},
 {id:'getriebe',p:.6,lesen:['#getriebe .ba-text'],sek:12,tun:[async()=>{await warte(.8);await laufLassen('getriebe');},
  async()=>{await trete('getriebe','kupplung',1,1,.7);await motorAn('getriebe');await gang(1);await trete('getriebe','kupplung',1,0,1.2);loslassen('kupplung');},
  async()=>{await laufLassen('getriebe');await trete('getriebe','gas',.06,.4,.8);await warte(1.4);loslassen('gas');}]},
 {id:'getriebe',p:.86,sek:8,tun:[async()=>{await trete('getriebe','kupplung',1,1,.7);await motorAn('getriebe');await gang(2);await trete('getriebe','kupplung',1,0,1.2);loslassen('kupplung');},
  async()=>{await laufLassen('getriebe');await trete('getriebe','gas',.06,.5,.8);await warte(1.8);loslassen('gas');await warte(.4);}]},
 {id:'kraftweg',p:.02,lesen:['#kraftweg .ba-text'],sek:9},station(0),station(4),station(9),
 {id:'systeme',p:.35,sek:14,tun:[system('kuehlung'),system('bremse'),system('elektrik')]},
 {id:ENDE,p:null,sek:4,lesen:[`#${ENDE} .tafel p:not(.klein)`],hoechstens:6,tun:[async()=>{await warte(1);await werkstatt();}]},
].filter(h=>nr(h.id)>=0);
// Kommt ein Abschnitt dazu, den die Liste nicht kennt: hinfahren und lesen lassen
for(const a of AB)if(!HALTE.some(h=>h.id===a.id)){const i=HALTE.findIndex(h=>nr(h.id)>nr(a.id));HALTE.splice(i<0?HALTE.length:i,0,{id:a.id,p:.3,lesen:[`#${a.id} .tafel p:not(.klein)`],hoechstens:8});}
const ziel=h=>()=>h.p==null?D.ruhe(h.id):D.yBei(h.id,typeof h.p==='function'?h.p():h.p);
/** Letzter Abschnitt: seine eigene Vorführung, falls es eine gibt. Sie bekommt {signal, tempo} und liefert ein Promise; beim Anhalten bricht signal ab, dazu abbrechen(), falls vorhanden */
let gast=false;
async function werkstatt(){
 const f=D.werkstatt?.vorfuehren;if(!f)return;const ab=new AbortController();let fertig=false;gast=true;
 try{Promise.resolve(f.call(D.werkstatt,{signal:ab.signal,tempo})).catch(e=>{if(!ab.signal.aborted)console.warn(e);}).then(()=>{fertig=true;});await bis(()=>{soll=null;return fertig;},60);}finally{gast=false;soll=scrollY;if(!fertig){ab.abort();D.werkstatt?.abbrechen?.();}}
}
/** Abschnitt geladen und im Bild? */
const nah=()=>D.ort()?.id===HALTE[k].id&&(calm||Math.abs(D.ys-scrollY)<V()*.03),bmDa=id=>BM[id]?.bereit&&D.bereich==='bereich:'+id&&nah();      // D.ruht() verlangt den Stillstand auf den Punkt, das dauert auf langsamen Geräten viele Sekunden
const DA={animation:()=>D.bereich==='fahren'&&D.fahren&&nah(),teile:nah,motor:()=>bmDa('motor'),getriebe:()=>bmDa('getriebe'),kraftweg:()=>bmDa('kraftweg'),systeme:()=>D.bereich.startsWith('technik:sys')&&$('sys-tasten').children.length&&nah()};
DA[ENDE]??=nah;
/** Schon vor dem Übergang: das Modul des nächsten Abschnitts sollte geladen sein, sonst wartet man dort vor einem leeren Bild */
const VOR={animation:()=>D.fahren,motor:()=>BM.motor?.bereit,getriebe:()=>BM.getriebe?.bereit,kraftweg:()=>BM.kraftweg?.bereit,systeme:()=>D.technik};

// ---------------------------------------------------------------- Ablauf
let k=0,schritt=0,gelesen=0,anteil=0,springt=false,hin=0,ortHalt='',yHalt=0,vorher=null,fremd=false,schirm=null;      // springt: ein Sprung der laufenden Führung ist unterwegs, hin: einer der angehaltenen
async function lauf(){
 const n=++nummer;
 try{for(;k<HALTE.length;k++,schritt=0,gelesen=0,anteil=0)await halt(HALTE[k]);if(n===nummer)ende(true);}
 catch(e){if(e!==HALT){console.warn(e);if(n===nummer)halte();}}
}
async function halt(h){
 let geduld=GEDULD;const uhr=async(fn,max)=>{const t=echt,da=await bis(fn,Math.min(max,geduld));geduld-=echt-t;return da;};
 if(springt){soll=null;D.gehe(ziel(h)());if(!await uhr(()=>Math.abs(scrollY-ziel(h)())<2,5)){D.bleib?.();setze(ziel(h)());}springt=false;await uhr(nah,2);}      // kam der Sprung auf einem trägen Gerät nicht an: jetzt hart, sonst hielte sein spätes Ende die Führung an
 else{if(VOR[h.id]&&wo(scrollY)!==h.id)await uhr(()=>VOR[h.id](),8);
  if(!(h.nach&&gelesen&&scrollY>=ziel(h)()-2&&scrollY<=D.yBei(h.id,h.nach)+2)){let x0=null;await fahre(ziel(h),x=>{if(wo(scrollY)!==h.id)return;x0??=x;anteil=Math.max(anteil,.4*klemm((x-x0)/Math.max(.05,1-x0)));});}}      // schon beim langsamen Weiterrollen angehalten: von dort weiter
 anteil=Math.max(anteil,.4);soll=scrollY;const bereit=!DA[h.id]||await uhr(()=>DA[h.id](),GEDULD);
 if(h.nach)await uhr(nah,1.5);if(h.id==='kraftweg'&&bereit)await warte(.35);             // der Text folgt dem Bild mit kurzem Abstand
 const t0=z-gelesen,ab=anteil,sek=h.sek||(h.lesen?lesezeit(...h.lesen):MIN);
 const lesen=h.kurz??(h.lesen?Math.min(h.hoechstens??99,lesezeit(...h.lesen)):h.tun?0:MIN);
 const fort=()=>{anteil=Math.max(anteil,ab+(1-ab)*klemm((z-t0)/Math.max(sek,lesen)));gelesen=z-t0;};
 mitlauf=fort;
 try{
  // langsam weiterrollen, damit das Bild beim Lesen lebt
  if(h.nach&&!calm){const y0=scrollY,ta=z,T=Math.max(.5,lesen-(z-t0)),d=D.yBei(h.id,h.nach)-ziel(h)();masse=groesse();await jeBild(()=>{const x=klemm((z-ta)/T);if(masse!==groesse()){soll=null;return x>=1;}setze(y0+Math.min(d,Math.max(0,D.yBei(h.id,h.nach)-y0))*x);return x>=1;});soll=scrollY;}
  if(bereit)for(const L=h.tun||[];schritt<L.length;schritt++){try{await L[schritt]();}catch(e){if(e===HALT)throw e;console.warn(e);}}
  const rest=lesen-(z-t0);if(rest>0)await warte(rest);
 }finally{if(mitlauf===fort)mitlauf=null;}
}
let mitlauf=null;
/** erste Station ab einer Scrollposition */
const stationAb=y=>{const i=HALTE.findIndex(h=>ziel(h)()>=y-V()*.1);return i<0?HALTE.length-1:i;};

export function starte(){
 if(app.tief||!D.ready)return;if(zustand!=='aus')ende();vorher={laeuft:antrieb.laeuft,gang:antrieb.wunsch};fremd=false;k=stationAb(scrollY);if(wo(scrollY)===AB[0].id)k=0;schritt=gelesen=anteil=0;z=echt=neuBis=0;
 baue();document.body.classList.add('fuehrung-da');zustand='haelt';platz();alt=performance.now();ortHalt='';cancelAnimationFrame(bild);bild=requestAnimationFrame(takt);los();sag('Rundfahrt läuft');leiste.pause.focus({preventScroll:true});startUhr=performance.now();
}
function los(){zustand='laeuft';kern.fuehrt=true;soll=null;hin=0;ortHalt='';masse=groesse();wach(true);document.body.classList.add('fuehrung-an','fuehrung-kurz');zeige(true);lauf();}
function steh(){                                                                  // alles loslassen, was die Führung gerade hält
 if(springt){D.bleib?.();setze(scrollY);}nummer++;zustand='haelt';kern.fuehrt=springt=false;soll=null;const w=wartet;wartet=null;w?.nein(HALT);loslassen();wach(false);document.body.classList.remove('fuehrung-an');
}
export function halte(){if(zustand!=='laeuft')return;steh();ortHalt=wo(scrollY);yHalt=scrollY;dispatchEvent(new Event('scroll'));zeige(true);sag('Rundfahrt angehalten');}      // das Ereignis weckt raste() in seite.js: nicht im dunklen Szenenwechsel stehen bleiben
const eingriff=halte;
export function weiter(){
 if(zustand!=='haelt'||app.tief)return;if(hin)springt=true;else if(Math.abs(scrollY-yHalt)>V()*.06){const n=stationAb(scrollY);if(n!==k){k=n;schritt=gelesen=anteil=0;}}
 vorher??={laeuft:antrieb.laeuft,gang:antrieb.wunsch};los();sag('Rundfahrt läuft');
}
let sprungNr=0;
/** Was die Leiste zeigt, [Abschnitt, Anteil 0..1]: den Abschnitt im Bild, bei einem Sprung gleich sein Ziel */
function standort(){
 const h=HALTE[Math.min(k,HALTE.length-1)],id=wo(scrollY),laeuft=zustand==='laeuft';
 if(springt||hin||id===h.id&&(laeuft||Math.abs(scrollY-yHalt)<V()*.06)){const M=HALTE.filter(q=>q.id===h.id);return[nr(h.id),(M.indexOf(h)+anteil)/M.length];}
 const i=nr(id),a=AB[i];return[i,laeuft?1:klemm((scrollY-a.y)/Math.max(1,(AB[i+1]?.y??a.y+a.h)-a.y))];
}
/** d Abschnitte vor oder zurück. Läuft die Führung, geht sie dort weiter, sonst bleibt sie dort stehen */
export function sprung(d){
 if(zustand==='aus'||app.tief)return;const lief=zustand==='laeuft',i=klemm(standort()[0]+d,0,AB.length-1),n=HALTE.findIndex(h=>nr(h.id)>=i);if(n<0)return;
 if(lief)steh();else raeume();k=n;schritt=gelesen=anteil=0;if(lief){springt=true;los();}else{ortHalt='';yHalt=ziel(HALTE[k])();const m=hin=++sprungNr,e=performance.now()+1500;D.gehe(yHalt);const w=()=>{if(zustand!=='haelt'||hin!==m)return;if(Math.abs(scrollY-yHalt)<2||performance.now()>e){hin=0;ortHalt=wo(scrollY);return;}requestAnimationFrame(w);};w();zeige(true);}
}
/** Türen zu, Licht aus, Motor und Gang wie vor der Führung */
function raeume(){
 ortHalt='';loslassen();for(const t of offen){const b=taste(t);if(an(b))tat(()=>b.click());}offen.clear();
 if(vorher&&!fremd){if(antrieb.wunsch!==vorher.gang)antrieb.schalte(vorher.gang);if(!vorher.laeuft)antrieb.stopp();else if(!antrieb.laeuft)antrieb.start(true);}vorher=null;fremd=false;
}
export function ende(fertig=false){
 if(zustand==='aus')return;const drin=leiste.el.contains(document.activeElement);steh();raeume();zustand='aus';dispatchEvent(new Event('scroll'));document.body.classList.remove('fuehrung-da','fuehrung-kurz');platz();sag(fertig?'Ende der Rundfahrt':'Rundfahrt beendet');
 if(drin){const a=AB[nr(wo(scrollY))].el;a.tabIndex=-1;a.focus({preventScroll:true});}
}
// Motor in der Pause von Hand bedient: dann bleibt er so
antrieb.hoer((a,grund)=>{if(zustand==='haelt'&&ortHalt&&(grund==='motor'||grund==='wunsch')&&performance.now()-handUhr<700)fremd=true;});
/** Bildschirm am Handy wach halten, solange die Führung läuft */
async function wach(an){try{if(an)schirm??=await navigator.wakeLock?.request('screen');if(!an||zustand!=='laeuft'){const s=schirm;schirm=null;await s?.release();}}catch{schirm=null;}}

// ---------------------------------------------------------------- Eingriff des Besuchers: nur echte Ereignisse (isTrusted) außerhalb der Leiste
let handUhr=-1e9;for(const n of['pointerdown','pointerup','keydown'])addEventListener(n,e=>{if(e.isTrusted&&!inLeiste(e))handUhr=performance.now();},true);
const inLeiste=e=>e.target instanceof Element&&e.target.closest('#fuehrung');
addEventListener('wheel',e=>{if(zustand==='laeuft'&&e.isTrusted)eingriff();},{capture:true,passive:true});
// Ein zweiter Klick auf Play trifft schon das Bild, weil der Knopf dann weg ist: kurz nach dem Start hält Tippen ins Leere nicht an. Rad, Wischen und Tasten gelten sofort
let startUhr=-1e9;const nachklick=e=>e.timeStamp-startUhr<900&&!e.target.closest?.('a,button:not(#rundfahrt),input,select,.bf');
addEventListener('pointerdown',e=>{if(zustand==='laeuft'&&e.isTrusted&&!inLeiste(e)&&!nachklick(e))eingriff();},true);
addEventListener('touchmove',e=>{if(zustand==='laeuft'&&e.isTrusted&&!inLeiste(e))eingriff();},{capture:true,passive:true});
const NEBENBEI=/^(Shift|Control|Alt|AltGraph|Meta|CapsLock|NumLock|ScrollLock|Unidentified|PrintScreen|F\d+|Audio.*|Media.*|Brightness.*)$/;let menue=false;
addEventListener('keydown',e=>{
 menue=$('wege').classList.contains('auf');if(zustand!=='laeuft'||!e.isTrusted||app.tief)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ende();return;}if(NEBENBEI.test(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(inLeiste(e)&&(e.key==='Tab'||e.key==='Enter'||e.key===' '))return;if(e.key===' '&&!e.target.closest?.('button,a,input,select,summary,[tabindex="0"]:not(canvas)'))e.preventDefault();      // Leertaste hält nur an, wie bei jedem Film
 eingriff();},true);
addEventListener('keydown',e=>{if(zustand==='haelt'&&e.key==='Escape'&&!e.defaultPrevented&&!app.tief&&!menue)ende();});
addEventListener('focusin',e=>{if(zustand==='laeuft'&&!eigen&&!gast&&!inLeiste(e)&&e.target.matches?.(':focus-visible'))eingriff();},true);
addEventListener('resize',()=>{soll=null;neuBis=echt+.8;platz();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)halte();});

$('sys-tasten').addEventListener('click',e=>{if(e.isTrusted)document.body.classList.remove('fuehrung-kurz');},true);      // selbst gewählt: mit dem ganzen Text

// ---------------------------------------------------------------- Leiste
const strich=(d,f)=>`<path d="${d}" fill="${f?'currentColor':'none'}" stroke="${f?'none':'currentColor'}" stroke-width="1.8" stroke-linejoin="round"/>`,zeichen=(...p)=>`<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">${p.join('')}</svg>`;
const ZURUECK=zeichen(strich('M13.5 3.5L7 9l6.5 5.5M4.5 3v12')),VORWAERTS=zeichen(strich('M4.5 3.5L11 9l-6.5 5.5M13.5 3v12')),PAUSE=zeichen(strich('M4.5 3h3v12h-3zM10.5 3h3v12h-3z',1)),PLAY=zeichen(strich('M5 2.6v12.8L15.4 9z',1)),ZU=zeichen(strich('M4 4l10 10M14 4L4 14'));
const NAMEN=()=>[...document.querySelectorAll('#wege a')].map(a=>a.textContent.trim());
let leiste=null;
function baue(){
 if(leiste)return;const e=(t,c,p,h)=>{const n=document.createElement(t);if(c)n.className=c;if(h)n.innerHTML=h;p?.append(n);return n;},knopf=(c,h,name,fn)=>{const b=e('button',c,w,h);b.type='button';b.setAttribute('aria-label',name);b.title=name;b.onclick=fn;return b;};
 const w=e('div');w.id='fuehrung';w.setAttribute('role','group');w.setAttribute('aria-label','Rundfahrt');
 const vor=knopf('',ZURUECK,'Voriger Abschnitt',()=>sprung(-1)),pause=knopf('fg-pause','','Pause',()=>zustand==='laeuft'?halte():weiter()),nach=knopf('',VORWAERTS,'Nächster Abschnitt',()=>sprung(1));
 const name=e('span','fg-name',w),weg=e('div','fg-weg',w);weg.setAttribute('role','progressbar');weg.setAttribute('aria-label','Fortschritt der Rundfahrt');weg.setAttribute('aria-valuemin',0);weg.setAttribute('aria-valuemax',100);
 const S=AB.map(()=>e('i','',weg)),zu=knopf('fg-zu',ZU,'Rundfahrt beenden',()=>ende());
 leiste={el:w,vor,pause,nach,name,weg,S,zu,stand:'',lage:''};$('wege').after(w);w.getBoundingClientRect();
}
/** Platz für die Leiste: am Rechner beginnt die Bildfläche der Abschnitte unter ihr, am Handy quer endet sie links von ihr, am Handy hoch steht sie in der Kopfzeile. Erst rufen, wenn zustand stimmt */
const hochkant=matchMedia('(max-width:760px) and (min-height:481px)'),flach=matchMedia('(max-height:480px)');let platzAlt=0;
function platz(){const n=zustand==='aus'||hochkant.matches?0:flach.matches?50:66;if(n===platzAlt)return;platzAlt=n;if(flach.matches)dispatchEvent(new Event('resize'));D.leiste?.(n);}      // resize: das Bedienfeld misst seine Ränder neu
function zeige(sofort=false){
 if(!leiste||zustand==='aus')return;mitlauf?.();const laeuft=zustand==='laeuft',[i,f]=standort();
 const lage=i+'|'+Math.round(f*200),stand=zustand;if(lage===leiste.lage&&stand===leiste.stand&&!sofort)return;
 if(stand!==leiste.stand){leiste.stand=stand;const t=laeuft?'Pause':'Weiter',b=leiste.pause;b.innerHTML=(laeuft?PAUSE:PLAY)+`<span>${t}</span>`;b.title=laeuft?'Pause':'Rundfahrt fortsetzen';b.setAttribute('aria-label',b.title);b.classList.toggle('haupt',!laeuft);}
 if(lage!==leiste.lage){leiste.lage=lage;leiste.S.forEach((s,j)=>{s.style.setProperty('--f',j<i?1:j===i?f.toFixed(3):0);s.classList.toggle('hier',j===i);});const n=NAMEN()[i]||'';if(leiste.name.textContent!==n)leiste.name.textContent=n;leiste.vor.disabled=i<=0;leiste.nach.disabled=i>=AB.length-1;
  leiste.weg.setAttribute('aria-valuenow',Math.round((i+f)/AB.length*100));leiste.weg.setAttribute('aria-valuetext',`${n}, Abschnitt ${i+1} von ${AB.length}`);}
}
const laut=document.createElement('span');laut.className='nur-vorlesen';laut.setAttribute('role','status');document.body.append(laut);const sag=t=>{laut.textContent=t;};

$('rundfahrt')?.addEventListener('click',()=>{if(zustand==='aus')starte();});document.body.classList.add('fuehrung-kann');
D.fuehrung={starte,halte,weiter,ende,sprung,HALTE,get tempo(){return tempo;},set tempo(v){tempo=klemm(+v||1,.1,60);},get geduld(){return GEDULD;},set geduld(v){GEDULD=+v||12;},get zustand(){return zustand;},get abschnitt(){return HALTE[Math.min(k,HALTE.length-1)].id;},get nr(){return k;},get anzahl(){return HALTE.length;},get schritt(){return schritt;},get anteil(){return anteil;},get zeit(){return z;}};
