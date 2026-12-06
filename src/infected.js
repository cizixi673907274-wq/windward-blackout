const breeds={
 flyer:{title:'裂翼蝠',height:.65,hp:62,speed:3.4,reach:.92,hit:13,xp:31},
 walker:{title:'感染工人',height:1.77,hp:64,speed:1.25,reach:1.15,hit:11,xp:22,texture:'walker'},
 runner:{title:'疾行者',height:1.67,hp:49,speed:2.32,reach:1.34,hit:9,xp:29,texture:'runner'},
 brute:{title:'重装感染者',height:2.08,hp:200,speed:1.08,reach:1.67,hit:20,xp:56,texture:'brute'},
 boss:{title:'零号感染体',height:2.78,hp:1050,speed:1.53,reach:2.37,hit:29,xp:180,texture:'brute'}
};
const models={},pool={walker:[],runner:[],brute:[],boss:[],flyer:[]},foes=[];
const S=T.MathUtils.smoothstep;
function scanSpans(mask,w,h,y,left){
  const row=clamp(Math.round((1-y)*(h-1)),0,h-1),runs=[];let begin=-1;
  for(let i=0;i<=w;i++){const solid=i<w&&mask[(row*w*2+i+(left?0:w))*4+3]>81;
    if(solid&&begin<0)begin=i;
    if(!solid&&begin>=0){if(i-begin>2)runs.push([begin/w,i/w]);begin=-1;}
  }return runs;
}
function humanGeometry(tex){
  const img=tex.image,cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,cv.width,cv.height).data,half=cv.width/2,height=cv.height,aspect=half/height;
  const ny=112,nx=Math.round(ny*aspect),dy=1/ny,dx=1/nx;
  const rows=[],backRows=[],used=new Set(),P=[],UV=[],J=[],W=[],ids=[],vertices=new Map(),edges=new Map();
  for(let j=0;j<=ny;j++){rows.push(scanSpans(pixels,half,height,j/ny,true));backRows.push(scanSpans(pixels,half,height,j/ny,false));}
  function armX(y,fallback){
    const spans=rows[Math.round(y*ny)],left=spans[0];
    return spans.length>=3?Math.abs((.5-(left[0]+left[1])*.5)*aspect):fallback;
  }
  const breadth=aspect/.59;
  const shoulder=.105*breadth,elbow=armX(.66,.178*breadth),hand=armX(.515,.25*breadth),ankle=.105*breadth;
  const joints=[[-1,0,.49,0],[0,0,.55,0],[1,0,.72,0],[2,0,.84,0],[3,0,.878,0]];
  for(const s of [-1,1]){const k=joints.length;joints.push([2,s*shoulder,.813,0],[k,s*elbow,.651,0],[k+1,s*hand,.525,0]);}
  for(const s of [-1,1]){const k=joints.length;joints.push([0,s*.075*breadth,.504,0],[k,s*.087*breadth,.284,.005],[k+1,s*ankle,.086,0]);}
  function skin(x,y){
    const a=Math.abs(x),side=x<0?0:1;
    if(y>.398&&y<.86&&a>(.124+(.72-y)*.19)*breadth){
      const b=5+side*3;if(y>.762)return [b,2,S(y,.762,.84)*(1-S(a,shoulder,shoulder+.055))];
      if(y>.606)return [b+1,b,S(y,.605,.692)];return [b+2,b+1,S(y,.495,.554)];
    }
    if(y<.53){const b=11+side*3;if(y>.456)return [b,0,S(y,.456,.535)];
      if(y>.231)return [b+1,b,S(y,.234,.326)];return [b+2,b+1,S(y,.065,.114)];}
    if(y>.855)return [3,4,S(y,.851,.895)];if(y>.786)return [2,3,S(y,.788,.86)];
    return [1,2,S(y,.635,.755)];
  }
  function nearest(spans,x){let best=[x-.002,x+.002],dist=2;
    for(const s of spans){const v=Math.max(s[0]-x,x-s[1],0);if(v<dist){dist=v;best=s;}}return best;}
  function vertex(ix,iy,rear){
    const key=(iy*(nx+1)+ix)*2+rear;if(vertices.has(key))return vertices.get(key);
    const u=ix/nx,y=iy/ny,span=nearest(rows[iy],u),px=clamp(u,span[0]+.0005,span[1]-.0005);
    const q=clamp((px-span[0])/Math.max(.001,span[1]-span[0]),0,1),x=(px-.5)*aspect;
    const width=(span[1]-span[0])*aspect,body=y>.51&&y<.85&&Math.abs(x)<shoulder*1.3;
    const cap=y>.855?.067:y<.115?.083:body?.115:.074;
    const depth=Math.min(width*.51,cap)*Math.pow(Math.max(0,4*q*(1-q)),.47);
    let z=(rear?-1:1)*depth;
    if(y<.115)z+=.026*(1-S(y,.055,.115));if(y>.89&&y<.96&&!rear)z+=.012*Math.exp(-Math.pow(x/.025,2));
    const bspan=nearest(backRows[iy],1-(span[0]+span[1])*.5);
    const bu=T.MathUtils.lerp(bspan[0],bspan[1],1-q);
    P.push(x,y,z);UV.push(rear?.5+bu*.5:px*.5,y);
    const [a,b,t]=skin(x,y);J.push(a,b,0,0);W.push(1-t,t,0,0);
    const idx=P.length/3-1;vertices.set(key,idx);return idx;
  }
  function boundary(a,b){const key=a<b?a+','+b:b+','+a;if(edges.has(key))edges.delete(key);else edges.set(key,[a,b]);}
  const gridId=(x,y)=>y*(nx+1)+x;
  for(let iy=0;iy<ny;iy++)for(let ix=0;ix<nx;ix++){
    const u=(ix+.5)*dx,y=(iy+.5)*dy,row=Math.min(height-1,Math.floor((1-y)*height)),col=Math.min(half-1,Math.floor(u*half));
    if(pixels[(row*cv.width+col)*4+3]<100)continue;
    const cell=[[ix,iy],[ix+1,iy],[ix+1,iy+1],[ix,iy+1]];
    for(let side=0;side<2;side++){const a=cell.map(([i,j])=>vertex(i,j,side));
      if(!side)ids.push(a[0],a[1],a[2],a[0],a[2],a[3]);else ids.push(a[0],a[2],a[1],a[0],a[3],a[2]);}
    for(let n=0;n<4;n++)boundary(gridId(...cell[n]),gridId(...cell[(n+1)%4]));
  }
  for(const [a,b] of edges.values()){
    const f=vertices.get(a*2),r=vertices.get(a*2+1),g=vertices.get(b*2),s=vertices.get(b*2+1);
    if(f!==undefined&&g!==undefined)ids.push(f,r,s,f,s,g);
  }
  const geo=surfaceGeometry(P,UV,ids);
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(J,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));
  geo.computeBoundingSphere();tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
  const material=standard(0xe8e9e4,.89,.015,{map:tex,side:T.DoubleSide,alphaTest:.16});
  const stained=material.clone();stained.vertexColors=true;
  const layout=fractureLayout(geo,vertices,breadth),distant=new T.BufferGeometry(),lowIndices=[];
  for(const [name,attr] of Object.entries(geo.attributes))distant.setAttribute(name,attr);
  for(const part of layout.parts)for(const i of part.proxy)lowIndices.push(layout.proxyVertices[i]);
  distant.setIndex(lowIndices);distant.boundingSphere=geo.boundingSphere.clone();
  return {geo,distant,joints,material,damageMaterials:[stained,cutMaterial],layout};
}
function makeActor(kind){
  const def=breeds[kind],asset=models[def.texture],root=groupAt(),mesh=new T.SkinnedMesh(asset.geo,asset.material);
  root.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
  mesh.boundingSphere=new T.Sphere(v3(0,.49,0),1.04);const bones=[];
  asset.joints.forEach(([par,x,y,z])=>{const b=new T.Bone();b.position.set(x,y,z);
    if(par>=0){const bp=asset.joints[par];b.position.sub(v3(bp[1],bp[2],bp[3]));bones[par].add(b);}else mesh.add(b);
    bones.push(b);
  });
  mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));root.scale.setScalar(def.height);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:lightBloom,color:0x080b11,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);shadow.scale.set(def.height*.85,def.height*.42,1);
  return {root,mesh,bones,shadow,kind,def,asset,wear:new Float32Array(8),proxyPose:[],poseVersion:0,hitVersion:-1,woundGeo:null};
}
function spawnActor(kind,x,z,entryPath=null){
  const e=pool[kind].pop()||makeActor(kind),def=e.def;
  restoreSkin(e);resetVoice(e);e.lastSpray=-9;e.breakCount=0;
  Object.assign(e,{hp:def.hp*(1+waveIndex*.075),max:def.hp*(1+waveIndex*.075),deadAt:-1,age:0,
    phase:between(0,TAU),attack:0,recover:between(.4,.95),stun:0,gait:0,winding:false,side:random()<.5?-1:1,fall:0,
    entryPath,entryDistance:0,entrySpeed:Math.max(2.34,def.speed*1.19),lane:entryPath?.offset||0,
    approach:entryPath?.offset?sectorProfiles[activeIsland].lanes?.[entryPath.offset<0?0:1]:null});
  e.root.visible=e.shadow.visible=true;e.root.rotation.set(0,0,0);e.root.position.set(x,heightOn(terrain[activeIsland],x,z)+.08,z);
  e.root.rotation.y=entryPath?Math.PI:Math.atan2(player.feet.x-x,player.feet.z-z);foes.push(e);return e;
}
function recycleActor(i){
  const e=foes[i];releaseVoice(e);e.entryPath=null;e.root.visible=e.shadow.visible=false;if(e.warning){scene.remove(e.warning);e.warning=null;}pool[e.kind].push(e);foes.splice(i,1);
}
function animateActor(e,dt,moving,dist){
  e.poseVersion++;
  if(e.mesh.geometry!==e.woundGeo){
    const useDistant=dist>(e.mesh.geometry===e.asset.distant?12.5:15);
    e.mesh.geometry=useDistant?e.asset.distant:e.asset.geo;
  }
  e.mesh.castShadow=dist<15;
  const recover=Math.exp(-dt*10);e.hitPitch*=recover;e.hitRoll*=recover;
  const b=e.bones,phase=e.gait+e.phase,s=Math.sin(phase),dead=e.deadAt>=0;
  const swing=moving?(e.kind==='runner'?.68:.40):.075,t=dead?0:e.attack,ease=t?Math.sin(Math.PI*t/e.attackSpan):0;
  b[0].position.y=.49+(moving?Math.sin(phase*2)*.011:0);b[0].rotation.y=s*.058;
  const fast=e.kind==='runner';
  b[1].rotation.x=(fast?.29:.18)+(moving?.037*Math.sin(phase*2):0)+ease*.10-Math.min(.30,e.stun)*.36+e.hitPitch;
  b[1].rotation.z=(fast?.064:.102)*e.side+swing*s*.12+e.hitRoll;
  b[2].rotation.set(.093,-s*.07,Math.sin(phase*.5)*.045);
  b[3].rotation.set(-.10,Math.sin(phase*.6)*.10,.06*e.side);b[4].rotation.x=-.07;
  for(let i=0;i<2;i++){
    const sign=i?1:-1,upper=5+3*i,leg=11+3*i;
    const lead=sign===e.side;
    b[upper].rotation.set(-(fast?.87:lead?.82:.44)+sign*s*swing*1.08-ease*(lead?1.02:.62),sign*(lead?.21:.11),-sign*(fast?.39:.30));
    b[upper+1].rotation.x=-(fast?.48:lead?.33:.16)-Math.max(0,sign*s)*.24-ease*.25;
    b[upper+2].rotation.z=sign*.13;
    b[leg].rotation.x=sign*s*swing;b[leg+1].rotation.x=Math.max(0,-sign*s)*swing*.82;
    b[leg+2].rotation.x=-sign*s*swing*.25;
  }
  if(e.missingParts&((1<<leftLeg)|(1<<rightLeg)))b[0].position.y-=.07;
  if(dead){e.root.rotation.x=e.fallPitch*S(e.fall,0,.70)*1.45;e.root.rotation.z=e.side*S(e.fall,0,.77)*.39;
    b[1].rotation.x=.15+Math.sin(e.fall*6)*.12;b[5].rotation.x=-.2;b[8].rotation.x=-.78;}
  e.shadow.position.set(e.root.position.x,heightOn(terrain[activeIsland],e.root.position.x,e.root.position.z)+.10,e.root.position.z);
  e.shadow.material.opacity=dead?clamp(1.8-e.fall,0,.50):.54;
}
function buildNav(is){
  const step=1.10,cols=Math.ceil(is.rx*2.4/step),rows=Math.ceil(is.rz*2.4/step),minX=is.x-cols*step*.5,minZ=is.z-rows*step*.5,open=new Uint8Array(rows*cols);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=minX+i*step,z=minZ+j*step;
    open[j*cols+i]=distOn(is,x,z)<.966&&!blockedAt(x,z,.47)?1:0;}
  const cell=(x,z)=>clamp(Math.round((z-minZ)/step),0,rows-1)*cols+clamp(Math.round((x-minX)/step),0,cols-1);
  return {cols,rows,step,minX,minZ,open,cell,dist:new Int16Array(cols*rows),target:-1};
}
function flowUpdate(f){
  let target=f.cell(player.feet.x,player.feet.z);if(!f.open[target]){let closest=Infinity;
    for(let p=0;p<f.open.length;p++){if(!f.open[p])continue;const dx=f.minX+(p%f.cols)*f.step-player.feet.x,dz=f.minZ+Math.floor(p/f.cols)*f.step-player.feet.z;
      if(dx*dx+dz*dz<closest){closest=dx*dx+dz*dz;target=p;}}}
  if(f.target===target)return;f.target=target;f.dist.fill(-1);f.dist[target]=0;
  const q=[target];for(let k=0;k<q.length;k++){const p=q[k];for(const n of [p-1,p+1,p-f.cols,p+f.cols]){
    if(n<0||n>=f.open.length||!f.open[n]||f.dist[n]>=0)continue;f.dist[n]=f.dist[p]+1;q.push(n);}}
}
function steer(e,dt){
  const f=navFields[activeIsland],is=terrain[activeIsland],pos=e.root.position;
  const dx=player.feet.x-pos.x,dz=player.feet.z-pos.z,dist=Math.hypot(dx,dz);
  let xx=dx/Math.max(.001,dist),zz=dz/Math.max(.001,dist),travel=dist,obstructed=false;
  if(e.approach){
    const tx=is.x+e.approach[0]-pos.x,tz=is.z+e.approach[1]-pos.z,len=Math.hypot(tx,tz);
    if(len<.76||tz<.15||dist<5.8||dz<=tz)e.approach=null;
    else{xx=tx/len;zz=tz/len;travel=len;}
  }
  for(let a=1;a<travel;a+=1.2){if(blockedAt(pos.x+xx*a,pos.z+zz*a,.39)){obstructed=true;break;}}
  if(obstructed){const p=f.cell(pos.x,pos.z);let best=Infinity,chosen=-1;
    e.approach=null;xx=dx/Math.max(.001,dist);zz=dz/Math.max(.001,dist);
    for(const n of [p-1,p+1,p-f.cols,p+f.cols,p-f.cols-1,p-f.cols+1,p+f.cols-1,p+f.cols+1]){
      if(n<0||n>=f.open.length||f.dist[n]<0)continue;
      const a=f.minX+(n%f.cols)*f.step,b=f.minZ+Math.floor(n/f.cols)*f.step;
      if(blockedAt((a+pos.x)*.5,(b+pos.z)*.5,.39))continue;
      const score=f.dist[n]+Math.hypot(a-pos.x,b-pos.z)*.08;if(score<best){best=score;chosen=n;}}
    if(chosen>=0){const a=f.minX+chosen%f.cols*f.step-pos.x,b=f.minZ+Math.floor(chosen/f.cols)*f.step-pos.z,l=Math.hypot(a,b)||1;xx=a/l;zz=b/l;}}
  const mouth=hordeGates[activeIsland].mouth,apron=pos.z-mouth.z;
  if(!e.approach&&!obstructed&&e.lane&&apron>=.95&&apron<5.8&&dist>5.8&&dz>2){
    const targetX=mouth.x+e.lane*2.95;
    xx+=clamp((targetX-pos.x)*.84,-.96,.96)*(1-S(apron,2.6,5.8));
  }
  for(const o of foes){if(o===e||o.air||o.hp<=0)continue;const ax=pos.x-o.root.position.x,az=pos.z-o.root.position.z,ds=ax*ax+az*az;
    if(ds>0&&ds<.82*.82){const d=Math.sqrt(ds);xx+=ax/d*(1-d/.82)*1.45;zz+=az/d*(1-d/.82)*1.45;}}
  let speed=e.def.speed*(e.kind==='boss'&&e.hp<e.max*.5?1.55:1);if(e.kind==='runner'&&dist<5)speed*=1.27;
  if(e.missingParts&((1<<leftLeg)|(1<<rightLeg)))speed*=.69;
  const pace=dt*speed/Math.max(1,Math.hypot(xx,zz));
  const x=pos.x+xx*pace,z=pos.z+zz*pace;if(!blockedAt(x,pos.z,.34)&&distOn(is,x,pos.z)<.991)pos.x=x;
  if(!blockedAt(pos.x,z,.34)&&distOn(is,pos.x,z)<.991)pos.z=z;
  return dist;
}
let warningMat,warningGeo;
function enemiesStep(dt){
  if(flight||activeIsland>=extractionSector)return;
  const f=navFields[activeIsland];flowUpdate(f);
  for(let i=foes.length-1;i>=0;i--){const e=foes[i],p=e.root.position;
    if(e.air){if(stepFlyer(e,dt))recycleActor(i);continue;}
    e.age+=dt;stepHitMotion(e,dt);
    if(e.hp<=0){e.fall+=dt;if(e.fall>2.4){recycleActor(i);continue;}p.y=heightOn(terrain[activeIsland],p.x,p.z)+.09-.73*S(e.fall,1.65,2.4);animateActor(e,dt,false,player.feet.distanceTo(p));continue;}
    e.stun=Math.max(0,e.stun-dt);e.recover=Math.max(0,e.recover-dt);
    const dist=Math.hypot(player.feet.x-p.x,player.feet.z-p.z);
    let moving=false,desired=e.entryPath?e.root.rotation.y:Math.atan2(player.feet.x-p.x,player.feet.z-p.z);
    if(e.stun===0){
      if(e.entryPath){desired=followGatePath(e,dt);moving=true;}
      else if(e.attack>0){e.attack=Math.max(0,e.attack-dt);
        if(e.warning)e.warning.scale.setScalar(e.area*(.35+.65*(1-e.attack/e.attackSpan)));
        if(!e.attack){
          if(dist<e.area&&Math.abs(player.feet.y-p.y)<1.45&&clearAttack(p,player.feet))hurt(e.def.hit);
          if(e.warning){scene.remove(e.warning);e.warning=null;impact(p,0xdc965e,5,.55);}
          e.recover=e.kind==='boss'?1.45:e.kind==='runner'?.85:1.18;
        }
      }else if(dist<=e.def.reach+.14&&e.recover<=0&&clearAttack(p,player.feet)){
        e.attackSpan=e.kind==='boss'?1.08:e.kind==='brute'?.88:e.kind==='runner'?.32:.57;e.attack=e.attackSpan;
        e.area=e.kind==='boss'?3.05:e.def.reach+.33;
        if(e.kind==='boss'){e.warning=new T.Mesh(warningGeo,warningMat);e.warning.position.copy(p);e.warning.position.y+=.07;e.warning.rotation.x=-Math.PI/2;scene.add(e.warning);}
        creatureVoice('attack',e);
      }else if(dist>e.def.reach*.82){steer(e,dt);moving=true;}
    }
    const turn=Math.atan2(Math.sin(desired-e.root.rotation.y),Math.cos(desired-e.root.rotation.y));
    e.root.rotation.y+=turn*(1-Math.exp(-dt*7.2));p.y=heightOn(terrain[activeIsland],p.x,p.z)+.059;
    if(moving)e.gait+=dt*(e.kind==='runner'?8.4:e.kind==='boss'?4.7:4.05);
    animateActor(e,dt,moving,dist);
  }
}
function clearAttack(a,b){for(let i=1;i<5;i++)if(blockedAt(T.MathUtils.lerp(a.x,b.x,i/5),T.MathUtils.lerp(a.z,b.z,i/5),.05))return false;return true;}
function initInfected(){
  cutMaterial=standard(0x9b252c,.52,.025,{side:T.DoubleSide});
  for(const name of ['walker','runner','brute'])models[name]=humanGeometry(textures[name]);
  terrain.forEach(t=>navFields.push(buildNav(t)));
  warningMat=new T.MeshBasicMaterial({color:0xf17633,transparent:true,opacity:.80,side:T.DoubleSide,depthWrite:false});
  warningGeo=new T.RingGeometry(.94,1,60);
}

