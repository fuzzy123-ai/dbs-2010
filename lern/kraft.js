// Kupplung, Pedale, Getriebe, Differenzial: Bewegung und einfaches Fahrmodell. Reine Funktionen, kein DOM, kein Import.
// Laengen in Metern, Winkel in Grad. phi = Kurbelwinkel wie in motor.js, positive Drehung um +x.
// GLB-Achsen: x nach hinten, y hoch, z nach links (z = -y des Fahrzeugmodells). Linkslenker: Pedale bei z > 0.
// Vereinfacht: Anordnung und Zaehnezahlen der Raeder, Masse der Kupplung und Hydraulik, Bauart der Sperre, Traegheiten im Fahrmodell.
export const DATEN={"ruhe":{"Schwungrad":[1.595,0.355,-0.0],"Schwungrad geschnitten":[1.595,0.355,-0.0],"Kupplungsscheibe vorn":[1.6099,0.355,-0.0],"Kupplungsscheibe hinten":[1.6253,0.355,-0.0],"Zwischenplatte":[1.6176,0.355,-0.0],"Zwischenplatte geschnitten":[1.6176,0.355,-0.0],"Druckplatte":[1.629,0.355,-0.0],"Druckplatte geschnitten":[1.629,0.355,-0.0],"Kupplungsdeckel":[1.63,0.355,-0.0],"Kupplungsdeckel geschnitten":[1.63,0.355,-0.0],"Tellerfeder":[1.6478,0.355,-0.0],"Ausrücklager Laufring":[1.663566,0.355,-0.0],"Ausrücklager":[1.663566,0.355,-0.0],"Nehmerkolben":[1.676566,0.355,-0.0],"Nehmerzylinder":[1.71,0.355,-0.0],"Kupplungsflüssigkeit im Nehmerzylinder":[1.7285,0.355,-0.0],"Kupplungsglocke":[1.58,0.355,-0.0],"Kupplungswelle":[1.68,0.355,-0.0],"Kugelkäfig vorn":[1.764,0.355,-0.0],"Lagerring vorn":[1.764,0.355,-0.0],"Pilotlager":[1.588,0.355,-0.0],"Kardanwelle":[2.4,0.355,-0.0],"Torque Tube":[1.75,0.355,-0.0],"Eingangswelle":[3.3,0.355,-0.0],"Ausgangswelle":[3.3,0.345,0.071302],"Synchronnabe Rückwärtsgang":[-0.1015,0.0,-0.0],"Schiebemuffe Rückwärtsgang":[-0.1015,0.0,-0.0],"Synchronnabe 5./6. Gang":[-0.053,0.0,-0.0],"Schiebemuffe 5./6. Gang":[-0.053,0.0,-0.0],"Synchronnabe 3./4. Gang":[0.0275,0.0,-0.0],"Schiebemuffe 3./4. Gang":[0.0275,0.0,-0.0],"Synchronnabe 1./2. Gang":[0.15,0.0,-0.0],"Schiebemuffe 1./2. Gang":[0.15,0.0,-0.0],"Festrad 1. Gang":[0.181,0.0,-0.0],"Losrad 1. Gang":[3.481,0.345,0.071302],"Synchronring 1. Gang":[0.1611,0.0,-0.0],"Festrad 2. Gang":[0.1205,0.0,-0.0],"Losrad 2. Gang":[3.4205,0.345,0.071302],"Synchronring 2. Gang":[0.1389,0.0,-0.0],"Festrad 3. Gang":[0.056,0.0,-0.0],"Losrad 3. Gang":[3.356,0.345,0.071302],"Synchronring 3. Gang":[0.0386,0.0,-0.0],"Festrad 4. Gang":[-0.0005,0.0,-0.0],"Losrad 4. Gang":[3.2995,0.345,0.071302],"Synchronring 4. Gang":[0.0164,0.0,-0.0],"Festrad 5. Gang":[-0.0255,0.0,-0.0],"Losrad 5. Gang":[3.2745,0.345,0.071302],"Synchronring 5. Gang":[-0.0419,0.0,-0.0],"Festrad 6. Gang":[-0.0805,0.0,-0.0],"Losrad 6. Gang":[3.2195,0.345,0.071302],"Synchronring 6. Gang":[-0.0641,0.0,-0.0],"Festrad Rückwärtsgang":[-0.1275,0.0,-0.0],"Rücklaufrad":[3.1725,0.390628,0.02224],"Achse des Rücklaufrads":[3.1725,0.390628,0.02224],"Losrad Rückwärtsgang":[3.1725,0.345,0.071302],"Synchronring Rückwärtsgang":[-0.1126,0.0,-0.0],"Kugelkäfig Torque Tube hinten":[3.0435,0.355,-0.0],"Lagerring Torque Tube hinten":[3.0435,0.355,-0.0],"Kugelkäfig Eingangswelle vorn":[3.1425,0.355,-0.0],"Lagerring Eingangswelle vorn":[3.1425,0.355,-0.0],"Kugelkäfig Eingangswelle Mitte":[3.387,0.355,-0.0],"Lagerring Eingangswelle Mitte":[3.387,0.355,-0.0],"Kugelkäfig Eingangswelle hinten":[3.5155,0.355,-0.0],"Lagerring Eingangswelle hinten":[3.5155,0.355,-0.0],"Kugelkäfig Ausgangswelle vorn":[3.1425,0.345,0.071302],"Lagerring Ausgangswelle vorn":[3.1425,0.345,0.071302],"Kugelkäfig Ausgangswelle Mitte":[3.387,0.345,0.071302],"Lagerring Ausgangswelle Mitte":[3.387,0.345,0.071302],"Kugelkäfig Ausgangswelle hinten 1":[3.5085,0.345,0.071302],"Lagerring Ausgangswelle hinten 1":[3.5085,0.345,0.071302],"Kugelkäfig Ausgangswelle hinten 2":[3.522,0.345,0.071302],"Lagerring Ausgangswelle hinten 2":[3.522,0.345,0.071302],"Schaltstange 1./2. Gang":[3.45,0.452,-0.052],"Schaltstange 3./4. Gang":[3.3275,0.437,-0.072],"Schaltstange 5./6. Gang":[3.247,0.415,-0.088],"Schaltstange Rückwärtsgang":[3.1985,0.389,-0.098],"Tellerrad":[3.66,0.345,-0.03],"Ausgleichsgehäuse":[3.66,0.345,-0.03],"Druckring links":[0.0,0.0,-0.0],"Außenlamellen links":[0.0,0.0,-0.0],"Innenlamellen links":[3.66,0.345,-0.03],"Druckring rechts":[0.0,0.0,-0.0],"Außenlamellen rechts":[0.0,0.0,-0.0],"Innenlamellen rechts":[3.66,0.345,-0.03],"Ausgleichskegelrad 1":[0.0288,0.0,-0.0],"Ausgleichskegelrad 2":[0.0,-0.0288,-0.0],"Ausgleichskegelrad 3":[-0.0288,0.0,-0.0],"Ausgleichskegelrad 4":[0.0,0.0288,-0.0],"Ausgleichsachsen":[0.0,0.0,-0.0],"Achswellenrad links":[3.66,0.345,-0.03],"Ausgangsflansch links":[3.66,0.345,0.197],"Kugelkäfig Differenzial links":[3.66,0.345,0.0518],"Lagerring Differenzial links":[3.66,0.345,0.0518],"Wellendichtring links":[3.66,0.345,0.172],"Achswellenrad rechts":[3.66,0.345,-0.03],"Ausgangsflansch rechts":[3.66,0.345,-0.197],"Kugelkäfig Differenzial rechts":[3.66,0.345,-0.0895],"Lagerring Differenzial rechts":[3.66,0.345,-0.0895],"Wellendichtring rechts":[3.66,0.345,-0.172],"Getriebegehäuse":[3.66,0.345,-0.0],"Seitendeckel des Differenzials":[3.66,0.345,-0.0],"Kupplungspedal":[1.6,0.79,0.477],"Bremspedal":[1.6,0.79,0.389],"Pedalbock":[1.505,0.69,0.54],"Druckstange Kupplung":[1.6098,0.64,0.645],"Druckstange Bremse":[1.6098,0.64,0.5],"Geberzylinder Kupplung":[1.42,0.64,0.645],"Geberkolben Kupplung":[1.4375,0.64,0.645],"Geberfeder Kupplung":[1.3925,0.64,0.645],"Kupplungsflüssigkeit im Geberzylinder":[1.392,0.64,0.645],"Kupplungsleitung":[1.5,0.5,0.4],"Leitungshalter":[1.46,0.495,0.45],"Nachlaufleitung Kupplung":[1.36,0.71,0.6],"Bremskraftverstärker":[1.4,0.64,0.5],"Membran":[1.42,0.64,0.5],"Membranteller":[1.42,0.64,0.5],"Feder im Bremskraftverstärker":[1.348,0.64,0.5],"Unterdruckanschluss":[1.36,0.71,0.42],"Hauptbremszylinder":[1.27,0.64,0.5],"Primärkolben":[1.318,0.64,0.5],"Sekundärkolben":[1.272,0.64,0.5],"Feder Primärkreis":[1.272,0.64,0.5],"Feder Sekundärkreis":[1.211,0.64,0.5],"Bremsflüssigkeit Kreis 1":[1.272,0.64,0.5],"Bremsflüssigkeit Kreis 2":[1.211,0.64,0.5],"Bremsleitung Kreis 1":[1.2,0.67,0.43],"Bremsleitung Kreis 2":[1.2,0.67,0.43],"Vorratsbehälter":[1.27,0.735,0.5],"Flüssigkeit im Vorratsbehälter":[1.27,0.72,0.5],"Deckel des Vorratsbehälters":[1.24,0.79,0.5],"Gaspedal":[1.648,0.548,0.297],"Pedalwertgeber":[1.648,0.548,0.297],"Signalleitung Pedal":[1.4,0.8,-0.0],"Stellleitung Drosselklappe rechts":[0.9,0.8,-0.2],"Stellleitung Drosselklappe links":[0.9,0.8,-0.2],"Drosselklappengehäuse links":[0.854,0.77,0.152],"Drosselklappe links":[0.854,0.77,0.152],"Drosselklappengehäuse rechts":[0.854,0.77,-0.152],"Drosselklappe rechts":[0.854,0.77,-0.152]},"explosion":{"Kupplungsglocke":{"g":"kupplung","v":[0.0,0.0,0.0]},"Schwungrad":{"g":"kupplung","v":[-0.23,0.0,0.0]},"Kupplungsscheibe vorn":{"g":"kupplung","v":[-0.135,0.0,0.0]},"Zwischenplatte":{"g":"kupplung","v":[-0.075,0.0,0.0]},"Kupplungsscheibe hinten":{"g":"kupplung","v":[-0.018,0.0,0.0]},"Druckplatte":{"g":"kupplung","v":[0.045,0.0,0.0]},"Tellerfeder":{"g":"kupplung","v":[0.105,0.0,0.0]},"Kupplungsdeckel":{"g":"kupplung","v":[0.18,0.0,0.0]},"Ausrücklager Laufring":{"g":"kupplung","v":[0.24,0.0,0.0]},"Ausrücklager":{"g":"kupplung","v":[0.262,0.0,0.0]},"Nehmerkolben":{"g":"kupplung","v":[0.29,0.0,0.0]},"Nehmerzylinder":{"g":"kupplung","v":[0.335,0.0,0.0]},"Kupplungsflüssigkeit im Nehmerzylinder":{"g":"kupplung","v":[0.335,0.0,0.0]},"Pilotlager":{"g":"kupplung","v":[-0.19,0.0,0.0]},"Kupplungswelle":{"g":"kupplung","v":[0.56,0.0,0.0]},"Kugelkäfig vorn":{"g":"kupplung","v":[0.56,0.0,0.0]},"Lagerring vorn":{"g":"kupplung","v":[0.56,0.0,0.0]},"Schwungrad geschnitten":{"g":"kupplung","v":[-0.23,0.0,0.0]},"Zwischenplatte geschnitten":{"g":"kupplung","v":[-0.075,0.0,0.0]},"Druckplatte geschnitten":{"g":"kupplung","v":[0.045,0.0,0.0]},"Kupplungsdeckel geschnitten":{"g":"kupplung","v":[0.18,0.0,0.0]},"Ausgleichsgehäuse":{"g":"differenzial","v":[0.0,0.0,0.3]},"Tellerrad":{"g":"differenzial","v":[0.0,0.0,0.375]},"Ausgleichsachsen":{"g":"differenzial","v":[0.0,0.0,-0.3]},"Ausgleichskegelrad 1":{"g":"differenzial","v":[0.04,-0.0,-0.3]},"Ausgleichskegelrad 2":{"g":"differenzial","v":[0.0,-0.04,-0.3]},"Ausgleichskegelrad 3":{"g":"differenzial","v":[-0.04,-0.0,-0.3]},"Ausgleichskegelrad 4":{"g":"differenzial","v":[-0.0,0.04,-0.3]},"Achswellenrad links":{"g":"differenzial","v":[0.0,0.0,0.052]},"Druckring links":{"g":"differenzial","v":[0.0,0.0,-0.212]},"Außenlamellen links":{"g":"differenzial","v":[0.0,0.0,-0.182]},"Innenlamellen links":{"g":"differenzial","v":[0.0,0.0,0.15]},"Achswellenrad rechts":{"g":"differenzial","v":[0.0,0.0,-0.052]},"Druckring rechts":{"g":"differenzial","v":[0.0,0.0,-0.388]},"Außenlamellen rechts":{"g":"differenzial","v":[0.0,0.0,-0.418]},"Innenlamellen rechts":{"g":"differenzial","v":[0.0,0.0,-0.15]},"Ausgangsflansch links":{"g":"differenzial","v":[0.0,0.0,0.4]},"Ausgangsflansch rechts":{"g":"differenzial","v":[0.0,0.0,-0.23]},"Kugelkäfig Differenzial links":{"g":"differenzial","v":[0.0,0.0,0.43]},"Kugelkäfig Differenzial rechts":{"g":"differenzial","v":[0.0,0.0,-0.185]},"Lagerring Differenzial links":{"g":"differenzial","v":[0.0,0.0,0.43]},"Lagerring Differenzial rechts":{"g":"differenzial","v":[0.0,0.0,-0.185]},"Wellendichtring links":{"g":"differenzial","v":[0.0,0.0,0.35]},"Wellendichtring rechts":{"g":"differenzial","v":[0.0,0.0,-0.1]},"Schaltstange 1./2. Gang":{"g":"getriebe","v":[0.0,0.09,-0.02]},"Schaltstange 3./4. Gang":{"g":"getriebe","v":[0.0,0.09,-0.02]},"Schaltstange 5./6. Gang":{"g":"getriebe","v":[0.0,0.09,-0.02]},"Schaltstange Rückwärtsgang":{"g":"getriebe","v":[0.0,0.09,-0.02]},"Eingangswelle":{"g":"getriebe","v":[0.0,0.055,-0.05]},"Kugelkäfig Eingangswelle vorn":{"g":"getriebe","v":[0.0,0.055,-0.05]},"Kugelkäfig Eingangswelle Mitte":{"g":"getriebe","v":[0.0,0.055,-0.05]},"Kugelkäfig Eingangswelle hinten":{"g":"getriebe","v":[0.0,0.055,-0.05]}},"zaehne":{"1":[13,41],"2":[19,37],"3":[25,36],"4":[27,31],"5":[31,29],"6":[33,25],"-1":[18,24,43],"achse":[10,37]},"werk":{"1":3.15,"2":1.95,"3":1.44,"4":1.15,"5":0.94,"6":0.76,"-1":2.39,"achse":3.7},"kupplung":{"HUB":0.0055,"AUS":0.016601464219875153,"SPALT":0.001375,"XB":1.6635657711481333,"saeuleNehmer":0.025534228851866736,"kippK":0.013367713004484303,"biegK":0.005037105624142661,"FAK":2.5,"LEER":0.12,"ALK":11.0,"flaecheGeber":0.0002835287369864788,"flaecheNehmer":0.0010819645098963247},"pedale":{"P":[1.6,0.79],"E":[1.6098,0.64],"HB":0.15031979244264543,"XKB":1.456,"XBV":1.45,"LK":0.15379999999999994,"LB":0.15979999999999994,"geber":0.045500000000000096,"kreis1":0.04600000000000004,"kreis2":0.040999999999999925,"feder":0.06899999999999995,"HP":0.022278932190493483,"DWI":6.0,"ALB":8.5,"ALG":8.0,"KLAPPE":82.0},"schaltung":{"-1":["R",-1],"1":["12",1],"2":["12",-1],"3":["34",1],"4":["34",-1],"5":["56",1],"6":["56",-1]},"gruppen":{"R":"Rückwärtsgang","56":"5./6. Gang","34":"3./4. Gang","12":"1./2. Gang"},"weg":0.0076,"ringweg":0.0006,"klauen":36,"kegel":[10,16],"kurveMax":0.098,"kaefige":["Kugelkäfig vorn","Kugelkäfig Torque Tube hinten","Kugelkäfig Eingangswelle vorn","Kugelkäfig Eingangswelle Mitte","Kugelkäfig Eingangswelle hinten","Kugelkäfig Ausgangswelle vorn","Kugelkäfig Ausgangswelle Mitte","Kugelkäfig Ausgangswelle hinten 1","Kugelkäfig Ausgangswelle hinten 2","Kugelkäfig Differenzial links","Kugelkäfig Differenzial rechts"],"synchronringe":[["Synchronring 1. Gang","12",1],["Synchronring 2. Gang","12",-1],["Synchronring 3. Gang","34",1],["Synchronring 4. Gang","34",-1],["Synchronring 5. Gang","56",1],["Synchronring 6. Gang","56",-1],["Synchronring Rückwärtsgang","R",-1]],"ausgleich":[["Ausgleichskegelrad 1",[1.0,-0.0,-0.0]],["Ausgleichskegelrad 2",[6.123233995736766e-17,-1.0,-0.0]],["Ausgleichskegelrad 3",[-1.0,-1.2246467991473532e-16,-0.0]],["Ausgleichskegelrad 4",[-1.8369701987210297e-16,1.0,-0.0]]]};
const D=DATEN,R=Math.PI/180,klemm=(x,a,b)=>x<a?a:x>b?b:x,misch=(a,b,k)=>a+(b-a)*k;
export const GAENGE=[-1,0,1,2,3,4,5,6];
export const ZAEHNE=D.zaehne;                                   // Gang -> [Festrad, Losrad], Rueckwaertsgang [Festrad, Ruecklaufrad, Losrad], achse [Ritzel, Tellerrad]
export const GANGNAME=g=>g===-1?'Rückwärtsgang':g===0?'Leerlauf':g+'. Gang';
/** Luftspalt an jeder der vier Reibflaechen: in Wirklichkeit rund einen halben Millimeter, im Modell faktor-fach */
export const LUFTSPALT={faktor:D.kupplung.FAK,echt:D.kupplung.SPALT/D.kupplung.FAK,dargestellt:D.kupplung.SPALT,flaechen:4,abhubDruckplatte:D.kupplung.HUB/D.kupplung.FAK};
const AR=ZAEHNE.achse[1]/ZAEHNE.achse[0];
/** Uebersetzungen: i = Umdrehungen der Eingangswelle je Umdrehung der Ausgangswelle (negativ = Drehrichtung umgekehrt), gesamt bis zum Rad */
export function raten(gang){
  const g=Math.round(gang)||0;if(!g)return{gang:0,name:'Leerlauf',i:null,achse:AR,gesamt:null,zaehne:null};
  const z=ZAEHNE[g],i=g===-1?-z[2]/z[0]:z[1]/z[0];return{gang:g,name:GANGNAME(g),i,achse:AR,gesamt:i*AR,zaehne:z,werksangabe:D.werk[g]};
}
// ---------------------------------------------------------------- Kupplung und Hydraulik
const K=D.kupplung,P=D.pedale;
/** Weganteil des Ausruecklagers 0..1: das erste Stueck Pedalweg schliesst nur die Bohrung zum Vorratsbehaelter */
export const ausrueckweg=p=>klemm((p-K.LEER)/(1-K.LEER),0,1);
/** Abhub der Druckplatte 0..1: zuerst entspannt sich die Belagfederung, dann oeffnen die Spalte */
export function abhub(p){const q=ausrueckweg(p);return q<.43?.15*(q/.43)**2:.15+.85*(q-.43)/.57;}
/** Anteil des hoechsten Kupplungsmoments, das bei dieser Pedalstellung uebertragen werden kann (1 = Pedal oben). Schleifpunkt bei etwa halbem Weg. */
export function anpressung(p){const q=ausrueckweg(p)/.46;if(q>=1)return 0;if(q<=0)return 1;const t=1-q;return t*t*(1.65-.65*t);}
const kosy=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];      // Drehung um die Pedalachse
function gestaenge(winkel,L){                                    // Hebel -> Druckstange -> Kolben, Winkel in Grad
  const a=winkel*R,[ex,ez]=kosy(P.E[0]-P.P[0],P.E[1]-P.P[1],a),X=P.P[0]+ex,Z=P.P[1]+ez,s=(P.E[1]-Z)/L;return{X,Z,b:Math.asin(s),weg:(P.E[0]-L)-(X-L*Math.sqrt(1-s*s))};
}
/** Werte der Kupplungsbetaetigung fuer eine Pedalstellung 0..1; Wege in mm */
export function hydraulik(p){
  const g=gestaenge(K.ALK*p,P.LK),g0=gestaenge(K.ALK*Math.min(p,K.LEER),P.LK),w=g.weg-g0.weg,nehmer=w*K.flaecheGeber/K.flaecheNehmer,h=abhub(p);
  return{geberweg:g.weg*1e3,wirksamerWeg:w*1e3,nehmerweg:nehmer*1e3,volumen:w*K.flaecheGeber*1e6,abhub:h*K.HUB/K.FAK*1e3,luftspalt:h*LUFTSPALT.echt*1e3,luftspaltGezeigt:h*LUFTSPALT.dargestellt*1e3,anpressung:anpressung(p),faktor:K.FAK};
}
// ---------------------------------------------------------------- Winkel aller Wellen
/** Winkel in Grad. ein/aus/korb/rad vorwaerts positiv. Alles, was nicht hereingereicht wird, folgt aus den Uebersetzungen. */
export function winkel({phi=0,slip=0,gang=0,kurve=0,wEin,wAus,wRad}={}){
  const r=raten(gang),ein=wEin??phi-slip,aus=wAus??(r.i?ein/r.i:0),korb0=aus/AR;let L,Re;
  if(Array.isArray(wRad))[L,Re]=wRad;else{const w=wRad??korb0,k=kurve*D.kurveMax;L=w*(1+k);Re=w*(1-k);}
  return{motor:phi,ein,aus,korb:Array.isArray(wRad)?(L+Re)/2:korb0,links:L,rechts:Re};
}
/** Stellung der vier Schiebemuffen -1..1 (minus = nach vorn) */
export function muffen(gang,anteil=1){const m={R:0,56:0,34:0,12:0},q=D.schaltung[gang];if(q)m[q[0]]=q[1]*anteil;return m;}
// ---------------------------------------------------------------- Lage der Teile
const setx=(n,g)=>{const h=(g%720)*R/2;n.quaternion.set(Math.sin(h),0,0,Math.cos(h));};
const setz=(n,g)=>{const h=(g%720)*R/2;n.quaternion.set(0,0,Math.sin(h),Math.cos(h));};      // positive Drehung um +z(glTF) = Rad rollt vorwaerts
const setachse=(n,a,g)=>{const h=(g%720)*R/2,s=Math.sin(h);n.quaternion.set(a[0]*s,a[1]*s,a[2]*s,Math.cos(h));};
const NAME=n=>(n.userData&&n.userData.name)||n.name;
/** Knoten einer geladenen Szene nach Namen sammeln (GLTFLoader ersetzt Leerzeichen im .name, das Original steht in userData.name) */
export function sammle(wurzel){const o={};wurzel.traverse(n=>{const k=NAME(n);if(k&&!(k in o)&&D.ruhe[k])o[k]=n;});return o;}
function formen(n,w){const f=m=>{if(m.morphTargetInfluences)w.forEach((x,i)=>{m.morphTargetInfluences[i]=x;});};f(n);(n.children||[]).forEach(f);}
/**
 * Stellt alle beweglichen Knoten.
 * phi Kurbelwinkel, slip Schlupfwinkel der Kupplung, pedal/bremse/gas 0..1, gang -1..6, kurve -1..1 (positiv = Rechtskurve), wEin/wAus/wRad wahlweise von aussen,
 * muffen {R,56,34,12} -1..1 ersetzt gang fuer die Schaltung, einruecken 0..1, schnitt true = umlaufende Teile der Kupplung mit Ausschnitt,
 * ueberhoehung 0..1 (1 = Luftspalt im vollen faktor), ex {kupplung,getriebe,differenzial} 0..1 zieht auseinander
 */
export function poseKraft(nodes,z={}){
  const {pedal=0,bremse=0,gas=0,gang=0,schnitt=true,einruecken=1}=z,W=winkel(z),mu=z.muffen||muffen(gang,einruecken),ex=typeof z.ex==='number'?{kupplung:z.ex,getriebe:z.ex,differenzial:z.ex}:z.ex||{},u=z.ueberhoehung??1;
  const an=(name,dx=0,dy=0,dz=0)=>{const n=nodes[name],r=D.ruhe[name];if(!n)return null;const e=D.explosion[name],k=e?ex[e.g]||0:0;n.position.set(r[0]+dx+(e?e.v[0]*k:0),r[1]+dy+(e?e.v[1]*k:0),r[2]+dz+(e?e.v[2]*k:0));return n;};
  let n;for(const name in D.explosion)an(name);
  // Schwungrad, Deckel, Zwischenplatte, Druckplatte, Feder: drehen mit dem Motor
  const h=abhub(pedal)*u,q=ausrueckweg(pedal)*u,s=K.HUB/4*h;
  for(const [name,dx] of [['Schwungrad',0],['Kupplungsdeckel',0],['Zwischenplatte',2*s],['Druckplatte',4*s]])for(const v of ['',' geschnitten'])if(n=an(name+v,dx)){setx(n,W.motor);n.visible=(v!=='')===!!schnitt;}
  if(n=an('Pilotlager'))setx(n,W.motor);
  const lager=K.AUS*q;if(n=an('Tellerfeder')){setx(n,W.motor);formen(n,[h,(lager-K.kippK*h)/K.biegK]);}
  if(n=an('Ausrücklager Laufring',-lager))setx(n,W.motor);an('Ausrücklager',-lager);an('Nehmerkolben',-lager);
  if(n=an('Kupplungsflüssigkeit im Nehmerzylinder'))n.scale.set((K.saeuleNehmer+lager)/K.saeuleNehmer,1,1);
  // Scheiben und Wellen bis zum Getriebe
  if(n=an('Kupplungsscheibe vorn',s))setx(n,W.ein);if(n=an('Kupplungsscheibe hinten',3*s))setx(n,W.ein);
  for(const name of ['Kupplungswelle','Kardanwelle','Eingangswelle'])if(n=an(name))setx(n,W.ein);
  for(const name of D.kaefige)if(n=an(name)){if(name.includes('Differenzial'))setz(n,.40*W.korb);else setx(n,name.includes('Ausgangswelle')?-.40*W.aus:.40*W.ein);}
  // Zahnraeder: Losraeder drehen immer mit der Eingangswelle, die Ausgangswelle nur mit dem eingerueckten Rad
  for(const g of GAENGE)if(g){const zz=ZAEHNE[g];if(n=an('Losrad '+GANGNAME(g)))setx(n,g===-1?W.ein*zz[0]/zz[2]:-W.ein*zz[0]/zz[1]);}
  if(n=an('Rücklaufrad'))setx(n,-W.ein*ZAEHNE[-1][0]/ZAEHNE[-1][1]);
  if(n=an('Ausgangswelle'))setx(n,-W.aus);
  for(const key in D.gruppen){const G=D.gruppen[key],d=D.weg*(mu[key]||0);an('Schiebemuffe '+G,d);an('Schaltstange '+G,d);}
  for(const [name,key,seite] of D.synchronringe)an(name,seite*D.ringweg*klemm((mu[key]||0)*seite*2,0,1));
  // Achsantrieb und Differenzial
  for(const name of ['Tellerrad','Ausgleichsgehäuse'])if(n=an(name))setz(n,W.korb);
  for(const [sn,w] of [['links',W.links],['rechts',W.rechts]])for(const t of ['Achswellenrad ','Ausgangsflansch ','Innenlamellen '])if(n=an(t+sn))setz(n,w);
  for(const [name,achse] of D.ausgleich)if(n=an(name))setachse(n,achse,(W.rechts-W.links)/2*D.kegel[1]/D.kegel[0]);
  // Kupplungspedal, Druckstange, Geberzylinder
  if(n=an('Kupplungspedal'))setz(n,-K.ALK*pedal);
  let g=gestaenge(K.ALK*pedal,P.LK);if(n=an('Druckstange Kupplung',g.X-P.E[0],g.Z-P.E[1]))n.quaternion.set(0,0,-Math.sin(g.b/2),Math.cos(g.b/2));
  an('Geberkolben Kupplung',-g.weg);for(const name of ['Kupplungsflüssigkeit im Geberzylinder','Geberfeder Kupplung'])if(n=an(name))n.scale.set((P.geber-g.weg)/P.geber,1,1);
  // Bremspedal, Bremskraftverstaerker, Tandemzylinder: zwei hintereinander liegende Kolben, zwei getrennte Kreise
  if(n=an('Bremspedal'))setz(n,-P.ALB*bremse);
  g=gestaenge(P.ALB*bremse,P.LB);if(n=an('Druckstange Bremse',g.X-P.E[0],g.Z-P.E[1]))n.quaternion.set(0,0,-Math.sin(g.b/2),Math.cos(g.b/2));
  const w=g.weg;an('Membranteller',-w);if(n=an('Membran'))formen(n,[w/P.HP]);if(n=an('Feder im Bremskraftverstärker'))n.scale.set((P.feder-w)/P.feder,1,1);
  an('Primärkolben',-w);an('Sekundärkolben',-w/2);
  for(const name of ['Bremsflüssigkeit Kreis 1','Feder Primärkreis'])if(n=an(name,-w/2))n.scale.set((P.kreis1-w/2)/P.kreis1,1,1);
  for(const name of ['Bremsflüssigkeit Kreis 2','Feder Sekundärkreis'])if(n=an(name))n.scale.set((P.kreis2-w/2)/P.kreis2,1,1);
  // Gaspedal und Drosselklappen (kein Seil, nur Signale)
  if(n=an('Gaspedal'))setz(n,-P.ALG*gas);for(const sn of ['links','rechts'])if(n=an('Drosselklappe '+sn))setz(n,(z.klappe??gas)*P.KLAPPE);
  return W;
}
/** Knoten im Kraftfluss, vom Motor zu den Raedern, fuer die Hervorhebung. Bei getretener Kupplung endet er an der Kupplung. */
export function kraftfluss(gang,pedal=0,schnitt=true){
  const v=schnitt?' geschnitten':'',a=['Schwungrad'+v,'Kupplungsdeckel'+v,'Tellerfeder','Druckplatte'+v,'Zwischenplatte'+v];if(anpressung(pedal)<=0)return a;
  a.push('Kupplungsscheibe vorn','Kupplungsscheibe hinten','Kupplungswelle','Kardanwelle','Eingangswelle');if(!gang)return a;
  const g=GANGNAME(gang),m=D.gruppen[D.schaltung[gang][0]];a.push('Festrad '+g);if(gang===-1)a.push('Rücklaufrad');
  a.push('Losrad '+g,'Schiebemuffe '+m,'Synchronnabe '+m,'Ausgangswelle','Tellerrad','Ausgleichsgehäuse','Druckring links','Druckring rechts','Ausgleichsachsen',...D.ausgleich.map(x=>x[0]),'Achswellenrad links','Achswellenrad rechts','Ausgangsflansch links','Ausgangsflansch rechts');return a;
}
// ---------------------------------------------------------------- Fahrmodell
/** Zahlen des Fahrmodells. masse, moment, leerlauf, grenze: Werksangaben. Der Rest sind plausible Annahmen. */
export const FAHRT={masse:1775,radradius:.3425,leerlauf:750,grenze:7000,jMotor:.42,jEin:.032,kupplungMoment:950,rollen:.013,luft:.5*1.2*.33*2.2,bremse:21000,spur:1.574,radiusMin:8,abwuergen:300,synchro:70,schaltzeit:.12,ueberdrehen:7300,
  moment:[[0,150],[500,300],[1000,385],[2000,460],[3000,505],[4000,535],[5000,558],[5750,570],[6500,558],[7000,505]]};
const F=FAHRT,U=Math.PI/30,rkg=F.radradius;
export function motormoment(n){const m=F.moment;for(let i=1;i<m.length;i++)if(n<=m[i][0]){const [a,b]=m[i-1],[c,d]=m[i];return b+(d-b)*(n-a)/(c-a);}return m.at(-1)[1];}
const reibung=n=>32+.0125*n;
/** Fuellung 0..1 bei Pedalstellung g: bei niedriger Drehzahl reicht schon ein kleiner Klappenspalt fuer viel Luft, bei hoher nicht */
export const fuellung=(g,n)=>1-(1-klemm(g,0,1))**(1.25*(2500/Math.max(n,900))**.8);
/** Motordrehzahl (U/min), die sich bei Geschwindigkeit v (m/s) in diesem Gang mit geschlossener Kupplung einstellt */
export function drehzahlImGang(gang,v){const g=raten(gang).gesamt;return g?Math.abs(v*g/rkg)/U:0;}
export function neuerZustand(teil={}){return{t:0,laeuft:true,oM:F.leerlauf*U,oE:F.leerlauf*U,v:0,gang:0,ziel:0,muffe:{key:null,weg:0},phi:0,wEin:0,wAus:0,wRad:[0,0],waerme:0,meldung:'',ereignis:'',abgelehnt:null,...teil};}
/**
 * Ein Zeitschritt. zustand aus neuerZustand() oder dem letzten Aufruf (wird nicht veraendert), eingabe {pedal,bremse,gas 0..1, gang -1..6, kurve -1..1, anlasser, steigung in Prozent}, dt in Sekunden.
 * Rueckgabe enthaelt alles, was poseKraft braucht (phi, wEin, wAus, wRad, muffen, pedal ...), dazu nMot und nEin (U/min), kmh, Moment (Nm), schlupf (U/min), meldung, ereignis,
 * abgelehnt (gewuenschter Gang, der nicht eingelegt wird, sonst null; der Grund steht in meldung, ziel und gang bleiben unveraendert).
 */
export function schritt(zustand,eingabe={},dt=1/60){
  const z={...zustand,wRad:[...zustand.wRad],muffe:{...zustand.muffe},meldung:'',ereignis:'',abgelehnt:null};
  const e={pedal:0,bremse:0,gas:0,gang:z.ziel,kurve:0,anlasser:false,steigung:0,...eingabe};e.pedal=klemm(e.pedal,0,1);e.gas=klemm(e.gas,0,1);e.bremse=klemm(e.bremse,0,1);
  dt=klemm(dt,0,.25);const n=Math.max(1,Math.ceil(dt/.001)),h=dt/n,kap=F.kupplungMoment*anpressung(e.pedal);let Mk=0;
  // Schaltwunsch: nur mit getretener Kupplung, Rueckwaertsgang nur im Stand, kein Gang, in dem der Motor ueberdrehen wuerde
  if(e.gang!==z.ziel){
    if(e.gang===-1&&Math.abs(z.v)>.6)z.meldung='Rückwärtsgang nur im Stand einlegen';
    else if(e.gang>0&&z.v<-.6)z.meldung='Erst anhalten, dann vorwärts';
    else if(drehzahlImGang(e.gang,z.v)>F.ueberdrehen)z.meldung=`Zu schnell für den ${GANGNAME(e.gang)}, der Motor würde überdrehen`;
    else if(anpressung(e.pedal)>.06)z.meldung='Zum Schalten das Kupplungspedal treten';
    else z.ziel=e.gang;
    if(z.meldung)z.abgelehnt=e.gang;
  }
  if(!z.laeuft&&e.anlasser){if(anpressung(e.pedal)>0)z.meldung='Zum Starten das Kupplungspedal ganz treten';else{z.laeuft=true;z.oM=Math.max(z.oM,450*U);z.ereignis='gestartet';}}
  for(let k=0;k<n;k++){
    // --- Schaltung: Muffe zurueck, Gleichlauf herstellen, einruecken
    let Msync=0;const mf=z.muffe,sch=D.schaltung[z.ziel],offen=mf.key!==null&&(!sch||sch[0]!==mf.key||sch[1]*mf.weg<0);
    if(offen){mf.weg-=Math.sign(mf.weg)*Math.min(Math.abs(mf.weg),h/F.schaltzeit);if(z.gang&&Math.abs(mf.weg)<.75)z.gang=0;if(Math.abs(mf.weg)<1e-9){mf.key=null;mf.weg=0;}}
    else if(sch&&z.gang!==z.ziel){
      if(mf.key===null){mf.key=sch[0];mf.weg=0;}
      const i=raten(z.ziel).i,soll=z.v/rkg*AR*i,d=soll-z.oE;
      if(Math.abs(mf.weg)<.42)mf.weg+=sch[1]*Math.min(h/F.schaltzeit,.42-Math.abs(mf.weg)+1e-6);
      else if(Math.abs(d)>.6||anpressung(e.pedal)>.10){Msync=klemm(d*F.jEin/h*.5,-F.synchro,F.synchro);if(anpressung(e.pedal)>.10)z.meldung='Die Synchronringe kommen nicht gegen den Motor an: Kupplung treten';}
      else{ // Klauen finden ihre Luecke: kleiner Winkelausgleich, dann schiebt die Muffe durch
        const rest=1-Math.abs(mf.weg),raster=360/D.klauen*Math.abs(i),ab=z.wEin-i*z.wAus,fehl=ab-Math.round(ab/raster)*raster,anteil=Math.min(1,h/F.schaltzeit/Math.max(rest,1e-6));
        z.wEin-=fehl*anteil;z.oE=soll;mf.weg+=sch[1]*Math.min(h/F.schaltzeit,rest);
        if(1-Math.abs(mf.weg)<1e-9){mf.weg=sch[1];z.gang=z.ziel;z.ereignis='eingelegt';}
      }
    }
    // --- Momente
    const nM=z.oM/U,ge=raten(z.gang).gesamt;let M1;
    if(z.laeuft){const f=reibung(nM),leer=klemm(f+4*(F.leerlauf*U-z.oM),0,170),voll=nM<F.grenze?fuellung(e.gas,nM)*(motormoment(nM)+f):0;M1=Math.min(leer+voll,motormoment(nM)+f)-f;}      // Leerlaufregler plus Fahrpedal
    else M1=-Math.sign(z.oM)*Math.min(70+reibung(nM),Math.abs(z.oM)*F.jMotor/h);
    const roll=F.masse*9.81*F.rollen,hang=F.masse*9.81*Math.sin(Math.atan(e.steigung/100)),Fl=F.luft*z.v*Math.abs(z.v),brems=F.bremse*e.bremse+roll,J1=F.jMotor,sv=Math.sign(z.v);
    const mE=ge?F.masse+F.jEin*(ge/rkg)**2:F.masse,J2=ge?F.jEin+F.masse*(rkg/ge)**2:F.jEin,M2=ge?-(Fl+hang+sv*brems)*rkg/ge:Msync-klemm(z.oE*F.jEin/h,-2.5,2.5);
    // --- Reibkupplung: haelt, solange das noetige Moment unter der Grenze bleibt, sonst rutscht sie
    const noetig=((z.oM-z.oE)/h+M1/J1-M2/J2)/(1/J1+1/J2);Mk=klemm(noetig,-kap,kap);z.waerme+=Math.abs(Mk*(z.oM-z.oE))*h;
    z.oM+=(M1-Mk)/J1*h;if(!z.laeuft&&z.oM*(z.oM-(M1-Mk)/J1*h)<0&&!ge)z.oM=0;
    if(ge){let v=z.v+(Mk*ge/rkg-Fl-hang)/mE*h;const b=brems/mE*h;v=Math.abs(v)<=b?0:v-Math.sign(v)*b;z.v=v;z.oE=v/rkg*ge;}
    else{z.oE+=(Mk+M2)/J2*h;let v=z.v-(Fl+hang)/F.masse*h;const b=brems/F.masse*h;z.v=Math.abs(v)<=b?0:v-Math.sign(v)*b;}
    if(Math.abs(noetig)<=kap&&kap>0){const o=ge?z.oE:(z.oM*J1+z.oE*J2)/(J1+J2);z.oM=o;z.oE=o;}
    if(z.laeuft&&z.oM<F.abwuergen*U){z.laeuft=false;z.ereignis='abgewürgt';}
    // --- Winkel
    const g=180/Math.PI*h;z.phi+=z.oM*g;const wA=z.v/rkg*AR*g;z.wAus+=wA;z.wEin+=ge?wA*raten(z.gang).i:z.oE*g;const kr=e.kurve*F.spur/2/F.radiusMin,wk=z.v/rkg*g;z.wRad[0]+=wk*(1+kr);z.wRad[1]+=wk*(1-kr);z.t+=h;
  }
  if(!z.laeuft&&!z.meldung)z.meldung='Motor aus. Kupplung treten und starten';
  return Object.assign(z,{slip:z.phi-z.wEin,muffen:{R:0,56:0,34:0,12:0,...(z.muffe.key!==null?{[z.muffe.key]:z.muffe.weg}:{})},pedal:e.pedal,bremse:e.bremse,gas:e.gas,kurve:e.kurve,nMot:z.oM/U,nEin:z.oE/U,nRad:z.v/rkg/U,kmh:z.v*3.6,moment:Mk,schlupf:(z.oM-z.oE)/U,greift:kap>0,schleift:kap>0&&Math.abs(z.oM-z.oE)>2,anpressung:anpressung(e.pedal)});
}
