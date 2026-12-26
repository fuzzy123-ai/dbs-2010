// Abschnitt Bedienen: Tasten für Türen, Hauben, Licht, Wischer, Lenkung und Räder. Wirkt über den Bereich Fahren (fahren.js), der dabei im Hintergrund läuft.
// Fehlt er oder fehlen dem Modell die beweglichen Gruppen, bleiben die Tasten bedienbar, soweit funktion.js die Teile kennt.
import {$,calm} from './app.js';
import {kern,wake} from './viewer.js';
const el=(t,c,p,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;p?.append(e);return e;};
/** blick(az,el): Kamera weich in eine günstige Richtung drehen */
export function bedienen({blick,sage}){
 const box=$('tasten'),F=()=>window.dbs.fahren,ruf=(k,...a)=>F()?.bord.tu[k]?.(...a),s=k=>F()?.bord.s[k];let rollen=false,bremst=false;
 const L=[
  ['Tür links',()=>s('tuer_l')>.5,()=>ruf('tuer_l'),[-22,14]],['Tür rechts',()=>s('tuer_r')>.5,()=>ruf('tuer_r'),[202,14]],['Motorhaube',()=>s('haube')>.5,()=>ruf('haube'),[-52,24]],['Kofferraum',()=>s('heck')>.5,()=>ruf('heck'),[128,24]],
  ['Licht',()=>s('licht')>0,()=>ruf('licht',s('licht')?0:2),[-62,7]],['Wischer',()=>s('wischer')>0,()=>ruf('wischer',s('wischer')?0:2),[-66,20]],
  ['Blinker links',()=>s('blinker')<0,()=>ruf('blinker',s('blinker')<0?0:-1),[-42,10]],['Blinker rechts',()=>s('blinker')>0,()=>ruf('blinker',s('blinker')>0?0:1),[-128,10]],['Räder',()=>rollen,()=>rolle(!rollen),[-24,8]]];
 const B=L.map(([n,an,tu,az])=>{const b=el('button','',box,n);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{if(!F()){sage('Die Bedienung wird noch geladen.');return;}const vor=an();tu();if(!vor)blick(...az);neu();wake();};return[b,an];});
 const l=el('label','lenk',box);el('span','',l,'Lenkung');const r=el('input','',l);r.type='range';r.min=-100;r.max=100;r.step=1;r.value=0;r.oninput=()=>{const a=F()?.A,g=Math.round((a?.anschlag??1)*100);if(Math.abs(+r.value)>g)r.value=Math.sign(+r.value)*g;const v=+r.value;if(a)a.wunsch.lenk=Math.abs(v)<5?0:v/100;r.setAttribute('aria-valuetext',Math.abs(v)<5?'geradeaus':(v<0?'links ':'rechts ')+Math.abs(v)+' Prozent');wake();};r.ondblclick=()=>{r.value=0;r.oninput();};r.setAttribute('aria-valuetext','geradeaus');
 // Räder drehen: das Auto steht auf dem Prüfstand, der Motor treibt es im ersten Gang an
 function rolle(an){const f=F();if(!f)return;const A=f.A,w=A.wunsch;rollen=an;bremst=!an;if(an){A.auto=true;w.hand=0;w.bremse=0;if(!A.z.laeuft)f.bord.tu.start();}else{w.gas=0;w.bremse=1;w.gang=0;}}
 function rolltakt(){const f=F();if(!f)return;const A=f.A,w=A.wunsch;if(rollen){if(A.z.laeuft&&A.anlassen<=0){if(!w.gang)w.gang=1;w.gas=A.z.gang===1&&Math.abs(A.z.v)<3?.18:.05;}}else if(bremst&&A.anlassen<=0&&!w.gas&&Math.abs(A.z.v)<.05&&A.z.gang===0){if(A.z.laeuft)f.bord.tu.start();bremst=false;w.bremse=0;w.hand=1;}}
 function neu(){for(const[b,an]of B){const v=String(!!an());if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);}}
 const TEIL={'Tür links':0,'Tür rechts':1,'Außenspiegel links':0,'Außenspiegel rechts':1,'Seitenscheiben links':0,'Seitenscheiben rechts':1,'Türverkleidung links':0,'Türverkleidung rechts':1,'Motorhaube':2,'Heckdeckel':3,'Scheinwerfer links':4,'Scheinwerfer rechts':4,'Rückleuchte links':4,'Rückleuchte rechts':4,'Scheibenwischer':5,'Frontscheibe':5,'Felge vorn links':8,'Felge vorn rechts':8,'Felge hinten links':8,'Felge hinten rechts':8,'Reifen vorn links':8,'Reifen vorn rechts':8,'Reifen hinten links':8,'Reifen hinten rechts':8};
 let uhr=0;
 return{
  takt(dt){rolltakt();if((uhr-=dt)<=0){uhr=.15;neu();const t=F()?.bord.text||'';if($('auto-sagt').textContent!==t)$('auto-sagt').textContent=t;}},
  tipp(p){const i=p&&(TEIL[p.name+(p.side?' '+p.side:'')]??TEIL[p.name]);if(i==null)return false;L[i][2]();neu();wake();return true;},
  /** alles schließen und ausschalten; fertig() sagt, wann Türen und Hauben wirklich zu sind */
  zu(){const f=F();r.value=0;if(!f)return;const b=f.bord;for(const k of['tuer_l','tuer_r','haube','heck','fenster_l','fenster_r'])b.set(k,0);b.set('wischer',0);b.set('blinker',0);b.set('warn',false);b.tu.licht(0);f.A.wunsch.lenk=0;if(rollen)rolle(false);neu();},
  fertig(){const f=F();return!f||Math.max(f.bord.ist.tuer_l,f.bord.ist.tuer_r,f.bord.ist.haube,f.bord.ist.heck)<.004&&Math.abs(f.A.lenk)<.01;},
  offen(){const f=F();return!!f&&Math.max(f.bord.s.tuer_l,f.bord.s.tuer_r,f.bord.s.haube,f.bord.s.heck)>.5;},sperre(an){for(const[b]of B)b.disabled=an;r.disabled=an;}
 };
}
