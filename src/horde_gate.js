// The entry, its collision footprint and the approach paths share the same surveyed position on each deck.
const hordeGates=[];
const bay={dx:1.15,dz:-10.95,left:-2.64,right:4.82,back:-3.88,front:.16};
function insideBaySite(is,x,z,margin){
  if(!is.pad)return false;
  const dx=x-is.x-bay.dx,dz=z-is.z-(is.gateZ??bay.dz);
  return dx>bay.left-margin&&dx<bay.right+margin&&dz>bay.back-margin&&dz<bay.front+margin;
}
function buildHordeGate(is,index){
  const x=is.x+bay.dx,z=is.z+(is.gateZ??bay.dz),y=heightOn(is,x,z),roof=3.73,opening=2.40;
  const g=groupAt(x,y,z),mid=(bay.right+bay.left)*.5,width=bay.right-bay.left;
  const zMid=(bay.front+bay.back)*.5,depth=bay.front-bay.back;
  // A covered return on the right hides arrivals even when the yard is viewed from an oblique angle.
  for(const side of [bay.left+.12,bay.right-.12])box(g,side,1.61,zMid,.24,4.30,depth,mat.cement,.035);
  box(g,mid,1.61,bay.back+.09,width,4.30,.18,mat.quarantineLiner);
  box(g,mid,roof+.13,zMid,width+.21,.28,depth+.17,mat.dark,.035);
  const wing=(bay.right+opening)*.5;
  box(g,wing,1.63,.025,bay.right-opening,4.23,.22,mat.cladding);
  box(g,opening+.08,1.62,-.76,.16,4.18,1.69,mat.cladding);
  put(g,new T.PlaneGeometry(bay.right-opening-.17,3.18),mat.facadeB,wing,1.67,.147);
  for(const px of [-opening-.03,opening+.03]){
    box(g,px,1.70,.15,.17,4.08,.22,mat.duct,.019);
    for(let n=0;n<5;n++){
      const stripe=box(g,px,.40+n*.42,.267,.126,.15,.017,mat.brass);stripe.rotation.z=-.24;
    }
  }
  box(g,0,roof-.035,.13,opening*2+.35,.43,.43,mat.dark,.045);
  box(g,-.28,roof+.20,.32,3.82,.62,.095,mat.duct,.016);
  put(g,new T.PlaneGeometry(3.75,.55),signFace(is.gateLabel||'北侧隔离闸','QUARANTINE ACCESS',String(index+1).padStart(2,'0')),-.28,roof+.20,.373);
  const lightMat=emission(0xff7538,.12),lights=[];
  for(const px of [-1.86,1.86]){
    box(g,px,roof-.31,.27,.74,.16,.18,mat.dark,.02);
    box(g,px,roof-.31,.37,.61,.08,.034,lightMat,.014);
    lights.push(sceneryGlow(g,px,roof-.31,.40,0xff853e,1.07,.20));
  }
  // The dimmer inner frames give the open shutter a readable depth from across the yard.
  for(const railZ of [-.48,-1.76,-3.14]){
    box(g,0,3.36,railZ,opening*2-.16,.16,.17,mat.duct);
    for(const side of [-1,1]){
      if(side===1&&railZ< -2)continue; // Keep the turn from the covered feeder clear.
      const px=side*(opening-.15);
      box(g,px,1.64,railZ,.13,3.38,.15,mat.quarantineLiner);
      box(g,px,1.12,railZ+.087,.12,.24,.035,mat.amber,.011);
      box(g,px,2.87,railZ+.087,.12,.085,.035,mat.amber);
    }
  }
  for(const side of [-1,1]){
    box(g,side*(opening-.23),3.24,-1.72,.085,.043,2.77,mat.hot);
    for(let n=0;n<3;n++){
      const tx=x+side*(opening-.22-n*.28),tz=z+.30;
      const mark=box(g,tx-x,heightOn(is,tx,tz)-y+.079,.30,.118,.020,.32,mat.brass);
      mark.rotation.y=side*.48;
    }
  }
  bake(g);g.children.forEach(o=>{if(o.isMesh)solids.push(o);});
  const door=groupAt(0,roof-.18,.11,g),doorHeight=roof+.38;
  const panel=box(door,0,-doorHeight*.5,0,opening*2-.05,doorHeight,.103,mat.cladding);
  // The closed panel encloses the entire sweep, also serving as the raycast broad-phase bound.
  solids.push(panel);
  const ribs=groupAt(0,0,0,door);
  for(let n=1;n<=16;n++)box(ribs,0,-doorHeight*n/16,.065,opening*2-.08,.032,.036,mat.duct);
  box(ribs,0,-doorHeight+.10,.075,opening*2-.07,.12,.04,mat.brass);
  bake(ribs);
  blockers.push({x:x+mid,z:z+zMid,w:width*.5,d:depth*.5,bottom:y-2,top:y+roof+.28});
  const lanes=[-.98,.98,0],paths=lanes.map(offset=>{
    const points=[[3.69,-1.02],[3.67,-2.40],[3.10,-2.96],[1.72,-3.02],[offset+.32,-2.49],[offset,-1.53],[offset,1.14]];
    const curve=new T.CatmullRomCurve3(points.map(([dx,dz])=>v3(x+dx,0,z+dz)));
    return {curve,length:curve.getLength(),exit:curve.getPoint(1),offset};
  });
  hordeGates.push({door,lightMat,lights,paths,mouth:v3(x,y+1.50,z),
    marker:v3(x,y+roof+.54,z+.30),inlet:paths[0].curve.getPoint(0),lift:0});
}
function poseHordeGate(g,lift,light){
  if(g.lift!==lift){
    g.lift=lift;
    g.door.scale.y=1-.978*T.MathUtils.smoothstep(lift,0,1);
    g.door.updateWorldMatrix(true,true);
  }
  g.lightMat.emissiveIntensity=.13+light*3.0;
  for(const glow of g.lights)glow.material.opacity=.10+light*.72;
}
function stepHordeGate(g,dt,active,age){
  const opening=active&&age>.32;
  const lift=clamp(g.lift+dt*(opening?1.37:-1.58),0,1);
  const light=active?(age<2.1&&!reduceMotion?.53+.40*Math.cos(age*5.9):.65):0;
  poseHordeGate(g,lift,light);
}
function followGatePath(e,dt){
  const path=e.entryPath,p=e.root.position,oldX=p.x,oldZ=p.z;
  e.entryDistance=Math.min(path.length,e.entryDistance+e.entrySpeed*dt);
  path.curve.getPointAt(e.entryDistance/path.length,p);
  if(e.entryDistance>=path.length){
    e.entryPath=null;e.recover=Math.max(e.recover,.36);
  }
  return Math.atan2(p.x-oldX,p.z-oldZ);
}

