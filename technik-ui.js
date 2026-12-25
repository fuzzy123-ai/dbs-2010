// Bedienelemente für den Bereich Technik
export const el=(t,c,txt,p)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;p?.append(e);return e;};
export const nb='\u00a0';
const NF=[0,1,2].map(d=>new Intl.NumberFormat('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false}));
export const zahl=(x,d=0)=>NF[d].format(Math.abs(x)<10**-d/2?0:x);
export function knopf(p,txt,fn,{druck,cls,name}={}){const b=el('button',cls||'',txt,p);b.type='button';if(name)b.setAttribute('aria-label',name);if(druck!==undefined)b.setAttribute('aria-pressed',!!druck);b.onclick=()=>fn(b);return b;}
export const gedrueckt=(b,an)=>{const s=String(!!an);if(b.getAttribute('aria-pressed')!==s)b.setAttribute('aria-pressed',s);};
/** Schieberegler mit Namen und Wert: setze(v) von außen, on(v) bei Bedienung */
export function regler(p,{name,von=0,bis=1,schritt=.01,wert=0,zeige=v=>zahl(v,2),on,cls=''}){
 const l=el('label','regler '+cls,null,p),k=el('span','rn',name,l),o=el('output','',null,l),i=el('input','',null,l);i.type='range';i.min=von;i.max=bis;i.step=schritt;i.setAttribute('aria-label',name);let alt;
 const zeig=v=>{const t=zeige(v);if(t!==alt){alt=t;o.textContent=t;i.setAttribute('aria-valuetext',t);}};
 const fuell=()=>i.style.setProperty('--p',((i.value-von)/(bis-von)*100).toFixed(1)+'%');i.oninput=()=>{const v=+i.value;fuell();zeig(v);on(v);};const r={l,i,o,k,setze(v){if(document.activeElement!==i||Math.abs(+i.value-v)>schritt)i.value=v;fuell();zeig(v);}};i.value=wert;fuell();zeig(wert);return r;}
/** Zeile Name/Wert, schreibt nur bei Änderung */
export function anzeige(p,name){const d=el('div','wert',null,p);el('span','',name,d);const b=el('b','',null,d);let alt;return{d,setze(t){if(t!==alt){alt=t;b.textContent=t;}}};}
/** seitlich rollende Reihe; data-more sagt dem CSS, wo es weitergeht */
export function reihe(p,name,cls=''){const r=el('div','reihe '+cls,null,p);r.setAttribute('role','group');r.setAttribute('aria-label',name);const k=()=>{const m=(r.scrollLeft>4?'l':'')+(r.scrollLeft+r.clientWidth<r.scrollWidth-4?'r':'');if((r.dataset.more||'')!==m)r.dataset.more=m;};r.addEventListener('scroll',k,{passive:true});new ResizeObserver(k).observe(r);r.kanten=k;return r;}
export function insBild(b){const r=b.closest('.reihe');if(!r||r.scrollWidth<=r.clientWidth+1)return;const R=r.getBoundingClientRect(),q=b.getBoundingClientRect();if(q.left<R.left+38)r.scrollLeft-=R.left+38-q.left;else if(q.right>R.right-38)r.scrollLeft+=q.right-R.right+38;}
