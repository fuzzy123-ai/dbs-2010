// Anzeigen im Cockpit mit lebendem Text: je Teil 'anzeige_*' eine kleine Zeichenfläche, die nur neu gemalt wird, wenn sich ihr Inhalt ändert.
import {kmh,drehzahl,gangname} from './antrieb.js';
import {QUELLE} from './kennung.js';
const nb='\u00a0',de=(v,n=0)=>v.toLocaleString('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n});
const HELL='#e9edf0',MATT='#8d959c',ROT='#ff4a38',GELB='#ffb22e',BLAU='#6db4ff',GRUEN='#55d08a',F='"Hanken Grotesk",system-ui,sans-serif';
export function anzeigen(kern,liste,bord){
 const {THREE}=kern,A=bord.A,s=bord.s,L=[];
 for(const e of liste){if(e.gross||!/^(anzeige|display|monitor)/.test(e.id)||!e.netze.length)continue;
  const netze=e.netze.filter(m=>/screen|glassbtn|dialface|piano/.test(m.userData.mat.name)),N=(netze.length?netze:e.netze);
  if(e.x.anzeige){const q=e.x.anzeige.breite_mm/e.x.anzeige.hoehe_mm,W=q>2?1024:512,H=Math.round(W/q),cv=document.createElement('canvas');cv.width=W;cv.height=H;const tex=new THREE.CanvasTexture(cv);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;for(const m of N)stoff(m,tex);L.push({e,netze:N,cv,c:cv.getContext('2d'),tex,W,H,rolle:rolle(e,q),alt:''});continue;}      // (0,0) oben links
  // sonst Bildachsen aus der Form: Fläche zum Fahrer, oben bleibt oben
  const n=new THREE.Vector3(),v=new THREE.Vector3(),lo=new THREE.Vector2(1e9,1e9),hi=new THREE.Vector2(-1e9,-1e9),nm=new THREE.Matrix3(),auge=new THREE.Vector3(2.62,1.05,.385);
  for(const m of N){m.updateWorldMatrix(true,false);nm.getNormalMatrix(m.matrixWorld);const q=m.geometry.attributes.normal,p=m.geometry.attributes.position;for(let i=0;i<q.count;i+=Math.max(1,q.count>>8)){v.fromBufferAttribute(q,i).applyMatrix3(nm).normalize();const w=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).sub(auge).negate().normalize().dot(v);if(w>.35)n.addScaledVector(v,w*w);}}
  n.normalize();const re=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),n).normalize(),ho=new THREE.Vector3().crossVectors(n,re);
  for(const m of N){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);const x=v.dot(re),y=v.dot(ho);lo.x=Math.min(lo.x,x);lo.y=Math.min(lo.y,y);hi.x=Math.max(hi.x,x);hi.y=Math.max(hi.y,y);}}
  const b=hi.x-lo.x,h=hi.y-lo.y,W=b/h>2?1024:512,H=Math.max(64,Math.round(W*h/b)),cv=document.createElement('canvas');cv.width=W;cv.height=H;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tex.generateMipmaps=true;
  for(const m of N){const g=m.geometry=m.geometry.clone(),p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);uv[i*2]=(v.dot(re)-lo.x)/b;uv[i*2+1]=(v.dot(ho)-lo.y)/h;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));stoff(m,tex);}
  L.push({e,netze:N,cv,c:cv.getContext('2d'),tex,W,H,rolle:rolle(e,b/h),alt:''});}
 function stoff(m,tex){const a=m.userData.mat,c=a.clone();c.userData.uLicht=a.userData.uLicht;const q=kern.hook(c,a.userData.kind);q.userData={...a.userData};q.map=null;q.emissive=new THREE.Color(1,1,1);q.emissiveMap=tex;q.emissiveIntensity=1.15;m.userData.uralt=a;m.userData.neu=q;}
 const allein=L.filter(l=>l.rolle!=='mitte').length<=1;
 function rolle(e,q){const i=e.id;if(/navi/.test(i))return'navi';if(/fahrer$/.test(i))return'rechts';if(/mitte|konsole|info|klima|radio/.test(i)&&!/kombi/.test(i))return'mitte';if(/gang/.test(i))return'gang';if(/uhr/.test(i))return'uhr';if(/links/.test(i))return'links';if(/rechts/.test(i))return'rechts';return e.bauteil==='Mittelkonsole'||q>3?'mitte':'kombi';}
 // ---------- Inhalte: ein Schlüsseltext entscheidet, ob neu gemalt wird
 const uhr=()=>{const d=new Date();return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
 const gang=()=>A.wunsch.gang===-1?'R':A.wunsch.gang?String(A.wunsch.gang):'N';
 const meldung=()=>{const v=kmh(A);if(bord.check>0)return['Systemprüfung',MATT];if(A.hand>.1&&v>3)return['Handbremse lösen',ROT];if(bord.ist.tuer_l>.02||bord.ist.tuer_r>.02)return['Tür offen',ROT];if(bord.ist.heck>.02)return['Kofferraum offen',GELB];if(bord.ist.haube>.02)return['Haube offen',GELB];if(s.dsc)return['DSC '+(s.dsc===1?'Track':'aus'),GELB];if(s.tempomat)return['Tempomat '+s.tempomat+nb+'km/h',GRUEN];return['',MATT];};
 const seite=()=>{const n=drehzahl(A);switch(s.seite){case 1:return['Reichweite',de(Math.round(bord.tank/.164/10)*10)+nb+'km'];case 2:return['Verbrauch',(A.z.laeuft&&kmh(A)>5?de(Math.min(60,9+A.gas*70*60/Math.max(kmh(A),20)),1):'–')+nb+'l/100'+nb+'km'];case 3:return['Kühlwasser',de(20+A.warm*70)+nb+'°C'];default:return['Geschwindigkeit',de(kmh(A))+nb+'km/h'];}};
 const text=(c,t,x,y,g,f=HELL,al='left',b=500)=>{c.font=`${b} ${g}px ${F}`;c.fillStyle=f;c.textAlign=al;c.textBaseline='middle';c.fillText(t,x,y);};
 const male={
  mitte(l,an){const{c,W,H}=l,m=H/2;if(!an)return;const r=W*.035;text(c,de(s.temp,1)+nb+'°C',r,H*.33,H*.31,HELL,'left',600);const M=W*.345;
   // Gebläse als Balken
   for(let i=0;i<7;i++){c.fillStyle=i<s.geblaese?HELL:'#3a4046';c.fillRect(r+i*W*.022,H*.86-(i+1)*H*.040,W*.014,(i+1)*H*.040);}
   text(c,[s.klimaauto?'AUTO':'',s.ac?'A/C':'',s.umluft?'Umluft':'',s.frontscheibe?'MAX':''].filter(Boolean).join('  '),r+W*.175,H*.78,H*.16,MATT);
   if(bord.zeigezeit>0&&bord.zeig==='laut'){text(c,'Lautstärke',M,H*.30,H*.19,MATT);text(c,s.ton?String(s.laut):'stumm',W-r,H*.30,H*.26,HELL,'right',600);c.fillStyle='#3a4046';c.fillRect(M,H*.52,W-M-r,H*.06);c.fillStyle=ROT;c.fillRect(M,H*.52,(W-M-r)*(s.ton?s.laut/30:0),H*.06);}
   else if(bord.zeigezeit>0&&(bord.zeig==='klang'||bord.zeig==='tp')){text(c,bord.zeig==='tp'?'Verkehrsfunk':'Höhen',M,H*.33,H*.21,MATT);text(c,bord.zeig==='tp'?(s.tp?'an':'aus'):(s.klang>5?'+':'')+(s.klang-5),W-r,H*.34,H*.26,HELL,'right',600);}
   else{text(c,s.quelle===2?'CD  Titel '+s.sender:QUELLE[s.quelle]+'  '+s.sender,M,H*.33,H*.22,HELL);text(c,uhr(),W-r,H*.34,H*.26,HELL,'right',600);const hz=[s.heckscheibe?'Heckscheibe':'',s.sitzheiz_l?'Sitz L '+s.sitzheiz_l:'',s.sitzheiz_r?'Sitz R '+s.sitzheiz_r:''].filter(Boolean).join('  ');text(c,hz||(s.daempfer?'Dämpfer Track':'Dämpfer Straße'),W-r,H*.78,H*.16,MATT,'right');}},
  gang(l,an){if(!an)return;const{c,W,H}=l;if(l.e.x.anzeige){if(A.wunsch.gang===-1)return text(c,'R',W/2,H*.53,H*.62,ROT,'center',600);const n=balken();for(let i=0;i<3;i++){c.fillStyle=i<n?ROT:'#1d1113';c.fillRect(W*.27,H*(.62-i*.17),W*.46,H*.10);}return;}text(c,gang(),W/2,H*.54,Math.min(H*.80,W*.8),A.wunsch.gang===-1?ROT:HELL,'center',600);},      // Balken wachsen bis zum Schaltzeitpunkt, R ist rot
  uhr(l,an){if(an)text(l.c,uhr(),l.W/2,l.H/2,Math.min(l.H*.7,l.W*.3),HELL,'center',600);},
  links(l,an){if(!an)return;const{c,W,H}=l,g=W*.17;text(c,'T'+(s.trip+1)+'  '+de(bord.tkm[s.trip],1),W*.07,H*.30,g*1.12,HELL,'left',600);text(c,s.tempomat?s.tempomat+nb+'km/h':de(24816+bord.km)+nb+'km',W*.07,H*.70,g*.92,s.tempomat?GRUEN:MATT);},
  rechts(l,an){if(!an)return;const{c,W,H}=l,[t,f]=meldung(),g=W*.125;const passe=(t,x,y,g,f,b)=>{c.font=`${b} ${g}px ${F}`;const m=c.measureText(t).width;text(c,t,x,y,Math.min(g,g*W*.87/m),f,'left',b);};if(t){warn(c,W*.07,H*.28,g*1.2,f);passe(t,W*.07,H*.68,g*1.1,f===MATT?HELL:f,600);}else{const[a,b]=seite();passe(a,W*.07,H*.28,g*.92,MATT,500);passe(b,W*.07,H*.64,g*1.5,HELL,600);}},
  kombi(l,an){if(!an)return;const{c,W,H}=l,[t,f]=meldung();text(c,gang(),W*.5,H*.33,H*.44,A.wunsch.gang===-1?ROT:HELL,'center',600);const g=Math.min(H*.12,W*.098);
   if(t)text(c,t,W/2,H*.70,g*1.04,f===MATT?HELL:f,'center',600);else{const[a,b]=seite();text(c,b,W/2,H*.70,g*1.12,HELL,'center',600);}text(c,de(24816+bord.km)+nb+'km',W/2,H*.89,g*.86,MATT,'center');
   // Kontrollleuchten am Rand
   if(bord.licht.blink_l)pfeil(c,W*.13,H*.16,-H*.10,GRUEN);if(bord.licht.blink_r)pfeil(c,W*.87,H*.16,H*.10,GRUEN);if(bord.licht.fern)text(c,'Fern',W*.05,H*.40,g*.8,BLAU,'left',600);else if(s.licht)text(c,s.licht===2?'Licht':'Stand',W*.05,H*.40,g*.8,GRUEN,'left',600);if(A.hand>.1)text(c,'Brems',W*.95,H*.40,g*.8,ROT,'right',600);if(!A.z.laeuft)text(c,'Öl',W*.95,H*.54,g*.8,ROT,'right',600);}
 };
 // Karte: ruhiges Straßennetz mit Route, nur Darstellung
 male.navi=(l,an)=>{if(!an)return;const{c,W,H}=l;c.fillStyle='#0c1116';c.fillRect(0,0,W,H);const weg=(P,b,f)=>{c.strokeStyle=f;c.lineWidth=b;c.lineJoin=c.lineCap='round';c.beginPath();P.forEach(([x,y],i)=>{const X=x*W,Y=y*H;if(!i)c.moveTo(X,Y);else{const[u,v]=P[i-1];c.quadraticCurveTo(u*W+(X-u*W)*.6,v*H,X,Y);}});c.stroke();};
  c.fillStyle='#10202a';c.beginPath();c.ellipse(W*.80,H*.20,W*.13,H*.22,.3,0,7);c.fill();for(const P of[[[0,.30],[.22,.42],[.50,.30],[1,.55]],[[.10,1],[.18,.55],[.30,0]],[[.58,1],[.55,.62],[.66,.30],[.62,0]],[[.30,.95],[.46,.80],[.80,.86],[1,.72]],[[.84,1],[.88,.6],[1,.35]]])weg(P,W*.007,'#38424b');const R=[[.18,1],[.19,.62],[.24,.43],[.50,.31],[.66,.30],[.63,.02]];weg(R,W*.013,ROT);
  c.fillStyle=HELL;c.beginPath();c.moveTo(W*.187,H*.70);c.lineTo(W*.205,H*.82);c.lineTo(W*.187,H*.785);c.lineTo(W*.169,H*.82);c.fill();text(c,uhr(),W*.96,H*.86,H*.13,HELL,'right',600);};
 const balken=()=>{const n=drehzahl(A);return A.wunsch.gang<1||n<5200?0:n<5800?1:n<6400?2:3;};
 function warn(c,x,y,g,f){c.fillStyle=f;c.beginPath();c.moveTo(x+g*.55,y-g*.55);c.lineTo(x+g*1.1,y+g*.45);c.lineTo(x,y+g*.45);c.fill();}
 function pfeil(c,x,y,d,f){c.fillStyle=f;c.beginPath();c.moveTo(x+d,y);c.lineTo(x,y-Math.abs(d)*.8);c.lineTo(x,y+Math.abs(d)*.8);c.fill();}
 const schluessel=l=>{const an=/mitte|navi/.test(l.rolle)?s.zuendung>0:s.zuendung===2;if(!an)return'aus';switch(l.rolle){case'mitte':return[s.temp,s.geblaese,s.ac,s.klimaauto,s.umluft,s.frontscheibe,s.heckscheibe,s.sitzheiz_l,s.sitzheiz_r,s.daempfer,s.laut,s.ton,s.sender,s.quelle,s.klang,s.tp,bord.zeigezeit>0&&bord.zeig,uhr()].join();case'gang':return gang()+balken();case'navi':return s.navi>.02?'karte'+uhr():'aus';case'uhr':return uhr();case'links':return de(bord.tkm[s.trip],1)+s.trip+s.tempomat;case'rechts':return meldung()[0]+seite();default:return[gang(),meldung()[0],seite()[1],de(24816+bord.km),bord.licht.blink_l,bord.licht.blink_r,bord.licht.fern,s.licht,A.hand>.1,A.z.laeuft].join();}};
 let warte=0;
 return{L,allein,
  an(){for(const l of L){l.alt='';for(const m of l.netze)m.userData.mat=m.material=m.userData.neu;}},aus(){for(const l of L)for(const m of l.netze)m.userData.mat=m.material=m.userData.uralt;},
  takt(dt){warte-=dt;if(warte>0)return false;warte=.1;let neu=false;for(const l of L){const k=schluessel(l);if(k===l.alt)continue;if(neu){warte=0;break;}      // je Bild nur eine Anzeige malen
   l.alt=k;l.c.fillStyle='#04060a';l.c.fillRect(0,0,l.W,l.H);male[l.rolle](l,k!=='aus');l.tex.needsUpdate=true;neu=true;}return neu;},
  text:id=>L.find(l=>l.e.id===id)?.alt};
}
