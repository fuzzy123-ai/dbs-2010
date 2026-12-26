// Abschnitt Kraftweg: vom Kolben bis zur Straße. Das Bild macht kraftweg.js, hier stehen Weg beim Scrollen, Stationen, Zahlen und Steuerung. Schnittstelle: bereich-kern.js
// Beim Scrollen: ganzer Weg, dann die zehn Stationen, am Ende wieder das Ganze. pBei(i) = Stelle einer Station; an({gehe}) bekommt die Funktion, die dorthin scrollt.
import {modell,kopf,kamerafahrt,freieFlaeche,sichthoehe,kasten,stil,el,knopf,nb,antrieb,klemm,ruhig} from './bereich-kern.js';
import {GANGNAME} from './antrieb.js';
import {STUFEN,GANZ,satz,leistung,zahlen,VEREINFACHT} from './kraftweg-texte.js';
import {farbe,staerke} from './kraftweg-rechnung.js';
const A0=.07,E0=.95,N=STUFEN.length,pBei=(i,f=.5)=>i<0?0:A0+(i+f)*(E0-A0)/N,stufeBei=p=>p<A0||p>=E0?-1:Math.min(N-1,Math.floor((p-A0)/(E0-A0)*N));
const TON={kolben:'tKup',kurbel:'tKup',kupplung:'tEin',kardan:'tEin',getriebe:'tAus',achse:'tKorb',diff:'tKorb',wellen:'tL',rad:'tL',strasse:'tKorb'};
export async function start(kern){
 await stil();const{THREE}=kern,karte=el('section','ba ba-kraftweg');karte.setAttribute('aria-label','Der Kraftweg');
 let kw=null,an=false,p=0,wahl=-2,gehe=null,selbst=true,autoVor=true,gas=.4,holen=null,uhr=0;
 const K=kopf(karte,{titel:'Der Weg der Kraft',text:'',teile(){},waehle(){}});K.el.querySelector('.ba-wechsel').remove();const wert=el('p','ba-leistung',null,K.el);
 // ---------- Stationen: eine Zeile je Station mit Drehzahl und Drehmoment
 const L=el('ol','ba-stationen',null,karte);L.setAttribute('aria-label','Stationen vom Motor zur Straße');
 const Z=STUFEN.map((s,i)=>{const li=el('li','',null,L),b=knopf(li,'',()=>springe(wahl===i?-1:i));el('b','',s.name,b);const a=el('span','',null,b),c=el('span','',null,b);return{b,a,c,ta:'',tc:'',f:''};});
 L.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key],i=Z.findIndex(z=>z.b===document.activeElement);if(!d||i<0)return;e.preventDefault();Z[(i+d+N)%N].b.focus({preventScroll:true});});
 const lade=el('p','ba-lade','Der Kraftweg wird geladen',karte);lade.setAttribute('role','status');
 // ---------- Steuerung: An/Aus, Gang, Gas
 const S=el('div','ba-fahrt',null,karte);S.setAttribute('role','group');S.setAttribute('aria-label','Auto bedienen');
 const start1=knopf(S,'Motor starten',()=>{if(antrieb.laeuft||antrieb.startet){antrieb.stopp();selbst=false;}else los();neu();},{cls:'haupt'}),g=el('div','ba-gang',null,S);g.setAttribute('role','group');g.setAttribute('aria-label','Gang');
 const ab=knopf(g,'−',()=>antrieb.schalte(antrieb.wunsch-1),{name:'Gang herunter'}),wo=el('output','',null,g),auf=knopf(g,'+',()=>antrieb.schalte(antrieb.wunsch+1),{name:'Gang hoch'});
 const l=el('label','ba-gas',null,S);el('span','','Gas',l);const r=el('input','',null,l);r.type='range';r.min=0;r.max=100;r.value=gas*100;r.setAttribute('aria-label','Gas');r.oninput=()=>{gas=r.value/100;antrieb.eingabe.gas=gas;fuell();};const fuell=()=>r.style.setProperty('--p',r.value+'%');fuell();
 const los=()=>{antrieb.start(true);if(!antrieb.wunsch)antrieb.schalte(2);antrieb.eingabe.gas=gas;};
 function neu(){const t=antrieb.startet?'Anlasser dreht':antrieb.laeuft?'Abstellen':'Motor starten';if(start1.textContent!==t){start1.textContent=t;start1.classList.toggle('haupt',!antrieb.laeuft&&!antrieb.startet);}const w=antrieb.wunsch,n=w?(w<0?'Rückwärts':w+'. Gang'):'Leerlauf';if(wo.textContent!==n)wo.textContent=n;ab.disabled=w<=-1;auf.disabled=w>=6;}
 antrieb.hoer(neu);neu();
 const mehr=el('details','ba-legende',null,karte);el('summary','','Farben und Pfeile',mehr);const ld=el('div','',null,mehr);for(const[f,t]of[['linear-gradient(90deg,#ffb233,#ff731a,#e61713)','Kraft vom Motor: Bernstein wenig, Rot viel Drehmoment'],['linear-gradient(90deg,#6bc7ff,#3380ff,#3d45f2)','Motorbremse: Die Kraft läuft rückwärts'],['#cfe9f8','Helles Band: Bewegung, so schnell wie die Welle']]){el('i','',null,ld).style.background=f;el('span','',t,ld);}el('p','',VEREINFACHT,mehr);mehr.ontoggle=()=>passt();
 // ---------- Bild: kraftweg.js stellt keine Kamera, das macht die gemeinsame Fahrt
 const flaeche=()=>{const A=freieFlaeche(karte,null,sichthoehe);if(A.t<40&&A.l>200)A.l+=54;return A;},B=b=>kasten(THREE,[b[0],b[1],b[2]],[b[3],b[4],b[5]]);
 const KF=kamerafahrt(kern,{flaeche,rand:A=>{const s=(A.r-A.l)*.02;return{l:A.l+s,r:A.r-s,t:A.t+14,b:A.b-14};},sicht(h){const G={d:h?GANZ.dh:GANZ.d,pts:GANZ.pkt.map(q=>new THREE.Vector3(...q)),fov:h?34:26},R=[{...G,p:0},{...G,p:A0*.7}];STUFEN.forEach((s,i)=>{const q={d:h&&s.dh||s.d,pts:B(h&&s.boxh||s.box),fov:h?(s.fovh||34):(s.fov||26)};R.push({...q,p:pBei(i,.22)},{...q,p:pBei(i,.80)});});R.push({...G,p:.985},{...G,p:1});return R;}});
 const eigen=Object.create(kern,{area:{get:flaeche},free:{value:flaeche},glide:{value(){}},frei:{value(){}}});
 const hole=()=>holen??=(async()=>{lade.hidden=false;lade.textContent='Der Kraftweg wird geladen';try{const[m,motor,kraft]=await Promise.all([import('./kraftweg.js'),modell(kern,'motor'),modell(kern,'kraft')]);kw=await m.kraftweg(eigen,{motor:motor.scene||motor,kraft:kraft.scene||kraft});lade.hidden=true;if(an)zeigen();kern.wake();}
  catch(e){console.error(e);holen=null;lade.textContent='Der Kraftweg konnte nicht geladen werden. ';knopf(lade,'Erneut versuchen',hole);}})();
 /** Erster Eindruck: Motor läuft, Gang ist drin, Kupplung zu, etwas Gas. Der Vorlauf bis dahin wird gerechnet, ohne ihn zu zeigen. Bei ruhiger Bewegung steht das Bild dabei still */
 let standbild=false;
 function vorlauf(){if(!antrieb.wunsch)antrieb.schalte(2);antrieb.eingabe.pedal=antrieb.eingabe.bremse=0;antrieb.eingabe.gas=gas;const w=antrieb.werte,ist=()=>w.laeuft&&w.gang===antrieb.wunsch&&w.gang&&w.kupplung==='zu'&&Math.abs(w.schlupf)<8&&w.momentMotor>40;let k=0;for(let i=0;i<500&&k<10;i++){antrieb.takt(.05);k=ist()?k+1:0;}}
 function zeigen(){kw.an();kw.waehle(-1,true);wahl=-2;if(antrieb.laeuft||antrieb.startet||selbst){if(!antrieb.laeuft)los();vorlauf();if(ruhig&&!antrieb.halt){antrieb.halt=true;standbild=true;}}}
 function springe(i){const q=i<0?0:pBei(i);if(gehe)gehe(q);else setze(q);}
 const rgb=[0,0,0],css=(t,schub)=>{farbe(staerke(t),schub,rgb);return`rgb(${rgb.map(x=>Math.round(x*255)).join(' ')})`;};
 function schreibe(){
  const o=kw.kette,s=wahl<0?GANZ:STUFEN[wahl],t=s.titel||'Der Weg der Kraft',x=satz(s.id,o).replace(/(\d)-(mal|fach|Fache)/g,'$1\u2060-\u2060$2'),y=leistung(s.id,o);if(K.titel.textContent!==t)K.titel.textContent=t;if(K.text.textContent!==x)K.text.textContent=x;if(wert.textContent!==y)wert.textContent=y;
  Z.forEach((z,i)=>{const id=STUFEN[i].id,[a,c]=zahlen(id,o),f=o.tKup?css(o[TON[id]],o.tKup<0):'';if(z.ta!==a)z.a.textContent=z.ta=a;if(z.tc!==c)z.c.textContent=z.tc=c;if(z.f!==f){z.f=f;z.b.style.setProperty('--f',f||'#5a5f66');}});}
 function takt(dt,now){
  if(!an)return false;let b=antrieb.takt(dt,now);if(KF.stelle(p,dt,bereich.kamera))b=true;if(!kw)return b;
  const i=stufeBei(p);if(i!==wahl){wahl=i;kw.waehle(i,true);uhr=0;weglassen();Z.forEach((z,j)=>{z.b.classList.toggle('war',i>=0&&j<i);j===i?z.b.setAttribute('aria-current','step'):z.b.removeAttribute('aria-current');});if(L.scrollWidth>L.clientWidth+2){const q=i<0?0:Z[i].b.parentElement.offsetLeft-(L.clientWidth-Z[i].b.offsetWidth)/2;L.scrollTo({left:q,behavior:ruhig?'auto':'smooth'});}}
  if(kw.takt(dt,antrieb))b=true;if((uhr-=dt)<=0){uhr=.15;schreibe();}return b;}
 /** An den Getriebestationen verdecken Räder und Antriebswellen die Zahnräder: nur zeigen, was zur Station gehört */
 const OHNE={getriebe:/^(felge|reifen|welle)/,achse:/^(felge|reifen)/,diff:/^(felge|reifen)/};
 function weglassen(){const o=wahl>=0&&OHNE[STUFEN[wahl].id];kw.gruppe.traverse(x=>{const z=x.isMesh&&x.userData.zone;if(!z)return;if(/^welle/.test(z))x.visible=!(o&&o.test(z));else if(o&&o.test(z))x.visible=false;else if(/^(felge|reifen)/.test(z)&&!(wahl>=0&&STUFEN[wahl].ohne))x.visible=true;});}
 function setze(q){q=klemm(q);if(q===p)return;KF.daempfe(Math.exp(-Math.abs(q-p)*40));p=q;kern.wake();}
 function passt(){KF.neu();kern.wake();return true;}
 let steht='';new ResizeObserver(()=>{const m=[innerWidth,innerHeight,karte.offsetWidth,karte.offsetHeight].join();if(m!==steht){steht=m;passt();}}).observe(karte);addEventListener('resize',()=>{if(an)passt();});
 kern.haken.takt.push(takt);
 const bereich={karte,offen:.4,kamera:true,pBei,stufeBei,
  an(z={}){if(an)return;an=true;gehe=z?.gehe||null;if(z?.selbst===false)selbst=false;const w=z?.wirt;if(w&&karte.parentElement!==w)w.append(karte);else if(!karte.isConnected){karte.classList.add('allein');document.body.append(karte);}karte.hidden=false;if(z?.p!=null)p=klemm(z.p);
   autoVor=antrieb.automatik;antrieb.setze({last:'pruefstand',automatik:true,feinheit:33,motorlast:.3,thema:''});hole();if(kw)zeigen();passt();},
  aus(){if(!an)return;an=false;kw?.aus();antrieb.eingabe.gas=0;if(standbild){antrieb.halt=false;standbild=false;}antrieb.automatik=autoVor;KF.zurueck();if(karte.classList.contains('allein'))karte.hidden=true;kern.wake();},
  setze,hole,get bereit(){return!!kw;},get p(){return p;},get kw(){return kw;},zeigt:()=>'aus',passt,flaeche,aufnahme:KF.aufnahme,zieh:KF.zieh,zoome:KF.zoome,gleite:KF.gleite,
  tipp(ray){if(!kw)return false;const v=kw.wahl;kw.tipp(ray);const i=kw.wahl;if(i===v)return false;kw.waehle(v,true);springe(i);return true;},
  taste(e){if(e.key==='Escape'&&wahl>=0){springe(-1);return true;}return false;}};
 return bereich;
}
