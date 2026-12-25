// Ein Fahrzustand und eine Bedienung für die ganze Seite. Einbinden in einem Bereich (technik.js, fahren.js):
//  import {antrieb,bedienfeld,motorBild,getriebeBild} from './antrieb.js';
//  kern.haken.takt.push(antrieb.takt)                     rechnet einmal je Bild, auch wenn mehrere Bereiche es aufrufen; true = neu zeichnen
//  const feld=bedienfeld(el,{station:'getriebe'})         motor | kupplung | getriebe | antriebsstrang | pedale | fahren; beim Verlassen feld.weg()
//  motorBild(nodes,dt,{kern}) und getriebeBild(nodes,dt)  stellen die geladenen Teile, wenn antrieb.takt() true geliefert hat
//  feld.frei(kern.free())                                 freie Fläche ohne die Pedale (Handy quer)
export {antrieb,bildtempo,GANGNAME} from './antrieb-kern.js';
export {bedienfeld,STATION} from './antrieb-feld.js';
export {motorBild,getriebeBild,brennraum,gasstoff,gangTeile,loeseBild,TAKTFARBE} from './antrieb-bild.js';
