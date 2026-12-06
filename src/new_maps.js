// Each yard has a clear north gate, a walkable approach to the relay and its own silhouette.
const pumpWheels=[],furnaceMouths=[];
function sitePlate(g,x,y,z,width,height,title,subtitle,code){
  box(g,x,y,z-.045,width+.08,height+.08,.085,mat.dark,.025);
  put(g,new T.PlaneGeometry(width,height),signFace(title,subtitle,code),x,y,z+.005);
}
function bentPipe(g,points,r,material){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>v3(x,y,z)));
  return put(g,new T.TubeGeometry(curve,Math.max(12,points.length*5),r,16,false),material);
}
function pumpBasin(is,dx,dz,w,length,water){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.11,z);
  box(g,0,.31,0,w,.63,length,mat.cement);
  const rim=.20,surface=put(g,new T.PlaneGeometry(w-rim*2,length-rim*2),water,0,.641,0);
  surface.rotation.x=-Math.PI/2;
  for(const s of [-1,1]){
    box(g,s*(w-rim)/2,.64,0,rim,.46,length,mat.cement,.036);
    box(g,0,.64,s*(length-rim)/2,w-.30,.46,rim,mat.cement,.03);
  }
  const inner=-Math.sign(dx)*(w/2-.15);
  for(let n=0;n<6;n++){
    const zz=-length*.46+n*length*.184;
    cyl(g,inner,1.15,zz,.038,.043,.87,mat.brass,8);
    box(g,inner,.87,zz,.14,.065,.13,mat.duct);
  }
  for(const yy of [1.12,1.56])rod(g,v3(inner,yy,-length*.46),v3(inner,yy,length*.46),.039,mat.brass);
  installBlock(g,x,z,w,length,.84);
}
function pumpMachine(is,dx,dz,paint,code){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.11,z),side=Math.sign(dx);
  box(g,0,.27,0,3.02,.56,3.64,mat.cement,.10);
  box(g,0,.65,0,2.56,.20,3.25,mat.duct,.055);
  for(const a of [-1,1])box(g,a*.68,.89,.13,.36,.52,1.68,paint,.05);
  const housing=cyl(g,0,1.77,.02,1.05,1.05,1.32,paint,40);housing.rotation.x=Math.PI/2;
  torus(g,0,1.77,.70,.94,.12,paint);torus(g,0,1.77,.79,.75,.055,mat.duct);
  const cavity=cyl(g,0,1.77,.69,.83,.83,.045,mat.dark,32);cavity.rotation.x=Math.PI/2;
  const wheel=groupAt(0,1.77,.76,g);
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    const blade=box(wheel,Math.cos(a)*.44,Math.sin(a)*.44,.025,.57,.19,.096,mat.brass,.028);
    blade.rotation.set(0,.22,a+.41);
  }
  const hub=cyl(wheel,0,0,.052,.19,.22,.14,mat.duct,18);hub.rotation.x=Math.PI/2;
  bake(wheel);pumpWheels.push(wheel);
  for(let j=0;j<12;j++){
    const a=j*TAU/12,bolt=cyl(g,Math.cos(a)*.97,1.77+Math.sin(a)*.97,.808,.054,.056,.07,mat.bright,6);
    bolt.rotation.x=Math.PI/2;
  }
  bentPipe(g,[[0,2.60,0],[0,3.05,0],[side*.20,3.33,-.06],[side*.72,3.41,-.14],[side*1.34,3.41,-.44],[side*1.69,3.31,-.98],[side*1.70,3.30,-2.9]],.29,paint);
  rod(g,v3(side*1.70,3.30,-2.6),v3(side*1.70,3.30,-2.45),.37,mat.duct,20);
  for(const zz of [-.99,-.77,-.56]){const fin=cyl(g,0,1.72,zz,.70,.70,.13,mat.duct,30);fin.rotation.x=Math.PI/2;}
  sitePlate(g,0,.58,1.86,1.32,.29,'泵组','INTAKE',code);
  installBlock(g,x,z,3.00,3.62,2.87);
}
function pumpStation(is){
  const paint=standard(0x467e78,.50,.36,{map:textures.ivory,bumpMap:textures.steel,bumpScale:.021});
  const water=standard(0x336a68,.20,.54,{map:textures.steel,bumpMap:textures.wetdetail,bumpScale:.035,envMapIntensity:1.8});
  pumpBasin(is,-7.65,-1.0,3.68,10.7,water);
  pumpBasin(is,7.85,-4.35,3.12,7.00,water);
  pumpMachine(is,-4.86,-3.85,paint,'A');pumpMachine(is,5.27,-2.1,paint,'B');
  const x=is.x-8.15,z=is.z-7.32,g=groupAt(x,heightOn(is,x,z),z);
  for(const at of [-1.10,1.10]){
    bentPipe(g,[[at,0,-1.30],[at,2.82,-1.30],[at,4.13,-1.30],[at,4.65,-.87],[at,4.69,.14],[at,4.69,2.01]],.54,paint);
    for(const y of [.45,2.12,3.60])cyl(g,at,y,-1.30,.63,.63,.12,mat.duct,24);
    torus(g,at,4.69,2.04,.55,.07,mat.duct);
    const intake=cyl(g,at,4.69,2.02,.49,.49,.034,mat.dark,28);intake.rotation.x=Math.PI/2;
    for(let k=-2;k<=2;k++)box(g,at,4.69+k*.14,2.055,2*Math.sqrt(.46**2-(k*.14)**2),.038,.025,mat.duct);
  }
  sitePlate(g,0,2.78,-.74,2.24,.44,'潮汐泵站','NORTH WATERWORKS','03');
  installBlock(g,x,z,3.63,2.74,4.72);
  shelter(is,9.70,3.78,3.74,4.02,2.92,true);barricade(is,-3.14,3.00,1.38);
}
function trackBed(is,dx,start,end){
  const g=groupAt(),x=is.x+dx,steel=mat.duct;
  const point=(xx,zz,h)=>v3(xx,heightOn(is,xx,zz)+h,zz);
  const P=[],uv=[],idx=[],n=Math.ceil((end-start)/.85);
  for(let j=0;j<=n;j++){
    const z=is.z+T.MathUtils.lerp(start,end,j/n);
    for(const side of [-1,1]){
      const a=point(x+side*1.33,z,.069);P.push(a.x,a.y,a.z);uv.push(side, j*.40);
    }
    if(j){const a=2*j;idx.push(a-2,a,a-1,a-1,a,a+1);}
    const y=heightOn(is,x,z);
    const tie=box(g,x,y+.096,z,2.26,.068,.22,mat.rusted);tie.rotation.y=.015*Math.sin(j*7);
    if(j>0){
      const previous=z-(end-start)/n;
      for(const side of [-1,1]){
        const xx=x+side*.77,a=point(xx,previous,.164),b=point(xx,z,.164);
        const rail=box(g,xx,(a.y+b.y)/2,(a.z+b.z)/2,.072,.108,b.distanceTo(a)+.007,steel);
        rail.rotation.x=-Math.atan2(b.y-a.y,b.z-a.z);
        box(g,xx+.091*side,y+.14,z,.09,.028,.10,mat.oxide);
      }
    }
  }
  put(g,surfaceGeometry(P,uv,idx),mat.railFloor);bake(g);g.traverse(o=>{if(o.isMesh)solids.push(o);});
}
function dieselEngine(is,dx,dz,paint){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z),z);
  const axleHeight=.56,ends=[-2.89,-1.57,1.63,2.93];
  for(const zz of ends){
    rod(g,v3(-.91,axleHeight,zz),v3(.91,axleHeight,zz),.095,mat.dark,10);
    for(const side of [-1,1]){
      const m=cyl(g,side*.82,axleHeight,zz,.434,.434,.17,mat.dark,22);m.rotation.z=Math.PI/2;
      const hub=cyl(g,side*.93,axleHeight,zz,.236,.236,.091,mat.duct,14);hub.rotation.z=Math.PI/2;
    }
  }
  for(const zz of [-2.23,2.25])for(const side of [-1,1])box(g,side*.96,.72,zz,.17,.18,1.82,mat.duct,.018);
  box(g,0,1.03,0,2.68,.40,8.78,mat.dark,.06);
  box(g,0,1.29,0,2.84,.16,8.94,mat.duct,.037);
  box(g,0,1.99,-.70,1.84,1.36,6.34,paint,.10);
  box(g,0,2.07,3.01,2.49,1.64,1.87,paint,.09);
  box(g,0,3.14,2.80,2.47,1.15,2.30,paint,.08);
  box(g,0,3.80,2.80,2.69,.17,2.56,mat.duct,.04);
  for(const side of [-1,1]){
    box(g,side*.583,3.22,3.973,.99,.65,.049,mat.sunGlass,.035);
    box(g,side*1.247,3.21,2.77,.052,.63,1.24,mat.sunGlass,.028);
    box(g,side*1.251,2.08,3.33,.044,.15,1.57,mat.ivory);
    for(let j=0;j<10;j++)box(g,side*.934,2.19,-3.26+j*.35,.045,.51,.14,mat.dark,.015);
    for(let j=0;j<9;j++)box(g,side*.955,2.18,-3.22+j*.35,.05,.45,.035,mat.duct);
    for(let j=0;j<5;j++){
      const zz=-4.04+j*1.35;rod(g,v3(side*1.29,1.37,zz),v3(side*1.29,2.18,zz),.031,mat.brass);
    }
    rod(g,v3(side*1.29,2.16,-4.04),v3(side*1.29,2.16,1.4),.035,mat.brass);
    box(g,side*.79,2.43,3.978,.27,.19,.055,mat.hot,.06);
    sceneryGlow(g,side*.79,2.43,4.02,0xffdb94,.68,.47);
    for(let j=0;j<3;j++) box(g,side*1.27,.62+j*.21,3.66,.23,.065,.66,mat.duct);
  }
  rod(g,v3(0,2.72,-2.26),v3(0,3.29,-2.26),.145,mat.dark,16);
  for(const zz of [-1.12,.13]){cyl(g,0,2.745,zz,.42,.49,.15,mat.duct,24);torus(g,0,2.82,zz,.34,.034,mat.dark,true);}
  box(g,0,1.57,4.46,2.50,.32,.08,mat.oxide);
  for(let j=-3;j<=3;j++){const strip=box(g,j*.32,1.57,4.51,.11,.27,.02,mat.brass);strip.rotation.z=-.43;}
  box(g,0,.92,4.60,.28,.24,.45,mat.duct,.035);
  sitePlate(g,0,2.56,4.0,.94,.25,'北线','NORTH RAIL','17');
  installBlock(g,x,z,2.82,8.92,3.87);
}
function signalBridge(is){
  const x=is.x,z=is.z-9.9,g=groupAt(x,heightOn(is,x,z),z),span=6.1,h=5.25;
  for(const s of [-1,1]){
    box(g,s*span,.24,0,.75,.47,.82,mat.cement,.035);
    for(const zz of [-.30,.30])box(g,s*span,h*.51,zz,.13,h,.13,mat.duct);
    for(let n=0;n<5;n++)rod(g,v3(s*span,.34+n,-.30),v3(s*span,1.21+n,.30),.045,mat.duct);
    blockers.push({x:x+s*span,z,w:.30,d:.41,bottom:g.position.y-.25,top:g.position.y+h});
  }
  for(const zz of [-.31,.31])for(const yy of [h,h+.59])box(g,0,yy,zz,2*span+.43,.10,.10,mat.duct);
  for(let j=0;j<12;j++)for(const zz of [-.31,.31]){
    const xx=-span+j*(span/6);
    rod(g,v3(xx,h+(j%2?.59:0),zz),v3(xx+span/6,h+(j%2?0:.59),zz),.036,mat.duct,6);
  }
  for(const [xx,stop] of [[-3.86,true],[3.88,false]]){
    box(g,xx,h-.49,.35,.81,1.60,.31,mat.dark,.14);
    for(let i=0;i<3;i++){
      const y=h+.01-i*.47,lens=cyl(g,xx,y,.525,.161,.162,.048,(stop?i===0:i===2)?(stop?mat.red:mat.ice):mat.glass,18);lens.rotation.x=Math.PI/2;
      box(g,xx,y+.178,.57,.39,.06,.27,mat.duct,.026);
    }sceneryGlow(g,xx,h+.01-(stop?0:.94),.56,stop?0xef5940:0x84e9bf,.95,.49);
  }
  sitePlate(g,0,h+.28,.40,2.59,.45,'断轨编组站','NORTH CLASSIFICATION YARD','04');
  bake(g);g.traverse(o=>{if(o.isMesh)solids.push(o);});
}
function railYard(is){
  const paint=standard(0xa45239,.58,.37,{map:textures.siding,bumpMap:textures.steel,bumpScale:.012});
  trackBed(is,-4.85,-15.15,14.65);trackBed(is,4.85,-13.9,13.9);
  dieselEngine(is,-4.85,-2.24,paint);signalBridge(is);
  shelter(is,8.31,-7.25,4.18,5.04,2.46,true);
  const x=is.x+5.42,z=is.z-1.5,g=groupAt(x,heightOn(is,x,z),z);
  box(g,0,.92,0,2.52,.24,5.76,mat.oxide,.04);box(g,0,1.08,0,2.61,.12,5.86,mat.rusted,.02);
  for(const zz of [-2.12,1.98])for(const side of [-1,1]){
    const wheel=cyl(g,side*.86,.55,zz,.37,.37,.18,mat.dark,16);wheel.rotation.z=Math.PI/2;
  }
  for(const zz of [-1.14,.95]){
    const coil=cyl(g,0,1.89,zz,.78,.78,1.28,mat.duct,30);coil.rotation.x=Math.PI/2;
    for(const r of [.22,.43,.60,.74])torus(g,0,1.89,zz+.65,r,.021,mat.rusted);
    box(g,0,1.24,zz,1.76,.19,1.40,mat.brass);
  }
  installBlock(g,x,z,2.58,5.84,2.6);
}
function furnaceBlock(is,dx,dz){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.09,z);
  const brick=standard(0x714737,.91,.10,{map:textures.cement,bumpMap:textures.cement,bumpScale:.075});
  const iron=standard(0x685c51,.66,.48,{map:textures.siding,bumpMap:textures.steel,bumpScale:.019});
  box(g,0,.30,0,5.72,.60,4.54,mat.cement,.08);box(g,0,2.02,0,5.37,3.61,4.14,brick,.055);
  box(g,0,3.76,0,5.64,.31,4.37,iron,.025);
  for(const px of [-2.52,0,2.52]){
    box(g,px,2.00,2.09,.18,3.67,.21,iron);
    for(let n=0;n<6;n++)box(g,px, .48+n*.52,2.211,.092,.092,.033,mat.duct);
  }
  const glow=emission(0xfe8736,2.60);furnaceMouths.push(glow);
  for(const px of [-1.28,1.28]){
    box(g,px,1.60,2.112,1.93,1.47,.23,mat.dark,.065);
    box(g,px,1.54,2.237,1.65,1.08,.040,glow,.05);
    for(let j=0;j<6;j++)box(g,px-.70+.28*j,1.55,2.268,.092,1.14,.065,iron);
    box(g,px,2.09,2.287,1.85,.145,.32,iron,.025);
    box(g,px,.94,2.30,2.08,.21,.40,mat.rusted,.035);
    sceneryGlow(g,px,1.53,2.37,0xff8d49,2.9,.32);
  }
  for(const [px,h,r] of [[-1.56,7.25,.56],[1.41,5.90,.47]]){
    const bottom=3.92,cap=bottom+h;cyl(g,px,bottom+h*.5,-.62,r*.77,r,h,brick,32);
    for(let j=0;j<6;j++){const v=j/6;cyl(g,px,bottom+.13+h*v,-.62,r*(1.04-.23*v),r*(1.04-.23*v),.092,iron,28);}
    cyl(g,px,cap,-.62,r*.93,r*.94,.17,iron,28);cyl(g,px,cap+.087,-.62,r*.71,r*.71,.02,mat.dark,24);
  }
  sitePlate(g,0,3.36,2.11,2.36,.40,'余烬铸造厂','CAST HOUSE / MELT SHOP','05');
  installBlock(g,x,z,5.65,4.50,3.98);
}
function castingLadle(is,dx,dz){
  const x=is.x+dx,z=is.z+dz,g=groupAt(x,heightOn(is,x,z)-.08,z);
  const body=standard(0x9a6c50,.60,.49,{map:textures.cement,bumpMap:textures.cement,bumpScale:.04});
  box(g,0,.21,0,3.53,.43,3.12,mat.cement,.04);
  for(const s of [-1,1]){
    box(g,s*1.43,1.25,0,.28,2.12,1.08,mat.duct,.05);
    rod(g,v3(s*1.43,2.14,-.37),v3(s*1.43,3.93,-.18),.105,mat.rusted,12);
  }
  rod(g,v3(-1.43,3.94,-.18),v3(1.43,3.94,-.18),.12,mat.duct,14);
  const kettle=groupAt(0,1.84,0,g);kettle.rotation.x=.31;
  cyl(kettle,0,0,0,1.30,.91,1.72,body,36);
  torus(kettle,0,.87,0,1.29,.079,mat.duct,true);
  cyl(kettle,0,.871,0,1.18,1.18,.025,mat.dark,32);
  cyl(kettle,0,.891,0,1.03,1.03,.024,mat.amber,32);
  for(const yy of [-.43,.42])torus(kettle,0,yy,0,1.10+yy*.23,.063,mat.duct,true);
  for(const side of [-1,1])rod(kettle,v3(side*.94,.22,0),v3(side*1.54,.22,0),.21,mat.duct,18);
  bake(kettle);installBlock(g,x,z,3.51,3.10,3.01);
}
function foundryYard(is){
  furnaceBlock(is,-7.17,-4.86);castingLadle(is,6.62,-3.86);
  const x=is.x+7.70,z=is.z-9.54,g=groupAt(x,heightOn(is,x,z),z);
  for(const k of [-1,1])for(const side of [-1,1]){
    const xx=k*2.31,zz=side*1.82;box(g,xx,3.00,zz,.21,5.98,.24,mat.oxide);
    box(g,xx,.32,zz,.54,.63,.56,mat.cement);rod(g,v3(xx,4.60,zz),v3(xx*.62,5.85,zz),.075,mat.duct);
    blockers.push({x:x+xx,z:z+zz,w:.23,d:.23,bottom:g.position.y-.22,top:g.position.y+6});
  }
  for(const k of [-1,1])box(g,0,5.94,k*1.82,5.18,.31,.21,mat.oxide);
  box(g,0,6.17,0,5.44,.19,4.16,mat.rusted);bake(g);g.traverse(o=>{if(o.isMesh)solids.push(o);});
  for(const [dx,dz,rows] of [[-4.10,2.05,2],[4.28,.78,2],[8.10,4.51,3]]){
    const xx=is.x+dx,zz=is.z+dz,pile=groupAt(xx,heightOn(is,xx,zz),zz);
    for(let n=0;n<rows;n++)for(let j=0;j<3-n;j++){
      const ingot=box(pile,(j-(2-n)/2)*.59,.25+n*.35,0,.58,.36,1.72,mat.rusted,.07);
      ingot.rotation.y=.029*Math.sin(n+j);
    }
    installBlock(pile,xx,zz,1.77,1.76,.43+.35*(rows-1));
  }
}
function animateNewMaps(i,time){
  if(i===2)for(const wheel of pumpWheels)wheel.rotation.z=reduceMotion?0:time*.86;
  if(i===4)for(const mouth of furnaceMouths)mouth.emissiveIntensity=reduceMotion?2.6:2.51+.095*Math.sin(time*3.4)+.055*Math.sin(time*6.3);
}

