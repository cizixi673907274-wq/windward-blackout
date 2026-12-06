// The winged infected enter over the same north gate as the ground horde.
const flyerRay=new T.Raycaster(),flyerProbe=v3(),flyerDir=v3();
let flightMaterials;
function makeWing(parent,side){
  const wing=groupAt(.16*side,.46,.07,parent),wrist=v3(side*.66,.18,.37);
  const tips=[[1.55,-.07,.14],[1.34,-.15,-.24],[1.00,-.11,-.50],[.57,-.04,-.62],[.03,-.07,-.49]]
    .map(([x,y,z])=>v3(x*side,y,z));
  const pos=[],uv=[],idx=[],tints=[];
  const ribs=flightMaterials.bone;
  rod(wing,v3(),v3(side*.38,.073,-.025),.043,ribs);
  rod(wing,v3(side*.38,.073,-.025),wrist,.045,ribs);
  const fan=[v3(),...tips,v3()];
  for(let j=0;j<fan.length-1;j++){
    const a=fan[j],b=fan[j+1],base=pos.length/3,across=8,along=4;
    for(let row=0;row<=along;row++){
      const r=row/along;
      for(let col=0;col<=across;col++){
        const f=col/across,curve=Math.sin(f*Math.PI);
        const outer=a.clone().lerp(b,f);
        if(j>0&&j<fan.length-2)outer.lerp(wrist,.19*curve);
        const v=wrist.clone().lerp(outer,r);
        v.y-=.095*curve*Math.sin(r*Math.PI*.85);
        pos.push(v.x,v.y,v.z);uv.push(Math.abs(v.x)*1.7+.1,v.z*1.5+.5);
        const blood=.13+.20*curve+.19*r+.08*Math.sin(41*r+col*.9);
        tints.push(.36+blood,.20+blood*.50,.18+blood*.42);
        if(row&&col){const k=base+row*(across+1)+col;idx.push(k-across-2,k-1,k,k-across-2,k,k-across-1);}
      }
    }
  }
  put(wing,surfaceGeometry(pos,uv,idx,tints),flightMaterials.membrane);
  for(const tip of tips){const joint=wrist.clone().lerp(tip,.59);joint.y+=.049;
    rod(wing,wrist,joint,.022,ribs,7);rod(wing,joint,tip,.012,ribs,6);}
  bake(wing);wing.traverse(o=>{if(o.isMesh)o.userData.flyPart='wing';});return wing;
}
function makeFlyer(){
  if(!flightMaterials){
    flightMaterials={
      hide:standard(0x756b63,.79,.055,{map:textures.steel,bumpMap:textures.shotcloth,bumpScale:.012}),
      bone:standard(0x846d59,.56,.10,{map:textures.ivory}),
      membrane:standard(0xc0a38c,.68,.055,{map:textures.shotcloth,bumpMap:textures.shotcloth,bumpScale:.006,side:T.DoubleSide,vertexColors:true}),
      horn:standard(0x483531,.55,.08),eye:emission(0xff9960,1.9)
    };
  }
  const m=flightMaterials,root=groupAt(),body=groupAt(0,0,0,root),head=groupAt(0,.49,.39,body);
  sphere(body,0,.40,-.01,.35,m.hide,.77,.86,1.65);
  sphere(body,0,.39,-.33,.23,m.hide,.72,.76,1.52);
  for(const side of [-1,1]){
    sphere(body,.16*side,.47,.075,.18,m.hide,.78,.9,1.32);
    const hip=v3(side*.13,.30,-.22),heel=v3(side*.24,.12,-.43),claw=v3(side*.25,.025,-.67);
    rod(body,hip,heel,.051,m.hide);rod(body,heel,claw,.028,m.bone);
    rod(body,claw,v3(side*.30,.059,-.73),.013,m.horn);
    sphere(head,side*.113,.015,.134,.037,m.eye,.79,.72,.56);
    const ear=put(head,new T.ConeGeometry(.084,.30,7),m.horn,side*.123,.19,-.03);ear.rotation.z=-side*.34;ear.rotation.x=-.17;
    const fang=put(head,new T.ConeGeometry(.024,.101,6),m.bone,side*.060,-.094,.19);fang.rotation.z=Math.PI;
  }
  sphere(head,0,0,0,.19,m.hide,.88,.81,1.03);
  sphere(head,0,-.045,.13,.108,m.horn,.93,.55,1.1);
  bake(head);head.traverse(o=>{if(o.isMesh)o.userData.flyPart='head';});
  const signal=emission(0xb9583e,.38),throat=sphere(body,0,.332,.29,.117,signal,.92,.78,1.03);
  // Keep the warning pouch independently animated, with a stable body mesh for hit testing.
  body.remove(throat);bake(body);body.add(throat);
  const wings=[makeWing(body,-1),makeWing(body,1)],targets=[];root.traverse(o=>{if(o.isMesh){targets.push(o);o.castShadow=true;}});
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:lightBloom,color:0x0a1116,transparent:true,opacity:.17,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  return {air:true,kind:'flyer',def:breeds.flyer,root,body,wings,targets,throat,signal,shadow,start:v3(),home:v3(),goal:v3(),launch:v3(),velocity:v3()};
}
function spawnFlyer(lane){
  const is=terrain[activeIsland],mouth=hordeGates[activeIsland].mouth,e=pool.flyer.pop()||makeFlyer();
  const side=lane===1?1:lane===0?-1:(spawnIndex%2?1:-1);
  Object.assign(e,{hp:e.def.hp*(1+waveIndex*.075),age:0,deadAt:-1,fall:0,stun:0,phase:between(0,TAU),
    state:'arriving',t:0,side,usedStrike:false,lastSpray:-9,tilt:0,entryPath:null,attack:0,warning:null});
  e.max=e.hp;e.root.visible=e.shadow.visible=true;e.body.rotation.set(0,0,0);e.root.rotation.set(0,0,0);
  e.start.set(mouth.x+side*1.65,is.y+6.72,mouth.z-1.55);
  e.home.set(is.x+side*2.07,is.y+5.15,is.z-1.86);
  e.root.position.copy(e.start);e.root.scale.setScalar(1);e.velocity.set(0,0,0);e.nextAttack=1.05;
  resetVoice(e);foes.push(e);poseFlyer(e,0);creatureVoice('airEnter',e);return e;
}
function poseFlyer(e,dt){
  const beat=e.age*(e.state==='diving'?4.1:e.state==='charging'?8.4:12.0)+e.phase;
  const charging=e.state==='charging',dead=e.hp<=0,dive=e.state==='diving';
  e.tilt*=Math.exp(-dt*6.2);
  e.body.rotation.z=e.tilt+.10*Math.sin(beat*.29);e.body.rotation.x=(dive?.32:-.065)+.036*Math.cos(beat);
  e.wings.forEach((wing,i)=>{const side=i?1:-1;
    wing.rotation.z=side*(dead?.72:charging?.28+.12*Math.cos(beat):dive?-.24+.12*Math.sin(beat):.13+.62*Math.sin(beat));
    wing.rotation.y=side*(dead?.64:dive?.54:charging?-.08:.105*(1-Math.cos(beat)));
  });
  const glow=charging?.55+1.95*Math.min(1,e.t/.82):.20;
  e.signal.emissiveIntensity=dead?0:glow;e.throat.scale.set(.92*(charging?1.19:1),.78*(charging?1.18:1),1.03);
  const p=e.root.position,is=terrain[activeIsland],floor=heightOn(is,p.x,p.z);
  e.shadow.position.set(p.x,floor+.091,p.z);e.shadow.scale.set(1.35,.72,1);
  e.shadow.material.opacity=dead?.26:clamp(.31-(p.y-floor)*.037,.085,.28);
  e.root.updateMatrixWorld(true);
}
function seeFlightPath(from,to){
  flyerDir.copy(to).sub(from);const d=flyerDir.length();if(d<.05)return true;
  return worldStop(from,flyerDir.multiplyScalar(1/d),d)>=d-.10;
}
function leaveDive(e,interrupted=false){
  e.start.copy(e.root.position);e.state='returning';e.t=0;e.nextAttack=interrupted?3.75:2.85;
}
function stepFlyer(e,dt){
  const p=e.root.position,is=terrain[activeIsland];e.age+=dt;e.t+=dt;
  if(e.hp<=0){
    e.fall+=dt;e.velocity.y-=dt*9.9;p.addScaledVector(e.velocity,dt);
    const floor=flyFloor(p,is);if(p.y<=floor){p.y=floor;e.velocity.set(0,0,0);}
    e.root.rotation.z=e.side*Math.min(1.5,e.fall*2.8);
    if(e.fall>2.12)e.root.scale.setScalar(Math.max(.01,1-(e.fall-2.12)/.33));
    poseFlyer(e,dt);return e.fall>2.46;
  }
  if(e.state==='arriving'||e.state==='returning'){
    const coming=e.state==='arriving',u=clamp(e.t/(coming?2.0:1.60),0,1);
    const destination=coming?e.home:e.launch;
    p.lerpVectors(e.start,destination,T.MathUtils.smoothstep(u,0,1));
    if(coming)p.y+=.46*Math.sin(Math.PI*u);
    if(u===1){e.state='hover';e.t=0;}
  }else if(e.state==='hover'){
    const mix=1-Math.exp(-dt*2.8),x=e.home.x+Math.sin(e.age*1.16+e.phase)*1.12;
    p.x+=(x-p.x)*mix;p.z+=(e.home.z+.53*Math.cos(e.age*.90+e.phase)-p.z)*mix;
    p.y+=(e.home.y+.40*Math.sin(e.age*1.4+e.phase)-p.y)*mix;
    if(e.t>=e.nextAttack){
      e.nextAttack=e.t+.48;e.goal.copy(player.feet);e.goal.y+=1.18;
      const busy=foes.some(o=>o!==e&&o.air&&o.hp>0&&(o.state==='charging'||o.state==='diving'));
      if(!busy&&p.distanceToSquared(e.goal)<32*32&&seeFlightPath(flyerProbe.copy(p).addScaledVector(axisUp,.42),e.goal)){
        e.state='charging';e.start.copy(p);e.launch.copy(p);e.t=0;creatureVoice('airDive',e);notice('裂翼蝠即将俯冲',1.05);
      }
    }
  }else if(e.state==='charging'){
    if(e.t>=1.02){e.state='diving';e.t=0;e.usedStrike=false;e.start.copy(p);e.goal.y-=.42;
      e.diveTime=clamp(p.distanceTo(e.goal)/13.5,.42,1.25);}
  }else if(e.state==='diving'){
    const u=clamp(e.t/e.diveTime,0,1),next=flyerProbe.lerpVectors(e.start,e.goal,u);
    const start=p.clone().addScaledVector(axisUp,.42),end=next.clone().addScaledVector(axisUp,.42);
    if(!seeFlightPath(start,end)){leaveDive(e);poseFlyer(e,dt);return false;}
    p.copy(next);
    if(!e.usedStrike&&end.distanceToSquared(flyerDir.copy(player.feet).addScaledVector(axisUp,1.13))<.92*.92){e.usedStrike=true;hurt(e.def.hit);}
    if(u===1)leaveDive(e);
  }
  const focus=e.state==='charging'||e.state==='diving'?e.goal:player.feet;
  const face=Math.atan2(focus.x-p.x,focus.z-p.z);
  e.root.rotation.y+=Math.atan2(Math.sin(face-e.root.rotation.y),Math.cos(face-e.root.rotation.y))*(1-Math.exp(-dt*5));
  poseFlyer(e,dt);return false;
}
function flyFloor(p,is){
  const h=heightOn(is,p.x,p.z)+.075;
  for(const b of blockers)if(b.w&&Math.abs(b.x-p.x)<b.w&&Math.abs(b.z-p.z)<b.d&&p.y>=b.top-.32)return Math.max(h,b.top);
  return h;
}
function traceFlyer(e,ray,limit){
  flyerRay.ray.copy(ray);flyerRay.near=.008;flyerRay.far=limit;e.root.updateMatrixWorld(true);
  const h=flyerRay.intersectObjects(e.targets,false)[0];if(!h)return null;
  const part=h.object.userData.flyPart||'body';
  return {e,d:h.distance,bonus:part==='head'?1.45:1,part,point:h.point,rest:e.root.worldToLocal(h.point.clone())};
}
function woundFlyer(e,hit,dir,damage){
  if(elapsed-e.lastSpray>.075||e.hp<=0){bloodBurst(hit.point,dir,e.hp<=0||damage>=58);e.lastSpray=elapsed;}
  e.tilt=clamp(e.tilt+(hit.rest.x>0?-.48:.48),-.7,.7);
  if(e.hp<=0){if(e.deadAt<0)e.velocity.copy(dir).multiplyScalar(1.25);return;}
  if(e.state==='charging'&&(hit.part==='wing'||damage>=34))leaveDive(e,true);
}
function flyerDrop(e){
  const p=e.root.position.clone(),is=terrain[activeIsland];
  if(blockedAt(p.x,p.z,.3)||distOn(is,p.x,p.z)>.94){
    p.copy(hordeGates[activeIsland].paths[1].exit);p.z+=2;
  }
  p.y=groundAt(p.x,p.z)+.075;return p;
}

