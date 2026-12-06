const weapons=[
 {name:'执勤手枪',short:'手枪',role:'半自动',mag:15,res:120,fill:26,damage:34,interval:.235,reload:1.05,zoom:53,kick:.32},
 {name:'突击步枪',short:'步枪',role:'自动',mag:30,res:135,fill:40,damage:25,spread:.0045,interval:.104,reload:1.48,zoom:49,kick:.38},
 {name:'飓风鼓匣霰弹枪',short:'霰弹',role:'半自动 · 16 发鼓匣',mag:16,res:64,fill:16,pellets:10,damage:22,spread:.055,interval:.31,reload:1.70,zoom:55,kick:.83},
 {name:'精确射手步枪',short:'精射',role:'半自动 · 光学瞄准',mag:12,res:54,fill:15,damage:69,interval:.40,reload:1.51,zoom:35,kick:.54},
 {name:'巴雷特',short:'巴雷特',role:'重狙 · 贯穿',mag:5,res:15,fill:5,damage:163,pierce:4,interval:.91,reload:1.94,zoom:27,kick:.98},
 {name:'火箭筒',short:'火箭',role:'范围爆炸',mag:1,res:4,fill:2,damage:182,interval:.75,reload:1.76,zoom:57,kick:.88},
 {name:'加特林',short:'加特林',role:'旋转机枪',mag:100,res:175,fill:70,damage:18,spread:.012,interval:.058,reload:2.36,zoom:59,kick:.28},
 {name:'转轮榴弹发射器',short:'榴弹',role:'8 发转轮 · 抛射',mag:8,res:24,fill:6,damage:142,interval:.49,reload:2.24,zoom:54,kick:.66},
 {name:'岩隼反器材步枪',short:'岩隼',role:'栓动 · 重型贯穿',mag:3,res:15,fill:3,damage:285,pierce:6,interval:1.36,reload:2.48,zoom:22,kick:1.12}
];
const arsenal=[],ammo=[],readyAt=[];
let weaponIndex=1,kick=0,drawDown=0,lookSway=0,reloadState=null,spin=0,heat=0,hot=false,ads=0,bobPhase=0;
let sideKick=0,shotAt=-9;
let gunSteel,gunBlued,gunEdge,gunPoly,gunOlive,lens,glass;
function zTube(g,x,y,z,r,length,m,sides=28,r2=r){const part=cyl(g,x,y,z,r,r2,length,m,sides);part.rotation.x=Math.PI/2;return part;}
function block(g,x,y,z,w,h,d,m,r=.012){return box(g,x,y,z,w,h,d,m,r);}
function silhouette(g,profile,width,m){
  const shape=new T.Shape();profile.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelThickness:.008,bevelSize:.007,bevelSegments:2,steps:1,curveSegments:4});
  geometry.rotateY(Math.PI/2);geometry.translate(-width/2,0,0);return put(g,geometry,m);
}
function optic(g,x,y,z,big=false){
  if(big){
    zTube(g,x,y,z,.043,.226,gunSteel);zTube(g,x,y,z-.126,.057,.066,gunSteel);zTube(g,x,y,z+.115,.048,.073,gunPoly);
    zTube(g,x,y,z+.153,.042,.006,lens);torus(g,x,y,z+.158,.043,.0038,gunEdge);
    for(let n=0;n<8;n++)zTube(g,x,y,z+.086+n*.006,.049,.002,gunEdge);
    cyl(g,x,y+.055,z,.022,.022,.025,gunSteel,20);
  }else{for(const a of [-1,1]){const leg=block(g,x+a*.025,y+.008,z,.009,.047,.024,gunSteel,.003);leg.rotation.z=-a*.16;}
    block(g,x,y+.035,z,.058,.009,.025,gunSteel,.003);
    block(g,x,y+.011,z-.007,.043,.037,.003,glass,.001);}
  block(g,x,y-.039,z,.048,.043,.080,gunSteel,.004);
}
function hand(g,x,y,z,side,glove=gunPoly){
  const h=groupAt(x,y,z,g);h.rotation.set(.18,side*.12,-side*.28);
  sphere(h,0,0,0,.068,glove,.77,1.02,1.19);
  for(let n=0;n<4;n++){const f=block(h,-side*.034,-.032+n*.021,-.042+n*.006,.076,.027,.047,glove,.012);f.rotation.z=side*.24;
    sphere(h,side*.024,-.033+n*.021,-.030+n*.009,.019,mat.green,1,.65,1.14);}
  sphere(h,side*.044,.025,.018,.037,glove,.74,.89,1.28);
  const wrist=rod(h,v3(side*.009,-.047,.020),v3(side*.094,-.16,.29),.068,gunOlive,16);
  for(let j=0;j<5;j++){const pleat=sphere(h,side*(.018+.012*j),-.062-.012*j,.052+j*.036,.073,gunOlive,.99,.77,.69);pleat.rotation.x=-.72-j*.04;}
  bake(h);
}
function makeGun(k){
  const root=groupAt(0,0,0,modelRoot);let tip,rotor=null,action=null;
  if(k===2||k===7||k===8){
    action=k===2?makeDrumShotgun(root):k===7?makeCylinderLauncher(root):makeAntiMateriel(root);tip=action.tip;
  }else if(k===0){
    silhouette(root,[[.14,-.035],[.13,.052],[-.205,.052],[-.21,-.013],[-.11,-.026],[-.06,-.042],[.036,-.042]],.061,gunSteel);
    silhouette(root,[[.115,-.025],[.083,-.022],[.019,-.042],[.037,-.179],[.113,-.165]],.054,gunPoly);
    for(let j=0;j<7;j++)for(const s of [-1,1]){const cut=block(root,s*.035,.020,.108-j*.013,.005,.049,.004,gunEdge,.0015);cut.rotation.x=-.24;}
    zTube(root,0,.021,-.215,.022,.016,gunSteel);
    block(root,0,.067,.112,.048,.014,.017,gunSteel,.002);block(root,0,.062,-.179,.009,.009,.012,mat.ivory,.002);
    hand(root,.012,-.09,.109,1);hand(root,-.044,-.10,.053,-1);tip=v3(0,.02,-.225);
  }else if(k===1||k===3||k===4){
    const heavy=k===4,marksman=k===3,front=marksman?-.74:heavy?-.69:-.47,side=heavy?.047:.039;
    silhouette(root,[[.20,.030],[.13,.071],[-.12,.071],[-.17,.050],[-.18,-.039],[-.088,-.049],[-.06,-.074],[.025,-.069],[.042,-.028],[.15,-.025]],side*2,heavy?gunSteel:gunOlive);
    silhouette(root,[[.02,-.060],[-.075,-.060],[-.092,-.149],[-.071,-.205],[.004,-.192]],.058,gunSteel);
    silhouette(root,[[.142,-.020],[.075,-.022],[.048,-.093],[.105,-.164],[.152,-.125]],.052,gunPoly);
    silhouette(root,[[.15,.035],[.32,.03],[.37,-.005],[.37,-.11],[.322,-.10],[.27,-.052],[.15,-.021]],.070,gunPoly);
    zTube(root,0,.018,front*.70,.021,Math.abs(front)*.75,gunEdge);
    block(root,0,.025,marksman?-.336:heavy?-.23:-.249,side*2.1,.081,marksman?.43:heavy?.20:.28,gunSteel,.014);
    for(let i=0;i<8;i++){const zz=-.145-i*.025;
      for(const s of [-1,1])block(root,s*(side+.005),.031,zz,.005,.027,.015,gunPoly,.005);
      block(root,0,.083,-.108+i*.028,side*1.54,.012,.010,gunEdge,.002);}
    if(heavy){block(root,0,.022,front,.092,.069,.117,gunSteel,.007);for(const s of [-1,1])for(let j=0;j<2;j++)block(root,s*.047,.025,front-.018+j*.044,.003,.032,.022,gunPoly,.004);}
    else zTube(root,0,.019,front,.033,.09,gunSteel);
    if(marksman){
      const sight=groupAt(0,.135,-.043,root);
      sight.scale.setScalar(.86);optic(sight,0,0,0,true);
      sphere(sight,0,0,.155,.041,lens,1,1,.16);bake(sight);
      for(const zz of [-.112,.04]){
        block(root,0,.094,zz,.068,.042,.034,gunSteel,.004);
        zTube(root,0,.135,zz,.048,.024,gunEdge);
      }
      for(let n=0;n<7;n++)for(const sign of [-1,1]){
        block(root,sign*.041,.036,-.348-n*.031,.004,.017,.022,gunPoly,.004);
      }
      for(const zz of [-.58,-.68])zTube(root,0,.019,zz,.024,.018,gunEdge);
      block(root,0,.054,.273,.078,.031,.18,gunPoly,.009);
    }else optic(root,0,heavy?.135:.116,heavy?0:-.012,heavy);
    for(const s of [-1,1])for(const zz of [.107,-.055]){const pin=cyl(root,s*(side+.004),.01,zz,.007,.007,.005,gunEdge,8);pin.rotation.z=Math.PI/2;}
    hand(root,.014,-.087,.11,1);hand(root,-.047,-.051,-.234,-1);
    tip=v3(0,.020,front-(heavy?.063:.054));
  }else if(k===5){
    zTube(root,0,.052,-.21,.093,.86,gunOlive,44);
    for(const zz of [.15,-.15,-.55,-.63])zTube(root,0,.052,zz,.103,.031,gunSteel,36);
    for(const zz of [-.42,-.449])zTube(root,0,.052,zz,.095,.013,mat.brass,36);
    block(root,-.083,.12,-.14,.044,.071,.12,gunSteel,.008);optic(root,-.084,.161,-.14,false);
    hand(root,.016,-.04,.118,1);hand(root,-.072,-.018,-.32,-1);tip=v3(0,.052,-.656);
  }else{
    zTube(root,0,.0,.068,.108,.31,gunSteel,32);
    block(root,0,.01,.183,.223,.166,.24,gunSteel,.022);
    for(const s of [-1,1]){block(root,s*.077,.118,.077,.023,.077,.045,gunEdge);block(root,s*.094,.012,.19,.028,.12,.186,gunPoly);}
    block(root,0,.159,.076,.174,.034,.052,gunPoly,.010);
    rotor=groupAt(0,.002,-.082,root);
    for(let j=0;j<6;j++){const a=j*TAU/6;zTube(rotor,Math.cos(a)*.059,Math.sin(a)*.059,-.235,.025,.48,gunEdge,16);}
    for(const zz of [-.035,-.21,-.406]){zTube(rotor,0,0,zz,.098,.044,gunSteel,32);torus(rotor,0,0,zz-.023,.093,.005,gunEdge);}
    for(let j=0;j<7;j++){const m=block(root,-.12-j*.016,-.025-j*j*.002,.18-j*.012,.027,.05,.074,mat.brass,.006);m.rotation.z=j*.105;}
    hand(root,.047,.106,.13,1);hand(root,-.096,-.07,-.003,-1);
    bake(rotor);tip=v3(0,.007,-.57);
  }
  if(!action)gunTrim(root,k);
  bake(root);root.visible=false;arsenal.push({root,tip,rotor,action});
}
function initArsenal(){
  gunSteel=standard(0x9aa9b3,.44,.57,{map:textures.steel,bumpMap:textures.steel,bumpScale:.0017});
  gunBlued=standard(0xc1cbc8,.44,.62,{map:textures.shotsteel,bumpMap:textures.shotsteel,bumpScale:.00068});
  wornFinish(gunBlued);
  gunEdge=standard(0xbecbd2,.34,.56,{map:textures.steel});
  gunPoly=standard(0xacb5af,.77,.07,{map:textures.fabric,bumpMap:textures.fabric,bumpScale:.0012});
  gunOlive=standard(0x5d655b,.58,.31,{map:textures.ivory,bumpMap:textures.ivory,bumpScale:.002});
  wornFinish(gunSteel);wornFinish(gunEdge);wornFinish(gunOlive);wornFinish(gunPoly,true);
  lens=standard(0x304a52,.09,.81);glass=standard(0x7f9c95,.17,.3,{transparent:true,opacity:.34});
  viewScene.environment=scene.environment;viewScene.environmentIntensity=.87;
  viewScene.add(new T.HemisphereLight(0xcae3fb,0x58626a,1.37));const k=new T.DirectionalLight(0xd6e8fa,2.42);k.position.set(-1.3,1.6,.80);viewScene.add(k);
  const rim=new T.DirectionalLight(0xffbd86,1.11);rim.position.set(.7,.38,-1.4);viewScene.add(rim);
  for(let j=0;j<weapons.length;j++)makeGun(j);
}
function capacity(i){return weapons[i].mag;}
function chooseGun(i,announce=true){
  if(i<0||i>=weapons.length||(announce&&i===weaponIndex))return;
  if(announce)previousWeapon=weaponIndex;
  weaponIndex=i;queuedUntil=-1;reloadState=null;drawDown=announce?1:0;kick=sideKick=spin=0;shotAt=-9;
  switchAt=announce?elapsed+(i>=4?.115:.085):elapsed;emptyReloadAt=switchAt+.075;
  arsenal.forEach((a,n)=>a.root.visible=n===i);
  byId('weapon-name').textContent=weapons[i].name;byId('weapon-kind').textContent=weapons[i].role;
  byId('weapon-profile').src=weaponProfiles[i];
  byId('slot-index').textContent=i+1;byId('slots').hidden=false;beltUntil=elapsed+(announce?2.0:2.7);
  byId('slots').querySelectorAll('.slot').forEach((el,j)=>el.classList.toggle('sel',j===i));
  if(announce){sound('switch');setRotorSound(0);}updateAmmo();
}
function reload(automatic=false){
  if(mode!=='play'||reloadState)return;
  const i=weaponIndex,a=ammo[i];
  if(a.in>=capacity(i))return;
  if(i!==0&&!a.spare){if(!automatic)notice('备弹用尽 · 换枪或靠近补给箱',1.9);return;}
  reloadState={i,start:elapsed,end:elapsed+weapons[i].reload};sound('reload');updateAmmo();
}
function finishReload(){
  if(!reloadState||elapsed<reloadState.end)return;
  const i=reloadState.i,a=ammo[i],needed=Math.max(0,capacity(i)-a.in),add=i===0?needed:Math.min(needed,a.spare);
  a.in+=add;if(i)a.spare-=add;reloadState=null;sound('latch');updateAmmo();
}
function resupply(power=1){
  weapons.forEach((w,i)=>{if(i)ammo[i].spare=Math.min(w.res*2,ammo[i].spare+Math.max(1,Math.round(w.fill*power)));});updateAmmo();
}
function updateAmmo(){
  const a=ammo[weaponIndex];if(!a)return;
  byId('rounds').textContent=String(a.in).padStart(2,'0');byId('reserve').textContent=weaponIndex===0?'∞':a.spare;
  const fraction=a.in/capacity(weaponIndex),low=fraction<=.22;
  const dock=byId('rounds').closest('.equipment');dock.classList.toggle('low',low);dock.classList.toggle('empty',a.in===0);
  byId('mag-fill').style.width=(fraction*100)+'%';
  let label='';
  if(reloadState)label='装填中';
  else if(!a.in)label=(a.spare||weaponIndex===0)?'自动装填':'备弹耗尽';
  else if(weaponIndex===6){
    if(hot)label='过热 · 冷却中';
    else if(heat>.04)label='热量 '+Math.round(100*heat)+'%';
    else label=spin>=.69?'预旋就绪':spin>.06?'预旋 '+Math.round(spin*100)+'%':'右键开关预旋';
  }else if(low)label='弹量低';
  byId('weapon-state').textContent=label;
}
function updateHands(dt,walking){
  const k=weaponIndex,a=arsenal[k],w=weapons[k],wants=aimHeld&&!reloadState&&!flight&&mode==='play';
  const ease=1-Math.exp(-dt*(wants?22:25));ads+=(Number(wants)-ads)*ease;
  const targetFov=T.MathUtils.lerp(65,w.zoom,ads);
  // Smooth the lens itself so staying aimed while changing optics doesn't jump a whole magnification.
  const fov=T.MathUtils.lerp(camera.fov,targetFov,1-Math.exp(-dt*30));
  if(Math.abs(fov-camera.fov)>.012){camera.fov=fov;camera.updateProjectionMatrix();}
  const scoped=k===3||k===4||k===8;
  const opacity=scoped?T.MathUtils.smoothstep(ads,.36,.84):0;
  const scope=byId('scope');scope.hidden=opacity<.002;
  if(!scope.hidden)scope.style.opacity=opacity.toFixed(3);a.root.visible=opacity<.998;
  const progress=reloadState?clamp((elapsed-reloadState.start)/(reloadState.end-reloadState.start),0,1):0;
  const loading=Math.sin(progress*Math.PI);
  drawDown=Math.max(0,drawDown-dt*7.2);kick*=Math.exp(-dt*(k===4||k===8?10.5:15.5));
  sideKick*=Math.exp(-dt*17);lookSway*=Math.exp(-dt*14);
  if(walking)bobPhase+=dt*Math.min(12,4.2+Math.hypot(player.vx,player.vz)*.68);
  const sway=walking&&!reduceMotion?Math.sin(bobPhase)*.007*(1-.89*ads):0;
  const lift=reduceMotion?0:drawDown*.084+loading*.14;
  const recoil=kick*(reduceMotion?.38:1),roll=reduceMotion?0:sideKick;
  const aspect=innerWidth/innerHeight;
  if(a.action){
    poseFieldWeapon(a,{recoil,lift,loading,walking},dt);
  }else if(k===3){
    // Aim the bore through a point on the view camera's centre ray. Its projection
    // stays on the reticle at every aspect ratio, even when the shoulder moves.
    const hipX=.205*Math.min(1,aspect/1.42);
    const pivot=v3(T.MathUtils.lerp(hipX,0,ads)+sway,T.MathUtils.lerp(-.155,-.117,ads)-lift,-.595+recoil*.052);
    const toward=v3(0,0,-2.5).sub(pivot).normalize();
    a.root.quaternion.setFromUnitVectors(v3(0,0,-1),toward);
    a.root.rotateZ(-.025*(1-ads)-loading*.31+roll);
    a.root.rotateX(recoil*.079-loading*.16);
    const boreOffset=v3(0,a.tip.y,0).applyQuaternion(a.root.quaternion);
    a.root.position.copy(pivot).sub(boreOffset);
  }else{
    const big=k>=5;
    // The aim anchor is the centre of the visible sight in each original view model.
    const xAim=k===5?.084:k===6?.12:0,yAim=[-.067,-.132,0,0,-.135,-.178,-.164][k];
    a.root.position.set(T.MathUtils.lerp((big?.247:.216)*Math.min(1,aspect/1.42),xAim,ads)+sway,
      T.MathUtils.lerp(big?-.226:-.202,yAim,ads)-lift+Math.abs(sway)*.30,
      -(big?.63:.62)+recoil*(big?.080:.068));
    a.root.rotation.set(.025*(1-ads)+recoil*.083-loading*.16,
      .22*(1-ads)+lookSway*(1-ads*.92),-.035*(1-ads)-loading*.36+roll);
    if(a.rotor)a.rotor.rotation.z+=dt*spin*48;
  }
  a.root.updateMatrixWorld(true);
}
function muzzleWorld(){
  const a=arsenal[weaponIndex];
  const q=a.root.localToWorld(a.tip.clone()).project(viewCamera);
  return v3(q.x,q.y,.25).unproject(camera).sub(camera.position).normalize().multiplyScalar(.91).add(camera.position);
}

