// Scrollgefühl: innerhalb einer Seite gleitet das Bild weich mit, am Ende steht man an einer Kante. Weiterscrollen zieht erst gegen einen Widerstand, dann blättert die Seite in einer Bewegung um.
// seite.js fragt je Bild folge() nach der gezeigten Stelle y. Alles, was zu sehen ist, hängt an y und am Zug an der Kante, nicht direkt an scrollY:
//   ruhe   nichts bewegt sich, scrollY und y sind gleich
//   hand   der Finger oder sein Schwung scrollt, das macht der Browser. Gerechnet wird mit den Unterschieden von scrollY, nicht mit der Stelle selbst.
//          An der Kante bleibt y stehen, auch wenn der Browser dahinter weiterrollt. Kommt er zur Ruhe, wird scrollY still auf y gesetzt (gleiche).
//   rad    Rad, Touchpad und Tasten: das Skript führt, y läuft einem Ziel nach, scrollY folgt y
//   fahrt  eine zeitlich gestaltete Bewegung: Seitenwechsel, Sprung, Landung an der Kante
//   fremd  jemand anders scrollt (Rollbalken, Suche im Text, Rundfahrt mit kern.fuehrt): y folgt scrollY, danach gleitet die Seite aus dem Übergang zur näheren
// Kein CSS Scroll Snap: auf dem iPhone sind dafür Fehler offen (Schwung in hohen Abschnitten, scrollTo federt zurück, Textsuche), und die Kante wäre dann in jedem Browser eine andere.
import {$,app,calm} from './app.js';
import {kern,canvas,wake} from './viewer.js';

const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,weich=t=>t*t*(3-2*t);
const hoch=matchMedia('(max-width:760px) and (min-height:481px)'),quer=matchMedia('(max-height:480px)');
/** Glättung: Kette gleicher Verzögerungen (kritisch gedämpft), je Zeitschritt genau gelöst. Schießt nie über, hängt nicht an der Bildrate. z[0] folgt dem Ziel, das letzte Glied ist die Ausgabe */
export function kette(z,ziel,w,dt){
 const x=w*dt,e=Math.exp(-x),n=z.length,d=z.map(q=>q-ziel);for(let i=0;i<n;i++){let s=0,f=1;for(let k=0;k<=i;k++){s+=d[i-k]*f;f*=x/(k+1);}z[i]=ziel+s*e;}return z[n-1];}
/** Bewegung über die Zeit T von y0 (Tempo v, Beschleunigung a) nach y1: Bernsteinpolynom, die vielen Stützwerte am Ende bremsen weich ab. Solange die Stützwerte steigen, steigt auch der Weg */
export function bahn(y0,v,a,y1,T,{n=7,an=0}={}){
 const D=y1-y0;if(Math.abs(D)<.01)return{y0:y1,D:0,T:.001,t:0,b:[1,1]};const r=v/D;                        // r > 0: schon in Fahrtrichtung unterwegs
 if(r>0)T=Math.min(T,.62*n/r);else if(r<0)T=Math.min(T,.30*n/-r);let b1=r*T/n;let b2=2*b1+a*T*T/(n*(n-1)*D);if(!b1&&an){b1=an;b2=an*4;}
 b2=b1>=0?klemm(b2,b1,1):klemm(b2,b1,.3);return{y0,D,T,t:0,b:[0,b1,b2,...new Array(n-2).fill(1)]};}
function werte(b,s){let c=b.slice(),n=c.length-1,d1=0,d2=0;for(let k=n;k>0;k--){if(k===2)d2=n*(n-1)*(c[2]-2*c[1]+c[0]);if(k===1)d1=n*(c[1]-c[0]);for(let i=0;i<k;i++)c[i]+=(c[i+1]-c[i])*s;}return[c[0],d1,d2];}

/** AB Abschnitte {id,el,tafel,y,h}, V() Bildhöhe, ort(y), halte(y) nächster Halt bei reduzierter Bewegung, kamera(y) neun Kanäle, schnitt(i): nach Abschnitt i wechselt die Szene im Dunkeln */
export function rollen({AB,V,ort,halte,kamera,schnitt}){
 const END=AB.length-1,A=i=>AB[i].y,E=i=>AB[i].y+Math.max(0,AB[i].h-V()),W=document.documentElement,wege=[...document.querySelectorAll('#wege a')],NAME=i=>wege[i]?.textContent.trim()||'',melder=new EventTarget();
 let y=0,v=0,a=0,z=[0,0,0],ziel=0,seite=0,modus='ruhe',fahrt=null,frei=false;
 let zug=0,g=[0,0],scharf=0,still=0,zuletzt=0,mittel=.0167,sAlt=0,sSoll=0,masse='',bewegt=0,bremst=0,gezeigt=0;               // zug: roh in Bildpunkten an der Kante, g: geglättet, still: seit wann scrollY steht
 const fuehrt=()=>frei||!!kern.fuehrt,sag=(art,d)=>melder.dispatchEvent(new CustomEvent(art,{detail:d}));
 const SCHWELLE=()=>klemm(V()*.108,62,96);                                                            // so weit zieht ein Finger, bis die Seite umblättert

 // ---------------------------------------------------------------- Grundlagen
 let tief=1e9;const lage=()=>klemm(scrollY,0,tief),miss=()=>{tief=Math.max(0,W.scrollHeight-innerHeight);};addEventListener('resize',miss);      // auf dem iPhone federt die Seite über Anfang und Ende hinaus: das Zurückfedern ist kein Scrollen
 const stelle=t=>{const s=Math.round(t);if(Math.abs(scrollY-s)>=1)scrollTo({top:s,behavior:'instant'});sAlt=sSoll=lage();};
 /** Der Browser steht woanders als das Bild: still nachführen */
 const gleiche=()=>stelle(fahrt?fahrt.y0+fahrt.D:ziel);
 /** Das Bild steht, der Browser rollt hinter der Kante noch bis zu zwei Sekunden unsichtbar weiter und würde den nächsten Tipp verschlucken: Schwung beenden. Zwei Bilder ohne Scrollen genügen, ein neuer Finger hebt es sofort auf */
 function bremse(){if(bremst||finger)return;bremst=2;W.style.overflowY='hidden';setTimeout(rollfrei,400);}
 function rollfrei(){if(bremst)W.style.overflowY='';bremst=0;}
 function anlauf(n){z=n===3?[y+v/20,y+v/20,y]:[y+v/42,y];if(modus==='rad'&&n===3){const hi=Math.max(y,ziel),lo=Math.min(y,ziel);z=z.map(q=>klemm(q,Math.min(lo,y),Math.max(hi,y)));}}
 function nimm(m){if(m===modus)return;if(m==='rad')sSoll=lage();modus=m;fahrt=null;anlauf(m==='rad'?3:2);bewegt=performance.now();}
 function setze(q){y=klemm(q,0,A(END));v=a=zug=scharf=0;g=[0,0];fahrt=null;const o=ort(y);seite=o.u>.5?o.i+1:o.i;ziel=y;modus=o.u>0?'fremd':'ruhe';anlauf(2);miss();sAlt=sSoll=lage();still=performance.now();marke(seite);
  merk=einzel=null;if(still-strom.t<500)sperre={seit:still,q:strom.q,ganz:true};}                          // weit gesprungen, während das Touchpad noch ausläuft: der Rest zählt am Ziel nicht
 function marke(i){wege.forEach((l,j)=>{if(j===i){if(l.getAttribute('aria-current')!=='true')l.setAttribute('aria-current','true');}else l.removeAttribute('aria-current');});if($('wo').textContent!==NAME(i))$('wo').textContent=NAME(i);}

 // ---------------------------------------------------------------- Fahrten
 /** Dauer eines Seitenwechsels nach dem Weg der Kamera */
 function dauer(i,j){if(schnitt(Math.min(i,j)))return .9;try{const p=kamera(i<j?E(i):A(i)).slice(),q=kamera(i<j?A(j):E(j)).slice(),w=Math.abs(q[0]-p[0])/100+Math.abs(q[1]-p[1])/60+Math.abs(q[2]-p[2])*.7+Math.hypot(q[3]-p[3],q[4]-p[4],q[5]-p[5])*.25;return klemm(.76+.2*w,.82,1.08);}catch{return .9;}}
 function starte(y1,T,o={}){fahrt=Object.assign(bahn(y,v,a,y1,T,o),{wechsel:null,hand:modus==='hand',nach:0,gegen:0},o.mit);if(modus!=='rad'&&modus!=='fahrt')sSoll=lage();modus='fahrt';bewegt=performance.now();wake();}
 /** Seite umblättern. d: 1 weiter, -1 zurück */
 function blaettere(d,quelle){
  const von=seite,nach=seite+d;scharf=0;if(nach<0||nach>END){zug=0;return false;}
  seite=nach;const y1=d>0?A(nach):E(nach);ziel=y1;zug=0;marke(nach);if(kontakt)kontakt.los=true;
  if(calm){y=halte(y1);z=[y,y];v=0;g=[0,0];if(modus!=='hand'){modus='ruhe';gleiche();}blende();}
  else starte(y1,dauer(von,nach),{an:.022,mit:{wechsel:{von,nach,d},g0:g[1]}});
  if(quelle==='hand'&&!calm&&navigator.userActivation?.hasBeenActive)try{navigator.vibrate?.(10);}catch{}
  sag('wechsel',{von:AB[von].id,nach:AB[nach].id,richtung:d,quelle,dauer:calm?0:fahrt.T});return true;}
 /** während des Wechsels zurückgezogen: umkehren */
 function umkehren(){const w=fahrt.wechsel,h=fahrt.hand,d=-w.d,y1=d>0?A(w.von):E(w.von);const weg=Math.abs(y1-y)/V();seite=w.von;ziel=y1;marke(seite);starte(y1,klemm(.42+.45*weg,.42,.85),{mit:{wechsel:{von:w.nach,nach:w.von,d,mit:true},hand:h}});sag('wechsel',{von:AB[w.nach].id,nach:AB[w.von].id,richtung:d,quelle:'umkehr',dauer:fahrt.T});}
 /** während des Wechsels weitergescrollt: den Rest schneller fahren */
 function eilen(){if(fahrt.eilig)return;const rest=fahrt.T-fahrt.t,alt=fahrt;if(rest<.12)return;Object.assign(alt,bahn(y,v,a,alt.y0+alt.D,Math.max(.2,rest*.58)),{eilig:true});}
 /** von selbst an eine Stelle gleiten; auch über mehrere Seiten */
 function fahre(y1,quelle='ruf'){
  y1=klemm(y1,0,A(END));const o=ort(y1),j=o.u>.5?o.i+1:o.i,von=seite;zug=scharf=0;
  if(app.sofort||calm){scrollTo({top:y1,behavior:'instant'});const fern=von!==j;setze(y1);if(calm&&fern&&quelle!=='ruhe')blende();if(calm)y=halte(y1);if(fern)sag('wechsel',{von:AB[von].id,nach:AB[j].id,richtung:Math.sign(j-von),quelle,dauer:0});return;}
  if(modus==='hand')v=0;modus='ruhe';seite=j;ziel=y1;marke(j);const d=Math.abs(y1-y)/V();starte(y1,klemm(.5+.42*d,.45,1.5),{mit:{hand:false,wechsel:von!==j?{von,nach:j,d:Math.sign(j-von),lang:true}:null}});if(von!==j)sag('wechsel',{von:AB[von].id,nach:AB[j].id,richtung:Math.sign(j-von),quelle,dauer:fahrt.T});}
 function blende(){for(const e of[canvas,AB[seite].tafel])e.animate?.([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});}

 // ---------------------------------------------------------------- Finger: der Browser scrollt, hier wird nur mitgelesen
 let kontakt=null,finger=0,spur=[],fingerY=0;
 const nahKante=q=>({oben:q<=A(seite)+V()*.05,unten:q>=E(seite)-V()*.05});
 addEventListener('touchstart',e=>{
  finger=e.touches.length;if(app.tief||finger>1){if(kontakt)kontakt.los=true;return;}
  const o=ort(y);if(fahrt?.wechsel&&!fahrt.wechsel.lang||fahrt&&o.u>0)fahrt.hand=true;else if(fahrt||modus==='rad'){marke(seite=o.i);ziel=klemm(y+v*.02,A(seite),E(seite));nimm('hand');}
  // Steht der Browser noch hinter der Kante, wird hier nichts gesetzt: auf dem iPhone überschreibt der aufliegende Finger es wieder. Nur am Anfang und Ende des Dokuments ginge es sonst nicht weiter
  if(modus!=='fremd'&&!app.sofort&&!fuehrt()&&(scrollY<V()||scrollY>A(END)-V()))gleiche();miss();sAlt=lage();still=performance.now();fingerY=e.touches[0].clientY;
  const k=nahKante(ziel);kontakt={kante:k,los:false,weg:0,y:fingerY,bilder:0};zug=0;scharf=0;spur=[[e.timeStamp,fingerY]];W.classList.add('rollt');bewegt=still;if(bremst)rollfrei();
 },{capture:true,passive:true});
 let gesehen=null;const neu1=e=>e!==gesehen&&!!(gesehen=e);
 const zieht=e=>{if(!neu1(e)||e.touches.length!==1)return;const q=e.touches[0].clientY;if(kontakt)kontakt.weg=Math.max(kontakt.weg,Math.abs(q-kontakt.y));spur.push([e.timeStamp,q]);if(spur.length>12)spur.shift();};
 const los=e=>{if(!neu1(e))return;finger=e.touches.length;if(finger||!kontakt)return;if(kontakt.weg<8)kontakt.los=true;                                       // nur getippt: das blättert nicht um, auch wenn davor noch Schwung war
  const t=e.timeStamp,L=spur.filter(q=>t-q[0]<110),f=L.length>1&&t-L.at(-1)[0]<70?-(L.at(-1)[1]-L[0][1])/Math.max(8,L.at(-1)[0]-L[0][0])*1000:0;            // Tempo des Fingers beim Loslassen, Bildpunkte je Sekunde, positiv = weiter
  if(modus==='hand')lies(lage()-sAlt,true);const d=Math.sign(zug);if(d&&!kontakt.los&&(d>0?kontakt.kante.unten:kontakt.kante.oben)&&f*d>330&&Math.abs(zug)>9)loese(d);};
 const loese=d=>{scharf=d;zug=d*Math.max(Math.abs(zug),SCHWELLE()*1.25);};
 const ab=e=>{if(!neu1(e))return;finger=e.touches.length;if(!finger&&kontakt)zug=0;};
 // Verschwindet das berührte Element beim Umblättern, meldet der Browser das Ende nur noch dort: darum am Fenster und am Element selbst zuhören
 const hoere=q=>{q.addEventListener('touchmove',zieht,{capture:true,passive:true});q.addEventListener('touchend',los,{capture:true,passive:true});q.addEventListener('touchcancel',ab,{capture:true,passive:true});};hoere(window);
 const gehoert=new WeakSet();addEventListener('touchstart',e=>{if(!gehoert.has(e.target)){gehoert.add(e.target);hoere(e.target);}},{capture:true,passive:true});
 /** dS: so weit hat der Browser seit dem letzten Bild gescrollt */
 function lies(dS,nur){
  sAlt=lage();if(!kontakt)return;const jetzt=performance.now();
  if(finger&&spur.length){const f=Math.abs(spur.at(-1)[1]-fingerY);fingerY=spur.at(-1)[1];if(Math.abs(dS)>f+V()*.2)return;}      // springt weiter als der Finger: das war der Browser
  if(scharf||kontakt.los&&!finger)return;                                                                     // Schwung nach dem Umblättern zählt nicht mehr
  let q=ziel+zug+dS;if(!finger&&kontakt.grenze!=null)q=dS>0?Math.min(q,Math.max(ziel,kontakt.grenze)):Math.max(q,Math.min(ziel,kontakt.grenze));const u=klemm(q,A(seite),E(seite));zug=q-u;ziel=u;if(!zug){kontakt.seit=0;return;}kontakt.seit||=jetzt;
  const d=Math.sign(zug),an=d>0?kontakt.kante.unten:kontakt.kante.oben;if(seite+d<0||seite+d>END){zug=0;return;}
  if(!finger&&!nur&&!an){zug=0;return;}                                                               // Schwung endet an der Kante
  if(!kontakt.los&&(an?Math.abs(zug)>=SCHWELLE():Math.abs(zug)>=SCHWELLE()*1.7&&jetzt-kontakt.seit>220))loese(d);}      // in der Seite begonnen: nur wer an der Kante bewusst weiterzieht, blättert mit demselben Finger um

 // ---------------------------------------------------------------- Rad und Touchpad
 let strom={t:-1e9,d:0,b:0,q:0,n:0,fein:false,spitze:0,tief:0,hoch:0},sperre=null,letzterZug=0,merk=null,einzel=null,frei0=0,frei0t=-1e9;
 // strom.q: Tempo in Bildpunkten je ms, über die Zeit gemittelt, damit zusammengefasste Ereignisse nicht wie ein neuer Impuls aussehen. sperre {seit,q}: Schwung ist an der Kante oder beim Umblättern verbraucht
 // merk: letzter Zug, der nicht gereicht hat, zählt beim nächsten Mal noch mit. einzel: ein Ereignis allein, vielleicht die Raste eines Rades mit kleinen Schritten
 const rollbar=(e,d)=>{for(let n=e.target instanceof Element?e.target:null;n&&n!==document.body&&n!==W;n=n.parentElement){if(n.scrollHeight<=n.clientHeight+1)continue;const o=getComputedStyle(n).overflowY;if(o!=='auto'&&o!=='scroll')continue;if(d<0?n.scrollTop>0:n.scrollTop+n.clientHeight<n.scrollHeight-1)return true;}return false;};
 addEventListener('wheel',e=>{
  const art=e.deltaMode;                                                                              // zuerst lesen, dann liefert Firefox Zeilen und das Mausrad ist sicher zu erkennen
  if(app.tief||e.ctrlKey||app.sofort||!bereit||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
  const d=Math.sign(e.deltaY);if(e.shiftKey)return;
  const uhr=performance.now(),jetzt=uhr-e.timeStamp<1500&&e.timeStamp<=uhr?e.timeStamp:uhr,px=e.deltaY*(art===1?33.4:art===2?V()*.85:1),b=Math.abs(px),wd=Math.abs(e.wheelDeltaY||0);      // Zeit des Ereignisses: ein langsames Bild ist keine Pause
  // Neuer Impuls? Nach einer Pause, in der Gegenrichtung, oder wenn die Werte eines Touchpads nach dem Abklingen wieder deutlich steigen
  const pause=jetzt-strom.t;let neu=d!==strom.d||pause>(strom.fein&&b<=strom.b?380:170);const start=neu;strom.t=jetzt;strom.d=d;strom.n=start?1:strom.n+1;
  const q=b/(start?16.7:Math.max(8,pause));strom.q=start?q:strom.q+(q-strom.q)*(1-Math.exp(-Math.max(8,pause)/34));
  // Mausrad mit Rasten: große Schritte, immer gleich groß, in jeder Zoomstufe des Browsers mindestens 120 Einheiten je Raste. Ein Touchpad beginnt klein und ändert jeden Wert
  if(start)strom.fein=false;if(art!==1&&((wd||b*1.2)*devicePixelRatio<110||b*devicePixelRatio<20||Math.abs(wd-3*b)<1||!start&&strom.b&&Math.abs(b/strom.b-Math.round(b/strom.b))>.02&&Math.abs(strom.b/b-Math.round(strom.b/b))>.02))strom.fein=true;strom.b=b;const stufe=!strom.fein;
  if(neu)Object.assign(strom,{spitze:q,tief:q,hoch:0});else if(!stufe){const s=strom.q;if(s>=strom.spitze){strom.spitze=s;strom.tief=s;}else strom.tief=Math.min(strom.tief,s);
   if(strom.tief<strom.spitze*.5&&s>strom.tief*1.8+.2){if(++strom.hoch>=2)neu=true;}else strom.hoch=0;if(e.momentum===false&&strom.nachlauf)neu=true;if(neu)Object.assign(strom,{spitze:s,tief:s,hoch:0});}
  strom.nachlauf=!!e.momentum;
  if(rollbar(e,d)){sperre={seit:jetzt,q:strom.q};return;}                                                     // ein rollender Bereich unter dem Zeiger ist zuerst dran
  if(calm){                                                                                           // reduzierte Bewegung: in der Seite scrollt der Browser, erst der Schritt über die Kante gehört dem Skript
   frei0=jetzt-frei0t>140?scrollY:d>0?Math.max(frei0,scrollY):Math.min(frei0,scrollY);frei0t=jetzt;const k=d>0?E(seite):A(seite);
   if((k-frei0)*d>b+1){frei0+=px;if(modus==='ruhe')kontakt=null;return;}ziel=klemm(frei0,A(seite),E(seite));frei0=k;}
  e.preventDefault();if(sperre){sperre.q=Math.max(sperre.q,strom.q);if(e.momentum)return;}ruck(px,d,stufe,neu,jetzt,b);
 },{capture:true,passive:false});
 const rest0=d=>((d>0?E(seite):A(seite))-ziel)*d;let takt=24;                                           // takt: Schnelligkeit der Glättung, Mausrad 24, Touchpad 38 (liefert selbst schon weiche Werte), Bildtasten 14
 const sperr=(jetzt,ganz)=>{sperre={seit:jetzt,q:strom.q,ganz};};
 function ruck(px,d,stufe,neu,jetzt,b,w=stufe?24:38){
  bewegt=performance.now();wake();einzel=null;
  if(modus==='fahrt'&&fahrt.wechsel&&!fahrt.wechsel.lang){const w=fahrt.wechsel;
   if(d===w.d){if(neu||stufe&&fahrt.t>fahrt.T*.5)sperre=null;if(!sperre){fahrt.nach+=px;eilen();}}else{if(neu)fahrt.gegen=0;fahrt.gegen+=b;if(stufe||fahrt.gegen>36){sperr(jetzt);umkehren();}}return;}
  if(modus!=='rad'){let o=ort(y);
   if(o.u>0){const j=d>0?o.i+1:o.i,y1=d>0?A(j):E(j);                                                  // mitten im Übergang (Sprung über den Wegweiser, Rundfahrt): daraus wird ein gewöhnlicher Seitenwechsel in die Richtung der Eingabe
    if(Math.abs(y1-y)>.6){fahre(y1,'rad');if(fahrt)fahrt.wechsel={von:d>0?o.i:o.i+1,nach:j,d,mit:true};sperr(jetzt);return;}
    y=ziel=y1;v=a=0;fahrt=null;modus='ruhe';marke(seite=j);}
   else if(modus!=='ruhe'){marke(seite=o.i);ziel=klemm(calm?ziel:y+v*.04,A(seite),E(seite));}zug=0;nimm('rad');}
  letzterZug=bewegt;if(neu&&rest0(d)>.5)sperre=null;if(sperre?.ganz&&!stufe&&rest0(d)>.5)return;                           // Nachlauf des Touchpads nach dem Umblättern
  const kante=d>0?E(seite):A(seite),rest=rest0(d);takt=w;
  if(rest>.5){zug=0;merk=null;ziel=d>0?Math.min(kante,ziel+px):Math.max(kante,ziel+px);if(Math.abs(kante-ziel)<.5){ziel=kante;sperr(jetzt);}return;}
  if(zug&&Math.sign(zug)!==d)zug=0;if(seite+d<0||seite+d>END)return;
  if(sperre){const seit=jetzt-sperre.seit,steht=Math.abs(y-kante)<5;if(neu&&(steht||seit>200))sperre=null;else if(stufe?seit>300&&steht:seit>380&&strom.q>sperre.q*.72&&strom.q>.18)sperre=null;else return;}
  const S=SCHWELLE();if(!zug)zug=alt(d,jetzt);zug+=stufe?d*Math.max(b,neu?S:S*.55):px;if(neu&&!stufe)einzel={d,b,t:bewegt};if(Math.abs(zug)>=S*(stufe?.98:.92))reisst(d,jetzt);}
 const reisst=(d,jetzt)=>{merk=null;zug=d*SCHWELLE()*1.25;scharf=d;sperr(jetzt,true);};
 /** Rest des letzten Zugs in dieselbe Richtung, wenn er noch nicht lange her ist */
 const alt=(d,jetzt)=>{const m=merk;merk=null;return m&&m.d===d&&performance.now()-m.t<900?d*m.z*.7:0;};
 /** Ein Ereignis blieb allein. Das ist kein Touchpad, sondern ein Rad mit kleinen Schritten: eine Raste blättert um, von sehr feinen Schritten zwei */
 function allein(){const{d,b}=einzel;einzel=null;const S=SCHWELLE();if(modus!=='rad'||scharf||b<3.5||rest0(d)>.5)return;zug=d*(Math.abs(zug)+(b<18?S*.55:S));letzterZug=performance.now();if(Math.abs(zug)>=S*.92)reisst(d,letzterZug);}

 // ---------------------------------------------------------------- Tasten
 const FELD='input,select,textarea,[contenteditable],[role=slider],[role=radio],[role=listbox],[role=tab]',KNOPF='button,a,summary,label,[role=button],[role=switch]';let halt=0;
 document.addEventListener('keydown',e=>{
  if(app.tief||app.sofort||!bereit||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target instanceof Element?e.target:document.body,leer=e.key===' ';
  if(t.closest(FELD)||leer&&t.closest(KNOPF))return;const d={ArrowDown:1,ArrowUp:-1,PageDown:1,PageUp:-1,' ':e.shiftKey?-1:1,Home:-1,End:1}[e.key];if(!d||e.shiftKey&&!leer)return;
  e.preventDefault();const jetzt=performance.now();if(e.key==='Home'||e.key==='End'){if(!e.repeat)sprung(e.key==='Home'?0:A(END));return;}
  const gross=leer||e.key.startsWith('Page'),px=d*(gross?V()*.86:e.repeat?62:110);sperre=null;strom.t=-1e9;
  if(modus==='fahrt'&&fahrt.wechsel&&!fahrt.wechsel.lang){if(d!==fahrt.wechsel.d){if(!e.repeat)umkehren();}else if(!e.repeat){fahrt.nach+=px;eilen();}return;}
  const kante=d>0?E(seite):A(seite),an=modus!=='fremd'&&Math.abs(ziel-kante)<1;if(!an)halt=jetzt;else if(e.repeat&&jetzt-halt<420)return;       // gehaltene Taste: an der Kante kurz stehen bleiben
  ruck(px,d,true,true,jetzt,an?SCHWELLE():Math.abs(px),gross?14:24);if(e.repeat)halt=jetzt;});
 let sprung=q=>fahre(q);

 // ---------------------------------------------------------------- Je Bild
 let bereit=false,fuehrtAlt=false,leise=0;
 /** ist: die Stelle, die seite.js zuletzt gezeigt hat (hat sie jemand von außen gesetzt, geht es von dort weiter), jetzt: Zeit des Bildes in ms */
 function folge(ist,jetzt){
  const roh=klemm((jetzt-zuletzt)/1000,0,1);zuletzt=jetzt;const dt=Math.min(roh,.1),m=[V(),A(END),AB[1].y].join();mittel+=(Math.min(roh,.25)-mittel)*.12;const db=Math.min(roh,Math.max(.04,mittel*2));
  if(!bereit||ist!==gezeigt||m!==masse){
   const o=ort(ist),mitten=bereit&&m!==masse&&!app.sofort&&!fuehrt()&&/hand|rad|fahrt/.test(modus)&&(o.i!==seite||o.u>0);bereit=true;masse=m;if(app.sofort)scharf=0;
   if(mitten){const q=o.i<seite?A(seite):E(seite);stelle(q);setze(q);if(kontakt){kontakt.los=true;modus='hand';bremse();}}else setze(ist);}               // Handy gedreht, während die Seite umblättert: gleich auf der neuen stehen
  if(bremst===1){rollfrei();if(modus==='hand'&&!finger)gleiche();}else if(bremst)bremst--;
  if(app.sofort){const s=klemm(scrollY,0,A(END));if(s!==y||fahrt||zug)setze(s);sAlt=sSoll=lage();v=0;legen();return gezeigt=y;}
  const s=lage(),dS=s-sAlt;if(dS)still=jetzt;
  // Wer bewegt die Seite?
  const fuehre=modus==='rad'||modus==='fahrt'&&!fahrt.hand;
  if(fuehre&&(Math.abs(s-sSoll)>2||kern.fuehrt&&modus==='rad')){nimm('fremd');}
  else if(modus==='ruhe'&&dS)nimm(kontakt&&!fuehrt()&&(finger||jetzt-bewegt<1200||kontakt.weg>8&&kontakt.bilder<6)?'hand':'fremd');
  else if(modus==='hand'&&fuehrt())nimm('fremd');                                                       // wie weit scrollY springt, sagt hier nichts: nach einem langen Bild sind es im Schwung leicht mehrere Seiten
  if(kontakt&&!finger)kontakt.bilder++;
  else if(modus==='fremd'&&finger&&kontakt&&!fuehrt()){const o=ort(y);if(o.u>0){const w=s-(kontakt.ab??=s-dS);if(Math.abs(w)>5){fahre(w>0?A(o.i+1):E(o.i),'ruhe');fahrt.hand=true;}}else{marke(seite=o.i);ziel=y;nimm('hand');kontakt.kante=nahKante(y);}}      // mitten im Übergang erst die Wischrichtung abwarten
  if(!!kern.fuehrt!==fuehrtAlt){fuehrtAlt=!!kern.fuehrt;if(fuehrtAlt&&modus==='fahrt'&&fahrt.t>0)nimm('fremd');}
  const zielAlt=ziel;if(modus==='hand'){if(dS)lies(dS);else if(!finger&&zug&&!scharf&&jetzt-still>50)zug=0;}
  else if(modus==='fahrt'&&fahrt.hand)weiterGezogen(dS);
  else if(modus==='rad'){if(einzel&&performance.now()-einzel.t>90)allein();if(zug&&!scharf&&jetzt-letzterZug>(strom.fein?150:210)){merk={d:Math.sign(zug),z:Math.abs(zug),t:performance.now()};zug=0;}}
  if(modus!=='hand'&&!(modus==='fahrt'&&fahrt.hand))sAlt=s;
  leise=calm?+fuehrt():klemm(leise+(fuehrt()?dt:-dt)*3);
  // Zug an der Kante
  const wg=scharf?(modus==='hand'?46:30):zug?(modus==='hand'?46:26):fahrt?.wechsel?7.5:15;kette(g,zug,wg,dt);if(!zug&&Math.abs(g[1])<.2&&Math.abs(g[0])<.2)g=[0,0];
  if(scharf&&(Math.abs(g[1])>=SCHWELLE()*.9||calm))blaettere(scharf,modus);
  // Bewegung
  const y0=y;
  if(modus==='fahrt')schritt(db);
  else if(calm){if(modus==='fremd')ziel=klemm(s,0,A(END));y=halte(ziel);v=0;if(modus==='rad'){stelle(ziel);if(!zug)modus='ruhe';}}
  else if(modus==='hand'){y=kette(z,ziel,42,dt);v=(z[0]-y)*42;a=0;landung();}
  else if(modus==='rad'){const w=takt;y=kette(z,ziel,w,dt);v=(z[1]-y)*w;a=(z[0]-2*z[1]+y)*w*w;stelle(y);}
  else if(modus==='fremd'){ziel=klemm(s,0,A(END));if(Math.abs(ziel-y)>V()*4){y=ziel;z=[y,y];}y=kette(z,ziel,fuehrt()?30:22,dt);v=(z[0]-y)*22;a=0;if(Math.abs(ziel-y)<.02&&Math.abs(z[0]-ziel)<.02){y=ziel;z=z.map(()=>y);v=0;}}      // ganz ankommen: ein Rest von 1e-12 läge noch im Abschnitt davor
  else{y=ziel;v=a=0;}
  if(modus==='hand'&&dS&&!finger&&!zug&&!scharf&&ziel===zielAlt&&(calm||Math.abs(y-ziel)<.5))bremse();
  zurRuhe(jetzt,s);if(Math.abs(y-y0)>.01||zug||g[1]||modus!=='ruhe')bewegt=jetzt;legen();return gezeigt=y;}
 function schritt(dt){
  const f=fahrt;f.t+=dt;const s=Math.min(1,f.t/f.T),[w,w1,w2]=werte(f.b,s);y=klemm(f.y0+f.D*w,0,A(END));v=f.D*w1/f.T;a=f.D*w2/f.T/f.T;const ende=f.y0+f.D;
  // weitergescrollt: nicht erst anhalten, sondern in die neue Seite hineingleiten
  const mit=f.wechsel&&!f.wechsel.lang&&f.nach*f.wechsel.d>8?klemm(ende+f.wechsel.d*Math.min(Math.abs(f.nach),V()*.8),A(seite),E(seite)):ende,nah=Math.abs(ende-y)<V()*.03;
  if(s<1&&!(nah&&mit!==ende)){if(!f.hand)stelle(y);return;}
  if(s>=1){y=ende;}const fertig=f.wechsel,hand=f.hand;ziel=mit;fahrt=null;modus=hand?'hand':'rad';takt=24;anlauf(hand?2:3);if(mit===ende){v=a=0;z=z.map(()=>y);}if(!hand)stelle(y);
  if(fertig)sag('angekommen',{id:AB[seite].id});}
 /** ein neuer Finger, während die Seite umblättert */
 function weiterGezogen(dS){sAlt=lage();if(!kontakt||kontakt.los||!dS||!fahrt.wechsel)return;const d=fahrt.wechsel.d;if(dS*d>0){kontakt.grenze??=d>0?A(seite)+V()*.8:E(seite)-V()*.8;fahrt.nach+=dS;fahrt.gegen=0;if(fahrt.nach*d>12)eilen();}else{fahrt.gegen-=dS*d;if(fahrt.gegen>40){kontakt.los=true;umkehren();}}}
 /** Schwung kurz vor der Kante: rechtzeitig weich abbremsen, statt dort hart stehen zu bleiben */
 function landung(){if(finger||!kontakt||kontakt.los||zug||Math.abs(v)<120)return;let k=v>0?E(seite):A(seite);if(kontakt.grenze!=null)k=v>0?Math.min(k,kontakt.grenze):Math.max(k,kontakt.grenze);const rest=(k-y)*Math.sign(v);if(rest<2||rest>Math.abs(v)*.2||Math.abs(ziel-k)>1&&Math.abs(v)*.3<rest)return;const h={hand:true,landung:true};starte(k,2.6*rest/Math.abs(v),{n:5,mit:h});ziel=k;}
 function zurRuhe(jetzt,s){
  if(modus==='hand'){if(!finger&&jetzt-still>150&&!zug&&Math.abs(g[1])<.5&&(calm||Math.abs(y-ziel)<.3)){gleiche();if(!calm)y=ziel;modus='ruhe';kontakt=null;}}
  else if(modus==='rad'){if(!zug&&Math.abs(g[1])<.5&&Math.abs(y-ziel)<.25&&Math.abs(v)<4){y=ziel;stelle(y);modus='ruhe';}}
  else if(modus==='fremd'&&!fuehrt()&&!finger){const o=ort(ziel);if(o.u>0){if(jetzt-still>480){sSoll=sAlt=s;fahre(o.u<.5?E(o.i):A(o.i+1),'ruhe');}}else if(jetzt-still>120&&(calm||Math.abs(y-ziel)<.4)){if(!calm)y=ziel;seite=o.i;modus='ruhe';}}
  if(modus==='fremd'){const o=ort(ziel),i=o.u>.5?o.i+1:o.i;if(i!==seite){const von=seite;seite=i;marke(i);sag('wechsel',{von:AB[von].id,nach:AB[i].id,richtung:Math.sign(i-von),quelle:'fremd',dauer:0});}}}

 // ---------------------------------------------------------------- Aussehen: Tafeln, Zug am Bild, Hinweis an der Kante
 quer.addEventListener('change',()=>{for(const[e,m]of stand)for(const k in m)if(!k.startsWith('--'))e.style[k]='';stand.clear();});
 const kante=document.createElement('button');kante.id='kante';kante.type='button';kante.hidden=true;kante.innerHTML='<span></span><i></i>';kante.onclick=()=>weiter();$('inhalt').after(kante);
 const oben=document.createElement('div');oben.id='kante-oben';oben.setAttribute('aria-hidden','true');oben.hidden=true;oben.innerHTML='<span></span><i></i>';$('inhalt').after(oben);
 const NAHT=.34,stand=new Map(),schreib=(e,k,w)=>{let m=stand.get(e);if(!m)stand.set(e,m={});if(m[k]===w)return;m[k]=w;k.startsWith('--')?w===''?e.style.removeProperty(k):e.style.setProperty(k,w):e.style[k]=w;};
 const px=x=>Math.abs(x)<.05?'':'0 '+x.toFixed(2)+'px',zahl=x=>x>=.999?'1':x<=.001?'0':x.toFixed(3);
 function legen(){
  const o=ort(y),H=V(),S=SCHWELLE(),w=fahrt?.wechsel,G=klemm(H*.066,34,56),gabe=calm?0:G*(1-Math.exp(-Math.abs(g[1])/(1.15*S)))*Math.sign(g[1]),weg=klemm(H*.15,64,130),jetzt=performance.now();
  const rollt=finger>0||modus!=='ruhe'||o.u>0||jetzt-bewegt<700;if(rolltAlt!==rollt||W.classList.contains('rollt')!==rollt){W.classList.toggle('rollt',rolltAlt=rollt);if(rollt)platz();}
  const sz=o.u>0&&o.u<.66&&schnitt(o.i);if(sz!==schnittAn)W.classList.toggle('schnitt',schnittAn=sz);
  const p0=calm?ziel:y,hub=i=>!hoch.matches||i===0||i===END?0:(1-leise)*36*weich(klemm((p0-E(i)+64)/64));           // am Handy hebt sich die Seite am Ende und gibt den Platz für den Hinweis frei
  for(let i=0;i<=END;i++){const t=AB[i],q=i===o.i?klemm(o.u/NAHT):i===o.i+1?klemm((1-o.u)/NAHT):1,da=1-q,vor=i===o.i?-1:1;                 // q: 0 aufgesetzt, 1 weg
   const x0=q>=1?0:vor*weg*q-(w&&w.nach===i&&!w.mit?0:gabe*(1-q)),x=t.x=(x0<0?-hoechstens(-x0,t.platz):x0)-(q>=1?0:hub(i)),mit=quer.matches&&t.tafel.querySelector(':scope>.ba-motor,:scope>.ba-getriebe'),feld=mit&&document.querySelector(`body>.bf[data-station="${t.id}"]`);
   schreib(t.tafel,'--da',zahl(da));if(t.stumm!==da<.4)t.tafel.classList.toggle('stumm',t.stumm=da<.4);if(t.fort!==(da<=0))t.tafel.classList.toggle('fort',t.fort=da<=0);
   schreib(t.tafel,'translate',mit?'':px(x));if(mit){schreib(mit,'translate',px(x));if(feld){schreib(feld,'translate',px(x));schreib(feld,'opacity',da>=1?'':zahl(da));schreib(feld,'pointerEvents',da<.4?'none':'');}}
   const n=da<=0||da>=1?1:klemm((da-.3)/.7);if(t.nach!==n){t.nach=n;t.tafel.classList.toggle('folgt',n<1);schreib(t.tafel,'--na',n<1?zahl(n):'');schreib(t.tafel,'--ns',n<1&&vor>0?((1-n)*24).toFixed(1)+'px':'');}}
  // Bild: gibt am Zug etwas nach; wechselt die Szene im Dunkeln, geht das alte Bild in Scrollrichtung ab und das neue kommt von dort
  let b=-.55*gabe;if(o.u>0&&!calm&&schnitt(o.i)){const k=o.u<.5?-((o.u/.5)**2):((1-o.u)/.5)**2;b+=k*H*.06;}
  schreib(canvas,'translate',px(b));if(b!==bildAlt){bildAlt=b;for(const e of document.querySelectorAll('.schilder,.kw-schilder'))schreib(e,'translate',px(b));}
  // Hinweis
  const vorn=w&&w.d>0&&!w.lang,f=vorn?1:klemm(g[1]/(S*.9)),an=o.i>=END?0:(1-leise)*(o.u>0?1-klemm(o.u/.3):klemm((p0-E(o.i)+H*.16)/(H*.09)));
  if(o.i===0){if(startLink??=document.querySelector('#start .weiter'))schreib(startLink,'--zug',zahl(o.u>0&&!vorn?0:f));}
  const zeigt=o.i>0&&an>.01;if(kante.hidden===zeigt)kante.hidden=!zeigt;if(zeigt){const n='Weiter: '+NAME(o.i+1);if(kante.firstChild.textContent!==n)kante.firstChild.textContent=n;if(kante.dataset.ab!==AB[o.i].id)kante.dataset.ab=AB[o.i].id;schreib(kante,'opacity',zahl(an));schreib(kante,'pointerEvents',an<.6?'none':'');schreib(kante,'--zug',zahl(f));schreib(kante,'translate',calm?'':px((1-an)*10-gabe*.35));}
  const W1=w&&w.d<0&&!w.lang,fo=W1?1:klemm(-g[1]/(S*.9)),ao=W1?1-klemm((1-o.u)/.45):klemm(fo*1.8),io=W1?w.nach:seite-1,zo=ao>.02&&io>=0;if(oben.hidden===zo)oben.hidden=!zo;
  if(zo){const n='Zurück: '+NAME(io);if(oben.firstChild.textContent!==n)oben.firstChild.textContent=n;schreib(oben,'opacity',zahl(ao));schreib(oben,'--zug',zahl(fo));}
  const ak=an>=.98?o.i:-1;if(ak!==anKante){anKante=ak;document.body.classList.toggle('an-kante',ak>0);if(ak>=0)sag('kante',{id:AB[o.i].id,naechste:AB[o.i+1].id});}}
 let bildAlt=0,startLink=null,anKante=-1,schnittAn=false,rolltAlt=false;
 /** So weit darf eine Überschrift nach oben, ohne in den Schriftzug oben links, über den Bildrand oder am Handy in die Beschriftung im Bild zu laufen. Gemessen, wenn sich etwas zu bewegen beginnt */
 function platz(){const n=document.querySelector('#kopf .name')?.getBoundingClientRect();for(const t of AB){const h=[...t.tafel.querySelectorAll('h1,h2')].find(e=>e.offsetWidth>1&&(!e.closest('.satz')||e.closest('.satz').classList.contains('an'))),r=h?.getBoundingClientRect();
  t.platz=r?Math.max(6,r.top-(t.x||0)-(n?.width&&n.right>r.left?n.bottom:2)):1e3;if(hoch.matches)t.platz=Math.min(t.platz,56);}}
 for(const t of AB)t.platz=1e3;
 /** bis zur halben Grenze unverändert, dann weich dagegen: hält nirgends hart an */ const hoechstens=(x,g)=>{const h=g/2;return x<=h?x:h+h*(1-Math.exp((h-x)/h));};

 // ---------------------------------------------------------------- Schnittstelle
 function geh(d){if(modus==='fahrt'&&fahrt.wechsel&&!fahrt.wechsel.lang){if(fahrt.wechsel.d===d){eilen();return false;}umkehren();return true;}if(seite+d<0||seite+d>END)return false;if(modus==='hand')modus='ruhe';kontakt=null;return blaettere(d,'ruf');}
 const weiter=()=>geh(1),zurueck=()=>geh(-1);
 return{folge,fahre,setze,legen,weiter,zurueck,
  /** andere führen das Scrollen (scrollTo je Bild): keine Kante, kein Nachrücken, bis frei(false) */
  frei(an=true){frei=!!an;if(an&&modus!=='fremd'&&bereit)nimm('fremd');still=performance.now();},
  hoere(art,fn){const h=e=>fn(e.detail);melder.addEventListener(art,h);return()=>melder.removeEventListener(art,h);},
  /** weite Sprünge (Pos1, Ende) macht seite.js mit kurzem Abdunkeln */
  set sprung(fn){sprung=fn;},
  get ort(){return ort(y);},get y(){return y;},get tempo(){return v;},get seite(){return AB[seite].id;},get nr(){return seite;},get modus(){return modus;},get zug(){return g[1];},get ziel(){return ziel;},get ruht(){return modus==='ruhe'||app.sofort;}};
}
