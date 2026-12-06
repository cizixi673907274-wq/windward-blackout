const controlsKey='windward-controls-v1';
function loadControls(){
  let saved={};try{saved=JSON.parse(localStorage.getItem(controlsKey))||{};}catch{}
  const factor=(v,min,max)=>Number.isFinite(v)?clamp(v,min,max):1;
  return {look:factor(saved.look,.4,2),aim:factor(saved.aim,.4,1.6),holdFire:saved.holdFire===true};
}
const controls=loadControls(),baseLens=Math.tan(65*Math.PI/360);
let previousWeapon=0,queuedUntil=-1,emptyReloadAt=0;
let wheelLast=-Infinity,wheelSum=0,wheelDirection=0,wheelUsed=false;
function saveControls(){try{localStorage.setItem(controlsKey,JSON.stringify(controls));}catch{}}
function initSettings(){
  for(const [key,id] of [['look','look-gain'],['aim','aim-gain']]){
    const input=byId(id),output=byId(id+'-value');
    const paint=()=>{
      output.value=input.value+'%';input.setAttribute('aria-valuetext',output.value);
      input.style.setProperty('--value',100*(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
    };
    input.value=String(Math.round(100*controls[key]));paint();
    input.addEventListener('input',()=>{controls[key]=input.valueAsNumber/100;paint();saveControls();});
  }
  const toggle=byId('hold-fire');toggle.checked=controls.holdFire;
  toggle.addEventListener('change',()=>{controls.holdFire=toggle.checked;saveControls();});
}
function sensitivity(){
  const zoomRatio=Math.tan(camera.fov*Math.PI/360)/baseLens;
  return .00212*controls.look*zoomRatio*T.MathUtils.lerp(1,controls.aim,ads);
}
function clearInput(){
  held.clear();shootHeld=false;aimHeld=false;queuedUntil=-1;
  wheelLast=-Infinity;wheelSum=wheelDirection=0;wheelUsed=false;setRotorSound(0);
}
function cycleWheel(e){
  if(mode!=='play')return;e.preventDefault();
  const y=e.deltaY;if(e.ctrlKey||!y||Math.abs(e.deltaX)>Math.abs(y))return;
  const direction=Math.sign(y),gap=e.timeStamp-wheelLast;wheelLast=e.timeStamp;
  if(gap>155){wheelSum=0;wheelUsed=false;wheelDirection=0;}
  const amount=Math.abs(y);
  // Line/page events and conventional 100/120-unit notches are discrete wheel input.
  if(e.deltaMode!==0||(!wheelDirection&&(amount%100===0||amount%120===0))){
    chooseGun((weaponIndex+direction+weapons.length)%weapons.length);return;
  }
  if(direction!==wheelDirection){
    if(wheelUsed&&amount<6)return;
    wheelSum=0;wheelUsed=false;wheelDirection=direction;
  }
  wheelSum+=amount;
  if(!wheelUsed&&wheelSum>=16){wheelUsed=true;chooseGun((weaponIndex+direction+weapons.length)%weapons.length);}
}
function installControls(canvas){
  initSettings();
  document.addEventListener('pointerlockchange',()=>{
    pointerPending=false;
    if(document.pointerLockElement===canvas)everLocked=true;
    else if(everLocked&&mode==='play'){everLocked=false;pause();}
  });
  document.addEventListener('pointerlockerror',()=>{pointerPending=false;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('mousedown',e=>{
    if(mode!=='play')return;e.preventDefault();unlockAudio();capture();
    if(e.button===0&&!shootHeld){shootHeld=true;pressTrigger();}
    if(e.button===2)aimHeld=!aimHeld;
  });
  window.addEventListener('mouseup',e=>{
    if(e.button===0)shootHeld=false;
  });
  document.addEventListener('mousemove',e=>{
    if(mode!=='play'||!(document.pointerLockElement===canvas||e.target===canvas||e.buttons))return;
    const scale=sensitivity(),dx=e.movementX||0,dy=e.movementY||0;
    player.yaw-=dx*scale;player.pitch=clamp(player.pitch-dy*scale,-1.36,1.36);
    lookSway=clamp(lookSway+dx*.00031,-.055,.055);
    if(flight&&Math.abs(dx)+Math.abs(dy)>1)flight.manual=true;
  });
  canvas.addEventListener('wheel',cycleWheel,{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented)return;
    const c=e.code;
    if(mode==='paused'&&(c==='KeyP'||c==='Escape')&&!e.repeat){e.preventDefault();resume();return;}
    if(mode!=='play')return;
    if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyF','KeyR','KeyV','KeyQ','Escape'].includes(c))e.preventDefault();
    if(e.repeat||held.has(c))return;
    if(c==='KeyP'||c==='Escape'){pause();return;}
    held.add(c);
    if(/^Digit[1-9]$/.test(c))chooseGun(Number(c.slice(-1))-1);
    if(c==='KeyQ')chooseGun(previousWeapon);
    if(c==='KeyR')reload();
    if(c==='KeyF')pressTrigger();
    if(c==='KeyV')aimHeld=!aimHeld;
    if(c==='Space'&&player.ground&&!flight){player.vy=6.1;player.ground=false;}
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  window.addEventListener('blur',()=>{if(mode==='play')pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause();});
}

