function hordeWave(sector,title,limit,interval,rest,groups){
  const roster=groups.flatMap((group,g)=>Array.from(group,(type,i)=>({
    type,beat:i%3,lane:(i+(group.includes('x')?2:g))%3,groupEnd:i===group.length-1
  })));
  return {sector,title,limit,interval,rest,roster};
}
const waves=[
  hordeWave(0,'检疫线失守',8,.57,1.65,['wwrw','wwrw','rwwr']),
  hordeWave(0,'奔袭',11,.47,1.45,['wrwrw','bwrww','rrwwr','wbfwr']),
  hordeWave(1,'夜班车队',14,.40,1.30,['wwrbwr','rfwbww','bwrwrw','wrfbwr','wbrrbw']),
  hordeWave(1,'封锁破裂',17,.34,1.20,['bwwrrwr','rfwbwrw','wwbrrbw','rbrwfrr','wbwrbrw','brrwfbr']),
  hordeWave(2,'潮渠漫入',15,.41,1.28,['wrwrrw','wrbrww','rwfrww','bwwrrw','rwrfbw']),
  hordeWave(2,'泵房回声',17,.35,1.19,['rbwwrr','wwbrfw','brrwrw','rfwrbw','wbrrwb','rwbrwr']),
  hordeWave(3,'远道来客',17,.37,1.19,['wwrfrw','rrwwbr','fwwrrb','wrbrrw','rfrbww','brwrrb']),
  hordeWave(3,'末班货列',18,.32,1.12,['rrwbwrf','rbwrrww','frbwrwr','rrwwbbr','wbrrfwr','brrwbrr']),
  hordeWave(4,'余火未熄',18,.34,1.15,['bwrwrrw','wrbwrbf','rbwwbrr','wwbrfwr','brrwbwr','wbrwbrw']),
  hordeWave(4,'浇铸夜班',19,.31,1.10,['bwrwfrwr','rrbwwbwr','wrbfrwbr','brrwbwrw','wbrwwbrf','rrwbwrbr']),
  hordeWave(5,'零号信号',20,.30,1.10,['wbrwrwwr','bwfwrbwr','rrbwfrbr','xbwrrbww','brrwfbrr','wbrwrbrw','brwfrbwr'])
];
let waitingRoster=[];
const typeCode={f:'flyer',w:'walker',r:'runner',b:'brute',x:'boss'};
const gateLead=1.35;
let waveIndex=-1,waveKills=0,spawnIndex=0,spawnAt=0,waveStartedAt=0,groupExitAt=0,intermission=0,waveDone=false;
const freshStats=()=>({maxHP:100,damage:1});
function xpGoal(rank=level){return 60+(rank-1)*35+100*Math.max(0,rank-2);}
function updateXP(){
  byId('rank').textContent='LV '+String(level).padStart(2,'0');byId('xp-count').textContent=xp+' / '+xpGoal()+' XP';
  byId('damage-stat').textContent='伤害 ×'+stats.damage.toFixed(2);
  byId('xp-bar').style.width=Math.min(100,100*xp/xpGoal())+'%';
}
function gainXP(n,title){
  xp+=n;
  const before=level;
  while(xp>=xpGoal()){
    xp-=xpGoal();level++;
    stats.damage*=1.18;stats.maxHP+=25;
    player.hp=Math.min(stats.maxHP,player.hp+45);
  }
  if(level>before){updateShield();sound('level');}
  combatLine(title+'  +'+n+' XP');updateXP();
}
function setRelay(i,yes){
  const b=beacons[i];b.lit=yes;b.flow.visible=yes;b.mat.color.setHex(yes?0x93e7bd:0x69858b);
  b.mat.emissive.setHex(yes?0x72edbe:0x658087);b.mat.emissiveIntensity=yes?1.95:.38;
}
function startWave(i){
  waveIndex=i;waveKills=0;spawnIndex=0;intermission=0;waveDone=false;
  waitingRoster=waves[i].roster.slice();waveStartedAt=elapsed;spawnAt=elapsed+gateLead;groupExitAt=0;
  if(!i||waves[i-1].sector!==waves[i].sector)fieldStock(waves[i].sector);
  updateMission();sound('wave');
}
function spawnEnemy(){
  const g=hordeGates[activeIsland],inlet=g.inlet;
  const airFull=foes.filter(e=>e.air&&e.hp>0).length>=2;
  const at=waitingRoster.findIndex(m=>m.type!=='f'||!airFull);
  if(at<0)return false;
  const member=waitingRoster[at],kind=typeCode[member.type];
  if(kind==='flyer'){
    spawnFlyer(member.lane);waitingRoster.splice(at,1);spawnIndex++;
    if(waveIndex===1)notice('北闸上空 · 裂翼蝠出现',2.4);
    return member;
  }
  if(foes.some(e=>!e.air&&e.hp>0&&Math.hypot(e.root.position.x-inlet.x,e.root.position.z-inlet.z)<.91))return false;
  const path=g.paths[member.lane];
  // Stagger the hidden entrance, then let up to three neighbours clear the same door together.
  if(!member.beat||groupExitAt-elapsed<1.8)groupExitAt=elapsed+(waveIndex===0?3.72:3.26);
  const e=spawnActor(kind,inlet.x,inlet.z,path);
  e.entrySpeed=clamp(path.length/(groupExitAt+member.beat*.08-elapsed),2.05,4.65);
  animateActor(e,0,false,player.feet.distanceTo(e.root.position));waitingRoster.splice(at,1);spawnIndex++;
  if(kind==='boss'){notice('北闸发现零号感染体',3);creatureVoice('bossEnter',e);}
  return member;
}
function campaignStep(dt){
  const g=hordeGates[activeIsland];if(!g||waveIndex<0)return;
  stepHordeGate(g,dt,!waveDone&&!flight,elapsed-waveStartedAt);
  if(flight)return;
  const w=waves[waveIndex];
  if(waveDone){if(intermission&&elapsed>=intermission)startWave(waveIndex+1);return;}
  const living=foes.reduce((n,e)=>n+(e.hp>0),0);
  if(spawnIndex<w.roster.length&&elapsed>=spawnAt&&living<w.limit&&g.lift>=.98){
    const member=spawnEnemy();
    if(member){
      const breather=living<3?Math.min(.80,w.rest):w.rest;
      spawnAt=elapsed+(member.groupEnd?breather:w.interval);
      updateMission();
    }else spawnAt=elapsed+.08;
    return;
  }
  if(spawnIndex<w.roster.length||living>0)return;
  waveDone=true;resupply(1);player.hp=Math.min(stats.maxHP,player.hp+12);updateShield();sound('clear');
  if(waves[waveIndex+1]?.sector===activeIsland){
    intermission=elapsed+4.5;notice('区域暂时安全 · 弹药已补充',2.7);
  }else{setRelay(activeIsland,true);notice('接驳台已通电 · 靠近绿色气流柱',3.3);}
  updateMission();
}
function updateMission(){
  textIfChanged('area',terrain[activeIsland].name);
  const w=waves[waveIndex],combat=activeIsland<extractionSector&&!flight&&!!w;
  byId('enemy-count').hidden=!combat||waveDone;byId('wave-ticks').hidden=!combat;
  if(flight){textIfChanged('progress','接驳中');textIfChanged('task','前往'+terrain[activeIsland+1].name);return;}
  if(activeIsland===extractionSector){textIfChanged('progress','撤离');textIfChanged('task','前往测风站门口的绿色接应灯');return;}
  if(!w)return;
  const ticks=byId('wave-ticks'),phase=String(waveIndex)+(waveDone?'-clear':'');
  if(ticks.dataset.phase!==phase){
    Array.from(ticks.children).forEach((bar,i)=>{bar.className=i<waveIndex||i===waveIndex&&waveDone?'done':i===waveIndex?'current':'';});
    ticks.dataset.phase=phase;
  }
  textIfChanged('progress','尸潮 '+(waveIndex+1)+' / '+waves.length);textIfChanged('remaining',Math.max(0,w.roster.length-waveKills));
  let order='守住北闸';
  if(beacons[activeIsland].lit)order=activeIsland===extractionSector-1?'前往接驳台撤离':'前往绿色接驳台';
  else if(waveDone)order='下一波还有 '+Math.max(1,Math.ceil(intermission-elapsed))+' 秒';
  else if(!spawnIndex)order='北闸警报';
  textIfChanged('task',order);
}
function updateBoss(){
  const e=foes.find(o=>o.kind==='boss'&&o.hp>0);byId('boss').hidden=!e;
  if(e)byId('boss-bar').style.width=100*e.hp/e.max+'%';
}

