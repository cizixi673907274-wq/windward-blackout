// One audible foreground voice at a time per infected. Attack cues can displace idle voices.
const voiceClips={
  breath:['breathA','breathB'],throat:['throatA','throatB'],distant:['farA','farB'],
  fast:['rushA','rushB'],strike:['throatA','rushA','throatB'],pain:['pain','gasp'],death:['fall','gasp'],
  heavy:['brute','throatB'],roar:['bellow','brute'],air:['airCall'],dive:['dive'],wing:['wing']
};
let nextListen=0,nextIdle=0,nextStrike=0,nextImpactVoice=0,nextWing=0,nextStructure=0,voiceSerial=0;
const lastVoiceClip=new Map();
function resetVoiceDirector(){
  nextListen=nextIdle=nextStrike=nextImpactVoice=nextWing=0;nextStructure=elapsed+7;lastVoiceClip.clear();
}
function resetVoice(e){
  e.vocalPitch=(e.air?1.02:.89)+Math.random()*.16;e.nextVocal=elapsed+.34+Math.random()*1.17;
  e.vocalOrder=++voiceSerial;e.lastVocal=-20;e.nextFlap=elapsed+.6;
}
function selectVoice(family){
  const clips=voiceClips[family];let index=Math.floor(Math.random()*clips.length);
  if(clips.length>1&&lastVoiceClip.get(family)===index)index=(index+1)%clips.length;
  lastVoiceClip.set(family,index);return clips[index];
}
function voiceBudget(actor,priority,wing=false){
  const voices=[];
  for(const v of activeSounds){
    if(v.bus!==creatureBus)continue;
    if(v.actor===actor&&((v.key==='wing')===wing)){
      if(v.priority>priority)return false;
      stopSample(v);
    }else voices.push(v);
  }
  if(voices.length<5)return true;
  const quietest=voices.reduce((a,b)=>a.priority<b.priority||a.priority===b.priority&&a.volume.gain.value<=b.volume.gain.value?a:b);
  if(quietest.priority>=priority)return false;
  stopSample(quietest);return true;
}
function creatureVoice(event,e){
  if(!soundOn||!creatureBus||audioContext.state!=='running'||mode!=='play'||flight||mixLevels.creature===0)return;
  const dist=camera.position.distanceTo(e.root.position);
  const heavy=e.kind==='boss'||e.kind==='brute';
  let family,level,priority,reference=8,rate=e.vocalPitch;
  switch(event){
    case 'idle':
      if(e.air||e.hp<=0||dist>46)return;
      if(e.entryPath||dist>13){family='distant';level=.80;reference=13;}
      else if(heavy){family='heavy';level=.70;rate*=.9;}
      else if(dist<5.8||e.kind==='runner'){family='breath';level=.71;}
      else{family='throat';level=.67;}
      priority=1;break;
    case 'attack':
      if(elapsed<nextStrike&&e.kind!=='boss')return;
      family=heavy?'roar':e.kind==='runner'?'fast':'strike';level=heavy?.87:.81;
      rate*=e.kind==='runner'?1.09:heavy?.92:1;priority=e.kind==='boss'?5:3;break;
    case 'hurt':case 'death':
      if(dist>26||elapsed<nextImpactVoice)return;
      family=event==='hurt'?'pain':'death';level=event==='hurt'?.45:.58;priority=event==='hurt'?1:2;break;
    case 'bossEnter':family='roar';level=1;reference=19;rate*=.88;priority=5;break;
    case 'airEnter':family='air';level=.75;reference=14;priority=3;break;
    case 'airDive':family='dive';level=.91;reference=17;priority=6;break;
    case 'wing':family='wing';level=.62;reference=10;priority=0;break;
    default:return;
  }
  if(!voiceBudget(e,priority,event==='wing'))return;
  const voice=playSample(selectVoice(family),creatureBus,level,{actor:e,lift:e.air?.45:e.def.height*.82,
    reference,priority,rate:rate*(.976+Math.random()*.048)});
  if(!voice)return;
  if(priority>=3){
    const t=audioContext.currentTime,level=gunPresence.gain;
    level.cancelScheduledValues(t);level.setTargetAtTime(priority>=5?.64:.77,t,.017);
    level.setTargetAtTime(1,t+(priority>=5?.52:.30),.13);
  }
  if(event==='wing')return voice;
  e.lastVocal=elapsed;e.nextVocal=elapsed+2.8+Math.random()*3.4;
  if(event==='attack')nextStrike=elapsed+.56;
  if(event==='hurt'||event==='death')nextImpactVoice=elapsed+(event==='death'?.29:.49);
  return voice;
}
function updateSoundScene(dt){
  if(!audioContext||mode!=='play'||!soundOn||audioContext.state!=='running')return;
  if(roomSector!==activeIsland)setRoom(activeIsland);
  if(elapsed<nextListen)return;nextListen=elapsed+.085;
  for(const v of activeSounds)if(v.actor||v.position)updateSoundPosition(v);
  if(flight||!dt||activeIsland>=extractionSector)return;
  if(!waveDone&&elapsed>=nextIdle){
    let selected=null,best=-Infinity;
    for(const e of foes){
      if(e.hp<=0||e.air||e.attack>0||elapsed<e.nextVocal)continue;
      const d=camera.position.distanceTo(e.root.position);
      const score=Math.min(5,elapsed-e.nextVocal)*1.75-d*.16+(e.kind==='boss'?1.7:0);
      if(score>best&&d<46){selected=e;best=score;}
    }
    if(selected){
      creatureVoice('idle',selected);
      nextIdle=elapsed+1.0+Math.random()*1.1;
    }else nextIdle=elapsed+.18;
  }
  if(elapsed>=nextWing){
    const airborne=foes.filter(e=>e.air&&e.hp>0&&e.state!=='diving'&&elapsed>=e.nextFlap);
    if(airborne.length){
      const e=airborne.reduce((a,b)=>camera.position.distanceToSquared(a.root.position)<camera.position.distanceToSquared(b.root.position)?a:b);
      creatureVoice('wing',e);e.nextFlap=elapsed+.95+Math.random()*.35;nextWing=elapsed+.80;
    }else nextWing=elapsed+.18;
  }
  if(elapsed>=nextStructure){
    const gate=hordeGates[activeIsland];
    if(gate)playSample('metal',ambientBus,.17,{position:gate.mouth,reference:13,rate:.54+.09*activeIsland});
    nextStructure=elapsed+10+Math.random()*9;
  }
}

