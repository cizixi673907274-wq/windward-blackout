const effects=[], rockets=[], drops=[], fxPool={glow:[],mist:[],flame:[],spray:[],trace:[],spark:[],chip:[],bead:[],ring:[]}, dropPool={ammo:[],med:[]};
const fxDirection=v3(),obstacles=[],raycast=new T.Raycaster(),shotRay=new T.Ray(),axisUp=v3(0,1,0);
let tracerGeo, sparkGeo, ringGeo, burstLight, flashStrength=0, lastDry=-10;
function initFX(){
  initImpactFX();initShotArt();ringGeo=new T.RingGeometry(.84,1,32);
  tracerGeo=new T.CylinderGeometry(.80,.23,1,5);sparkGeo=new T.IcosahedronGeometry(1,0);
  scene.updateMatrixWorld(true);
  for(const obj of solids)obstacles.push({obj,box:new T.Box3().setFromObject(obj)});
  burstLight=new T.PointLight(0xffac61,0,12,2);scene.add(burstLight);
}
function fx(type,pos,color,size,life){
  if(effects.length>190)freeFX(0);
  let obj=fxPool[type].pop();
  if(!obj){
    if(type==='glow'||type==='mist'||type==='flame'||type==='spray')obj=new T.Sprite(new T.SpriteMaterial({map:type==='flame'?textures.combustion.clone():type==='spray'?sprayMap:type==='mist'?smokeSheet:lightBloom,blending:type==='glow'?T.AdditiveBlending:T.NormalBlending,transparent:true,depthWrite:false,toneMapped:false}));
    else obj=new T.Mesh(type==='trace'?tracerGeo:type==='ring'?ringGeo:sparkGeo,new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,toneMapped:false,side:type==='ring'?T.DoubleSide:T.FrontSide,
      blending:['trace','spark','ring'].includes(type)?T.AdditiveBlending:T.NormalBlending}));
    if(type==='flame'){
      const atlas=obj.material.map;atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping;atlas.repeat.set(.25,.25);atlas.needsUpdate=true;
    }
    if(type==='trace')obj.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying float tracerEnd;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntracerEnd=position.y+.5;');
      shader.fragmentShader='varying float tracerEnd;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(0.,.54,tracerEnd)*(1.-.64*smoothstep(.84,1.,tracerEnd));');
    };
    scene.add(obj);
  }
  if(type==='flame')obj.material.map.offset.set(0,.75);
  obj.visible=true;obj.position.copy(pos);obj.scale.setScalar(size);obj.material.color.setHex(color);obj.material.opacity=1;
  const item={type,obj,life,total:life,size,vel:v3(),cover:1};effects.push(item);return item;
}
function freeFX(i){const e=effects[i];e.obj.visible=false;fxPool[e.type].push(e.obj);effects.splice(i,1);}
function traceLine(a,b,color,thickness,life=.055){
  const d=b.clone().sub(a),len=d.length();if(len<.04)return;
  const e=fx('trace',a,color,thickness,life);e.start=a.clone();e.dir=d.multiplyScalar(1/len);e.range=len;e.streak=Math.min(len,Math.max(.25,Math.min(5.8,len*.24)));
  e.obj.position.addScaledVector(e.dir,e.streak*.5);e.obj.scale.set(thickness,e.streak,thickness);
  e.obj.quaternion.setFromUnitVectors(axisUp,e.dir);
}
function impact(pos,color,count=3,force=1){
  fx('glow',pos,color,.20*force,.10);
  for(let i=0;i<count;i++){
    const e=fx('spark',pos,color,between(.012,.037)*force,between(.13,.33)*Math.sqrt(force));
    e.vel.set(between(-2,2),between(.6,3.0),between(-2,2)).multiplyScalar(force);
  }
}
function flashAt(pos,power){
  burstLight.position.copy(pos);flashStrength=Math.max(flashStrength,power);
  burstLight.intensity=flashStrength;
}
function worldStop(origin,dir,max,contact=null){
  raycast.set(origin,dir);raycast.near=.012;raycast.far=max;let nearest=max;
  for(const ob of obstacles){
    if(!raycast.ray.intersectsBox(ob.box)||ob.box.distanceToPoint(origin)>nearest)continue;
    raycast.far=nearest;const hit=raycast.intersectObject(ob.obj,false)[0];if(hit&&hit.distance<nearest){nearest=hit.distance;if(contact){contact.object=hit.object;contact.face=hit.face;contact.instanceId=hit.instanceId;}}
  }
  return nearest;
}
function actorHits(origin,dir,max,allowBodies=false){
  shotRay.set(origin,dir);const matches=[],center=v3();
  for(const e of foes){
    if(e.hp<=0&&(!allowBodies||e.fall>1.55))continue;
    const radius=e.air?1.86:e.def.height*.70;
    e.root.localToWorld(center.set(0,e.air?.45:.51,0));
    if(center.distanceToSquared(origin)>(max+radius)**2||shotRay.distanceSqToPoint(center)>radius*radius)continue;
    const hit=traceBody(e,shotRay,max);if(hit)matches.push(hit);
  }
  return matches.sort((a,b)=>a.d-b.d);
}
function spawnDrop(type,pos){
  let root=dropPool[type].pop();
  if(!root){
    root=groupAt();box(root,0,.16,0,.54,.31,.36,type==='med'?mat.ivory:mat.green,.046);
    box(root,0,.32,0,.55,.055,.37,type==='med'?mat.ivory:mat.dark,.02);
    if(type==='med'){
      box(root,0,.185,.187,.19,.060,.012,mat.red);box(root,0,.185,.191,.065,.19,.012,mat.red);
      box(root,0,.354,0,.18,.014,.058,mat.red);box(root,0,.355,0,.058,.014,.18,mat.red);
    }else for(const s of [-1,1])box(root,s*.145,.18,0,.044,.34,.39,mat.brass,.006);
    bake(root);sceneryGlow(root,0,.04,0,type==='med'?0x75d8ad:0xe3ae65,.89,.56);
  }
  root.visible=true;root.position.copy(pos);drops.push({type,root,base:pos.y});
}
function removeDrop(i){const d=drops[i];d.root.visible=false;dropPool[d.type].push(d.root);drops.splice(i,1);}
function clearOrdnance(){
  clearBodyEffects();resetShotArt();
  while(rockets.length){const r=rockets.pop();scene.remove(r.obj);r.obj.material.dispose();}
  while(effects.length)freeFX(effects.length-1);while(drops.length)removeDrop(drops.length-1);
  flashStrength=0;if(burstLight)burstLight.intensity=0;
}
function hurt(amount){
  if(mode!=='play'||flight||elapsed<spawnGrace)return;
  player.hp=Math.max(0,player.hp-amount);damageFlash=.83;updateShield();sound('hurt');
  if(player.hp===0)finish(false);
}
function damageFoe(e,amount,hit=null,direction=null,blast=false){
  if(e.hp<=0){if(hit&&e.fall<1.55)woundHit(e,hit,direction,amount,blast);return false;}
  e.hp=Math.max(0,e.hp-amount);confirmHit(e.hp===0);creatureVoice(e.hp?'hurt':'death',e);
  if(hit)woundHit(e,hit,direction,amount,blast);
  if(e.hp>0){if(e.kind!=='boss')e.stun=Math.max(e.stun,amount>65?.25:.065);return false;}
  e.deadAt=elapsed;e.fall=0;e.attack=0;
  if(e.warning){scene.remove(e.warning);e.warning=null;}
  kills++;waveKills++;gainXP(e.def.xp,e.def.title);
  let dropAt=e.air?flyerDrop(e):e.root.position;
  if(e.entryPath){
    dropAt=e.entryPath.exit.clone();dropAt.z+=.35;
    dropAt.y=heightOn(terrain[activeIsland],dropAt.x,dropAt.z)+.06;
  }
  if(kills%4===0||e.kind==='brute'||e.kind==='boss')spawnDrop('ammo',dropAt);
  if(kills%6===0){const p=dropAt.clone();p.x+=.42;spawnDrop('med',p);}
  return true;
}
function detonate(pos,shotDamage=weapons[5].damage*stats.damage,incoming=null,grenade=false){
  const radius=grenade?3.65:5.0;
  if(grenade){
    const flame=fx('flame',pos,0xffe9c0,2.0,.33);flame.vel.y=1.1;
    fx('glow',pos,0xffc883,2.25,.19);impact(pos,0xecac64,11,1.03);
    for(let j=0;j<5;j++){const a=j*TAU/5,m=fx('mist',pos,0xa59782,.49,.68);
      m.vel.set(Math.sin(a)*1.9,1.1+Math.random(),Math.cos(a)*1.9);m.cover=.78;}
  }else{
    explosionVisual(pos,incoming);fx('glow',pos,0xffb45a,3.05,.25);fx('glow',pos,0xffeee0,1.3,.10);impact(pos,0xe48748,12,1.22);
  }
  flashAt(pos,(grenade?83:154)*(reduceMotion?.55:1));sound(grenade?'grenadeBlast':'blast',pos);let count=0;
  for(const e of foes){
    if(e.hp<=0&&e.fall>1.55)continue;
    const center=e.root.localToWorld(v3(0,.52,0)),d=pos.distanceTo(center);
    if(d>=radius)continue;
    const dir=center.clone().sub(pos).normalize(),start=pos.clone().addScaledVector(dir,.09);
    if(d>.72&&worldStop(start,dir,d)<d-.22)continue;
    const hit=explosionContact(e,pos,dir);
    if(damageFoe(e,shotDamage*(1-.62*d/radius),hit,dir,true))count++;
  }
  if(count>1)combatLine('爆炸连击 ×'+count);
}
function launchRocket(origin,dir,damage,grenade=false){
  const obj=new T.Mesh(sparkGeo,new T.MeshBasicMaterial({color:grenade?0xd8ae61:0xf4d6aa}));
  obj.scale.set(grenade?.079:.058,grenade?.079:.058,grenade?.14:.23);obj.position.copy(origin);
  obj.quaternion.setFromUnitVectors(v3(0,0,1),dir);scene.add(obj);
  const velocity=grenade?dir.clone().multiplyScalar(22):null;
  if(velocity)velocity.y+=1.55;
  rockets.push({obj,dir:dir.clone(),damage,life:grenade?3.2:2.5,trail:0,velocity});
}
function fxStep(dt){
  for(let i=rockets.length-1;i>=0;i--){
    const r=rockets[i],p=r.obj.position,grenade=!!r.velocity;
    let len=dt*31;
    if(grenade){
      const step=r.velocity.clone().multiplyScalar(dt);step.y-=5.4*dt*dt;r.velocity.y-=10.8*dt;
      len=step.length();r.dir.copy(step).normalize();r.obj.quaternion.setFromUnitVectors(v3(0,0,1),r.dir);
    }
    let wall=worldStop(p,r.dir,len);
    if(grenade&&r.dir.y<0){
      const is=terrain[activeIsland],end=p.clone().addScaledVector(r.dir,wall);
      if(distOn(is,end.x,end.z)<1&&end.y<=heightOn(is,end.x,end.z)){
        const above=p.y-heightOn(is,p.x,p.z),below=heightOn(is,end.x,end.z)-end.y;
        wall*=clamp(above/Math.max(.001,above+below),0,1);
      }
    }
    const target=actorHits(p,r.dir,wall)[0];
    r.life-=dt;const d=target?target.d:wall;p.addScaledVector(r.dir,d);r.trail-=dt;
    if(target||wall<len-.0001||r.life<=0){
      detonate(p.clone().addScaledVector(r.dir,-.12),r.damage,r.dir,grenade);scene.remove(r.obj);r.obj.material.dispose();rockets.splice(i,1);continue;
    }
    if(grenade){if(r.trail<=0){r.trail=.075;const puff=fx('mist',p,0xc4c2af,.073,.20);puff.cover=.29;puff.vel.y=.16;}continue;}
    if(r.trail<=0){r.trail=.042;const e=fx('mist',p,0xb9b6a7,.21,.62);e.vel.y=.38;e.vel.x=-.21;e.obj.material.rotation=Math.random()*TAU;
      fx('glow',p,0xffba66,.32,.085);}
  }
  for(let i=effects.length-1;i>=0;i--){
    const e=effects[i];e.life-=dt;if(e.life<=0){freeFX(i);continue;}
    const f=e.life/e.total;e.obj.material.opacity=f*(e.type==='mist'?.62:1);
    if(e.type==='spark'||e.type==='chip'||e.type==='bead'){
      e.vel.y-=(e.type==='bead'?9.4:7.6)*dt;e.obj.position.addScaledVector(e.vel,dt);
      if(e.type==='chip'){e.obj.rotation.x+=dt*7;e.obj.rotation.z+=dt*5;e.obj.scale.set(e.size,e.size*.66,e.size*.94);}
      else{const speed=e.vel.length();if(speed>.01)e.obj.quaternion.setFromUnitVectors(axisUp,fxDirection.copy(e.vel).multiplyScalar(1/speed));
        e.obj.scale.set(e.size*.72,e.size*(1+speed*(e.type==='spark'?.72:.19)),e.size*.72);}
    }
    if(e.type==='trace'){const travel=T.MathUtils.smoothstep(1-f,0,.85)*(e.range-e.streak);e.obj.position.copy(e.start).addScaledVector(e.dir,travel+e.streak*.5);}
    if(e.type==='ring'){e.obj.scale.setScalar(e.size*(1.02-.87*f));e.obj.material.opacity=f*f*.66;}
    if(e.type==='spray'){e.obj.position.addScaledVector(e.vel,dt);e.obj.scale.setScalar(e.size*(1.65-.84*f));e.obj.material.opacity=.94*f;}
    if(e.type==='mist'){e.obj.position.addScaledVector(e.vel,dt);const scale=e.size*(2.85-1.9*f);e.obj.scale.set(scale*1.30,scale,1);e.obj.material.opacity=Math.min(1,(1-f)*7)*f*.85*e.cover;e.obj.material.rotation+=dt*.37;}
    if(e.type==='flame'){
      const frame=Math.min(15,Math.floor((1-f)*16)),m=e.obj.material;m.map.offset.set((frame%4)*.25,(3-Math.floor(frame/4))*.25);
      e.obj.position.addScaledVector(e.vel,dt);e.obj.scale.setScalar(e.size*(1.90-1.12*f));
      m.opacity=Math.min(1,f*2.6);m.color.setRGB(.78+.22*f,.65+.35*f,.60+.40*f);
    }
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i],p=d.root.position;
    d.root.rotation.y=.3+elapsed*.38;p.y=d.base+.065+.037*Math.sin(3*elapsed+i);
    if(!flight&&player.feet.distanceTo(p)<1.65){
      if(d.type==='med'&&player.hp>=stats.maxHP)continue;
      if(d.type==='med'){player.hp=Math.min(stats.maxHP,player.hp+30);updateShield();notice('医疗包 · 恢复 30 生命',1.7);}
      else{resupply(.65);notice('回收补给 · 重武器弹药已补充',1.7);}
      sound('pickup');removeDrop(i);
    }
  }
  updateFragments(dt);updateBlood(dt);
  flashStrength*=Math.exp(-dt*8.5);burstLight.intensity=flashStrength<.1?0:flashStrength;
  worldPulse*=Math.exp(-dt*27);worldMuzzle.intensity=worldPulse>.05?worldPulse:0;gunPulse*=Math.exp(-dt*22);
}
function triggerShot(repeating=false){
  const i=weaponIndex,w=weapons[i],a=ammo[i];
  if(mode!=='play'||reloadState||flight||elapsed+1e-6<switchAt||elapsed+1e-6<readyAt[i])return false;
  if(i===6&&(hot||spin<.69))return false;
  if(!a.in){if(i===0||a.spare>0)reload();else if(elapsed-lastDry>.8){lastDry=elapsed;sound('dry');notice('弹药用尽 · 滚轮换枪',1.6);}return false;}
  const lateness=repeating&&elapsed-shotAt<w.interval+.052?clamp(elapsed-readyAt[i],0,.034):0;
  a.in--;readyAt[i]=elapsed+w.interval-lateness;shotAt=elapsed;
  if(!a.in)emptyReloadAt=elapsed+Math.min(.18,w.interval*.65);
  kick=Math.min(w.kick*1.56,kick*.57+w.kick);
  sideKick=clamp(sideKick*.45+(Math.random()-.5)*.065*w.kick,-.044,.044);
  if(i===6){heat=Math.min(1,heat+.027);if(heat>=.999){hot=true;sound('hot');}}
  updateAmmo();sound('shot',i);
  const origin=camera.position.clone(),dir=camera.getWorldDirection(v3()),muzzle=muzzleWorld(),shotDamage=w.damage*stats.damage;
  shotLight(muzzle,dir,i,a.in);
  if(i===5||i===7){const stop=worldStop(origin,dir,85),enemy=actorHits(origin,dir,stop)[0],target=origin.clone().addScaledVector(dir,enemy?enemy.d:stop);
    const passage=muzzle.clone().sub(origin),distance=passage.length();const start=worldStop(origin,passage.normalize(),distance)<distance-.01?origin:muzzle;
    launchRocket(start,target.sub(start).normalize(),shotDamage,i===7);return true;}
  const shots=w.pellets||1,shotSpread=spreadFor(i),heavy=(w.pierce||1)>1;let chained=0;
  for(let p=0;p<shots;p++){
    const aim=dir.clone(),spread=shotSpread;
    if(spread>0){const r=Math.sqrt(Math.random())*spread,ang=Math.random()*TAU;
      aim.add(v3(Math.cos(ang)*r,Math.sin(ang)*r,0).applyQuaternion(camera.quaternion)).normalize();}
    const contact={},limit=worldStop(origin,aim,100,contact),targets=actorHits(origin,aim,limit,true),pierce=w.pierce||1;
    let end=limit;
    for(let n=0;n<Math.min(pierce,targets.length);n++){
      const hit=targets[n],range=i===2?Math.max(.38,1-hit.d*.023):1;
      damageFoe(hit.e,shotDamage*hit.bonus*Math.pow(.85,n)*range,hit,aim);
      if(heavy)chained++;if(n===pierce-1)end=hit.d;
    }
    const dest=origin.clone().addScaledVector(aim,end);
    if((i!==2||p<3)&&(i!==6||a.in%2===0))traceLine(muzzle,dest,heavy?0xffdea2:0xe4b97c,heavy?.015:.007,heavy?.095:.048);
    if(limit<100&&Math.abs(limit-end)<.001&&(p<2||i!==2))surfaceStrike(contact,dest,aim,heavy||i===2);
  }
  if(chained>1)combatLine('贯穿 ×'+chained);return true;
}
function pressTrigger(){
  if(mode!=='play'||flight)return;
  finishReload();
  if(reloadState&&ammo[weaponIndex].in>0){reloadState=null;updateAmmo();}
  if(weaponIndex===6&&(hot||spin<.69))return;
  // A short, single-action buffer catches a tap just before the draw, cycle or empty reload finishes.
  queuedUntil=elapsed+(weaponIndex===0?.25:.185);
  syncCamera();
  if(triggerShot())queuedUntil=-1;
}
function weaponStep(dt){
  const i=weaponIndex,a=ammo[i],pressing=shootHeld||held.has('KeyF');
  finishReload();
  if(!flight&&!reloadState&&a.in===0&&(i===0||a.spare>0)&&elapsed>=emptyReloadAt)reload(true);
  if(i===6){
    const rev=(pressing||aimHeld)&&!hot&&!flight&&!reloadState&&elapsed>=switchAt;
    spin=clamp(spin+(rev?3.7:-2.7)*dt,0,1);
  }
  if(!flight&&!reloadState&&(i!==6||(!hot&&spin>=.69))){
    const buffered=queuedUntil>=elapsed;
    const sustained=pressing&&(i===1||i===6||controls.holdFire);
    if((buffered||sustained)&&triggerShot(!buffered&&sustained))queuedUntil=-1;
  }
  if(hot||i!==6||!pressing||reloadState){
    heat=Math.max(0,heat-(hot?.28:.21)*dt);
    if(hot&&heat<=.26)hot=false;
  }
  if(i===6&&elapsed-lastHeatHud>.055){lastHeatHud=elapsed;updateAmmo();}
}

