function signFace(title,sub,side){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=192;const c=cv.getContext('2d');
  c.fillStyle='#273432';c.fillRect(0,0,1024,192);c.fillStyle='#a34828';c.fillRect(0,0,20,192);
  c.strokeStyle='#939784';c.lineWidth=3;c.strokeRect(8,8,1008,176);
  c.fillStyle='#dfddc1';c.font='600 80px sans-serif';c.fillText(title,48,104);
  c.fillStyle='#b4baa4';c.font='32px monospace';c.fillText(sub,51,155);
  c.fillStyle='#d2965a';c.font='bold 94px monospace';c.textAlign='right';c.fillText(side,977,120);
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return standard(0xf0f2ee,.55,.24,{map:t});
}
function deckGantry(is){
  const z=is.z-9.15,y=heightOn(is,is.x,z),g=groupAt(is.x,y,z),h=4.85;
  const st=mat.duct;
  for(const side of [-1,1]){
    const x=side*6.25;box(g,x,.21,0,.58,.42,.86,mat.cement,.05);
    for(const k of [-1,1]){box(g,x,h*.5,k*.33,.12,h,.12,st);box(g,x,.79,k*.33,.13,.39,.14,mat.orange);}
    for(let j=0;j<5;j++){const low=.31+j*(h-.3)/5;
      rod(g,v3(x,low,-.33),v3(x,low+(h-.3)/5,.33),.043,st);}
  }
  for(const zz of [-.37,.37])for(const yy of [h-.04,h+.50])box(g,0,yy,zz,12.76,.082,.089,st);
  for(let n=0;n<12;n++){
    const x=-6.3+n*1.04,flip=n%2===0;
    for(const zz of [-.37,.37])rod(g,v3(x,h+(flip?.49:0),zz),v3(x+1.04,h+(flip?0:.49),zz),.034,st);
    box(g,x,h+.07,0,.048,.052,.77,st);
  }
  for(const dz of [-.185,.14]){
    rod(g,v3(-6.5,h+.65,dz),v3(6.7,h+.65,dz),.12,mat.pipe,16);
    for(let q=-6;q<=6;q+=1.6)rod(g,v3(q-.045,h+.65,dz),v3(q+.045,h+.65,dz),.145,mat.duct,12);
  }
  const label=signFace('SOUTH CAPE','QUARANTINE STATION','01');
  box(g,1.5,h-.15,.38,3.78,.78,.095,mat.dark,.025);put(g,new T.PlaneGeometry(3.70,.71),label,1.5,h-.15,.433);
  for(const x of [.35,2.63]){box(g,x,h+.31,.56,.31,.105,.21,mat.dark);box(g,x,h+.24,.57,.25,.046,.13,mat.hot);}
  bake(g);g.traverse(o=>{if(o.isMesh)solids.push(o);});
}
function wallUtilities(is){
  const left=is.x-is.rx*.53,front=is.z+2.95,y=heightOn(is,left,front);
  const g=groupAt(left,y,front);
  for(const j of [0,1]){
    const x=-2.03+j*.33,top=3.31+j*.15;
    rod(g,v3(x,.15,.19),v3(x,top-.25,.19),.10,mat.pipe,20);
    const curve=new T.QuadraticBezierCurve3(v3(x,top-.26,.19),v3(x,top,.19),v3(x+.26,top,.19));
    put(g,new T.TubeGeometry(curve,8,.10,16,false),mat.pipe);
    rod(g,v3(x+.24,top,.19),v3(2.64,top,.19),.10,mat.pipe,20);
    for(let q=-1.4;q<2.58;q+=.84)rod(g,v3(q,top,.19),v3(q+.035,top,.19),.118,mat.duct,12);
    for(let q=.35;q<2.78;q+=.79)cyl(g,x,q,.19,.118,.118,.047,mat.duct,16);
  }
  box(g,-1.02,1.28,.13,.61,.74,.22,mat.duct,.028);
  for(let j=0;j<5;j++)box(g,-1.02,1.45-j*.065,.251,.43,.024,.038,mat.dark);
  rod(g,v3(-1.12,.10,.13),v3(-1.12,.95,.13),.034,mat.steel);
  const rr=torus(g,-1.68,1.25,.48,.198,.026,mat.oxide);
  for(let s=0;s<3;s++){const a=s*TAU/3;rod(g,v3(-1.68,1.25,.479),v3(-1.68+.18*Math.cos(a),1.25+.18*Math.sin(a),.479),.014,mat.oxide);}
  const hatch=signFace('ACCESS','STAFF ONLY','S1');put(g,new T.PlaneGeometry(1.05,.34),hatch,.95,2.03,.036);
  bake(g);
  // The lane-facing service facade carries horizontal pipework and drip supports.
  const sideX=left+2.72,s=groupAt(sideX,y,is.z-1.8);
  for(let j=0;j<3;j++){
    const yy=1.98+j*.31,offset=.12+.04*(j%2);
    rod(s,v3(offset,yy,-4.6),v3(offset,yy,4.45),j===2?.099:.077,mat.pipe,20);
    for(let k=-4.3;k<4.4;k+=1.14){rod(s,v3(offset,yy,k),v3(offset,yy,k+.05),j===2?.12:.090,mat.duct,14);}
  }
  for(let z=-4;z<4;z+=1.7)box(s,.10,2.26,z,.32,.83,.046,mat.dark,.012);
  bake(s);
}
function dishAntenna(parent,x,y,z,scale){
  const g=groupAt(x,y,z,parent);g.scale.setScalar(scale);
  cyl(g,0,.65,0,.095,.16,1.30,mat.duct,16);const mount=groupAt(0,1.28,0,g);mount.rotation.set(-.52,.63,-.08);
  const rings=[[0,0],[.22,.015],[.45,.075],[.67,.155],[.90,.30]],profile=rings.map(([r,h])=>new T.Vector2(r,h));
  const bowl=put(mount,new T.LatheGeometry(profile,48),mat.dish);bowl.rotation.x=Math.PI/2;
  torus(mount,0,0,.299,.90,.022,mat.duct);
  for(let n=0;n<8;n++){const a=n*TAU/8;rod(mount,v3(),v3(.88*Math.cos(a),.88*Math.sin(a),.29),.013,mat.duct);}
  for(let n=0;n<3;n++){const a=n*TAU/3;rod(mount,v3(.78*Math.cos(a),.78*Math.sin(a),.25),v3(0,0,.78),.021,mat.steel);}
  sphere(mount,0,0,.78,.087,mat.duct,.83,.8,1.3);bake(mount);bake(g);
}
function detailsOnDeck(is){
  const g=groupAt(),width=is.rx,basex=is.x+width*.54,z0=is.z-5.2;
  dishAntenna(g,basex-.6,heightOn(is,basex,z0)+3.89,z0+.18,1.24);
  const cornerX=is.x+width*.54-2.99,cornerZ=is.z-2.1,y=heightOn(is,cornerX,cornerZ);
  for(const h of [.61,2.79])box(g,cornerX-.09,y+h,cornerZ-.48,.25,.1,.23,mat.duct);
  for(const dz of [-.32,.12])rod(g,v3(cornerX-.19,y+.31,cornerZ+dz-.52),v3(cornerX-.19,y+3.86,cornerZ+dz-.52),.031,mat.duct);
  for(let k=0;k<11;k++)rod(g,v3(cornerX-.19,y+.46+k*.31,cornerZ-.84),v3(cornerX-.19,y+.46+k*.31,cornerZ-.40),.023,mat.steel);
  for(const side of [-1,1]){
    const x=is.x+side*5.55;
    for(let m=0;m<4;m++){const z=is.z+5.5-m*3.42,yy=heightOn(is,x,z)+.073;
      box(g,x,yy,z,.35,.015,2.98,mat.dark);for(let n=0;n<14;n++)box(g,x,yy+.012,z-1.40+n*.21,.335,.014,.043,mat.duct);}
    const debris=[[-.19,.13],[.22,.36],[.42,-.31],[-.36,-.64],[.14,.02],[.60,.45]];
    for(let n=0;n<3;n++){
      const z=is.z+3.15-n*3.68;debris.forEach(([a,b],j)=>{const xx=x+a+.12*Math.sin(n+j),zz=z+b,yy=heightOn(is,xx,zz)+.075;
        const m=put(g,new T.DodecahedronGeometry(.07+.018*j,0),j%2?mat.cement:mat.rusted,xx,yy,zz);m.scale.set(1.36,.29,.68);m.rotation.y=j*.81+n*2.11;});
    }
  }
  const p1=v3(is.x-6.9,4.57+is.y,is.z+2.5),p2=v3(is.x+6.9,4.48+is.y,is.z-6.9);
  for(const ix of [0,.13]){const p=[p1.clone(),p1.clone().lerp(p2,.44).add(v3(0,-1.15,ix)),p2.clone().add(v3(0,0,ix))];
    put(g,new T.TubeGeometry(new T.CatmullRomCurve3(p),24,.017,6,false),mat.dark);}
  bake(g);
}
function dressSet(){
  mat.pipe=standard(0x8a8f85,.54,.52,{map:textures.siding,bumpMap:textures.siding,bumpScale:.007});
  mat.oxide=standard(0xad5b43,.62,.32,{map:textures.ivory});
  mat.rusted=standard(0x756f62,.77,.17,{map:textures.cement});
  mat.dish=standard(0xb5b6a8,.63,.32,{map:textures.ivory,side:T.DoubleSide});
  mat.quarantineLiner=standard(0x353d42,.91,.08,{map:textures.cement,bumpMap:textures.cement,bumpScale:.024});
  const builds=[is=>{deckGantry(is);wallUtilities(is);detailsOnDeck(is);},freightYard,pumpStation,railYard,foundryYard,containmentYard,summitApproach];
  terrain.forEach((is,i)=>addStationScenery(i,()=>{
    builds[i](is);if(is.pad)buildHordeGate(is,i);
  }));
}

