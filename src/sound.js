let burstNoise;
function noise(len,freq,volume,when=0,q=.65){
  if(!soundOn||audioContext?.state!=='running')return;
  const ac=audioContext,t=ac.currentTime+when;
  if(!burstNoise){burstNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*1.2),ac.sampleRate);
    const a=burstNoise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  src.buffer=burstNoise;f.type='lowpass';f.Q.value=q;f.frequency.setValueAtTime(freq,t);
  f.frequency.exponentialRampToValueAtTime(Math.max(70,freq*.12),t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  src.connect(f);f.connect(g);g.connect(mode==='play'?gameBus:audioGain);src.start(t,Math.random()*.12);src.stop(t+len+.01);
  trackCue(src,[src,f,g]);
}
function tone(start,end,len,type,volume,offset=0){
  if(!soundOn||audioContext?.state!=='running')return;
  const t=audioContext.currentTime+offset,osc=audioContext.createOscillator(),g=audioContext.createGain(),filter=audioContext.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=2300;osc.type=type;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(Math.max(12,end),t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(filter);filter.connect(g);g.connect(mode==='play'?gameBus:audioGain);osc.start(t);osc.stop(t+len+.012);trackCue(osc,[osc,filter,g]);
}

const gunClips=[
  ['sidearm'],['rifleA','rifleB'],['drumBuck'],['marksman'],['heavy'],['launch'],['gatA','gatB'],['grenadeLaunch'],['antiReport']
];
const reportLevels=[.79,.73,.92,.86,1,.90,.60,.81,1.02],roundTake=new Uint8Array(weapons.length);
function weaponReport(i){
  const variants=gunClips[i];if(!variants)return;
  const pick=roundTake[i]++%variants.length;
  playSample(variants[pick],weaponBus,reportLevels[i],{rate:.975+.05*Math.random(),pan:.035});
  if(i===2)playSample('bolt',weaponBus,.13,{delay:.066,rate:1.48,pan:.16});
  if(i===7)playSample('shell',weaponBus,.22,{delay:.11,rate:.91,pan:.14});
  if(i===8)playSample('bolt',weaponBus,.32,{delay:.37,rate:.77,pan:.15});
  if(i===4)playSample('bolt',weaponBus,.23,{delay:.31,rate:.85,pan:.12});
  const t=audioContext.currentTime,gain=ambientBus.gain;
  gain.cancelScheduledValues(t);gain.setTargetAtTime(.54,t,.016);gain.setTargetAtTime(1,t+.10,.21);
}
function sound(kind,value=0){
  if(!soundOn||audioContext?.state!=='running')return;
  if(kind==='shot'){weaponReport(value);return;}
  if(kind==='blast'||kind==='grenadeBlast'){
    playSample(kind==='blast'?'detonation':'grenadeImpact',weaponBus,kind==='blast'?1.04:.91,{position:value||undefined,reference:16,rate:.95+.075*Math.random()});return;
  }
  if(kind==='reload'||kind==='latch'||kind==='switch'||kind==='dry'){
    const i=weaponIndex;
    if(kind==='reload'){
      playSample('mag',weaponBus,.38,{pan:.13,rate:i===2||i===4||i===8?.86:1});
      if(i===7)playSample('shell',weaponBus,.27,{delay:.35,rate:.74,pan:.20});
    }else if(kind==='latch'){
      playSample(i===7?'shell':'bolt',weaponBus,.35,{pan:.12,rate:i>=4?.85:1.04});
    }else{
      playSample(kind==='dry'?'shell':'mag',weaponBus,kind==='dry'?.19:.21,{pan:.10,rate:kind==='dry'?1.48:.86});
    }
    return;
  }
  if(kind==='hurt'){tone(111,44,.20,'sine',.34);noise(.10,585,.21);return;}
  if(kind==='level'||kind==='clear'){const base=kind==='level'?357:254;[1,1.26,1.5].forEach((n,i)=>tone(base*n,base*n,.19,'sine',.13,.085*i));return;}
  if(kind==='pickup'){tone(490,710,.13,'sine',.10);tone(720,870,.09,'sine',.075,.075);return;}
  if(kind==='lift'){noise(.81,1510,.29);tone(187,312,.63,'sine',.12);return;}
  if(kind==='wave'){tone(244,209,.12,'sine',.10);tone(244,209,.12,'sine',.095,.16);return;}
  if(kind==='hot'){playSample('bolt',weaponBus,.24,{rate:.72});return;}
}
