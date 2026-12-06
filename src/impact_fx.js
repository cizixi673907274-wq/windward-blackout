const fragments=[],droplets=[],stains=[];
const maxFragments=26,maxDroplets=112,maxStains=72;
let dropInstances,stainInstances,sprayMap;
const bloodTones=[0x8e1a26,0x9d1923,0x721825,0xa12631].map(hex=>new T.Color(hex));
const impactTransform=new T.Object3D(),decalNormal=v3(),planeNormal=v3(0,0,1);
function spatterTexture(airborne){
  const cv=document.createElement('canvas');cv.width=cv.height=160;
  const c=cv.getContext('2d');let seed=airborne?733:2201;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  if(airborne){
    const fog=c.createRadialGradient(80,80,1,80,80,55);fog.addColorStop(0,'rgba(255,255,255,.64)');fog.addColorStop(.45,'rgba(255,255,255,.28)');fog.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=fog;c.fillRect(0,0,160,160);
  }else{
    c.fillStyle='rgba(255,255,255,.89)';c.beginPath();
    for(let i=0;i<=56;i++){
      const a=i/56*TAU,r=36+7*Math.sin(5*a)+4*Math.sin(a*9+.6)+rand()*8;
      const x=78+Math.cos(a)*r*1.08,y=81+Math.sin(a)*r*.69;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
    c.closePath();c.fill();
  }
  for(let n=0;n<(airborne?165:96);n++){
    const a=rand()*TAU,r=Math.sqrt(rand())*67,rr=.50+(1-r/82)*(airborne?4.3:5)*rand();
    const x=79+Math.cos(a)*r,y=80+Math.sin(a)*r*(airborne?.92:.77);
    c.fillStyle='rgba(255,255,255,'+(.17+.78*rand())+')';c.beginPath();
    c.ellipse(x,y,rr*(.88+rand()*1.65),rr*.72,a,0,TAU);c.fill();
  }
  return new T.CanvasTexture(cv);
}
function initImpactFX(){
  sprayMap=spatterTexture(true);
  const tear=new T.SphereGeometry(1,10,8),points=tear.attributes.position;
  for(let i=0;i<points.count;i++){
    const y=points.getY(i),width=.74+.26*y;
    points.setXYZ(i,points.getX(i)*width,y<0?y*1.19:y*.90,points.getZ(i)*width);
  }
  tear.computeVertexNormals();
  dropInstances=new T.InstancedMesh(tear,standard(0xffffff,.31,.025),maxDroplets);
  dropInstances.setColorAt(0,bloodTones[0]);dropInstances.instanceColor.setUsage(T.DynamicDrawUsage);
  stainInstances=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:spatterTexture(false),color:0x84232a,transparent:true,opacity:.93,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false
  }),maxStains);
  for(const obj of [dropInstances,stainInstances]){
    obj.count=0;obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(obj);
  }
}
function bloodFloor(is,x,z){
  return Math.max(groundAt(x,z)+.012,heightOn(is,x,z)+.074);
}
function bloodStain(x,z,size){
  const island=islandAt(x,z);if(!island)return;
  if(stains.length===maxStains)stains.shift();
  const gx=(heightOn(island,x+.10,z)-heightOn(island,x-.10,z))/.20;
  const gz=(heightOn(island,x,z+.10)-heightOn(island,x,z-.10))/.20;
  decalNormal.set(-gx,1,-gz).normalize();
  impactTransform.quaternion.setFromUnitVectors(planeNormal,decalNormal);impactTransform.rotateZ(between(0,TAU));
  stains.push({pos:v3(x,bloodFloor(island,x,z),z),rotation:impactTransform.quaternion.clone(),size,life:between(18,26)});
}
function bloodBurst(at,direction,strong){
  const scale=strong?1.15:.68,back=direction.clone().multiplyScalar(-1);
  const cloud=fx('spray',at,strong?0xbb2630:0xaa2630,scale,strong?.30:.19);
  cloud.obj.material.rotation=between(-.5,.5);cloud.vel.copy(back).multiplyScalar(.75);cloud.vel.y+=.37;
  const count=strong?24:10;
  for(let i=0;i<count;i++){
    if(droplets.length===maxDroplets)droplets.shift();
    const vel=(i%3?back:direction).clone().multiplyScalar(between(.72,3.0)*scale);
    vel.x+=between(-1.8,1.8)*scale;vel.y+=between(.65,2.8)*scale;vel.z+=between(-1.7,1.7)*scale;
    const radius=(i<4?between(.018,.029):between(.005,.017))*scale;
    droplets.push({pos:at.clone(),vel,r:radius,tone:bloodTones[i%bloodTones.length],life:1.3,leavesMark:i===0});
  }
}
function updateBlood(dt){
  for(let i=droplets.length-1;i>=0;i--){
    const drop=droplets[i];drop.life-=dt;drop.vel.y-=10.8*dt;drop.pos.addScaledVector(drop.vel,dt);
    const is=islandAt(drop.pos.x,drop.pos.z);
    if(drop.life<=0||(is&&drop.pos.y<=bloodFloor(is,drop.pos.x,drop.pos.z))){
      if(drop.leavesMark&&is&&drop.life>0)bloodStain(drop.pos.x,drop.pos.z,between(.38,.69));
      droplets.splice(i,1);
    }
  }
  for(let i=0;i<droplets.length;i++){
    const d=droplets[i];impactTransform.position.copy(d.pos);
    decalNormal.copy(d.vel).normalize();impactTransform.quaternion.setFromUnitVectors(axisUp,decalNormal);
    impactTransform.scale.set(d.r,d.r*(1.12+d.vel.length()*.19),d.r);
    impactTransform.updateMatrix();dropInstances.setMatrixAt(i,impactTransform.matrix);dropInstances.setColorAt(i,d.tone);
  }
  dropInstances.count=droplets.length;
  if(droplets.length){dropInstances.instanceMatrix.needsUpdate=true;dropInstances.instanceColor.needsUpdate=true;}
  for(let i=stains.length-1;i>=0;i--){stains[i].life-=dt;if(stains[i].life<=0)stains.splice(i,1);}
  for(let i=0;i<stains.length;i++){
    const s=stains[i],size=s.size*Math.min(1,s.life/1.4);
    impactTransform.position.copy(s.pos);impactTransform.quaternion.copy(s.rotation);impactTransform.scale.set(size,size,1);
    impactTransform.updateMatrix();stainInstances.setMatrixAt(i,impactTransform.matrix);
  }
  stainInstances.count=stains.length;if(stains.length)stainInstances.instanceMatrix.needsUpdate=true;
}
function removeFragment(i){
  const f=fragments[i];scene.remove(f.obj);f.obj.geometry.dispose();fragments.splice(i,1);
}
function clearBodyEffects(){
  while(fragments.length)removeFragment(fragments.length-1);
  droplets.length=stains.length=0;dropInstances.count=stainInstances.count=0;
}
function detachPart(e,region,direction,power){
  if(region===torso||(e.missingParts&(1<<region)))return;
  const part=e.asset.layout.parts[region],n=part.sources.length;if(!n)return;
  if(fragments.length>=maxFragments)removeFragment(0);
  const geo=new T.BufferGeometry(),positions=new Float32Array(n*3),tints=new Float32Array(n*3);
  const p=v3(),center=v3(),color=e.woundGeo.attributes.color;
  e.root.updateMatrixWorld(true);
  for(let i=0;i<n;i++){
    const src=part.sources[i];e.mesh.getVertexPosition(src,p).applyMatrix4(e.mesh.matrixWorld);
    p.toArray(positions,i*3);center.add(p);
    tints[i*3]=color.getX(src);tints[i*3+1]=color.getY(src);tints[i*3+2]=color.getZ(src);
  }
  center.multiplyScalar(1/n);
  for(let i=0;i<n;i++)p.fromArray(positions,i*3).sub(center).toArray(positions,i*3);
  geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('color',new T.BufferAttribute(tints,3));
  geo.setAttribute('uv',part.uv.clone());geo.setIndex(part.indices.clone());
  geo.addGroup(0,part.surface.length,0);geo.addGroup(part.surface.length,part.seams.length,1);
  geo.computeVertexNormals();geo.computeBoundingSphere();
  const obj=new T.Mesh(geo,e.asset.damageMaterials);obj.castShadow=obj.receiveShadow=true;obj.position.copy(center);scene.add(obj);
  const vel=direction.clone().multiplyScalar(1.65+power*2.1);
  vel.x+=between(-1.05,1.05);vel.y+=between(1.7,3.2);vel.z+=between(-.72,.72);
  fragments.push({obj,vel,spin:v3(between(-8,8),between(-6,6),between(-7,7)),life:between(5.0,7.5),
    radius:clamp(geo.boundingSphere.radius*.48,.045,.23),landed:false,sleeping:false});
  e.missingParts|=1<<region;e.breakCount++;rebuildSkin(e);
}
function updateFragments(dt){
  for(let i=fragments.length-1;i>=0;i--){
    const f=fragments[i],p=f.obj.position;f.life-=dt;
    if(f.life<=0){removeFragment(i);continue;}
    if(f.life<.45)f.obj.scale.setScalar(Math.max(.012,f.life/.45));
    if(f.sleeping)continue;
    f.vel.y-=11.6*dt;
    const nextX=p.x+f.vel.x*dt,nextZ=p.z+f.vel.z*dt;
    if(!blockedAt(p.x,p.z,.04,p.y)&&blockedAt(nextX,nextZ,.04,p.y)){
      f.vel.x*=-.32;f.vel.z*=-.32;
    }else{p.x=nextX;p.z=nextZ;}
    p.y+=f.vel.y*dt;
    f.obj.rotation.x+=f.spin.x*dt;f.obj.rotation.y+=f.spin.y*dt;f.obj.rotation.z+=f.spin.z*dt;
    const floor=groundAt(p.x,p.z)+.07+f.radius;
    if(p.y<=floor&&f.vel.y<0){
      p.y=floor;
      if(!f.landed){f.landed=true;bloodStain(p.x,p.z,between(.40,.75));}
      f.vel.y*=-.23;f.vel.x*=.62;f.vel.z*=.62;f.spin.multiplyScalar(.45);
      if(f.vel.y<.55&&Math.hypot(f.vel.x,f.vel.z)<.8)f.sleeping=true;
    }
  }
}
function woundHit(e,hit,direction,damage,blast){
  if(e.air){woundFlyer(e,hit,direction,damage);return;}
  const fatal=e.hp<=0,side=hit.rest.x<0?0:1;
  const zone=hit.part===torso?(hit.rest.y<.39?leftLeg+side:leftChest+side):hit.part;
  const power=clamp(damage/95,.19,1.65);
  const cy=Math.cos(e.root.rotation.y),sy=Math.sin(e.root.rotation.y);
  const forward=direction.z*cy+direction.x*sy,lateral=direction.x*cy-direction.z*sy;
  if(!e.entryPath&&e.deadAt<0){
    const shove=(e.kind==='boss'?.34:e.kind==='brute'?.67:1)*power;
    e.pushX=clamp(e.pushX+direction.x*shove,-1.8,1.8);
    e.pushZ=clamp(e.pushZ+direction.z*shove,-1.8,1.8);
  }
  e.hitPitch=clamp(e.hitPitch+forward*(.16+.32*power),-.70,.70);
  e.hitRoll=clamp(e.hitRoll-lateral*(.18+.36*power)+(side?-.10:.10)*power,-.55,.55);
  if(fatal&&e.deadAt<0){e.fallPitch=forward<=0?-1:1;if(Math.abs(lateral)>.35)e.side=lateral>0?-1:1;}
  e.wear[zone]+=damage;
  const strong=blast||damage>=58||fatal,cut=e.wear[zone]>=(e.kind==='boss'?145:e.kind==='brute'?93:57);
  if(elapsed-e.lastSpray>.047||fatal){
    markSkin(e,hit.rest,strong?.15:.098);bloodBurst(hit.point,direction,strong);e.lastSpray=elapsed;
  }
  if(!cut&&!fatal)return;
  if(!fatal&&(zone===crown||e.breakCount>=2||(zone===leftLeg||zone===rightLeg)&&(e.missingParts&((1<<leftLeg)|(1<<rightLeg)))))return;
  if(!e.woundGeo)markSkin(e,hit.rest,.14);
  detachPart(e,zone,direction,power);
  if(blast&&fatal){
    for(const region of [leftArm+side,rightChest-side,leftLeg+(1-side)])detachPart(e,region,direction,power);
  }
}
function stepHitMotion(e,dt){
  if(Math.abs(e.pushX)+Math.abs(e.pushZ)<.018)return;
  const p=e.root.position,x=p.x+e.pushX*dt,z=p.z+e.pushZ*dt;
  if(!blockedAt(x,z,.34)&&distOn(terrain[activeIsland],x,z)<.988){p.x=x;p.z=z;}
  const drag=Math.exp(-dt*8.4);e.pushX*=drag;e.pushZ*=drag;
}
function explosionContact(e,origin,dir){
  const ray=new T.Ray(origin,dir),hit=traceBody(e,ray,12);
  if(hit)return hit;
  const rest=v3(.03,.59,.06),point=e.root.localToWorld(rest.clone());
  return {part:torso,rest,point};
}
