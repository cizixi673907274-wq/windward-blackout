const T = THREE, TAU = Math.PI * 2;
const v3 = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const clamp = T.MathUtils.clamp;
const byId = id => document.getElementById(id);
let seed = 39481526;
function random() { seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; }
function between(a,b) { return a+(b-a)*random(); }
const terrain = [
  {x:0,z:0,rx:18.7,rz:17.0,y:0,p:1.7,name:'南岬检疫站',pad:[.5,-7.2]},
  {x:-18,z:-39,rx:17.7,rz:16.7,y:2.8,p:3.3,name:'西风转运场',pad:[2.8,-6.3]},
  {x:7,z:-79,rx:19.2,rz:16.2,y:3.7,p:4.2,name:'潮汐泵站',gateLabel:'北侧潮闸',pad:[1.35,-5.9],gateZ:-9.4,landingZ:6.6},
  {x:-12,z:-125,rx:17.5,rz:23.5,y:4.5,p:2.3,name:'断轨编组站',gateLabel:'北线车库',pad:[1.05,-10.6],gateZ:-15.0,landingZ:12.5},
  {x:16,z:-172,rx:19.4,rz:18.5,y:5.4,p:6.2,name:'余烬铸造厂',gateLabel:'北侧炉门',pad:[.85,-7.4],gateZ:-12.2,landingZ:8.2},
  {x:-3,z:-214,rx:19.0,rz:17.8,y:6.4,p:5.9,name:'零号封锁区',pad:[-2.2,-7.4]},
  {x:11,z:-256,rx:18.5,rz:16.5,y:7.9,p:7.6,name:'云顶测风站'}
];
const extractionSector=terrain.length-1;
const combatSites=terrain.slice(0,extractionSector);
const stationScenery=[];
function addStationScenery(index,build){
  const first=scene.children.length;
  build();
  const objects=scene.children.slice(first);
  if(objects.length)stationScenery[index].add(...objects);
}
let renderer, scene, camera, viewScene, viewCamera, modelRoot, textures, mat, sun;
const solids=[], blockers=[], beacons=[], windSocks=[], turbines=[];
const windTime={value:0};
function newTexture(image,repeat=true) {
  const t = new T.Texture(image);
  t.colorSpace=T.SRGBColorSpace;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate=true;
  return t;
}
function readImage(data) { return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('无法解码场景贴图'));img.src=data;}); }
function standard(color,roughness=.72,metalness=.12,extra={}) {return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
function emission(color,intensity=1) {return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.27,metalness:.13});}
function surfaceGeometry(pos,uv,index,colors) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(index)g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function put(parent,geom,material,x=0,y=0,z=0) {
  const m=new T.Mesh(geom,material); m.position.set(x,y,z);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function box(parent,x,y,z,w,h,d,material,bevel=0) {
  return put(parent,bevel?new T.RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w*.42,h*.42,d*.42)):new T.BoxGeometry(w,h,d),material,x,y,z);
}
function cyl(parent,x,y,z,top,bottom,h,material,n=24) {
  return put(parent,new T.CylinderGeometry(top,bottom,h,n),material,x,y,z);
}
function sphere(parent,x,y,z,r,material,sx=1,sy=1,sz=1) {
  const m=put(parent,new T.SphereGeometry(r,20,12),material,x,y,z);
  m.scale.set(sx,sy,sz);return m;
}
function torus(parent,x,y,z,r,t,material,horizontal=false) {
  const m=put(parent,new T.TorusGeometry(r,t,8,36),material,x,y,z);if(horizontal)m.rotation.x=Math.PI/2;return m;
}
function rod(parent,a,b,r,material,n=8) {
  const dir=b.clone().sub(a),m=cyl(parent,0,0,0,r,r,dir.length(),material,n);
  m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v3(0,1,0),dir.normalize());return m;
}
// Merge stationary parts by material while keeping moving rotors and instrument lenses independent.
function bake(group) {
  group.updateWorldMatrix(true,true);
  const inv=group.matrixWorld.clone().invert(), bins=new Map();
  for(const child of [...group.children]){
    if(!child.isMesh || Array.isArray(child.material))continue;
    let geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,child.matrixWorld));
    const key=child.material;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(geo);
    group.remove(child);child.geometry.dispose();
  }
  for(const [m,parts] of bins) {
    const g=T.mergeGeometries(parts,false);parts.forEach(p=>p.dispose());
    if(g)put(group,g,m);
  }
}
function prepareMaterials(images) {
  textures={};for(const [key,img] of Object.entries(images))textures[key]=newTexture(img,key!=='sky');
  textures.sky.mapping=T.EquirectangularReflectionMapping;
  mat={
    grass:standard(0xd8dece,.97,0,{map:textures.grass,bumpMap:textures.grass,bumpScale:.08,vertexColors:true}),
    rock:standard(0xe2e0d2,.94,0,{map:textures.rock,bumpMap:textures.rock,bumpScale:.27,vertexColors:true}),
    stone:standard(0xc5c5b8,.91,0,{map:textures.rock,bumpMap:textures.rock,bumpScale:.13}),
    ivory:standard(0xfaf4e5,.59,.35,{map:textures.ivory,bumpMap:textures.ivory,bumpScale:.004}),
    dark:standard(0xd4dfe1,.47,.62,{map:textures.steel}),
    orange:standard(0xe3aa85,.56,.48,{map:textures.orange,bumpMap:textures.orange,bumpScale:.008}),
    steel:standard(0x889393,.36,.83),bright:standard(0xbfcbca,.28,.82),
    brass:standard(0xc9a575,.38,.72),rubber:standard(0xb3bcbb,.91,.03,{map:textures.fabric}),
    glass:standard(0x36525a,.15,.72),sunGlass:standard(0x38566a,.22,.75),
    green:standard(0x454b3f,.79,.32),concrete:standard(0xb8b4a6,.91,.04,{map:textures.rock,bumpMap:textures.rock,bumpScale:.05}),
    amber:emission(0xffae58,2.3),ice:emission(0x8cdbd1,.75),red:emission(0xf25b38,1.2)
  };
}
function edge(is,a){return 1+.075*Math.sin(a*3+is.p)+.046*Math.cos(a*5-is.p)+.023*Math.sin(a*9+.4*is.p);}
function distOn(is,x,z){const u=(x-is.x)/is.rx,v=(z-is.z)/is.rz;return Math.hypot(u,v)/edge(is,Math.atan2(v,u));}
function heightOn(is,x,z){
  const dx=x-is.x,dz=z-is.z,r=distOn(is,x,z);
  const rim=T.MathUtils.smoothstep(r,.65,1.03);
  return is.y+.13*Math.sin(dx*.17+is.p)*Math.cos(dz*.15)+rim*(.53*Math.sin(dx*.42+dz*.27+is.p)-.70);
}
function islandAt(x,z){return terrain.find(is=>distOn(is,x,z)<=1);}
function checkpoint(i){const is=terrain[i];const x=is.x+.2,z=is.z+(is.landingZ??is.rz*.51);return v3(x,heightOn(is,x,z),z);}
function buildIsland(is,small=false) {
  const segments=small?40:76,rings=small?5:13,P=[],U=[],C=[],I=[];
  function vertex(x,y,z){P.push(x,y,z);U.push(x*.29,z*.29);const s=.83+.12*Math.sin(x*.29+z*.48)*Math.sin(z*.34)+.045*Math.cos(z*.8+x*.1);C.push(s*1.02,s,s*.93);}
  vertex(is.x,heightOn(is,is.x,is.z),is.z);
  for(let r=1;r<=rings;r++){
    for(let j=0;j<segments;j++){
      const a=TAU*j/segments,rad=r/rings*edge(is,a),x=is.x+Math.cos(a)*is.rx*rad,z=is.z+Math.sin(a)*is.rz*rad;
      vertex(x,heightOn(is,x,z),z);
    }
    for(let j=0;j<segments;j++){
      const k=(j+1)%segments,cur=1+(r-1)*segments;
      if(r===1)I.push(0,cur+k,cur+j);
      else {const prev=cur-segments;I.push(prev+j,cur+k,cur+j,prev+j,prev+k,cur+k);}
    }
  }
  const grass=put(scene,surfaceGeometry(P,U,I,C),mat.grass);grass.castShadow=false;
  const rp=[],ru=[],rc=[],ri=[];
  const depth=small?is.rx*.95:is.rx*1.02;
  const contours=[[1,0],[1.028,-.065],[1.015,-.16],[.94,-.36],[.91,-.51],[.70,-.73],[.43,-.9],[.11,-1.08]];
  contours.forEach(([factor,level],k)=>{
    for(let j=0;j<=segments;j++){
      const a=TAU*(j%segments)/segments,e=edge(is,a),rib=Math.sin(11*a+is.p)*.022+Math.sin(23*a+is.p)*.013;
      const n=k===0?0:(Math.sin(9*a+k*1.7+is.p)*.038+rib);
      const x=is.x+Math.cos(a)*is.rx*(e*factor+n)+k*.12,z=is.z+Math.sin(a)*is.rz*(e*factor+n);
      const x0=is.x+Math.cos(a)*is.rx*e,z0=is.z+Math.sin(a)*is.rz*e;
      const y=heightOn(is,x0,z0)+depth*level+(k?Math.sin(a*6+k+is.p)*.27:0);
      rp.push(x,y,z);ru.push(j/segments*Math.PI*(is.rx+is.rz)*.235,y*.25+.13*Math.sin(a*5+is.p));
      const s=(.82+.12*Math.cos(a*8+is.p)*Math.sin(k*.7+1))*(1-.21*k/contours.length);rc.push(s,s*.992,s*.95);
      if(k&&j){const q=k*(segments+1)+j;ri.push(q-segments-2,q-segments-1,q,q-segments-2,q,q-1);}
    }
  });
  const cliff=put(scene,surfaceGeometry(rp,ru,ri,rc),mat.rock);
  if(!small)solids.push(grass,cliff);
}
function roughRockGeometry(k){
  const g=new T.IcosahedronGeometry(1,2),pos=g.attributes.position,uv=g.attributes.uv,colors=[];
  const p=v3();for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);const rough=.95+.13*Math.sin(p.x*6+k)*Math.cos(p.z*5+k*.27)+.08*Math.sin(p.y*9+p.x*4);
    const x=p.x*rough+Math.sin(p.y*2.4)*.12,y=p.y*rough,z=p.z*rough;
    pos.setXYZ(i,x,y,z);uv.setXY(i,(x*.45+z*.37+1),y*.75+z*.22);
    const c=.78+.14*Math.sin(x*5+z*2)*Math.cos(y*4);colors.push(c,c*.99,c*.96);
  }g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
function scatterLandscape(){
  const temp=new T.Object3D(),instances=[[],[],[]];
  for(const is of terrain){
    for(let j=0;j<105;j++){
      const a=between(0,TAU),r=j<19?between(.78,.99):Math.sqrt(random())*.95;
      const x=is.x+Math.cos(a)*is.rx*edge(is,a)*r,z=is.z+Math.sin(a)*is.rz*edge(is,a)*r;
      // Leave the instrument approach and landing paths clear.
      if(r<.79)continue;
      const big=j<19,scale=big?between(.55,1.55):between(.12,.52);
      temp.position.set(x,heightOn(is,x,z)-.13*scale,z);temp.scale.set(scale*between(.9,1.6),scale*between(.45,1.25),scale*between(.71,1.12));temp.rotation.set(between(-.3,.3),between(0,TAU),between(-.3,.3));temp.updateMatrix();
      if(insideBaySite(is,x,z,Math.max(temp.scale.x,temp.scale.z)*.85))continue;
      instances[j%3].push(temp.matrix.clone());
      if(scale>1)blockers.push({x,z,r:scale*.82,bottom:temp.position.y-1,top:temp.position.y+temp.scale.y*.78});
    }
  }
  for(let i=0;i<3;i++){const group=new T.InstancedMesh(roughRockGeometry(i+1),mat.rock,instances[i].length);
    instances[i].forEach((m,j)=>group.setMatrixAt(j,m));group.castShadow=group.receiveShadow=true;group.computeBoundingSphere();scene.add(group);solids.push(group);}
}
function alpinePlants(){
  const groups=[[],[],[],[]],matrix=new T.Object3D();
  const names=['fescue','reed','shrub','pine'];
  function plant(type,x,y,z,w,h,rot,brightness){
    const planes=type===3?2:type===2?3:2;
    for(let n=0;n<planes;n++){
      matrix.position.set(x,y-.045,z);matrix.rotation.set(0,rot+n*Math.PI/planes,0);matrix.scale.set(w,h,1);matrix.updateMatrix();
      groups[type].push({matrix:matrix.matrix.clone(),brightness});
    }
  }
  for(const is of terrain){
    for(let j=0;j<1960;j++){
      const a=between(0,TAU),r=Math.sqrt(random())*.991,x=is.x+Math.cos(a)*is.rx*r*edge(is,a),z=is.z+Math.sin(a)*is.rz*r*edge(is,a);
      const patch=Math.sin(x*.66+Math.cos(z*.31))*Math.cos(z*.53);
      if(r<.78||patch<-.39||is.pad&&Math.hypot(x-is.x-is.pad[0],z-is.z-is.pad[1])<2.2)continue;
      const tall=patch>.28&&r>.34, h=between(.14,tall?.47:.28),w=h*between(1.16,1.77);
      plant(random()<.23?1:0,x,heightOn(is,x,z),z,w,h,between(0,TAU),between(.76,.99));
    }
    for(let i=0;i<28;i++){
      const a=between(0,TAU),r=between(.83,.98),x=is.x+Math.cos(a)*is.rx*r*edge(is,a),z=is.z+Math.sin(a)*is.rz*r*edge(is,a);
      const h=between(.22,.79);plant(2,x,heightOn(is,x,z),z,h*between(1.4,2.1),h,between(0,TAU),between(.74,.94));
    }
  }
  // Landmark trees grow out of the sheltered outer slopes of each instrument platform.
  for(const [i,dx,dz,h,yaw] of [[0,-8.4,-3,4.4,.4],[0,10.2,-2.8,3.6,.6],[0,-8,6.4,2.8,-.1],[1,-8,-2.6,4.2,.8],[1,7,1,3,.2],[2,-9,6.8,2.7,.5],[3,8.0,8,3.7,-.3],[4,-9.4,-3.6,2.7,.2],[5,8.4,2,4.6,.32],[5,-10,-1.4,3.2,-.28],[6,-8.3,-3,4.4,.1],[6,8,-1,3.4,.8]]){
    const is=terrain[i],x=is.x+dx*(i===extractionSector?1:1.52),z=is.z+dz;plant(3,x,heightOn(is,x,z)-.1,z,h*1.06,h,yaw,.84);
  }
  for(let type=0;type<4;type++){
    const m=new T.MeshBasicMaterial({map:textures[names[type]],alphaTest:type===3?.29:.21,alphaToCoverage:true,side:T.DoubleSide,color:0x8998a1,toneMapped:true});
    m.onBeforeCompile=shader=>{
      shader.uniforms.windClock=windTime;
      shader.vertexShader='uniform float windClock;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.x += uv.y*uv.y*(0.051*sin(instanceMatrix[3].x*.71+instanceMatrix[3].z*.41+windClock*1.6)+.024*sin(windClock*3.1+instanceMatrix[3].z));\n#endif');
    };
    const geo=new T.PlaneGeometry(1,1,1,2);geo.translate(0,.5,0);
    const plants=new T.InstancedMesh(geo,m,groups[type].length);
    groups[type].forEach((p,i)=>{plants.setMatrixAt(i,p.matrix);plants.setColorAt(i,new T.Color().setScalar(p.brightness));});
    plants.receiveShadow=true;plants.castShadow=type>=2;plants.computeBoundingSphere();scene.add(plants);
  }
}
function cliffLedges(){
  const sets=[[],[],[]],temp=new T.Object3D();
  for(const is of terrain){
    for(let j=0;j<75;j++){
      const a=TAU*j/75+between(-.07,.07),depth=between(.07,.73),rad=edge(is,a)*(1-depth*.32);
      const x=is.x+Math.cos(a)*is.rx*rad,z=is.z+Math.sin(a)*is.rz*rad;
      const edgeX=is.x+Math.cos(a)*is.rx*edge(is,a),edgeZ=is.z+Math.sin(a)*is.rz*edge(is,a);
      temp.position.set(x,heightOn(is,edgeX,edgeZ)-depth*is.rx,z);
      const s=between(.72,1.66);temp.scale.set(s*between(.59,1.38),s*between(1.4,2.95),s*between(.73,1.28));
      temp.position.y=Math.min(temp.position.y,heightOn(is,edgeX,edgeZ)-.83*temp.scale.y+.12);
      temp.rotation.set(between(-.24,.24),a+between(-.65,.65),between(-.24,.24));temp.updateMatrix();
      sets[j%3].push(temp.matrix.clone());
    }
  }
  sets.forEach((list,i)=>{const cluster=new T.InstancedMesh(roughRockGeometry(i+5),mat.rock,list.length);list.forEach((m,j)=>cluster.setMatrixAt(j,m));cluster.castShadow=cluster.receiveShadow=true;cluster.computeBoundingSphere();scene.add(cluster);solids.push(cluster);});
}

function groupAt(x=0,y=0,z=0,parent=scene){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function addWindsock(x,z,scale=1){
  const is=islandAt(x,z);if(!is)return;
  const g=groupAt(x,heightOn(is,x,z),z),s=scale;
  cyl(g,0,.11,0,.45,.55,.22,mat.concrete);cyl(g,0,2.65*s,0,.045*s,.085*s,5.3*s,mat.steel,12);
  for(const a of [0,2.1,4.2])rod(g,v3(0,3.9*s,0),v3(Math.cos(a)*1.5*s,.1,Math.sin(a)*1.5*s),.009*s,mat.dark,5);
  const pivot=groupAt(0,5.1*s,0,g);pivot.rotation.y=-.5;
  for(let i=0;i<5;i++){const length=.45*s,r0=(.37-.047*i)*s,r1=(.323-.047*i)*s;
    const seg=cyl(pivot,(i+.5)*length,-i*i*.009*s,0,r1,r0,length*1.02,i%2?mat.ivory:mat.orange,20);seg.rotation.z=-Math.PI/2-i*.024;
  }windSocks.push(pivot);bake(g);
}
function addMast(x,z,h=6){
  const y=heightOn(islandAt(x,z),x,z),g=groupAt(x,y,z),w=.48;
  for(const [dx,dz] of [[-w,-w],[w,-w],[0,w]])rod(g,v3(dx,0,dz),v3(dx*.25,h,dz*.25),.043,mat.steel);
  for(let i=0;i<5;i++){const t=i/5,s=1-.75*t,ns=1-.75*(i+1)/5,lo=h*t,hi=h*(i+1)/5;
    rod(g,v3(-w*s,lo,-w*s),v3(w*ns,hi,-w*ns),.025,mat.bright);rod(g,v3(w*s,lo,-w*s),v3(0,hi,w*ns),.024,mat.dark);rod(g,v3(0,lo,w*s),v3(-w*ns,hi,-w*ns),.024,mat.bright);
  }
  const an=groupAt(0,h+.14,0,g);
  for(let i=0;i<3;i++){const a=TAU*i/3,xx=.39*Math.cos(a),zz=.39*Math.sin(a);rod(an,v3(),v3(xx,0,zz),.022,mat.bright);sphere(an,xx,0,zz,.12,mat.dark,1,.77,1);}
  bake(an);turbines.push(an);bake(g);
}
function makeStation(){
  const is=terrain[extractionSector],x=is.x+2,z=is.z-4,y=heightOn(is,x,z),g=groupAt(x,y,z);
  cyl(g,0,.25,0,4.8,5.1,.65,mat.concrete,60);
  cyl(g,0,2.1,0,3.75,3.8,3.25,mat.ivory,64);
  cyl(g,0,3.16,0,3.83,3.83,.65,mat.glass,64);
  for(let i=0;i<48;i++){const a=TAU*i/48,s=Math.sin(a),c=Math.cos(a);
    cyl(g,s*3.79,1.9,c*3.79,.022,.027,3.14,i%4?mat.ivory:mat.steel,7);
    if(i%2===0){box(g,s*3.84,3.17,c*3.84,.075,.69,.09,mat.dark).rotation.y=a;}
  }
  const roof=put(g,new T.SphereGeometry(3.94,52,18,0,TAU,0,Math.PI/2),mat.orange,0,3.64,0);roof.scale.y=.50;
  for(let i=0;i<16;i++){const a=TAU*i/16,pts=[];for(let j=0;j<=12;j++){const t=j/12*Math.PI*.49;pts.push(v3(Math.cos(a)*3.96*Math.cos(t),3.66+1.982*Math.sin(t),Math.sin(a)*3.96*Math.cos(t)));}put(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.035,5,false),mat.dark);}
  for(const h of [.55,2.83,3.51,3.66])torus(g,0,h,0,3.82,.07,mat.steel,true);
  cyl(g,0,6.5,0,.045,.08,2.3,mat.bright,10);
  for(let i=0;i<16;i++){const a=i/16*TAU;if(Math.abs(a-Math.PI/2)<.7)continue;rod(g,v3(4.52*Math.cos(a),.54,4.52*Math.sin(a)),v3(4.52*Math.cos(a),1.50,4.52*Math.sin(a)),.041,mat.steel);}
  for(const h of [.99,1.48]){const ring=put(g,new T.TorusGeometry(4.52,.041,7,64,TAU-.95),mat.steel,0,h,0);ring.rotation.set(Math.PI/2,0,Math.PI/2+.48);}
  box(g,0,1.48,3.79,1.32,2.1,.19,mat.dark,.04);box(g,0,1.47,3.91,1.13,1.91,.08,mat.green,.03);
  box(g,-.38,1.42,3.97,.25,.05,.07,mat.bright,.015);
  for(let i=0;i<4;i++)box(g,0,.42-i*.12,4.13+i*.31,1.82,.20,.46,mat.concrete,.035);
  for(const dx of [-2.3,2.3]){const s=groupAt(dx,1.58,3.28,g);s.rotation.y=dx*.09;box(s,0,0,0,.9,.73,.25,mat.dark,.05);for(let i=0;i<5;i++)box(s,0,-.24+i*.115,.15,.76,.031,.09,mat.steel);bake(s);}
  bake(g);g.traverse(n=>{if(n.isMesh)solids.push(n);});blockers.push({x,z,r:3.97,bottom:y-.4,top:y+4.6});
  addMast(x-5.3,z-1,9.2);addWindsock(x+5.2,z+1,1.25);
}
function makeBeacon(is,i){
  const x=is.x+is.pad[0],z=is.z+is.pad[1],y=heightOn(is,x,z);
  const g=groupAt(x,y,z),corePos=v3(x-2.5,y+2.25,z-.12);
  cyl(g,0,.06,0,2.04,2.14,.20,mat.dark,56);cyl(g,0,.18,0,1.81,1.89,.12,mat.steel,56);
  cyl(g,0,.25,0,1.60,1.68,.09,mat.dark,56);
  for(let n=0;n<22;n++){const a=n/22*TAU,s=Math.sin(a),c=Math.cos(a);
    const tile=box(g,s*1.96,.183,c*1.96,.17,.065,.22,n%2?mat.orange:mat.ivory,.015);tile.rotation.y=a;
    const slat=box(g,s*.91,.31,c*.91,.095,.065,1.25,mat.steel,.02);slat.rotation.y=a+.18;
  }
  cyl(g,0,.34,0,.32,.39,.13,mat.orange);
  cyl(g,-2.5,.16,-.12,.55,.65,.32,mat.concrete);
  cyl(g,-2.5,1.11,-.12,.12,.19,1.92,mat.dark,16);
  for(let j=0;j<4;j++)cyl(g,-2.5,.65+j*.26,-.12,.149,.15,.085,j%2?mat.ivory:mat.orange,16);
  const yoke=torus(g,-2.5,2.26,-.12,.72,.085,mat.steel);yoke.rotation.y=.15;
  bake(g);
  const lensMat=emission(0x698990,.35),lens=sphere(g,-2.5,2.25,-.12,.47,lensMat,1,1,.79);
  const ring=torus(g,-2.5,2.25,-.12,.59,.025,lensMat);
  const floorLight=torus(g,0,.301,0,1.75,.035,lensMat,true);
  const flow=groupAt(0,.4,0,g),windMat=new T.MeshBasicMaterial({color:0xa8efdb,transparent:true,opacity:.29,depthWrite:false});
  for(let j=0;j<3;j++){const pts=[];for(let k=0;k<=40;k++){const t=k/40,a=t*TAU*1.12+j*TAU/3;pts.push(v3(Math.cos(a)*(1.48-.42*t),.15+t*3.75,Math.sin(a)*(1.48-.42*t)));}const mesh=put(flow,new T.TubeGeometry(new T.CatmullRomCurve3(pts),42,.019,4,false),windMat);mesh.castShadow=false;}
  flow.visible=false;
  beacons.push({root:g,core:corePos,pad:v3(x,y+.30,z),mat:lensMat,ring,floorLight,flow,lit:false});
}
function distantSkyline(){
  const silhouettes=[[-60,6,-68,33,0],[51,8,-61,26,1],[-55,13,-145,44,1],[76,5,-143,40,0],
    [-80,-2,2,31,1],[47,-5,44,24,0],[-67,3,69,43,0],[53,6,-204,45,1],[-72,9,-237,42,0],[80,8,-274,49,1],[0,15,-337,52,1],[117,4,3,55,0]];
  for(const [x,y,z,width,variant] of silhouettes){
    const tex=variant?textures.ridge:textures.crag;
    const island=new T.Sprite(new T.SpriteMaterial({map:tex,color:0x8498ab,fog:false,opacity:.48,alphaTest:.008,transparent:true,depthWrite:false}));
    island.renderOrder=-5;island.scale.set(width,width*tex.image.height/tex.image.width,1);island.position.set(x,y,z);scene.add(island);
  }
  function cloud(x,y,z,w,h,variant,opacity){
    const mist=new T.Sprite(new T.SpriteMaterial({map:variant?textures.mist:textures.cloud,color:0x9dabb6,transparent:true,opacity,depthWrite:false,fog:true,toneMapped:false}));
    mist.position.set(x,y,z);mist.scale.set(w,h,1);scene.add(mist);
  }
  // Mist stays below the playable deck so targets and landing pads stay legible from every approach.
  for(const [x,y,z,w,h,v,o] of [
    [-19,-7,-14,36,10,0,.85],[17,-9,-18,40,12,1,.74],[-21,-6,-48,38,9,1,.83],[8,-7,-45,34,11,0,.9],
    [25,-6,-67,43,12,1,.89],[-9,-5,-78,32,10,0,.87],[2,-2,-103,49,11,1,.83],
    [-44,-9,-38,58,14,0,.88],[39,-9,-39,54,13,0,.83],[-46,-3,-96,48,11,1,.69],
    [44,-5,-118,66,15,0,.82],[0,-10,26,44,13,1,.72],[-31,-11,10,46,14,0,.82],[-20,-6,-151,45,11,1,.78],[24,-7,-190,44,9,0,.78],[-15,-5,-232,49,10,1,.8],[24,-7,-267,47,10,0,.76]
  ])cloud(x,y,z,w,h,v,o);
}


function buildWorld(images){
  scene=new T.Scene();scene.fog=new T.FogExp2(0x475965,.024);
  camera=new T.PerspectiveCamera(65,1,.08,500);camera.rotation.order='YXZ';scene.add(camera);
  prepareMaterials(images);scene.background=textures.sky;scene.backgroundRotation.y=.52;scene.backgroundIntensity=.38;
  const pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromEquirectangular(textures.sky).texture;pmrem.dispose();
  scene.environment=env;scene.environmentIntensity=.53;
  skyFill=new T.HemisphereLight(0xb5d0e9,0x505b64,.83);scene.add(skyFill);
  sun=new T.DirectionalLight(0xb3cde3,1.00);sun.position.set(-36,33,-50);
  sun.target.position.set(0,1,-29);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-25,right:25,top:24,bottom:-24,near:1,far:155});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.035;sun.shadow.bias=-.00035;scene.add(sun,sun.target);
  terrain.forEach(is=>{stationScenery.push(groupAt());buildIsland(is);});
  distantSkyline();
  scatterLandscape();cliffLedges();alpinePlants();buildCompound();dressSet();addStationScenery(extractionSector,makeStation);
  combatSites.forEach((is,i)=>addStationScenery(i,()=>makeBeacon(is,i)));
  bindRoadSurfaces();buildStationAir();installHorizon();
  viewScene=new T.Scene();viewCamera=new T.PerspectiveCamera(48,1,.012,8);viewScene.add(viewCamera);
  modelRoot=groupAt(0,0,0,viewScene);
}
