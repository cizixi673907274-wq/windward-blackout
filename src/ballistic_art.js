let gunLight,gunFlare,gunPulse=0,flameSize=.2,pulseGun=-1,worldMuzzle,worldPulse=0,smokeSheet,impactMarks;
const impactRecords=[],markLimit=38,markPose=new T.Object3D(),forwardZ=v3(0,0,1),tempInstance=new T.Matrix4(),tempNormal=new T.Matrix3();
function combatTexture(kind){
  const size=120,c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d'),im=ctx.createImageData(size,size);
  const hash=(x,y)=>{const n=Math.sin(x*91.71+y*163.39)*28452.31;return n-Math.floor(n);};
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);
    return (1-t)*T.MathUtils.lerp(hash(a,b),hash(a+1,b),s)+t*T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),s);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1,r=Math.hypot(u,v),a=Math.atan2(v,u);
    const n=.55*noise(u*4+3,v*4+5)+.31*noise(u*10+7,v*10)+.14*noise(u*25,v*25+2),j=(y*size+x)*4;
    let rr=1,gg=1,bb=1,alpha;
    if(kind==='flash'){
      const tongues=Math.pow(Math.max(0,Math.cos(a*5.0+.74*Math.sin(3*a)+(n-.5)*1.25)),4.6);
      const reach=.17+.62*tongues+.07*Math.sin(7*a),dist=r/Math.max(.09,reach);
      const fire=(1-T.MathUtils.smoothstep(dist+(n-.5)*.33,.13,1.0))*(.78+.22*n),core=Math.exp(-r*r*91.);
      alpha=clamp(fire+core*.65+.16*Math.exp(-r*r*9),0,1);
      gg=.37+.62*clamp(core+.60*fire,0,1);bb=.10+.72*clamp(core+.34*fire,0,1);
    }else if(kind==='smoke'){
      const density=clamp((1-r+(n-.53)*.92)*1.58,0,1);
      alpha=density*density*(.23+.65*n);rr=gg=bb=.59+.38*n;
    }else{
      const shape=r+.095*Math.sin(7*a)+.052*Math.sin(a*13)+(n-.5)*.23;
      const lip=Math.exp(-Math.pow((shape-.42)*10,2));
      rr=gg=bb=.19+.34*lip+.22*n;alpha=(1-T.MathUtils.smoothstep(shape,.48,.89))*(.60+.35*n);
    }
    im.data[j]=Math.round(255*rr);im.data[j+1]=Math.round(255*gg);im.data[j+2]=Math.round(255*bb);im.data[j+3]=Math.round(255*alpha);
  }
  ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function initShotArt(){
  smokeSheet=combatTexture('smoke');
  gunFlare=new T.Sprite(new T.SpriteMaterial({map:combatTexture('flash'),color:0xffefcd,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));
  gunFlare.visible=false;gunFlare.renderOrder=2;viewScene.add(gunFlare);
  gunLight=new T.PointLight(0xffb16d,0,1.95,2);viewScene.add(gunLight);
  worldMuzzle=new T.PointLight(0xffb46e,0,8.0,2);scene.add(worldMuzzle);
  const material=new T.MeshBasicMaterial({map:combatTexture('mark'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  impactMarks=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,markLimit);
  impactMarks.count=0;impactMarks.frustumCulled=false;impactMarks.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(impactMarks);
}
function shotLight(muzzle,dir,i,rounds){
  pulseGun=i;gunPulse=1;flameSize=[.19,.30,.48,.28,.49,.34,.23,.20,.59][i]*(reduceMotion?.59:1);
  gunFlare.material.rotation=Math.random()*TAU;
  worldPulse=[18,29,52,32,61,42,26,23,72][i]*(reduceMotion?.46:1);
  worldMuzzle.position.copy(muzzle).addScaledVector(dir,.17);worldMuzzle.intensity=worldPulse;
  fx('glow',muzzle,0xffdfa1,i===4||i===8?.21:.12,.060);
  if(i!==1&&i!==6||rounds%(i===6?5:3)===0){
    const p=muzzle.clone().addScaledVector(dir,.17),puff=fx('mist',p,0xc7c5b7,i===4||i===8?.11:.064,.34);
    puff.vel.copy(dir).multiplyScalar(.91);puff.vel.y+=.34;puff.vel.x-=.18;puff.cover=.39;
    puff.obj.material.rotation=Math.random()*TAU;
  }
  poseGunLight();
}
function poseGunLight(){
  if(!gunFlare)return;
  const shown=gunPulse>.038&&weaponIndex===pulseGun&&arsenal[weaponIndex].root.visible;
  gunFlare.visible=shown;gunLight.intensity=shown?gunPulse*(reduceMotion?.24:.81):0;
  if(!shown)return;
  const model=arsenal[weaponIndex];gunFlare.position.copy(model.tip);gunFlare.position.z-=.036;model.root.localToWorld(gunFlare.position);
  gunLight.position.copy(gunFlare.position);gunLight.position.y+=.049;gunLight.position.x-=.049;gunLight.position.z+=.083;
  gunFlare.material.opacity=gunPulse*.91;gunFlare.scale.setScalar(flameSize*(1.18-.18*gunPulse));
}
function addSurfaceMark(hit,at,normal,size,metal){
  if(hit.object.isInstancedMesh||hordeGates.some(g=>hit.object.parent===g.door))return;
  if(impactRecords.length>=markLimit)impactRecords.shift();
  markPose.position.copy(at).addScaledVector(normal,.009);
  markPose.quaternion.setFromUnitVectors(forwardZ,normal);markPose.rotateZ(Math.random()*TAU);
  markPose.scale.set(size*(.82+Math.random()*.33),size,1);markPose.updateMatrix();
  impactRecords.push({matrix:markPose.matrix.clone(),color:new T.Color(metal?0x827970:0xaca296)});
  impactMarks.count=impactRecords.length;
  impactRecords.forEach((m,i)=>{impactMarks.setMatrixAt(i,m.matrix);impactMarks.setColorAt(i,m.color);});
  impactMarks.instanceMatrix.needsUpdate=true;impactMarks.instanceColor.needsUpdate=true;
}
function ringAt(pos,size,life){
  const e=fx('ring',pos,0xa7cfd3,size,life);
  e.obj.position.y+=.017;e.obj.rotation.x=-Math.PI/2;
}
function surfaceStrike(hit,at,dir,heavy){
  if(!hit.object||!hit.face)return;
  let matrix=hit.object.matrixWorld;
  if(hit.instanceId!=null){hit.object.getMatrixAt(hit.instanceId,tempInstance);tempInstance.premultiply(matrix);matrix=tempInstance;}
  const normal=hit.face.normal.clone().applyNormalMatrix(tempNormal.getNormalMatrix(matrix));
  if(normal.dot(dir)>0)normal.negate();
  const point=at.clone().addScaledVector(normal,.015),surface=hit.object.material;
  const deck=surface.userData.court,water=deck!==undefined&&normal.y>.72&&wetAt(at.x,at.z,deck)>.44;
  const metal=!water&&surface.metalness>=.26,mul=heavy?1.33:1;
  if(water)ringAt(point,.29*mul,.40);
  else addSurfaceMark(hit,point,normal,(metal?.145:.23)*mul,metal);
  const count=Math.round((metal?8:water?6:4)*mul*(pixelTarget<.89?.68:1));
  for(let i=0;i<count;i++){
    const type=water?'bead':metal?'spark':'chip',color=water?0xbad9e0:metal?(i%3?0xffb468:0xffde91):(i%2?0x69655c:0x8b8983);
    const e=fx(type,point,color,(water?.014:metal?.012:.026)*(.7+Math.random()*.85)*mul,(water?.29:metal?.32:.41)*(.70+Math.random()*.70));
    e.vel.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(metal?5.4:3.1);
    e.vel.addScaledVector(normal,water?2.3:metal?3.1:1.37).addScaledVector(dir,metal?.57:.28);e.vel.y+=water?.87:metal?.32:.44;
  }
  if(!water){
    if(metal)fx('glow',point,0xffbc71,.19*mul,.075);
    const dust=fx('mist',point,metal?0xb4a99b:0xa79d89,(metal?.18:.36)*mul,metal?.34:.62);
    dust.vel.copy(normal).multiplyScalar(.68);dust.vel.y+=.30;dust.cover=metal?.40:.84;dust.obj.material.rotation=Math.random()*TAU;
  }
}
function resetShotArt(){
  gunPulse=worldPulse=0;impactRecords.length=0;
  if(impactMarks)impactMarks.count=0;
  if(worldMuzzle)worldMuzzle.intensity=0;
  if(gunFlare){gunFlare.visible=false;gunLight.intensity=0;}
}

