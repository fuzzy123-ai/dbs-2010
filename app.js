// Gemeinsame Kleinigkeiten für Seite, Bühne und alle Bereiche (technik.js, fahren.js, kraftweg.js). Keine Abhängigkeiten.
export const $=id=>document.getElementById(id);
export const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const app={mode:'seite',foto:null,entry:null,ziel:null,tief:'',sofort:false};       // sofort: für Prüfbilder ohne weiches Nachführen; tief: '' = Seite scrollt, sonst Name des Bereichs, der den ganzen Bildschirm hat
export const raum=()=>true;

// Höhe des 3D-Bildes. Am Handy fährt die Adressleiste beim Scrollen ein und aus: das Bild ist darum immer so hoch wie der größte sichtbare Ausschnitt (100lvh) und ändert sich dabei nicht.
// Alle Bereiche rechnen mit innerHeight. Damit Kamera, Schilder und Antippen zusammenpassen, liefert innerHeight auf dieser Seite die Bildhöhe.
let hoch=0,breit=0;export const messeBild=()=>{const v=$('view');hoch=v.clientHeight;breit=v.clientWidth;};
Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>hoch||document.documentElement.clientHeight});
// Ebenso innerWidth (das Bild ist 100vw breit): am Handy rechnet der Browser sonst bei jedem Lesen erst Stile und Anordnung der ganzen Seite aus, mehrmals je Bild
{const echt=innerWidth;Object.defineProperty(window,'innerWidth',{configurable:true,get:()=>breit||echt});addEventListener('resize',messeBild);}
export const sichthoehe=()=>document.documentElement.clientHeight;

/** Abstand von der Unterkante des Bildes bis zur Oberkante der Leiste (nur im Vollbildbereich) */
export const dockH=()=>app.tief?innerHeight-$('dock').getBoundingClientRect().top:0;
/** Kurze Meldung am unteren Rand; leer = weg. nochmal: Funktion für „Erneut versuchen“ */
export function say(text,anteil=null,nochmal=null){const m=$('meldung');m.hidden=!text;$('meldung-text').textContent=text||'';$('nochmal').hidden=!nochmal;$('nochmal').onclick=typeof nochmal==='function'?nochmal:null;}
/** gedrückte Taste in einer seitlich rollenden Reihe ins Bild holen, ohne die Seite zu bewegen */
export function reveal(b){for(let r=b.parentElement;r&&r!==document.body;r=r.parentElement){if(r.scrollWidth<=r.clientWidth+1||getComputedStyle(r).overflowX==='visible')continue;const R=r.getBoundingClientRect(),q=b.getBoundingClientRect();if(q.left<R.left+36)r.scrollLeft-=R.left+36-q.left;else if(q.right>R.right-36)r.scrollLeft+=q.right-R.right+36;}}
