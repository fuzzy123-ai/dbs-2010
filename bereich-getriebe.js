// Abschnitt Getriebe: Kupplung, verkürzte Kardanwelle und Getriebe mit Achsantrieb in einer Reihe, geöffnet. Schnittstelle: bereich-kern.js
import {abschnitt,kasten,el,nb,antrieb,wegKraft,klemm,VERSATZ,KUPP} from './bereich-kern.js';
import {GANGNAME,gangTeile} from './antrieb.js';
const REIB=/^(Kupplungsscheibe|Schwungrad|Zwischenplatte|Druckplatte)/,WEG=/^(Pedal|Brems)/;
const zahl=(x,d=0)=>x.toFixed(d).replace('.',',');
export async function start(kern){
 const{THREE}=kern,K=(a,b)=>kasten(THREE,a,b);let get=null,fluss=new Set(),flussK='',laufK='';
 const cfg={id:'getriebe',titel:'Kupplung und Getriebe',text:`Alle Zahnradpaare greifen ständig ineinander. Erst eine Schiebemuffe verbindet ein Rad mit der Welle: Das ist der eingelegte Gang.`,
  pakete:['kraft'],front:[2.92,4.08],rand:.02,reihen:true,auf:[.08,.44],
  feld:{station:'getriebe',zeitlupe:false,last:false,automatik:true,werte:['gang','eingang'],handy:'eingang'},
  aussen:p=>p.name==='Transaxle-Getriebe'?'huelle':p.name==='Antriebswellen'?'deckel':null,
  heben(a){const h=this.T.g.haupt;h.versatz('Antriebswellen',[0,0,.5*a],'links');h.versatz('Antriebswellen',[0,0,-.5*a],'rechts');},
  oeffnet(s){const u=this.T.g.u,a=klemm((s-.62)/.38);u.vornDa.value=a;const G=this.T.g.gruppe;if(G)G.position.x=VERSATZ-(1-a)*(1-a)*.05;},
  schluessel(){const w=antrieb.werte,s=antrieb.stellung,k=[s.gang,w.wunsch,s.pedal>.02,this.T.g.KR.anpressung(s.pedal)>0,w.laeuft,w.hitze>.04].join();if(k!==flussK){flussK=k;const KR=this.T.g.KR;fluss=w.laeuft?new Set(KR.kraftfluss(s.gang,s.pedal,true)):new Set();const u=this.T.g.u,l=this.T.g.satz.kraft?.knoten['Losrad '+GANGNAME(s.gang)];if(l&&s.gang){const x=3.3+KR.DATEN.ruhe['Festrad '+GANGNAME(s.gang)][0];u.bis.value.set(-9,x+.012);u.ab.value.set(x-.03,9);}else{u.bis.value.set(-9,9);u.ab.value.set(9,99);}}return k;},
  teil(n,t){const g=this.T.g,G=g.daten.kraft.gruppen,N=t.name;get??=new Set([...G.getriebe,...G.differenzial]);
   const kw=/^Kardanwelle ./.test(N),v=kw||KUPP.test(N)?'v:':'';if(!v&&!get.has(N))return null;
   const gang=antrieb.stellung.gang||antrieb.werte.wunsch;if(gang&&gangTeile(gang).includes(N))return'paar';
   if(REIB.test(N)&&antrieb.werte.hitze>.04)return v+'hitze';
   if(fluss.has(kw?'Kardanwelle':N)&&!REIB.test(N))return v+(N==='Eingangswelle'?'kraftE':N==='Ausgangswelle'?'kraftA':'kraft');return v+'normal';},
  start(T,box){this.T=T;box.classList.add('ba-rechnung');const z=()=>{const d=el('div','',null,box);return[el('span','',null,d),el('b','',null,d)];};this.zeilen=[z(),z()];},
  stelle(dt,T){const g=T.g,k=g.satz.kraft,s=antrieb.stellung,w=antrieb.werte,u=g.u;antrieb.feinheit=33;s.schnitt=true;g.KR.poseKraft(k.knoten,s);for(const o of g.stuecke)o.quaternion.copy(g.welle.quaternion);
   const f=1-Math.exp(-dt*6),paar=s.gang?.96:w.wunsch?.45:0,kr=w.laeuft?(s.gang&&w.kupplung!=='offen'?.85:.4):0;u.paar.value+=(paar-u.paar.value)*f;u.kraft.value+=(kr*.34-u.kraft.value)*f;u.weg.value+=(kr*.62-u.weg.value)*f;u.hitze.value=Math.min(1,w.hitze*1.3);wegKraft.value+=dt*(w.laeuft?.12+.00016*w.nEin:0);},
  takt(dt,T){const w=antrieb.werte,g=w.gang||w.wunsch,Z=this.zeilen,n=Math.round(Math.max(0,w.nEin)/10)*10,k=g+'|'+n;if(k===laufK)return false;laufK=k;const s=(i,a,b)=>{if(Z[i][0].textContent!==a)Z[i][0].textContent=a;if(Z[i][1].textContent!==b)Z[i][1].textContent=b;};
   if(!g){s(0,'Leerlauf','kein Rad verbunden');s(1,'Drehmoment an den Rädern','keins');return false;}
   const r=T.g.KR.raten(g),i=r.werksangabe,A=3.70,ges=i*A;s(0,`${n} : ${zahl(i,2)} : ${zahl(A,2)}`,`${Math.round(n/ges)}${nb}U/min am Rad`);s(1,`${zahl(i,2)} × ${zahl(A,2)}`,`Drehmoment × ${zahl(ges,1)}`);return false;},
  schilder:[['Schwungrad',/^Schwungrad/],['Reibscheiben',/^Kupplungsscheibe/],['Druckplatte',/^Druckplatte/],['Tellerfeder',/^Tellerfeder/],['Ausrücklager',/^Ausrücklager/],['Kardanwelle, hier verkürzt',/^Kardanwelle/],['Eingangswelle',/^Eingangswelle/],['Schaltgabel',/^Schaltstange/],['Schiebemuffe',/^Schiebemuffe/],['Festrad',/^Festrad/],['Losrad',/^Losrad/],['Ausgangswelle',/^Ausgangswelle/],['Tellerrad',/^Tellerrad/],['Differenzial',/^Ausgleichsgehäuse/],['Synchronring',/^Synchronring/],['Kupplungsdeckel',/^Kupplungsdeckel/],['Zwischenplatte',/^Zwischenplatte/]],
  nah:[['Ganz',()=>null],['Kupplung',h=>({d:h?[-.5,.5,1]:[-.36,.46,1.1],pts:K([2.555,.21,-.13],[2.80,.50,.14])})],['Zahnräder',h=>({d:h?[-.7,.75,.8]:[-.40,.72,.95],pts:h?K([3.10,.26,-.08],[3.56,.48,.12]):K([3.08,.25,-.10],[3.74,.49,.13])})]],
  sicht(h){const alles=this.T.huelle(K([2.53,.20,-.16],[3.86,.55,.22])),zu=this.T.aussen(/^(Transaxle-Getriebe|Antriebswellen)$/,'zu');return[{p:0,d:h?[-.95,.6,.7]:[-.6,.45,1.1],pts:zu},{p:.36,d:h?[-.92,.72,.72]:[-.56,.60,1.1],pts:alles},{p:.75,d:h?[-.86,.72,.78]:[-.46,.60,1.15],pts:alles},{p:1,d:h?[-.76,.70,.86]:[-.34,.56,1.2],pts:alles}];},
 };
 return abschnitt(kern,cfg);
}
