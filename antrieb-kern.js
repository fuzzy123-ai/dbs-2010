// Ein Fahrzustand für die ganze Seite: Motor, Kupplung, Getriebe, Räder. Ohne DOM und ohne three.js, unter node prüfbar (pruef/antrieb_test.mjs).
// Gerechnet wird mit schritt() aus lern/kraft.js in festen Zeitschritten. Drehzahlen, Tempo und Momente sind echt gerechnet,
// die Winkel fürs Bild (antrieb.winkel, antrieb.stellung) laufen in Zeitlupe, damit das Auge folgen kann.
// Vereinfacht: Lasten des Prüfstands, Trägheiten, Dauer von Anlassen und Schalten, Regelung der automatischen Kupplung.
import {schritt,neuerZustand,raten,anpressung,fuellung,motormoment,GANGNAME,FAHRT,DATEN} from './lern/kraft.js';

const U=Math.PI/30,F=FAHRT,ECHT={...FAHRT},RK=F.radradius,TICK=.01;                  // TICK: fester Zeitschritt in Sekunden; schritt() teilt ihn noch einmal in Millisekunden
const klemm=(x,a,b)=>x<a?a:x>b?b:x,zu=(ist,ziel,s)=>ist<ziel?Math.min(ziel,ist+s):Math.max(ziel,ist-s);
const RAT=[-1,0,1,2,3,4,5,6].map(raten),rate=g=>RAT[g+1],AR=RAT[0].achse,KLAUE=360/DATEN.klauen;
const AUS='Motor aus. Drehzahlen, Kräfte und Abläufe sind vereinfacht dargestellt.';
const nb='\u00a0',upm=n=>Math.round(n/50)*50+nb+'U/min';
export {GANGNAME};

// ---------------------------------------------------------------- Zeitlupe
export const LEERLAUF_BILD=66;                                     // Grad je Sekunde im Bild bei Leerlaufdrehzahl: eine Umdrehung in gut 5 s
const ANTEIL=.46;                                                  // je Bild höchstens dieser Anteil einer Zahnteilung, sonst scheint das Rad stillzustehen oder rückwärts zu laufen
let bps=60;
/** wirkliche Drehzahl (U/min) -> Drehung im Bild (Grad je Sekunde). Steigt im selben Verhältnis wie die Drehzahl, solange die feinste Verzahnung das bei Höchstdrehzahl zulässt (Motor).
 *  Sonst (Getriebe, 33 Zähne) flacher, aber bis 7000 U/min stetig: Gasgeben bleibt über den ganzen Bereich sichtbar, und kein Zahnrad scheint rückwärts zu laufen */
export function bildtempo(n,zl=1,fein=18){
 const a=Math.abs(n);if(a<1e-6||zl<=0)return 0;const leer=LEERLAUF_BILD*zl,grenze=ANTEIL*360/fein*bps,x=a/F.leerlauf;
 const p=Math.min(1,Math.max(.2,Math.log(grenze*.97/leer)/Math.log(F.grenze/F.leerlauf)));
 return Math.sign(n)*Math.min(grenze,leer*(x>1?x**p:x));
}

// ---------------------------------------------------------------- Zustand
let z=neuerZustand({laeuft:false,oM:0,oE:0});
const eingabe={pedal:0,bremse:0,gas:0,gang:0,kurve:0,anlasser:false,steigung:0,hand:0};
const fuss={pedal:0,bremse:0,gas:0};                                  // Pedale folgen der Bedienung mit dem Tempo eines Fußes, losgelassen holt die Feder sie zurück
const winkel={phi:0,wEin:0,wAus:0,wRad:[0,0],slip:0};                 // Anzeigewinkel in Grad: phi 0..720, die anderen laufen durch
const stellung={phi:0,wEin:0,wAus:0,wRad:winkel.wRad,gang:0,pedal:0,bremse:0,gas:0,klappe:0,kurve:0,muffen:{R:0,56:0,34:0,12:0}};      // fertig für poseKraft()
const werte={nMot:0,nEin:0,nAus:0,nRad:0,kmh:0,gang:0,wunsch:0,momentMotor:0,momentRad:0,schlupf:0,kupplung:'zu',klappe:0,fuellung:0,feuer:0,zuendungen:0,langsamer:31,hitze:0,laeuft:false,anlasser:false};
const option={automatik:true,last:'pruefstand',zeitlupe:1,halt:false,feinheit:18,schaltdauer:2,motorlast:.3,thema:''};
let wunsch=0,autoP=0,anlassen=0,flamme=0,dreh=0,igBild=RAT[2].i,wegAlt=0,rest=0,zeitpunkt=NaN,gasW=0,klappe=0,moment=0,seitGang=9,ruhig=false,bremstBank='',meldung='',meldeZeit=0,vorgang=AUS,vorZeit=0,hitze=0,gangBild=0,steigt=0,letzt=false,stand=0;
const hoerer=new Set(),anzeigen=new Set();
const sag=grund=>{for(const f of hoerer)f(antrieb,grund);};
function melde(t,s=4.5){meldung=t;meldeZeit=s;sag('meldung');}

// Pedalstellung, bei der die Kupplung den Anteil c ihres höchsten Moments überträgt
const VOLL=.526,TAB=Array.from({length:97},(_,i)=>anpressung(VOLL*i/96));
function pedalFuer(c){if(c<=0)return VOLL;if(c>=1)return 0;let i=1;while(i<96&&TAB[i]>c)i++;const a=TAB[i-1],b=TAB[i];return VOLL/96*(i-1+(a-c)/Math.max(a-b,1e-9));}
const offen=p=>anpressung(p)<=.06,hilft=()=>option.automatik||hilfe>0;
let hilfe=0;                                                       // > 0: die Automatik tritt nur zum Anlassen (Bedienfeld ohne Kupplungspedal)
const drehzahlIn=g=>Math.abs(z.v)/RK*Math.abs(rate(g).gesamt||0)/U;

/** Gang wählen, -1..6. false = abgelehnt, der Grund steht in antrieb.meldung */
function schalte(g){
 g=klemm(Math.round(+g)||0,-1,6);const bank=option.last==='pruefstand',nein=t=>{eingabe.gang=wunsch;melde(t);return false;};
 if(g===wunsch){eingabe.gang=g;return true;}ruhig=false;
 if(!hilft()&&!offen(Math.max(eingabe.pedal,fuss.pedal)))return nein(g?'Erst die Kupplung treten, dann schalten. Sonst drückt der Motor noch auf die Zähne.':'Erst die Kupplung treten. Unter Last klemmt die Muffe fest.');
 if(!bank&&g===-1&&Math.abs(z.v)>.6)return nein('Den Rückwärtsgang nur im Stand einlegen.');
 if(!bank&&g>0&&z.v<-.6)return nein('Erst anhalten, dann einen Vorwärtsgang einlegen.');
 if(!bank&&g&&drehzahlIn(g)>F.grenze)return nein(`Im ${g}. Gang müsste der Motor ${upm(drehzahlIn(g))} drehen, erlaubt sind ${F.grenze}. Erst langsamer werden.`);
 wunsch=eingabe.gang=g;werte.wunsch=g;meldung='';sag('wunsch');return true;
}
/** Motor starten: zuerst dreht der Anlasser, dann läuft der Motor selbst. mitKupplung: Pedal dafür selbst treten */
function start(mitKupplung=false){
 if(z.laeuft||anlassen>0)return true;ruhig=false;
 if(!option.automatik&&!mitKupplung&&anpressung(Math.max(eingabe.pedal,fuss.pedal))>0){melde('Zum Starten das Kupplungspedal ganz treten. So kann das Auto nicht losfahren.');return false;}
 if(mitKupplung)hilfe=1;anlassen=1e-6;meldung='';sag('motor');return true;
}
function stopp(){anlassen=0;hilfe=0;if(!z.laeuft)return;z.laeuft=false;ruhig=false;sag('motor');}

// ---------------------------------------------------------------- Automatische Kupplung: tritt beim Schalten und Starten, lässt mit schleifender Kupplung kommen, verhindert Abwürgen
let autoTempo=5;
function autoSoll(){
 autoTempo=6;if(anlassen>0||wunsch!==z.gang||z.ziel!==z.gang)return 1;
 if(!z.gang){autoTempo=3;return 0;}if(!z.laeuft){autoTempo=1.4;return 0;}
 const steht=Math.abs(z.v)<1.2,leer=F.leerlauf*U*RK/Math.abs(rate(z.gang).gesamt);
 if((fuss.bremse>.05&&Math.abs(z.v)<leer*1.15)||(option.last==='strasse'&&steht&&gasW<.02))return .6;
 const s=Math.abs(z.oM-z.oE);if(z.oE>z.oM+14&&seitGang<1.3)return .8;                     // Zurückschalten: warten, bis das Zwischengas die Drehzahl angehoben hat
 if(s<2&&z.oM>60){autoTempo=1.5;return 0;}
 autoTempo=autoP>VOLL?2.4:.9;const T=klemm(8*(z.oM-62-110*fuss.gas),0,(90+900*fuss.gas)*Math.min(1,.06+seitGang/(1.1*option.schaltdauer)));return pedalFuer(T/F.kupplungMoment);
}

// ---------------------------------------------------------------- Prüfstand: Räder drehen auf Rollen. Die Last wächst so, dass die Drehzahl in jedem Gang dem Gaspedal folgt.
const CP=558/6500**2,LAST=RAT.map(r=>r.gesamt?CP*(Math.abs(r.gesamt)/RK)**3/U**2:0);
const E={pedal:0,bremse:0,gas:0,gang:0,kurve:0,anlasser:false,steigung:0};
function werteFuer(fest){
 F.schaltzeit=.24*option.schaltdauer;const d=z.ziel?Math.abs(z.v/RK*AR*rate(z.ziel).i-z.oE):0;if(z.muffe.key===null||Math.abs(z.muffe.weg)<.1)sync=2.6+F.jEin*d/(.5*option.schaltdauer);F.synchro=sync;
 if(option.motorlast>=1)F.jMotor=.55;
 if(option.last!=='pruefstand')return;const ge=z.gang?rate(z.gang).gesamt/RK:0;F.masse=ge&&Math.abs(z.oM-z.oE)>2?Math.max(180,TRAEG*ge*ge):180;F.rollen=11/F.masse;F.bremse=4500;F.luft=fest&&z.gang&&gasW>0?Math.max(.2,LAST[z.gang+1]*Math.min(1,gasW*6)):.2;
}
const TRAEG=2.0;                                                  // Schwungmasse des Prüfstands beim Einkuppeln, auf die Eingangswelle bezogen (kg m²): so ist der Schlupf in jedem Gang zu sehen
let sync=6,nVor=0;
function werteZurueck(){F.schaltzeit=ECHT.schaltzeit;F.synchro=ECHT.synchro;F.jMotor=ECHT.jMotor;F.masse=ECHT.masse;F.rollen=ECHT.rollen;F.bremse=ECHT.bremse;F.luft=ECHT.luft;}

function tick(h){
 if(eingabe.gang!==wunsch)schalte(eingabe.gang);if(eingabe.anlasser){eingabe.anlasser=false;start();}
 if(meldeZeit>0&&(meldeZeit-=h)<=0){meldung='';sag('meldung');}
 fuss.pedal=zu(fuss.pedal,klemm(eingabe.pedal,0,1),h*(eingabe.pedal>fuss.pedal?7:5));fuss.gas=zu(fuss.gas,klemm(eingabe.gas,0,1),h*(eingabe.gas>fuss.gas?5:7));fuss.bremse=zu(fuss.bremse,klemm(eingabe.bremse,0,1),h*6);
 // Kupplung: Fuß oder Automatik, wer weiter durchtritt
 let p=fuss.pedal;if(hilft()){if(p>autoP)autoP=p;const s=autoSoll();autoP=zu(autoP,s,h*(s>autoP?6:autoTempo));p=Math.max(p,autoP);}else if(autoP>0){autoP=Math.max(0,autoP-h*.9);p=Math.max(p,autoP);}
 const getrennt=anpressung(p)<=0,kuppelt=offen(p),bank=option.last==='pruefstand';
 // Gas: die Kennlinie macht den Weg fein dosierbar; die Automatik nimmt beim Schalten Gas weg und gibt Zwischengas
 let g=fuss.gas**1.5;const wechselt=wunsch!==z.gang||z.ziel!==z.gang;
 if(option.automatik){if(wechselt)g=0;else if(z.gang&&z.oE>z.oM+14&&seitGang<1.3&&z.laeuft)g=Math.max(g,.42);else if(z.gang&&seitGang<1.6&&Math.abs(z.oM-z.oE)>25)g=Math.min(g,.35);}
 if(flamme>0){flamme-=h;g=Math.max(g,.13);}gasW=z.laeuft?g:0;
 // Prüfstand hält die Räder an oder bremst sie ab, bevor ein Gang nicht passen würde
 const n=wunsch?drehzahlIn(wunsch):0;bremstBank=!bank||!wunsch||wunsch===z.gang?'':wunsch*z.v<-.4?'stand':n>(bremstBank?5600:F.grenze-300)?'dreh':'';
 E.pedal=p;E.gas=g;E.kurve=klemm(eingabe.kurve,-1,1);E.steigung=eingabe.steigung;E.bremse=Math.max(fuss.bremse,bank?0:eingabe.hand*.36,bremstBank?1:bank&&!wunsch&&!z.gang&&!kuppelt?.10:0);
 E.gang=kuppelt?(bremstBank?0:wunsch):z.ziel;E.anlasser=false;
 if(!hilft()&&(wunsch!==z.ziel||z.ziel!==z.gang)&&!kuppelt&&eingabe.pedal<.45){z.ziel=z.gang;if(z.gang)z.muffe.weg=Math.sign(z.muffe.weg);wunsch=eingabe.gang=z.gang;melde('Kupplung zu früh losgelassen. Der Gang ist nicht eingelegt.');}
 if(anlassen>0){if(getrennt){anlassen+=h;if(anlassen>1.35){E.anlasser=true;anlassen=0;flamme=.4;}}else if(!hilft()){anlassen=0;melde('Kupplung beim Starten getreten halten.');sag('motor');}}
 const gAlt=z.gang,wAlt=z.muffe.weg,kAlt=z.muffe.key;werteFuer(!kuppelt);try{z=schritt(z,E,h);}finally{werteZurueck();}
 wegAlt=kAlt===z.muffe.key?wAlt:0;
 if(anlassen>0&&getrennt)z.oM=Math.max(z.oM,Math.min(1,anlassen/.12)*232*U);
 else if(z.laeuft&&(!z.gang||getrennt)&&gasW>0){const fest=Math.abs(z.oM-z.oE)<.01&&!getrennt,nM=z.oM/U;z.oM-=CP*nM*nM*Math.min(1,gasW*6)*option.motorlast/F.jMotor*h;if(fest)z.oE=z.oM;}      // Bremse am Motorprüfstand
 if(!z.laeuft&&!anlassen&&Math.abs(z.oM)<1.2&&!z.gang)z.oM=0;if(!z.gang&&Math.abs(z.oE)<.2)z.oE=0;
 const nN=z.oM/U;steigt+=((nN-nVor)/h-steigt)*Math.min(1,h/.15);nVor=nN;z.nMot=nN;z.nEin=z.oE/U;z.schlupf=z.nMot-z.nEin;
 seitGang+=h;moment+=(z.moment-moment)*Math.min(1,h/.12);const k=anpressung(p);hitze+=(Math.min(1,Math.abs(z.moment*(z.oM-z.oE))/9000)-hitze)*h*(k>0&&Math.abs(z.oM-z.oE)>3?2.2:.7);
 if(z.gang!==gAlt){seitGang=0;werte.gang=z.gang;sag('gang');}
 if(z.ereignis==='gestartet'){hilfe=hilfe?.5:0;sag('motor');}
 if(hilfe>0&&hilfe<1&&(hilfe-=h)<=0)hilfe=0;
 if(z.ereignis==='abgewürgt'){melde('Abgewürgt: Die Kupplung kam zu schnell oder mit zu wenig Gas. Kupplung treten und neu starten.',7);sag('motor');}
}

// ---------------------------------------------------------------- Anzeigewinkel: jede Welle in Zeitlupe, fest verbundene Wellen immer im genauen Verhältnis
function dreheBild(dt){
 const zl=option.halt?0:option.zeitlupe,fein=option.feinheit,nM=z.nMot,nE=z.nEin,nA=z.v/RK*AR/U;let dM,dE,dA,grenze=.485*360/fein,q;
 const zielI=rate(z.gang||z.ziel).i;if(zielI)igBild=z.gang?zielI:igBild*zielI<0?zielI:igBild+(zielI-igBild)*Math.min(1,dt*5);
 if(zl>0){
  dM=bildtempo(nM,zl,fein)*dt;if(anlassen>0)dM*=1-.42*Math.cos(winkel.phi*Math.PI/30);      // Anlasser: jede Verdichtung bremst kurz
  dE=bildtempo(nE,zl,fein)*dt;dA=z.gang?dE/zielI:Math.sign(nA)*Math.abs(bildtempo(nA*igBild,zl,fein)/igBild)*dt;
  if((q=Math.max(Math.abs(dM),Math.abs(dE)))>grenze){q=grenze/q;dM*=q;dE*=q;dA*=q;}dreh=0;
 }else if(dreh){                                                                  // Einzelschritt im Standbild
  dM=antrieb.ruhigeBewegung?dreh:zu(0,dreh,dt*110);dreh-=dM;const a=bildtempo(nM),fest=anpressung(z.pedal??0)>0;
  dE=Math.abs(nM)>1?dM*bildtempo(nE)/a:fest?dM:0;dA=z.gang?dE/zielI:Math.abs(nM)>1?dM*Math.sign(nA)*Math.abs(bildtempo(nA*igBild)/igBild/a):0;
 }else dM=dE=dA=0;
 winkel.phi=(winkel.phi+dM+720)%720;winkel.slip+=dM-dE;winkel.wEin+=dE;winkel.wAus+=dA;const r=dA/AR,k=E.kurve*F.spur/2/F.radiusMin;winkel.wRad[0]+=r*(1+k);winkel.wRad[1]+=r*(1-k);
 // Klauen der Muffe finden im Bild ihre Lücke, während sie einrückt
 const w=Math.abs(z.muffe.weg);if(z.muffe.key!==null&&w>.43&&(!gangBild||z.gang!==gangBild)){const i=rate(z.ziel).i;if(i){const t=KLAUE*Math.abs(i),ab=winkel.wEin-i*winkel.wAus,fehl=ab-Math.round(ab/t)*t,v=Math.abs(wegAlt),a=z.gang?1:klemm((w-v)/Math.max(1-v,1e-6)*1.6,0,1);winkel.wEin-=fehl*a;winkel.slip+=fehl*a;}}
 gangBild=z.gang;return dM!==0||dE!==0||dA!==0;
}
function zeige(dt){
 const s=stellung,m=s.muffen,p0=s.pedal,b0=s.bremse,g0=s.gas,k0=klappe,f0=werte.feuer,a=rest/TICK;
 let neu=dreheBild(dt);
 for(const k in m){const v=z.muffen?.[k]||0;if(m[k]!==v){m[k]=Math.abs(v-m[k])>.5||!(a>0)?v:m[k]+(v-m[k])*Math.min(1,.5+a);if(Math.abs(m[k]-v)<.004)m[k]=v;neu=true;}}
 klappe=zu(klappe,z.laeuft?.03+.97*gasW:anlassen>0?.10:0,dt*7);
 s.phi=winkel.phi;s.wEin=winkel.wEin;s.wAus=winkel.wAus;s.gang=z.gang;s.pedal=z.pedal||0;s.bremse=fuss.bremse;s.gas=fuss.gas;s.klappe=klappe;s.kurve=E.kurve;
 const w=werte,n=z.nMot,rb=32+.0125*n,voll=motormoment(n)+rb,leer=klemm(rb+4*(F.leerlauf*U-z.oM),0,170);
 w.nMot=Math.max(0,n);w.nEin=z.nEin;w.nRad=z.v/RK/U;w.nAus=w.nRad*AR;w.kmh=z.v*3.6;w.gang=z.gang;w.wunsch=wunsch;w.laeuft=z.laeuft;w.anlasser=anlassen>0;w.momentMotor=moment;w.momentRad=z.gang?moment*rate(z.gang).gesamt:0;w.schlupf=n-z.nEin;w.klappe=klappe;w.hitze=klemm(hitze*1.4,0,1);
 const kap=anpressung(z.pedal||0);w.kupplung=kap<=0?'offen':Math.abs(w.schlupf)>25?'schleift':'zu';
 w.fuellung=z.laeuft?fuellung(gasW,n):0;const soll=z.laeuft?klemm(Math.min(leer+(n<F.grenze?w.fuellung*voll:0),voll)/voll,0,1):0;w.feuer+=(soll-w.feuer)*Math.min(1,dt*9);if(Math.abs(soll-w.feuer)<.002)w.feuer=soll;
 w.zuendungen=z.laeuft&&soll>0?n/10:0;                                  // zwölf Zylinder, ein Arbeitstakt je zwei Umdrehungen: sechs Zündungen je Umdrehung
 const b=bildtempo(n,option.zeitlupe,option.feinheit);if(b>1)w.langsamer=n*6/b;
 beschreibe(dt);
 return neu||Math.abs(s.pedal-p0)+Math.abs(s.bremse-b0)+Math.abs(s.gas-g0)+Math.abs(klappe-k0)>1e-5||Math.abs(w.feuer-f0)>1e-4;
}

// ---------------------------------------------------------------- Was gerade geschieht, als ruhiger Satz
function satz(){
 const p=z.pedal||0,m=z.muffe,zi=wunsch?GANGNAME(wunsch):'Leerlauf',kap=anpressung(p);
 if(anlassen>0)return kap>0?'Zum Starten geht das Kupplungspedal nach unten.':'Der Anlasser dreht den Motor über den Zahnkranz am Schwungrad an.';
 if(!z.laeuft&&!z.gang&&!m.key&&wunsch===z.gang)return z.oM>4?'Der Motor läuft aus.':AUS;
 if(option.thema==='motor'&&z.laeuft&&!z.gang&&!z.ziel)return z.nMot>F.grenze-120?`Höchstdrehzahl erreicht: ${F.grenze}${nb}U/min.`:steigt>500?'Die Drosselklappen öffnen: mehr Luft und Kraftstoff, stärkere Verbrennung.':gasW>.02?'Mehr Gemisch, mehr Kraft: Die Drehzahl folgt dem Gaspedal.':z.nMot>950?'Gas weg: Es kommt kaum noch Luft, die Reibung bremst den Motor.':'Leerlauf: Die Drosselklappen sind fast geschlossen, nur wenig Gemisch verbrennt.';
 if(bremstBank==='stand')return 'Der Prüfstand hält die Räder an. Der Gang geht nur im Stand hinein.';
 if(bremstBank==='dreh')return 'Der Prüfstand bremst die Räder ab, sonst würde der Motor überdrehen.';
 if(wunsch!==z.gang||z.ziel!==z.gang||m.key!==null&&Math.abs(m.weg)<1){
  if(kap>.06)return 'Die Kupplung trennt den Motor vom Getriebe.';const s=DATEN.schaltung[z.ziel];
  if(m.key!==null&&(!s||s[0]!==m.key||s[1]*m.weg<0))return z.ziel?'Die Schaltgabel zieht die Muffe aus dem alten Gang.':'Die Schaltgabel zieht die Muffe in die Mitte.';
  if(!s)return 'Die Schaltgabel zieht die Muffe in die Mitte.';const w=Math.abs(m.weg);if(w<.42)return `Die Schaltgabel schiebt die Muffe zum Rad für den ${zi}.`;
  const d=z.v/RK*AR*rate(z.ziel).i-z.oE;if(Math.abs(d)>.6&&w<.44)return Math.abs(z.v)<.05?'Der Synchronring hält die Eingangswelle an.':d<0&&z.ziel>0||d>0&&z.ziel<0?'Der Synchronring bremst die Eingangswelle ab.':'Der Synchronring bringt die Eingangswelle auf Drehzahl.';
  return 'Gleiche Drehzahl: Die Klauen greifen ineinander.';}
 if(kap<=0)return z.laeuft?'Kupplung getrennt: Der Motor dreht allein.':'Kupplung getrennt.';
 if(!z.laeuft)return z.gang?`Motor aus, ${GANGNAME(z.gang)} eingelegt.`:'Motor aus.';
 if(Math.abs(z.schlupf)>25)return 'Die Kupplung schleift, bis beide Seiten gleich schnell drehen.';
 if(!z.gang)return 'Leerlauf: Kein Rad ist mit der Ausgangswelle verbunden.';
 if(moment<-6)return 'Die Räder ziehen den Motor mit, er bremst.';
 return `${GANGNAME(z.gang)}: Der Motor treibt die Räder an.`;
}
function beschreibe(dt){vorZeit-=dt;if(vorZeit>0)return;const t=satz();if(t!==vorgang){vorgang=t;vorZeit=.3;sag('vorgang');}}

// ---------------------------------------------------------------- Oberfläche des Moduls
export const antrieb={
 eingabe,winkel,stellung,werte,fuss,
 get zustand(){return z;},
 /** Text, warum etwas nicht ging, sonst '' */ get meldung(){return meldung;},
 /** ein Satz, was gerade geschieht */ get vorgang(){return vorgang;},
 /** zählt bei jeder Bewegung hoch: wer nicht jedes Bild zusieht, vergleicht diese Zahl */ get stand(){return stand;},
 get gang(){return z.gang;},get wunsch(){return wunsch;},get laeuft(){return z.laeuft;},get startet(){return anlassen>0;},
 /** darf jetzt geschaltet werden (Kupplung getreten oder Automatik)? */ get frei(){return hilft()||offen(Math.max(eingabe.pedal,fuss.pedal));},
 /** Anzeigefaktor der Winkel: 1 = Leerlauf mit einer Umdrehung in 2,5 s, 0 = Stillstand, 2 = doppelt so schnell. Zahlen bleiben echt */
 get zeitlupe(){return option.zeitlupe;},set zeitlupe(v){option.zeitlupe=klemm(+v||0,0,4);ruhig=false;sag('einstellung');},
 /** Standbild: Drehung angehalten, Pedale und Schaltung gehen weiter */ get halt(){return option.halt||option.zeitlupe===0;},set halt(v){option.halt=!!v;if(!v&&option.zeitlupe===0)option.zeitlupe=1;ruhig=false;sag('einstellung');},
 /** true: kuppelt selbst und kann nicht abgewürgt werden */ get automatik(){return option.automatik;},set automatik(v){option.automatik=!!v;ruhig=false;sag('einstellung');},
 /** 'pruefstand' (Räder drehen auf Rollen) oder 'strasse' (Auto fährt mit seiner ganzen Masse) */ get last(){return option.last;},
 set last(v){v=v==='strasse'?v:'pruefstand';if(v===option.last)return;if(v==='strasse'&&Math.abs(z.v)>.3){z.v=0;if(z.gang){z.gang=0;z.ziel=0;z.muffe={key:null,weg:0};wunsch=eingabe.gang=0;}}option.last=v;ruhig=false;sag('einstellung');},
 /** Zähne je Kurbelumdrehung der feinsten sichtbaren Verzahnung: 18 Steuerkette, 33 Getriebe. Setzen motorBild und getriebeBild selbst */ get feinheit(){return option.feinheit;},set feinheit(v){option.feinheit=klemm(+v||18,4,60);},
 /** Dauer eines Gangwechsels in Sekunden: 2 zum Zusehen, 0.6 wie im Auto */ get schaltdauer(){return option.schaltdauer;},set schaltdauer(v){option.schaltdauer=klemm(+v||2,.4,8);},
 /** 0..1 Bremse am Motorprüfstand im Leerlauf; 1 in der Station Motor: Drehzahl folgt dem Gaspedal bis 6500 U/min */ get motorlast(){return option.motorlast;},set motorlast(v){option.motorlast=klemm(+v||0,0,1);},
 /** 'motor': vorgang erzählt vom Motor statt vom Getriebe */ get thema(){return option.thema;},set thema(v){option.thema=v||'';vorZeit=0;},
 ruhigeBewegung:false,                                                  // prefers-reduced-motion: setzt das Bedienfeld
 /** Eingaben oder Einstellungen setzen, z. B. setze({gas:.4}) oder setze({automatik:false}) */
 setze(teil){for(const k in teil){const v=teil[k];if(k==='gang')schalte(v);else if(k==='anlasser'){if(v)start();}else if(k in eingabe){eingabe[k]=k==='kurve'?klemm(+v||0,-1,1):k==='steigung'?klemm(+v||0,-30,30):klemm(+v||0,0,1);ruhig=false;}else if(k in option)antrieb[k]=v;}},
 schalte,start,stopp,
 /** überträgt alles Sichtbare in einen eigenen Zustand mit den Namen aus kraft.js: phi,wEin,wAus,wRad,gang,pedal,bremse,gas,klappe,kurve,muffen,nMot,nEin,nAus,nRad,moment,schlupf,waerme (0..1) */
 fuelle(ziel){for(const k in stellung)if(k==='wRad'){(ziel.wRad??=[0,0])[0]=winkel.wRad[0];ziel.wRad[1]=winkel.wRad[1];}else if(k==='muffen')Object.assign(ziel.muffen??={},stellung.muffen);else ziel[k]=stellung[k];ziel.nMot=werte.nMot;ziel.nEin=werte.nEin;ziel.nAus=werte.nAus;ziel.nRad=werte.nRad;ziel.moment=moment;ziel.schlupf=werte.schlupf;ziel.waerme=werte.hitze;ziel.laeuft=z.laeuft;return ziel;},
 /** Einzelschritt im Standbild, Grad an der Kurbelwelle */ dreheUm(grad=10){if(!antrieb.halt)antrieb.halt=true;dreh=klemm(dreh+grad,-90,90);ruhig=false;},
 /** fn(antrieb,grund) bei 'motor','gang','wunsch','meldung','vorgang','einstellung'; Rückgabe meldet wieder ab */ hoer(fn){hoerer.add(fn);return()=>hoerer.delete(fn);},
 /** fn(dt) nach jedem Bild, z. B. für Anzeigen */ zeigen(fn){anzeigen.add(fn);return()=>anzeigen.delete(fn);},
 /** einmal je Bild. zeit: Zeitstempel des Bildes (haken.takt reicht ihn mit), doppelte Aufrufe im selben Bild zählen nur einmal. true = es hat sich etwas bewegt */
 takt(dt,zeit){
  if(zeit!==undefined){if(zeit===zeitpunkt)return letzt;zeitpunkt=zeit;}letzt=false;if(typeof document!=='undefined'&&document.hidden){rest=0;return false;}
  if(!(dt>0))return false;dt=Math.min(dt,.1);bps+=(klemm(1/dt,20,120)-bps)*Math.min(1,dt*1.5);let neu=false;
  if(!ruhig){for(rest+=dt;rest>=TICK;rest-=TICK)tick(TICK);neu=zeige(dt);
   ruhig=!neu&&!z.laeuft&&!anlassen&&!dreh&&!z.oM&&!z.oE&&!z.v&&wunsch===z.gang&&z.ziel===z.gang&&autoP===(z.gang||wunsch?autoP:0)&&fuss.pedal===eingabe.pedal&&fuss.gas===eingabe.gas&&fuss.bremse===eingabe.bremse&&hitze<.004&&!meldung&&werte.feuer===0&&vorgang===satz();}
  else if(eingabe.gang!==wunsch||eingabe.anlasser||fuss.pedal!==eingabe.pedal||fuss.gas!==eingabe.gas||fuss.bremse!==eingabe.bremse)ruhig=false;
  if(neu){letzt=true;stand++;}for(const f of anzeigen)f(dt);return neu;},
 /** alles auf Anfang: Motor aus, Leerlauf */
 zurueck(){z=neuerZustand({laeuft:false,oM:0,oE:0});Object.assign(eingabe,{pedal:0,bremse:0,gas:0,gang:0,kurve:0,anlasser:false,steigung:0,hand:0});Object.assign(fuss,{pedal:0,bremse:0,gas:0});Object.assign(option,{automatik:true,last:'pruefstand',zeitlupe:1,halt:false,feinheit:18,schaltdauer:2,motorlast:.3});
  winkel.phi=winkel.wEin=winkel.wAus=winkel.slip=winkel.wRad[0]=winkel.wRad[1]=0;wunsch=autoP=anlassen=hilfe=flamme=dreh=rest=gasW=klappe=moment=hitze=gangBild=wegAlt=0;seitGang=9;bremstBank=meldung='';vorgang=AUS;vorZeit=0;ruhig=false;zeitpunkt=NaN;bps=60;for(const k in stellung.muffen)stellung.muffen[k]=0;sag('einstellung');},
};
// Seite im Hintergrund: Pedale loslassen, nichts läuft weiter
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{rest=0;if(document.hidden)eingabe.pedal=eingabe.gas=eingabe.bremse=0;});
