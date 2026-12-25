// Kraftweg, Rechenteil: Drehzahlen, Drehmomente und Kräfte an jeder Stelle zwischen Kolben und Straße, dazu Ort und Richtung aller Pfeile.
// Reine Funktionen ohne DOM und ohne three.js, unter node testbar (pruef/kraftweg_test.mjs).
// Vorzeichen: Drehmoment und Drehzahl der Räder sind vorwärts positiv. GLB-Achsen: x nach hinten, y hoch, z nach links.
// Vereinfacht: keine Verluste, keine Schwungmassen, beide Hinterräder bekommen gleich viel Drehmoment, Reifen rutschen nicht, Bremskraft vorn 62 %.
import {DATEN as DK,raten,FAHRT,GANGNAME,anpressung,ausrueckweg} from './lern/kraft.js';
import {DATEN as DM,takt,gas,bank,schubkurbel,zuendwinkel} from './lern/motor.js';
export const RADIUS=FAHRT.radradius,ACHSE=raten(1).achse,HUBRAUM=.005935,VORN=.62;
const RAT=[-1,0,1,2,3,4,5,6].map(raten),U=Math.PI/30,R=Math.PI/180,klemm=(x,a,b)=>x<a?a:x>b?b:x;
export const rate=g=>RAT[(g|0)+1];
/** Pfeildicke und Farbe wachsen gestaucht: 0 bei 25 Nm, 1 bei 6700 Nm (1. Gang, volles Drehmoment, beide Räder zusammen) */
export const staerke=t=>{const a=Math.abs(t);return a<=25?0:Math.min(1,Math.log(a/25)/Math.log(6700/25));};
const ZUG=[[1,.70,.20],[1,.45,.10],[.90,.09,.075]],SCHUB=[[.42,.78,1],[.20,.50,1],[.24,.27,.95]];
/** Farbe nach Drehmoment: Zug Bernstein bis Rot, Schub (Motorbremse) Hellblau bis Tiefblau; sRGB 0..1 in ziel */
export function farbe(s,schub,ziel){const L=schub?SCHUB:ZUG,q=klemm((s-.18)/.80,0,1)*2,k=q<1?0:1,f=q-k;for(let j=0;j<3;j++)ziel[j]=L[k][j]+(L[k+1][j]-L[k][j])*f;return ziel;}
export const FARBE_BEWEGUNG=[.80,.92,.98],FARBE_BREMSE=[.78,.42,1];

export function neueKette(){return{modus:'aus',gang:0,i:0,nMot:0,nEin:0,nAus:0,nKorb:0,nL:0,nR:0,tKup:0,tEin:0,tAus:0,tKorb:0,tL:0,tR:0,fStr:0,fL:0,fR:0,druck:0,pMot:0,pEin:0,kmh:0,v:0,bremse:0,bremsV:0,bremsH:0,kurve:0,pedal:0,greift:false,schleift:false,schlupf:0,laeuft:false};}
/** Zustand des Fahrmodells -> alle Zahlen der Kette. moment: geglättetes Kupplungsmoment (Nm), sonst z.moment */
export function kette(z,o=neueKette(),moment=z.moment){
 const g=z.gang||0,r=rate(g),k=(z.kurve||0)*FAHRT.spur/2/FAHRT.radiusMin,n=z.nRad||0;
 o.laeuft=!!z.laeuft;o.gang=g;o.i=r.i||0;o.nMot=z.nMot||0;o.nEin=z.nEin||0;o.nKorb=n;o.nAus=n*ACHSE;o.nL=n*(1+k);o.nR=n*(1-k);o.kurve=z.kurve||0;o.pedal=z.pedal||0;
 const kap=anpressung(o.pedal);o.greift=kap>0;o.schlupf=o.nMot-o.nEin;o.schleift=kap>0&&Math.abs(o.schlupf)>25;
 const t=kap>0&&g&&Math.abs(moment||0)>=3?moment:0;
 o.tKup=t;o.tEin=t;o.tAus=t*o.i;o.tKorb=o.tAus*ACHSE;o.tL=o.tR=o.tKorb/2;o.fStr=o.tKorb/RADIUS;o.fL=o.fR=o.fStr/2;
 o.druck=4*Math.PI*t/HUBRAUM/1e5;                                     // mittlerer Arbeitsdruck in bar: Arbeit je zwei Umdrehungen geteilt durch den Hubraum
 o.pMot=t*o.nMot*U/1e3;o.pEin=t*o.nEin*U/1e3;o.v=z.v||0;o.kmh=(z.v||0)*3.6;
 o.bremse=z.bremse||0;const b=Math.abs(o.v)>.15?FAHRT.bremse*o.bremse*Math.sign(o.v):0;o.bremsV=b*VORN/2;o.bremsH=b*(1-VORN)/2;      // je Rad, positiv = nach hinten gerichtet
 o.modus=!o.laeuft&&o.nMot<20?'aus':kap<=0?'getrennt':!g?'leerlauf':t>0?'zug':t<0?'schub':'rollt';
 return o;
}

// ---------------------------------------------------------------- Pfeile
const K0=DM.kurbel[1],c30=Math.cos(DM.bank*R),s30=Math.sin(DM.bank*R),EIN=[.355,0],AUS=[DK.ruhe.Ausgangswelle[1],DK.ruhe.Ausgangswelle[2]],DIFF=[DK.ruhe.Tellerrad[0],DK.ruhe.Tellerrad[1]];
const xGang=g=>3.3+DK.ruhe['Festrad '+GANGNAME(g)][0];
const A0=Math.hypot(AUS[0]-EIN[0],AUS[1]-EIN[1]);
/** Pfeil: id, art (bewegung|kraft|bremse), form (dreh|gerade|doppel), stufe, p Ort, a Richtung oder Drehachse (Rechte-Hand-Regel) mit Vorzeichen, s Stärke 0..1, r Radius, b0 Mitte und bw Bogen in rad, w Winkel der Welle, sinn ihr Vorzeichen: w * sinn läuft um a vorwärts, an */
const pf=(id,art,form,stufe,x={})=>({id,art,form,stufe,p:[0,0,0],a:[1,0,0],s:0,r:0,bogen:2.2,w:0,sinn:1,an:false,schub:false,gross:1,...x});
export function neuePfeile(){const L=[];
 L.push(pf('dreh-kurbel','bewegung','dreh','kurbel',{p:[.858,K0,0],r:.105}),pf('dreh-schwung','bewegung','dreh','kupplung',{p:[1.590,K0,0],r:.186}),pf('dreh-scheiben','bewegung','dreh','kupplung',{p:[1.722,K0,0],r:.062}),
  pf('dreh-kardan-v','bewegung','dreh','kardan',{p:[2.02,K0,0],r:.074}),pf('dreh-kardan-h','bewegung','dreh','kardan',{p:[2.78,K0,0],r:.074}),
  pf('dreh-ein','bewegung','dreh','getriebe',{p:[3.09,K0,0],r:.056}),pf('dreh-aus','bewegung','dreh','getriebe',{p:[3.555,AUS[0],AUS[1]],r:.050}),
  pf('dreh-teller','bewegung','dreh','achse',{p:[DIFF[0],DIFF[1],.072],r:.128}),
  pf('dreh-welle-l','bewegung','dreh','wellen',{p:[DIFF[0],DIFF[1],.44],r:.062}),pf('dreh-welle-r','bewegung','dreh','wellen',{p:[DIFF[0],DIFF[1],-.44],r:.062}),
  pf('dreh-rad-l','bewegung','dreh','rad',{p:[DIFF[0],.3425,.90],r:.385}),pf('dreh-rad-r','bewegung','dreh','rad',{p:[DIFF[0],.3425,-.90],r:.385}));
 for(let i=1;i<=12;i++){L.push(pf('druck-'+i,'kraft','gerade','kolben',{zyl:i}));}
 L.push(pf('hub','bewegung','doppel','kolben',{zyl:7}),pf('kurbel-t','kraft','gerade','kurbel'),
  pf('zahn-1','kraft','gerade','getriebe'),pf('zahn-2','kraft','gerade','getriebe'),pf('zahn-teller','kraft','gerade','achse'),
  pf('moment-l','kraft','dreh','rad',{p:[DIFF[0],.3425,.955],r:.205,bogen:4.1}),pf('moment-r','kraft','dreh','rad',{p:[DIFF[0],.3425,-.955],r:.205,bogen:4.1}));
 for(const[s,z]of[['l',.955],['r',-.955]])L.push(pf('strasse-'+s,'kraft','gerade','strasse',{p:[DIFF[0]+.10,.030,z]}),pf('auto-'+s,'kraft','gerade','strasse',{p:[DIFF[0]-.10,.030,z]}));
 for(const[n,x,z]of[['vl',.92,.965],['vr',.92,-.965],['hl',DIFF[0],1.03],['hr',DIFF[0],-1.03]])L.push(pf('bremse-'+n,'bremse','gerade','strasse',{p:[x+.10,.030,z]}));
 L.push(pf('muffe','bewegung','doppel','getriebe'),pf('pedal','bewegung','doppel','kupplung',{p:[1.735,.34,.52]}),pf('lager','bewegung','doppel','kupplung',{p:[1.70,K0+.075,0]}));
 L.nach=Object.fromEntries(L.map(p=>[p.id,p]));return L;}
/** Lage gerader Kraftpfeile zum Berührpunkt p: 1 = Spitze sitzt dort, 0 = Schaft beginnt dort. Druck- und Zahnpfeile stehen immer über Kolbenboden
 *  oder Zahneingriff: abwärts enden sie dort, aufwärts (Motorbremse, am Tellerrad auch Rückwärtsgang) beginnen sie dort. So verschwindet keiner im Teil. */
export const versatz=p=>(p.id.startsWith('druck')||p.id.startsWith('zahn'))&&p.a[1]<=0?1:0;
const setz=(p,s,schub)=>{p.s=s;p.an=s>0;p.schub=schub;},norm=(v,x,y,z)=>{const l=Math.hypot(x,y,z)||1;v[0]=x/l;v[1]=y/l;v[2]=z/l;},dreh=(p,sinn,w)=>{p.an=sinn!==0;p.sinn=sinn||1;p.w=w;p.s=1;};
/** Stellt Ort, Richtung und Stärke aller Pfeile. W Winkel der Wellen (lern/kraft.js winkel()), phi Kurbelwinkel, rate {pedal,muffe} Bewegung je Sekunde */
export function pfeile(L,o,W,phi,bew={pedal:0,muffe:0,weg:{}}){
 const N=L.nach,sg=x=>x>.5?1:x<-.5?-1:0,schub=o.tKup<0,st=staerke(o.tKup);let p;
 // Drehrichtungen: Kurbelwelle und Eingangswelle um +x, Ausgangswelle vorwärts um -x, Räder vorwärts um +z
 const welle=(id,sinn,w,ax,vz)=>{p=N[id];dreh(p,sinn,w);p.a[0]=p.a[1]=p.a[2]=0;p.a[ax]=(sinn||1)*vz;};
 welle('dreh-kurbel',sg(o.nMot),W.motor,0,1);welle('dreh-schwung',sg(o.nMot),W.motor,0,1);
 for(const id of ['dreh-scheiben','dreh-kardan-v','dreh-kardan-h','dreh-ein'])welle(id,sg(o.nEin),W.ein,0,1);
 welle('dreh-aus',sg(o.nAus),W.aus,0,-1);welle('dreh-teller',sg(o.nKorb*4),W.korb,2,1);
 welle('dreh-welle-l',sg(o.nL*4),W.links,2,1);welle('dreh-rad-l',sg(o.nL*4),W.links,2,1);welle('dreh-welle-r',sg(o.nR*4),W.rechts,2,1);welle('dreh-rad-r',sg(o.nR*4),W.rechts,2,1);
 // Zylinder: im Zug drückt das Gas im Arbeitstakt auf den Kolbenboden, im Schub zieht der Unterdruck beim Ansaugen dagegen
 let best=0,bi=0;
 for(let i=1;i<=12;i++){p=N['druck-'+i];const a=((phi-zuendwinkel(i))%720+720)%720,nr=Math.floor(a/180)%4,s=bank(i),x=DM.mitte[(i-1)%6]-DM.versatz*s,h=DM.kurbelradius+DM.pleuel+DM.kompressionshoehe-schubkurbel(a);
  let k=0;if(st>0&&!schub&&nr===0)k=lage(a);else if(st>0&&schub&&nr===2)k=Math.sin((a-360)*R);
  p.p[0]=x;p.p[1]=K0+h*c30;p.p[2]=-s*h*s30;const v=schub?1:-1;p.a[0]=0;p.a[1]=v*c30;p.a[2]=-v*s*s30;setz(p,k>.06?st*(.35+.65*k):0,schub);p.k=k;if(k>best){best=k;bi=i;}}
 // Tangentialkraft am Hubzapfen des Zylinders mit dem höchsten Druck
 p=N['kurbel-t'];p.an=false;if(bi){const i=bi,s=bank(i),th=(DM.bank+DM.kroepfung[(i-1)%6]-phi)*R,y=DM.kurbelradius*Math.sin(th),h=DM.kurbelradius*Math.cos(th),v=schub?-1:1;
  p.p[0]=DM.mitte[(i-1)%6]-DM.versatz*s;p.p[1]=K0+h;p.p[2]=-y;norm(p.a,0,v*y,v*h);setz(p,st*(.45+.55*best),schub);p.zyl=i;}
 p=N.hub;{const a=((phi-zuendwinkel(p.zyl))%720+720)%720,s=bank(p.zyl),h=DM.kurbelradius+DM.pleuel-schubkurbel(a);p.p[0]=DM.mitte[(p.zyl-1)%6]-DM.versatz*s-.062;p.p[1]=K0+h*c30;p.p[2]=-s*h*s30;p.a[0]=0;p.a[1]=c30;p.a[2]=-s*s30;p.an=o.nMot>1;p.v=-Math.sin(a*R);p.s=Math.abs(p.v);}      // v < 0: Kolben läuft nach unten
 // Zahnkraft am getriebenen Rad: in Laufrichtung des treibenden Zahns, im Schub umgekehrt
 N['zahn-1'].an=N['zahn-2'].an=false;
 if(o.gang&&st>0){const z=rate(o.gang).zaehne,x=xGang(o.gang),v=schub?-1:1;p=N['zahn-1'];p.p[0]=x;
  if(o.gang>0){const q=z[0]/(z[0]+z[1]);p.p[1]=EIN[0]+(AUS[0]-EIN[0])*q;p.p[2]=AUS[1]*q;norm(p.a,0,-v*(AUS[1]-EIN[1]),v*(AUS[0]-EIN[0]));setz(p,staerke(o.tEin*1.6),schub);}
  else{const I=[DK.ruhe.Rücklaufrad[1],DK.ruhe.Rücklaufrad[2]],q=z[0]/(z[0]+z[1]),q2=z[1]/(z[1]+z[2]);p.p[1]=EIN[0]+(I[0]-EIN[0])*q;p.p[2]=I[1]*q;norm(p.a,0,-v*(I[1]-EIN[1]),v*(I[0]-EIN[0]));setz(p,staerke(o.tEin*1.6),schub);
   p=N['zahn-2'];p.p[0]=x;p.p[1]=I[0]+(AUS[0]-I[0])*q2;p.p[2]=I[1]+(AUS[1]-I[1])*q2;norm(p.a,0,v*(AUS[1]-I[1]),-v*(AUS[0]-I[0]));setz(p,staerke(o.tEin*1.6),schub);}}
 p=N['zahn-teller'];p.p[0]=DIFF[0]-.092;p.p[1]=DIFF[1];p.p[2]=.056;const vk=Math.sign(o.tKorb);norm(p.a,0,-vk||1,0);setz(p,staerke(o.tKorb*.55),schub);
 for(const[s,t]of LR){const T=o[t];p=N['moment-'+s];p.a[0]=p.a[1]=0;p.a[2]=Math.sign(T)||1;setz(p,staerke(T),schub);
  p=N['strasse-'+s];p.a[0]=Math.sign(T)||1;setz(p,staerke(T),schub);p.p[0]=DIFF[0]+.10*p.a[0];p=N['auto-'+s];p.a[0]=-Math.sign(T)||-1;setz(p,staerke(T),schub);p.p[0]=DIFF[0]+.10*p.a[0];}
 for(const[n,x,v]of BR){p=N['bremse-'+n];const f=o[v];p.a[0]=Math.sign(f)||1;setz(p,f?staerke(f*RADIUS):0,false);p.p[0]=x+.10*p.a[0];}
 // Schieben: Muffe, Pedal, Ausrücklager; sichtbar, solange sie sich bewegen (die Seite blendet weich aus)
 p=N.pedal;const e=o.pedal*DK.kupplung.ALK*R;p.p[0]=1.768-.30*Math.sin(e);p.p[1]=.735-.40*Math.cos(e)-.0;p.p[2]=.500;norm(p.a,-1,-.25,0);p.v=bew.pedal;p.an=Math.abs(bew.pedal)>.02;p.s=1;
 p=N.lager;p.p[0]=DK.kupplung.XB+.02-DK.kupplung.AUS*ausrueckweg(o.pedal);p.a[0]=-1;p.a[1]=p.a[2]=0;p.v=bew.pedal;p.an=Math.abs(bew.pedal)>.02;p.s=1;
 p=N.muffe;p.an=!!bew.muffe;p.s=1;p.v=bew.muffe;p.a[0]=1;p.a[1]=p.a[2]=0;if(bew.key){p.p[0]=3.3+DK.ruhe['Schiebemuffe '+DK.gruppen[bew.key]][0]+DK.weg*(bew.lage||0);p.p[1]=AUS[0]+.062;p.p[2]=AUS[1]+.02;}
 return L;
}
const LR=[['l','tL'],['r','tR']],BR=[['vl',.92,'bremsV'],['vr',.92,'bremsV'],['hl',DIFF[0],'bremsH'],['hr',DIFF[0],'bremsH']];
/** Druckverlauf im Arbeitstakt, 0..1: steigt nach der Zündung rasch und fällt mit wachsendem Volumen (Form schematisch wie in lern/motor.js) */
export function lage(a){const g=gas1(a);return klemm(g/68,0,1)**.55;}
const gas1=a=>gas(1,a).druck;
export {takt,GANGNAME,A0,xGang,DIFF,AUS,K0,c30,s30,klemm};
