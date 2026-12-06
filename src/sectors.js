// Lights, weather, field supplies and landmarks belong to the deck the player is standing on.
const sectorProfiles=[
  {fog:0x586b78,density:.023,sky:.43,ambient:0xbcd1df,sun:0xf3c59c,rain:.72,
    floor:'pavement',wet:.94,fill:0x95c9d9,power:24,beam:.165,mist:0xb1b0a3,mistAlpha:.19,echo:.48,
    lamps:[[-5.9,4.75,0xffad67],[5.9,-7.5,0xffad67],[4.9,8,0xb4ccdd]],stock:['med',-4.65,4.65]},
  {fog:0x3c5368,density:.031,sky:.34,ambient:0xabc3d6,sun:0x94b2cc,rain:1,
    floor:'pavement',wet:1,fill:0xb2cce4,power:27,beam:.19,mist:0xc4b5a7,mistAlpha:.22,echo:.66,
    lanes:[[-3.13,-.92],[3.56,.99]],lamps:[[-4.0,-5.7,0xff9e4e],[5.1,-1.95,0xffbd76],[5.25,7.65,0x9cc8e7]],stock:['ammo',6.55,-.94]},
  {fog:0x49706f,density:.029,sky:.46,ambient:0xabded1,sun:0xaddede,rain:.58,
    floor:'pumpFloor',wet:.97,fill:0x83d9ce,power:27,beam:.16,mist:0xa5d7d1,mistAlpha:.24,echo:.72,
    lanes:[[-2.45,-2.9],[2.80,-2.1]],lamps:[[-4.35,2.05,0x8cd8d1],[4.10,-5.25,0xffc981],[-4.4,6.05,0xb0eee3]],stock:['med',3.45,4.45]},
  {fog:0x7a7c71,density:.018,sky:.62,ambient:0xd4d5c6,sun:0xffcf9a,rain:0,
    floor:'railFloor',wet:.25,fill:0xe5cb91,power:22,beam:.10,mist:0xd7c6a7,mistAlpha:.135,echo:.44,
    lanes:[[-2.30,-4.95],[3.45,-3.7]],lamps:[[-4.65,4.6,0xffd48d],[3.78,-9.70,0xffbf65],[5.8,8.96,0xcce0d5]],stock:['ammo',3.08,6.45]},
  {fog:0x69524c,density:.030,sky:.31,ambient:0xc5b4a8,sun:0xf3ad79,rain:.04,
    floor:'foundryFloor',wet:.39,fill:0xff9462,power:34,beam:.185,mist:0xc39577,mistAlpha:.19,echo:.82,
    lanes:[[-2.76,-3.4],[3.14,-1.0]],lamps:[[-4.85,-1.4,0xff9154],[5.3,-6.8,0xffa35d],[5.0,5.7,0x9cbaca]],stock:['ammo',-3.50,5.05]},
  {fog:0x435658,density:.038,sky:.255,ambient:0xa7c8c6,sun:0x9cbdbb,rain:.27,
    floor:'processFloor',wet:.71,fill:0xb4d7cd,power:28,beam:.185,mist:0xb9907f,mistAlpha:.21,echo:.88,
    lanes:[[-3.52,-3.22],[5.56,-1.30]],lamps:[[-5.4,-2.7,0xff583c],[3.65,-6.2,0xff764e],[4.7,4.4,0x98cfce]],stock:['med',5.25,2.65]},
  {fog:0x8b9da4,density:.014,sky:.70,ambient:0xd1e3e8,sun:0xffdeb1,rain:0,
    floor:'landingFloor',wet:.26,fill:0x82d3b4,power:14,beam:.065,mist:0xc1d1d3,mistAlpha:.09,echo:.41,
    lamps:[[-5.9,4.75,0xa8d7de],[5.9,-7.5,0xbddee1],[4.9,8,0x9ad4df]]}
];
const weatherTarget=new T.Color();
let skyFill;
function mixSectorWeather(from,to,t){
  const a=sectorProfiles[from],b=sectorProfiles[to];
  scene.fog.color.setHex(a.fog).lerp(weatherTarget.setHex(b.fog),t);
  scene.fog.density=T.MathUtils.lerp(a.density,b.density,t);
  scene.backgroundIntensity=T.MathUtils.lerp(a.sky,b.sky,t);hazeIntensity.value=scene.backgroundIntensity;
  skyFill.color.setHex(a.ambient).lerp(weatherTarget.setHex(b.ambient),t);
  sun.color.setHex(a.sun).lerp(weatherTarget.setHex(b.sun),t);
  rainAmount.value=T.MathUtils.lerp(a.rain,b.rain,t);
  if(wetAir){const count=wetAir.geometry.attributes.position.count;
    wetAir.geometry.setDrawRange(0,2*Math.floor(count*.5*T.MathUtils.lerp(a.rain,b.rain,t)));}
}
function fieldStock(sector){
  const [type,dx,dz]=sectorProfiles[sector].stock,is=terrain[sector],x=is.x+dx,z=is.z+dz;
  spawnDrop(type,v3(x,heightOn(is,x,z)+.06,z));
}
function cargoContainer(is,dx,dz,length,layers,alongX,paint,mark){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.08,z);
  const w=2.64,h=2.52,d=length,m=standard(paint,.62,.32,{map:textures.siding,bumpMap:textures.siding,bumpScale:.018});
  if(alongX)g.rotation.y=Math.PI/2;
  for(let k=0;k<layers;k++){
    const y=k*h;
    box(g,0,y+h*.5,0,w,h-.07,d,m,.045);
    for(const s of [-1,1]){
      for(const yy of [.09,h-.09])box(g,s*(w/2+.018),y+yy,0,.082,.12,d+.05,mat.duct);
      for(let zz=-d/2+.20;zz<d/2-.12;zz+=.31)box(g,s*(w/2+.014),y+h*.5,zz,.086,h-.29,.102,m);
      for(const end of [-1,1]){
        const face=end*(d/2+.036);
        box(g,s*(w/2-.075),y+h*.5,face,.13,h,.082,mat.duct);
        box(g,s*w*.245,y+h*.51,face,w*.465,h-.28,.058,m,.03);
        for(const px of [.21,.72]){
          const at=s*px;rod(g,v3(at,y+.21,face+end*.060),v3(at,y+h-.21,face+end*.060),.031,mat.duct,8);
          box(g,at+s*.07,y+.80,face+end*.10,.22,.042,.06,mat.dark);
        }
      }
    }
  }
  const plate=signFace('FREIGHT','WEST TRANSFER',mark);
  put(g,new T.PlaneGeometry(1.58,.36),plate,0,h*layers-.48,d/2+.132);
  const side=put(g,new T.PlaneGeometry(2.18,.45),plate,w/2+.079,h*layers-.62,0);side.rotation.y=Math.PI/2;
  installBlock(g,x,z,alongX?d:w,alongX?w:d,h*layers);
}
function freightCrane(is){
  const x=is.x-7.55,z=is.z-7.0,g=groupAt(x,heightOn(is,x,z),z);
  const m=standard(0xd6a050,.57,.36,{map:textures.ivory,bumpMap:textures.steel,bumpScale:.008});
  for(const side of [-1,1])for(const end of [-1,1]){
    const dx=side*1.05,dz=end*.90;
    box(g,dx,.28,dz,.55,.56,.64,mat.cement,.03);
    box(g,dx,3.32,dz,.17,6.05,.17,m);
  }
  for(let h=.61;h<6;h+=1.43)for(const s of [-1,1]){
    rod(g,v3(-1.05,h,s*.90),v3(1.05,h+1.43,s*.90),.073,m);
    rod(g,v3(s*1.05,h,-.9),v3(s*1.05,h+1.43,.9),.062,m);
  }
  box(g,.15,6.18,0,3.16,.44,2.48,m);
  box(g,.82,6.73,.74,1.45,1.05,1.25,mat.duct,.055);
  box(g,.82,6.84,1.385,1.27,.59,.035,mat.sunGlass);
  box(g,.82,7.29,.74,1.62,.12,1.40,m);
  const lo=-2.1,hi=11.46,boomY=u=>6.54+.175*(u-lo);
  for(const s of [-1,1]){
    for(const up of [0,.86])rod(g,v3(lo,boomY(lo)+up,s*.52),v3(hi,boomY(hi)+up,s*.52),.112,m);
    for(let j=0;j<10;j++){const a=T.MathUtils.lerp(lo,hi,j/10),b=T.MathUtils.lerp(lo,hi,(j+1)/10);
      rod(g,v3(a,boomY(a)+(j%2?.86:0),s*.52),v3(b,boomY(b)+(j%2?0:.86),s*.52),.052,m);}
  }
  for(const u of [lo,0,3.8,7.2,hi])rod(g,v3(u,boomY(u),-.52),v3(u,boomY(u),.52),.061,m);
  box(g,-2.72,6.74,0,1.75,1.12,1.7,mat.duct,.10);
  for(const y of [6.36,6.69,7.02])box(g,-2.72,y,.86,1.67,.055,.056,m);
  for(const s of [-1,1])rod(g,v3(9.80,boomY(9.8),s*.23),v3(9.80,5.12,s*.074),.017,mat.dark);
  box(g,9.80,5.11,0,.46,.31,.30,m,.05);
  const hook=put(g,new T.TorusGeometry(.19,.042,8,20,Math.PI*1.55),mat.duct,9.8,4.87,0);hook.rotation.z=1.30;
  installBlock(g,x,z,2.32,2.05,6.3);
}
function freightYard(is){
  cargoContainer(is,-5.6,-.82,6.16,2,false,0x91634e,'18');
  cargoContainer(is,-8.82,1.15,6.16,1,false,0x556b6c,'27');
  cargoContainer(is,5.72,2.5,4.55,1,false,0x57777d,'04');
  cargoContainer(is,8.05,-5.35,6.24,2,true,0x78665a,'09');
  cacheProps(is,-1.16,-.72);
  freightCrane(is);barricade(is,-3.85,-4.52,1.60);
  const g=groupAt();
  for(const dx of [-3.45,3.68])for(let n=0;n<15;n++){
    const x=is.x+dx,z=is.z-7.8+n*1.07;
    box(g,x,heightOn(is,x,z)+.078,z,.080,.022,1.09,mat.duct);
  }
  bake(g);
}
function processTank(is,dx,dz,r,h,code){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.07,z),steel=mat.vessel;
  cyl(g,0,.21,0,r+.22,r+.33,.42,mat.cement,44);
  cyl(g,0,h*.5+.25,0,r,r,h,steel,56);
  const cap=put(g,new T.SphereGeometry(r,40,10,0,TAU,0,Math.PI/2),steel,0,h+.22,0);cap.scale.y=.24;
  for(const y of [.51,h*.38,h*.70,h+.22])torus(g,0,y,0,r+.012,.042,mat.duct,true);
  for(const y of [h*.70-.10,h*.70+.10])torus(g,0,y,0,r+.023,.046,mat.oxide,true);
  for(let j=0;j<12;j++){const a=j*TAU/12;
    rod(g,v3((r-.15)*Math.cos(a),h+.32,(r-.15)*Math.sin(a)),v3((r-.15)*Math.cos(a),h+1.0,(r-.15)*Math.sin(a)),.030,mat.duct,8);}
  torus(g,0,h+.98,0,r-.15,.033,mat.duct,true);
  for(const s of [-1,1])rod(g,v3(s*.23,.25,r+.13),v3(s*.23,h+.99,r+.13),.040,mat.duct);
  for(let y=.45;y<h+.95;y+=.34)rod(g,v3(-.23,y,r+.13),v3(.23,y,r+.13),.025,mat.duct);
  const sign=put(g,new T.PlaneGeometry(1.45,.66),signFace('零号','CONTAINMENT',code),-r*.53,h*.48,r*.87+.035);
  sign.rotation.y=-.55;
  bake(g);g.traverse(o=>{if(o.isMesh)solids.push(o);});
  blockers.push({x,z,r:r+.10,bottom:g.position.y-.4,top:g.position.y+h+.58});
}
function containmentYard(is){
  mat.vessel=standard(0xacb7b0,.51,.39,{map:textures.siding,bumpMap:textures.cement,bumpScale:.017});
  processTank(is,-5.98,1.08,2.16,4.54,'A');
  processTank(is,-7.30,-6.35,1.87,5.52,'B');
  processTank(is,7.68,-5.23,2.45,6.42,'C');
  barricade(is,-3.06,2.65,1.46);barricade(is,3.37,-2.05,2.14);
  cacheProps(is,7.25,2.86);
  const rack=groupAt(is.x,is.y,is.z);
  for(const z of [-4.92,-4.23]){
    for(const x of [-4.37,3.03]){box(rack,x,2.13,z,.12,4.27,.13,mat.duct);box(rack,x,.72,z,.20,.43,.21,mat.oxide);}
    box(rack,.04,4.26,z,9.30,.21,.13,mat.duct);
  }
  for(const [z,r] of [[-4.84,.24],[-4.36,.19]]){
    rod(rack,v3(-6.35,4.60,z),v3(7.5,4.60,z),r,mat.pipe,24);
    for(let x=-6.05;x<7.4;x+=1.86)rod(rack,v3(x-.055,4.60,z),v3(x+.055,4.60,z),r+.06,mat.duct,18);
  }
  const sig=signFace('零号封锁区','ISOLATION / NO ENTRY',String(terrain.indexOf(is)+1).padStart(2,'0'));
  put(rack,new T.PlaneGeometry(2.85,.54),sig,1.98,4.07,-4.07);
  for(const x of [-4.37,3.03])blockers.push({x:is.x+x,z:is.z-4.58,w:.09,d:.43,bottom:is.y-.3,top:is.y+4.27});
  for(const dx of [-3.92,3.98]){
    box(rack,dx,3.89,-4.08,.83,.21,.18,mat.dark);
    box(rack,dx,3.87,-3.97,.66,.095,.09,mat.red);
    sceneryGlow(rack,dx,3.87,-3.92,0xe85937,1.14,.60);
  }
  bake(rack);rack.traverse(o=>{if(o.isMesh)solids.push(o);});
}
function summitApproach(is){
  const g=groupAt(),mark=standard(0xc0c9bb,.83,.04);
  const x=is.x-5.8,z=is.z+2.65,y=heightOn(is,x,z)+.085;
  const ring=put(g,new T.RingGeometry(2.04,2.14,48),mark,x,y,z);ring.rotation.x=-Math.PI/2;
  for(const side of [-1,1])box(g,x+side*.48,y+.013,z,.15,.013,1.45,mark);
  box(g,x,y+.015,z,.94,.013,.15,mark);
  for(let k=0;k<5;k++)for(const side of [-1,1]){
    const xx=is.x+T.MathUtils.lerp(.5,2,k/4)+side*1.69,zz=is.z+8.4-k*1.68,yy=heightOn(is,xx,zz)+.082;
    box(g,xx,yy,zz,.145,.073,.54,mat.duct);
    box(g,xx,yy+.043,zz,.068,.026,.41,mat.ice);
  }
  bake(g);addMast(is.x+6.25,is.z+1.85,6.30);
}

