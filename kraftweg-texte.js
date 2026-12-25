// Kraftweg: Stationen, Sätze und Zahlen. Reine Funktionen auf der Kette aus kraftweg-rechnung.js, unter node testbar.
import {RADIUS,ACHSE,GANGNAME,rate} from './kraftweg-rechnung.js';
const NB='\u00a0',DUENN='\u202f',zif=[new Intl.NumberFormat('de-DE',{maximumFractionDigits:0,useGrouping:false}),new Intl.NumberFormat('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1,useGrouping:false}),new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false})];
/** Zahl deutsch, ab 10 000 mit schmalem Abstand; stufe rundet auf Vielfache, damit die Anzeige ruhig bleibt */
export function zahl(x,stellen=0,stufe=0){if(stufe)x=Math.round(x/stufe)*stufe;if(Math.abs(x)<.5*10**-stellen)x=0;let t=zif[stellen].format(Math.abs(x));if(!stellen&&t.length>4)t=t.slice(0,-3)+DUENN+t.slice(-3);return(x<0?'−':'')+t;}
const dreh=n=>zahl(Math.abs(n),0,Math.abs(n)>300?10:1)+'/min',nm=t=>zahl(Math.abs(t),0,Math.abs(t)>=1000?10:1)+NB+'Nm',mal=i=>zahl(Math.abs(i),2)+'-mal';
export const kraftText=f=>{f=Math.abs(f);return f>=9950?zahl(f/1000,1)+NB+'kN':zahl(f,0,f>=1000?50:10)+NB+'N';};
export {dreh,nm};
export const GANZ={id:'ganz',name:'Ganzer Weg',pfeile:/^(dreh-(kurbel|schwung|kardan|rad|teller)|druck|zahn|moment|strasse|auto|bremse)/,d:[-1.1,.62,1],dh:[-1,1.25,.62],
 pkt:[[.80,.25,.04],[.80,.46,0],[.93,.66,.16],[.93,.66,-.16],[1.6,.17,0],[1.62,.52,0],[2.94,.0,.96],[4.36,.0,.96],[3.30,.34,.92],[4.03,.34,.92],[3.66,.72,.90],[3.66,-.01,.90],[3.30,.34,-.90],[4.03,.34,-.90],[3.66,.72,-.90],[3.66,0,-.90],[2.94,0,-.80],[4.2,0,-.80]],
 schilder:['motor','kupplung','kardan','getriebe','achse','zug','strasse','bremse']};
/** Stationen in der Reihenfolge des Kraftflusses. d Blickrichtung (vom Ziel zur Kamera), box Ausschnitt [x0,y0,z0,x1,y1,z1], dh/boxh im Hochformat, pfeile/schilder: was dort zu sehen ist */
export const STUFEN=[
 {id:'kolben',name:'Kolben',titel:'Verbrennung und Kolben',pfeile:/^(druck|hub|dreh-kurbel)/,schilder:['druck','kolben','pleuel'],d:[-.95,.42,1],box:[.90,.30,-.17,1.36,.76,.17],dh:[-1.1,.5,.8]},
 {id:'kurbel',name:'Kurbelwelle',titel:'Pleuel und Kurbelwelle',pfeile:/^(druck|kurbel-t|dreh-(kurbel|schwung))/,schilder:['druck','zapfen','kurbel','schwung'],d:[-.85,.28,1],box:[.82,.22,-.17,1.62,.66,.17],dh:[-1.3,.5,.8]},
 {id:'kupplung',name:'Kupplung',titel:'Schwungrad und Kupplung',pedale:true,pfeile:/^(dreh-(schwung|scheiben|kardan-v)|pedal|lager)/,schilder:['schwung','scheiben','pedal','lager'],d:[1,.58,.86],box:[1.44,.18,-.18,1.90,.60,.50],dh:[1,.62,.7]},
 {id:'kardan',name:'Kardanwelle',titel:'Kardanwelle im Torque Tube',pfeile:/^dreh-(kardan|scheiben|schwung|ein)/,schilder:['kupplung','kardan','ein'],d:[-.62,.62,1],box:[1.55,.18,-.18,3.20,.52,.18],dh:[-1,.95,.45]},
 {id:'getriebe',name:'Gangräder',titel:'Gangräder im Getriebe',pfeile:/^(dreh-(ein|aus)$|zahn-[12]|muffe)/,schilder:['ein','paar','aus','zahn','muffe'],d:[-.80,.72,1],box:[3.03,.24,-.10,3.60,.48,.14],dh:[-1.2,1.0,.7],ohne:/L$/},
 {id:'achse',name:'Achsantrieb',titel:'Kegelrad und Tellerrad',pfeile:/^(dreh-(aus|teller)$|zahn-teller)/,schilder:['ritzel','teller','zahnT'],d:[-1,.62,.95],box:[3.40,.20,-.12,3.80,.48,.17],ohne:/L$/},
 {id:'diff',name:'Differenzial',titel:'Differenzial',pfeile:/^(dreh-(teller|welle-[lr])$|zahn-teller)/,schilder:['teller','kegel','links','rechts'],d:[-.55,.95,-1],box:[3.50,.22,-.26,3.80,.48,.20],dh:[-.5,1.0,-.9],ohne:/R$/},
 {id:'wellen',name:'Antriebswellen',titel:'Antriebswellen',pfeile:/^(dreh-(welle|teller|rad))/,schilder:['links','rechts','teller'],d:[-1,.72,.42],box:[3.26,0,-.95,4.0,.72,.95],dh:[-.75,1.1,.42]},
 {id:'rad',name:'Hinterräder',titel:'Radnabe, Felge und Reifen',pfeile:/^(dreh-rad|moment)/,schilder:['zug','raddreh'],d:[-.75,.36,1],box:[3.22,.02,.45,4.10,.76,1.0]},
 {id:'strasse',name:'Straße',titel:'Reifen und Straße',pfeile:/^(dreh-rad|strasse|auto|bremse)/,schilder:['aufStrasse','aufAuto','bremse'],d:[-.62,.34,1],box:[2.84,-.02,.40,4.48,.74,1.0],dh:[-.62,.40,1]}];
/** Zahlen je Station: zwei kurze Zeilen */
export function zahlen(id,o){
 switch(id){
  case'kolben':return[dreh(o.nMot),o.tKup<0?'bremst':o.tKup?zahl(o.druck,1)+NB+'bar':o.laeuft?'ohne Last':'0'+NB+'bar'];
  case'kurbel':return[dreh(o.nMot),nm(o.tKup)];
  case'kupplung':case'kardan':return[dreh(o.nEin),nm(o.tEin)];
  case'getriebe':return[dreh(o.nAus),nm(o.tAus)];
  case'achse':return[dreh(o.nKorb),nm(o.tKorb)];
  case'diff':return[Math.abs(o.nL-o.nR)>.6?dreh(o.nL).replace('/min','')+' | '+dreh(o.nR):dreh(o.nKorb),nm(o.tKorb)];
  case'wellen':case'rad':return[dreh(o.nKorb),o.tL?'2'+NB+'×'+NB+nm(o.tL):nm(0)];
  case'strasse':return[zahl(Math.abs(o.kmh),0)+NB+'km/h',kraftText(o.fStr)];}
 return['',''];
}
const hinten=o=>!o.laeuft?'Der Motor steht. Hier kommt keine Kraft an.':o.modus==='getrennt'?'Die Kupplung ist getreten: Hier kommt keine Kraft an.':o.modus==='leerlauf'?'Kein Gang eingelegt: Der Weg endet im Getriebe, hier kommt keine Kraft an.':null;
/** Ein klarer Satz (höchstens drei) zu dem, was an dieser Station gerade geschieht */
export function satz(id,o){
 const S=o.modus==='schub',Z=o.modus==='zug',g=GANGNAME(o.gang).replace(' ',NB),i=o.i,r=o.gang===-1;
 switch(id){
  case'ganz':return o.bremsV?`Die Bremsen halten alle vier Räder zurück. Die Straße drückt das Auto mit ${kraftText(2*(o.bremsV+o.bremsH))} nach ${o.v<0?'vorn':'hinten'}.${S?' Dazu bremst der Motor über die Hinterräder.':''}`:!o.laeuft?'Der Motor steht. Kupplung treten und starten, dann beginnt die Kraft zu laufen.':o.modus==='getrennt'?'Die Kupplung ist getreten: Der Motor dreht weiter, dahinter ist der Weg unterbrochen.':o.modus==='leerlauf'?'Kein Gang eingelegt: Der Weg endet im Getriebe.':
   Z?`Die Kraft läuft vom Kolben bis zur Straße. Im ${r?'Rückwärtsgang':g} kommt an den Hinterrädern ${zahl(Math.abs(o.i*ACHSE),1)}-mal so viel Drehmoment an, wie der Motor abgibt.`:S?'Fuß vom Gas: Jetzt treiben die Räder den Motor an. Die Kraft läuft rückwärts und bremst das Auto.':'Das Auto rollt. Gas geben, dann läuft die Kraft bis zur Straße.';
  case'kolben':return!o.laeuft?'Der Motor steht, in den Zylindern verbrennt nichts.':S?'Fast ohne Gas saugen die Kolben gegen die geschlossenen Drosselklappen an. Der Unterdruck hält sie zurück, das bremst.':
   'Das brennende Gemisch drückt den Kolben nach unten. In jeder Umdrehung der Kurbelwelle zünden sechs der zwölf Zylinder.';
  case'kurbel':return S?'Die Räder drehen die Kurbelwelle weiter, die Kolben halten dagegen. Die Kraft am Hubzapfen zeigt gegen die Drehrichtung.':'Das Pleuel drückt neben der Drehachse auf den Hubzapfen. So wird aus dem Auf und Ab eine Drehung.';
  case'kupplung':return o.modus==='getrennt'?'Pedal getreten: Zwischen Scheiben und Platten ist Luft. Das Schwungrad dreht weiter, dahinter kommt nichts an.':o.schleift&&o.laeuft?`Die Kupplung schleift: Vorn ${dreh(o.nMot)}, dahinter ${dreh(o.nEin)}. Das Drehmoment geht durch, der Unterschied der Drehzahlen wird zu Wärme.`:
   !o.laeuft?'Der Motor steht. Zum Starten das Kupplungspedal ganz treten.':'Die Tellerfeder presst zwei Reibscheiben fest. Drehzahl und Drehmoment gehen unverändert hindurch.';
  case'kardan':return o.modus==='getrennt'||!o.laeuft?hinten(o):o.modus==='leerlauf'?'Die Welle dreht leer mit, weil im Getriebe kein Gang eingelegt ist.':'Die Kohlefaserwelle bringt Drehzahl und Drehmoment unverändert nach hinten zum Getriebe.';
  case'getriebe':if(o.schaltet&&o.vorgang)return o.vorgang;if(!o.gang)return'Leerlauf: Keine Schiebemuffe greift. '+(Math.abs(o.nEin)>=1?'Die Zahnräder drehen mit, die Ausgangswelle bekommt keine Kraft.':Math.abs(o.nAus)>=1?'Nur die Ausgangswelle wird von den Rädern mitgedreht.':'Alles steht still.');
   if(S)return'Die Räder treiben den Motor an: '+(r?`Im Rückwärtsgang dreht die Eingangswelle ${mal(i)} schneller und andersherum, das Drehmoment ist ${mal(i)} kleiner.`:Math.abs(i)>1?`Im ${g} dreht die Eingangswelle ${mal(i)} schneller, das Drehmoment ist ${mal(i)} kleiner.`:`Im ${g} dreht die Eingangswelle ${mal(1/i)} langsamer, dafür ist das Drehmoment ${mal(1/i)} größer.`);
   return(r?`Im Rückwärtsgang dreht ein drittes Zahnrad die Richtung um. Das Drehmoment wird ${mal(i)} größer.`:Math.abs(i)>1?`Im ${g} wird das Drehmoment ${mal(i)} größer, dafür dreht die Welle ${mal(i)} langsamer.`:`Im ${g} dreht die Ausgangswelle ${mal(1/i)} schneller, dafür sinkt das Drehmoment auf das ${zahl(i,2)}-Fache.`)+(o.tKup?'':' '+(hinten(o)||'Gerade wird keine Kraft übertragen.'));
  case'achse':return S?`Jetzt treibt das Tellerrad das Kegelrad: Zum Motor hin wird das Drehmoment ${mal(ACHSE)} kleiner, die Drehzahl ${mal(ACHSE)} höher.`:`Das kleine Kegelrad treibt das große Tellerrad: Die Drehung geht jetzt quer zum Auto, das Drehmoment wird noch einmal ${mal(ACHSE)} größer.`;
  case'diff':return Math.abs(o.nL-o.nR)>.6?`${o.kurve>0?'Rechtskurve: Das linke':'Linkskurve: Das rechte'} Rad läuft außen und dreht schneller, links ${dreh(o.nL)} und rechts ${dreh(o.nR)}. Das Drehmoment bleibt gleich verteilt.`:S?'Beide Räder treiben das Tellerrad mit gleich viel Drehmoment an. Geradeaus drehen sie gleich schnell, in der Kurve darf das äußere Rad schneller laufen.':'Beide Räder bekommen gleich viel Drehmoment. Geradeaus drehen sie gleich schnell, in der Kurve darf das äußere Rad schneller laufen.';
  case'wellen':return hinten(o)||(S?`Jede Antriebswelle bringt das Drehmoment ihres Rades zum Differenzial, gerade ${nm(o.tL)}.`:`Jede Antriebswelle bringt die Hälfte des Drehmoments zu ihrem Rad${o.tL?`, gerade ${nm(o.tL)}`:''}.`)+' Gelenke an beiden Enden folgen dem Ein- und Ausfedern.';
  case'rad':return hinten(o)||(S?`Jetzt dreht die Straße das Rad. Kraft mal Radradius ergibt das Drehmoment: ${kraftText(o.fL)} × ${zahl(RADIUS,2)}${NB}m = ${nm(o.tL)} je Rad.`:o.tL?`Drehmoment geteilt durch den Radradius ergibt die Kraft: ${nm(o.tL)} : ${zahl(RADIUS,2)}${NB}m = ${kraftText(o.fL)} je Rad.`:'Nabe und Felge geben das Drehmoment an den Reifen weiter. Gerade rollt das Rad ohne Antrieb.');
  case'strasse':{const b=o.bremsV?` Die Bremsen halten mit ${kraftText(2*(o.bremsV+o.bremsH))} dagegen.`:'';if(S)return`Motorbremse: Der Reifen schiebt die Straße nach ${r?'hinten':'vorn'}, die Straße bremst das Auto mit ${kraftText(o.fStr)}.${b}`;
   if(!Z)return b?b.trim().replace('Die Bremsen halten','An allen vier Rädern bremst die Straße das Auto: zusammen')
    .replace(/: zusammen mit (.*) dagegen\./,', zusammen mit $1.'):hinten(o)||'Das Auto rollt, zwischen Reifen und Straße wirkt gerade keine Antriebskraft.';
   return r?`Der Reifen drückt die Straße nach vorn. Genauso stark schiebt die Straße das Auto nach hinten: ${kraftText(o.fStr)}.${b}`:`Der Reifen drückt die Straße nach hinten. Genauso stark schiebt die Straße das Auto nach vorn: ${kraftText(o.fStr)}.${b}`;}}
 return'';
}
/** Drehmoment mal Drehzahl an dieser Station; ohne Verluste überall dieselbe Leistung */
export function leistung(id,o){
 if(!o.tKup||id==='ganz'&&o.bremsV)return'';const n={kolben:0,kurbel:[o.tKup,o.nMot],kupplung:[o.tEin,o.nEin],kardan:[o.tEin,o.nEin],getriebe:[o.tAus,o.nAus],achse:[o.tKorb,o.nKorb],diff:[o.tKorb,o.nKorb],wellen:[o.tKorb,o.nKorb],rad:[o.tKorb,o.nKorb]}[id];
 const P=Math.abs(id==='strasse'?o.fStr*o.v/1e3:n?n[0]*n[1]*Math.PI/3e4:o.pMot),kw=zahl(P,P<20?1:0)+NB+'kW';
 return id==='strasse'?`Kraft × Tempo = ${kw}`:n?`Drehmoment × Drehzahl = ${kw}`:`Leistung ${kw}`;
}
export const VEREINFACHT='Vereinfacht dargestellt: ohne Verluste und ohne Schwungmassen, beide Hinterräder erhalten gleich viel Drehmoment, die Reifen rutschen nicht. Pfeillängen und Pulse sind gestaucht.';
