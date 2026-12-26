// Welche Kennung aus dem Modell (extras.fn aus py/funk.py) was heißt, wo sie steht und was sie bewirkt. Unbekannte Kennungen rasten oder laufen zwischen ihren Anschlägen.
// eintrag = {id, seite 'rechts'|'links'|'', bauteil, x (extras), mitte [x,y,z], gross (Tür, Haube, Rad ...), quer (extras der zweiten Achse) | null}
// griff = {name, wirkung, lr 'l'|'r', soll() Stellung, status() Text, tippe(), ziehe(wert), los(), druck(an), halte(richtung,dt), wippe(oben), quer {soll,ziehe(0..1),los}, tempo}
import {LICHT,WISCHER,DSC,SITZHEIZ} from './bord.js';
import {kmh,gangname} from './antrieb.js';
const klemm=(x,a,b)=>x<a?a:x>b?b:x,nb='\u00a0',SEITE={l:'links',r:'rechts'},AUGE=[2.62,1.05,.385];
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const ende=x=>Math.abs(x.bis||0)>=Math.abs(x.von||0)?(x.bis||0):(x.von||0);
/** Richtung, in die sich die Teilmitte bei wachsendem Wert bewegt */
export const richtung=(e,x=e.x)=>x.art==='schieben'?x.a:kreuz(x.a,minus(e.mitte,x.p));
const vorz=(e,k,x=e.x)=>richtung(e,x)[k]<0?-1:1;
/** +1: wachsender Wert dreht für den Fahrer im Uhrzeigersinn */
export const uhrsinn=x=>mal(x.a,minus(AUGE,x.p))>0?-1:1;
/** Vorzeichen, mit dem eine Wippe kippt, wenn man sie an der Stelle p + d drückt (diese Seite weicht vom Fahrer weg) */
export const wippsinn=(x,d)=>mal(kreuz(x.a,d),minus(x.p,AUGE))<0?-1:1;
/** Werte der n Stufen eines Schalters: Stufe 0 ist die gebaute Stellung, weitere Stufen in Richtung des weiteren Anschlags */
export function raster(x,n){
 const E=ende(x),q=(x.rast||[]).filter(v=>v*E>=0).sort((a,b)=>Math.abs(a)-Math.abs(b));if(!q.length||Math.abs(q[0])>1e-9)q.unshift(0);
 if(q.length>=n)return q.slice(0,n);const a=[...(x.rast||[])].sort((p,r)=>p-r);if(a.length>=n)return E<0?a.reverse().slice(0,n):a.slice(0,n);return Array.from({length:n},(_,i)=>E*i/(n-1));
}
// Kürzere oder genauere Texte als im Modell
const TEXT={lenkrad:'Lenkt die Vorderräder, anderthalb Umdrehungen nach jeder Seite',taste_dsc:'2 Sekunden halten: Track. 4 Sekunden halten: aus. Kurz drücken: wieder an',taste_tempomat_set:'Speichert das Tempo. Oben schneller, unten langsamer',schalthebel:'Sechs Gänge und Rückwärtsgang. Am Knauf ziehen oder antippen für den nächsten Gang'};
const naechste=(L,v)=>L.reduce((q,u)=>Math.abs(u-v)<Math.abs(q-v)?u:q),pc=v=>Math.round(v*100)+nb+'%',offen=v=>v<.02?'zu':v>.98?'offen':pc(v)+' offen',an=v=>v?'an':'aus';
export function griff(b,e){
 const s=b.s,T=b.tu,A=b.A,id=e.id,x=e.x,lr=e.seite?e.seite[0]:/(^|_)(l|links|fahrer)$/.test(id)?'l':/(^|_)(r|rechts|beifahrer)$/.test(id)?'r':(e.mitte?.[2]??x.p[2])>=0?'l':'r',E=ende(x),spanne=(x.bis||0)-(x.von||0)||1,K=id+lr;
 const g={id,name:x.n||id,wirkung:TEXT[id]||x.tut||'',lr,tempo:14,soll:()=>0,status:()=>'',tippe:null,ziehe:null,los:null,druck:null,ziehbar:false};
 // ----- Bauarten
 const taster=(tippe,status)=>{g.soll=()=>b.kurz.has(K)||g.gedrueckt?E:0;g.tempo=30;g.tippe=()=>{b.kurz.set(K,.18);tippe();};if(status)g.status=status;return g;};
 const wippe=(tu,status)=>{g.r=1;g.soll=()=>b.kurz.has(K)||g.gedrueckt?(g.r>0?x.bis:x.von)||0:0;g.tempo=30;g.wippe=oben=>{b.kurz.set(K,.18);tu(oben);};g.tippe=()=>{g.r=wippsinn(x,[0,1,0]);g.wippe(true);};g.status=status;return g;};
 const stufen=(k,n,set,namen,w=raster(x,n))=>{g.soll=()=>w[s[k]]??0;g.tippe=()=>set((s[k]+1)%n);g.ziehbar=true;g.ziehe=v=>{const q=w.indexOf(naechste(w,v));if(q!==s[k])set(q);};g.status=()=>namen[s[k]];return g;};
 const klapp=(k,tippe,wort=offen)=>{g.soll=()=>b.ist[k]*E;g.tempo=60;g.tippe=tippe;g.ziehbar=true;g.ziehe=v=>b.set(k,klemm(v/E,0,1));g.status=()=>wort(s[k]);return g;};
 const knopf=(k,lo,hi,set,fmt)=>{const dreh=uhrsinn(x),V=()=>klemm((s[k]-lo)/(hi-lo),0,1);g.soll=()=>dreh>0?(x.von||0)+V()*spanne:(x.bis||0)-V()*spanne;g.ziehbar=g.drehknopf=true;g.schritt=d=>set(s[k]+d);g.tippe=()=>set(s[k]>=hi?lo:s[k]+(hi-lo)/7);g.ziehe=v=>{const f=(v-(x.von||0))/spanne;set(lo+(dreh>0?f:1-f)*(hi-lo));};g.status=()=>fmt(s[k]);return g;};
 const pedal=k=>{g.pedal=k;g.soll=()=>A[k]*E;g.tempo=40;g.druck=q=>{A.wunsch[k]=q?1:0;b.version++;};g.ziehbar=true;g.ziehe=v=>{A.wunsch[k]=klemm(v/E,0,1);};g.los=()=>{A.wunsch[k]=0;};g.status=()=>pc(A[k]);return g;};
 // Motoren von Sitz und Lehne: kurz tippen ein Stück, halten fährt weiter
 const motor=(k,wort,achse,plus,min,namen)=>{const o=vorz(e,achse)*plus;k+=lr;g.soll=()=>g.gedrueckt||b.kurz.has(K)?((g.gedrueckt||g.letzte||1)*o>0?(x.bis||x.von):(x.von||x.bis))||0:0;g.tempo=22;g.druckRichtung=()=>s[k]>.95?-1:s[k]<=min+.05&&s[k]<0?1:(g.letzte||1);g.halte=(r,dt)=>{g.letzte=r;b.set(k,klemm(s[k]+r*dt*.45,min,1));};g.tippe=()=>{const r=g.druckRichtung();g.letzte=r;b.kurz.set(K,.18);b.set(k,klemm(s[k]+r*.25,min,1));};g.status=()=>wort+' '+namen[s[k]>.05?2:s[k]<-.05?0:1];return g;};
 const lampe=(tippe,status)=>{g.lampe=true;g.tippe=tippe;g.status=status;return g;};
 const zeile=(t,ms=2)=>()=>b.sage(t,ms);
 // unbekannt: rastet oder läuft zwischen den Anschlägen, damit nichts tot ist
 function frei(){
  if(x.art==='fest'){g.leer=true;return g;}if(x.taster&&x.von<0&&x.bis>0)return wippe(()=>{if(g.wirkung)b.sage(g.wirkung);b.version++;},()=>'');if(x.taster)return taster(()=>{s.frei[K]=!s.frei[K];b.version++;if(g.wirkung)b.sage(g.wirkung);},()=>'');
  const R=(x.rast||[]).length>1?[...x.rast].sort((p,q)=>p-q):null;if(R&&s.frei[K]==null)s.frei[K]=naechste(R,0);if(/^regler/.test(id))g.drehknopf=true;
  g.soll=()=>s.frei[K]||0;g.tempo=7;g.tippe=()=>{s.frei[K]=R?R[(R.indexOf(naechste(R,s.frei[K]))+1)%R.length]:Math.abs((s.frei[K]||0)-E)<Math.abs(E)*.5?(x.von<0&&x.bis>0?(E>0?x.von:x.bis):0):E;b.version++;};
  g.ziehbar=true;g.ziehe=v=>{s.frei[K]=klemm(v,Math.min(x.von,x.bis),Math.max(x.von,x.bis));b.version++;};g.los=()=>{if(R)s.frei[K]=naechste(R,s.frei[K]);b.version++;};if(R&&R.length===2&&Math.abs(E)>20&&x.art==='drehen')g.status=()=>Math.abs(s.frei[K])>Math.abs(E)*.5?'offen':'zu';return g;}
 if(x.art==='fest'&&!/^(licht|leuchte|leselicht|innen|kenn|ambiente|einstieg|fussraum|kl_|led_|anzeige|display|monitor|nadel|zeiger|uhr)/.test(id)){g.leer=true;return g;}      // steht nur dabei: Schalterplatte, Zierleiste, Tankmulde
 if(x.mit&&!/^scheibe_tuer/.test(id)){g.leer=true;g.folgt=true;return g;}      // Gasfedern, Spurstangen: gehen von selbst mit
 // ----- Baugruppen
 if(e.gross){if(id==='tuer')return klapp('tuer_'+lr,T['tuer_'+lr]);if(id==='haube')return klapp('haube',T.haube);if(/^heck/.test(id))return klapp('heck',T.heck);if(/^lenkung/.test(id)||/^rad/.test(id)){g.fremd=/^rad/.test(id)?id:'lenkung';return g;}}
 if(/^sitz_?lehne|^lehne/.test(id)){const o=vorz(e,0)<0?1:-1,vorn=o>0?x.bis:x.von,m=Math.min(12,Math.abs(x.von)||12,Math.abs(x.bis)||12);g.soll=()=>b.ist['klapp_'+lr]*vorn+(1-b.ist['klapp_'+lr])*b.ist['lehne_'+lr]*o*m;g.tempo=60;return g;}
 if(/^sitz_hoehe/.test(id)){g.soll=()=>b.ist['hoehe_'+lr]*E;g.tempo=60;return g;}
 if(/^sitz(_|$)/.test(id)&&x.art==='schieben'&&!x.taster){const vor=x.a[0]<0?1:-1,W=f=>f>=0?(vor>0?x.bis:x.von)*f:(vor>0?x.von:x.bis)*-f;g.soll=()=>W(b.ist['sitz_'+lr])||0;g.tempo=60;g.tippe=()=>T.sitz(lr,s['sitz_'+lr]>.4?-1:s['sitz_'+lr]<-.4?0:1);g.status=()=>s['sitz_'+lr]>.05?'vorn':s['sitz_'+lr]<-.05?'hinten':'Mitte';return g;}
 if(/^navi/.test(id))return klapp('navi',T.navi);
 // ----- Lenkrad und Lenksäule
 if(id==='lenkrad'){g.fremd='lenkrad';g.ziehbar=true;g.status=()=>{if(s.lenkfrei)return'verstellbar';const w=Math.round(Math.abs(A.lenk*540));return w<4?'geradeaus':w+'° nach '+(A.lenk>0?'rechts':'links');};return g;}
 if(/^lenksaeule/.test(id)){const k=/laenge|abstand/.test(id)?'saeule_laenge':'saeule_hoehe',o=k==='saeule_laenge'?1:vorz({mitte:[2.13,.77,.385]},1,x);g.soll=()=>(s[k]*o>0?x.bis:-x.von)*s[k]*o;return g;}
 if(/lenksaeule/.test(id)){g.soll=()=>s.lenkfrei*E;g.tippe=T.saeule;g.ziehbar=true;g.ziehe=v=>{if((v/E>.5)!==!!s.lenkfrei)T.saeule();};g.status=()=>s.lenkfrei?'gelöst':'fest';return g;}
 if(/^schalthebel_quer/.test(id)){g.fremd='kulisse_quer';return g;}
 if(/schalthebel/.test(id)){g.fremd='schalthebel';g.ziehbar=true;g.status=()=>gangname(A.wunsch.gang);return g;}
 if(/hebel_fern/.test(id)){g.soll=()=>(b.fernzug||(s.lichthupe?1:0))*E;g.tempo=26;g.tippe=T.fern;g.status=()=>an(s.fern);return g;}
 if(/wischen_einmal/.test(id)){g.soll=()=>b.wischzug*E;g.tempo=26;g.tippe=T.wischen;return g;}
 if(/blinker/.test(id)&&/hebel/.test(id)){const o=vorz(e,1),R=x.rast?.length>2?x.rast:[x.von,0,x.bis],hi=Math.max(...R),lo=Math.min(...R),m=Math.max(Math.abs(hi),Math.abs(lo));let halb=false;      // hoch = rechts, runter = links; halb gezogen blinkt er nur, solange man ihn hält
  g.soll=()=>g.hand!=null?g.hand:s.blinker?(s.blinker*o>0?hi:lo):0;g.ziehbar=true;g.ziehe=v=>{g.hand=v;const n=Math.abs(v)<.3*m?0:Math.sign(v)*o;halb=n!==0&&Math.abs(v)<.8*m;if(n!==s.blinker)T.blinker(n);};g.los=()=>{g.hand=null;if(halb&&s.blinker)T.blinker(0);halb=false;};g.tippe=()=>T.blinker(s.blinker===0?-1:s.blinker===-1?1:0);
  g.quer={ziehe:f=>{b.fernzug=f;b.version++;},los:()=>{if(b.fernzug>.85)T.fern();b.fernzug=0;b.version++;}};g.status=()=>(s.blinker?'blinkt '+SEITE[s.blinker>0?'r':'l']:'aus')+(s.fern?', Fernlicht an':'');return g;}
 if(/lichthupe/.test(id)){g.soll=()=>s.lichthupe?E:0;g.druck=T.lichthupe;g.status=()=>an(s.lichthupe);return g;}
 if(/intervall/.test(id))return stufen('pause',6,n=>b.set('pause',n),['1','2','3','4','5','6'].map(q=>'Pause Stufe'+nb+q),x.rast?.length>=6?[...x.rast].sort((p,q)=>p-q):undefined);
 if(/wischer/.test(id)&&/hebel|schalter|regler/.test(id)){stufen('wischer',4,T.wischer,WISCHER);g.quer={ziehe:f=>{b.wischzug=f;},los:()=>{b.wischzug=0;}};return g;}
 if(/^wischer/.test(id)){g.fremd='wischer';g.tippe=T.wischen;g.status=()=>WISCHER[s.wischer];return g;}
 if(/wasch/.test(id)&&x.taster){g.soll=()=>g.gedrueckt||b.kurz.has(K)?E:0;g.tempo=30;g.druck=T.waschen;g.tippe=()=>{b.kurz.set(K,.3);T.waschen(true);T.waschen(false);};g.status=()=>s.waschen?'wäscht':'aus';return g;}
 if(/hupe/.test(id)){g.soll=()=>s.hupe?E:0;g.druck=T.hupe;g.tempo=30;g.status=()=>s.hupe?'gedrückt':'';return g;}
 // ----- Licht
 if(/^schalter_licht|^licht_?schalter/.test(id)){stufen('licht',3,T.licht,LICHT);g.rund=x.art==='drehen'&&Math.abs(E)>30;return g;}
 if(/hell|dimm/.test(id)&&/regler|rad/.test(id))return knopf('hell',.15,1,T.hell,pc);
 if(/^kl_/.test(id))return lampe(()=>{},()=>an(b.licht[id]));
 if(/^led_/.test(id))return lampe(/dsc/.test(id)?T.dsc:/daempf/.test(id)?T.daempfer:/park/.test(id)?T.park:/nebel/.test(id)?T.nebel:null,()=>an(b.licht[id]));
 if(/^licht_|leuchte|^kennzeichenlicht|^innenlicht|^leselicht|^ambiente/.test(id)&&!/^(taste|schalter)/.test(id)){
  if(/lese/.test(id)){if(x.taster)taster(T['lese_'+lr],()=>an(s['lese_'+lr]));return lampe(g.tippe||T['lese_'+lr],()=>an(s['lese_'+lr]));}
  if(/innen|einstieg|fussraum|ambiente|tuer/.test(id))return lampe(()=>T.innen(),()=>['aus','mit den Türen','an'][s.innen]);
  if(/blink/.test(id)){const q=lr==='l'?-1:1;return lampe(()=>T.blinker(s.blinker===q?0:q),()=>s.warn?'Warnblinker an':s.blinker===q?'blinkt':'aus');}
  if(/brems/.test(id))return lampe(zeile('Leuchtet, solange das Bremspedal getreten ist'),()=>A.bremse>.02?'an':'leuchtet beim Bremsen');
  if(/rueckfahr/.test(id))return lampe(zeile('Leuchtet, sobald der Rückwärtsgang eingelegt ist'),()=>A.z.gang===-1?'an':'leuchtet im Rückwärtsgang');
  if(/nebel/.test(id))return lampe(T.nebel,()=>an(s.nebel));if(/fern/.test(id))return lampe(T.fern,()=>an(s.fern));if(/abblend/.test(id))return lampe(()=>T.licht(s.licht===2?0:2),()=>an(s.licht===2));
  return lampe(()=>T.licht(s.licht?0:1),()=>LICHT[s.licht]);}
 // ----- Türen, Fenster, Klappen
 if(/^scheibe_tuer/.test(id)){klapp('fenster_'+lr,T['fenster_'+lr]);const m=x.mit?Math.max(...x.mit.k.map(q=>Math.abs(q[1]))):x.art==='schieben'?b.scheibe:Math.abs(E)*.04;g.soll=()=>Math.max(b.ist['fenster_'+lr],s['tuer_'+lr]>.01||b.ist['tuer_'+lr]>.004?Math.min(1,m/Math.abs(E||1)):0)*E;g.tempo=26;return g;}      // rahmenlose Tür: die Scheibe senkt sich beim Öffnen um wenige Millimeter
 if(/fenster/.test(id)){let q=lr;if(/rechts|beifahrer|_r$/.test(id))q='r';else if(/links|fahrer$|_l$/.test(id)&&e.seite!=='rechts')q='l';const runter=vorz(e,1)<0?1:-1,k='fenster_'+q;      // Tippen fährt ganz durch, Halten fährt, solange man hält
  g.soll=()=>{const r=g.gedrueckt||(b.kurz.has(K)?(s[k]>.5?1:-1):0);return r?(r*runter>0?x.bis:x.von)||E:0;};g.tempo=25;g.druckRichtung=()=>s[k]>.5?-1:1;g.halte=r=>{b.zuend(1);b.set(k,klemm(b.ist[k]+r*.04,0,1));};g.tippe=()=>{b.kurz.set(K,.25);T[k]();};g.status=()=>offen(s[k]);return g;}
 if(/tueroeffner|tuergriff|tuer_auf/.test(id)){taster(T['tuer_'+lr],()=>'Tür '+SEITE[lr]+' '+offen(s['tuer_'+lr]));g.tippe=()=>{T['tuer_'+lr]();b.kurz.set(K,.45);};g.tempo=16;return g;}
 if(/handschuh/.test(id))return/taste|knopf|oeffner/.test(id)?taster(T.handschuh,()=>offen(s.handschuh)):klapp('handschuh',T.handschuh);
 if(/tank/.test(id)&&!/nadel|anzeige/.test(id))return/taste|knopf|schalter/.test(id)?taster(T.tank,()=>offen(s.tank)):klapp('tank',T.tank);
 if(/kofferraum|heckklappe|heckdeckel/.test(id))return taster(T.heck,()=>offen(s.heck));if(/haube/.test(id))return taster(T.haube,()=>offen(s.haube));
 if(/verriegel|schloss|_zv$/.test(id)){taster(T.verriegeln,()=>s.zu?'verriegelt':'offen');if(x.von<0&&x.bis>0)g.soll=()=>b.kurz.has(K)||g.gedrueckt?(s.zu?x.bis:x.von):0;return g;}
 // ----- Spiegel, Sonnenblende
 if(/abblenden/.test(id)&&x.art!=='fest'){g.soll=()=>(Math.abs(s.innenspiegel)>.4?1:0)*E;g.tippe=T.innenspiegel;g.ziehbar=true;g.ziehe=v=>b.set('innenspiegel',v/E>.5?1:0);g.status=()=>s.innenspiegel?'abgeblendet':'normal';return g;}
 if(/anklapp|einklapp/.test(id))return taster(T.anklappen,()=>s.angeklappt?'angeklappt':'ausgeklappt');
 if(/^spiegelglas/.test(id)){g.fremd='spiegelglas';g.ziehbar=true;g.tippe=()=>{T.spiegelwahl(lr);b.sage('Spiegel '+SEITE[lr]+' gewählt, ziehen verstellt ihn');};g.status=()=>s.spiegelwahl===lr?'gewählt':'';return g;}
 if(/spiegel/.test(id)&&/wahl|links|rechts|_l$|_r$/.test(id)&&!/innen|quer|hoch/.test(id)&&!e.seite)return taster(()=>/rechts|_r$|links|_l$/.test(id)?T.spiegeltaste(/rechts|_r$/.test(id)?'r':'l'):T.spiegelwahl(),()=>'Spiegel '+SEITE[s.spiegelwahl]+' gewählt');
 if(/innenspiegel/.test(id)){const h=Math.abs(E)>4?E*.55:E,m=/drehen/.test(id)?'isx':/neigen/.test(id)?'isy':'';if(m){g.soll=()=>s[m]*E;g.tempo=30;return g;}g.soll=()=>s.innenspiegel*h;g.tempo=8;g.fremd=e.quer?'innenspiegel':'';g.tippe=T.innenspiegel;g.ziehbar=true;g.ziehe=v=>b.set('innenspiegel',klemm(v/h,-1,1));g.status=()=>Math.abs(s.innenspiegel)>.4?'abgeblendet':'normal';return g;}
 if(/spiegel_quer|joystick_quer/.test(id)){const q=b.stick??={};g.soll=()=>((/joy/.test(id)?q.jx:q.sx)||0)*wippsinn(x,[-.4,0,-1])*E;g.tempo=22;return g;}
 if(/schalter_spiegel|spiegel_?(hebel|knopf|taste|kreuz|hoch)|joystick/.test(id)){const joy=/joy/.test(id)&&!/spiegel/.test(id),q=b.stick??={},kx=joy?'jx':'sx',ky=joy?'jy':'sy',o=wippsinn(x,[0,1,0]);g.stick=true;g.stelle=(u,v)=>{q[kx]=u;q[ky]=v;};g.soll=()=>(e.quer?(q[ky]||0):(q[ky]||q[kx]||0))*o*Math.abs(E);g.tempo=22;
  if(joy){g.halte=()=>{};g.stoss=(u,v)=>{if(Math.abs(v)>=Math.abs(u))T.sender(v>0?1:-1);else T.seite(u>0?1:-1);};g.tippe=()=>T.sender(1);g.status=()=>'Speicher'+nb+s.sender;}
  else{g.halte=(r,dt)=>T.spiegel((q.sx||0)*dt*.6,(q.sy||0)*dt*.6);g.stoss=(u,v)=>T.spiegel(u*.12,v*.12);g.tippe=()=>g.stoss(0,1);g.status=()=>'Spiegel '+SEITE[s.spiegelwahl];}return g;}
 if(/sonnenblende/.test(id))return klapp('blende_'+lr,T['blende_'+lr],v=>v<.05?'hochgeklappt':v>.95?'heruntergeklappt':'halb');
 // ----- Sitzschalter
 if(/sitzheiz/.test(id)){if(x.rast?.length>2){const N=x.stellungen,w=N?['aus','niedrig','hoch'].map(t=>x.rast[N.indexOf(t)]??0):undefined;return stufen('sitzheiz_'+lr,3,n=>{if(n)b.zuend();b.set('sitzheiz_'+lr,n);},SITZHEIZ,w);}return taster(()=>T.sitzheiz(lr),()=>SITZHEIZ[s['sitzheiz_'+lr]]);}
 if(/taste_sitz_[0-9m](_|$)/.test(id)){const n=id[11];return taster(()=>T.speicher(n,lr),()=>n==='m'?(s.merken===lr?'wartet auf 1, 2 oder 3':''):s.speicher[lr+n]?'belegt':'leer');}
 if(/taste_lehne/.test(id))return taster(()=>T.klapp(lr),()=>s['klapp_'+lr]?'vorgeklappt':'aufrecht');if(/lehne/.test(id)&&!/arm/.test(id))return motor('lehne_','Lehne',0,-1,-1,['hinten','aufrecht','vorn']);
 if(/sitz/.test(id)&&!/lende|lordose/.test(id)){if(/hoehe|heben|hoch/.test(id))return motor('hoehe_','Sitz',1,1,0,['unten','unten','höher']);motor('sitz_','Sitz',0,-1,-1,['hinten','Mitte','vorn']);g.hoch=(r,dt)=>T.hoehe(lr,s['hoehe_'+lr]+r*dt*.45);return g;}
 // ----- Klima
 if(/^duese/.test(id)){const D=s.duese,menge=/menge/.test(id);g.soll=()=>{const q=D[id]||0;return menge?q*E:(q>0?x.bis:-x.von)*q||0;};g.ziehbar=true;g.ziehe=v=>{D[id]=menge?klemm(v/E,0,1):v>=0?(x.bis?v/x.bis:0):(x.von?-v/x.von:0);b.version++;};g.tippe=()=>{const q=D[id]||0;D[id]=menge?(q>.5?0:1):q>.4?-1:q<-.4?0:1;b.version++;};if(/_hoehe$/.test(id)){g.duese=id.replace(/hoehe$/,'seite');g.lenke=(u,v)=>{D[g.duese]=klemm(u,-1,1);D[id]=klemm(v,-1,1);b.version++;};g.stand=()=>[D[g.duese]||0,D[id]||0];}g.status=()=>menge?((D[id]||0)>.95?'geschlossen':(D[id]||0)>.05?pc(1-D[id])+' offen':'offen'):s.geblaese&&s.zuendung===2?'Luft strömt':'Gebläse aus';return g;}
 if(/regler_temp|temperatur/.test(id)&&!/nadel|anzeige/.test(id))return knopf('temp',16,28,T.temp,v=>v.toLocaleString('de-DE',{minimumFractionDigits:1})+nb+'°C');
 if(/regler_gebl|geblaese/.test(id)){if(x.taster)return taster(()=>T.geblaese((s.geblaese+1)%8),()=>'Stufe'+nb+s.geblaese);return knopf('geblaese',0,7,T.geblaese,v=>v?'Stufe'+nb+v:'aus');}
 // ----- Zündung, Pedale, Handbremse
 if(/start|zuendung|zuendschloss|schluessel/.test(id)&&!/starthilfe|sender|autostore/.test(id)){const st=()=>A.z.laeuft?'Motor läuft':A.anlassen>0?'Anlasser':['Zündung aus','Zubehör','Zündung an'][s.zuendung];taster(T.start,st);const S=x.stellungen&&x.rast?.length===4?[...x.rast].sort((p,q)=>p-q):null;      // Schlüssel: abgezogen, 0, I, II bündig; ganz hineindrücken startet
  if(S){g.soll=()=>g.hand!=null?g.hand:b.kurz.has(K)?(x.start||x.bis):s.schluessel?S[s.zuendung+1]:S[0];g.tempo=18;g.ziehbar=true;g.ziehe=v=>{g.hand=v;};g.los=()=>{if(g.hand==null)return;const n=S.indexOf(naechste(S,g.hand))-1;g.hand=null;if(n!==(s.schluessel?s.zuendung:-1))T.schluessel(n);};}return g;}
 if(/pedal_kuppl/.test(id))return pedal('kupplung');if(/pedal_brems/.test(id))return pedal('bremse');if(/pedal_gas|gaspedal/.test(id))return pedal('gas');
 if(/handbrems|feststell/.test(id)){const st=()=>A.wunsch.hand>.5?'angezogen':'gelöst';if(/knopf|taste/.test(id)){taster(()=>{if(A.wunsch.hand>.5)T.hand();else b.sage('Handbremse ist schon gelöst');},st);return g;}
  if(x.hinweis&&/unten/.test(x.hinweis)){g.soll=()=>g.hand!=null?g.hand:b.kurz.has(K)?E*(A.wunsch.hand>.5?1:.35):0;g.tempo=16;g.ziehbar=true;g.ziehe=v=>{g.hand=v;if(v/E>.7&&A.wunsch.hand<.5)T.hand();};g.los=()=>{const f=(g.hand||0)/E;g.hand=null;if(f>.12&&f<.5&&A.wunsch.hand>.5)T.hand();};g.tippe=()=>{T.hand();b.kurz.set(K,.5);};g.status=st;return g;}      // der Hebel legt sich nach dem Ziehen wieder ab
  g.soll=()=>A.hand*E;g.tempo=40;g.ziehbar=true;g.ziehe=v=>{A.wunsch.hand=klemm(v/E,0,1);b.version++;};g.los=()=>{A.wunsch.hand=A.wunsch.hand>.35?1:0;b.version++;};g.tippe=T.hand;g.status=st;return g;}
 // ----- Instrumente
 if(/^nadel|^zeiger|^uhr_/.test(id)){g.fremd='nadel';g.status=()=>b.messwert?.(id)||'';return g;}
 if(/^anzeige|^display|^monitor/.test(id)){g.anzeige=true;g.fremd='anzeige';g.tippe=/navi/.test(id)?T.navi:()=>T.seite(1);return g;}
 if(/^luefter|^kardan|^riemen/.test(id)){g.fremd='dreht';return g;}
 // ----- Ton, Telefon, Menü
 if(/lautst/.test(id)&&/regler|knopf/.test(id))return knopf('laut',0,30,T.laut,v=>s.ton?'Lautstärke '+v:'stumm');
 if(/regler_sound|klang/.test(id)&&!x.taster)return knopf('klang',0,10,v=>T.audio('klang','klang',Math.round(klemm(v,0,10))),v=>'Höhen '+(v>5?'+':'')+(Math.round(v)-5));
 const vor=()=>'Speicher'+nb+s.sender,laut=()=>'Lautstärke '+s.laut,tempo=()=>s.tempomat?s.tempomat+nb+'km/h':'aus';
 if(x.von<0&&x.bis>0&&x.taster){if(/volume|laut/.test(id))return wippe(o=>T.laut(s.laut+(o?1:-1)),laut);if(/quelle|titel/.test(id))return wippe(o=>T.sender(o?1:-1),vor);if(/tempomat_set/.test(id))return wippe(o=>T.tempo(o?1:-1),tempo);if(/tempomat/.test(id))return wippe(o=>{if(!o&&s.tempomat)T.tempomat();else if(o&&!s.tempomat)T.tempomat();},tempo);}
 for(const[re,tippe,status]of[
  [/warn/,T.warn,()=>s.warn?'blinkt':'aus'],[/nebel/,T.nebel,()=>an(s.nebel)],[/dsc|stabil/,()=>{if(s.dsc){b.set('dsc',0);b.sage('Fahrdynamikregelung an');}else{b.zuend();b.sage('Fahrdynamikregelung ist an. 2 Sekunden halten: Track, 4 Sekunden: aus',4);}},()=>DSC[s.dsc]],[/daempf|fahrwerk|sport/,T.daempfer,()=>s.daempfer?'Rennstrecke':'Straße'],[/park/,T.park,()=>an(s.park)],
  [/lese(licht|lampe|n)/,T['lese_'+lr],()=>an(s['lese_'+lr])],[/innenlicht|innenraumlicht/,()=>T.innen(),()=>['aus','mit den Türen','an'][s.innen]],[/umluft/,T.umluft,()=>an(s.umluft)],[/front|frost|max/,T.frontscheibe,()=>an(s.frontscheibe)],[/heckscheibe|heckheiz/,T.heckscheibe,()=>an(s.heckscheibe)],
  [/luft.*(gesicht|mitte)|gesicht/,()=>T.luft('gesicht'),()=>an(s.luft_gesicht)],[/luft.*fu|fuss/,()=>T.luft('fuss'),()=>an(s.luft_fuss)],[/luft.*(scheibe|oben)/,()=>T.luft('scheibe'),()=>an(s.luft_scheibe)],[/klima_?auto|_auto$|automatik/,T.klimaauto,()=>an(s.klimaauto)],[/_ac$|klima/,T.ac,()=>an(s.ac)],
  [/tempomat_(can|aus)/,()=>{if(s.tempomat)T.tempomat();else b.sage('Tempomat ist aus');},tempo],[/tempomat|cruise/,T.tempomat,tempo],
  [/_nav/,T.navi,()=>s.navi>.5?'offen':'zu'],[/telefon_aus/,()=>b.sage('Kein Anruf'),()=>''],[/telefon|phone/,()=>{b.zuend(1);b.sage('Kein Telefon gekoppelt');},()=>''],[/_tp$/,()=>{T.audio('tp','tp',!s.tp);},()=>'Verkehrsfunk '+an(s.tp)],
  [/lauter/,()=>T.laut(s.laut+1),laut],[/leiser/,()=>T.laut(s.laut-1),laut],[/stumm|audio/,T.ton,()=>an(s.ton)],[/amfm|mode$|quelle/,()=>T.audio('quelle','quelle',/amfm/.test(id)?(s.quelle===0?1:0):(s.quelle+1)%3),()=>QUELLE[s.quelle]],[/auswurf|eject/,()=>{b.zuend(1);b.sage('Keine CD eingelegt');},()=>''],
  [/_[0-9]$/,()=>{const n=+id.at(-1);if(n>=1&&n<=6)T.audio('sender','sender',n);else b.sage('Auf den Plätzen 1 bis 6 liegen die Sender');},()=>vor()],[/zurueck$|titel_l|sender_l/,()=>T.sender(-1),vor],[/scan|titel|sender|vor$|radio/,()=>T.sender(1),vor],[/_sound$/,()=>T.audio('klang','klang',5),()=>'Höhen '+(s.klang>5?'+':'')+(s.klang-5)],
  [/t1|t2/,()=>{b.set('trip',1-s.trip);b.sage('Tageskilometer T'+(s.trip+1));},()=>'T'+(s.trip+1)],[/read|lesen/,()=>{b.sage(b.hinweistext?.()||'Keine Meldungen');b.gelesen=true;},()=>''],[/back/,()=>{T.seite(-1);},()=>''],[/menu|modus|mode|enter|bordcomputer|trip|pfeil|ok$/,()=>T.seite(1),()=>['Tempo','Reichweite','Verbrauch','Kühlwasser'][s.seite]]
 ])if(re.test(id)&&(x.taster||/taste|knopf|schalter/.test(id))&&x.art!=='fest'){if(!x.taster&&(x.rast||[]).length>1){g.soll=()=>/^(an|verriegelt|Track|Rennstrecke|blinkt|Aus)$/.test(status())?E:0;g.tippe=tippe;g.status=status;return g;}taster(tippe,status);if(/dsc/.test(id))g.lang=t=>{const n=t>4?2:t>2?1:-1;if(n<0||n===s.dsc)return n>0;b.zuend();b.set('dsc',n);return true;};if(/t1|trip/.test(id))g.lang=t=>{if(t<1.5)return false;if(b.tkm[s.trip]){b.tkm[s.trip]=0;b.version++;b.sage('Tageskilometer T'+(s.trip+1)+' auf null');}return true;};return g;}
 return frei();
}
export const QUELLE=['Radio FM','Radio AM','CD'];
