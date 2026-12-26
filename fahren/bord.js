// Bordnetz und Bedienung: ein gemeinsamer Zustand für Cockpit und Leiste. Ohne DOM und ohne three, unter node prüfbar.
// neuerBord() liefert den Zustand s (Schalterstellungen), ist (was sich langsam bewegt), licht (Soll-Helligkeit je Lampe) und tu (Handlungen). Welches Teil was bewirkt: kennung.js
import {hupton} from './ton.js';
import {starten,abstellen,schalte,kmh} from './antrieb.js';
const klemm=(x,a,b)=>x<a?a:x>b?b:x,nb='\u00a0';
export const PAUSE=[1.5,3,5,7,9.5,12];
export const LICHT=['Aus','Standlicht','Abblendlicht'],WISCHER=['Aus','Intervall','Normal','Schnell'],DSC=['An','Track','Aus'],SITZHEIZ=['Aus','Stufe'+nb+'1','Stufe'+nb+'2'];
const SEITE={l:'links',r:'rechts'};
export function neuerBord(A){
 const s={zuendung:0,licht:0,fern:false,lichthupe:false,blinker:0,warn:false,nebel:false,wischer:0,waschen:false,hell:1,
  tuer_l:0,tuer_r:0,fenster_l:0,fenster_r:0,haube:0,heck:0,tank:0,handschuh:0,zu:false,
  geblaese:3,temp:21,ac:true,klimaauto:false,umluft:false,frontscheibe:false,heckscheibe:false,luft_scheibe:false,luft_gesicht:true,luft_fuss:false,
  sitz_l:0,sitz_r:0,hoehe_l:0,hoehe_r:0,lehne_l:0,lehne_r:0,sitzheiz_l:0,sitzheiz_r:0,spiegelwahl:'l',spx_l:0,spy_l:0,spx_r:0,spy_r:0,angeklappt:0,
  navi:0,klapp_l:0,klapp_r:0,lenkfrei:0,saeule_hoehe:0,saeule_laenge:0,isx:0,isy:0,schluessel:1,pause:2,klang:5,trip:0,quelle:0,tp:false,telefon:false,speicher:{},merken:'',
  innen:1,lese_l:false,lese_r:false,blende_l:0,blende_r:0,innenspiegel:0,duese:{},dsc:0,daempfer:0,park:true,laut:8,sender:1,ton:true,tempomat:0,hupe:false,seite:0,frei:{}};
 const ist={tuer_l:0,tuer_r:0,fenster_l:0,fenster_r:0,haube:0,heck:0,tank:0,handschuh:0,sitz_l:0,sitz_r:0,hoehe_l:0,hoehe_r:0,lehne_l:0,lehne_r:0,spx_l:0,spy_l:0,spx_r:0,spy_r:0,angeklappt:0,blende_l:0,blende_r:0,navi:0,klapp_l:0,klapp_r:0};
 const RATE={tuer_l:.85,tuer_r:.85,fenster_l:.38,fenster_r:.38,haube:.7,heck:.8,tank:1.8,handschuh:2.2,sitz_l:.45,sitz_r:.45,hoehe_l:.6,hoehe_r:.6,lehne_l:.4,lehne_r:.4,spx_l:.9,spy_l:.9,spx_r:.9,spy_r:.9,angeklappt:.6,blende_l:2,blende_r:2,navi:.9,klapp_l:1.1,klapp_r:1.1};
 const roh={...ist};
 const b={A,s,ist,version:1,text:'',zeit:0,zeigezeit:0,phase:0,blinkAn:false,wisch:0,wischWarte:0,einmal:0,bewaffnet:false,kurz:new Map(),halte:null,wasch:0,check:0,uhr:0,km:0,tkm:[0,0],tank:50,scheibe:.012,ziehhand:0,fernzug:0,wischzug:0,
  licht:{abblend:0,fern:0,stand:0,blink_l:0,blink_r:0,rueck:0,brems:0,rueckfahr:0,nebel:0,innen:0,lese_l:0,lese_r:0,armatur:0},      // Soll-Helligkeit 0..1 je Lampe
  sage(t,d=3){b.text=t;b.zeit=d;},
  set(k,v){if(s[k]===v)return;s[k]=v;b.version++;},
  zuend(n=2){if(s.zuendung<n){b.set('zuendung',n);b.check=n===2?2.2:0;b.sage('Zündung eingeschaltet');}},      // Verbraucher, die Zündung brauchen, schalten sie selbst ein
  pulse(k){b.kurz.set(k,.18);}};
 b.tu=handlungen(b);
 b.takt=dt=>takt(b,roh,RATE,dt);
 return b;
}
// ---------- Handlungen: dieselben für Cockpit, Leiste und Tastatur
function handlungen(b){
 const s=b.s,A=b.A,um=(k,mit=0)=>()=>{if(mit)b.zuend(mit);b.set(k,!s[k]);};
 const klappe=(k,frei=null)=>()=>{if(s[k]<.5&&frei&&!frei())return;b.set(k,s[k]<.5?1:0);};
 const tuer=k=>klappe(k,()=>{if(!s.zu)return true;b.set('zu',false);b.sage('Türen entriegelt');return true;});
 const T={
  start(){s.schluessel=1;if(A.z.laeuft){abstellen(A);b.set('zuendung',1);b.check=0;b.sage('Motor aus');}else{b.set('zuendung',2);if(starten(A))b.check=1.6;}b.version++;},
  hand(){A.wunsch.hand=A.wunsch.hand>.5?0:1;b.version++;},auto(){A.auto=!A.auto;A.wunsch.kupplung=0;b.version++;},gang(g){const r=schalte(A,g);b.version++;return r;},
  schluessel(n){if(n<2&&A.z.laeuft)abstellen(A);b.set('schluessel',n<0?0:1);b.set('zuendung',Math.max(0,n));b.check=n===2?2.2:0;b.sage(['Schlüssel abgezogen','Schlüssel in Stellung 0','Stellung I: Radio und Zubehör','Stellung II: Zündung an'][n+1]);},
  licht(n){if(n===2)b.zuend();b.set('licht',klemm(n,0,2));if(n<2)b.set('fern',false);if(n===0)b.set('nebel',false);},
  fern(){if(!s.fern&&s.licht<2)T.licht(2);b.set('fern',!s.fern);},lichthupe(an){b.set('lichthupe',!!an);},
  blinker(n){if(n)b.zuend();b.set('blinker',n);b.phase=0;b.bewaffnet=false;},warn(){b.set('warn',!s.warn);b.phase=0;},
  nebel(){if(!s.nebel&&s.licht<2)T.licht(2);b.set('nebel',!s.nebel);},
  wischer(n){if(n){b.zuend();if(s.haube>.02)b.sage('Bei offener Haube bleiben die Wischer stehen');}b.set('wischer',klemm(n,0,3));b.wischWarte=0;},wischen(){b.zuend();b.einmal=1;},waschen(an){if(an){b.zuend();b.wasch=3;}b.set('waschen',!!an);},
  tuer_l:tuer('tuer_l'),tuer_r:tuer('tuer_r'),haube:klappe('haube'),heck:klappe('heck',()=>{if(!s.zu)return true;b.sage('Verriegelt: Der Kofferraum bleibt zu');return false;}),tank:klappe('tank',()=>{if(s.zu){b.sage('Verriegelt: Die Tankklappe bleibt zu');return false;}if(kmh(A)>3){b.sage('Die Tankklappe öffnet nur im Stand');return false;}return true;}),handschuh:klappe('handschuh'),
  fenster(q,v){b.zuend(1);b.set('fenster_'+q,klemm(v,0,1));},fenster_l(){T.fenster('l',s.fenster_l>.5?0:1);},fenster_r(){T.fenster('r',s.fenster_r>.5?0:1);},
  verriegeln(){if(!s.zu&&(s.tuer_l||s.tuer_r)){b.set('tuer_l',0);b.set('tuer_r',0);}b.set('zu',!s.zu);b.sage(s.zu?'Türen verriegelt':'Türen entriegelt');},
  geblaese(n){n=klemm(Math.round(n),0,7);if(n)b.zuend();b.set('klimaauto',false);b.set('geblaese',n);},temp(t){b.zuend(1);b.set('temp',klemm(Math.round(t*2)/2,16,28));},
  ac:um('ac',2),umluft:um('umluft',2),heckscheibe:um('heckscheibe',2),
  klimaauto(){b.zuend();b.set('klimaauto',!s.klimaauto);if(s.klimaauto){b.set('ac',true);b.set('frontscheibe',false);b.set('luft_gesicht',true);}},
  frontscheibe(){b.zuend();b.set('frontscheibe',!s.frontscheibe);if(s.frontscheibe){b.set('klimaauto',false);b.set('ac',true);b.set('umluft',false);b.set('geblaese',7);b.set('luft_scheibe',true);b.set('luft_gesicht',false);b.set('luft_fuss',false);}else{b.set('geblaese',3);b.set('luft_scheibe',false);b.set('luft_gesicht',true);}},
  luft(k){b.zuend();b.set('klimaauto',false);b.set('luft_'+k,!s['luft_'+k]);if(!s.luft_scheibe&&!s.luft_gesicht&&!s.luft_fuss)b.set('luft_'+k,true);},
  sitzheiz(q){b.zuend();b.set('sitzheiz_'+q,(s['sitzheiz_'+q]+1)%3);},
  sitz(q,v){b.set('sitz_'+q,klemm(v,-1,1));},hoehe(q,v){b.set('hoehe_'+q,klemm(v,0,1));},klapp(q){if(q==='l'&&b.sitzt&&!s.klapp_l){b.sage('Der Fahrersitz ist besetzt. Zum Umklappen der Lehne eine andere Ansicht wählen',4);return;}b.set('klapp_'+q,s['klapp_'+q]?0:1);},
  speicher(n,q='l'){if(n==='m'){b.set('merken',s.merken===q?'':q);b.sage(s.merken?'Speicherplatz 1, 2 oder 3 drücken':'');return;}const K=['sitz_'+q,'hoehe_'+q,'lehne_'+q,...(q==='l'?['spx_l','spy_l','spx_r','spy_r']:[])],wer=q==='l'?'Sitz und Spiegel':'Beifahrersitz';if(s.merken===q){s.speicher[q+n]=K.map(k=>s[k]);b.set('merken','');b.sage(wer+' auf Platz '+n+' gespeichert');}else if(s.speicher[q+n]){K.forEach((k,i)=>b.set(k,s.speicher[q+n][i]));b.sage(wer+(q==='l'?' fahren':' fährt')+' auf Platz '+n);}else b.sage('Platz '+n+' ist noch leer: Zuerst M, dann '+n+' drücken',4);},
  saeuleStellen(k,v){if(!s.lenkfrei||b.saeulezeit>0){b.set('lenkfrei',1);b.saeulezeit=1.2;}b.set('saeule_'+k,klemm(v,-1,1));},      // Regler in der Leiste: der Hebel löst sich von selbst und schließt kurz danach
  saeule(){b.saeulezeit=0;b.set('lenkfrei',s.lenkfrei?0:1);b.sage(s.lenkfrei?'Lenksäule frei: Lenkrad ziehen stellt Höhe und Abstand ein, danach den Hebel schließen':'Lenksäule fest',5);},lehne(q,v){b.set('lehne_'+q,klemm(v,-1,1));},
  spiegelwahl(q){b.set('spiegelwahl',q||(s.spiegelwahl==='l'?'r':'l'));},spiegeltaste(q){if(b.sptaste&&b.sptaste!==q&&b.uhr-b.spzeit<.8){b.sptaste='';T.anklappen();return;}b.sptaste=q;b.spzeit=b.uhr;T.spiegelwahl(q);},spiegel(dx,dy,q=s.spiegelwahl){b.zuend(1);b.set('spx_'+q,klemm(s['spx_'+q]+dx,-1,1));b.set('spy_'+q,klemm(s['spy_'+q]+dy,-1,1));},anklappen(){b.zuend(1);b.set('angeklappt',s.angeklappt>.5?0:1);},
  innen(n){b.set('innen',n==null?(s.innen+1)%3:n);},lese_l:um('lese_l'),lese_r:um('lese_r'),blende_l:klappe('blende_l'),blende_r:klappe('blende_r'),innenspiegel(){b.set('innenspiegel',s.innenspiegel?0:1);},
  dsc(){b.zuend();b.set('dsc',(s.dsc+1)%3);},daempfer(){b.zuend();b.set('daempfer',1-s.daempfer);},park(){b.zuend();b.set('park',!s.park);},
  laut(n){b.zuend(1);b.set('laut',klemm(Math.round(n),0,30));b.set('ton',true);b.zeig='laut';b.zeigezeit=2.5;},sender(d){b.zuend(1);b.set('sender',(s.sender-1+d+6)%6+1);b.zeig='sender';b.zeigezeit=2.5;},ton(){b.zuend(1);b.set('ton',!s.ton);b.zeig='laut';b.zeigezeit=2.5;},
  audio(t,k,v){b.zuend(1);if(k)b.set(k,v);b.set('ton',true);b.zeig=t;b.zeigezeit=2.5;b.version++;},navi(){b.zuend(1);b.set('navi',s.navi>.5?0:1);},
  tempo(d){b.zuend();if(kmh(A)<40&&!s.tempomat){b.sage('Der Tempomat arbeitet ab 40'+nb+'km/h');return;}b.set('tempomat',Math.max(40,(s.tempomat||Math.round(kmh(A)))+(s.tempomat?d*2:0)));b.sage('Tempomat hält '+s.tempomat+nb+'km/h');},
  tempomat(){b.zuend();if(s.tempomat){b.set('tempomat',0);b.sage('Tempomat aus');}else if(kmh(A)<40)b.sage('Der Tempomat arbeitet ab 40'+nb+'km/h');else{b.set('tempomat',Math.round(kmh(A)));b.sage('Tempomat hält '+s.tempomat+nb+'km/h');}},
  hupe(an){if(!!an===s.hupe)return;b.set('hupe',!!an);hupton(!!an);if(an)b.sage('Hupe',1.2);},seite(d=1){b.zuend(1);b.set('seite',(s.seite+d+4)%4);},hell(v){b.set('hell',klemm(v,.15,1));}
 };
 return T;
}
const PRUEF=['kl_airbag','kl_gurt','kl_abs','kl_reifen','kl_sperre','kl_tank','kl_wasser'];      // leuchten nur beim Selbsttest nach dem Einschalten
const naeher=(a,z,r)=>a<z?Math.min(z,a+r):Math.max(z,a-r),weich=x=>x*x*(3-2*x);
function takt(b,roh,RATE,dt){
 const s=b.s,A=b.A,z=A.z;b.uhr+=dt;if(z.laeuft!==b.lief){b.lief=z.laeuft;b.version++;}if(b.zeit>0&&(b.zeit-=dt)<=0)b.text='';if(b.zeigezeit>0)b.zeigezeit-=dt;if(b.check>0)b.check-=dt;for(const[k,t]of b.kurz)if(t<=dt)b.kurz.delete(k);else b.kurz.set(k,t-dt);
 if(b.saeulezeit>0&&(b.saeulezeit-=dt)<=0)b.set('lenkfrei',0);
 if(b.halte)b.halte(dt);                                         // Taster, die etwas laufen lassen, solange sie gedrückt sind
 for(const k in roh){const n=k.charCodeAt(0);roh[k]=naeher(roh[k],s[k],RATE[k]*dt);b.ist[k]=n===116&&k[1]==='u'||k==='haube'||k==='heck'?weich(roh[k]):roh[k];}
 if(s.haube>.02&&A.wunsch.gang&&kmh(A)>5){b.set('haube',0);}
 // Blinker: 1,5 Hz, halb an, halb aus; stellt sich nach der Kurve zurück
 const blinkt=s.warn||(s.blinker&&s.zuendung===2);if(blinkt){b.phase=(b.phase+dt*1.45)%1;b.blinkAn=b.phase<.5;}else{b.phase=0;b.blinkAn=false;}
 if(s.blinker){const w=A.lenk*540*s.blinker;if(w>75)b.bewaffnet=true;else if(b.bewaffnet&&w<25){b.bewaffnet=false;b.set('blinker',0);b.sage('Der Blinker stellt sich nach der Kurve zurück');}}
 // Scheibenwischer: läuft immer bis in die Ruhelage; unter 11 km/h eine Stufe langsamer
 if(b.wischzug>.5)b.einmal=1;
 const v=kmh(A),st=s.haube>.02||s.zuendung<2?0:s.wischer,stufe=v<11&&z.gang&&st===3?2:st;if(s.waschen)b.wasch=3;
 if(b.wisch>0||stufe>1||b.einmal||b.wasch>0||(stufe===1&&(b.wischWarte-=dt)<=0)){if(b.wisch===0&&(b.einmal||b.wasch>0||stufe)){b.einmal=0;if(!s.waschen&&b.wasch>0)b.wasch--;if(stufe===1)b.wischWarte=1.35+PAUSE[s.pause];}
  const vor=b.wisch;b.wisch+=dt/(stufe===3?.92:1.35);if(b.wisch>=1)b.wisch=stufe>1||s.waschen||b.wasch>0?b.wisch-1:0;if(vor===0&&b.wisch===0)b.wisch=1e-4;}
 if(s.klimaauto){const n=klemm(Math.round(2+Math.abs(s.temp-21)*.9),2,7);if(n!==s.geblaese){b.uhrauto=(b.uhrauto||0)+dt;if(b.uhrauto>.35){b.uhrauto=0;b.set('geblaese',s.geblaese+Math.sign(n-s.geblaese));}}}
 if(s.tempomat){if(A.wunsch.bremse>.05||A.wunsch.kupplung>.3||!z.gang||!z.laeuft)b.set('tempomat',0);else A.wunsch.gas=Math.max(A.gasPedal||0,klemm((s.tempomat-v)*.06+.10,0,.6));}
 b.km+=v/3600*dt;b.tkm[0]+=v/3600*dt;b.tkm[1]+=v/3600*dt;if(z.laeuft)b.tank=Math.max(8,b.tank-dt*(.0006+.012*A.gas*Math.min(1,z.oM/600)));
 // Lampen
 const L=b.licht,an=s.zuendung===2;L.abblend=an&&s.licht===2?1:0;L.fern=(an&&s.licht===2&&s.fern)||s.lichthupe||b.fernzug>.25?1:0;L.stand=s.licht?1:0;L.rueck=s.licht?1:0;L.nebel=an&&s.nebel&&s.licht===2?1:0;L.brems=A.bremse>.02?1:0;L.rueckfahr=an&&z.gang===-1?1:0;
 L.blink_l=b.blinkAn&&(s.warn||s.blinker<0)?1:0;L.blink_r=b.blinkAn&&(s.warn||s.blinker>0)?1:0;
 const auf=b.ist.tuer_l>.02||b.ist.tuer_r>.02,zi=s.innen===2||(s.innen===1&&auf)?1:0;L.innen=naeher(L.innen,zi,dt/(zi?.35:1.4));L.lese_l=s.lese_l?1:0;L.lese_r=s.lese_r?1:0;const P=b.check>0,m=z.laeuft,K=(k,v)=>{L[k]=an&&v?1:0;};K('kl_motor',P||!m);K('kl_batterie',P||!m);K('kl_oel',P||!m);for(const k of PRUEF)K(k,P);K('kl_bremse',P||A.hand>.1);K('kl_warnung',P||auf||b.ist.haube>.02||b.ist.heck>.02||(A.hand>.1&&v>3));K('kl_dsc',P||s.dsc>0);K('kl_blink_links',L.blink_l);K('kl_blink_rechts',L.blink_r);K('kl_nebel_hinten',L.nebel);
 L.kl_fern=L.fern;L.kl_stand=L.stand;K('led_daempfer',s.daempfer);K('led_dsc',s.dsc);K('led_park',s.park);L.led_nebel=L.nebel;L.start_rot=s.zuendung&&!z.laeuft&&A.kupplung>.5?1:0;L.start_weiss=z.laeuft?1:0;
 L.armatur=naeher(L.armatur,an?s.hell*(s.licht?.8:1):0,dt*3);
}
