function startFlight(b){
  if(flight||!b.lit)return;
  queuedUntil=-1;
  resetSoundScene();flight={from:player.feet.clone(),to:checkpoint(activeIsland+1),t:0,span:2.55,heading:player.yaw,manual:false};
  const across=flight.to.clone().sub(flight.from),angle=Math.atan2(-across.x,-across.z)-player.yaw;flight.turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  if(windGain)windGain.gain.setTargetAtTime(.24,audioContext.currentTime,.28);
  player.vx=player.vz=player.vy=0;player.ground=false;
  notice('气流接驳 · '+terrain[activeIsland+1].name,2.3);sound('lift');updateMission();
}
function completeFlight(){
  player.feet.copy(flight.to);flight=null;while(foes.length)recycleActor(foes.length-1);clearOrdnance();if(windGain)windGain.gain.setTargetAtTime(.10,audioContext.currentTime,.4);activeIsland++;player.ground=true;
  player.hp=Math.min(stats.maxHP,player.hp+20);updateShield();spawnGrace=elapsed+2.0;
  activateLights(activeIsland); if(activeIsland<extractionSector)startWave(waveIndex+1);
  faceForward();updateMission();notice(activeIsland===extractionSector?'走到测风站门前的绿色接应灯':terrain[activeIsland].name+' · 留意前方北闸的警示灯',2.8);
}
function faceForward(){
  const b=beacons[activeIsland],goal=b?(b.lit?b.core:hordeGates[activeIsland].mouth):gate;
  const d=goal.clone().sub(player.feet.clone().add(v3(0,1.65,0)));
  player.yaw=Math.atan2(-d.x,-d.z);player.pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-.15,.13);
}
function groundAt(x,z){
  const is=islandAt(x,z);if(!is)return -1e4;
  let h=heightOn(is,x,z);
  const i=terrain.indexOf(is),b=beacons[i];
  if(b&&Math.hypot(x-b.pad.x,z-b.pad.z)<2.06)h=Math.max(h,b.pad.y+.02);
  return h;
}
function allowMove(x,z){
  return !blockedAt(x,z,.26,player.feet.y);
}
function stepPlayer(dt){
  if(held.has('ArrowLeft'))player.yaw+=dt*1.7;
  if(held.has('ArrowRight'))player.yaw-=dt*1.7;
  if(held.has('ArrowUp'))player.pitch=clamp(player.pitch+dt*1.2,-1.36,1.36);
  if(held.has('ArrowDown'))player.pitch=clamp(player.pitch-dt*1.2,-1.36,1.36);
  if(flight){
    flight.t+=dt;const q=clamp(flight.t/flight.span,0,1),a=q*q*(3-2*q);
    mixSectorWeather(activeIsland,activeIsland+1,a);
    if(!flight.manual&&!reduceMotion)player.yaw=flight.heading+flight.turn*T.MathUtils.smoothstep(flight.t,0,.90);
    player.feet.lerpVectors(flight.from,flight.to,a);player.feet.y+=Math.sin(q*Math.PI)*7.0;
    if(q>=1)completeFlight();return;
  }
  const forward=Number(held.has('KeyW'))-Number(held.has('KeyS')),side=Number(held.has('KeyD'))-Number(held.has('KeyA'));
  const length=Math.hypot(forward,side)||1,walkingSpeed=(aimHeld?3.0:held.has('ShiftLeft')||held.has('ShiftRight')?8.2:5.1);
  const ax=(Math.cos(player.yaw)*side-Math.sin(player.yaw)*forward)/length*walkingSpeed;
  const az=(-Math.sin(player.yaw)*side-Math.cos(player.yaw)*forward)/length*walkingSpeed;
  const smoothing=1-Math.exp(-dt*(player.ground?18:6));player.vx+=(ax-player.vx)*smoothing;player.vz+=(az-player.vz)*smoothing;
  const x=player.feet.x+dt*player.vx,z=player.feet.z+dt*player.vz;
  if(allowMove(x,player.feet.z))player.feet.x=x;if(allowMove(player.feet.x,z))player.feet.z=z;
  const terrainY=groundAt(player.feet.x,player.feet.z),oldY=player.feet.y;
  player.vy-=19*dt;player.feet.y+=player.vy*dt;
  if(player.feet.y<=terrainY+.075&&oldY>=terrainY-.41&&player.vy<=0){player.feet.y=terrainY;player.ground=true;player.vy=0;}else player.ground=false;
  if(player.feet.y<terrain[activeIsland].y-12){
    hurt(18);if(mode!=='play')return;
    player.feet.copy(checkpoint(activeIsland));player.vy=player.vx=player.vz=0;player.ground=true;spawnGrace=elapsed+2.25;faceForward();notice('已回到本岛停靠点 · 生命 −18',2.8);
  }
  const b=beacons[activeIsland];
  if(b?.lit&&player.feet.distanceTo(b.pad)<2.03)startFlight(b);
  if(activeIsland===extractionSector&&player.feet.distanceTo(gate)<2.15)finish(true);
}
function syncCamera(){
  const walking=player.ground&&Math.hypot(player.vx,player.vz)>.5;
  camera.position.copy(player.feet);camera.position.y+=1.65+(!reduceMotion&&walking?Math.sin(bobPhase*2)*.018:0);
  camera.rotation.set(player.pitch+(!reduceMotion?kick*.009:0),player.yaw,0,'YXZ');camera.updateMatrixWorld();
  return walking;
}
