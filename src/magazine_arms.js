// Fixed sight lines are measured in view-model space. All three props point down local -Z.
function fieldReceiver(g,z,y,stations,width,material){
  return shotgunShell(g,stations.map(([offset,dy,w,h])=>[z+offset,y+dy,w*width,h]),material);
}
function fitGripAndStock(g,z){
  silhouette(g,[[z,.018],[z+.077,.03],[z+.114,-.135],[z+.06,-.159],[z+.005,-.054]],.056,gunPoly);
  shotgunShell(g,[[z+.074,-.007,.037,.045],[z+.14,-.012,.043,.043],[z+.23,-.046,.040,.061],[z+.303,-.053,.046,.068]],gunOlive);
  block(g,0,-.054,z+.311,.098,.147,.022,gunPoly,.009);
  for(let i=0;i<4;i++)block(g,0,-.122+i*.036,z+.325,.087,.009,.007,gunSteel,.002);
  hand(g,.031,-.091,z+.076,1);
}
function fieldSights(g,front,back,top){
  for(const s of [-1,1]){
    const wing=block(g,s*.022,top-.003,front,.008,.047,.023,gunSteel,.003);wing.rotation.z=-s*.13;
    block(g,s*.014,top-.006,back,.009,.019,.023,gunPoly,.002);
  }
  block(g,0,top-.016,front,.009,.034,.013,gunSteel,.002);
  sphere(g,0,top,front,.0046,mat.ice);
}
function fieldStamp(g,id,x,y,z){
  const stamp=put(g,new T.PlaneGeometry(.11,.038),marking(id),x,y,z);
  stamp.rotation.y=-Math.PI/2;stamp.castShadow=false;
}
function sidewaysDisk(g,x,y,z,r,width,material,sides=44){
  const part=cyl(g,x,y,z,r,r,width,material,sides);part.rotation.z=Math.PI/2;return part;
}
function makeDrumShotgun(g){
  const bore=.047,front=-.62,sightTop=.113;
  fieldReceiver(g,0,.011,[[-.235,.005,.79,.048],[-.205,.007,1,.062],[.111,.005,1,.065],[.158,-.003,.84,.053]],.056,gunOlive);
  fitGripAndStock(g,.102);
  turnedPart(g,[[front,.021],[front,.032],[front+.012,.036],[front+.032,.029],[-.19,.030],[-.15,.036]],bore,gunEdge);
  zTube(g,0,bore,front+.006,.020,.006,gunPoly);
  block(g,0,.026,-.337,.092,.106,.292,gunBlued,.017);
  for(let j=0;j<6;j++){
    const zz=-.232-j*.042;
    for(const side of [-1,1])block(g,side*.047,.040,zz,.005,.033,.026,gunPoly,.004);
    block(g,0,.082,zz,.06,.010,.014,gunEdge,.002);
  }
  for(const zz of [-.526,-.55])zTube(g,0,bore,zz,.034,.013,gunSteel);
  fieldSights(g,front+.055,.084,sightTop);
  const drum=groupAt(0,-.122,-.094,g);
  sidewaysDisk(drum,0,0,0,.108,.146,gunPoly);
  for(const side of [-1,1]){
    sidewaysDisk(drum,side*.074,0,0,.096,.013,gunOlive);
    sidewaysDisk(drum,side*.083,0,0,.035,.009,gunSteel);
    for(let j=0;j<10;j++){
      const a=j*TAU/10,fin=block(drum,side*.082,.065*Math.cos(a),.065*Math.sin(a),.009,.052,.012,gunEdge,.003);
      fin.rotation.x=a;
    }
  }
  block(g,0,-.044,-.097,.078,.064,.105,gunSteel,.009);bake(drum);
  const bolt=groupAt(0,0,0,g);
  block(g,.057,.032,.026,.006,.031,.137,gunPoly,.003);
  block(bolt,.061,.031,.013,.009,.022,.083,gunEdge,.002);
  block(bolt,.075,.030,.043,.033,.015,.020,gunSteel,.004);bake(bolt);
  hand(g,-.047,-.066,-.340,-1);fieldStamp(g,3,-.058,.014,.022);
  return {tip:v3(0,bore,front),sightTop,hipDepth:.64,bolt,drum,drumRest:drum.position.y};
}
function makeCylinderLauncher(g){
  const bore=.060,front=-.504,sightTop=.165;
  fitGripAndStock(g,.116);
  fieldReceiver(g,0,.044,[[.060,-.014,1,.074],[.093,-.012,1,.083],[.156,-.026,.78,.058]],.100,gunOlive);
  block(g,0,.109,-.097,.072,.035,.364,gunSteel,.009);
  const cylinder=groupAt(0,bore-.081,-.067,g),rounds=[];
  zTube(cylinder,0,0,0,.117,.185,gunPoly,48);
  for(let j=0;j<8;j++){
    const a=j*TAU/8,x=.081*Math.sin(a),y=.081*Math.cos(a);
    zTube(cylinder,x,y,-.005,.041,.185,gunOlive,24);
    zTube(cylinder,x,y,.090,.035,.012,gunBlued,24);
    const round=groupAt(x,y,.097,cylinder);
    zTube(round,0,0,0,.028,.007,mat.brass,24);zTube(round,0,0,.005,.009,.005,gunEdge,16);
    bake(round);rounds.push(round);
  }
  zTube(cylinder,0,0,.102,.033,.018,gunEdge,20);bake(cylinder);
  for(const z of [-.171,-.205])zTube(g,0,bore,z,.070,.023,gunSteel);
  turnedPart(g,[[front,.041],[front,.058],[front+.014,.061],[front+.041,.052],[-.231,.056],[-.210,.064]],bore,gunOlive);
  zTube(g,0,bore,front+.009,.039,.007,gunPoly,32);
  for(let j=0;j<3;j++)zTube(g,0,bore,-.396-j*.028,.055,.009,gunSteel,40);
  block(g,0,-.044,-.287,.073,.102,.094,gunPoly,.013);
  fieldSights(g,front+.046,.077,sightTop);
  block(g,0,.120,.066,.061,.051,.05,gunSteel,.008);
  block(g,0,.120,front+.046,.046,.049,.034,gunSteel,.006);
  hand(g,-.055,-.063,-.286,-1);fieldStamp(g,8,-.103,.042,.104);
  return {tip:v3(0,bore,front),sightTop,hipDepth:.70,hipSide:.135,cylinder,rounds};
}
function makeAntiMateriel(g){
  const bore=.045,front=-.844,sightTop=.163;
  fieldReceiver(g,0,.010,[[-.306,.008,.68,.044],[-.223,.009,.99,.060],[.080,.015,1,.067],[.162,-.002,.86,.052]],.064,gunSteel);
  fitGripAndStock(g,.12);
  silhouette(g,[[.026,-.042],[-.11,-.044],[-.103,-.178],[.015,-.190],[.039,-.153]],.084,gunOlive);
  for(const side of [-1,1])for(let j=0;j<3;j++)
    block(g,side*.045,-.113,-.079+j*.033,.006,.095,.008,gunSteel,.002);
  turnedPart(g,[[front+.075,.029],[-.66,.032],[-.540,.038],[-.295,.040],[-.24,.047]],bore,gunEdge);
  fieldReceiver(g,0,.031,[[-.511,.0,.72,.045],[-.480,.0,.93,.056],[-.253,.0,1,.060]],.062,gunOlive);
  for(let j=0;j<5;j++)for(const side of [-1,1]){
    block(g,side*.057,.035,-.285-j*.043,.012,.030,.027,gunPoly,.004);
  }
  block(g,0,bore,front+.045,.125,.083,.101,gunBlued,.009);
  for(const side of [-1,1])for(let j=0;j<3;j++)block(g,side*.063,bore,front+.013+j*.032,.005,.047,.015,gunPoly,.003);
  zTube(g,0,bore,front-.007,.027,.007,gunPoly,32);
  for(const side of [-1,1]){
    rod(g,v3(side*.056,-.002,-.456),v3(side*.083,-.054,-.664),.010,gunSteel,12);
    block(g,side*.083,-.058,-.665,.032,.028,.055,gunPoly,.006);
  }
  for(const z of [-.131,.048]){block(g,0,.090,z,.074,.047,.037,gunSteel,.005);zTube(g,0,sightTop,z,.050,.025,gunEdge);}
  const scope=groupAt(0,sightTop,-.060,g);scope.scale.set(1.10,1.10,1.23);optic(scope,0,0,0,true);bake(scope);
  const bolt=groupAt(0,0,0,g);
  block(bolt,.065,.039,.039,.016,.029,.088,gunEdge,.004);
  rod(bolt,v3(.067,.041,.057),v3(.113,-.002,.086),.010,gunSteel,12);
  sphere(bolt,.116,-.006,.087,.020,gunPoly,1,.9,1.16);bake(bolt);
  fieldStamp(g,9,-.065,.015,-.027);hand(g,-.055,-.064,-.283,-1);
  return {tip:v3(0,bore,front-.010),sightTop,hipDepth:.68,hipSide:.152,bolt};
}
function poseFieldWeapon(a,{recoil,lift,loading,walking},dt){
  const gun=a.action,walk=walking&&!reduceMotion?Math.sin(bobPhase*2)*.0035*(1-ads):0;
  const hipDrop=.182+walk,depth=T.MathUtils.lerp(gun.hipDepth,.61,ads);
  const boreY=-T.MathUtils.lerp(hipDrop,gun.sightTop-a.tip.y,ads)-lift;
  const shoulder=(gun.hipSide||0)*Math.min(1,innerWidth/innerHeight/1.42)*(1-ads);
  const pivot=v3(shoulder,boreY,-depth+recoil*.065);
  const toward=v3(-shoulder,hipDrop*(1-ads),depth-1.9).normalize();
  a.root.quaternion.setFromUnitVectors(v3(0,0,-1),toward);a.root.rotateX(recoil*.082-loading*.13);
  a.root.position.copy(pivot).sub(v3(0,a.tip.y,0).applyQuaternion(a.root.quaternion));
  const since=elapsed-shotAt;
  if(gun.bolt){
    const heavy=weaponIndex===8,duration=heavy?.41:.16,phase=(since-(heavy?.29:0))/duration;
    gun.bolt.position.z=(heavy?.088:.055)*Math.sin(Math.PI*clamp(phase,0,1));
  }
  if(gun.drum)gun.drum.position.y=gun.drumRest-.20*loading;
  if(gun.cylinder){
    const drum=gun.cylinder,wanted=(capacity(7)-ammo[7].in)*TAU/8;
    gun.rounds.forEach((round,j)=>round.visible=j>=capacity(7)-ammo[7].in);
    const difference=Math.atan2(Math.sin(wanted-drum.rotation.z),Math.cos(wanted-drum.rotation.z));
    drum.rotation.z+=difference*(1-Math.exp(-dt*22));
    drum.position.x=-.172*loading;drum.rotation.y=-.43*loading;
  }
}

