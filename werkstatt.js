// Werkstatt: letzter Abschnitt der Seite (#schluss). Lack, Räder, Scheiben, Innenraum und Umbauteile wählen, das Auto frei drehen, im Vollbild rundum ansehen und auseinanderziehen.
// Getauscht und gefärbt wird in umbau.js (U), hier stehen Auswahl, Kamera, Merken und Teilen.
//   const W=werkstatt(kern,seite)   einmal nach dem Aufbau des Autos, setzt kern.umbau; Farben gelten sofort, Teile laden danach
//   W.takt(dt)  je Bild · W.da(an)  Abschnitt betreten oder verlassen · W.tipp(teil)  Antippen im Bild · W.vorfuehren() / W.abbrechen()
//   start(kern)  Bereich für das Vollbild („Frei ansehen“), siehe viewer.js
// Katalog (umbau/katalog.json), je Satz außer teile: name, text, stufe 1..6, bild ('bild.webp'), farben {lack:'#rrggbb',zweitlack,felge,felge2,sattel,licht,leder,naht}, art {lack:'metallic|perl|uni|matt|chrom',zweitlack,felge},
//   glas Zahl 0..1 oder {seite,vorn}, hoehe in m. Statt '#rrggbb' geht auch ['#rrggbb','matt'].
import {$,app,calm,reveal} from './app.js';
import {aufbau,LACKART,TOENUNG_SERIE,PLAETZE} from './umbau.js';
import {richtung,aufnahme,kasten,winkel} from './fahrt.js';
const klemm=(x,a=0,b=1)=>x<a?a:x>b?b:x,nb='\u00a0',SCHLUESSEL='dbs-werkstatt',EIGEN='dbs-werkstatt-eigen',WEICH={get ms(){return calm||app.sofort?0:420;}};      // Farben blenden weich über
const el=(t,c,p,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;p?.append(e);return e;};
const knopf=(p,txt,fn,c='',name='')=>{const b=el('button',c,p,txt);b.type='button';if(name)b.setAttribute('aria-label',name);if(fn)b.onclick=fn;return b;};
const druck=(b,an)=>{const v=String(!!an);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);};

// ---------- Farben. Erste Stelle ist immer die Serie
const LACKE=[['Dunkelgrau',null,'metallic'],['Silber','#a4a8ac','metallic'],['Reinweiß','#d9dad6','uni'],['Tiefschwarz','#08090b','uni'],['Nachtblau','#122544','metallic'],['Kobaltblau','#143f96','perl'],['Eisblau','#8299aa','metallic'],['Tannengrün','#0f3322','metallic'],['Salbeigrün','#76826c','uni'],['Signalrot','#a01210','uni'],['Weinrot','#4c0d18','perl'],['Kupferorange','#b8430c','perl'],['Sonnengelb','#d49a06','uni'],['Bronze','#7a634a','metallic'],['Sandbeige','#a99c82','uni']];
const LACKE2=[['Dunkelgrau',null,'metallic'],...LACKE.slice(1)],WIRKUNG=[['metallic','Metallic'],['perl','Perl'],['uni','Uni'],['matt','Matt'],['chrom','Chrom']];
const FELGEN=[['Silber',null,'metallic'],['Anthrazit','#4a4d52','metallic'],['Schwarz glänzend','#0b0c0e','uni'],['Schwarz matt','#17181a','matt'],['Bronze matt','#7d6344','matt'],['Gold','#b8924e','metallic'],['Weiß','#d2d3cf','uni']],FELGEN2=[['Dunkelgrau',null,'metallic'],['Silber','#b9bdc2','metallic'],...FELGEN.slice(1)];FELGEN2.splice(2,1);
const SATTEL=[['Schwarz',null],['Rot','#a01410'],['Gelb','#d09a08'],['Orange','#c04a0c'],['Blau','#1a4594'],['Grün','#2c6b3a'],['Silber','#8e9194']],LICHT=[['Eisblau',null],['Weiß','#f2f6ff'],['Warmweiß','#ffd9a0'],['Bernstein','#ff9a3c'],['Rot','#ff3b30'],['Grün','#5fe08a'],['Violett','#a98bff']];
const LEDER=[['Schwarz',null],['Dunkelbraun','#2f1c13'],['Cognac','#683615'],['Bordeaux','#3f0f16'],['Sand','#877353'],['Hellgrau','#777a7e'],['Nachtblau','#18243a']],NAHT=[['Hellgrau',null],['Schwarz','#141416'],['Rot','#a31a15'],['Gelb','#c99a14'],['Orange','#c4500f'],['Blau','#2a5bb0'],['Sand','#a68f6c']];

// ---------- Stand als kurzer Text: 1.l143f96p.g70.v10.h-20.strecke-019  (Farben, Tönung in Prozent, Höhe in mm, je Satz die Plätze als Ziffern zur Basis 36 in der Reihenfolge von PLAETZE)
const KURZ={l:'lack',z:'zweitlack',f:'felge',k:'felge2',s:'sattel',i:'licht',e:'leder',n:'naht'},ARTK={m:'metallic',p:'perl',u:'uni',t:'matt',c:'chrom'},LANG=Object.fromEntries(Object.entries(KURZ).map(([a,b])=>[b,a])),ARTL=Object.fromEntries(Object.entries(ARTK).map(([a,b])=>[b,a])),HEX=/^#[0-9a-f]{6}$/i;
export function kodiere(s){
 const t=['1'],S={};for(const w in s.farben||{})if(LANG[w]&&HEX.test(s.farben[w]))t.push(LANG[w]+s.farben[w].slice(1).toLowerCase()+(s.art?.[w]?ARTL[s.art[w]]||'':''));
 if(s.glas?.seite!=null)t.push('g'+Math.round(klemm(s.glas.seite)*100));if(s.glas?.vorn!=null)t.push('v'+Math.round(klemm(s.glas.vorn)*100));if(s.hoehe)t.push('h'+Math.round(s.hoehe*1000));
 for(const[p,x]of Object.entries(s.wahl||{})){const i=PLAETZE.findIndex(q=>q.id===p);if(i>=0&&x)S[x]=(S[x]||'')+i.toString(36);}for(const x in S)t.push(x+'-'+S[x]);return t.join('.');}
/** Gegenstück: alles Unbekannte wird übergangen; null, wenn es kein Stand ist */
export function lies(c){
 if(typeof c!=='string'||c.length>600)return null;const T=c.split('.');if(T.shift()!=='1')return null;const s={wahl:{},farben:{},art:{},glas:{seite:null,vorn:null},hoehe:0};
 for(const t of T){let m;if(m=/^([lzfksien])([0-9a-f]{6})([mputc])?$/.exec(t)){s.farben[KURZ[m[1]]]='#'+m[2];if(m[3])s.art[KURZ[m[1]]]=ARTK[m[3]];}
  else if(m=/^([gv])(\d{1,3})$/.exec(t))s.glas[m[1]==='g'?'seite':'vorn']=klemm(m[2]/100);else if(m=/^h(-?\d{1,3})$/.exec(t))s.hoehe=klemm(+m[1],-60,120)/1000;
  else if(m=/^([a-z][a-z0-9]{1,15})-([0-9a-z]{1,14})$/.exec(t))for(const z of m[2]){const p=PLAETZE[parseInt(z,36)];if(p)s.wahl[p.id]=m[1];}}
 return s;}
const lager={hole(k){try{return localStorage.getItem(k);}catch{return null;}},setze(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch{}}};

// ---------- Blick je Platz: Richtung in Grad (-90 von vorn, 0 linke Seite, 90 von hinten), Bauteile im Bild, Bildwinkel, Abstand
const BLICK={ganz:{az:-52,el:13},front:{az:-66,el:9,teile:['Frontschürze'],mal:1.12},haube:{az:-58,el:30,teile:['Motorhaube'],mal:1.12},scheinwerfer:{az:-58,el:10,teile:['Scheinwerfer'],seite:'links',plus:.24},radlauf:{az:-24,el:10,mal:.92},tueren:{az:-8,el:9,teile:['Tür'],seite:'links',mal:1.25},schweller:{az:-26,el:5,teile:['Seitenschweller'],seite:'links',mal:1.1},spiegel:{az:-52,el:12,teile:['Außenspiegel'],seite:'links',plus:.30},
 dach:{az:-40,el:27,teile:['Dach','Frontscheibe','Heckscheibe'],mal:1.1},fluegel:{az:128,el:20,teile:['Heckdeckel'],mal:1.35},heck:{az:112,el:9,teile:['Heckschürze'],mal:1.12},rueckleuchten:{az:62,el:12,teile:['Rückleuchte'],seite:'links',plus:.26},auspuff:{az:108,el:4,teile:['Heckdiffusor'],mal:1.0},felgen:{az:-16,el:6,teile:['Reifen vorn'],seite:'links',plus:.10},reifen:{az:-34,el:5,teile:['Reifen vorn'],seite:'links',plus:.12},bremsen:{az:-10,el:5,teile:['Reifen vorn'],seite:'links',plus:.03},
 hoehe:{az:-14,el:5,mal:.98},scheiben:{az:-42,el:21,mal:.97},innen:{az:17,el:32,kiste:[[1.95,.35,-.35],[3.05,1.12,.95]],fov:36,tuer:true},heckganz:{az:128,el:15}};

let W=null;
export function werkstatt(kern,seite){
 const U=kern.umbau=aufbau(kern),{state}=kern,F=()=>kern.funktion;U.sanft=()=>WEICH.ms>0;const SERIENLACK='#'+U.stoffe.get('paint').color.getHexString();      // vor der ersten Farbe gelesen
 let vorf=null,ansicht='',eigen=false,imAbschnitt=false,katalogDa=false,offen=null,uhr=0;
 // ---------- Gemerkter oder geteilter Stand: Farben sofort, vor dem ersten Bild
 const ausLink=/^#w=(.+)$/.exec(location.hash)?.[1],entziffere=t=>{try{return lies(decodeURIComponent(t));}catch{return null;}},geteilt=ausLink&&entziffere(ausLink),gemerkt=lies(lager.hole(SCHLUESSEL)||''),anfang=geteilt||gemerkt;
 if(anfang){U.faerbe(anfang);offen=Object.keys(anfang.wahl).length?anfang.wahl:null;}
 if(geteilt&&gemerkt&&kodiere(geteilt)!==kodiere(gemerkt))lager.setze(EIGEN,kodiere(gemerkt));if(ausLink)try{history.replaceState(history.state,'',geteilt?'#schluss':location.pathname+location.search);}catch{}
 const stand=()=>{const s=U.stand();s.wahl={...offen,...Object.fromEntries(U.fehlend),...s.wahl};return s;},speichere=()=>{clearTimeout(uhr);uhr=0;if(vorf)return;const c=kodiere(stand());lager.setze(SCHLUESSEL,c==='1'?null:c);},merke=()=>{clearTimeout(uhr);uhr=setTimeout(speichere,250);};
 // Wer die Seite verlässt, bevor die Uhr abläuft, verliert nichts
 const gehtWeg=()=>{if(uhr)speichere();};addEventListener('pagehide',gehtWeg);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')gehtWeg();});

 // ---------- Gerüst
 const tafel=$('ws-tafel'),mehr=$('ws-mehr'),gruppen=el('div','ws-gruppen',tafel),inhalt=el('div','ws-inhalt',tafel),meldung=el('div','ws-meldung',tafel),unten=el('div','ws-unten',$('ws-tafel').parentElement);
 gruppen.setAttribute('role','group');gruppen.setAttribute('aria-label','Was soll geändert werden?');meldung.setAttribute('role','status');meldung.hidden=true;
 const G={},auffrischen=[];let gruppe='',letzte='lack',W_bereit=false;
 const neueGruppe=(id,name)=>{const g=G[id]={id,felder:{},feld:'',el:el('div','ws-gruppe ws-'+id,inhalt)};g.el.hidden=true;g.el.setAttribute('role','group');g.el.setAttribute('aria-label',name);if(id!=='mehr')g.taste=knopf(gruppen,name,()=>oeffne(id,'',true));return g;};
 /** Unterpunkt einer Gruppe; bei mehreren steht darüber eine Reihe zum Umschalten */
 const neuesFeld=(g,id,name,blick)=>{if(!g.wahl){g.wahl=el('div','ws-wahl');g.wahl.setAttribute('role','group');g.wahl.setAttribute('aria-label',g.taste.textContent);g.el.prepend(g.wahl);}const f=el('div','ws-feld',g.el);f.setAttribute('role','group');f.setAttribute('aria-label',name);el('h3','ws-titel',f,name);const b=knopf(g.wahl,name,()=>zeigeFeld(g,id,true));g.felder[id]={f,b,blick,name};if(!g.feld)zeigeFeld(g,id);return f;};
 function zeigeFeld(g,id,gewollt=false){g.feld=id;for(const k in g.felder){const x=g.felder[k];x.f.classList.toggle('an',k===id);druck(x.b,k===id);}if(gewollt){reveal(g.felder[id].b);schau(blickVon(g));}neu();}
 const blickVon=g=>{const f=g.felder[g.feld];return f?typeof f.blick==='function'?f.blick():f.blick:g.blick;};
 function oeffne(id,feld='',gewollt=false){const g=G[id];if(!g||g.taste?.hidden)return;if(id!=='mehr')letzte=id;gruppe=id;for(const k in G){G[k].el.hidden=k!==id;if(G[k].taste)druck(G[k].taste,k===id);}druck(mehrB,id==='mehr');if(feld&&g.felder[feld]&&!g.felder[feld].b.hidden)zeigeFeld(g,feld);inhalt.scrollTop=0;if(gewollt&&id!=='mehr')schau(blickVon(g));neu();}
 let mUhr=0;function melde(text,taste='',fn=null,dauer=6000){clearTimeout(mUhr);delete meldung.dataset.art;meldung.replaceChildren();meldung.hidden=!text;if(!text)return;el('span','',meldung,text);if(taste)knopf(meldung,taste,()=>{melde('');fn();});if(dauer)mUhr=setTimeout(()=>melde(''),dauer);}
 const endeAngebot=()=>{if(meldung.dataset.art==='zurueck')melde('');},mitVorf=fn=>async(...a)=>{endeAngebot();if(vorf)await abbrechen();return fn(...a);};                // jede eigene Wahl beendet die Vorführung und das Angebot, den vorigen Schritt zurückzunehmen

 // ---------- Farbfelder
 function farbfelder(p,liste,was,name,mitArt=false){
  const box=el('div','ws-farben',p),B=[];box.setAttribute('role','group');box.setAttribute('aria-label',name);
  const setze=mitVorf((wert,art)=>{const w=was();U.farbe(w,wert,art,WEICH);});
  const zeichne=()=>{box.replaceChildren();B.length=0;for(const[n,c,art]of liste()){const b=knopf(box,'',()=>{const w=was();setze(c,mitArt&&c&&artFest[w]||art);if(!c)artFest[w]=null;},'ws-farbe',n);b.title=n;b.style.setProperty('--c',c||GRUNDTON[was()]);B.push([b,c]);}
   const l=el('label','ws-farbe eigen',box);l.title='Eigene Farbe';l.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';const i=el('input','',l);i.type='color';i.setAttribute('aria-label','Eigene Farbe, '+name);i.oninput=()=>{const w=was();endeAngebot();if(vorf){abbrechen().then(()=>U.farbe(w,i.value,U.ART[w]));return;}U.farbe(w,i.value,artFest[w]||(w in U.ART?U.farben[w]?U.ART[w]:'metallic':undefined));};B.eigen=[l,i];};
  zeichne();let alt='';
  const f=()=>{const w=was(),v=U.farben[w]&&U.farben[w]!==GRUNDTON[w]?U.farben[w]:null;if(alt!==w){alt=w;zeichne();}let da=false;for(const[b,c]of B){const an=(c||null)===v;da||=an;druck(b,an);}const[l,i]=B.eigen;l.classList.toggle('an',!da);const c=da?'':v;if(!da)l.style.setProperty('--c',v);else l.style.removeProperty('--c');const x=v||GRUNDTON[w];if(document.activeElement!==i&&i.value!==x)i.value=x;};
  auffrischen.push(f);return box;}
 const GRUNDTON={lack:SERIENLACK,zweitlack:'#4b4e54',felge:'#b9bdc2',felge2:'#17181a',sattel:'#191a1c',licht:'#8fe6ff',leder:'#17161a',naht:'#a5a8ab'},artFest={},hat=n=>{for(const p in U.platz)if(!U.platz[p].aus&&U.platz[p].knoten.some(k=>k.netze.some(m=>m.userData.mat.name===n)))return true;return false;};
 /** Umschalter zwischen zwei Farben, nur sichtbar, wenn ein Umbauteil die zweite benutzt */
 function doppel(p,a,b,stoff){let w=a[0];const r=el('div','ws-wahl ws-doppel',p);r.setAttribute('role','group');r.setAttribute('aria-label','Welche Fläche?');const B=[a,b].map(([k,n])=>[knopf(r,n,()=>{w=k;neu();}),k]);auffrischen.push(()=>{const h=hat(stoff);if(r.hidden===h)r.hidden=!h;if(!h)w=a[0];for(const[x,k]of B)druck(x,k===w);});return()=>w;}
 const farbname=(liste,was)=>{const w=was(),v=U.farben[w]||null;return liste().find(([,c])=>(c||null)===v)?.[0]||'Eigene Farbe';};

 // ---------- Auswahl eines Platzes: Serie oder ein Teil je Satz
 const waehle=mitVorf(async(p,s)=>{if(ansicht!==p&&BLICK[p])schau(p);try{await U.setze(p,s);if(!U.fehlend.size&&meldung.dataset.art==='laden')melde('');}catch(e){fehler();}});
 function fehler(){const L=[...U.fehlend];if(!L.length)return;melde(L.length>1?'Einige Teile konnten nicht geladen werden.':'Das Teil konnte nicht geladen werden.','Erneut versuchen',()=>{const w=Object.fromEntries(L);U.mehrere(w).then(ok=>ok||fehler());},0);meldung.dataset.art='laden';}
 function auswahl(p,platzVon){
  const box=el('div','ws-teile',p),text=el('p','ws-text',p);box.setAttribute('role','group');let alt='',B=[];
  auffrischen.push(()=>{const id=platzVon(),S=U.katalog.saetze.filter(s=>U.teilVon(id,s.id)),k=id+S.length;if(k!==alt){alt=k;box.replaceChildren();box.setAttribute('aria-label',PLAETZE.find(q=>q.id===id)?.name||'');B=[['','Serie','wie gebaut'],...S.map(s=>[s.id,U.teilVon(id,s.id).name,s.name])].map(([s,a,b])=>{const t=knopf(box,'',()=>waehle(id,s),'ws-teil');el('b','',t,a);el('span','',t,b);t.title=a;return[t,s];});box.hidden=!S.length;}
   const z=U.platz[id];if(!z)return;for(const[t,s]of B){const an=z.wunsch===s,l=an&&z.satz!==s;druck(t,an);t.classList.toggle('laedt',l);l?t.setAttribute('aria-busy','true'):t.removeAttribute('aria-busy');t.disabled=z.aus;}
   const wer=z.aus&&PLAETZE.map(q=>U.platz[q.id]).find(q=>q.teil?.ohne?.includes(id))?.teil,tx=z.aus?`„${wer?.name||'Ein anderes Teil'}“ kommt ohne ${PLAETZE.find(q=>q.id===id).name} aus.`:z.wunsch?U.teilVon(id,z.wunsch)?.text||'':S.length?'Das Serienteil, so wie das Auto gebaut ist.':'';if(text.textContent!==tx)text.textContent=tx;});}
 const PLATZWORT=()=>PLAETZE.filter(p=>U.katalog.saetze.some(s=>U.teilVon(p.id,s.id)));

 // ---------- Lack
 {const g=neueGruppe('lack','Lack');g.blick='ganz';const was=doppel(g.el,['lack','Wagenlack'],['zweitlack','Zweitlack'],'paint2'),liste=()=>was()==='lack'?LACKE:LACKE2;farbfelder(g.el,liste,was,'Lackfarbe',true);
  const n=el('p','ws-name',g.el),r=el('div','ws-wirkung',g.el);r.setAttribute('role','group');r.setAttribute('aria-label','Wirkung des Lacks');
  const B=WIRKUNG.map(([k,t])=>[knopf(r,t,mitVorf(()=>{const w=was();artFest[w]=k;U.farbe(w,U.farben[w]||GRUNDTON[w],k,WEICH);})),k]);
  auffrischen.push(()=>{const w=was(),v=U.farben[w],a=v?U.ART[w]:'metallic';for(const[b,k]of B)druck(b,k===a);const t=(v===GRUNDTON[w]?liste()[0][0]:farbname(liste,was))+', '+WIRKUNG.find(q=>q[0]===a)[1].toLowerCase();if(n.textContent!==t)n.textContent=t;});}
 // ---------- Räder
 {const g=neueGruppe('raeder','Räder'),a=neuesFeld(g,'felgen','Felgen','felgen');auswahl(a,()=>'felgen');const was=doppel(a,['felge','Felge'],['felge2','Zweitfarbe'],'rim2'),L=()=>was()==='felge'?FELGEN:FELGEN2;farbfelder(a,L,was,'Felgenfarbe');const n=el('p','ws-name',a);auffrischen.push(()=>{const t=farbname(L,was);if(n.textContent!==t)n.textContent=t;});
  const b=neuesFeld(g,'reifen','Reifen','reifen');auswahl(b,()=>'reifen');auffrischen.push(()=>{const da=U.katalog.saetze.some(s=>U.teilVon('reifen',s.id));if(g.felder.reifen.b.hidden===da){g.felder.reifen.b.hidden=!da;if(!da&&g.feld==='reifen')zeigeFeld(g,'felgen');}});
  const c=neuesFeld(g,'bremsen','Bremsen','bremsen');farbfelder(c,()=>SATTEL,()=>'sattel','Farbe der Bremssättel');const m=el('p','ws-name',c);auffrischen.push(()=>{const t='Bremssättel '+farbname(()=>SATTEL,()=>'sattel').toLowerCase();if(m.textContent!==t)m.textContent=t;});
  const h=neuesFeld(g,'hoehe','Höhe','hoehe');const hr=regler(h,'Höhe des Aufbaus',-40,80,5,()=>Math.round(U.hoeheEcht*1000),v=>U.hoehe(v/1000),v=>v?(v>0?'+':'−')+Math.abs(v)+nb+'mm':'wie ab Werk',0);const ht=el('p','ws-text',h);
  // so weit, wie kein Reifen streift (U.grenzen, gemessener Freigang)
  auffrischen.push(()=>{const{min,max}=U.grenzen();let a=Math.max(-40,Math.ceil(min*200-.01)*5),b=Math.min(80,Math.floor(max*200+.01)*5);if(b<=a)a=b=Math.round(U.hoeheEcht*1000);      // kein ganzer Schritt Spielraum
   const t=a===b?'Mit diesen Teilen bleibt nur diese Höhe.':'Hebt oder senkt den Aufbau, die Räder bleiben stehen.'+(a>-40||b<80?' Der Bereich endet, wo mit diesen Teilen ein Reifen streifen würde.':'');hr.bereich(a,b);if(ht.textContent!==t)ht.textContent=t;});}
 function regler(p,name,von,bis,schritt,hole,setze,wort,serie){const l=el('label','ws-regler',p),k=el('span','',l,name),o=el('output','',l),r=el('input','',l);r.type='range';r.min=von;r.max=bis;r.step=schritt;
  r.oninput=()=>{endeAngebot();let v=+r.value;if(Math.abs(v-serie)<=(bis-von)*.015&&serie>=von&&serie<=bis)v=serie;if(vorf)abbrechen().then(()=>setze(v));else setze(v);};r.ondblclick=()=>{r.value=serie;r.oninput();};
  auffrischen.push(()=>{const v=hole();if(document.activeElement!==r||Math.abs(+r.value-v)>(bis-von)*.02)r.value=v;const t=wort(v);if(o.textContent!==t){o.textContent=t;r.setAttribute('aria-valuetext',t);}r.style.setProperty('--w',bis>von?Math.min(1,Math.max(0,(v-von)/(bis-von))):0);});l.bereich=(a,b)=>{if(a===von&&b===bis)return;von=a;bis=b;r.min=a;r.max=b;r.disabled=a===b;r.value=hole();r.style.setProperty('--w',b>a?Math.min(1,Math.max(0,(hole()-a)/(b-a))):0);};return l;}
 // ---------- Scheiben
 {const g=neueGruppe('scheiben','Scheiben');g.blick='scheiben';const S=Math.round(TOENUNG_SERIE*100),w=v=>v===S?'wie ab Werk':v<12?'klar':v<S?'heller':v<62?'getönt':v<88?'stark getönt':'fast schwarz',lies_=k=>Math.round((U.glas[k]??TOENUNG_SERIE)*100),s=v=>v===S?null:v/100;
  regler(g.el,'Seiten und Heck',0,100,1,()=>lies_('seite'),v=>U.toenung(s(v),U.glas.vorn),w,S);regler(g.el,'Frontscheibe',0,100,1,()=>lies_('vorn'),v=>U.toenung(U.glas.seite,s(v)),w,S);
  const b=knopf(g.el,'Wie ab Werk',mitVorf(()=>U.toenung(null,null,WEICH)),'ws-klein');auffrischen.push(()=>{b.disabled=U.glas.seite==null&&U.glas.vorn==null;});}
 // ---------- Innenraum
 {const g=neueGruppe('innen','Innen');g.blick='innen';for(const[k,t,L]of[['leder','Leder',LEDER],['naht','Naht',NAHT]]){const z=el('div','ws-zeile',g.el);el('span','',z,t);const o=el('span','ws-wert',z);auffrischen.push(()=>{const x=farbname(()=>L,()=>k);if(o.textContent!==x)o.textContent=x;});farbfelder(g.el,()=>L,()=>k,t==='Leder'?'Farbe des Leders':'Farbe der Nähte');}}
 // ---------- Umbau
 let mitFarben=true,platzwahl='front';
 {const g=neueGruppe('umbau','Umbau'),a=neuesFeld(g,'saetze','Ganze Sätze','ganz'),box=el('div','ws-saetze',a);box.setAttribute('role','group');box.setAttribute('aria-label','Ganze Sätze, von leicht bis Science-Fiction');let B=[],alt=-1;
  const satztext=el('p','ws-text',a),l=el('label','ws-haken',a),h=el('input','',l);h.type='checkbox';h.checked=true;h.onchange=()=>{mitFarben=h.checked;};el('span','',l,'Farben und Höhe des Satzes mitnehmen');
  auffrischen.push(()=>{const S=U.katalog.saetze;if(alt!==S.length){alt=S.length;box.replaceChildren();const max=Math.max(1,...S.map(s=>s.stufe));B=S.map(s=>{const b=knopf(box,'',()=>satzWaehlen(s.id),'ws-satz');b.title=s.text;b.setAttribute('aria-label',`${s.name}, Stufe ${s.stufe} von ${max}. ${s.text}`);const i=el('i','ws-bild',b),V=vorschlag(s);i.style.setProperty('--a',V.farben.lack||GRUNDTON.lack);i.style.setProperty('--b',V.farben.zweitlack||V.farben.felge||GRUNDTON.felge2);if(typeof s.bild==='string'&&/^[\w.-]+$/.test(s.bild)){const m=el('img','',i);m.alt='';m.loading='lazy';m.decoding='async';m.onerror=()=>m.remove();m.src=new URL(`umbau/${s.id}/${s.bild}`,import.meta.url).href;}
     const z=el('span','ws-satzname',b);el('b','',z,s.name);const st=el('span','ws-stufe',z);st.setAttribute('aria-hidden','true');for(let q=1;q<=max;q++)el('u',q<=s.stufe?'an':'',st);return[b,s];});}
   for(const[b,s]of B){const da=PLAETZE.every(p=>U.platz[p.id].wunsch===(U.teilVon(p.id,s.id)?s.id:'')),l=da&&PLAETZE.some(p=>U.platz[p.id].wunsch===s.id&&U.platz[p.id].satz!==s.id);druck(b,da);b.classList.toggle('laedt',l);l?b.setAttribute('aria-busy','true'):b.removeAttribute('aria-busy');}
   const s=B.find(([b])=>b.getAttribute('aria-pressed')==='true')?.[1],tx=s?s.text:'Ein Tipp setzt alle Teile eines Satzes ein. Danach lässt sich jedes Teil einzeln tauschen.';if(satztext.textContent!==tx)satztext.textContent=tx;});
  const t=neuesFeld(g,'teile','Einzelne Teile',()=>platzwahl),r=el('div','leiste wahl',t),pf=d=>`<svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,vor=knopf(r,'',()=>schritt(-1),'','Vorheriger Platz'),s=el('select','',r),nach=knopf(r,'',()=>schritt(1),'','Nächster Platz');vor.innerHTML=pf('M8 1.5L2 8l6 6.5');nach.innerHTML=pf('M2 1.5L8 8l-6 6.5');s.setAttribute('aria-label','Platz am Auto');s.onchange=()=>nimmPlatz(s.value);
  const schritt=d=>{const L=PLATZWORT().map(p=>p.id),i=L.indexOf(platzwahl);if(L.length)nimmPlatz(L[(i+d+L.length)%L.length]);};auswahl(t,()=>platzwahl);let n=-1;
  auffrischen.push(()=>{const L=PLATZWORT();if(L.length!==n){n=L.length;s.replaceChildren();for(const p of L){const o=el('option','',s,p.name);o.value=p.id;}if(!L.some(p=>p.id===platzwahl)&&L.length)platzwahl=L[0].id;g.taste.hidden=!L.length;if(!L.length&&gruppe==='umbau')oeffne('lack');}if(s.value!==platzwahl)s.value=platzwahl;});
  // Hinweise zur Verträglichkeit (U.hinweise, Beiwerte dazu/hoeheMax/hoeheMin im Katalog): kurze Zeile unter der Rollfläche, immer sichtbar
  const hz=el('p','ws-hinweis');hz.setAttribute('role','status');inhalt.after(hz);auffrischen.push(()=>{const L=gruppe==='umbau'?U.hinweise():[],t=L.length?L[0].text+(L.length>1?` Und ${L.length-1===1?'ein weiterer Hinweis':L.length-1+' weitere Hinweise'}.`:''):'';if(hz.textContent!==t)hz.textContent=t;});
  const f=neuesFeld(g,'licht','Lichtfarbe','ganz');farbfelder(f,()=>LICHT,()=>'licht','Farbe der Lichtleisten');const nn=el('p','ws-name',f);auffrischen.push(()=>{const da=hat('neon'),b=g.felder.licht.b,x=farbname(()=>LICHT,()=>'licht');if(nn.textContent!==x)nn.textContent=x;if(b.hidden===da){b.hidden=!da;f.classList.toggle('weg',!da);if(!da&&g.feld==='licht')zeigeFeld(g,'saetze');}});}
 function nimmPlatz(p){platzwahl=p;schau(p);neu();}
 /** Vorschlag eines Satzes in einheitlicher Form */
 function vorschlag(s){const o={farben:{},art:{},glas:{seite:null,vorn:null},hoehe:0};for(const w of Object.values(KURZ)){let v=s.farben?.[w];if(v&&typeof v==='object'){const a=Array.isArray(v)?v[1]:v.art;v=Array.isArray(v)?v[0]:v.farbe;if(LACKART[a])o.art[w]=a;}if(HEX.test(v||''))o.farben[w]=v.toLowerCase();if(LACKART[s.art?.[w]])o.art[w]=s.art[w];}
  const g=s.glas;if(typeof g==='number')o.glas.seite=klemm(g);else if(g&&typeof g==='object'){for(const k of['seite','vorn'])if(typeof g[k]==='number')o.glas[k]=klemm(g[k]);}if(typeof s.hoehe==='number')o.hoehe=klemm(s.hoehe,-.06,.12);return o;}
 /** ganzer Satz; Leder und Naht bleiben, wenn der Satz dazu nichts vorschlägt */
 function ganzerSatz(id,farben=true){const s=U.satz(id);if(!s)return Promise.resolve(false);if(farben){const v=vorschlag(s),vor=U.stand();for(const w of['leder','naht'])if(!v.farben[w]&&U.farben[w])v.farben[w]=U.farben[w];return Promise.all([U.ganz(id),(async()=>{const w=PLAETZE.map(p=>U.teilVon(p.id,id)&&U.hole(id,p.id).catch(()=>{}));await Promise.race([Promise.all(w),new Promise(k=>setTimeout(k,2500))]);if(!PLAETZE.some(p=>U.platz[p.id].wunsch===id))return;
   for(const w of Object.values(KURZ))if(U.farben[w]!==vor.farben[w]||U.ART[w]!==vor.art[w]){v.farben[w]=U.farben[w];v.art[w]=U.ART[w];}for(const k of['seite','vorn'])if(U.glas[k]!==vor.glas[k])v.glas[k]=U.glas[k];if(U.lage.y!==vor.hoehe)v.hoehe=U.lage.y;      // was während des Ladens von Hand gewählt wurde, gilt
   U.faerbe(v,WEICH);})()]).then(([a])=>a);}return U.ganz(id);}
 const satzWaehlen=mitVorf(async id=>{if(BLICK[ansicht]?.teile||ansicht==='innen')schau('ganz');for(const w in artFest)artFest[w]=null;const ok=await ganzerSatz(id,mitFarben);if(!ok&&U.fehlend.size)fehler();});
 // ---------- Mehr: Zurück, Teilen, Hinweise
 {const g=neueGruppe('mehr','Mehr');g.el.append(mehr);const r=mehr.querySelector('.leiste'),t=knopf(null,'Link kopieren',teilen);t.id='ws-link';r.prepend(t);const z=el('input','ws-linktext');z.readOnly=true;z.hidden=true;z.setAttribute('aria-label','Link zu diesem Stand');r.after(z);
  async function teilen(){const u=location.origin+location.pathname+location.search+'#w='+kodiere(stand());try{await navigator.clipboard.writeText(u);z.hidden=true;melde('Der Link zu diesem Stand ist kopiert.');}catch{z.hidden=false;z.value=u;z.focus();z.select();melde('Link markiert, jetzt kopieren.');}}W_link=()=>location.origin+location.pathname+'#w='+kodiere(stand());}
 // ---------- Untere Reihe
 const freiB=knopf(unten,'Frei ansehen',()=>seite.tiefAn('werkstatt',{},freiB),'haupt'),serieB=knopf(unten,'Auf Serie',mitVorf(()=>{const alt=stand();offen=null;for(const w in artFest)artFest[w]=null;U.serienmaessig(WEICH);zurueckholen('Wieder wie ab Werk.',alt);}),'','Auf Serie zurück'),mischB=knopf(unten,'Mischen',mitVorf(mischen),'','Zufällig mischen'),mehrB=knopf(unten,'Mehr',()=>gruppe==='mehr'?oeffne(letzte):oeffne('mehr'));
 unten.setAttribute('role','group');unten.setAttribute('aria-label','Werkstatt');mehrB.setAttribute('aria-pressed','false');
 const zurueckholen=(text,alt)=>(melde(text,'Rückgängig',()=>lade(alt,WEICH).then(ok=>ok||fehler()),60000),meldung.dataset.art='zurueck');
 /** ganzen Stand anwenden; ohne Katalog nur die Farben, die Teile folgen, sobald er da ist */
 const lade=(s,o)=>{if(katalogDa||U.katalog.saetze.length){offen=null;return U.lade(s,o);}offen=Object.keys(s.wahl||{}).length?s.wahl:null;U.faerbe(s,o);return Promise.resolve(true);};
 function mischen(){const alt=stand(),z=L=>L[Math.floor(Math.random()*L.length)],w={};for(const p of PLAETZE){const S=U.katalog.saetze.filter(s=>U.teilVon(p.id,s.id)).map(s=>s.id);w[p.id]=S.length&&Math.random()<.78?z(S):'';}offen=null;for(const k in artFest)artFest[k]=null;
  const l=z(LACKE.slice(1)),q=z(LACKE.slice(1)),f=z(FELGEN),b=z(SATTEL),g=[null,.55,.7,.85][Math.floor(Math.random()*4)];schauGanz();lade({wahl:w,farben:{lack:l[1],zweitlack:q[1],felge:f[1],sattel:b[1],leder:U.farben.leder,naht:U.farben.naht},art:{lack:l[2],zweitlack:q[2],felge:f[2]},glas:{seite:g,vorn:null},hoehe:0},WEICH).then(ok=>ok?zurueckholen('Neu gemischt.',alt):fehler());}
 const schauGanz=()=>{if(BLICK[ansicht]?.teile||ansicht==='innen')schau('ganz');};

 // ---------- Kamera: zum gewählten Platz, auf der Seite über seite.blick, im Vollbild über kern.glide. Wer selbst dreht, hält die Fahrt an
 const klapp={ist:{tuer:0,haube:0,heck:0},soll:{tuer:0,haube:0,heck:0}},VOLL=k=>{const g=F()?.gruppen.get(k==='heck'?'heckdeckel':k);return g?.bis||0;};
 const punkte=b=>{if(b.kiste)return kasten(...b.kiste);if(!b.teile)return null;const L=[];for(const p of kern.parts)if(b.teile.includes(p.name)&&(!b.seite||p.side===b.seite)&&p.box){const a=p.box.min.toArray(),c=p.box.max.toArray(),d=b.plus||0,u=p.ul;for(let i=0;i<3;i++){const v=u?u.getComponent(i):0;a[i]+=v-d;c[i]+=v+d;}L.push(...kasten(a,c));}return L.length?L:null;};
 const linse=(b,A)=>b.fov||(b.teile?klemm(27*innerHeight/Math.max(160,A.b-A.t),24,40):kern.lens());
 function schau(n){const b=BLICK[n]||(n?.az!=null?n:null);if(!b||vorf&&n!=='ganz'&&n!=='heckganz')return;ansicht=n;eigen=false;klapp.soll.tuer=b.tuer||app.tief&&tuerAn?1:0;if(app.tief==='werkstatt'){fliege(b.az,b.el,b);return;}
  if(app.tief)return;seite.blick(()=>{const A=seite.flaeche(),q=punkte(b);return aufnahme(b.az,b.el,linse(b,A),A,{pts:q,mal:b.mal||1,rand:q?.03:.035});});}
 const LD={az:0,el:0,b:null};
 function fliege(az,el,b={},ms=950){LD.az=az;LD.el=el;LD.b=b;const A=kern.free(),d=richtung(az,el),f=linse(b,A),q=state.t>.02?null:punkte(b),g=kern.pose(d,f,0,A,q,{rand:.03});kern.glide({t:g.t,p:d.multiplyScalar(g.d*(q||!b.mal?b.mal||1:b.mal)).add(g.t)},f,calm?1:ms);}

 // ---------- Vollbild: dieselbe Auswahl als Karte, unten eine Leiste mit Türen, Hauben, Licht und Auseinanderziehen
 const VERDECKT=new Set(['V12-Motor','Motorraumverkleidung','Behälter und Leitungen','Ansauganlage','Domstrebe','Kofferraumwanne','Torque Tube mit Kardanwelle','Kraftstofftank']);
 let tuerAn=false,lichtAn=false,feld=null,stelle=null,merkA='',kontrolle=null,platzhalter=null;const Fa=()=>window.dbs?.fahren;
 const wach=()=>kern.wake(),zuOffen=()=>klapp.ist.haube>.003||klapp.ist.heck>.003||klapp.soll.haube||klapp.soll.heck,unter=()=>app.tief==='werkstatt'&&kern.look().normalize().y<.10;
 function leiste(){
  feld=[];const a=el('div','ws-dock',$('feld'));a.setAttribute('role','group');a.setAttribute('aria-label','Ansicht');const T=(t,fn,an,n='')=>{const b=knopf(a,t,()=>{fn();neu();wach();},'',n);if(an)feld.push(()=>druck(b,an()));return b;};
  T('Auswahl',()=>{const k=$('karte');k.hidden=!k.hidden;kern.settle();},()=>!$('karte').hidden,'Auswahl ein- und ausblenden');T('Türen',()=>{tuerAn=!tuerAn;klapp.soll.tuer=tuerAn?1:0;auf(tuerAn,-50,18,1.24);},()=>tuerAn);T('Motorhaube',()=>{klapp.soll.haube=1-klapp.soll.haube;auf(klapp.soll.haube,-54,25,1.12);},()=>klapp.soll.haube);T('Kofferraum',()=>{klapp.soll.heck=1-klapp.soll.heck;auf(klapp.soll.heck,128,25,1.12);},()=>klapp.soll.heck);
  T('Licht',()=>{lichtAn=!lichtAn;licht();},()=>lichtAn);T('Von unten',()=>{if(ansicht==='unten')ganz();else{ansicht='unten';eigen=false;fliege(-38,-32,{mal:1.02});}},()=>ansicht==='unten'&&!eigen);T('Ganzes Auto',ganz);
  const l=el('label','ws-zieh',$('feld'));el('span','',l,'Auseinanderziehen');const r=stelle=el('input','',l);r.type='range';r.min=0;r.max=1;r.step=.005;r.value=0;r.oninput=()=>{const v=+r.value<.012?0:+r.value;if(v>0){tuerAn=false;for(const k in klapp.soll)klapp.soll[k]=0;}setzeT(v);neu();};}
 const ganz=()=>{ansicht='ganz';eigen=false;fliege(BLICK.ganz.az,BLICK.ganz.el);};
 const zusammen=()=>{if(state.t>0){stelle.value=0;setzeT(0);}};
 /** etwas geht auf: das Auto rückt zusammen und die Kamera so weit zurück, dass Tür oder Haube ins Bild passt. Wer selbst gedreht hat, behält seinen Blick */
 const auf=(an,az,e,mal)=>{if(!an)return;zusammen();if(eigen)return;ansicht='ganz';if(tuerAn)mal=Math.max(mal,1.24);fliege(az,e,{mal});};
 function setzeT(v){const alt=state.t>0;kern.setT(v);stelle.style.setProperty('--w',v);stelle.setAttribute('aria-valuetext',v?Math.round(v*100)+' Prozent':'zusammengebaut');if(alt!==v>0)kern.apply();if(!eigen){if(BLICK[ansicht]?.teile||ansicht==='innen')ansicht='ganz';const[az,e]=kern.fliegt?[LD.az,LD.el]:winkel(kern.look().toArray());fliege(az,e,ansicht==='unten'?{mal:1.02}:{},200);}}
 function licht(){const f=Fa();if(!f){if(lichtAn)seite.hole('fahren').then(()=>{if(lichtAn)licht();}).catch(()=>{lichtAn=false;melde('Das Licht konnte nicht geladen werden.');neu();});return;}const L=f.bord.licht;for(const k of['abblend','stand','rueck'])L[k]=lichtAn?1:0;wach();}
 let lichtLaeuft=false;
 const bereich={
  get karte(){return $('karte');},vonUnten:true,get offen(){return Math.max(klapp.ist.tuer,klapp.ist.haube,klapp.ist.heck)*.45||(unter()?.62*klemm((.10-kern.look().normalize().y)/.35):0);},get schatten(){return app.tief==='werkstatt'?(kern.camera.position.y<.03?0:1)*(1-klemm(state.t*2.2)):1;},
  zeigt:p=>state.t===0&&!zuOffen()&&VERDECKT.has(p.name)&&!unter()?'aus':'normal',
  an(){const k=$('karte');platzhalter??=document.createComment('ws');tafel.replaceWith(platzhalter);k.replaceChildren(tafel);k.classList.add('ws-karte');k.setAttribute('aria-live','off');k.hidden=matchMedia('(max-width:760px),(max-height:480px)').matches;if(gruppe==='mehr')oeffne(letzte);
   const c=kern.controls;kontrolle={enablePan:c.enablePan,minDistance:c.minDistance,maxDistance:c.maxDistance,maxPolarAngle:c.maxPolarAngle};Object.assign(c,{enabled:true,enablePan:true,screenSpacePanning:true,minDistance:.35,maxDistance:16,maxPolarAngle:Math.PI-.02});c.addEventListener('start',selbst);
   if(stelle){stelle.value=0;}kern.setT(0);tuerAn=ansicht==='innen';eigen=false;neu();requestAnimationFrame(()=>{if(app.tief==='werkstatt')schau(BLICK[ansicht]?ansicht:'ganz');});},
  aus(){const k=$('karte'),c=kern.controls;platzhalter.replaceWith(tafel);k.classList.remove('ws-karte');k.setAttribute('aria-live','polite');k.replaceChildren();Object.assign(c,kontrolle);c.removeEventListener('start',selbst);tuerAn=false;for(const n in klapp.soll)klapp.soll[n]=0;for(const n in klapp.ist)klapp.ist[n]=0;F()?.stelle('tuer',0);bewege(1);lichtAn=false;licht();Fa()?.licht.aus();lichtLaeuft=false;kern.setT(0);if(ansicht==='unten'||!ansicht)ansicht='ganz';if(ansicht==='innen')klapp.soll.tuer=1;neu();},
  tipp(ray){const L=[];for(const p of kern.parts)if(p.node.visible)L.push(...p.meshes);tippe(ray.intersectObjects(L,false)[0]?.object.userData.part);},taste:()=>false,
  passt(sofort){if(eigen||kern.fliegt&&!sofort)return;const b=LD.b||{};fliege(LD.az,LD.el,b,sofort===true?1:320);}
 };
 const selbst=()=>{eigen=true;neu();};
 kern.haken.takt.push(dt=>app.tief==='werkstatt'?imVollbild(dt):!!app.tief&&U.takt(dt));kern.haken.apply.push(()=>{if(app.tief==='werkstatt'&&lichtLaeuft)Fa()?.licht.anwenden();});
 const Z=kern.controls.target;
 function imVollbild(dt){let b=takt(dt);const f=Fa();if(f&&(lichtAn||lichtLaeuft)){lichtLaeuft=true;if(f.licht.takt(dt,false))b=true;if(!lichtAn&&f.licht.L.every(l=>!l.w)){f.licht.aus();lichtLaeuft=false;}}
  // Ziel in der Nähe des Autos halten, damit niemand es aus den Augen verliert
  const w=state.t*2.2,x=klemm(Z.x,-.6-w,5.3+w),y=klemm(Z.y,-.3-w,1.9+w),z=klemm(Z.z,-1.4-w,1.4+w);if(x!==Z.x||y!==Z.y||z!==Z.z){const c=kern.camera.position;c.x+=x-Z.x;c.y+=y-Z.y;c.z+=z-Z.z;Z.set(x,y,z);b=true;}
  const m=[unter(),zuOffen()].join();if(m!==merkA){merkA=m;kern.apply();}return b;}
 function bewege(dt){let b=false;const f=F();if(!f)return false;for(const k in klapp.ist){const a=klapp.ist[k],z=klapp.soll[k];if(a===z&&dt<1&&!(z&&VOLL(k)&&!f.wert(k==='heck'?'heckdeckel':k,'links')))continue;      // offen gewollt, aber im Cockpit inzwischen geschlossen: neu stellen
  const n=calm||dt>=1?z:Math.abs(z-a)<dt*1.15?z:a+Math.sign(z-a)*dt*1.15;klapp.ist[k]=n;b=true;const q=n*n*(3-2*n)*VOLL(k),id=k==='heck'?'heckdeckel':k;if(k==='tuer'&&!app.tief)f.stelle('tuer',q,'links');else f.stelle(id,q);}return b;}
 /** Antippen am Auto: das Teil bestimmt, was sich öffnet */
 function tippe(p){if(!p)return;const n=p.name,id=PLAETZE.find(q=>U.TEILE[q.id].includes(n))?.id;if(/scheibe/i.test(n)&&n!=='Bremsscheibe vorn'&&n!=='Bremsscheibe hinten'){oeffne('scheiben','',true);return;}if(/^Brems/.test(n)){oeffne('raeder','bremsen',true);return;}if(id==='felgen'||id==='reifen'){oeffne('raeder',G.raeder.felder[id].b.hidden?'felgen':id,true);return;}if(p.g==='I'){oeffne('innen','',true);return;}
  if(id&&PLATZWORT().some(q=>q.id===id)){platzwahl=id;oeffne('umbau','teile',true);}else if(p.g==='K')oeffne('lack');}

 // Drehung, „Das Rad“: der Text nennt die Felgen, die am Auto sind
 {const p=$('rad-text'),serie=p?.textContent;if(p)auffrischen.push(()=>{const z=U.platz.felgen,t=z.teil?`${z.teil.name}, aus dem Satz ${U.satz(z.satz)?.name||''}.`:serie;if(p.textContent!==t)p.textContent=t;});}
 // ---------- Auffrischen, Takt
 function neu(){if(!W_bereit)return;for(const f of auffrischen)f();if(feld)for(const f of feld)f();}
 let hoehenK='';const maske=()=>PLAETZE.map(p=>U.platz[p.id].satz).join()+U.lage.y;
 U.hoer(()=>{neu();merke();const k=maske();if(k!==hoehenK){hoehenK=k;if(app.tief==='werkstatt')kern.settle();else seite.angepasst();}});
 function takt(dt){let b=U.takt(dt);b=bewege(dt)||b;if(imAbschnitt&&!app.tief)seite.offen(klapp.ist.tuer*.45);return b;}
 W_bereit=true;oeffne('lack');hoehenK=maske();if(geteilt)merke();

 // ---------- Teile im Hintergrund: erst wenn das Auto steht
 let ruht=false;      // nach vier vergeblichen Versuchen; beim nächsten Betreten der Werkstatt geht es weiter
 async function nachladen(n=0){
  ruht=false;try{await U.katalogLaden();katalogDa=true;neu();}catch(e){if(n<3)setTimeout(()=>{if(!katalogDa)nachladen(n+1);},15000*(n+1));else ruht=true;return;}
  if(offen){const lauf=U.mehrere(offen);offen=null;const ok=await lauf;merke();if(!ok&&imAbschnitt)fehler();}}
 if(geteilt&&lager.hole(EIGEN))setTimeout(()=>melde('Stand aus dem Link geladen.','Eigenen zurückholen',()=>{const s=lies(lager.hole(EIGEN)||'');lager.setze(EIGEN,null);if(s)lade(s,WEICH).then(ok=>ok||fehler());},0),0);
 // Link in der schon offenen Seite: der Browser meldet nur eine neue Sprungmarke
 addEventListener('hashchange',mitVorf(()=>{const m=/^#w=(.+)$/.exec(location.hash);if(!m)return;const s=entziffere(m[1]);try{history.replaceState(history.state,'',s?'#schluss':location.pathname+location.search);}catch{}if(!s)return;const alt=stand();for(const w in artFest)artFest[w]=null;seite.her();lade(s,WEICH).then(ok=>ok?zurueckholen('Stand aus dem Link geladen.',alt):fehler());}));

 // ---------- Vorführung: etwa 15 s, danach steht alles wie vorher
 function vorfuehren(){
  if(vorf)return vorf.fertig;const v=vorf={aus:false,wecke:()=>{}};const pause=ms=>v.aus?Promise.resolve():new Promise(k=>{const u=setTimeout(k,ms);v.wecke=()=>{clearTimeout(u);k();};}),alt=stand(),blick=ansicht;clearTimeout(uhr);
  v.fertig=(async()=>{
   try{await Promise.race([U.katalogLaden().catch(()=>{}),pause(1500)]);const S=U.katalog.saetze,wahl=S.length>1?[S[Math.floor((S.length-1)/2)],S.at(-1)]:S.slice(0,1),holen=s=>Promise.all(s.teile.map(t=>U.hole(s.id,t.platz))).then(()=>true,()=>false),da=wahl.map(holen);
    if(!v.aus)schauGanz();const farbe=(i,ms)=>{const[,c,a]=LACKE[i];if(!v.aus)U.farbe('lack',c,a,{ms:WEICH.ms*1.6});return pause(ms);};
    await farbe(5,2100);await farbe(9,2100);await farbe(2,1900);if(!v.aus)U.toenung(.88,null,{ms:WEICH.ms*2});await pause(1900);
    for(let i=0;i<wahl.length&&!v.aus;i++){const ok=await Promise.race([da[i],pause(4000)]);if(v.aus||!ok)continue;await Promise.race([ganzerSatz(wahl[i].id),pause(3000)]);await pause(3000);}
   }catch(e){console.error(e);}finally{await lade(alt,{ms:v.aus?0:WEICH.ms});vorf=null;merke();neu();if(blick&&blick!==ansicht&&!eigen)schau(blick);}})();
  neu();return v.fertig;}
 async function abbrechen(){if(!vorf)return;const v=vorf;v.aus=true;v.wecke();await v.fertig;}

 return W={U,bereich,leiste,takt,tippe,tipp:tippe,oeffne,waehle,satzWaehlen,ganzerSatz,mischen,stand,melde,vorfuehren,abbrechen,nachladen,lade,kodiere,lies,link:()=>W_link(),schau,get geteilt(){return!!geteilt;},get ansicht(){return ansicht;},get gruppe(){return gruppe;},get laeuft(){return!!vorf;},klapp,
  /** Betreten und Verlassen des Abschnitts: beim Weggehen schließt sich die Tür */
  da(an){if(an===imAbschnitt)return;imAbschnitt=an;if(an){if(ruht)nachladen(3);if(U.fehlend.size)fehler();}else{klapp.soll.tuer=0;klapp.ist.tuer=0;F()?.stelle('tuer',0);seite.offen(0);if(ansicht==='innen'){ansicht='';if(gruppe==='innen')oeffne('lack');}ansicht='';seite.blick(null);}},
  /** Hand am Auto: die Fahrt zum Platz endet, der Blick gehört dem Betrachter */
  selbst(){eigen=true;}};
}
let W_link=()=>'';
/** Bereich für das Vollbild; viewer.js lädt ihn über seinen Namen */
export async function start(){W.leiste();return W.bereich;}
