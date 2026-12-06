// The visible skin, animated hit surface and detachable pieces share the same rest-pose vertices.
const torso=0, leftChest=1, rightChest=2, leftArm=3, rightArm=4, leftLeg=5, rightLeg=6, crown=7;
let cutMaterial;
function bodyRegion(x,y,dominant,breadth){
  const side=x<0?0:1,ax=Math.abs(x);
  const seam=.008*Math.sin(x*119+y*61)+.005*Math.sin(x*47-y*98);
  if(y>.878+seam)return crown;
  if(dominant>=5&&dominant<=10&&y<.820+seam)return leftArm+side;
  if(y<.353+seam)return leftLeg+side;
  if(y>.526+seam&&y<.822+seam&&ax>(.035+seam)*breadth)return leftChest+side;
  return torso;
}
function fractureLayout(geo,vertexMap,breadth){
  const pos=geo.attributes.position,uv=geo.attributes.uv,skin=geo.attributes.skinIndex,weight=geo.attributes.skinWeight;
  const index=geo.index.array,reverse=new Int32Array(pos.count).fill(-1);
  for(const [key,i] of vertexMap)if(key%2===0)reverse[i]=vertexMap.get(key+1)??-1;
  const parts=Array.from({length:8},()=>({surface:[],seams:[],proxy:[]}));
  const clusterIndex=new Map(),proxyVertices=[],clusters=new Int32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const side=reverse[i]>=0?0:1;
    const key=Math.round(pos.getX(i)*40)+','+Math.round(pos.getY(i)*40)+','+side;
    let to=clusterIndex.get(key);
    if(to===undefined){to=proxyVertices.length;clusterIndex.set(key,to);proxyVertices.push(i);}
    clusters[i]=to;
  }
  // Pair front and rear vertices to seal the cross-section at each break.
  const edges=new Map(),seams=[];
  function join(a,b,part){
    const key=a<b?a*pos.count+b:b*pos.count+a,other=edges.get(key);
    if(other===undefined){edges.set(key,part);return;}
    edges.delete(key);
    if(other===part)return;
    const faces=[a,b,reverse[b],a,reverse[b],reverse[a]];
    seams.push({first:part,second:other,faces});
    parts[part].seams.push(...faces);parts[other].seams.push(...faces);
  }
  for(let n=0;n<index.length;n+=3){
    const a=index[n],b=index[n+1],c=index[n+2];
    const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3;
    const bone=weight.getX(a)>=weight.getY(a)?skin.getX(a):skin.getY(a);
    const part=bodyRegion(x,y,bone,breadth);
    parts[part].surface.push(a,b,c);
    const ia=clusters[a],ib=clusters[b],ic=clusters[c];
    if(ia!==ib&&ib!==ic&&ia!==ic)parts[part].proxy.push(ia,ib,ic);
    if(reverse[a]>=0&&reverse[b]>=0&&reverse[c]>=0){join(a,b,part);join(b,c,part);join(c,a,part);}
  }
  for(const part of parts){
    const local=new Map(),sources=[],tex=[];
    function compact(i){
      let j=local.get(i);
      if(j===undefined){j=sources.length;local.set(i,j);sources.push(i);tex.push(uv.getX(i),uv.getY(i));}
      return j;
    }
    const ids=part.surface.concat(part.seams).map(compact);
    part.indices=new T.Uint16BufferAttribute(ids,1);
    part.uv=new T.Float32BufferAttribute(tex,2);
    part.sources=sources;part.surface=Uint32Array.from(part.surface);part.proxy=Uint16Array.from(part.proxy);
  }
  return {parts,seams,proxyVertices,maxIndices:index.length+6*seams.length};
}
function makeWoundSurface(e){
  if(e.woundGeo)return;
  const base=e.asset.geo,geo=new T.BufferGeometry(),n=base.attributes.position.count;
  for(const [name,attribute] of Object.entries(base.attributes))geo.setAttribute(name,attribute);
  const tint=new T.Float32BufferAttribute(new Float32Array(n*3).fill(1),3);
  tint.setUsage(T.DynamicDrawUsage);geo.setAttribute('color',tint);
  const indices=new base.index.array.constructor(e.asset.layout.maxIndices);
  indices.set(base.index.array);
  geo.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));
  geo.setDrawRange(0,base.index.count);geo.addGroup(0,base.index.count,0);
  geo.boundingSphere=base.boundingSphere.clone();e.woundGeo=geo;
}
function restoreSkin(e){
  e.mesh.geometry=e.asset.geo;e.mesh.material=e.asset.material;
  e.missingParts=0;e.wear.fill(0);e.hitPitch=e.hitRoll=e.pushX=e.pushZ=0;e.fallPitch=-1;
  e.poseVersion++;e.hitVersion=-1;
  if(e.woundGeo){
    const g=e.woundGeo;g.attributes.color.array.fill(1);g.attributes.color.needsUpdate=true;
    g.index.array.set(e.asset.geo.index.array);g.index.needsUpdate=true;
    g.clearGroups();g.addGroup(0,e.asset.geo.index.count,0);g.setDrawRange(0,e.asset.geo.index.count);
  }
}
function markSkin(e,where,radius){
  makeWoundSurface(e);
  const g=e.woundGeo,pos=g.attributes.position,color=g.attributes.color,r2=radius*radius;
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-where.x,dy=pos.getY(i)-where.y,dz=(pos.getZ(i)-where.z)*.76;
    const d=dx*dx+dy*dy+dz*dz;if(d>=r2)continue;
    const grain=.82+.18*Math.sin(pos.getX(i)*378+pos.getY(i)*189);
    const f=Math.min(1,(1-d/r2)*2.6)*grain,at=i*3,a=color.array;
    a[at]=Math.min(a[at],1-.38*f);a[at+1]=Math.min(a[at+1],1-.974*f);a[at+2]=Math.min(a[at+2],1-.952*f);
  }
  color.needsUpdate=true;e.mesh.geometry=g;e.mesh.material=e.asset.damageMaterials;
}
function rebuildSkin(e){
  const g=e.woundGeo,out=g.index.array,{parts,seams}=e.asset.layout;
  let count=0;
  for(let i=0;i<parts.length;i++){
    if(e.missingParts&(1<<i))continue;
    out.set(parts[i].surface,count);count+=parts[i].surface.length;
  }
  const skinCount=count;
  for(const seam of seams){
    const a=Boolean(e.missingParts&(1<<seam.first)),b=Boolean(e.missingParts&(1<<seam.second));
    if(a===b)continue;
    out.set(seam.faces,count);count+=6;
  }
  g.clearGroups();g.addGroup(0,skinCount,0);if(count>skinCount)g.addGroup(skinCount,count-skinCount,1);
  g.setDrawRange(0,count);g.index.needsUpdate=true;
}
const intersection=v3(),nearContact=v3(),bary=v3();
function updateHitSurface(e){
  if(e.hitVersion===e.poseVersion)return;
  e.root.updateMatrixWorld(true);
  const originals=e.asset.layout.proxyVertices;
  for(let j=0;j<originals.length;j++){
    const p=e.proxyPose[j]||(e.proxyPose[j]=v3());
    e.mesh.getVertexPosition(originals[j],p).applyMatrix4(e.mesh.matrixWorld);
  }
  e.hitVersion=e.poseVersion;
}
function traceBody(e,ray,range){
  if(e.air)return traceFlyer(e,ray,range);
  updateHitSurface(e);
  const {parts,proxyVertices}=e.asset.layout,pose=e.proxyPose;
  let near=range*range,zone=-1,ia,ib,ic;
  for(let i=0;i<parts.length;i++){
    if(e.missingParts&(1<<i))continue;
    const triangles=parts[i].proxy;
    for(let k=0;k<triangles.length;k+=3){
      const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
      if(!ray.intersectTriangle(pose[a],pose[b],pose[c],false,intersection))continue;
      const d=intersection.distanceToSquared(ray.origin);
      if(d>=near)continue;
      near=d;zone=i;ia=a;ib=b;ic=c;nearContact.copy(intersection);
    }
  }
  if(zone<0)return null;
  T.Triangle.getBarycoord(nearContact,pose[ia],pose[ib],pose[ic],bary);
  const p=e.asset.geo.attributes.position,rest=v3().fromBufferAttribute(p,proxyVertices[ia]).multiplyScalar(bary.x);
  rest.addScaledVector(intersection.fromBufferAttribute(p,proxyVertices[ib]),bary.y);
  rest.addScaledVector(intersection.fromBufferAttribute(p,proxyVertices[ic]),bary.z);
  return {e,d:Math.sqrt(near),bonus:zone===crown?1.5:1,part:zone,point:nearContact.clone(),rest};
}
