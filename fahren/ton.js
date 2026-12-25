// Hupe: zwei Töne wie bei einem Doppelhorn, im Browser erzeugt. Lautstärke folgt dem Drücken, beim Loslassen klingt sie sofort ab.
let a=null,laut=null;
export function hupton(an){
 if(an&&!a){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;
  try{a=new C();}catch{return false;}
  laut=a.createGain();laut.gain.value=0;const tief=a.createBiquadFilter();tief.type='lowpass';tief.frequency.value=2600;tief.Q.value=.8;const hoch=a.createBiquadFilter();hoch.type='highpass';hoch.frequency.value=260;
  for(const[f,v]of[[415,.5],[522,.42]]){const o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.value=f;g.gain.value=v;o.connect(g).connect(tief);o.start();}
  tief.connect(hoch).connect(laut).connect(a.destination);}
 if(!a)return false;if(an&&a.state==='suspended')a.resume();
 const t=a.currentTime;laut.gain.cancelScheduledValues(t);laut.gain.setTargetAtTime(an?.16:0,t,an?.012:.03);clearTimeout(hupton.uhr);if(!an)hupton.uhr=setTimeout(()=>a.suspend(),400);
 return true;
}
