// Gemeinsames Bedienfeld zum Fahrzustand (antrieb.js): Pedale, H-Schema, Start, Zeitlupe, Anzeigen. Bringt antrieb.css selbst mit.
// const feld=bedienfeld(el,{station:'getriebe'});  ...  feld.weg();
// Aktualisiert sich nach jedem antrieb.takt() von selbst. Handy quer: hängt sich links und rechts an den Bildrand, feld.frei(a) zieht diese Ränder von der freien Fläche ab.
import {antrieb,GANGNAME} from './antrieb-kern.js';
const nb='\u00a0',klemm=(x,a,b)=>x<a?a:x>b?b:x,zu=(i,z,s)=>i<z?Math.min(z,i+s):Math.max(z,i-s);
const QUER='(max-height:480px)',HOCH='(max-width:760px) and (min-height:481px)';
/** Voreinstellungen je Station; alles lässt sich in opt überschreiben */
export const STATION={
 motor:{pedale:['gas'],schaltung:false,gross:'gas',automatik:false,last:false,motorlast:1,thema:'motor',handy:'zuendungen',werte:['klappe','zuendungen','leistung']},
 kupplung:{pedale:['kupplung','gas'],schaltung:true,gross:'kupplung',zeiger2:true,handy:'welle',werte:['welle','schlupf','moment']},
 getriebe:{pedale:['kupplung','gas'],schaltung:true,zeiger2:true,handy:'eingang',werte:['gang','eingang','rad','radmoment']},
 antriebsstrang:{pedale:['kupplung','bremse','gas'],schaltung:true,zeiger2:true,handy:'eingang',werte:['gang','eingang','rad','radmoment']},
 pedale:{pedale:['kupplung','bremse','gas'],schaltung:false,handy:'klappe',werte:['welle','klappe','rad']},
 fahren:{pedale:['kupplung','bremse','gas'],schaltung:true,zeitlupe:false,last:false,schaltdauer:.8,handy:'tempo',werte:['gang','tempo','radmoment']}};
const NAME={kupplung:'Kupplung',bremse:'Bremse',gas:'Gas'},FELD={kupplung:'pedal',bremse:'bremse',gas:'gas'},TASTE={k:'kupplung',b:'bremse',g:'gas'},HALTWERT={kupplung:1,bremse:.5,gas:.4};
const zehner=n=>String(Math.round(n/10)*10),W=antrieb.werte;
const WERT={gang:['Gang',()=>W.gang<0?'R':W.gang||'N'],rad:['Hinterräder',()=>Math.round(Math.abs(W.nRad))+nb+'U/min'],tempo:['Tempo',()=>Math.round(Math.abs(W.kmh))+nb+'km/h'],
 radmoment:['Moment an den Rädern',()=>zehner(W.momentRad)+nb+'Nm'],moment:['Moment der Kupplung',()=>Math.round(W.momentMotor/5)*5+nb+'Nm'],welle:['Kupplungswelle',()=>zehner(Math.max(0,W.nEin))+nb+'U/min'],eingang:['Eingangswelle',()=>zehner(Math.abs(W.nEin))+nb+'U/min'],schlupf:['Schlupf',()=>zehner(Math.abs(W.schlupf)<12?0:Math.abs(W.schlupf))+nb+'U/min'],
 klappe:['Drosselklappen',()=>Math.round(W.klappe*100)+nb+'% offen'],zuendungen:['Zündungen',()=>Math.round(W.zuendungen)+' je'+nb+'Sekunde'],leistung:['Füllung',()=>Math.round((W.laeuft?.12+.88*W.fuellung:0)*100)+nb+'%']};
const el=(t,c,p,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;p?.append(e);return e;};
const knopf=(p,c,txt,fn,name)=>{const b=el('button',c,p,txt);b.type='button';if(name)b.setAttribute('aria-label',name);b.onclick=fn;return b;};
const attr=(e,k,v)=>{v=String(v);if(e.getAttribute(k)!==v)e.setAttribute(k,v);};

// ---------------------------------------------------------------- Zeichnungen
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="bf-alu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3d6d9"/><stop offset=".12" stop-color="#b3b7bb"/><stop offset=".5" stop-color="#8b9095"/><stop offset=".84" stop-color="#9fa4a9"/><stop offset="1" stop-color="#676c71"/></linearGradient>
<linearGradient id="bf-seite" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
<pattern id="bf-schliff" width="90" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5H90M0 2.2H90M0 3.6H90" stroke="#fff" stroke-opacity=".10" stroke-width=".5"/><path d="M0 1.3H90M0 4.4H90" stroke="#000" stroke-opacity=".10" stroke-width=".5"/></pattern>
<linearGradient id="bf-nut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090a0b"/><stop offset="1" stop-color="#2a2c2f"/></linearGradient>
<linearGradient id="bf-blech" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34373b"/><stop offset=".45" stop-color="#25272a"/><stop offset="1" stop-color="#1b1d1f"/></linearGradient>
<radialGradient id="bf-kugel" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#f2f3f4"/><stop offset=".22" stop-color="#b9bdc1"/><stop offset=".62" stop-color="#6c7176"/><stop offset="1" stop-color="#2c2f33"/></radialGradient>
<radialGradient id="bf-kappe" cx=".40" cy=".30" r=".9"><stop offset="0" stop-color="#5a5f65"/><stop offset=".6" stop-color="#2b2e32"/><stop offset="1" stop-color="#191b1d"/></radialGradient>
</defs></svg>`;
const nut=(x,y,b,h)=>`<rect x="${x}" y="${y+.9}" width="${b}" height="${h}" rx="${h/2}" fill="#fff" fill-opacity=".34"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h/2}" fill="url(#bf-nut)"/>`;
const platte=(d,b,h,nuten)=>`<svg viewBox="0 0 ${b} ${h}" aria-hidden="true"><path d="${d}" fill="#3b3e42" transform="translate(0 2.2)"/><path d="${d}" fill="url(#bf-alu)"/><path d="${d}" fill="url(#bf-schliff)"/><path d="${d}" fill="url(#bf-seite)"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width=".8"/>${nuten}</svg>`;
const BREIT='M11 2H61Q68 2 68.4 9L70 50Q70.2 58 62 58H10Q1.8 58 2 50L3.6 9Q4 2 11 2Z',LANG='M10 2H34Q40 2 40.3 8L42 94Q42 101 35 101H9Q2 101 2 94L3.7 8Q4 2 10 2Z';
const PLATTE={kupplung:platte(BREIT,72,61,nut(13,12.5,46,6.6)+nut(12.4,26.5,47.2,6.6)+nut(11.8,40.5,48.4,6.6)),gas:platte(LANG,44,104,[13,29.5,46,62.5,79].map((y,i)=>nut(9.5-i*.25,y,25+i*.5,6)).join(''))};PLATTE.bremse=PLATTE.kupplung;
function uhr(){
 let s='';const P=(r,a)=>{const w=(135+a*270)*Math.PI/180;return[(75+r*Math.cos(w)).toFixed(2),(75+r*Math.sin(w)).toFixed(2)];};
 for(let i=0;i<=16;i++){const a=i/16,g=i%2===0,[x,y]=P(64,a),[u,v]=P(g?56:59.5,a);s+=`<path d="M${x} ${y}L${u} ${v}" stroke="${i>=14?'#e8323b':'#f1f2f3'}" stroke-opacity="${g?.95:.45}" stroke-width="${g?1.7:1.1}"/>`;if(g){const[p,q]=P(45.5,a);s+=`<text class="bf-zif" x="${p}" y="${+q+4}">${i/2}</text>`;}}
 const[a,b]=P(68,.875),[c,d]=P(68,1);
 return `<svg class="bf-uhr" viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="73" fill="#0f1011" stroke="#ffffff1c"/><path d="M${a} ${b}A68 68 0 0 1 ${c} ${d}" fill="none" stroke="#d9141e" stroke-width="4"/>${s}<text class="bf-einh" x="75" y="136">U/min</text><text class="bf-dreh" x="75" y="123">0</text><g class="bf-zeiger2"><path d="M73.9 82L74.5 17.5H75.5L76.1 82Z" fill="#ffa733"/></g><g class="bf-zeiger"><path d="M73.2 86L74.3 15H75.7L76.8 86Z" fill="#f4f5f6"/></g><circle cx="75" cy="75" r="7.5" fill="#1d1f22" stroke="#ffffff30"/></svg>`;
}
// ---------------------------------------------------------------- Kulisse: Maße in Einheiten der Zeichnung
const GX=[26,71.3,116.7,162],GY=[42,74,106],SPUR={R:0,12:1,34:2,56:3},ORT={'-1':[0,1],0:[2,0],1:[1,1],2:[1,-1],3:[2,1],4:[2,-1],5:[3,1],6:[3,-1]};
const gangBei=(s,y)=>s===0?(y>0?-1:null):y>0?s*2-1:s*2;
const KULISSE=()=>{const spur=(f,b,o=0)=>`<path d="M${GX[0]} ${GY[1]+o}H${GX[3]}M${GX[0]} ${GY[1]+o}V${GY[0]+o}M${GX[1]} ${GY[0]+o}V${GY[2]+o}M${GX[2]} ${GY[0]+o}V${GY[2]+o}M${GX[3]} ${GY[0]+o}V${GY[2]+o}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`;
 let t='';for(const[g,[s,y]]of Object.entries(ORT))if(g!=='0')t+=`<text data-g="${g}" x="${GX[s]}" y="${y>0?19:139.5}">${g==='-1'?'R':g}</text>`;
 return `<svg viewBox="0 0 188 148" aria-hidden="true"><rect x=".5" y=".5" width="187" height="147" rx="12" fill="url(#bf-blech)" stroke="#ffffff20"/>${spur('#ffffff2e',17,1)}${spur('#060707',16.4)}${spur('#121314',9)}${t}<g class="bf-knauf"><ellipse cx="1.5" cy="6" rx="17" ry="15" fill="#000" fill-opacity=".45"/><circle r="16.5" fill="url(#bf-kugel)"/><circle r="12.4" fill="url(#bf-kappe)" stroke="#000" stroke-opacity=".5" stroke-width=".8"/><path d="M-6 -4.4V4.4M-2 -4.4V4.4M2 -4.4V4.4M6 0V-4.4M-6 0H6M-6 -4.4V0" stroke="#d9dcdf" stroke-opacity=".7" stroke-width="1" fill="none" stroke-linecap="round"/></g></svg>`;};

let blatt=null;
function stil(){return blatt??=new Promise(ok=>{const u=new URL('antrieb.css',import.meta.url).href;if([...document.styleSheets].some(s=>s.href===u))return ok();const l=el('link');l.rel='stylesheet';l.href=u;l.onload=l.onerror=()=>ok();document.head.append(l);});}
let zaehler=0;
export function bedienfeld(wirt,opt={}){
 const S=STATION[opt.station]||{},o={pedale:['kupplung','bremse','gas'],schaltung:true,start:true,zeitlupe:true,automatik:true,last:true,tasten:true,gross:null,motorlast:.3,schaltdauer:2,handy:'rad',werte:['gang','rad','radmoment'],satz:true,...S,...opt};
 const ruhe=matchMedia('(prefers-reduced-motion: reduce)'),quer=matchMedia(QUER),hoch=matchMedia(HOCH),nr=++zaehler,ab=new AbortController(),sig={signal:ab.signal},gehalten={kupplung:false,bremse:false,gas:false},P={};
 antrieb.motorlast=o.motorlast;antrieb.schaltdauer=o.schaltdauer;antrieb.thema=o.thema;if(!antrieb.ruhigeBewegung&&ruhe.matches&&antrieb.zeitlupe===1)antrieb.zeitlupe=.5;antrieb.ruhigeBewegung=ruhe.matches;
 const w=el('div','bf laedt');w.setAttribute('role','group');w.setAttribute('aria-label','Auto bedienen');w.dataset.station=opt.station||'frei';w.innerHTML=DEFS;stil().then(()=>{w.classList.remove('laedt');rand();});
 // Anzeige: Drehzahl, Werte, Start
 const anz=el('div','bf-anz',w);anz.insertAdjacentHTML('beforeend',uhr());const zeiger=anz.querySelector('.bf-zeiger'),zeiger2=anz.querySelector('.bf-zeiger2'),dz=anz.querySelector('.bf-dreh');zeiger2.style.display=o.zeiger2?'':'none';
 const band=el('div','bf-band',anz);el('span','',band,'Motor');const bz=el('b','',band,'0'+nb+'U/min'),bb=el('i','',band),bf=el('u','',bb);bb.append(el('s'));
 const wb=el('div','bf-werte',anz),werte=o.werte.map(k=>{const d=el('div','bf-wert bf-w-'+k+(k===o.handy?' handy':''),wb);el('span','',d,WERT[k][0]);return{b:el('b','',d),f:WERT[k][1],alt:null};});
 const startB=o.start?knopf(anz,'bf-start','Motor starten',()=>{antrieb.laeuft||antrieb.startet?antrieb.stopp():antrieb.start(!o.pedale.includes('kupplung'));zeig(true);}):null;
 const satz=el('p','bf-satz',w),laut=el('span','bf-laut',w);laut.setAttribute('role','status');satz.hidden=!o.satz;
 // ---------- Pedale
 /** Finger auf der Seite: ein Wisch scrollt, erst Halten oder ein fester Griff bedient. touch-action dazu in rollen.css */
 const griff=(e,fest)=>{let t=0,f=false;e.addEventListener('touchstart',ev=>{t=ev.timeStamp;f=fest(ev.touches[0]);},{...sig,passive:true});e.addEventListener('touchmove',ev=>{if(ev.cancelable&&(f||ev.timeStamp-t>200))ev.preventDefault();},{...sig,passive:false});};
 const setze=(art,v)=>{antrieb.eingabe[FELD[art]]=v;};
 const lasse=art=>{if(!gehalten[art])setze(art,0);};
 for(const art of o.pedale){
  const b=el('div','bf-ped bf-p-'+art+(o.gross===art?' gross':''),w),e=el('div','bf-mulde',b);e.tabIndex=0;for(const[k,v]of[['role','slider'],['aria-label',NAME[art]+(art==='gas'?'pedal':art==='bremse'?'pedal':'spedal')],['aria-orientation','vertical'],['aria-valuemin',0],['aria-valuemax',100],['aria-valuenow',0],['aria-valuetext','nicht getreten']])e.setAttribute(k,v);
  e.innerHTML=`<i class="bf-schatten"></i><i class="bf-hebel"></i><span class="bf-platte">${PLATTE[art]}</span><i class="bf-weg"><b></b>${art==='kupplung'?'<u></u>':''}</i>`;
  const fuss=el('div','bf-fuss',b),name=el('span','',fuss,NAME[art]);if(o.tasten)el('kbd','',fuss,NAME[art][0]);
  const fest=knopf(fuss,'bf-fest','',()=>{const an=!gehalten[art];gehalten[art]=an;setze(art,an?antrieb.eingabe[FELD[art]]||HALTWERT[art]:0);attr(fest,'aria-pressed',an);},NAME[art]+' feststellen');fest.title='Pedal bleibt stehen, wo Sie es loslassen';fest.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path class="bf-buegel" d="M6.5 9V6.6a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="4.5" y="9" width="11" height="7.5" rx="1.8" fill="currentColor"/></svg>';attr(fest,'aria-pressed',false);
  const q=P[art]={e,b,fest,p:-1,id:null,y0:0,soll:-1};
  const wo=ev=>{const r=e.getBoundingClientRect();if(art==='kupplung'){if(ev.clientY>q.y0)q.y0=ev.clientY;return klemm(1-(q.y0-ev.clientY)/Math.max(84,r.height*.8),0,1);}return klemm((ev.clientY-r.top-r.height*.10)/(r.height*.68),.06,1);};      // Kupplung: berühren = ganz treten, nach oben schieben = kommen lassen. Gas und Bremse: Stelle auf dem Weg
  e.addEventListener('pointerdown',ev=>{if(ev.button>0||q.id!==null)return;ev.preventDefault();e.focus({preventScroll:true});q.id=ev.pointerId;q.y0=ev.clientY;try{e.setPointerCapture(ev.pointerId);}catch{}setze(art,wo(ev));b.classList.add('zu');},sig);
  e.addEventListener('pointermove',ev=>{if(ev.pointerId===q.id)setze(art,wo(ev));},sig);
  const los=ev=>{if(ev.pointerId!==q.id)return;q.id=null;b.classList.remove('zu');lasse(art);};for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,los,sig);
  griff(e,()=>false);e.addEventListener('contextmenu',ev=>ev.preventDefault(),sig);
  e.addEventListener('keydown',ev=>{const a=antrieb.eingabe[FELD[art]],v={ArrowDown:a+.05,ArrowRight:a+.05,ArrowUp:a-.05,ArrowLeft:a-.05,PageDown:a+.25,PageUp:a-.25,Home:0,End:1}[ev.key];if(v===undefined)return;ev.preventDefault();ev.stopPropagation();const n=klemm(Math.round(v*100)/100,0,1);gehalten[art]=n>0;attr(fest,'aria-pressed',n>0);setze(art,n);},sig);
 }
 // ---------- Kulisse
 let gate=null,kn=null,txt=null,rad=null;const K={x:2,y:0,zug:null,nein:9,alt:''};
 if(o.schaltung){
  gate=el('div','bf-kulisse',w);gate.innerHTML=KULISSE();kn=gate.querySelector('.bf-knauf');txt=new Map([...gate.querySelectorAll('text')].map(t=>[+t.dataset.g,t]));
  rad=el('div','bf-gaenge',gate);rad.setAttribute('role','radiogroup');rad.setAttribute('aria-label','Gang wählen');K.b=new Map();
  for(const g of[-1,1,2,3,4,5,6,0]){const[s,y]=ORT[g],b=knopf(rad,'','',()=>antrieb.schalte(g),GANGNAME(g));b.setAttribute('role','radio');b.style.left=GX[s]/1.88+'%';b.style.top=GY[1-y]/1.48+'%';b.tabIndex=-1;K.b.set(g,b);}
  rad.addEventListener('keydown',ev=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[ev.key];if(!d)return;ev.preventDefault();ev.stopPropagation();const f=[...K.b].find(([,b])=>b===document.activeElement)?.[0]??0;let[s,y]=ORT[f];if(d[1])y=klemm(y+d[1],s?-1:0,1);else{s=klemm(s+d[0],0,3);if(!y&&s!==2)y=d[0]<0||f===0?1:1;if(!s)y=1;}const g=y?gangBei(s,y):0;const b=K.b.get(g);for(const x of K.b.values())x.tabIndex=x===b?0:-1;b.focus();},sig);
  const ort=ev=>{const r=gate.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*188,y=(ev.clientY-r.top)/r.height*148;K.tx=klemm((x-GX[0])/45.3,-.2,3.2);K.ty=klemm((GY[1]-y)/32,-1.35,1.35);};
  gate.addEventListener('pointerdown',ev=>{if(ev.button>0||K.zug)return;ev.preventDefault();try{gate.setPointerCapture(ev.pointerId);}catch{}ort(ev);K.zug={id:ev.pointerId,x:ev.clientX,y:ev.clientY,t:ev.timeStamp,weit:false,dx:K.x-K.tx,dy:K.y-K.ty,am:Math.hypot(K.x-K.tx,(K.y-K.ty)*.7)<.62,gesperrt:false};},sig);
  gate.addEventListener('pointermove',ev=>{const d=K.zug;if(!d||ev.pointerId!==d.id)return;if(!d.weit&&Math.hypot(ev.clientX-d.x,ev.clientY-d.y)>7)d.weit=d.am;if(!d.weit)return;ort(ev);const f=.86;d.dx*=f;d.dy*=f;K.tx+=d.dx;K.ty+=d.dy;ziehe();},sig);
  gate.addEventListener('pointerup',ev=>{const d=K.zug;if(!d||ev.pointerId!==d.id)return;K.zug=null;if(d.weit)return;ort(ev);const s=klemm(Math.round(K.tx),0,3),g=Math.abs(K.ty)<.42?0:gangBei(s,K.ty);if(g===null)return;if(!antrieb.schalte(g))K.nein=0;},sig);
  for(const n of['pointercancel','lostpointercapture'])gate.addEventListener(n,ev=>{if(K.zug?.id===ev.pointerId)K.zug=null;},sig);gate.addEventListener('contextmenu',ev=>ev.preventDefault(),sig);griff(gate,q=>{const r=kn.getBoundingClientRect();return Math.hypot(q.clientX-r.left-r.width/2,q.clientY-r.top-r.height/2)<30;});
 }
 function ziehe(){                                                        // Knauf folgt dem Finger nur entlang der Gassen
  const d=K.zug,tx=klemm(K.tx,0,3),ty=klemm(K.ty,-1,1),sp=Math.round(K.x),zs=Math.round(tx);
  if(!antrieb.frei){d.gesperrt=true;const s=ORT[antrieb.wunsch];K.x=s[0]+klemm(tx-s[0],-.10,.10);K.y=s[1]+klemm(ty-s[1],-.16,.16);if(!d.gesagt&&Math.abs(tx-s[0])+Math.abs(ty-s[1])>.5){d.gesagt=true;const z=Math.abs(ty)>.3&&gangBei(zs,ty)||0;antrieb.schalte(z===antrieb.wunsch?0:z);}return;}
  d.gesperrt=false;
  if(Math.abs(K.y)>.02&&zs!==sp){if(Math.abs(ty)<.62){K.y=0;K.x=tx;}else K.y=Math.sign(K.y)*Math.max(.25,Math.abs(K.y)*.8);}
  else if(Math.abs(ty)>.24&&Math.abs(tx-zs)<.42&&(zs>0||ty>0)){K.x=zs;K.y=ty;}
  else if(Math.abs(K.y)>.24&&zs===sp)K.y=ty;else{K.y=0;K.x=zs===0&&tx>.12?.35+tx*.65:tx;}      // Rückwärtsgang: Feder in der Gasse
  const s=Math.round(K.x),g=Math.abs(K.y)>.66?gangBei(s,K.y):Math.abs(K.y)<.42?0:null;
  if(g!==null&&g!==antrieb.wunsch&&!(g===0&&Math.abs(K.y)>.2)){if(!antrieb.schalte(g)){K.nein=0;K.zug=null;}}
 }
 // ---------- Zeitlupe, Automatik, Last
 const zeit=el('div','bf-zeit',w),mehr=knopf(anz,'bf-mehr','Mehr',()=>{const a=w.classList.toggle('offen');attr(mehr,'aria-expanded',a);});attr(mehr,'aria-expanded',false);zeit.id='bf-zeit-'+nr;mehr.setAttribute('aria-controls',zeit.id);
 let rg=null,ro=null,hb=null,sb=null,ab1=null,lb=null;
 if(o.zeitlupe){const l=el('label','bf-regler',zeit);el('span','',l,'Zeitlupe');ro=el('output','',l);rg=el('input','',l);rg.type='range';rg.min=0;rg.max=100;rg.step=1;rg.setAttribute('aria-label','Zeitlupe');rg.oninput=()=>{const v=+rg.value;antrieb.zeitlupe=v<3?0:(v/50)**1.7;if(v>=3&&antrieb.halt)antrieb.halt=false;};
  const t=el('div','bf-paar',zeit);hb=knopf(t,'','Standbild',()=>{antrieb.halt=!antrieb.halt;zeig(true);});hb.title='Drehung anhalten (Z)';sb=knopf(t,'','Einzelschritt',()=>antrieb.dreheUm(opt.station==='getriebe'?5:10));sb.title='Ein kleines Stück weiterdrehen (Punkt)';
  let uhrwerk=0;const halt=()=>clearInterval(uhrwerk);sb.addEventListener('pointerdown',()=>{halt();uhrwerk=setInterval(()=>antrieb.dreheUm(5),140);},sig);for(const n of['pointerup','pointerleave','pointercancel','blur'])sb.addEventListener(n,halt,sig);ab.signal.addEventListener('abort',halt);}
 if(o.automatik&&o.pedale.includes('kupplung')){ab1=knopf(zeit,'bf-schalter','Kupplung automatisch',()=>{antrieb.automatik=!antrieb.automatik;});ab1.setAttribute('role','switch');el('i','',ab1);}
 if(o.last){const g=el('div','bf-paar bf-last',zeit);g.setAttribute('role','group');g.setAttribute('aria-label','Last an den Hinterrädern');lb=[['pruefstand','Prüfstand','Räder drehen auf Rollen'],['strasse','Straße','Der Motor muss das ganze Auto bewegen']].map(([k,n,t])=>{const b=knopf(g,'',n,()=>{antrieb.last=k;});b.title=t;return[k,b];});}
 if(!zeit.children.length){zeit.hidden=true;mehr.hidden=true;}
 addEventListener('pointerdown',ev=>{if(w.classList.contains('offen')&&!zeit.contains(ev.target)&&ev.target!==mehr){w.classList.remove('offen');attr(mehr,'aria-expanded',false);}},sig);
 // ---------- Tasten
 const unten=new Set(),frei=ev=>!(ev.ctrlKey||ev.metaKey||ev.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName)&&ev.target.type!=='range'||ev.target?.isContentEditable);
 if(o.tasten){
  addEventListener('keydown',ev=>{if(!frei(ev)||!w.isConnected)return;const k=ev.key.toLowerCase(),art=TASTE[k];if(art&&P[art]){ev.preventDefault();if(ev.repeat)return;unten.add(art);setze(art,ev.shiftKey?.35:1);return;}
   if(ev.repeat&&k!=='.')return;if(gate&&/^[0-6r]$/.test(k)){if(!antrieb.schalte(k==='r'?-1:+k))K.nein=0;}else if(k==='m'&&startB)startB.click();else if(k==='z'&&hb)hb.click();else if(k==='.'&&sb)antrieb.dreheUm(5);else if(k==='escape'&&w.classList.contains('offen'))mehr.click();else return;ev.preventDefault();},sig);
  addEventListener('keyup',ev=>{const art=TASTE[ev.key.toLowerCase()];if(art&&unten.delete(art))lasse(art);},sig);}
 const alleLos=()=>{for(const a of unten)lasse(a);unten.clear();for(const a in P)if(P[a].id!==null){P[a].id=null;P[a].b.classList.remove('zu');lasse(a);}K.zug=null;};
 addEventListener('blur',alleLos,sig);document.addEventListener('visibilitychange',()=>{if(document.hidden){alleLos();for(const a in P){gehalten[a]=false;attr(P[a].fest,'aria-pressed',false);}}},sig);
 // ---------- Aufteilung: breit eine Reihe; Handy hoch zwei Reihen; Handy quer am linken und rechten Bildrand
 const hat=a=>o.pedale.includes(a),mitte=[...(gate?['kulisse']:[]),...o.pedale];
 {const z1=['anz',...mitte,...(zeit.hidden?[]:['zeit'])];w.style.setProperty('--breit',`"${z1.map(x=>x==='zeit'?x:'satz').join(' ')}" "${z1.join(' ')}"`);w.style.setProperty('--breitsp',z1.map(x=>x==='anz'?'auto':x==='kulisse'?'176px':x==='zeit'?'minmax(220px,300px)':o.gross===x?'116px':'98px').join(' '));
  const h=[...(hat('kupplung')?['kupplung']:[]),...(gate?['kulisse']:[]),...(hat('bremse')?['bremse']:[]),...(hat('gas')?['gas']:[])];const allein=h.length===1;w.classList.toggle('allein',allein);if(allein)h.unshift('anz');w.style.setProperty('--hoch',`"${h.map(()=>'satz').join(' ')}" ${allein?'':`"${h.map(()=>'anz').join(' ')}"`} "${h.join(' ')}"`);w.style.setProperty('--hochsp',h.map(x=>x==='kulisse'?'184px':allein?(x==='anz'?'minmax(0,1.75fr)':'minmax(0,1fr)'):o.gross===x?'minmax(0,1.35fr)':'minmax(0,1fr)').join(' '));
  const r=[...(hat('bremse')?['bremse']:[]),...(hat('gas')?['gas']:[])],links=hat('kupplung')?'kupplung':'anz',re=gate?(r.length>1?'kulisse kulisse':'kulisse kulisse'):(r.length>1?'. .':'. .');w.style.setProperty('--quer',`"anz . satz . ${re}" "${links} . satz . ${r.length>1?r.join(' '):'. '+(r[0]||'.')}"`);w.dataset.rechts=r.length;}
 function rand(){                                                         // Handy quer: Feld hängt im body, weil die Leiste selbst rollt
  if(ab.signal.aborted)return;const q=quer.matches,ziel=q?document.body:wirt;if(w.parentElement!==ziel){alleLos();ziel.append(w);}document.body.classList.toggle('bf-quer',q);w.classList.remove('offen');attr(mehr,'aria-expanded',false);
  if(q){const L=[anz,P.kupplung?.b],Rr=[gate,P.bremse?.b,P.gas?.b];let l=0,r=innerWidth;for(const e of L)if(e)l=Math.max(l,e.getBoundingClientRect().right);for(const e of Rr)if(e)r=Math.min(r,e.getBoundingClientRect().left);F.l=l;F.r=r;document.body.style.setProperty('--bf-l',l+'px');document.body.style.setProperty('--bf-r',innerWidth-r+'px');}else F.l=F.r=null;
 }
 const F={l:null,r:null};quer.addEventListener('change',rand,sig);addEventListener('resize',rand,sig);
 // ---------- laufend
 let uhrT=0,zAlt=-1,z2Alt=-1,sAlt='',mAlt='',nAlt='',gAlt=null;
 function zeig(sofort=false,dt=0){
  const a=(-135+Math.min(1,W.nMot/8000)*270),a2=(-135+Math.min(1,Math.max(0,W.nEin)/8000)*270);if(Math.abs(a-zAlt)>.15){zAlt=a;zeiger.setAttribute('transform',`rotate(${a.toFixed(1)} 75 75)`);bf.style.transform=`scaleX(${Math.min(1,W.nMot/8000).toFixed(3)})`;}
  if(o.zeiger2&&Math.abs(a2-z2Alt)>.15){z2Alt=a2;zeiger2.setAttribute('transform',`rotate(${a2.toFixed(1)} 75 75)`);}
  for(const art in P){const q=P[art],p=art==='kupplung'?antrieb.stellung.pedal:antrieb.fuss[art];if(Math.abs(p-q.p)>.002||p!==q.p&&(p===0||p===1)){q.p=p;q.b.style.setProperty('--p',p.toFixed(3));}}
  if(gate)knauf(dt);
  if((uhrT-=dt)>0&&!sofort)return;uhrT=.11;
  for(const art in P){const q=P[art],n=Math.round(q.p*100);if(n!==q.soll){q.soll=n;attr(q.e,'aria-valuenow',n);attr(q.e,'aria-valuetext',n<2?'nicht getreten':n>97?'ganz getreten':n+' Prozent getreten');}}
  const n=zehner(W.nMot);if(n!==nAlt){nAlt=n;dz.textContent=n;bz.textContent=n+nb+'U/min';}
  for(const x of werte){const t=String(x.f());if(t!==x.alt){x.alt=t;x.b.textContent=t;}}
  const m=antrieb.meldung,s=m||antrieb.vorgang;if(s!==sAlt){sAlt=s;satz.textContent=s;satz.classList.toggle('warn',!!m);}if(m!==mAlt){mAlt=m;if(m)laut.textContent=m;}
  if(startB){const an=antrieb.laeuft||antrieb.startet,t=antrieb.startet?'Anlasser dreht':an?'Abstellen':'Motor starten';if(startB.textContent!==t){startB.textContent=t;startB.classList.toggle('an',an);startB.title=(an?'Motor abstellen':'Motor starten')+' (M)';}}
  if(gate&&gAlt!==antrieb.gang+'/'+antrieb.wunsch){gAlt=antrieb.gang+'/'+antrieb.wunsch;for(const[g,t]of txt){t.classList.toggle('an',g===antrieb.gang);t.classList.toggle('will',g===antrieb.wunsch&&g!==antrieb.gang);}for(const[g,b]of K.b){attr(b,'aria-checked',g===antrieb.wunsch);b.tabIndex=g===antrieb.wunsch?0:-1;}if(antrieb.gang===antrieb.wunsch&&sofort!==1)laut.textContent=GANGNAME(antrieb.gang);}
  if(rg){const h=antrieb.halt,v=antrieb.zeitlupe;if(document.activeElement!==rg||h)rg.value=h?0:Math.min(100,50*v**(1/1.7));const t=h?'angehalten':W.nMot>20||W.nEin>20?Math.round(W.langsamer)+'-mal langsamer':'';if(ro.textContent!==t){ro.textContent=t;rg.setAttribute('aria-valuetext',t||'bereit');}attr(hb,'aria-pressed',h);}
  if(ab1)attr(ab1,'aria-checked',antrieb.automatik);if(lb)for(const[k,b]of lb)attr(b,'aria-pressed',antrieb.last===k);
 }
 function knauf(dt){
  if(!K.zug?.weit||K.zug.gesperrt&&!K.zug){}
  if(!K.zug?.weit){const m=antrieb.zustand.muffe,wu=antrieb.wunsch;let s,y;if(m.key!==null){s=SPUR[m.key];y=m.key==='R'?-m.weg:m.weg;}else{s=wu?ORT[wu][0]:2;y=0;}const v=ruhe.matches?99:dt||.016;if(Math.abs(K.x-s)>.03){if(Math.abs(K.y)>.02)K.y=zu(K.y,0,v*9);else{K.y=0;K.x=zu(K.x,s,v*7);}}else{K.x=s;K.y=zu(K.y,y,v*8);}}
  let dx=0;if(K.nein<.5){K.nein+=dt;if(!ruhe.matches)dx=Math.sin(K.nein*44)*3.4*Math.max(0,1-K.nein*2.4);}gate.classList.toggle('nein',K.nein<.5);
  const x=GX[0]+K.x*45.33+dx,y=GY[1]-K.y*32,t=`translate(${x.toFixed(1)} ${y.toFixed(1)})`;if(t!==K.alt){K.alt=t;kn.setAttribute('transform',t);}
 }
 const abZeigen=antrieb.zeigen(dt=>zeig(false,dt)),abHoer=antrieb.hoer((a,grund)=>{if(grund==='meldung'||grund==='motor'||grund==='einstellung'){uhrT=0;zeig(true);}});
 (quer.matches?document.body:wirt).append(w);{const s=ORT[antrieb.wunsch];K.x=s[0];K.y=s[1];}rand();zeig(1);
 return{element:w,aktualisiere:()=>zeig(true),
  /** zieht die Ränder am Handy im Querformat von der freien Fläche {l,t,r,b} ab */ frei(a){if(F.l!=null&&w.isConnected){a.l=Math.max(a.l,F.l);a.r=Math.min(a.r,F.r);}return a;},
  weg(){alleLos();for(const a in P){gehalten[a]=false;setze(a,0);}ab.abort();abZeigen();abHoer();w.remove();document.body.classList.remove('bf-quer');}};
}
