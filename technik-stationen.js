// Die fünf Stationen: was offen zu sehen ist, wie es läuft, welche Regler es gibt. T ist der gemeinsame Kern aus technik.js.
import {el,nb,zahl,knopf,gedrueckt,regler,anzeige,reihe,insBild} from './technik-ui.js';
import {fest} from './parts.js';
export const TAKT={2:['Ansaugen','#62b4ee'],3:['Verdichten','#7a5fe0'],0:['Arbeiten','#ff8a2a'],1:['Ausstoßen','#978d80']};      // Farben der vier Takte, auch in der Legende
const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t),upm=x=>zahl(x)+nb+'U/min',proz=x=>zahl(x*100)+nb+'%';
const SICHT={vorn:[-1.18,.62,1.03],portrait:[-1.35,.75,.72]};
export function stationen(T){
 const{THREE,daten:D,z,u}=T,K=D.kraft,M=D.motor,V=(x,y,q)=>new THREE.Vector3(x,y,q);
 const G=n=>new Set(K.gruppen[n]),kup=G('kupplung'),wel=G('welle'),get=G('getriebe'),dif=G('differenzial'),ped=G('pedale'),dro=G('drossel');
 const gas=T.gasFarben=(()=>{const F=[0,1,2,3].map(i=>new THREE.Color(TAKT[i][1]).convertLinearToSRGB()),f=new THREE.Color();return L=>{const s=T.satz.motor;if(!s)return;for(let i=1;i<=12;i++){const m=s.gase[i];if(!m)continue;const t=L[i-1],k=t.nr,a=klemm(t.anteil/.14);m.uniforms.c.value.copy(F[(k+3)%4]).lerp(F[k],ease(a));
   m.uniforms.g.value=k===0?Math.exp(-t.winkel/38)*klemm(t.winkel/6):0;m.uniforms.k.value=k===3?.42+.30*t.anteil*t.anteil:k===0?.74-.2*t.anteil:k===2?.42:.46;}};})();
 const art=t=>{const e=t.art;return e;};
 const kam=(k,o={})=>T.rahmen(k,o);
 // ---------- gemeinsame Bausteine der Karten
 const laufKnopf=p=>{const b=knopf(p,'',()=>{z.lauf=!z.lauf;T.zeig();},{cls:'leise'});b.style.minWidth='104px';T.beiText(()=>{const t=z.lauf?'Anhalten':'Laufen lassen';if(b.textContent!==t)b.textContent=t;});return b;};
 const ansichten=(p,L)=>{const r=reihe(p,'Ansichten');const B=L.map(b=>[b,knopf(r,b.kurz||b.n,x=>{T.blick(b);insBild(x);},{druck:false})]);T.beiText(()=>{for(const[b,x]of B)gedrueckt(x,T.blickJetzt===b);});return r;};
 T.bausteine={laufKnopf,ansichten,
  phi:p=>{const r=regler(p,{name:'Kurbelwinkel',von:0,bis:720,schritt:1,wert:z.phi%720,zeige:v=>zahl(v)+nb+'Grad',on:v=>{z.lauf=false;z.phi=v;T.zeig();}});T.beiText(()=>r.setze(Math.round(z.phi%720)));return r;},
  tempo:p=>regler(p,{name:'Zeitlupe',von:4,bis:150,schritt:1,wert:z.tempo,zeige:v=>upm(v),on:v=>{z.tempo=v;}}),
  pedal:(p,name='Kupplungspedal')=>{const r=regler(p,{name,wert:z.pedal,zeige:v=>v<.02?'oben':v>.98?'ganz getreten':proz(v),on:v=>{z.pedal=v;z.pedalZiel=null;T.zeig();}});T.beiText(()=>r.setze(z.pedal));return r;},
  bremse:p=>{const r=regler(p,{name:'Bremspedal',wert:z.bremse,zeige:v=>v<.02?'oben':proz(v),on:v=>{z.bremse=v;T.zeig();}});T.beiText(()=>r.setze(z.bremse));return r;},
  gas:p=>{const r=regler(p,{name:'Gaspedal',wert:z.gas,zeige:v=>v<.02?'oben':proz(v),on:v=>{z.gas=v;T.zeig();}});T.beiText(()=>r.setze(z.gas));return r;},
  drehzahl:p=>{const r=regler(p,{name:'Motordrehzahl',von:750,bis:7000,schritt:50,wert:z.nMot,zeige:upm,on:v=>{z.nMot=v;T.zeig();}});T.beiText(()=>r.setze(z.nMot));return r;},
  kurve:p=>{const r=regler(p,{name:'Kurvenfahrt',von:-1,bis:1,schritt:.02,wert:z.kurve,zeige:v=>Math.abs(v)<.03?'geradeaus':(v<0?'links ':'rechts ')+proz(Math.abs(v)),on:v=>{z.kurve=Math.abs(v)<.03?0:v;T.zeig();}});T.beiText(()=>r.setze(z.kurve));return r;},
  gang:p=>{const g=el('div','gitter',null,p);g.setAttribute('role','group');g.setAttribute('aria-label','Gang wählen');const B=new Map();for(const[x,n]of[[-1,'R'],[1,'1'],[3,'3'],[5,'5'],[0,'N'],[2,'2'],[4,'4'],[6,'6']])B.set(x,knopf(g,n,()=>{schalte(x);},{druck:false,name:x===-1?'Rückwärtsgang':x===0?'Leerlauf':x+'. Gang'}));
   for(const l of[37.5,62.5,87.5])el('i','',null,g).style.left=l+'%';T.beiText(()=>{for(const[x,b]of B)gedrueckt(b,z.gang===x);});return g;}};
 const B=T.bausteine;
 // ---------- Bewegung: Kupplung mit Schlupf, Getriebe mit Schaltvorgang
 /** Drehzahlen ohne Schlupf, auch wenn die Bewegung angehalten ist */
 const folgen=T.folgen=()=>{if(!T.KR||z.schaltung)return;const i=T.KR.raten(z.gang).i;z.nEin=T.KR.anpressung(z.pedal)>0?z.nMot:z.nEin;if(i)z.nAus=z.nEin/i;z.nRad=z.nAus/T.KR.raten(1).achse;};
 function schalte(g){if(g===z.gang)return;z.gang=g;z.schaltung={von:z.muffe,t:0,aus:z.nAus};T.zeig(true);}
 T.schalte=schalte;
 function kupple(dt){const KR=T.KR,k=KR.anpressung(z.pedal),d=z.nMot-z.nEin,last=k>0?0:z.rollt?0:420;const s=Math.min(Math.abs(d),9500*k*dt);z.nEin+=Math.sign(d)*s-Math.min(z.nEin,last*dt)*(k>0?0:1);z.schlupf=z.nMot-z.nEin;
  z.waerme=klemm(z.waerme+k*Math.abs(z.schlupf)*dt*.00055-z.waerme*dt*.16);u.hitze.value=ease(klemm(z.waerme*1.25))*.95;return k;}
 function dreheKraft(dt){const KR=T.KR,f=6*dt/z.zeitlupe;z.phi=(z.phi+z.nMot*f)%72000;z.wEin+=z.nEin*f;
  const s=z.schaltung;let i=KR.raten(z.gang).i;
  if(s){s.t+=dt/(T.calm?.02:1);const a=.32,b=.75,c=1.05,grp=['R','56','34','12'];
   if(s.t<a){const k=1-ease(s.t/a);for(const g of grp)z.muffen[g]=(s.von[g]||0)*k;}
   else{const neu=KR.muffen(z.gang,1),k=s.t<b?.42*ease((s.t-a)/(b-a)):.42+.58*ease(klemm((s.t-b)/(c-b)));for(const g of grp)z.muffen[g]=neu[g]*k;}
   const ziel=i?z.nEin/i:0;if(s.t<b)z.nAus=s.aus+(ziel-s.aus)*ease(klemm((s.t-a)/(b-a)));else z.nAus=ziel;
   if(s.t>=b&&i){const r=10*Math.abs(i),e=z.wEin-i*z.wAus,fehl=e-Math.round(e/r)*r;z.wAus+=fehl/i*klemm(dt/Math.max(.02,c-s.t));}
   if(s.t>=c){z.schaltung=null;z.muffe=KR.muffen(z.gang,1);Object.assign(z.muffen,z.muffe);T.stileNeu();}}
  else z.nAus=i?z.nEin/i:Math.max(0,z.nAus-Math.sign(z.nAus)*Math.min(Math.abs(z.nAus),500*dt));
  const da=z.nAus*f;z.wAus+=da;const w=da/KR.raten(1).achse,k=z.kurve*.098;z.wRad[0]+=w*(1+k);z.wRad[1]+=w*(1-k);z.nRad=z.nAus/KR.raten(1).achse;}
 T.dreheKraft=dreheKraft;T.kupple=kupple;
 function pedalFahrt(dt){if(z.pedalZiel==null)return;const v=T.calm?1e6:z.pedalTempo||1.6,d=z.pedalZiel-z.pedal,s=v*dt;if(Math.abs(d)<=s){z.pedal=z.pedalZiel;z.pedalZiel=z.pedalDann??null;z.pedalTempo=z.pedalDannTempo;z.pedalDann=null;}else z.pedal+=Math.sign(d)*s;}
 T.pedalFahrt=pedalFahrt;
 const legeKraft=(ex)=>{const s=T.satz.kraft;if(!s)return;T.KR.poseKraft(s.knoten,{phi:z.phi,wEin:z.wEin,wAus:z.wAus,wRad:z.wRad,pedal:z.pedal,bremse:z.bremse,gas:z.gas,gang:z.gang,muffen:z.muffen,schnitt:true,ex:ex||NULL});};
 T.legeKraft=legeKraft;const NULL={};
 const E={kupplung:0,getriebe:0,differenzial:0};
 const raeder=()=>{const s=['links','rechts'];for(let i=0;i<2;i++){const c=T.haupt.mitte('Reifen hinten',s[i]),a=T.haupt.mitte('Antriebswellen',s[i]);if(T.kern.funktion?.gruppen.has('rad_hinten'))T.kern.stelle('rad_hinten',z.wRad[i]*T.radSinn(s[i]),s[i]);else for(const n of['Felge hinten','Reifen hinten','Bremsscheibe hinten'])T.haupt.drehung(n,s[i],c,z.wRad[i]);T.haupt.drehung('Antriebswellen',s[i],[a[0],a[1],0],z.wRad[i]);}T.haupt.lege();};
 T.raeder=raeder;
 // ---------- 1 Motor
 const zylOrt=(i,t=.425)=>{const s=T.MO.bank(i),d=T.MO.DATEN;return V(d.mitte[(i-1)%6]-d.versatz*s,.355+t*.866,-s*t*.5);};
 const motor={id:'motor',name:'Motor',titel:'Motor',unter:'V12 mit 60 Grad, 5935'+nb+'cm³',pakete:['motor'],lektion:'motor',front:[.70,1.80],
  text:'Zwölf Zylinder stehen in zwei Reihen im Winkel von 60'+nb+'Grad. In jedem Zylinder wiederholen sich vier Takte. Alle 60'+nb+'Grad Kurbeldrehung zündet einer, die Kurbelwelle macht daraus eine gleichmäßige Drehung.',
  vereinfacht:M.vereinfacht,
  aussen:p=>p.name==='V12-Motor'?'huelle':p.name==='Ansauganlage'||p.name==='Abgaskrümmer'?'deckel':null,
  heben(a){T.haupt.versatz('Ansauganlage',[0,.42*a,0]);T.haupt.versatz('Abgaskrümmer',[0,-.05*a,.30*a],'links');T.haupt.versatz('Abgaskrümmer',[0,-.05*a,-.30*a],'rechts');},
  auswahl:[{n:'Ganzer Motor'},...M.auswahl.map(a=>({...a,n:a.n.replace(/^Nur (ein )?/,'')}))],
  teil(s,t){if(s!=='motor'||T.blickJetzt?.aus?.includes(t.gruppe))return null;const a=z.wahl;if(a?.ohne?.includes(t.gruppe))return null;if(!a||!a.gruppen&&!a.zyl)return 'normal';const g=a.gruppen?.includes(t.gruppe),y=a.zyl?.includes(t.zyl);if(g||y)return 'normal';if(/^(Gas|Zündkerzen)$/.test(t.gruppe)&&a.gruppen?.includes('Kolben'))return t.gruppe==='Gas'?'normal':null;return /^(Motorblock|Zylinderköpfe)$/.test(t.gruppe)&&a.glas!==false?'geist':null;},
  beginn(){z.tempo??=26;z.wahl??=null;},
  pose(ex){const L=T.MO.poseMotor(T.satz.motor.knoten,{phi:z.phi,ex});gas(L);T.takte=L;},
  takt(dt){if(!z.lauf)return false;z.phi=(z.phi+z.tempo*6*dt)%720;return true;},
  dazu(){if(z.nummern&&T.takte){const frei=z.wahl?.glas===false,L=this[frei?'markenFrei':'marken']??=Array.from({length:12},(_,i)=>({v:zylOrt(i+1,frei?.335:.425),n:String(i+1),f:'',stark:false}));for(let i=0;i<12;i++){const t=T.takte[i];L[i].f=TAKT[t.nr][1];L[i].stark=t.nr===0&&t.winkel<60;}return L;}return null;},
  blicke:null,
  schilder:[['Nockenwelle Einlass',/^Nockenwelle\|Nockenwelle Einlass/],['Nockenwelle Auslass',/^Nockenwelle\|Nockenwelle Auslass/],['Kolben',/^Kolbenkörper/],['Kurbelwelle',/^Kurbelwelle Körper/],['Pleuel',/^Pleuelstange/],['Steuerkette',/^Kettenglied/],['Einlassventil',/^Einlassventil/],['Auslassventil',/^Auslassventil/],['Ventilfeder',/^Ventilfeder\|/],['Zündkerze',/^Zündkerze/],['Rollenschlepphebel',/^(Schlepphebel|Rolle)\|/],['Zündspule',/^Zündspule/],['Einspritzventil',/^Einspritzventil/],['Kraftstoffleiste',/^Kraftstoffleiste/],['Ölpumpe',/^Ölpumpe/],['Ventilspielausgleicher',/^Ventilspielausgleicher/],['Motorblock',/^Motorblock/],['Zylinderkopf',/^Zylinderkopf\|/],['Kettenrad',/^Nockenwellenrad/],['Ölwanne',/^Ölwanne/],['Riemenscheibe',/^Riemenscheibe/],['Hauptlagerdeckel',/^Hauptlagerdeckel/],['Saugrohr',/^Saugrohr/],['Ventildeckel',/^Ventildeckel/],['Kettenspanner',/^(Kettenspanner|Spannkolben|Spannschiene)/]],
  karte(k){const a=el('div','zeile',null,k);laufKnopf(a);B.tempo(a);B.phi(k).l.classList.add('lang');
   const st=el('p','klein lang',null,k);const f=el('div','folge lang',null,k);f.setAttribute('role','group');f.setAttribute('aria-label','Zündfolge, Zylinder wählen');const F=T.MO?.DATEN.zuendfolge||[1,7,5,11,3,9,6,12,2,8,4,10];
   const Z=F.map(n=>knopf(f,String(n),()=>{z.zyl=n;z.nummern=true;T.zeig();T.blick(motor.zylBlick(n));},{druck:false,name:'Zylinder '+n}));
   const lg=el('div','legende lang',null,k);for(const q of[2,3,0,1]){const s=el('span','',null,lg);el('i','punkt',null,s).style.setProperty('--f',TAKT[q][1]);s.append(TAKT[q][0]);}
   T.beiText(()=>{const L=T.takte;if(!L)return;const t=L[(z.zyl||1)-1];st.textContent=`Zylinder ${z.zyl||1}: ${t.takt}, Kolben ${zahl(t.weg,1)}${nb}mm unter dem oberen Totpunkt`;Z.forEach((b,i)=>{const q=L[F[i]-1];const c=TAKT[q.nr][1];if(b.f!==c){b.f=c;b.style.setProperty('--f',c);}b.classList.toggle('zuendet',q.nr===0&&q.winkel<60);gedrueckt(b,F[i]===(z.zyl||1));});});
   ansichten(k,motor.blicke).classList.add('lang');
   const r=reihe(k,'Auswahl','lang');const W=motor.auswahl.map(x=>[x,knopf(r,x.n,b=>{z.wahl=x.gruppen?x:null;insBild(b);T.blick(x.blick||motor.blicke[0]);T.stileNeu();},{druck:false})]);T.beiText(()=>{for(const[x,b]of W)gedrueckt(b,(z.wahl?.n||'Ganzer Motor')===x.n);});},
  zylBlick(n){return T.merke('zyl'+n,()=>{const s=T.MO.bank(n),o=zylOrt(n);return{n:'Zylinder '+n,d:[-.55,.42,-s*.95],hoch:[-.7,.5,-s*.8],pts:()=>T.kasten([o.x-.17,.30,Math.min(0,o.z*1.25)-.03],[o.x+.17,o.y+.03,Math.max(0,o.z*1.25)+.03])};});}
 };
 const mk=M.kameras,voll={n:'Ganzer Motor',kurz:'Gesamt',d:SICHT.vorn,hoch:SICHT.portrait,ganz:'motor'};
 const KURZ={'Zylinderpaar 1 von vorn':'Zylinderpaar','Nocken und Ventile':'Ventile','Schlepphebel von der Seite':'Schlepphebel','Kurbelwellenlager von unten':'Lager','Einspritzung und Saugrohr':'Einspritzung','Sechs Zylinder von links':'Sechs Zylinder'},reihenfolge=['Zylinderpaar 1 von vorn','Kurbeltrieb','Nocken und Ventile','Schlepphebel von der Seite','Steuertrieb','Einspritzung und Saugrohr','Ölpumpe','Kurbelwellenlager von unten','Sechs Zylinder von links'];
 motor.blicke=[voll,...reihenfolge.map(n=>mk.find(k=>k.name===n)).filter(Boolean).map(k=>kam(k,{kurz:KURZ[k.name],aus:k.aus,phi:k.phi}))];
 // ---------- 2 Kupplung
 const kupplung={id:'kupplung',zuBox:[[1.22,.12,-.30],[2.05,.66,.30]],name:'Kupplung',titel:'Kupplung',unter:'Zwei Scheiben, hydraulisch betätigt',pakete:['kraft'],lektion:'kupplung',front:[1.86,1.50],
  text:'Eine Feder presst zwei Reibscheiben zwischen Schwungrad, Zwischenplatte und Druckplatte. Das Pedal nimmt diesen Druck weg: Der Motor dreht dann frei, die Welle zum Getriebe bekommt keine Kraft mehr.',
  vereinfacht:K.vereinfacht.filter(x=>/Luftspalt|Kupplung/.test(x)),
  aussen:p=>p.name==='V12-Motor'||p.name==='Torque Tube mit Kardanwelle'?'huelle':null,heben(){},
  teil(s,t){if(s!=='kraft'||!kup.has(t.name)||t.name==='Kupplungsleitung')return null;if(t.name==='Kupplungsglocke')return T.ex>0?'gehaeuse':'normal';return /^(Kupplungsscheibe|Schwungrad|Zwischenplatte|Druckplatte)/.test(t.name)?'hitze':'normal';},
  beginn(){z.nMot=1500;z.nEin=1500;z.pedal=0;z.pedalZiel=null;z.waerme=0;z.zeitlupe=60;z.gang=0;z.rollt=false;},
  pose(ex){E.kupplung=ex;E.getriebe=E.differenzial=0;legeKraft(E);},
  takt(dt){const p=z.pedalZiel!=null;pedalFahrt(dt);if(!z.lauf)return p||T.neuGezeigt;kupple(dt);dreheKraft(dt);return true;},
  schilder:[['Schwungrad',/^Schwungrad/],['Vordere Reibscheibe',/^Kupplungsscheibe vorn/],['Zwischenplatte',/^Zwischenplatte/],['Hintere Reibscheibe',/^Kupplungsscheibe hinten/],['Druckplatte',/^Druckplatte/],['Tellerfeder',/^Tellerfeder/],['Ausrücklager',/^Ausrücklager/],['Zentralausrücker',/^Nehmerzylinder/],['Ringkolben',/^Nehmerkolben/],['Kupplungsdeckel',/^Kupplungsdeckel/],['Kupplungswelle',/^Kupplungswelle/],['Kupplungsglocke',/^Kupplungsglocke/]],
  karte(k){B.pedal(k);const a=el('div','zeile',null,k);knopf(a,'Treten',()=>{z.lauf=true;z.pedalZiel=1;z.pedalTempo=2.4;z.pedalDann=null;},{cls:'leise'});knopf(a,'Langsam kommen lassen',()=>{z.lauf=true;z.pedalZiel=0;z.pedalTempo=.17;z.pedalDann=null;},{cls:'leise'});
   const st=el('p','',null,k);const w=el('div','werte',null,k),n1=anzeige(w,'Motor'),n2=anzeige(w,'Kupplungswelle'),s1=anzeige(w,'Spalt je Reibfläche'),s2=anzeige(w,'Schlupf');for(const x of[s1,s2])x.d.classList.add('lang');
   const h=el('div','lang',null,k);el('p','klein','Reibwärme',h).style.marginBottom='5px';const bl=el('div','balken',null,h),bi=el('i','',null,bl);
   T.beiText(()=>{const KR=T.KR;if(!KR)return;const q=KR.anpressung(z.pedal),y=KR.hydraulik(z.pedal);n1.setze(upm(z.nMot));n2.setze(upm(z.nEin));s1.setze(zahl(y.luftspalt,2)+nb+'mm');s2.setze(upm(Math.max(0,z.schlupf)));bi.style.transform=`scaleX(${z.waerme.toFixed(2)})`;
    st.textContent=q<=0?'Getrennt: Die Reibscheiben laufen frei.':z.schlupf>25?'Schleifpunkt: Die Scheiben rutschen und werden warm.':z.pedal<.05?'Geschlossen: Motor und Welle drehen gleich schnell.':'Noch geschlossen: Der Anpressdruck lässt nach.';});
   const r=el('div','zeile lang',null,k);laufKnopf(r);ansichten(k,kupplung.blicke).classList.add('lang');}
 };
 const kk=Object.fromEntries(K.kameras.map(k=>[k.id,k]));
 kupplung.blicke=[{n:'Kupplung im Schnitt',kurz:'Gesamt',d:[-.40,.44,1],hoch:[-.42,.46,1],ganz:'kraft',offen:()=>T.kasten([1.575,.19,-.14],[1.79,.52,.17])},kam(kk.kup_nah,{kurz:'Reibflächen'}),{n:'Ganze Glocke',d:[-.62,.62,.86],ganz:'kraft'}];
 // ---------- 3 Getriebe
 const zaehne=g=>T.KR.ZAEHNE[g];
 const getriebe={id:'getriebe',zuBox:[[3.0,.14,-.26],[3.9,.60,.26]],name:'Getriebe',titel:'Getriebe',unter:'Sechs Gänge und Achsantrieb an der Hinterachse',pakete:['kraft'],lektion:'antriebsstrang',lektionSchritt:3,front:[2.95,4.05],
  text:'Alle Zahnradpaare greifen ständig ineinander. Erst eine Schiebemuffe verbindet ein Rad mit der Ausgangswelle, das ist der eingelegte Gang. Am Ende lenkt der Achsantrieb die Drehung um 90'+nb+'Grad zu den Rädern.',
  vereinfacht:K.vereinfacht.filter(x=>/Zähne|Schiebemuffen|Sperre|Schaltseile/.test(x)),
  aussen:p=>p.name==='Transaxle-Getriebe'?'huelle':p.name==='Antriebswellen'?'deckel':null,heben(a){T.haupt.versatz('Antriebswellen',[0,0,.5*a],'links');T.haupt.versatz('Antriebswellen',[0,0,-.5*a],'rechts');},
  teil(s,t){if(s!=='kraft'||!(get.has(t.name)||dif.has(t.name)))return null;if(t.name==='Getriebegehäuse'||t.name==='Seitendeckel des Differenzials')return T.ex>0?'gehaeuse':'normal';return T.imFluss(t.name)||'normal';},
  beginn(){z.nMot=1500;z.nEin=1500;z.pedal=0;z.pedalZiel=null;z.gang=3;z.muffe=T.KR?T.KR.muffen(3,1):z.muffe;if(T.KR)Object.assign(z.muffen,z.muffe);z.schaltung=null;z.zeitlupe=50;z.kurve=0;},
  pose(ex){E.kupplung=0;E.getriebe=ex;E.differenzial=ex;legeKraft(E);},
  takt(dt){if(!z.lauf&&!z.schaltung){folgen();return false;}z.nEin=z.nMot;dreheKraft(z.lauf?dt:dt);u.kraftWeg.value+=dt*(z.gang?.42:.1);return true;},
  schilder:[['Schiebemuffe',/^Schiebemuffe/],['Festrad',/^Festrad/],['Losrad',/^Losrad/],['Eingangswelle',/^Eingangswelle/],['Ausgangswelle mit Kegelritzel',/^Ausgangswelle/],['Tellerrad',/^Tellerrad/],['Ausgleichsgehäuse',/^Ausgleichsgehäuse/],['Ausgleichskegelrad',/^Ausgleichskegelrad/],['Achswellenrad',/^Achswellenrad/],['Schaltstange mit Gabel',/^Schaltstange/],['Synchronring',/^Synchronring/],['Ausgangsflansch',/^Ausgangsflansch/],['Getriebegehäuse',/^Getriebegehäuse/],['Lamellen der Sperre',/^(Innen|Außen)lamellen/]],
  karte(k){B.gang(k);const r=el('div','rechnung',null,k),L=[0,1,2,3].map(()=>{const d=el('div','',null,r);return[el('span','',null,d),el('b','',null,d),d];});L[2][2].classList.add('lang');L[3][2].classList.add('lang');const satz=el('p','klein',null,k);
   T.beiText(()=>{const KR=T.KR;if(!KR)return;const g=z.gang,q=KR.raten(g),s=(i,a,b)=>{if(L[i].a!==a)L[i][0].textContent=L[i].a=a;if(L[i].b!==b)L[i][1].textContent=L[i].b=b;};
    if(!g){s(0,'Leerlauf','keine Verbindung');s(1,'Achsantrieb',`37 : 10${nb}=${nb}3,70`);s(2,'Eingangswelle',upm(z.nEin));s(3,'Hinterrad','keine Kraft');satz.textContent='Alle Muffen stehen in der Mitte. Die Losräder drehen leer auf der Ausgangswelle.';return;}
    const y=q.zaehne,i=Math.abs(q.i),a=g<0?`${y[2]} : ${y[0]}`:`${y[1]} : ${y[0]}`,j=zahl(i,2);s(0,q.name+', Zähne',`${a}${nb}=${nb}${j}`);s(1,'Achsantrieb, Zähne',`37 : 10${nb}=${nb}3,70`);s(2,'Hinterrad',`${zahl(z.nEin)} : ${j} : 3,70${nb}=${nb}${upm(z.nEin/i/3.7)}`);s(3,'Drehmoment am Rad',`${j} × 3,70${nb}=${nb}${zahl(i*3.7,1)}-fach`);
    satz.textContent=g<0?'Ein drittes Rad dazwischen dreht die Richtung um.':i>1.02?`Kleines Rad treibt großes an: ${zahl(i,2)}-mal langsamer, dafür ${zahl(i,2)}-mal so viel Drehmoment.`:`Großes Rad treibt kleines an: Die Ausgangswelle dreht schneller als der Motor, mit weniger Drehmoment.`;});
   B.drehzahl(k);const w=el('div','zeile lang',null,k);laufKnopf(w);ansichten(k,getriebe.blicke).classList.add('lang');}
 };
 getriebe.blicke=[{n:'Transaxle im Schnitt',kurz:'Gesamt',d:[-.74,.66,.72],hoch:[-.98,.75,.42],ganz:'kraft'},{n:'Zahnräder',kurz:'Zahnräder',d:[-.42,.66,.86],pts:()=>T.kasten([3.13,.23,-.11],[3.68,.50,.13])},kam(kk.muffe,{kurz:'Schiebemuffe'}),kam(kk.diff,{kurz:'Differenzial'})];
 // ---------- 4 Antriebsstrang
 const mTeile=/^(Kurbelwelle|Kolben|Pleuel|Gas)$/,rot=/^(Motorblock)$/;
 const strang={id:'antriebsstrang',name:'Antriebsstrang',titel:'Antriebsstrang',unter:'Vom Kolben bis zum Hinterrad',pakete:['kraft','motor'],lektion:'antriebsstrang',front:[.55,4.35],auto:true,ganzOffen:true,
  text:D.texte.systeme.find(s=>s.id==='antrieb').text,vereinfacht:[...K.vereinfacht.filter(x=>/Zähne|Schiebemuffen|Sperre/.test(x))],
  aussen:p=>/^(V12-Motor|Torque Tube mit Kardanwelle|Transaxle-Getriebe)$/.test(p.name)?'huelle':null,heben(){},
  immer:p=>/^(Antriebswellen|Felge hinten|Reifen hinten)$/.test(p.name)?(T.kraftDa()&&p.name!=='Reifen hinten'?'kraft':'normal'):null,
  teil(s,t){if(s==='motor')return mTeile.test(t.gruppe)?(t.gruppe==='Gas'?'normal':T.kraftAn()?'kraft':'normal'):null;
   if(ped.has(t.name)||dro.has(t.name)||t.name==='Kupplungsleitung')return null;if(/^(Getriebegehäuse|Seitendeckel des Differenzials|Torque Tube|Kupplungsglocke)$/.test(t.name))return T.ex>0?'gehaeuse':'normal';return T.imFluss(t.name)||'normal';},
  beginn(){z.nMot=1500;z.nEin=1500;z.pedal=0;z.pedalZiel=null;z.gang=3;if(T.KR){z.muffe=T.KR.muffen(3,1);Object.assign(z.muffen,z.muffe);}z.schaltung=null;z.zeitlupe=34;z.kurve=0;z.rollt=true;},
  pose(){const L=T.MO.poseMotor(T.satz.motor.knoten,{phi:z.phi%720,ex:0});gas(L);T.takte=L;legeKraft();raeder();},
  takt(dt){const p=z.pedalZiel!=null;pedalFahrt(dt);if(!z.lauf&&!z.schaltung){folgen();return p;}kupple(dt);dreheKraft(dt);u.kraftWeg.value+=dt*(T.kraftAn()?.95:0);return true;},
  schilder:[['Kolben und Kurbelwelle',/^(Kolbenkörper|Kurbelwelle Körper|Pleuelstange)/],['Kupplung',/^(Kupplungsscheibe|Druckplatte|Schwungrad|Kupplungsdeckel|Kupplungsglocke)/],['Kardanwelle',/^(Kardanwelle)/],['Torque Tube',/^Torque Tube/],['Getriebe',/^(Festrad|Losrad|Schiebemuffe|Eingangswelle|Getriebegehäuse)/],['Differenzial',/^(Tellerrad|Ausgleichsgehäuse|Seitendeckel)/],['Antriebswelle',/^Antriebswellen/],['Hinterrad',/^(Reifen|Felge) hinten/],['V12-Motor',/^V12-Motor/],['Transaxle-Getriebe',/^Transaxle/]],
  karte(k){const w=el('div','werte',null,k),a=anzeige(w,'Motor'),b=anzeige(w,'Ausgangswelle'),l=anzeige(w,'Hinterrad links'),r=anzeige(w,'Hinterrad rechts');b.d.classList.add('lang');a.d.classList.add('lang');
   T.beiText(()=>{a.setze(upm(z.nMot));b.setze(upm(Math.abs(z.nAus)));l.setze(upm(Math.abs(z.nRad)*(1+z.kurve*.098)));r.setze(upm(Math.abs(z.nRad)*(1-z.kurve*.098)));});
   B.kurve(k);const g=el('div','lang',null,k);g.style.display='';B.gang(g);const q=el('div','lang',null,k);B.drehzahl(q);const y=el('div','zeile lang',null,k);laufKnopf(y);ansichten(k,strang.blicke).classList.add('lang');}
 };
 strang.blicke=[{n:'Ganzer Weg der Kraft',kurz:'Gesamt',d:[-.62,.70,.86],hoch:[-.98,1.02,.26],pts:()=>T.kasten([.82,.10,-.93],[4.02,.80,.93]),fov:26},{n:'Kolben und Kurbelwelle',kurz:'Motor',d:[-.75,.55,.95],pts:()=>T.kasten([.86,.26,-.26],[1.62,.74,.26])},{n:'Kupplung und Kardanwelle',kurz:'Kupplung',d:[-.35,.6,.95],pts:()=>T.kasten([1.55,.22,-.13],[2.15,.49,.13])},{n:'Zahnräder',kurz:'Getriebe',d:[-.55,.62,.80],pts:()=>T.kasten([3.10,.24,-.10],[3.75,.50,.14])},
  {n:'Differenzial und Hinterräder',kurz:'Hinterachse',d:[.86,.58,.12],hoch:[.8,.95,.3],pts:()=>T.kasten([3.45,.04,-.93],[3.95,.70,.93])},kam(kk.diff,{kurz:'Differenzial'})];
 // ---------- 5 Pedale
 const bremsen=()=>!!T.blickJetzt?.bremsen;const lt=/^Bremsleitung (vorn|hinten) (links|rechts)$|^ABS- und DSC-Block$/;
 const pedale={id:'pedale',name:'Pedale',titel:'Pedale',unter:'Kupplung, Bremse, Gas',pakete:['kraft'],spaeter:['systeme'],lektion:'pedale',front:[2.15,.60],
  text:'Kupplung und Bremse arbeiten mit Flüssigkeit: Ein Kolben am Pedal erzeugt Druck, am anderen Ende der Leitung entsteht daraus wieder eine Bewegung. Das Gaspedal schickt nur ein elektrisches Signal zu den Drosselklappen.',
  vereinfacht:K.vereinfacht.filter(x=>/Pedal|Luftspalt|Fahrmodell/.test(x)),
  aussen:p=>p.name==='Pedalerie'||p.name==='Behälter und Leitungen'?'huelle':null,heben(){},
  immer:p=>bremsen()&&/^(Bremssattel|Bremsscheibe)/.test(p.name)?(/scheibe/.test(p.name)?'bremsglut':'normal'):null,
  teil(s,t){if(s==='systeme')return bremsen()&&lt.test(t.name)?(z.bremse>.02?'sys:bremse:druck':'normal'):null;if(s!=='kraft')return null;const n=t.name;if(/^(Kupplungsleitung|Kupplungsflüssigkeit)/.test(n))return z.pedal>.02?'sys:kupplung:druck':'normal';if(/^(Bremsleitung|Bremsflüssigkeit)/.test(n))return z.bremse>.02?'sys:bremse:druck':'normal';if(/^(Signalleitung|Stellleitung)/.test(n))return z.gas>.02?'sys:elektrik:signal':'normal';
   return ped.has(n)||dro.has(n)||kup.has(n)?'normal':null;},
  beginn(){const f=T.KR?.neuerZustand();z.fahrt=f||null;z.pedal=z.bremse=z.gas=0;z.pedalZiel=null;z.gang=0;z.zeitlupe=60;z.nMot=750;z.nEin=750;z.nRad=0;z.meldung='';},
  pose(){legeKraft();if(T.satz.systeme)T.satz.systeme.neu=true;raeder4();},
  takt(dt){pedalFahrt(dt);if(!z.lauf)return true;const KR=T.KR;if(!KR)return false;z.fahrt??=KR.neuerZustand();const f=z.fahrt=KR.schritt(z.fahrt,{pedal:z.pedal,bremse:z.bremse,gas:z.gas,gang:z.gang,anlasser:!!z.start},dt);z.start=false;if(f.ereignis==='abgewürgt')z.aus=true;if(f.ereignis==='gestartet')z.aus=false;
   if(f.meldung){z.meldung=f.meldung;z.meldungBis=2.5;if(f.ziel!==z.gang&&/Kupplung|Stand|anhalten/.test(f.meldung))z.gang=f.ziel;}else if((z.meldungBis-=dt)<0)z.meldung='';
   z.nMot=f.nMot;z.nEin=f.nEin;z.nRad=f.nRad;z.kmh=f.kmh;const q=6*dt/z.zeitlupe;z.phi+=f.nMot*q;z.wEin+=f.nEin*q;for(let i=0;i<4;i++)z.wR4[i]+=f.nRad*q*3;z.muffen=f.muffen;z.glut=klemm((z.glut||0)+z.bremse*Math.min(1,Math.abs(f.kmh)/60)*dt*.55-(z.glut||0)*dt*.25);u.bremsglut.value=z.glut*.8;return true;},
  schilder:[['Kupplungspedal',/^Kupplungspedal/],['Bremspedal',/^Bremspedal/],['Gaspedal',/^Gaspedal/],['Geberzylinder',/^Geberzylinder/],['Bremskraftverstärker',/^(Bremskraftverstärker|Membran)/],['Hauptbremszylinder',/^Hauptbremszylinder/],['Vorratsbehälter',/^Vorratsbehälter/],['Pedalwertgeber',/^Pedalwertgeber/],['Kupplungsleitung',/^Kupplungsleitung/],['Zentralausrücker',/^Nehmerzylinder/],['Drosselklappe',/^Drosselklappe/],['Bremssattel',/^Bremssattel/],['ABS-Block',/^ABS/]],
  karte(k){B.pedal(k);B.bremse(k);B.gas(k);const a=el('p','klein',null,k);const w=el('div','werte lang',null,k),n=anzeige(w,'Motor'),v=anzeige(w,'Tempo'),h=anzeige(w,'Ausrücklager'),d=anzeige(w,'Drosselklappen');
   const y=el('div','zeile lang',null,k),bs=knopf(y,'Motor starten',()=>{z.pedal=1;z.pedalZiel=null;z.gang=0;z.start=true;z.lauf=true;},{cls:'leise'});const g=el('div','lang',null,k);B.gang(g);
   T.beiText(()=>{const KR=T.KR;if(!KR)return;const q=KR.hydraulik(z.pedal);n.setze(upm(z.nMot));v.setze(zahl(Math.abs(z.kmh||0))+nb+'km/h');h.setze(zahl(q.nehmerweg,1)+nb+'mm');d.setze(zahl(8+z.gas*82)+nb+'Grad');bs.hidden=!z.aus;
    a.textContent=z.aus?'Der Motor ist abgewürgt. Kupplung treten und neu starten.':z.meldung||(z.bremse>.02?'Die Bremsflüssigkeit drückt in beiden Kreisen auf die Bremssättel.':z.pedal>.02?(q.anpressung<=0?'Die Kupplung ist getrennt.':'Flüssigkeit schiebt den Ringkolben an der Kupplung vor.'):z.gas>.02?'Der Pedalwertgeber meldet die Stellung, Stellmotoren öffnen die Drosselklappen.':'Bewege einen der drei Regler.');});
   ansichten(k,pedale.blicke).classList.add('lang');}
 };
 const raeder4=()=>{const L=[['vorn','links'],['vorn','rechts'],['hinten','links'],['hinten','rechts']];L.forEach(([o,s],i)=>T.haupt.drehung('Bremsscheibe '+o,s,T.haupt.mitte('Bremsscheibe '+o,s),z.wR4[i]));T.haupt.lege();};
 pedale.blicke=[{n:'Pedale und Hydraulik',kurz:'Gesamt',d:[.34,.30,1],hoch:[.30,.30,1],pts:()=>T.kasten([1.20,.23,.30],[1.78,.81,.62])},{n:'Vom Fahrersitz',kurz:'Fußraum',d:[1,.34,.18],pts:()=>T.kasten([1.45,.14,.22],[1.9,.80,.62])},kam(kk.hydraulik,{kurz:'Hydraulik'}),kam(kk.kup,{kurz:'Kupplung'}),kam(kk.klappe,{kurz:'Drosselklappe'}),kam(kk.gas,{kurz:'Pedalwertgeber'}),
  {n:'Bremse am Vorderrad',kurz:'Bremssattel',bremsen:true,d:[-.35,.25,1],pts:()=>T.haupt.mitte('Bremsscheibe vorn','links').box},{n:'Alle vier Bremsen',kurz:'Leitungen',bremsen:true,d:[-.55,.85,.62],hoch:[-.95,1.2,.12],pts:()=>T.kasten([.55,.05,-.85],[4.0,.75,.85]),auto:true}];
 for(const s of[motor,kupplung,getriebe,strang,pedale]){s.text=fest(s.text);s.schilder=s.schilder.map(([n,k])=>({n,k}));}
 return{motor,kupplung,getriebe,antriebsstrang:strang,pedale};
}
