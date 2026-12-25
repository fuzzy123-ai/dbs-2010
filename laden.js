// Einzige Stelle, an der die Seite Dateien holt. So kann später eine Fassung ohne Internet dieselben Dateien eingebettet mitbringen:
// globalThis.DBS_DATEIEN = {'dbs.glb': ArrayBuffer | Promise | data:-Adresse, …}, Schlüssel = Pfad relativ zur Seite.
const STILL=25000,basis=new URL('.',import.meta.url).href,laeuft=new Map();
const kurz=url=>{const u=new URL(url,basis).href;return u.startsWith(basis)?u.slice(basis.length):u;};
/** Datei als ArrayBuffer. melde(anteil 0..1, bytes); merken=true hält sie für einen zweiten Abruf fest */
export async function datei(url,{melde,laenge=0,merken=false}={}){
 const k=kurz(url);if(laeuft.has(k)){const l=laeuft.get(k);if(melde)l.hoerer.add(melde);return l.p;}
 const l={hoerer:new Set(melde?[melde]:[]),p:null};laeuft.set(k,l);const sag=(a,b)=>{for(const f of l.hoerer)f(a,b);};
 l.p=(async()=>{const drin=globalThis.DBS_DATEIEN?.[k];if(drin&&typeof drin!=='string')return await drin;
  const stop=new AbortController();let uhr;const lebt=()=>{clearTimeout(uhr);uhr=setTimeout(()=>stop.abort(),STILL);};
  try{lebt();const r=await fetch(drin||new URL(k,basis).href,{signal:stop.signal});if(!r.ok)throw new Error(k+' '+r.status);const alles=+r.headers.get('content-length')||laenge||5e6,rd=r.body.getReader(),teile=[];let da=0;
   for(;;){lebt();const{done,value}=await rd.read();if(done)break;teile.push(value);da+=value.length;sag(Math.min(.99,da/alles),da);}
   const b=new Uint8Array(da);let o=0;for(const t of teile){b.set(t,o);o+=t.length;}return b.buffer;}
  finally{clearTimeout(uhr);}})();
 l.p.then(()=>{if(!merken)laeuft.delete(k);},()=>laeuft.delete(k));return l.p;
}
