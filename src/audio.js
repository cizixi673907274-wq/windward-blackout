/* CC0 recording sources for this offline mix:
   Tabasco — Gunshot Sounds (https://opengameart.org/content/gunshot-sounds)
   StarNinjas — 16 Monster Growls (https://opengameart.org/content/16-monster-growls)
   rubberduck — 80 CC0 creature SFX, packs 1 and 2 (https://opengameart.org/content/80-cc0-creature-sfx)
   Additional vocals: OpenGameArt "Monster snarls", "Monster or beast sounds", "Big scary troll sounds", "Alien Sounds".
   The SKS take is archived in ZERO_FRAME at b32748fb61 as ak_fire_real.ogg (https://github.com/xssl9/ZERO_FRAME/blob/b32748fb61/ASSET_CREDITS.md).
   Additional foley: OpenGameArt "Explosion", "25 CC0 bang / firework SFX", "75 CC0 breaking / falling / hit sfx".
   Source clips and credits: https://github.com/Ollie1o1/3d_shooter/blob/main/assets/sfx/CREDITS.md
   Weapon reports, creature performances, wings and room responses are mixed for Windward. */
let audioContext,audioGain,masterGain,gameBus,gunPresence,weaponBus,creatureBus,ambientBus,roomSend,roomNode,roomSector=-1,windGain,soundOn=true;
const activeCues=new Set();
function trackCue(source,nodes){
  const cue={source,nodes};activeCues.add(cue);
  const release=()=>{source.onended=null;activeCues.delete(cue);for(const node of nodes)node.disconnect();};
  cue.stop=()=>{try{source.stop();}catch{}release();};
  source.onended=release;
  if(activeCues.size>18)activeCues.values().next().value.stop();
}
const decodedSounds=new Map(),activeSounds=new Set(),impulses=new Map();
const mixLevels={weapon:1,creature:1};
try{
  soundOn=localStorage.getItem('windward-audio')!=='off';
  const saved=JSON.parse(localStorage.getItem('windward-mix')||'{}');
  for(const key of Object.keys(mixLevels))if(Number.isFinite(saved?.[key]))mixLevels[key]=clamp(saved[key],0,1);
}catch{}
function ramp(param,value,time=.03){
  param.setTargetAtTime(value,audioContext.currentTime,time);
}
function syncAudio(){
  const el=byId('sound');el.setAttribute('aria-pressed',String(soundOn));el.setAttribute('aria-label',soundOn?'关闭声音':'开启声音');
  byId('sound-label').textContent=soundOn?'声音开启':'声音关闭';byId('menu-audio').checked=soundOn;
  if(!masterGain)return;
  ramp(masterGain.gain,soundOn?.87:0,.008);
  ramp(weaponBus.gain,mixLevels.weapon);ramp(creatureBus.gain,mixLevels.creature);
  if(!soundOn){resetSoundScene();setRotorSound(0);}
}
function initMixSliders(){
  for(const key of Object.keys(mixLevels)){
    const el=byId(key+'-volume'),output=byId(key+'-value');
    const paint=()=>{
      output.value=el.value+'%';el.setAttribute('aria-valuetext',output.value);el.style.setProperty('--value',output.value);
    };
    el.value=Math.round(mixLevels[key]*100);paint();
    el.addEventListener('input',()=>{
      mixLevels[key]=el.valueAsNumber/100;paint();syncAudio();
      try{localStorage.setItem('windward-mix',JSON.stringify(mixLevels));}catch{}
    });
  }
}
function acGain(ac,to,value){
  const gain=ac.createGain();gain.gain.value=value;if(to)gain.connect(to);return gain;
}
function setRoom(sector,flush=false){
  if(!audioContext||(!flush&&sector===roomSector))return;
  roomSector=sector;
  const ac=audioContext;
  if(roomNode){roomSend.disconnect(roomNode);roomNode.disconnect();roomNode=null;}
  let response=impulses.get(sector);
  if(!response){
    // Short, asymmetric reflections from the station walls, then a diffuse outdoor tail.
    const duration=sectorProfiles[sector].echo;
    const count=Math.ceil(duration*ac.sampleRate);response=ac.createBuffer(2,count,ac.sampleRate);
    let seed=7821+sector*291;
    for(let ch=0;ch<2;ch++){
      const a=response.getChannelData(ch);let last=0;
      for(let i=Math.floor(.032*ac.sampleRate);i<count;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        last=.53*last+.47*(seed/2147483648-1);
        const t=i/ac.sampleRate;a[i]=last*.022*Math.exp(-6.4*t/duration);
      }
      const taps=[[.041,.29],[.078,-.16],[.111,.105],[.163,.052]];
      for(const [delay,amplitude] of taps)a[Math.floor((delay*(.72+.7*duration)+ch*.006)*ac.sampleRate)]+=amplitude;
    }
    impulses.set(sector,response);
  }
  roomNode=ac.createConvolver();roomNode.normalize=false;roomNode.buffer=response;
  roomSend.connect(roomNode);roomNode.connect(gameBus);
}
function unlockAudio(){
  try{
    if(!audioContext){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      const ac=audioContext=new AC();
      const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-9;limiter.knee.value=7;limiter.ratio.value=7;
      limiter.attack.value=.002;limiter.release.value=.105;
      masterGain=acGain(ac,ac.destination,0);audioGain=acGain(ac,limiter,.95);limiter.connect(masterGain);
      gameBus=acGain(ac,audioGain,mode==='play'?1:0);roomSend=acGain(ac,null,.51);
      gunPresence=acGain(ac,gameBus,1);weaponBus=acGain(ac,gunPresence,mixLevels.weapon);creatureBus=acGain(ac,gameBus,mixLevels.creature);
      gunPresence.connect(roomSend);creatureBus.connect(roomSend);ambientBus=acGain(ac,gameBus,1);setRoom(activeIsland);
      const count=ac.sampleRate*3,air=ac.createBuffer(1,count,ac.sampleRate),samples=air.getChannelData(0);let last=0;
      for(let i=0;i<count;i++){last=last*.975+(Math.random()-.5)*.125;samples[i]=last*(.67+.17*Math.sin(i/count*TAU)+.13*Math.cos(i/count*2*TAU));}
      const flow=ac.createBufferSource(),filter=ac.createBiquadFilter();flow.buffer=air;flow.loop=true;filter.type='lowpass';filter.frequency.value=1350;
      windGain=acGain(ac,ambientBus,mode==='play'?.10:0);flow.connect(filter);filter.connect(windGain);flow.start();syncAudio();
    }
    if(audioContext.state==='suspended'||audioContext.state==='interrupted')audioContext.resume().catch(()=>{});
  }catch{}
}
function sampleBuffer(name){
  if(decodedSounds.has(name))return decodedSounds.get(name);
  const packed=recordedAudio.clips[name];if(!packed)return null;
  const bytes=atob(packed),buf=audioContext.createBuffer(1,bytes.length/2,recordedAudio.rate),a=buf.getChannelData(0);
  for(let i=0,j=0;i<a.length;i++,j+=2){
    const n=bytes.charCodeAt(j)|(bytes.charCodeAt(j+1)<<8);a[i]=(n>=32768?n-65536:n)/32768;
  }
  decodedSounds.set(name,buf);return buf;
}
function listenerMix(pos,lift=0,reference=8,muffled=false){
  const dx=pos.x-camera.position.x,dy=pos.y+lift-camera.position.y,dz=pos.z-camera.position.z;
  const horizontal=Math.max(.001,Math.hypot(dx,dz)),distance=Math.max(.05,Math.hypot(dx,dy,dz));
  const cy=Math.cos(player.yaw),sy=Math.sin(player.yaw);
  const side=(dx*cy-dz*sy)/Math.max(1.4,distance),front=-(dx*sy+dz*cy)/horizontal;
  const falloff=1/(1+Math.pow(distance/reference,1.24));
  const cutoff=clamp(12700/(1+distance*.076)*(front<-.15?.70:1)*(muffled?.44:1),550,14800);
  return {pan:clamp(side*.93,-.93,.93),gain:falloff*(muffled?.73:1),cutoff};
}
function updateSoundPosition(v,instant=false){
  const p=v.actor?v.actor.root.position:v.position;if(!p)return;
  if(v.actor&&!v.actor.air&&(instant||elapsed>=v.checkCover)){
    v.blocked=!!v.actor.entryPath||!clearAttack(camera.position,p);v.checkCover=elapsed+.28;
  }
  const m=listenerMix(p,v.lift,v.reference,v.blocked);
  if(instant){
    if(v.stereo)v.stereo.pan.value=m.pan;
    v.filter.frequency.value=m.cutoff;v.volume.gain.value=m.gain*v.level;
  }else{
    if(v.stereo)ramp(v.stereo.pan,m.pan,.035);
    ramp(v.filter.frequency,m.cutoff,.05);ramp(v.volume.gain,m.gain*v.level,.045);
  }
}
function stopSample(v){
  if(!activeSounds.delete(v))return;
  v.source.onended=null;
  try{v.source.stop();}catch{}
  for(const n of [v.source,v.filter,v.stereo,v.volume])if(n)n.disconnect();
}
function playSample(key,bus,level,options={}){
  const ac=audioContext;if(!soundOn||!ac||ac.state!=='running'||mode!=='play')return null;
  const buffer=sampleBuffer(key);if(!buffer)return null;
  if(bus===weaponBus&&activeSounds.size>=16){
    const reports=Array.from(activeSounds).filter(v=>v.bus===weaponBus);
    if(reports.length>=16)stopSample(reports[0]);
  }
  const spatial=!!(options.actor||options.position);
  const source=ac.createBufferSource();source.buffer=buffer;source.playbackRate.value=options.rate||1;
  const volume=acGain(ac,bus,level);
  const filter=spatial?ac.createBiquadFilter():null;
  const stereo=ac.createStereoPanner&&(spatial||options.pan)?ac.createStereoPanner():null;
  if(filter){filter.type='lowpass';filter.Q.value=.6;}
  if(stereo)stereo.pan.value=options.pan||0;
  let tail=source;for(const node of [filter,stereo,volume])if(node){tail.connect(node);tail=node;}
  const v={key,bus,source,volume,filter,stereo,level,actor:options.actor,position:options.position?.clone(),lift:options.lift||0,
           reference:options.reference||8,priority:options.priority||0};
  if(spatial)updateSoundPosition(v,true);
  activeSounds.add(v);source.onended=()=>stopSample(v);
  source.start(ac.currentTime+(options.delay||0));
  return v;
}
function releaseVoice(e){
  for(const v of activeSounds)if(v.actor===e)stopSample(v);
}
function resetSoundScene(){
  for(const v of activeSounds)stopSample(v);
  for(const cue of activeCues)cue.stop();
  if(audioContext){
    setRoom(activeIsland,true);
    for(const bus of [ambientBus,gunPresence])if(bus){bus.gain.cancelScheduledValues(audioContext.currentTime);ramp(bus.gain,1);}
  }
  resetVoiceDirector();
}
function setGameAudioMode(playing){
  if(!gameBus)return;
  ramp(gameBus.gain,playing?1:0,.009);ramp(windGain.gain,playing?(flight?.24:.10):0,.12);
  if(!playing)resetSoundScene();
}

