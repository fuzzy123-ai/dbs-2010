// Lektionen: Texte stehen in daten.json (texte.lektionen). Hier steht zu jedem Schritt, was zu sehen ist und sich bewegt.
// s Station, b Ansicht (kurz), o Öffnen 0..1, wahl Auswahl im Motor, w Werte, tut(dt,t) Bewegung, regler Bedienung, rahmen eigene Ansicht, n Namen, die im Bild stehen
const welle=(t,p)=>.5-.5*Math.cos(2*Math.PI*t/p),stufe=(t,L)=>{let s=0;for(const[d,v]of L){if(t<s+d)return v;s+=d;}return L.at(-1)[1];};
export function lektionen(T){
 const z=T.z,zyl=(n,g)=>({zyl:[n],gruppen:['Kurbelwelle'],ohne:['Zündspulen','Saugrohr','Einspritzung'],n:'Lektion',...g}),K=(a,b)=>()=>T.kasten(a,b);
 const einZyl={n:'Ein Zylinder',d:[-.50,.30,-1],hoch:[-.55,.32,-1],pts:K([.86,.22,-.36],[1.10,.80,.10])},oben={n:'Brennraum',d:[-.62,.36,-1],pts:K([.86,.52,-.36],[1.08,.80,-.02])};
 const nah=(n,d,a,b,h)=>({n,d,hoch:h,pts:K(a,b)});
 const hin=(k,p)=>dt=>{z[k]=T.sanft(welle(T.lt,p));};
 return{
 motor:[
  {n:['Kolben', 'Pleuel', 'Kurbelwelle'],s:'motor',o:.5,rahmen:einZyl,wahl:zyl(1,{glas:false}),w:{tempo:22,lauf:1,zyl:1,phi:428}},
  {n:['Einlassventil', 'Auslassventil', 'Kolben'],s:'motor',o:.5,rahmen:oben,wahl:zyl(1,{glas:false}),w:{lauf:0,zyl:1},phi:[360,720,6.5]},
  {n:['Zündkerze', 'Auslassventil', 'Kolben'],s:'motor',o:.5,rahmen:oben,wahl:zyl(1,{glas:false}),w:{lauf:0,zyl:1},phi:[0,360,6.5]},
  {n:['Nockenwelle Einlass', 'Nockenwelle Auslass', 'Steuerkette', 'Ventilfeder', 'Rollenschlepphebel', 'Kurbelwelle'],s:'motor',o:.5,b:'Gesamt',wahl:{n:'Lektion',gruppen:['Nockenwellen','Schlepphebel','Ventilfedern','Ventile Einlass','Ventile Auslass','Steuertrieb','Kurbelwelle'],glas:false},w:{tempo:16,lauf:1}},
  {n:['Kurbelwelle'],s:'motor',o:.5,rahmen:{n:'Zündfolge',d:[-.72,1.05,.55],hoch:[-.95,1.05,.12],pts:K([.80,.24,-.34],[1.62,.74,.34])},wahl:{n:'Lektion',gruppen:['Kurbelwelle','Kolben','Pleuel','Zündkerzen'],glas:false},w:{tempo:9,lauf:1,nummern:1}},
  {n:['Kurbelwelle'],s:'motor',o:.5,rahmen:nah('Kurbelwelle mit allen Kolben',[-.62,.42,1],[.80,.23,-.30],[1.60,.72,.30],[-1.1,.5,.62]),wahl:{n:'Lektion',gruppen:['Kurbelwelle','Kolben','Pleuel'],glas:false},w:{tempo:20,lauf:1,nummern:1}},
  {s:'motor',o:.5,b:'Gesamt',wahl:null,w:{lauf:1},gas:1,tut:()=>{z.tempo=12+z.gas*100;}}],
 kupplung:[
  {n:['Kolben und Kurbelwelle', 'Kupplung', 'Kardanwelle'],s:'antriebsstrang',o:.5,rahmen:nah('Motor, Kupplung und Kardanwelle',[-.55,.62,.95],[.84,.20,-.28],[2.45,.74,.28],[-.8,.9,.45]),w:{pedal:1,lauf:1,gang:1,rollt:false,nEin:0,nAus:0}},
  {n:['Schwungrad', 'Vordere Reibscheibe', 'Zwischenplatte', 'Hintere Reibscheibe', 'Druckplatte', 'Tellerfeder'],s:'kupplung',o:.5,b:'Gesamt',w:{pedal:0,lauf:1}},
  {n:['Kupplungspedal', 'Geberzylinder', 'Kupplungsleitung', 'Zentralausrücker'],s:'pedale',o:1,rahmen:nah('Vom Pedal zur Kupplung',[.40,.26,1],[1.42,.17,-.10],[1.95,.72,.46],[.40,.30,1]),w:{lauf:1},tut:hin('pedal',6)},
  {n:['Schwungrad', 'Vordere Reibscheibe', 'Zwischenplatte', 'Hintere Reibscheibe', 'Druckplatte', 'Tellerfeder'],s:'kupplung',o:.5,b:'Reibflächen',w:{pedal:1,lauf:1},ein:()=>{z.pedal=0;z.pedalZiel=1;z.pedalTempo=.7;}},
  {n:['Schwungrad', 'Vordere Reibscheibe', 'Zwischenplatte', 'Hintere Reibscheibe', 'Druckplatte'],s:'kupplung',o:.5,b:'Reibflächen',w:{lauf:1},tut:()=>{z.pedal=stufe(T.lt%11,[[1.4,1],[5.5,.44],[4,.0]])===1?1:T.lt%11<6.9?T.sanft(1-.56*Math.min(1,(T.lt%11-1.4)/1.2)):Math.max(0,.44-(T.lt%11-6.9)*.5);if(T.lt%11<1.2){z.nEin*=.96;}}},
  {s:'kupplung',o:.5,b:'Gesamt',w:{pedal:0,lauf:1}}],
 antriebsstrang:[
  {s:'antriebsstrang',o:.5,b:'Motor',w:{pedal:0,gang:3,lauf:1,kurve:0}},
  {s:'antriebsstrang',o:.5,rahmen:nah('Kupplung und Kardanwelle',[-.55,.55,.95],[1.45,.20,-.16],[3.05,.52,.16],[-.85,1,.35]),w:{pedal:0,gang:3,lauf:1}},
  {s:'antriebsstrang',o:.5,b:'Gesamt',hell:/^(Getriebegehäuse|Seitendeckel)/,w:{pedal:0,gang:3,lauf:1}},
  {s:'getriebe',o:.5,b:'Zahnräder',w:{lauf:1,gang:1},tut:()=>{const g=T.lt%14<7?1:6;if(T.lt<14&&z.gang!==g&&!T.eigen)T.schalte(g);}},
  {s:'antriebsstrang',o:.5,b:'Gesamt',w:{pedal:0,gang:1,lauf:1,nMot:3000,nEin:3000,kurve:0},zahlen:1},
  {s:'antriebsstrang',o:.5,b:'Differenzial',w:{pedal:0,gang:2,lauf:1,nMot:1500,kurve:.7}},
  {s:'antriebsstrang',o:.5,b:'Hinterachse',w:{pedal:0,gang:2,lauf:1,nMot:1500,kurve:0},eis:1}],
 pedale:[
  {n:['Kupplungspedal', 'Bremspedal', 'Gaspedal'],s:'pedale',o:1,b:'Fußraum',w:{lauf:1},tut:()=>{const t=T.lt%7.5;z.pedal=T.sanft(t<2.5?welle(t,2.5):0);z.bremse=T.sanft(t>=2.5&&t<5?welle(t-2.5,2.5):0);z.gas=T.sanft(t>=5?welle(t-5,2.5):0);}},
  {n:['Gaspedal', 'Pedalwertgeber', 'Drosselklappe'],s:'pedale',o:1,rahmen:nah('Gaspedal und Drosselklappen',[-.70,.62,.95],[.78,.20,-.22],[1.95,.86,.48],[-.95,.8,.4]),w:{lauf:1},tut:hin('gas',6)},
  {n:['Bremspedal', 'Bremskraftverstärker', 'Hauptbremszylinder', 'Vorratsbehälter'],s:'pedale',o:1,b:'Hydraulik',w:{lauf:1},tut:hin('bremse',6)},
  {n:['Kupplungspedal', 'Geberzylinder', 'Kupplungsleitung', 'Zentralausrücker'],s:'pedale',o:1,b:'Gesamt',w:{lauf:1},tut:hin('pedal',6)},
  {s:'antriebsstrang',o:.5,rahmen:nah('Von der Kupplung zu den Rädern',[-.60,.62,.90],[1.52,.05,-.90],[4.02,.72,.90],[-.95,1.05,.28]),w:{gang:1,lauf:1,nMot:1300,rollt:true},tut:()=>{const t=T.lt%10;z.pedal=t<1.5?1:t<3?1-.5*(t-1.5)/1.5:t<5.5?.5:Math.max(0,.5-(t-5.5)*.3);if(t<.4)z.nEin*=.9;}},
  {s:'getriebe',o:.5,b:'Zahnräder',w:{lauf:1,gang:2},tut:()=>{const g=2+Math.floor(T.lt/4)%3;if(z.gang!==g&&!T.eigen)T.schalte(g);}},
  {n:['Hauptbremszylinder', 'ABS-Block', 'Bremssattel'],s:'pedale',o:1,b:'Leitungen',w:{lauf:1},ein:()=>{const f=T.KR?.neuerZustand();if(f){f.v=11;f.gang=f.ziel=2;f.muffe={key:'12',weg:-1};z.fahrt=f;z.gang=2;}},tut:()=>{const t=T.lt;if(T.eigen)return;z.bremse=t<1?0:T.fahrtSteht()?.25:.32;z.pedal=T.fahrtSteht()||Math.abs(z.kmh||0)<14&&t>1?1:0;if(T.fahrtSteht()&&t>4)z.gang=0;}}]
 };
}
