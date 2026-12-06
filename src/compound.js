const lightSites=[], activeLights=[], navFields=[];
let headLight,headTarget,wetAir,lightBloom;
function blockedAt(x,z,r=.35,y=null){
  for(const ob of blockers){
    if(y!==null&&(y>=ob.top-.12||y+1.55<=ob.bottom))continue;
    if(ob.w){if(Math.abs(x-ob.x)<ob.w+r&&Math.abs(z-ob.z)<ob.d+r)return true;}
    else if(Math.hypot(x-ob.x,z-ob.z)<ob.r+r)return true;
  }return false;
}
function glowTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.09,'rgba(255,255,255,.9)');
  grad.addColorStop(.32,'rgba(255,255,255,.22)');grad.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=grad;c.fillRect(0,0,128,128);return new T.CanvasTexture(canvas);
}
function sceneryGlow(parent,x,y,z,color,size,opacity=.8){
  const m=new T.Sprite(new T.SpriteMaterial({map:lightBloom,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  m.position.set(x,y,z);m.scale.setScalar(size);parent.add(m);return m;
}
function installBlock(g,x,z,w,d,h){
  bake(g);g.traverse(c=>{if(c.isMesh)solids.push(c);});
  blockers.push({x,z,w:w/2,d:d/2,bottom:g.position.y-.7,top:g.position.y+h});
}
function shelter(is,dx,dz,w,d,h,alternate=false){
  const x=is.x+dx,z=is.z+dz,y=heightOn(is,x,z)-.16,g=groupAt(x,y,z);
  box(g,0,.22,0,w+.32,.44,d+.35,mat.cement);
  box(g,0,h*.5+.32,0,w,h,d,mat.cladding);
  const face=alternate?mat.facadeB:mat.facadeA,other=alternate?mat.facadeA:mat.facadeB;
  put(g,new T.PlaneGeometry(w,h),face,0,h*.5+.32,d*.5+.012);
  put(g,new T.PlaneGeometry(w,h),other,0,h*.5+.32,-d*.5-.012).rotation.y=Math.PI;
  for(const side of [-1,1]){
    put(g,new T.PlaneGeometry(d,h),other,side*(w/2+.012),h*.5+.32,0).rotation.y=side*Math.PI/2;
    for(const e of [-1,1])box(g,side*(w/2+.02),h*.5+.30,e*d*.493,.12,h+.1,.13,mat.dark);
    rod(g,v3(side*(w/2+.09),.30,d*.38),v3(side*(w/2+.09),h+.35,d*.38),.056,mat.steel);
  }
  box(g,0,h+.34,0,w+.45,.23,d+.44,mat.dark,.035);
  for(let i=0;i<3;i++){const xx=-w*.27+i*w*.235;box(g,xx,h+.55,-d*.18,.66,.28,.73,mat.duct,.03);
    for(let j=-2;j<=2;j++)box(g,xx,h+.70,-d*.18+j*.098,.55,.04,.045,mat.dark);}
  const ventX=w*.36;cyl(g,ventX,h+.75,d*.16,.14,.16,.8,mat.steel);cyl(g,ventX,h+1.15,d*.16,.25,.26,.08,mat.dark);
  box(g,-.14*w,h-.12,d/2+.12,1.18,.16,.28,mat.dark,.035);box(g,-.14*w,h-.19,d/2+.24,.91,.07,.09,mat.hot);
  installBlock(g,x,z,w,d,h+.5);sceneryGlow(scene,x-w*.14,y+h-.21,z+d/2+.25,0xffb66f,1.23,.72);
}
function barricade(is,dx,dz,width){
  const x=is.x+dx,z=is.z+dz,y=heightOn(is,x,z)-.15,g=groupAt(x,y,z),h=.94;
  box(g,0,.22,0,width,.42,.83,mat.cement,.10);
  box(g,0,.60,0,width-.10,.70,.49,mat.cement,.10);
  const stripe=standard(0xbca45e,.63,.14);
  for(let p=-width*.42;p<width*.42;p+=.58){const tile=box(g,p,.72,.258,.22,.24,.014,stripe);tile.rotation.z=-.32;}
  installBlock(g,x,z,width,.72,h);
}
function cacheProps(is,dx,dz){
  const x=is.x+dx,z=is.z+dz,y=heightOn(is,x,z),g=groupAt(x,y,z);
  for(const [xi,zi,h,w] of [[-.38,0,.72,1.15],[.38,-.57,.70,1.02],[-.20,-.18,1.22,.76]]){
    box(g,xi,h-.30,zi,w,.58,.72,mat.green,.048);
    for(const side of [-1,1])box(g,xi+side*w*.32,h-.29,zi,.056,.61,.76,mat.dark,.018);
    box(g,xi,h+.015,zi,w+.025,.07,.77,mat.duct,.015);
  }installBlock(g,x,z,1.90,1.68,1.32);
}
function lamp(is,dx,dz,color){
  const x=is.x+dx,z=is.z+dz,y=heightOn(is,x,z),g=groupAt(x,y,z),h=4.45;
  cyl(g,0,.10,0,.25,.34,.19,mat.cement);cyl(g,0,h/2,0,.047,.089,h,mat.dark,12);
  rod(g,v3(0,h,0),v3(.46,h+.33,0),.055,mat.steel);
  box(g,.56,h+.33,0,.65,.20,.34,mat.dark,.028);
  box(g,.56,h+.215,.03,.51,.07,.28,mat.hot);bake(g);
  sceneryGlow(g,.55,h+.20,.04,color,1.8,.84);
  return v3(x+.55,y+h+.12,z+.04);
}
function checkpointSign(is,n){
  const g=groupAt(is.x-4.95,heightOn(is,is.x-4.95,is.z-6),is.z-6),cv=document.createElement('canvas');
  cv.width=512;cv.height=256;const c=cv.getContext('2d');c.fillStyle='#253238';c.fillRect(0,0,512,256);c.fillStyle='#bd5d30';c.fillRect(0,0,512,46);
  c.font='bold 28px monospace';c.fillStyle='#eee2c8';c.fillText('QUARANTINE',22,34);c.font='bold 105px sans-serif';c.fillText('0'+(n+1),22,157);
  c.font='bold 28px monospace';c.fillText('RELAY STATION',26,210);
  cyl(g,0,1.15,0,.040,.062,2.3,mat.steel);box(g,0,2.0,0,1.56,.86,.085,mat.dark,.025);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;put(g,new T.PlaneGeometry(1.49,.76),standard(0xece6d1,.54,.13,{map:tex}),0,2,.049);bake(g);
}
function pavedCourt(is,sector){
  const positions=[],uv=[],idx=[],cols=26,rows=29;
  for(let j=0;j<=rows;j++){const dz=-is.rz*.78+is.rz*1.56*j/rows;
    for(let i=0;i<=cols;i++){const dx=-is.rx*.63+is.rx*1.26*i/cols,x=is.x+dx,z=is.z+dz;
      positions.push(x,heightOn(is,x,z)+.049,z);uv.push(x*.26,z*.26);
      if(i&&j){const k=j*(cols+1)+i;idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);}
    }
  }
  const finish=mat[sectorProfiles[sector].floor];
  const slab=put(scene,surfaceGeometry(positions,uv,idx),finish);slab.castShadow=false;courtMeshes.push(slab);solids.push(slab);
  if(sector!==0)return;
  const thin=new T.MeshStandardMaterial({color:0xb69d67,roughness:.67,transparent:true,opacity:.60,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const g=groupAt();
  for(let k=-9;k<=9;k+=3){for(const side of [-1,1]){const xx=is.x+side*4.8,zz=is.z+k;
    box(g,xx,heightOn(is,xx,zz)+.068,zz,.092,.009,1.43,thin);}}
  bake(g);
}
function fence(is,x1,z1,x2,z2){
  const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.35),g=groupAt(),top=[],mid=[];
  for(let j=0;j<=count;j++){
    const x=is.x+T.MathUtils.lerp(x1,x2,j/count),z=is.z+T.MathUtils.lerp(z1,z2,j/count),h=heightOn(is,x,z);
    cyl(g,x,h+.67,z,.039,.044,1.36,mat.steel,8);top.push(v3(x,h+1.3,z));mid.push(v3(x,h+.64,z));
    if(j){rod(g,top[j-1],top[j],.031,mat.steel);rod(g,mid[j-1],mid[j],.023,mat.dark);}
  }bake(g);
}
function buildCompound(){
  lightBloom=glowTexture();
  mat.cement=standard(0x939997,.86,.04,{map:textures.cement,bumpMap:textures.cement,bumpScale:.07});
  mat.pavement=standard(0xbbc5cb,.45,.19,{map:textures.road,bumpMap:textures.road,bumpScale:.043});
  mat.processFloor=standard(0x878f86,.59,.16,{map:textures.cement,bumpMap:textures.cement,bumpScale:.025});
  mat.landingFloor=standard(0xb8bfc0,.81,.06,{map:textures.cement,bumpMap:textures.cement,bumpScale:.016});
  mat.pumpFloor=standard(0x929f95,.58,.20,{map:textures.cement,bumpMap:textures.tread,bumpScale:.025});
  mat.railFloor=standard(0x958773,.90,.05,{map:textures.road,bumpMap:textures.road,bumpScale:.065});
  mat.foundryFloor=standard(0x8c796c,.68,.22,{map:textures.cement,bumpMap:textures.tread,bumpScale:.036});
  mat.cladding=standard(0xbbc8c8,.61,.32,{map:textures.siding,bumpMap:textures.siding,bumpScale:.055});
  mat.duct=standard(0x9ba7a7,.38,.67,{map:textures.tread});
  mat.facadeA=standard(0xd5dbd7,.66,.23,{map:textures.facadeA,bumpMap:textures.facadeA,bumpScale:.033});
  mat.facadeB=standard(0xd2dadc,.62,.27,{map:textures.facadeB,bumpMap:textures.facadeB,bumpScale:.026});
  mat.hot=emission(0xffc281,3.2);
  terrain.forEach((is,i)=>addStationScenery(i,()=>{
    pavedCourt(is,i);
    if(i===0){shelter(is,-is.rx*.53,-1.8,5.4,9.5,3.8);
      shelter(is,is.rx*.54,-5.2,5.9,6.1,3.45,true);
      barricade(is,4.7,1.4,2.4);barricade(is,-5.5,-4.1,1.8);cacheProps(is,-6.4,4.9);
      checkpointSign(is,i);addMast(is.x-7,is.z-9,8);addWindsock(is.x+7.6,is.z+3,.8);
    }
    fence(is,-8,10.8,-13.7,6);fence(is,9.3,9.8,14.1,4.9);
    lightSites.push(sectorProfiles[i].lamps.map(([dx,dz,color])=>lamp(is,dx,dz,color)));
  }));
  for(let i=0;i<3;i++){const pt=new T.PointLight(i===2?0xb4d5ef:0xffa262,i===2?46:82,17,2);scene.add(pt);activeLights.push(pt);}
  headLight=new T.SpotLight(0xd4e5ed,28,25,.49,.94,1.40);headTarget=new T.Object3D();
  scene.add(headLight,headTarget);headLight.target=headTarget;
  wetAir=buildRain();
  activateLights(0);
}
function activateLights(i){
  stationScenery.forEach((group,j)=>{group.visible=Math.abs(i-j)<=1;});
  activeLights.forEach((lamp,n)=>{lamp.position.copy(lightSites[i][n]);lamp.color.setHex(sectorProfiles[i].lamps[n][2]);});
  mixSectorWeather(i,i,0);placeStationAir(i);
  const is=terrain[i];sun.target.position.set(is.x,is.y,is.z);sun.position.set(is.x-26,is.y+27,is.z-32);
}
function atmosphereStep(dt){
  camera.getWorldDirection(headTarget.position);headTarget.position.multiplyScalar(14).add(camera.position);
  headLight.position.copy(camera.position);headLight.position.y-=.15;
  roadTime.value=elapsed;updateStationAir();
}

