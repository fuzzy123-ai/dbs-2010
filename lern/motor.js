// Bewegung des Motorinneren. Reine Funktionen, kein DOM, kein Import. Laengen in Metern, Winkel in Grad.
// phi = Kurbelwinkel 0..720; phi=0 ist der Zuend-OT von Zylinder 1. Zylinder 1..6 rechte Bank, 7..12 linke Bank (in Fahrtrichtung), jeweils von vorn.
// GLB-Achsen: x nach hinten, y hoch, z nach links (z = -y des Fahrzeugmodells).
// Vereinfacht: Steuerzeiten, Pleuellaenge, Ventilgroessen, Hebelmasse, Kettentrieb, Gasdruck, Einspritzzeit. Zuendfolge siehe DATEN.zuendfolge.
export const DATEN={"zuendfolge":[1,7,5,11,3,9,6,12,2,8,4,10],"bank":30.0,"bohrung":0.089,"hub":0.0795,"kurbelradius":0.03975,"pleuel":0.15,"kompressionshoehe":0.0315,"verdichtung":10.91,"brennraum":49.91,"motormitte":1.235,"kurbel":[0,0.355],"mitte":[0.9762,1.0797,1.1832,1.2867,1.3902,1.4937],"versatz":0.0105,"kroepfung":[0,120,240,240,120,0],"block":0.22205,"kopf":0.22305,"spalt":0.0018,"ventilwinkel":17.0,"ventilabstand":0.018,"ventile":{"E":{"sg":-1,"w":-0.0196,"t0":0.0076127,"r":0.017,"wn":-0.0440076,"schaft":0.0968669,"pw":-0.0164636,"pq":0.1153544},"A":{"sg":1,"w":0.0212,"t0":0.0071235,"r":0.0148,"wn":0.0457571,"schaft":0.0973784,"pw":0.0182131,"pq":0.1153544}},"nockenachse":0.35325,"hebel":{"laenge":0.0345,"pz":0.00525,"druck":0.01,"rolle":[0.0125,0.0045],"rr":0.008,"nocke":[0.0125,0.0275]},"feder":{"unten":0.055366901849061095,"laenge":0.032},"nocken":{"grundkreis":0.015,"hub":0.0095,"mitteE":472.0,"mitteA":248.0,"t1":0.4,"t2":0.8217305,"a1":0.054915170886246964,"a2":0.021272232558818025,"v":0.01398403343565175},"zuendungVorOT":12,"funkeDauer":4,"einspritzung":[368,455],"spannhub":0.0004,"pumpe":{"innen":9,"aussen":10,"achse":[0.0,-0.0027]},"strahl":{"laenge":0.12971,"radius":0.0098,"ende":[0.0178,0.10651,-0.0698]},"kette":{"rechts":{"N":126,"x":0.876,"teilung":0.00795,"kreise":[[0.0,0.0,0.02024450876128909,1.0],[0.46509921638421936,-0.1648587435096676,0.46,-1.0],[0.21625181763249085,0.28304492005960624,0.04048901752257818,1.0],[0.138513340576227,0.32792725071443174,0.04048901752257818,1.0],[-0.9906490441788963,0.5421834397836031,1.1,-1.0]],"je_grad":0.0003533333333333334,"seg":[{"t":"b","c":[0,0],"r":0.0202445,"a0":2.7676393,"da":2.9430102,"l":0.0595798,"i":0},{"t":"g","p":[0.0170161,-0.0109678],"q":[0.0784555,0.0843533],"l":0.1134059,"i":0},{"t":"b","c":[0.4650992,-0.1648587],"r":0.46,"a0":2.5690568,"da":-0.2751998,"l":0.1265919,"i":1},{"t":"g","p":[0.1607252,0.1800419],"q":[0.2430427,0.2526869],"l":0.1097883,"i":1},{"t":"b","c":[0.2162518,0.2830449],"r":0.040489,"a0":-0.8477356,"da":1.8949332,"l":0.076724,"i":2},{"t":"g","p":[0.2364963,0.3181094],"q":[0.1587578,0.3629918],"l":0.0897647,"i":2},{"t":"b","c":[0.1385133,0.3279273],"r":0.040489,"a0":1.0471976,"da":1.782902,"l":0.072188,"i":3},{"t":"g","p":[0.0999728,0.3403363],"q":[0.0564157,0.2050552],"l":0.1421204,"i":3},{"t":"b","c":[-0.990649,0.5421834],"r":1.1,"a0":-0.3114931,"da":-0.0624603,"l":0.0687063,"i":4},{"t":"g","p":[0.0333305,0.1403552],"q":[-0.0188454,0.0073953],"l":0.1428308,"i":4}],"spanner":{"lager":[0.07006518971251025,0.04898409076713359],"kreis":1,"kolben":[0.16050002219568565,0.15440092839105704],"achse":[0.690299427635293,-0.7235238076292907]}},"links":{"N":126,"x":0.862,"teilung":0.00795,"kreise":[[0.0,0.0,0.02024450876128909,1.0],[0.37381085295644423,0.32206911920690634,0.46,-1.0],[-0.138513340576227,0.32792725071443174,0.04048901752257818,1.0],[-0.21625181763249085,0.28304492005960624,0.04048901752257818,1.0],[-0.9620902277155063,-0.5914136174227089,1.1,-1.0]],"je_grad":0.0003533333333333334,"seg":[{"t":"b","c":[0,0],"r":0.0202445,"a0":-2.4634856,"da":2.9430558,"l":0.0595807,"i":0},{"t":"g","p":[0.0179608,0.0093408],"q":[-0.0342981,0.1098261],"l":0.113262,"i":0},{"t":"b","c":[0.3738109,0.3220691],"r":0.46,"a0":-2.6620224,"da":-0.2753433,"l":0.1266579,"i":1},{"t":"g","p":[-0.0766295,0.2287764],"q":[-0.0988658,0.3361388],"l":0.109641,"i":1},{"t":"b","c":[-0.1385133,0.3279273],"r":0.040489,"a0":0.2042269,"da":1.8901682,"l":0.0765311,"i":2},{"t":"g","p":[-0.1587578,0.3629918],"q":[-0.2364963,0.3181094],"l":0.0897647,"i":2},{"t":"b","c":[-0.2162518,0.2830449],"r":0.040489,"a0":2.0943951,"da":1.7877165,"l":0.0723829,"i":3},{"t":"g","p":[-0.2461375,0.2557282],"q":[-0.1501598,0.1507245],"l":0.1422585,"i":3},{"t":"b","c":[-0.9620902,-0.5914136],"r":1.1,"a0":0.740519,"da":-0.0624119,"l":0.0686531,"i":4},{"t":"g","p":[-0.1054525,0.0986384],"q":[-0.0157656,-0.0126998],"l":0.1429682,"i":4}],"spanner":{"lager":[-0.007757465224362714,0.08503271153780897],"kreis":1,"kolben":[-0.05446691529888742,0.21583560085843567],"achse":[0.9705866067150125,0.24075223543185992]}}},"explosion":[{"teile":"^Kurbelwelle$","v":[0.0,-0.16,0.0],"t":[0.3,0.9],"b":1},{"teile":"^Riemenscheibe","v":[-0.104,0.0,0.0],"t":[0.0,0.5]},{"teile":"^Hauptlagerschale unten","v":[0.0,-0.216,0.0],"t":[0.2,0.8]},{"teile":"^Hauptlagerdeckel","v":[0.0,-0.256,0.0],"t":[0.15,0.75]},{"teile":"^Hauptlagerschalen oben","v":[0.0,-0.072,0.0],"t":[0.4,1.0]},{"teile":"^Ölwanne$","v":[0.0,-0.336,0.0],"t":[0.0,0.6]},{"teile":"^Ölpumpe$","v":[-0.04,-0.2,0.0],"t":[0.3,0.9]},{"teile":"^Ölpumpenrotor außen$","v":[-0.068,-0.2,0.0],"t":[0.3,0.95],"b":1},{"teile":"^Ölansaugrohr$","v":[0.0,-0.272,0.0],"t":[0.1,0.7]},{"teile":"^Steuergehäuse$","v":[-0.096,0.0,0.0],"t":[0.1,0.65]},{"teile":"^(Führungsschiene|Kettenspanner|Gleitschiene oben) ","v":[-0.208,0.0,0.0],"t":[0.0,0.55]},{"teile":"^(Spannschiene|Spannkolben) (rechts|links)$","v":[-0.208,0.0,0.0],"t":[0.0,0.55],"b":1},{"teile":"^Kraftstoffleiste ","v":[0.0,0.528,0.0],"t":[0.0,0.55]},{"teile":"^Einspritzventil \\d+$","v":[0.0,0.464,0.0],"t":[0.05,0.65]},{"teile":"^Saugrohrunterteil ","v":[0.0,0.368,0.0],"t":[0.1,0.7]},{"teile":"^Kettenglied (rechts|links) \\d+$","v":[-0.208,0.0,0.0],"t":[0.0,0.55],"b":1},{"teile":"^Laufbuchse","bank":0.072,"t":[0.45,1.0]},{"teile":"^(Kolben|Pleuel) \\d+$","bank":0.1728,"t":[0.4,1.0],"b":1},{"teile":"^Zylinderkopfdichtung","bank":0.2016,"t":[0.35,0.9]},{"teile":"^(Einlass|Auslass)ventil \\d+[ab]$","bank":0.2448,"t":[0.3,0.9],"b":1},{"teile":"^(Zylinderkopf|Ventilsitzringe|Ventilführungen) ","bank":0.3312,"t":[0.25,0.85]},{"teile":"^Ventilfeder (Einlass|Auslass) \\d+[ab]$","bank":0.4176,"t":[0.2,0.8],"b":1},{"teile":"^Zündkerze","bank":0.504,"t":[0.1,0.7]},{"teile":"^Ventilspielausgleicher","bank":0.432,"t":[0.2,0.8]},{"teile":"^Schlepphebel (Einlass|Auslass) \\d+[ab]$","bank":0.468,"t":[0.15,0.75],"b":1},{"teile":"^Zündspule","bank":0.7632,"t":[0.0,0.55]},{"teile":"^Ventildeckel ","bank":0.6912,"t":[0.0,0.6]},{"teile":"^Nockenwelle (Einlass|Auslass) (rechts|links)$","bank":0.5328,"t":[0.05,0.65],"b":1},{"teile":"^Nockenwellen-Lagerdeckel","bank":0.5904,"t":[0.0,0.6]}]};
const D=DATEN,R=Math.PI/180,mod=(a,b)=>((a%b)+b)%b,c30=Math.cos(D.bank*R),s30=Math.sin(D.bank*R);
export const TAKTE=['Arbeiten','Ausstoßen','Ansaugen','Verdichten'];
export const bank=i=>i<=6?1:-1;                                   // +1 rechts, -1 links
const zuend=[];D.zuendfolge.forEach((z,k)=>{zuend[z]=60*k;});
export const zuendwinkel=i=>zuend[i];                             // Kurbelwinkel des Zuend-OT
const xm=i=>D.mitte[(i-1)%6]-D.versatz*bank(i);                   // Zylinderachse in x
/** Kolbenweg ab OT (m) bei Kurbelwinkel a nach OT */
export function schubkurbel(a){const r=D.kurbelradius,l=D.pleuel,x=a*R;return r+l-(r*Math.cos(x)+Math.sqrt(l*l-(r*Math.sin(x))**2));}
/** Hub eines Nockens (m), q = Nockenwinkel vor/nach der Nockenspitze */
export function nockenhub(q){const N=D.nocken,x=N.t1+N.t2-Math.abs(q*R);if(x<=0)return 0;if(x<=N.t1)return N.a1*N.t1/Math.PI*(x-N.t1/Math.PI*Math.sin(Math.PI*x/N.t1));
  const y=Math.min((x-N.t1)/N.t2,1);return N.v*N.t1/2+N.v*N.t2*y-N.a2*N.t2*N.t2*(y*y/2+(1-(1-y)**6)/30-y/5);}
const winkel=(i,phi)=>mod(phi-zuend[i],720);
/** Ventilhub (m); art 'E' Einlass oder 'A' Auslass */
export function ventilhub(i,art,phi){const q=mod(winkel(i,phi)-(art==='E'?D.nocken.mitteE:D.nocken.mitteA)+360,720)-360;return nockenhub(q/2);}
/** Winkel des Schlepphebels (Grad) bei Ventilhub h (m), 0 = geschlossen. Er dreht sich um die Kugel des Spielausgleichers, seine runde Druckflaeche (Radius druck) schiebt das Schaftende. */
export function hebelwinkel(h){const H=D.hebel,B=H.druck-H.pz;return(Math.atan2(B,H.laenge)+Math.asin((h-B)/Math.hypot(H.laenge,B)))/R;}
// Weg der Rolle auf dem Nocken: Rollenmitte im Nockensystem, daraus die Bogenlaenge des Beruehrpunkts, auf ganze Umdrehungen gerundet
const NS=180,ROLLWEG=(()=>{const H=D.hebel,p=[];for(let k=0;k<=NS;k++){const al=360*k/NS-180,d=hebelwinkel(nockenhub(al))*R,a=H.rolle[0]-H.laenge,b=H.rolle[1]-H.pz,u=H.laenge+a*Math.cos(d)-b*Math.sin(d)-H.nocke[0],v=H.pz+a*Math.sin(d)+b*Math.cos(d)-H.nocke[1],w=-al*R;p.push([u*Math.cos(w)-v*Math.sin(w),u*Math.sin(w)+v*Math.cos(w)]);}
  const c=p.map((q,k)=>{const i=k%NS,a=p[(i+NS-1)%NS],b=p[(i+1)%NS],t=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...t);let n=[t[1]/l,-t[0]/l];if(n[0]*q[0]+n[1]*q[1]<0)n=[-n[0],-n[1]];return[q[0]-H.rr*n[0],q[1]-H.rr*n[1]];}),S=[0];for(let k=1;k<=NS;k++)S.push(S[k-1]+Math.hypot(c[k][0]-c[k-1][0],c[k][1]-c[k-1][1]));const g=Math.round(S[NS]/(2*Math.PI*H.rr))*360/S[NS];return S.map(x=>x*g);})();
/** Drehwinkel der Rolle (Grad) beim Nockenwinkel q nach der Nockenspitze */
export function rollwinkel(q){const x=mod(q+180,360)/360*NS,k=Math.min(NS-1,Math.floor(x));return ROLLWEG[k]+(ROLLWEG[k+1]-ROLLWEG[k])*(x-k);}
/** Zustand eines Zylinders: Takt, Anteil im Takt 0..1, Kolbenweg ab OT in mm, Ventilhuebe in mm */
export function takt(i,phi){const a=winkel(i,phi),k=Math.floor(a/180)%4;return{takt:TAKTE[k],nr:k,anteil:(a-180*k)/180,winkel:a,weg:schubkurbel(a)*1e3,einlass:ventilhub(i,'E',phi)*1e3,auslass:ventilhub(i,'A',phi)*1e3,zuendung:a<D.funkeDauer||a>=720-D.zuendungVorOT};}
/** Farben der Takte (sRGB 0..1), auch fuer eine Legende */
export const FARBEN={ansaugen:[.22,.60,.96],verdichten:[.60,.26,.86],verdichtet:[.52,.10,.72],brennen:[1,.56,.12],arbeiten:[.90,.24,.07],ausstossen:[.47,.42,.36]};
/** Gasinhalt, stark vereinfacht (polytrop, Verbrennung als kurzer Druckanstieg): Volumen in cm3, Druck in bar, Farbe sRGB 0..1, Deckkraft */
export function gas(i,phi){const t=takt(i,phi),A=Math.PI/4*D.bohrung**2*1e6,vc=D.brennraum,V=vc+A*t.weg*1e-3,Vh=A*D.hub,v1=vc+Vh,n=1.32;let p,f;const a=t.winkel,mix=(x,y,k)=>x.map((q,j)=>q+(y[j]-q)*Math.min(1,Math.max(0,k)));
  const{ansaugen:kalt,verdichten:dicht,verdichtet:tief,brennen:heiss,arbeiten:warm,ausstossen:rauch}=FARBEN;
  if(t.nr===2){p=.9;f=mix(rauch,kalt,t.anteil*7);}else if(t.nr===3){p=.95*(v1/V)**n;f=t.anteil<.2?mix(kalt,dicht,t.anteil*5.5):mix(dicht,tief,(t.anteil-.2)/.8);}
  else if(t.nr===0){const q=Math.min(1,a/22),p0=.95*(v1/vc)**n,s=.5-.5*Math.cos(Math.PI*q);p=(p0+(68-p0)*s)*(((vc+A*schubkurbel(22)*1e3*1e-3)/V)**(a>22?1.28:0));f=a<22?mix(tief,heiss,q*1.6):mix(heiss,warm,(a-22)/120);}
  else{p=1.1+2.6*Math.exp(-t.anteil*9);f=mix(warm,rauch,t.anteil*6);}
  const k=Math.min(1,Math.log(Math.max(p,1))/Math.log(68));return{volumen:V,druck:p,farbe:f,deckkraft:.40+.32*k,takt:t.takt};}
// ---- Lage der Teile
const qx=(n,a)=>{const h=a*R/2;n.quaternion.set(Math.sin(h),0,0,Math.cos(h));};           // Drehung um die Laengsachse
const pos=(n,x,y,z)=>n.position.set(x,z,-y);                                                // Fahrzeug (y rechts, z hoch) -> GLB
const lok=(s,w,t)=>[s*(w*c30+t*s30),D.kurbel[1]+t*c30-w*s30];                             // Bank (w zum Auslass, t entlang Zylinder) -> y,z
/** Kettenlauf als Geraden und Boegen um die Kreise C=[[y,z,r,s]], s=+1 Rad innen, -1 Schiene aussen */
export function lauf(C){const n=C.length,T=[],S=[];for(let i=0;i<n;i++){const[y,z,r,s]=C[i],[y2,z2,r2,s2]=C[(i+1)%n],a=Math.atan2(z2-z,y2-y)-Math.asin((s2*r2-s*r)/Math.hypot(y2-y,z2-z)),u=-Math.sin(a),v=Math.cos(a);T.push([y-s*r*u,z-s*r*v,y2-s2*r2*u,z2-s2*r2*v]);}
  for(let i=0;i<n;i++){const[y,z,r,s]=C[i],e=T[(i+n-1)%n],[py,pz,qy,qz]=T[i],a0=Math.atan2(e[3]-z,e[2]-y),da=mod((Math.atan2(pz-z,py-y)-a0)*s,2*Math.PI);S.push({t:'b',c:[y,z],r,a0,da:da*s,l:r*da,i},{t:'g',p:[py,pz],q:[qy,qz],l:Math.hypot(qy-py,qz-pz),i});}return S;}
/** Weg des Spannkolbens (m) bei Kurbelwinkel phi: Die Spannschiene federt mit dem Wechselmoment der Nockenwellen, sechs Stoesse je Nockenwellenumdrehung */
export const spannweg=(seite,phi)=>D.spannhub*Math.sin((3*phi+(seite==='links'?180:0))*R);
const spannwinkel=(P,p)=>{const y=P.kolben[0]-P.lager[0],z=P.kolben[1]-P.lager[1];return p/(z*P.achse[0]-y*P.achse[1]);};      // rad, um das Lager der Schiene
/** Kettenlauf bei Kurbelwinkel phi einschliesslich federnder Spannschiene */
export function kettenlauf(seite,phi){const K=D.kette[seite],P=K.spanner,e=spannwinkel(P,spannweg(seite,phi)),C=K.kreise.map(c=>[...c]),q=C[P.kreis],y=q[0]-P.lager[0],z=q[1]-P.lager[1];q[0]=P.lager[0]+y*Math.cos(e)-z*Math.sin(e);q[1]=P.lager[1]+y*Math.sin(e)+z*Math.cos(e);return lauf(C);}
/** Punkt der Kette nach Weg s (m); der Lauf wird auf die feste Kettenlaenge bezogen */
export function kettenpunkt(seite,s,seg=D.kette[seite].seg){const K=D.kette[seite];let L=0,q;for(q of seg)L+=q.l;s=mod(s,K.N*K.teilung)*L/(K.N*K.teilung);for(q of seg){if(s<=q.l)break;s-=q.l;}const f=Math.min(1,s/q.l);if(q.t==='g')return[q.p[0]+(q.q[0]-q.p[0])*f,q.p[1]+(q.q[1]-q.p[1])*f];const a=q.a0+q.da*f;return[q.c[0]+q.r*Math.cos(a),q.c[1]+q.r*Math.sin(a)];}
// ---- Auseinanderziehen: DATEN.explosion = [{teile:Regex, v:[x,y,z] GLB oder bank:Weg entlang der Zylinderachse, t:[von,bis], b:1 beweglich}]
const EXPL=D.explosion.map(e=>({...e,re:new RegExp(e.teile)})),EV=new Map(),ruhe=new WeakMap();
/** Verschiebung eines Knotens bei voller Explosion: {v:[x,y,z] in GLB-Achsen, t:[von,bis], b} oder null */
export function explosionsvektor(name){if(EV.has(name))return EV.get(name);const e=EXPL.find(e=>e.re.test(name));let r=null;if(e){let v=e.v;if(e.bank){const m=/(\d+)[ab]?$/.exec(name),s=m&&!/^Kettenglied/.test(name)?bank(+m[1]):/links/.test(name)?-1:1;v=[0,e.bank*c30,-s*e.bank*s30];}r={v,t:e.t,b:!!e.b};}EV.set(name,r);return r;}
const weich=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
function zieheAus(nodes,ex){let B=ruhe.get(nodes);if(ex<=0&&!B)return;if(!B)ruhe.set(nodes,B=new Map());
  for(const name in nodes){const e=explosionsvektor(name),n=nodes[name];if(!e){if(/^Gas \d+$/.test(name))n.visible=ex<=.001;else if(ex>.001&&/^(Zündfunke|Einspritzstrahl) \d+$/.test(name))n.visible=false;continue;}const p=n.position,k=weich((ex-e.t[0])/(e.t[1]-e.t[0]));let a;
    if(e.b)a=[p.x,p.y,p.z];else{if(!B.has(name))B.set(name,[p.x,p.y,p.z]);a=B.get(name);}
    p.set(a[0]+e.v[0]*k,a[1]+e.v[1]*k,a[2]+e.v[2]*k);}
  if(ex<=0)ruhe.delete(nodes);}
const geordnet=new WeakSet();
/** Funke und Kraftstoffnebel sind durchsichtig und liegen im Gas oder davor: erst Gas (renderOrder 0 bis 4), dann Nebel, Lichtschein, Lichtbogen. Macht poseMotor beim ersten Aufruf selbst. */
export function ordne(nodes){for(let i=1;i<=12;i++)for(const k of['Einspritzstrahl ','Zündfunke '])nodes[k+i]?.traverse?.(m=>{if(m.isMesh){m.renderOrder=k[0]==='E'?5:m.material?.name==='funke'?7:6;m.castShadow=m.receiveShadow=false;}});}
/** Stellt alle beweglichen Knoten. nodes: Name -> Object3D (siehe sammle). phi Kurbelwinkel, ex 0..1 zieht das Motorinnere auseinander.
 *  Rueckgabe: takt(1..12) als Liste. */
export function poseMotor(nodes,{phi=0,ex=0}={}){
  let n;const Kx=D.motormitte,Kz=D.kurbel[1];if(!geordnet.has(nodes)){geordnet.add(nodes);ordne(nodes);}
  if(n=nodes['Kurbelwelle']){pos(n,Kx,0,Kz);qx(n,phi);}
  for(let i=1;i<=12;i++){const s=bank(i),x=xm(i),a=winkel(i,phi),w=schubkurbel(a),tp=D.kurbelradius+D.pleuel-w,[py,pz]=lok(s,0,tp);
    if(n=nodes['Kolben '+i]){pos(n,x,py,pz);const h=-s*D.bank*R/2;if(s>0)n.quaternion.set(Math.sin(h),0,0,Math.cos(h));else n.quaternion.set(0,Math.cos(h),Math.sin(h),0);}
    if(n=nodes['Pleuel '+i]){const th=(D.bank+D.kroepfung[(i-1)%6]-phi)*R,cy=D.kurbelradius*Math.sin(th),cz=Kz+D.kurbelradius*Math.cos(th);pos(n,x,py,pz);qx(n,-Math.atan2(py-cy,pz-cz)/R);}
    for(const art of['E','A']){const V=D.ventile[art],hub=ventilhub(i,art,phi),be=s*(D.bank+V.sg*D.ventilwinkel),nm=art==='E'?'Einlass':'Auslass',ax=[V.sg*Math.sin(D.ventilwinkel*R),Math.cos(D.ventilwinkel*R)];
      for(const[k,dx]of[['a',-D.ventilabstand],['b',D.ventilabstand]]){
        const at=d=>lok(s,V.w+ax[0]*d,D.kopf+V.t0+ax[1]*d);let q;
        if(n=nodes[nm+'ventil '+i+k]){q=at(-hub);pos(n,x+dx,q[0],q[1]);qx(n,-be);}
        if(n=nodes['Schlepphebel '+nm+' '+i+k]){q=lok(s,V.pw,D.kopf+V.pq);pos(n,x+dx,q[0],q[1]);const innen=-V.sg*s,d=hebelwinkel(hub);        // innen: Seite der Zuendkerze in y
          if(innen>0)qx(n,-be+d);else{const h=(-be-d)*R/2;n.quaternion.set(0,Math.cos(h),Math.sin(h),0);}
          const m=nodes['Rolle '+nm+' '+i+k];if(m)qx(m,-innen*rollwinkel(mod(a-(art==='E'?D.nocken.mitteE:D.nocken.mitteA)+360,720)/2-180));}
        if(n=nodes['Ventilfeder '+nm+' '+i+k]){q=at(D.feder.unten);pos(n,x+dx,q[0],q[1]);qx(n,-be);n.scale.set(1,(D.feder.laenge-hub)/D.feder.laenge,1);}
      }}
    if(n=nodes['Gas '+i+' Hub'])n.scale.set(1,Math.max(1e-4,w+D.spalt),1);
    if(n=nodes['Zündfunke '+i])n.visible=a>=720-D.zuendungVorOT||a<D.funkeDauer;if(n=nodes['Einspritzstrahl '+i])n.visible=a>=D.einspritzung[0]&&a<D.einspritzung[1];}
  if(n=nodes['Ölpumpenrotor außen']){const P=D.pumpe;pos(n,Kx,P.achse[0],Kz+P.achse[1]);qx(n,phi*P.innen/P.aussen);}
  for(const L of['rechts','links']){const s=L==='rechts'?1:-1;
    for(const[art,nm]of[['E','Einlass'],['A','Auslass']])if(n=nodes['Nockenwelle '+nm+' '+L]){const q=lok(s,D.ventile[art].wn,D.nockenachse);pos(n,Kx,q[0],q[1]);qx(n,phi/2);}
    const K=D.kette[L],P=K.spanner,p=spannweg(L,phi),sg=kettenlauf(L,phi),sh=mod(K.je_grad*phi,K.N*K.teilung);
    if(n=nodes['Spannschiene '+L]){pos(n,Kx,P.lager[0],Kz+P.lager[1]);qx(n,spannwinkel(P,p)/R);}
    if(n=nodes['Spannkolben '+L])pos(n,Kx,P.kolben[0]-P.achse[0]*p,Kz+P.kolben[1]-P.achse[1]*p);
    if(nodes['Kettenglied '+L+' 1']){let c=kettenpunkt(L,sh,sg);for(let k=0;k<K.N;k++){const q=kettenpunkt(L,(k+1)*K.teilung+sh,sg);if(n=nodes['Kettenglied '+L+' '+(k+1)]){pos(n,K.x,c[0],Kz+c[1]);qx(n,Math.atan2(q[1]-c[1],q[0]-c[0])/R);}c=q;}}}
  zieheAus(nodes,ex);return Array.from({length:12},(_,k)=>takt(k+1,phi));
}
/** Faerbt die Gasvolumen nach dem Takt (three.js-Materialien 'gas 1'..'gas 12') */
export function toeneGas(nodes,phi){for(let i=1;i<=12;i++){const m=nodes['Gas '+i+' Säule']?.material;if(!m)continue;const g=gas(i,phi);m.color.setRGB(...g.farbe,'srgb');m.emissive?.copy(m.color).multiplyScalar(.30);m.opacity=g.deckkraft;m.transparent=true;m.depthWrite=false;const d=nodes['Gas '+i+' Dach'];if(d&&d.material!==m){d.material.color.copy(m.color);d.material.emissive?.copy(m.emissive);d.material.opacity=m.opacity;d.material.transparent=true;d.material.depthWrite=false;}}}
/** Name -> Knoten; benutzt den unveraenderten Namen (GLTFLoader ersetzt Leerzeichen) */
export function sammle(wurzel){const o={};wurzel.traverse(n=>{const k=n.userData?.name||n.name;if(k&&!(k in o))o[k]=n;});return o;}
/** Optional: gleiche Teile (Ventile, Federn, Kettenglieder, Kolben ...) zu InstancedMesh zusammenfassen; spart mehrere hundert Zeichenaufrufe.
 *  const b=buendeln(THREE,wurzel); nach jedem poseMotor: b.aktualisiere(). b.loesen() stellt die Einzelteile wieder her. */
export function buendeln(THREE,wurzel,{mindestens=6}={}){
  const g=new Map();wurzel.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&![m,m.parent].some(o=>/^(Gas|Zündfunke|Einspritzstrahl) /.test(o?.userData?.name||o?.name||''))){const k=m.geometry.uuid+m.material.uuid;(g.get(k)||g.set(k,[]).get(k)).push(m);}});
  const L=[];for(const ms of g.values()){if(ms.length<mindestens)continue;const im=new THREE.InstancedMesh(ms[0].geometry,ms[0].material,ms.length);im.frustumCulled=false;im.castShadow=ms[0].castShadow;im.receiveShadow=ms[0].receiveShadow;im.userData.teile=ms;ms.forEach(m=>{m.layers.disable(0);});wurzel.add(im);L.push([im,ms]);}
  const inv=new THREE.Matrix4(),M=new THREE.Matrix4(),aktualisiere=()=>{wurzel.updateWorldMatrix(true,true);inv.copy(wurzel.matrixWorld).invert();for(const[im,ms]of L){ms.forEach((m,k)=>{let v=true;for(let p=m;p&&p!==wurzel;p=p.parent)v=v&&p.visible;im.setMatrixAt(k,v?M.multiplyMatrices(inv,m.matrixWorld):M.makeScale(0,0,0));});im.instanceMatrix.needsUpdate=true;}};
  aktualisiere();return{instanzen:L.map(l=>l[0]),aktualisiere,loesen(){for(const[im,ms]of L){wurzel.remove(im);im.dispose();ms.forEach(m=>m.layers.enable(0));}}};
}
