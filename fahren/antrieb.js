// Antrieb bedienen: Fahrmodell aus lern/kraft.js, dazu Anlasser, Handbremse, Pedalwege, Lenkung und "Automatisch kuppeln". Ohne DOM und ohne three, unter node prüfbar.
import {neuerZustand,schritt,anpressung,FAHRT,GANGNAME} from '../lern/kraft.js';
const klemm=(x,a,b)=>x<a?a:x>b?b:x,U=Math.PI/30;
const RADSTAND=2.74,SPUR=1.587,RV=.33975,RH=FAHRT.radradius;      // Reifen vorn 245/35 R20, hinten 295/30 R20
export const VOLL=.53;                                            // ab dieser Pedalstellung trennt die Kupplung ganz
// Pedalstellung, bei der die Kupplung den Anteil c ihres höchsten Moments überträgt
const TAB=Array.from({length:65},(_,i)=>anpressung(VOLL*i/64));
export function pedalFuer(c){if(c<=0)return VOLL;if(c>=1)return 0;let i=1;while(i<64&&TAB[i]>c)i++;const a=TAB[i-1],b=TAB[i];return VOLL/64*(i-1+(a-c)/Math.max(a-b,1e-6));}
/** Lenkwinkel der Vorderräder in Grad nach Ackermann. lenk -1..1 (positiv = rechts), gross = größter Winkel des kurveninneren Rads. Rückgabe [links, rechts], positiv = Rad zeigt nach rechts */
export function ackermann(lenk,gross=38,aus=[0,0]){
 const R=Math.PI/180,w=SPUR/RADSTAND,cotI=1/Math.tan(gross*R),mitte=1/(cotI+w/2),t=Math.abs(lenk)*mitte;      // t = Radstand / Kurvenradius der Hinterachsmitte
 if(t<1e-6){aus[0]=aus[1]=0;return aus;}
 const innen=Math.atan(1/(1/t-w/2))/R,aussen=Math.atan(1/(1/t+w/2))/R,s=Math.sign(lenk);aus[0]=s*(s>0?aussen:innen);aus[1]=s*(s>0?innen:aussen);return aus;
}
export function neuerAntrieb(){
 const A={z:neuerZustand({laeuft:false,oM:0,oE:0}),gas:0,bremse:0,kupplung:0,hand:1,lenk:0,               // Stellungen, wie sie das Auto hat (0..1, lenk -1..1)
  wunsch:{gas:0,bremse:0,kupplung:0,hand:1,lenk:0,gang:0},auto:true,anlassen:0,phase:'',                   // Wünsche der Bedienung; anlassen = verbleibende Zeit des Anlassers in s
  radVL:0,radVR:0,warm:.35,hebel:[0,0],meldung:'',zeit:0,ereignis:'',abgewuergt:0};
 return A;
}
// Schaltkulisse: Gang -> [Gasse, längs]; Gasse +2 links außen (R) .. -1 rechts, längs +1 vorn
export const KULISSE={'-1':[2,1],1:[1,1],2:[1,-1],3:[0,1],4:[0,-1],5:[-1,1],6:[-1,-1],0:[0,0]};
const zu=(ist,ziel,rate)=>ist<ziel?Math.min(ziel,ist+rate):Math.max(ziel,ist-rate);
export const erklaerung={
 start:'Zum Starten das Kupplungspedal ganz treten. So kann das Auto nicht losfahren, falls noch ein Gang eingelegt ist.',
 schalten:'Zum Schalten das Kupplungspedal treten. Sonst drückt der Motor noch auf die Zahnräder.',
 aus:'Der Motor ist abgewürgt: Die Kupplung kam zu schnell oder ohne genug Gas. Kupplung treten und neu starten.',
 rueck:'Den Rückwärtsgang nur im Stand einlegen.',vor:'Erst anhalten, dann einen Vorwärtsgang einlegen.'};
export function starten(A){
 if(A.z.laeuft||A.anlassen>0)return true;if(!A.auto&&anpressung(Math.max(A.kupplung,A.wunsch.kupplung))>0){A.meldung=erklaerung.start;A.zeit=6;return false;}
 A.anlassen=.95;return true;
}
export function abstellen(A){A.z={...A.z,laeuft:false};A.anlassen=0;}
export function schalte(A,g){                                   // Gang wählen; false = abgelehnt, der Hebel bleibt
 if(!A.auto&&g!==0&&anpressung(A.kupplung)>.06){A.meldung=erklaerung.schalten;A.zeit=5;return false;}
 if(g===-1&&Math.abs(A.z.v)>.6){A.meldung=erklaerung.rueck;A.zeit=4;return false;}if(g>0&&A.z.v<-.6){A.meldung=erklaerung.vor;A.zeit=4;return false;}
 A.wunsch.gang=g;return true;
}
const E={pedal:0,bremse:0,gas:0,gang:0,kurve:0,anlasser:false};
export function takt(A,dt){
 const w=A.wunsch;A.ereignis='';A.gas=zu(A.gas,w.gas,dt*(w.gas>A.gas?3.2:6));A.bremse=zu(A.bremse,w.bremse,dt*6);A.hand=zu(A.hand,w.hand,dt*3.2);const an=A.anschlag??1;if(Math.abs(w.lenk)>an)w.lenk=Math.sign(w.lenk)*an;A.lenk=zu(A.lenk,w.lenk,dt*2.2);      // anschlag: Lenkanschlag 0..1, kleiner mit Umbauten, deren Reifen sonst streifen
 
 let z=A.z;const nM=z.oM/U,wechselt=w.gang!==z.gang||z.ziel!==w.gang;let p=w.kupplung,tempo=5;
 if(A.auto){                                                    // wie eine Fliehkraftkupplung: das übertragbare Moment steigt mit der Motordrehzahl, beim Schalten und im Stand trennt sie ganz
  if(A.anlassen>0||wechselt){p=1;tempo=9;}
  else if(!z.gang){p=0;tempo=4;}
  else if(!z.laeuft)p=1;
  else{const nE=Math.abs(z.oE/U),schlupf=nM-nE*Math.sign(z.oE||1),c=(nM-930)*.62/FAHRT.kupplungMoment;p=nM<880||(A.bremse>.02&&nE<1000)?VOLL:schlupf<60&&nE>1050?0:pedalFuer(klemm(c,0,1));tempo=p<A.kupplung?(nE>1300?3.6:1.7):9;}
  p=Math.max(p,w.kupplung);
 }
 A.kupplung=zu(A.kupplung,p,dt*tempo);
 // Anlasser dreht den Motor an, danach läuft er selbst
 E.anlasser=false;if(A.anlassen>0){if(A.kupplung>=VOLL){A.anlassen-=dt;if(A.anlassen<=0){A.anlassen=0;E.anlasser=true;}else z={...z,oM:Math.max(z.oM,235*U*(1+.10*Math.sin(A.anlassen*41)))};}else if(!A.auto){A.anlassen=0;A.meldung=erklaerung.start;A.zeit=6;}}
 E.pedal=A.kupplung;E.gas=A.gas;E.bremse=Math.max(A.bremse,A.hand*.36);E.kurve=A.lenk;E.gang=w.gang;
 z=A.z=schritt(z,E,dt);if(!z.laeuft&&Math.abs(z.oM)<4*U&&!z.gang)z.oM=0;
 if(z.ziel!==w.gang&&!A.auto&&anpressung(A.kupplung)>.06)w.gang=z.ziel;
 if(z.ereignis==='abgewürgt'){A.meldung=erklaerung.aus;A.zeit=8;}if(z.ereignis)A.ereignis=z.ereignis;if(A.zeit>0&&(A.zeit-=dt)<=0)A.meldung='';
 // Vorderräder rollen mit, in der Kurve innen langsamer als außen
 const g=z.v/RV*180/Math.PI*dt,kr=A.lenk*SPUR/2/5.2;A.radVL+=g*(1+kr);A.radVR+=g*(1-kr);
 A.warm=z.laeuft?Math.min(1,A.warm+dt*(.006+.01*A.gas)):Math.max(.12,A.warm-dt*.002);
 // Schalthebel läuft durch die Leerlaufgasse
 const k=KULISSE[w.gang],h=A.hebel,v=dt*9;if(Math.abs(h[0]-k[0])>.02){if(h[1]!==0)h[1]=zu(h[1],0,v);else h[0]=zu(h[0],k[0],v);}else{h[0]=k[0];h[1]=zu(h[1],k[1],v);}
 return A;
}
export const kmh=A=>Math.abs(A.z.v)*3.6,drehzahl=A=>Math.max(0,A.z.oM/U),gangname=GANGNAME,radwinkel=(A,i)=>A.z.v/RH*i;
/** Nächster sinnvoller Schritt zum Losfahren, '' wenn das Auto rollt */
export function hinweis(A){
 const z=A.z;if(A.anlassen>0)return'Der Anlasser dreht den Motor an.';if(!z.laeuft)return A.auto?'Motor starten.':'Kupplung ganz treten und Motor starten.';
 if(Math.abs(z.v)>.5)return'';if(!A.wunsch.gang)return A.auto?'1. Gang einlegen.':'Kupplung treten und 1. Gang einlegen.';if(A.wunsch.hand>.05)return'Handbremse lösen.';
 return A.auto?'Gas geben.':'Etwas Gas geben und die Kupplung langsam kommen lassen.';
}
