let rotorVoice=null,hitSound=0,lastHitSound=-2,killUntil=-2,hadMotionFeedback='';
function setRotorSound(spinAmount){
  const ac=audioContext;
  if(!ac||ac.state!=='running'||!soundOn||mode!=='play')spinAmount=0;
  if(spinAmount<.035){
    if(rotorVoice){
      const {osc,ratchet,gain,filter}=rotorVoice;rotorVoice=null;
      const t=ac.currentTime;gain.gain.setTargetAtTime(.0001,t,.018);
      osc.stop(t+.09);ratchet.stop(t+.09);
      ratchet.onended=()=>{osc.disconnect();ratchet.disconnect();filter.disconnect();gain.disconnect();};
    }
    return;
  }
  if(!rotorVoice){
    const osc=ac.createOscillator(),gain=acGain(ac,weaponBus,.0001),filter=ac.createBiquadFilter();
    const ratchet=ac.createBufferSource();ratchet.buffer=sampleBuffer('rotor');ratchet.loop=true;
    osc.type='triangle';filter.type='lowpass';filter.frequency.value=530;
    osc.connect(filter);filter.connect(gain);ratchet.connect(gain);osc.start();ratchet.start();
    rotorVoice={osc,ratchet,gain,filter};
  }
  ramp(rotorVoice.osc.frequency,36+83*spinAmount,.055);
  ramp(rotorVoice.ratchet.playbackRate,.50+1.38*spinAmount,.05);
  ramp(rotorVoice.gain.gain,.12*spinAmount,.035);
}
function confirmHit(kill){
  hitUntil=elapsed+(kill?.245:.15);if(kill)killUntil=hitUntil;
  hitSound=Math.max(hitSound,kill?2:1);
  const mark=byId('hit-confirm');mark.hidden=false;mark.classList.toggle('kill',elapsed<killUntil);
}
function playHitSound(){
  if(!hitSound)return;
  if(elapsed-lastHitSound>.052||hitSound===2){
    const killed=hitSound===2;lastHitSound=elapsed;
    noise(killed?.14:.083,killed?1180:1620,killed?.32:.23);
    tone(killed?134:172,killed?47:67,killed?.12:.069,'sine',killed?.26:.16);
    if(killed)noise(.055,2450,.11,.033);
  }
  hitSound=0;
}
function spreadFor(i){
  const base=weapons[i].spread||0;if(!base)return 0;
  const travel=clamp(Math.hypot(player.vx,player.vz)/8.2,0,1);
  return base*(1-.52*ads)*(1+.24*travel+.28*Math.min(1,kick)+(!player.ground?.23:0));
}
function updateSightFeedback(){
  const k=weaponIndex,cross=byId('cross'),zoomLens=Math.tan(camera.fov*Math.PI/360);
  const gap=clamp(3.6+(innerHeight*.5/zoomLens)*spreadFor(k)+Math.min(1,kick)*5.3-1.7*ads,2,34);
  const diam=String(Math.round(gap)*2+12)+'px';
  if(cross.style.width!==diam){cross.style.width=diam;cross.style.height=diam;}
  cross.classList.toggle('focused',(k===3||k===4||k===8)&&ads>.74);
  byId('hit-confirm').hidden=elapsed>=hitUntil;
  let label='',percent=0,kind='';
  if(reloadState){label='装填';kind='reload';percent=clamp((elapsed-reloadState.start)/(reloadState.end-reloadState.start),0,1);}
  else if(k===6&&hot){label='冷却';kind='heat';percent=clamp((1-heat)/.74,0,1);}
  else if(k===6&&aimHeld&&!shootHeld&&!held.has('KeyF')&&spin>.04){
    label=spin>=.69?'预旋就绪':'预旋';kind='spin';percent=Math.min(1,spin/.69);
  }
  const el=byId('action-meter');el.hidden=!label;
  if(label){
    const value=Math.round(percent*100);
    const key=kind+':'+label+':'+value;
    if(key!==hadMotionFeedback){
      el.dataset.kind=kind;byId('action-name').textContent=label;byId('action-fill').style.transform='scaleX('+percent.toFixed(3)+')';
      el.setAttribute('aria-label',label);el.setAttribute('aria-valuenow',value);hadMotionFeedback=key;
    }
  }else hadMotionFeedback='';
}

