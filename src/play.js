const player={feet:v3(),yaw:0,pitch:0,hp:100,vx:0,vy:0,vz:0,ground:true};
const held=new Set(),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='title',modeVersion=0,worldReady=false,loadProblem='',activeIsland=0,flight=null,gate,elapsed=0,kills=0,level=1,xp=0,stats=freshStats();
let shootHeld=false,aimHeld=false,switchAt=0,hitUntil=-1,hintUntil=-1,feedUntil=-1,feedRows=[],damageFlash=0,spawnGrace=0;
let lastHeatHud=-1,lastHud=-1,lastFrame=0,everLocked=false,pointerPending=false;
let pixelTarget=1,slowFrames=0,fastFrames=0;
function adaptResolution(delta){
  if(delta<.003||delta>.8)return;
  slowFrames=delta>.045?slowFrames+1:Math.max(0,slowFrames-1);
  fastFrames=delta<.021?fastFrames+1:0;
  const maxScale=Math.min(devicePixelRatio||1,1.42);
  let next=pixelTarget;
  if(slowFrames>=42)next=Math.max(.72,pixelTarget-.16);
  else if(fastFrames>=300)next=Math.min(maxScale,pixelTarget+.12);
  if(next!==pixelTarget){pixelTarget=next;renderer.setPixelRatio(next);slowFrames=fastFrames=0;}
}
const timeLabel=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t)%60).padStart(2,'0');
function notice(msg,duration=2.4){const el=byId('hint');el.textContent=msg;el.hidden=false;hintUntil=elapsed+duration;}
function combatLine(msg){
  feedRows=feedRows.filter(x=>x.end>elapsed);feedRows.push({msg,end:elapsed+1.15});if(feedRows.length>2)feedRows.shift();
  const el=byId('feed');el.textContent=feedRows.map(x=>x.msg).join('\n');el.hidden=false;feedUntil=elapsed+1.15;
}
function updateShield(){
  byId('hp-limit').textContent='/ '+stats.maxHP;byId('hp').textContent=Math.ceil(player.hp);const bar=byId('shield-bar');bar.style.width=clamp(100*player.hp/stats.maxHP,0,100)+'%';
  const low=player.hp<stats.maxHP*.3;bar.style.background=low?'var(--danger)':'var(--signal)';
  bar.closest('.vitals').classList.toggle('low',low);byId('critical').hidden=!low;
}
function capture(){
  const canvas=byId('view');
  if(!canvas.requestPointerLock||document.pointerLockElement===canvas||pointerPending)return;
  try{pointerPending=true;const got=canvas.requestPointerLock();if(got?.then)got.then(()=>{pointerPending=false;},()=>{pointerPending=false;});else setTimeout(()=>pointerPending=false,250);}
  catch{pointerPending=false;}
}
function setMode(next){
  mode=next;modeVersion++;clearInput();const playing=next==='play',dialog=['briefing','paused','won','lost'].includes(next);
  document.body.dataset.screen=next;document.body.classList.toggle('playing',playing);
  const cover=byId('cover');cover.hidden=next!=='title'&&next!=='briefing';cover.inert=next!=='title';
  byId('view').inert=!playing;byId('hud').hidden=!playing;byId('modal').hidden=!dialog;
  if(!playing){if(document.pointerLockElement)document.exitPointerLock();everLocked=false;}
  setGameAudioMode(playing);
}
function resume(){
  if(!worldReady)return;unlockAudio();setMode('play');lastFrame=performance.now();byId('view').focus({preventScroll:true});capture();
}
function pause(){
  if(mode!=='play')return;setMode('paused');showCommand();
}
const bestKey='windward-blackout-best-six-sites';
function readBest(key=bestKey){try{return JSON.parse(localStorage.getItem(key))||null;}catch{return null;}}
function showBest(){
  const current=readBest(),b=current||readBest('windward-blackout-best-v2'),el=byId('best');el.hidden=!b;
  if(b)el.textContent=(current?'个人最佳　':'五波战役纪录　')+(b.win?'撤离成功  '+timeLabel(b.time):'第 '+b.wave+' 波')+'  ·  击败 '+b.kills+' 只';
}
function finish(win){
  if(mode!=='play')return;
  setMode(win?'won':'lost');const old=readBest(),result={win,wave:waveIndex+1,kills,time:Math.floor(elapsed)};
  if(!old||(win&&!old.win)||(win&&old.win&&result.time<old.time)||(!old.win&&!win&&(kills>old.kills||kills===old.kills&&result.wave>old.wave))){
    try{localStorage.setItem(bestKey,JSON.stringify(result));}catch{}
  }
  showCommand();if(win)sound('clear');showBest();
}
function resetRun(){
  clearInput();while(foes.length)recycleActor(foes.length-1);clearOrdnance();stats=freshStats();
  activeIsland=0;waveIndex=-1;flight=null;elapsed=0;kills=0;xp=0;level=1;feedRows=[];resetSoundScene();
  Object.assign(player,{yaw:0,pitch:0,hp:100,vx:0,vy:0,vz:0,ground:true});player.feet.copy(checkpoint(0));
  previousWeapon=0;hitSound=0;lastHitSound=killUntil=-2;heat=spin=ads=kick=bobPhase=lookSway=damageFlash=0;hot=false;reloadState=null;switchAt=0;
  lastDry=lastHeatHud=lastHud=hintUntil=hitUntil=feedUntil=-9;spawnGrace=1.40;
  weapons.forEach((w,i)=>{ammo[i]={in:capacity(i),spare:w.res};readyAt[i]=0;});
  beacons.forEach((_,i)=>setRelay(i,false));for(const g of hordeGates)poseHordeGate(g,0,0);
  activateLights(0);faceForward();chooseGun(1,false);
  byId('scope').hidden=byId('feed').hidden=byId('hint').hidden=byId('marker').hidden=true;byId('damage').style.opacity=0;
  camera.fov=65;camera.updateProjectionMatrix();byId('hit-confirm').hidden=byId('action-meter').hidden=true;syncCamera();updateShield();updateXP();updateBoss();updateHands(0,false);startWave(0);
}
function begin(){if(!worldReady)return;resetRun();resume();notice('留意前方黄灯 · 尸潮从北闸进入',3.3);}
function targetMarker(){
  const m=byId('marker');let target,label,color;
  if(flight){m.hidden=true;return;}
  if(activeIsland===extractionSector){target=gate.clone().add(v3(0,.75,0));label='撤离';color='#adf4cb';}
  else if(beacons[activeIsland].lit){target=beacons[activeIsland].pad.clone().add(v3(0,1.14,0));label='接驳台';color='#adf4cb';}
  else if(!waveDone&&waveIndex>=0&&(spawnIndex<waves[waveIndex].roster.length||foes.some(e=>e.hp>0&&e.entryPath))){
    target=hordeGates[activeIsland].marker;label='北闸入口';color='#ffd092';
  }
  else{
    const live=foes.filter(e=>e.hp>0);
    if(!live.length){m.hidden=true;return;}
    const nearest=live.reduce((a,b)=>player.feet.distanceToSquared(a.root.position)<player.feet.distanceToSquared(b.root.position)?a:b);
    target=nearest.root.position.clone().add(v3(0,nearest.def.height+.15,0));
    // Warn only about enemies approaching outside the player's field of view.
    const visible=target.clone().project(camera);
    if(visible.z>0&&visible.z<1&&Math.abs(visible.x)<.89&&Math.abs(visible.y)<.88||(!nearest.air&&player.feet.distanceTo(target)>12)){m.hidden=true;return;}
    label=nearest.air?'裂翼蝠':'感染者';color='#edac86';
  }
  const dist=Math.round(player.feet.distanceTo(target)),rel=target.clone().sub(camera.position),local=rel.applyQuaternion(camera.quaternion.clone().invert()),proj=target.clone().project(camera);
  let px=proj.x,py=proj.y,side='';if(local.z>0||Math.abs(px)>.90){px=local.x>=0?.88:-.88;py=.03;side=local.x>=0?' ›':' ‹';}
  m.hidden=false;m.style.color=color;m.style.left=(50+clamp(px,-.89,.89)*50)+'%';m.style.top=(50-clamp(py,-.72,.77)*50)+'%';
  m.querySelector('span').textContent=label+' '+dist+' m'+side;
}
function resize(){
  if(!renderer||!camera||!viewCamera)return;
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=viewCamera.aspect=Math.max(.35,innerWidth/innerHeight);
  camera.updateProjectionMatrix();viewCamera.updateProjectionMatrix();
}
function renderScene(){renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(viewScene,viewCamera);}
function advance(dt){
  const n=Math.max(1,Math.ceil(dt/.027)),step=dt/n;
  for(let j=0;j<n&&mode==='play';j++){
    elapsed+=step;stepPlayer(step);if(mode!=='play')break;
    const walking=syncCamera();weaponStep(step);updateHands(step,walking);fxStep(step);
    enemiesStep(step);if(mode!=='play')break;campaignStep(step);
  }
  windTime.value=elapsed;windSocks.forEach((s,i)=>{s.rotation.y=-.55+Math.sin(elapsed*.82+i)*.16;s.rotation.z=.10*Math.sin(elapsed*1.91+i);});
  turbines.forEach(t=>t.rotation.y+=dt*2.45);
  for(const b of beacons){b.ring.rotation.z=elapsed*(b.lit?.91:.31);if(b.lit)b.flow.rotation.y=-elapsed*1.69;}
  syncCamera();poseGunLight();updateSightFeedback();playHitSound();setRotorSound(mode==='play'&&weaponIndex===6?spin:0);
  updateSoundScene(dt);animateNewMaps(activeIsland,elapsed);atmosphereStep(dt);byId('damage').style.opacity=damageFlash;damageFlash=Math.max(0,damageFlash-dt*1.25);
  if(elapsed-lastHud>.077){
    targetMarker();updateBoss();updateMission();textIfChanged('timer',timeLabel(elapsed));
    if(elapsed>beltUntil)byId('slots').hidden=true;
    if(elapsed>hintUntil)byId('hint').hidden=true;if(elapsed>feedUntil)byId('feed').hidden=true;lastHud=elapsed;
  }
}
function frame(now){
  requestAnimationFrame(frame);if(mode!=='play'||!worldReady)return;
  const delta=(now-lastFrame)/1000,dt=clamp(delta,0,.095);lastFrame=now;adaptResolution(delta);advance(dt);renderScene();
}
async function prepare(){
  renderer=new T.WebGLRenderer({canvas:byId('view'),antialias:true,alpha:false,powerPreference:'high-performance'});
  pixelTarget=Math.min(devicePixelRatio||1,1.42);renderer.setPixelRatio(pixelTarget);renderer.autoClear=false;renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.97;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const decoded=await Promise.all(Object.entries(ART).map(async([key,data])=>[key,await readImage(data)]));
  buildWorld(Object.fromEntries(decoded));initArsenal();initInfected();
  const is=terrain[extractionSector],gx=is.x+2,gz=is.z+2;gate=v3(gx,heightOn(is,gx,gz)+.12,gz);
  torus(scene,gate.x,gate.y+.02,gate.z,1.34,.055,mat.ice,true);
  for(const dx of [-1.35,1.35]){const lamp=groupAt(gate.x+dx,gate.y,gate.z);cyl(lamp,0,.29,0,.08,.11,.58,mat.dark,12);sphere(lamp,0,.61,0,.10,mat.ice);}
  weapons.forEach((w,i)=>{const s=document.createElement('span'),k=document.createElement('b'),n=document.createElement('span'),icon=new Image();
    s.className='slot';s.title=(i+1)+' '+w.name;k.textContent=i+1;n.textContent=w.short;
    icon.alt='';icon.src=weaponProfiles[i];s.append(k,icon,n);byId('slots').append(s);});
  initFX();resize();player.feet.copy(checkpoint(0));faceForward();syncCamera();atmosphereStep(0);
  worldReady=true;
}
const prepared=prepare().catch(err=>{
  loadProblem=String(err?.message||err);console.error(err);const el=byId('problem');el.hidden=false;
  el.textContent=/webgl|context/i.test(loadProblem)?'此设备未能启动 WebGL 2。请用开启硬件加速的桌面浏览器打开。':'场景加载失败，请重新打开游戏。';
  byId('start').disabled=true;byId('start').querySelector('span').textContent='无法进入';
  if(mode==='briefing'){byId('primary').disabled=true;byId('primary').querySelector('span').textContent='无法进入';byId('modal-copy').textContent=el.textContent;}
});
async function deploy(button){
  const entryVersion=modeVersion;unlockAudio();
  if(!worldReady){
    button.disabled=true;button.querySelector('span').textContent='正在载入…';await prepared;
    if(!worldReady)return;
    button.disabled=false;button.querySelector('span').textContent='进入隔离区';
  }
  if(modeVersion===entryVersion)begin();
}
byId('start').addEventListener('click',e=>deploy(e.currentTarget));
byId('primary').addEventListener('click',e=>mode==='paused'?resume():deploy(e.currentTarget));
byId('restart').addEventListener('click',begin);
installInterface();installControls(byId('view'));byId('view').inert=true;
window.addEventListener('resize',resize);showBest();syncAudio();requestAnimationFrame(frame);

