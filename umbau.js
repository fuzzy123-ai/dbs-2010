// Umbauten am Auto: Teile je Platz austauschen, Farben, Tönung, Höhe. Keine Bedienoberfläche, die steht in werkstatt.js.
// const U=await umbau(kern);  await U.setze('front','strecke');  U.setze('front','');  U.farbe('lack','#7a1010');  U.toenung(.6);  U.stand() -> einfaches Objekt zum Merken, U.lade(stand)
// aufbau(kern) liefert U sofort und ohne Katalog (Farben wirken dann schon im ersten Bild), U.katalogLaden() holt ihn nach.
// Umbauteile hängen an den Knoten der Serienteile: sie öffnen, drehen und fliegen mit ihnen auseinander. Serienteile, die ein Umbauteil ersetzt, werden abgehängt und beim Zurückbauen wieder angehängt.
export const PLAETZE=[['front','Front'],['haube','Motorhaube'],['scheinwerfer','Scheinwerfer'],['radlauf','Radläufe'],['tueren','Türen'],['schweller','Schweller'],['spiegel','Spiegel'],['dach','Dach'],['fluegel','Heckflügel'],['heck','Heck'],['rueckleuchten','Rückleuchten'],['auspuff','Auspuff'],['felgen','Felgen'],['reifen','Reifen']].map(([id,name])=>({id,name}));
const TEILE={front:['Frontschürze','Frontsplitter','Kühlergrill','Lufteinlass-Gitter','Kennzeichen vorn'],haube:['Motorhaube'],scheinwerfer:['Scheinwerfer'],radlauf:['Kotflügel vorn','Seitenwand hinten','Seitenkieme mit Zierstab'],tueren:['Tür'],schweller:['Seitenschweller'],spiegel:['Außenspiegel'],dach:['Dach','Frontscheibe','Heckscheibe','Seitenscheiben','Fensterzierleiste','Scheibenwischer','Windlauf und Wischer'],fluegel:['Heckdeckel'],heck:['Heckschürze','Heckdiffusor','Kennzeichen hinten'],rueckleuchten:['Rückleuchte'],auspuff:['Abgasanlage'],felgen:['Felge vorn','Felge hinten'],reifen:['Reifen vorn','Reifen hinten']};
const SERIENRADIUS={v:.340,h:.3425},MITRAD=/^(Reifen|Felge|Bremsscheibe|Bremssattel) (vorn|hinten)$/;
// flop: Flimmern der Metallteilchen, Helligkeit im flachen und im senkrechten Blick (materials.js, uLack)
export const LACKART={metallic:{metalness:1,roughness:.42,clearcoat:1,clearcoatRoughness:.018,specularIntensity:1,flop:[1,.55,1.55]},perl:{metalness:.62,roughness:.38,clearcoat:1,clearcoatRoughness:.018,specularIntensity:.3,flop:[.35,.42,1.0]},uni:{metalness:0,roughness:.55,clearcoat:1,clearcoatRoughness:.02,specularIntensity:.12,flop:[0,.40,.46]},matt:{metalness:.45,roughness:.50,clearcoat:.06,clearcoatRoughness:.60,specularIntensity:.5,flop:[.25,.55,.85]},chrom:{metalness:1,roughness:.07,clearcoat:1,clearcoatRoughness:.01,specularIntensity:1,flop:[0,1.45,1.45]}};
/** Reglerstellung, bei der die Scheiben wie ab Werk aussehen */
export const TOENUNG_SERIE=.35;
export async function umbau(kern,o={}){const U=aufbau(kern,o);await U.katalogLaden();return U;}
export function aufbau(kern,{pfad='umbau/'}={}){
 const {THREE,parts}=kern,katalog={saetze:[]},hoerer=new Set(),sagen=()=>{for(const f of hoerer)f();};
 const satz=id=>katalog.saetze.find(s=>s.id===id),teilVon=(p,s)=>satz(s)?.teile.find(t=>t.platz===p)||null;
 let geholt=null;
 /** Katalog holen und prüfen: unbekannte Plätze und unvollständige Einträge fallen weg. Fehler gehen an den Aufrufer, danach darf man es wieder versuchen */
 const katalogLaden=()=>geholt??=(async()=>{const q=JSON.parse(new TextDecoder().decode(await kern.datei(pfad+'katalog.json'))),name=new Set(PLAETZE.map(p=>p.id)),liste=x=>Array.isArray(x)?x.filter(w=>typeof w==='string'):[];
   const S=(Array.isArray(q?.saetze)?q.saetze:[]).filter(s=>/^[a-z][a-z0-9]{1,15}$/.test(s?.id)).map(s=>({...s,name:String(s.name||s.id),text:String(s.text||''),stufe:+s.stufe||0,teile:(s.teile||[]).filter(t=>name.has(t?.platz)).map(t=>({...t,name:String(t.name||s.name),text:String(t.text||''),weg:liste(t.weg),ohne:liste(t.ohne).filter(o=>name.has(o))}))})).filter(s=>s.teile.length);
   katalog.saetze=S.sort((a,b)=>a.stufe-b.stufe);sagen();return katalog;})().catch(e=>{geholt=null;throw e;});
 // ---------- Serie: jedes Netz merkt sich seinen Platz im Baum und seinen Stoff
 const serie=[];for(const p of parts)for(const m of p.meshes){let fn='',n=m.parent;while(n&&n!==p.node){if(n.userData?.fn){fn=n.userData.fn;break;}n=n.parent;}serie.push({m,p,fn,eltern:m.parent,stoff:m.userData.mat.name,mat:m.userData.mat,da:true});}
 const passt=(w,s)=>{let[t,fn]=w.split('|');let mats=null;if(t.includes(':')){[t,mats]=t.split(':');mats=mats.split(',');}return s.p.name===t&&(fn==null||s.fn===fn)&&(!mats||mats.includes(s.stoff));};
 // ---------- Stoffe: gleiche Namen = gleiche Stoffe wie am Auto, damit Lack und Felgenfarbe überall wirken
 const stoffe=new Map();for(const s of serie)if(!stoffe.has(s.stoff))stoffe.set(s.stoff,s.mat);
 const stoff=q=>{if(stoffe.has(q.name))return stoffe.get(q.name);let m;if(q.name==='paint2'){const b=stoffe.get('paint');m=kern.hook(b.clone(),'paint');m.userData={...b.userData,lack:{value:new THREE.Vector3(1,.55,1.55)}};m.name='paint2';}else m=kern.convert(q);if(q.name==='neon'||q.name==='leuchtweiss'){m.emissive=m.emissive.clone();m.toneMapped=q.name!=='neon';}stoffe.set(q.name,m);return m;};
 // Frontscheibe und Spiegel bekommen eigenes Glas: die Tönung gilt nur für Seiten und Heck
 const eigenesGlas=nur=>{const b=stoffe.get('glass');if(!b)return null;const m=kern.hook(b.clone(),'glass');m.userData={...b.userData};for(const s of serie)if(s.p.name===nur&&s.stoff==='glass')s.mat=s.m.material=s.m.userData.mat=m;return m;};
 const vorn=eigenesGlas('Frontscheibe');eigenesGlas('Außenspiegel');
 // ---------- Plätze
 const geladen=new Map(),platz={},fehlend=new Map();for(const p of PLAETZE)platz[p.id]={satz:'',wunsch:'',teil:null,knoten:[],nr:0,aus:false};
 const seite=o=>{o.n.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o.n);return b.isEmpty()||b.min.z+b.max.z<=0?'rechts':'links';};
 async function hole(s,p){const k=s+'/'+p;if(geladen.has(k)){const v=geladen.get(k);geladen.delete(k);geladen.set(k,v);return v;}
  const datei=()=>kern.glb(pfad+k+'.glb');      // hängt die Leitung, etwa hinter abgewählten Teilen, wird ein noch gewünschtes Teil von selbst ein zweites Mal geholt
  const v=datei().catch(e=>{if(platz[p].wunsch===s)return datei();throw e;}).then(async g=>{const L=[],alle=new THREE.Group();for(const n of [...g.scene.children[0].children]){const x=n.userData,netze=[];n.traverse(m=>{if(!m.isMesh)return;m.material=m.userData.mat=stoff(m.material);netze.push(m);});L.push({n,x,netze});}
   // Programme übersetzen, solange das alte Teil noch dran ist: der Tausch selbst ruckt dann nicht
   for(const o of L)alle.add(o.n);if(kern.renderer?.compileAsync)await Promise.race([kern.renderer.compileAsync(alle,kern.camera,kern.scene).catch(()=>{}),new Promise(k=>setTimeout(k,4000))]);for(const o of L)alle.remove(o.n);return L;}).catch(e=>{geladen.delete(k);throw e;});
  geladen.set(k,v);if(geladen.size>36)for(const a of geladen.keys()){const[sa,pa]=a.split('/');if(platz[pa].satz===sa||platz[pa].wunsch===sa)continue;geladen.delete(a);break;}return v;}
 /** Netz ohne Spuren der Bereiche abgeben: eigener Stoff, sichtbar, keine Hilfsnetze */
 const sauber=(m,b)=>{m.material=m.userData.mat=b;m.visible=true;m.renderOrder=m.userData.order||0;m.layers.enable(0);m.layers.disable(1);if(m.userData.tiefe)m.userData.tiefe.visible=false;m.userData.vorn=false;};
 const eigen=m=>stoffe.get(m.userData.mat.name)||m.userData.mat;
 const ab=z=>{for(const k of z.knoten){k.n.removeFromParent();k.p.meshes=k.p.meshes.filter(m=>!k.netze.includes(m));kern.scheibe?.(k.netze,false);for(const m of k.netze){sauber(m,eigen(m));m.geometry.dispose();}}z.knoten=[];};      // dispose: nur die Kopie auf der Grafikkarte, sie entsteht beim nächsten Mal neu
 function an(z,L){for(const o of L){const{n,x,netze}=o,s=x.s||'',L2=parts.filter(p=>p.name===x.an),p=L2.find(p=>!p.side)||L2.find(p=>p.side===(s||seite(o)));if(!p)continue;
   p.node.add(n);n.visible=true;for(const m of netze){m.userData.part=p;m.userData.umbau=true;sauber(m,eigen(m));p.meshes.push(m);}z.knoten.push({n,p,netze,x});kern.scheibe?.(netze,true);}}
 function ordne(){                                     // welche Serienteile hängen gerade am Auto, welche Plätze sind leer
  const weg=[],ohne=new Set();for(const p in platz){const t=platz[p].teil;if(!t)continue;weg.push(...t.weg);for(const o of t.ohne||[])if(o!==p)ohne.add(o);}for(const o of ohne)weg.push(...TEILE[o]);
  for(const s of serie){const soll=!weg.some(w=>passt(w,s));if(soll===s.da)continue;s.da=soll;if(soll)haengeAn(s);else haengeAb(s);}
  for(const p in platz){const aus=ohne.has(p);for(const k of platz[p].knoten)k.n.visible=!aus;platz[p].aus=aus;}
  const R=!platz.radlauf.aus&&platz.radlauf.teil?.breite||{},T=!ohne.has('reifen')&&platz.reifen.teil?.radius||{},m=(x,a,b)=>Math.min(b,Math.max(a,+x||0));lage.v=m(R.v,0,.15);lage.h=m(R.h,0,.15);lage.rv=m(T.v||SERIENRADIUS.v,.30,.42)-SERIENRADIUS.v;lage.rh=m(T.h||SERIENRADIUS.h,.30,.42)-SERIENRADIUS.h;
  nachricht();versatz();kern.apply();kern.layout();sagen();}
 const haengeAn=s=>{s.eltern.add(s.m);s.p.meshes.push(s.m);sauber(s.m,s.mat);kern.scheibe?.([s.m],true);},haengeAb=s=>{s.m.removeFromParent();s.p.meshes=s.p.meshes.filter(m=>m!==s.m);kern.scheibe?.([s.m],false);sauber(s.m,s.mat);};
 const amAuto=()=>PLAETZE.flatMap(p=>platz[p.id].aus?[]:platz[p.id].knoten);
 function nachricht(){const L=amAuto();kern.huelle?.(L);for(const f of kern.haken.umbau||[])f(L);}
 // ---------- Verträglichkeit: Beiwerte dazu, hoeheMax, hoeheMin aus dem Katalog. Gelten, solange nicht alle Plätze aus dazu aus demselben Satz sind
 const unpassend=wahl=>PLAETZE.flatMap(({id})=>{const t=wahl[id]&&teilVon(id,wahl[id]);if(!t||!(t.dazu||t.hoeheMax!=null||t.hoeheMin!=null))return[];const f=(t.dazu||[]).filter(p=>wahl[p]!==wahl[id]);return f.length||!t.dazu?[{platz:id,t,f}]:[];}),nameVon=p=>PLAETZE.find(q=>q.id===p).name;
 const wahlJetzt=()=>{const w={};for(const p in platz)if(platz[p].satz&&!platz[p].aus)w[p]=platz[p].satz;return w;};
 /** erlaubter Bereich der Fahrzeughöhe für eine Wahl {front:'strecke',..}, ohne Angabe die verbauten Teile */
 const grenzen=(wahl=wahlJetzt())=>{let min=-Infinity,max=Infinity;for(const{t}of unpassend(wahl)){if(t.hoeheMax!=null)max=Math.min(max,t.hoeheMax);if(t.hoeheMin!=null)min=Math.max(min,t.hoeheMin);}return{min:Math.min(min,max),max};};
 const hoeheEcht=()=>{const g=grenzen();return Math.min(g.max,Math.max(g.min,lage.y));};
 /** Hinweise zu einem Stand (U.stand()), ohne Angabe zum jetzigen: [{platz,dazu,text}] */
 const hinweise=(stand)=>unpassend(stand?.wahl||wahlJetzt()).filter(x=>x.f.length).map(({platz:p,t,f})=>({platz:p,dazu:f,text:`Gehört zusammen: ${[t.name,...f.map(nameVon)].join(', ')}.`+(t.hoeheMax!=null||t.hoeheMin!=null?' Höhe bis dahin begrenzt.':'')}));
 // ---------- Höhe und Spur: der Aufbau hebt sich, die Räder rücken nach außen
 // an=false: Serienlage. k 0..1: Anteil beim Überblenden. cockpit: Auto samt Boden so weit abgesenkt, dass der Aufbau auf Serienhöhe steht und die Räder trotzdem richtig im Radhaus sitzen
 const lage={y:0,v:0,h:0,rv:0,rh:0,an:true,k:1,cockpit:false,get hub(){return hoeheEcht()+(lage.rv+lage.rh)/2;}};
 const versetze=(p,l)=>{const r=MITRAD.exec(p.name);if(r){const h=r[2]==='hinten';l.y+=(h?lage.rh:lage.rv)*lage.k;l.z+=(p.side==='links'?1:-1)*(h?lage.h:lage.v)*lage.k;}else if(!/^Radaufhängung/.test(p.name))l.y+=lage.hub*lage.k;if(lage.cockpit)l.y-=lage.hub;};
 kern.umbauLage=(p,l)=>{if(lage.an)versetze(p,l);};
 const V0=new THREE.Vector3();function versatz(){const c=lage.cockpit,k=lage.k;lage.cockpit=false;lage.k=1;for(const p of parts){V0.set(0,0,0);versetze(p,V0);p.ul=V0.lengthSq()?(p.ul||new THREE.Vector3()).copy(V0):null;}lage.cockpit=c;lage.k=k;}      // p.ul: für den Bildausschnitt
 // ---------- Farben
 const FARBEN={lack:['paint'],zweitlack:['paint2'],felge:['rim','felgensilber'],felge2:['rim2'],sattel:['caliper'],licht:['neon'],leder:['leather','lenkleder'],naht:['stitch']},GRUND={paint2:'#4b4e54',rim2:'#17181a',neon:'#8fe6ff'},ZAHL=['metalness','roughness','clearcoat','clearcoatRoughness','specularIntensity'],LACK=new Set(['lack','zweitlack']);
 const farben={},ART={lack:'metallic',zweitlack:'metallic',felge:'metallic'},glas={seite:null,vorn:null},serienglas={},urstand={},gleitet=new Map(),F0=new THREE.Color(),WEISS=new THREE.Color(1,1,1),neu=m=>kern.stoffNeu?.(m);
 const holeStoff=n=>stoffe.get(n)||(n in GRUND?stoff(Object.assign(new THREE.MeshPhysicalMaterial({color:GRUND[n],metalness:n==='rim2'?.6:0,roughness:.35}),{name:n})):null);
 /** Zielwerte eines Stoffs: Farbe, Oberfläche, Wirkung. ms>0 blendet weich über */
 function ziel(m,z,ms){const a={c:m.color.clone(),e:z.e&&m.emissive.clone(),z:{}};for(const k in z.z)a.z[k]=m[k];const l=m.userData.lack?.value;if(l&&z.f)a.f=l.clone();const setze=k=>{m.color.lerpColors(a.c,z.c,k);if(z.e)m.emissive.lerpColors(a.e,z.e,k);for(const q in z.z)if(a.z[q]!=null)m[q]=a.z[q]+(z.z[q]-a.z[q])*k;if(a.f)l.set(...z.f.map((v,i)=>a.f.getComponent(i)+(v-a.f.getComponent(i))*k));neu(m);};if(ms>0)gleitet.set(m,{t:0,ms,setze});else{gleitet.delete(m);setze(1);}}
 function farbe(was,wert,art,{ms=0}={}){if(!FARBEN[was])return;for(const n of FARBEN[was]){const m=holeStoff(n);if(!m)continue;const l=m.userData.lack?.value,u=urstand[n]??={c:n in GRUND?new THREE.Color(GRUND[n]):m.color.clone(),z:Object.fromEntries(ZAHL.map(k=>[k,m[k]])),f:l?l.toArray():null},z={c:wert?F0.set(wert).clone():u.c.clone(),z:{...u.z},f:u.f};
   if(n==='neon'){z.e=z.c.clone().lerp(WEISS,.12);z.c.multiplyScalar(.15);m.emissiveIntensity=1.2;}
   if(wert&&art&&LACKART[art]&&(LACK.has(was)||art!=='metallic')){const w=LACKART[art];for(const k of ZAHL)if(u.z[k]!=null)z.z[k]=w[k];if(!LACK.has(was)&&art==='uni'){z.z.roughness=.16;z.z.metalness=.1;}if(u.f)z.f=w.flop;}
   ziel(m,z,ms);}
  if(wert)farben[was]=wert;else delete farben[was];if(was in ART)ART[was]=wert&&LACKART[art]?art:wert?ART[was]:'metallic';kern.wake();sagen();}
 /** Tönung 0..1 für Seiten- und Heckscheiben, vorn für die Frontscheibe; null = Serie, TOENUNG_SERIE sieht genauso aus */
 function toenung(seite,front=glas.vorn,{ms=0}={}){for(const[m,w,k]of[[stoffe.get('glass'),seite,'s'],[vorn,front,'v']]){if(!m)continue;const g=serienglas[k]??={o:m.opacity,c:m.color.clone()},w0=TOENUNG_SERIE,x=w==null?w0:Math.min(1,Math.max(0,w)),u=x<w0?x/w0:(x-w0)/(1-w0),o=x<w0?.10+(g.o-.10)*u:g.o+(.985-g.o)*u,h=x<w0?1.35-.35*u:1-.90*u;ziel(m,{c:g.c.clone().multiplyScalar(h),z:{opacity:o}},ms);}glas.seite=seite??null;glas.vorn=front??null;kern.wake();sagen();}
 /** je Bild: Farben gleiten lassen; true, solange sich etwas ändert */
 function takt(dt){if(!gleitet.size)return false;for(const[m,g]of gleitet){g.t=Math.min(1,g.t+dt*1000/g.ms);g.setze(g.t*g.t*(3-2*g.t));if(g.t>=1)gleitet.delete(m);}return true;}
 // ---------- Bereiche sammeln beim ersten Start die Netze des Autos und sollen dabei die Serie vorfinden. Das Bild bleibt solange, wie es ist: Umbauteile werden nur beim Durchsuchen übergangen, Serienteile hängen ungezeichnet dabei
 let still=0;const wartet=[];const bisFrei=()=>still?new Promise(k=>wartet.push(k)):null,NICHTS=()=>{};
 function verstecke(){for(const p in platz)for(const k of platz[p].knoten){k.n.traverse=NICHTS;k.p.meshes=k.p.meshes.filter(m=>!k.netze.includes(m));}for(const s of serie)if(!s.da){s.eltern.add(s.m);s.p.meshes.push(s.m);s.m.layers.disable(0);}}
 function zeige(){for(const s of serie)if(!s.da){s.m.removeFromParent();s.p.meshes=s.p.meshes.filter(m=>m!==s.m);sauber(s.m,s.mat);}for(const p in platz)for(const k of platz[p].knoten){delete k.n.traverse;k.p.meshes.push(...k.netze);}nachricht();kern.apply();}
 /** einen Schwung geladener Teile in einem Zug tauschen: [[platz, satz, knoten]] */
 function tausche(L){if(!L.length)return;for(const[p,s,G]of L){const z=platz[p];ab(z);z.satz=s;z.teil=s?teilVon(p,s):null;if(s)an(z,G);}ordne();}
 const U={hinweise,grenzen,get hoeheEcht(){return hoeheEcht();},katalog,katalogLaden,PLAETZE,TEILE,platz,farben,ART,glas,lage,serie,stoffe,fehlend,teilVon,satz,farbe,toenung,takt,hoer(f){hoerer.add(f);return()=>hoerer.delete(f);},hole,
  get wahl(){const w={};for(const p in platz)if(platz[p].wunsch)w[p]=platz[p].wunsch;return w;},
  get faerbt(){return gleitet.size>0;},
  get laedt(){for(const p in platz)if(platz[p].wunsch!==platz[p].satz)return true;return false;},
  /** Umbauteil, das ein Bauteil trägt oder ersetzt: {name,text,satz,ganz} oder null */
  info(p){let best=null;for(const q in platz){const z=platz[q];if(z.aus||!z.teil)continue;const n=z.knoten.filter(k=>k.p===p).length;if(n&&(!best||TEILE[q].includes(p.name)))best={platz:q,name:z.teil.name,text:z.teil.text,satz:satz(z.satz)?.name||'',ganz:!p.meshes.some(m=>!m.userData.umbau)};}return best;},
  leer:p=>!p.meshes.length,
  /** ein Teil einsetzen, '' = Serie. Erst laden, dann in einem Zug tauschen; liefert false, wenn inzwischen etwas anderes gewählt wurde */
  async setze(p,s=''){const z=platz[p];if(!z||s&&!teilVon(p,s))return false;const nr=++z.nr;z.wunsch=s;fehlend.delete(p);sagen();if(z.satz===s)return true;try{const L=s?await hole(s,p):[];await bisFrei();if(nr!==z.nr)return false;tausche([[p,s,L]]);return true;}catch(e){if(nr!==z.nr)return false;z.wunsch=z.satz;fehlend.set(p,s);sagen();throw e;}},
  /** mehrere Plätze auf einmal, ein Bild: {front:'strecke',heck:''}. false, wenn etwas nicht geladen werden konnte (U.fehlend) */
  async mehrere(w){const L=Object.entries(w).filter(([p,s])=>platz[p]&&(!s||teilVon(p,s))),nr=L.map(([p,s])=>{platz[p].wunsch=s;fehlend.delete(p);return++platz[p].nr;});sagen();const G=await Promise.all(L.map(([p,s])=>s&&platz[p].satz!==s?hole(s,p).catch(()=>null):[]));await bisFrei();
   const T=[];L.forEach(([p,s],i)=>{const z=platz[p];if(nr[i]!==z.nr||z.satz===s)return;if(!G[i]){z.wunsch=z.satz;fehlend.set(p,s);return;}T.push([p,s,G[i]]);});tausche(T);if(!T.length)sagen();return!L.some(([p],i)=>!G[i]);},
  /** ganzer Satz: alle Plätze, die er hat; die übrigen gehen auf Serie, wenn rest=true */
  ganz(id,rest=true){const w={};for(const p of PLAETZE)if(teilVon(p.id,id))w[p.id]=id;else if(rest)w[p.id]='';return U.mehrere(w);},
  hoehe(y){lage.y=Math.min(.12,Math.max(-.06,+y||0));versatz();kern.layout();sagen();},
  /** Lage je Abschnitt: 'auto' wie eingestellt, 'serie' Serienhöhe und -spur, 'cockpit' siehe oben. Liefert, um wie viel sich der Boden dabei bewegt */
  stelleLage(art,k=1){const c=art==='cockpit',v=lage.cockpit?-lage.hub:0;lage.an=art!=='serie';lage.k=k;lage.cockpit=c;return(c?-lage.hub:0)-v;},
  stand(){return{wahl:U.wahl,farben:{...farben},art:{...ART},glas:{...glas},hoehe:lage.y};},
  /** nur Farben, Tönung und Höhe eines Stands, sofort */
  faerbe(s={},o={}){for(const w in FARBEN)if(s.farben?.[w]||farben[w]||gleitet.size)farbe(w,s.farben?.[w]||null,s.art?.[w],o);toenung(s.glas?.seite??null,s.glas?.vorn??null,o);U.hoehe(s.hoehe||0);},
  async lade(s={},o={}){U.faerbe(s,o);const w={};for(const p of PLAETZE)w[p.id]=s.wahl?.[p.id]||'';return U.mehrere(w);},
  serienmaessig(o){return U.lade({},o);},
  async alsSerie(f){if(!still++)verstecke();try{return await f();}finally{if(!--still){zeige();for(const k of wartet.splice(0))k();}}}};
 return U;
}
