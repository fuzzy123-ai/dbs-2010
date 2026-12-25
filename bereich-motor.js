// Abschnitt Motor: öffnet sich beim Scrollen und läuft im gemeinsamen Fahrzustand. Beschreibung der Schnittstelle: bereich-kern.js
import {abschnitt,kasten,el,nb,antrieb} from './bereich-kern.js';
import {motorBild,TAKTFARBE} from './antrieb.js';
import {riementrieb} from './riemen.js';
const VIER=[[2,'Ansaugen'],[3,'Verdichten'],[0,'Arbeiten'],[1,'Ausstoßen']],css=f=>`rgb(${f.map(x=>Math.round(x*255)).join(' ')})`;
export async function start(kern){
 const{THREE}=kern,K=(a,b)=>kasten(THREE,a,b),opt={kern,gase:null,wirt:null};
 const DROSSEL=/^Drosselklappe/;
 return abschnitt(kern,{id:'motor',titel:'Der Motor',selbstAb:-1,text:`V12 mit 5935${nb}cm³ und 48${nb}Ventilen. In jedem Zylinder wiederholen sich vier Takte, alle 60${nb}Grad zündet einer.`,
  pakete:['motor','kraft'],front:[.66,1.84],selbst:true,auf:[.08,.44],
  feld:{station:'motor',zeitlupe:false,last:false,automatik:false,werte:['klappe','zuendungen'],handy:'klappe'},
  aussen:p=>p.name==='V12-Motor'?'huelle':p.name==='Ansauganlage'||p.name==='Abgaskrümmer'?'deckel':null,
  heben(a){const h=this.T.g.haupt;h.versatz('Ansauganlage',[0,.42*a,0]);h.versatz('Abgaskrümmer',[0,-.05*a,.30*a],'links');h.versatz('Abgaskrümmer',[0,-.05*a,-.30*a],'rechts');},
  teil:(n,t)=>n==='motor'?'normal':DROSSEL.test(t.name)?'normal':null,
  start(T,box){this.T=T;kern.riemen??=riementrieb(kern);const l=el('p','ba-takte',null,box);l.setAttribute('aria-label','Farben der vier Takte');for(const[k,n]of VIER){const s=el('span','',null,l);el('i','',null,s).style.background=css(TAKTFARBE[k]);s.append(n);}},
  stelle(dt,T){const m=T.g.satz.motor,k=T.g.satz.kraft;opt.gase=m.gase;opt.wirt=m.bild;opt.sichtbar=T.s>.9;motorBild(m.knoten,dt,opt);for(let i=1;i<=12;i++){const q=m.gase[i].uniforms.k;q.value=Math.min(.96,.14+q.value*1.45);}T.g.KR.poseKraft(k.knoten,antrieb.stellung);if(T.s<.02)antrieb.feinheit=12;kern.riemen?.folge(antrieb.stellung.phi);},
  aus(){},
  schilder:[['Drosselklappe',/^Drosselklappe/],['Nockenwelle Einlass',/^Nockenwelle\|Nockenwelle Einlass/],['Nockenwelle Auslass',/^Nockenwelle\|Nockenwelle Auslass/],['Zündspule',/^Zündspule/],['Kolben',/^Kolbenkörper/],['Pleuel',/^Pleuelstange/],['Kurbelwelle',/^Kurbelwelle Körper/],['Steuerkette',/^Kettenglied/],['Kraftstoffleiste',/^Kraftstoffleiste/],['Schwingungsdämpfer',/^Riemenscheibe/],['Ölwanne',/^Ölwanne/],['Auslassventil',/^Auslassventil/],['Einlassventil',/^Einlassventil/],['Zündkerze',/^Zündkerze/],['Ventilfeder',/^Ventilfeder\|/],['Rollenschlepphebel',/^(Schlepphebel|Rolle)\|/],['Einspritzventil',/^Einspritzventil/],['Kettenspanner',/^(Kettenspanner|Spannkolben)/],['Zylinderkopf',/^Zylinderkopf\|/],['Motorblock',/^Motorblock/]],
  nah:[['Ganz',()=>null],['Zylinder',h=>({d:h?[-.62,.34,1]:[-.55,.32,1.15],pts:h?K([.93,.40,.0],[1.32,.80,.28]):K([.94,.40,.0],[1.55,.78,.28])})],['Steuertrieb',h=>({d:[-1.15,.26,.42],pts:K([.80,.28,-.33],[.93,.88,.33])})]],
  sicht(h){const o=this.T.huelle(K([.76,.15,-.34],[1.62,.84,.34]));return[{p:0,d:h?[-1.35,.62,.9]:[-1.3,.42,.86],pts:this.T.aussen(/^(V12-Motor|Ansauganlage|Abgaskrümmer)$/,'zu')},{p:.46,d:h?[-1.05,.55,1]:[-.98,.52,1.12],pts:o},{p:.84,d:h?[-.95,.5,1.05]:[-.86,.46,1.2],pts:o},{p:1,d:h?[-.8,.52,1.1]:[-.70,.50,1.25],pts:this.T.aussen(/^(V12-Motor|Ansauganlage|Abgaskrümmer)$/,'zu')}];},
 });
}
