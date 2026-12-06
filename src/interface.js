// The command chart uses the same island boundaries, heights and positions as the playable world.
const stageCharts=terrain.map((is,index)=>{
  const coast=[];
  for(let j=0;j<96;j++){const a=j*TAU/96,r=edge(is,a);coast.push([is.x+Math.cos(a)*is.rx*r,is.z+Math.sin(a)*is.rz*r]);}
  const contours=[],step=1.45,hLevels=[-.16,-.06,0,.055,.11,.18];
  for(let z=is.z-is.rz*1.13;z<is.z+is.rz*1.13;z+=step){
    for(let x=is.x-is.rx*1.13;x<is.x+is.rx*1.13;x+=step){
      if(distOn(is,x+step/2,z+step/2)>=.97)continue;
      const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      const h=corners.map(([xx,zz])=>heightOn(is,xx,zz)-is.y);
      for(const level of hLevels){
        const intersections=[];
        for(let k=0;k<4;k++){const n=(k+1)%4;if((h[k]>level)===(h[n]>level))continue;
          const t=(level-h[k])/(h[n]-h[k]);intersections.push([T.MathUtils.lerp(corners[k][0],corners[n][0],t),T.MathUtils.lerp(corners[k][1],corners[n][1],t)]);}
        for(let k=1;k<intersections.length;k+=2)contours.push([intersections[k-1],intersections[k]]);
      }
    }
  }
  const fronts=waves.map((wave,i)=>wave.sector===index?i+1:0).filter(Boolean);
  const waveLabel=fronts.length?'第 '+fronts[0]+(fronts.length>1?'–'+fronts.at(-1):'')+' 波':'撤离点';
  return {coast,contours,waveLabel};
});
const chartRotation=.29,chartCos=Math.cos(chartRotation),chartSin=Math.sin(chartRotation);
function chartPlane(x,z){return [x*chartSin-z*chartCos,x*chartCos+z*chartSin];}
const chartBounds=stageCharts.flatMap(s=>s.coast).reduce((b,[x,z])=>{
  const [u,v]=chartPlane(x,z);
  return [Math.min(b[0],u),Math.max(b[1],u),Math.min(b[2],v),Math.max(b[3],v)];
},[Infinity,-Infinity,Infinity,-Infinity]);
let beltUntil=-1,titleOpener=null;
function textIfChanged(id,value){
  const el=byId(id),next=String(value);
  if(el.textContent!==next)el.textContent=next;
}
function drawRoute(){
  const canvas=byId('route-map');if(!canvas.getClientRects().length)return;
  const {width:w,height:h}=canvas.getBoundingClientRect();if(w<5||h<5)return;
  const ratio=Math.min(devicePixelRatio||1,2),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  const pen=canvas.getContext('2d');if(!pen)return;
  pen.setTransform(ratio,0,0,ratio,0,0);pen.clearRect(0,0,w,h);
  const rich=w>=500&&h>=148;
  byId('route-panel').classList.toggle('labelled-chart',rich);
  const [u0,u1,v0,v1]=chartBounds;
  const scale=Math.min((w-(rich?74:42))/(u1-u0),(h-(rich?88:44))/(v1-v0));
  const px=(x,z)=>{const [u,v]=chartPlane(x,z);return [(u-(u0+u1)/2)*scale+w/2,(v-(v0+v1)/2)*scale+h/2];};
  const point=(x,z,start=false)=>{const [a,b]=px(x,z);if(start)pen.moveTo(a,b);else pen.lineTo(a,b);};
  pen.beginPath();const grid=Math.max(19,scale*10);
  for(let x=w/2%grid;x<w;x+=grid){pen.moveTo(x,0);pen.lineTo(x,h);}
  for(let y=h/2%grid;y<h;y+=grid){pen.moveTo(0,y);pen.lineTo(w,y);}
  pen.lineWidth=.65;pen.strokeStyle='#759e9630';pen.stroke();
  const briefing=mode==='briefing',reached=briefing?-1:activeIsland;
  stageCharts.forEach((stage,i)=>{
    pen.beginPath();stage.coast.forEach(([x,z],k)=>point(x,z,k===0));pen.closePath();
    pen.fillStyle=i===reached?'#34504b':'#263e40';pen.fill();
    pen.lineWidth=1;pen.strokeStyle=i===reached?'#9bb9a7':'#728f89';pen.stroke();
    pen.save();pen.clip();pen.beginPath();
    for(const [a,b] of stage.contours){point(a[0],a[1],true);point(b[0],b[1]);}
    pen.lineWidth=.7;pen.strokeStyle=i===reached?'#93b39b9c':'#88a79f70';pen.stroke();pen.restore();
  });
  const centres=terrain.map(is=>px(is.x,is.z));
  for(let i=1;i<centres.length;i++){
    pen.beginPath();pen.moveTo(...centres[i-1]);pen.lineTo(...centres[i]);pen.lineWidth=1.6;
    pen.setLineDash(i<=reached?[]:[5,4]);pen.strokeStyle=i<=reached?'#a1dfc9':'#cbc3a1';pen.stroke();
  }
  pen.setLineDash([]);
  centres.forEach(([x,y],i)=>{
    const here=i===reached;pen.beginPath();
    if(i===centres.length-1){pen.moveTo(x,y-5);pen.lineTo(x+5,y);pen.lineTo(x,y+5);pen.lineTo(x-5,y);pen.closePath();}
    else pen.arc(x,y,here?4.8:3.7,0,TAU);
    pen.fillStyle=i<=reached?'#c0eed7':'#17292b';pen.strokeStyle=here?'#d6f9dc':'#e5ddbe';pen.lineWidth=1.5;pen.fill();pen.stroke();
    const label=String(i+1).padStart(2,'0');
    if(rich){
      const above=i%2===0,ty=above?17:h-26,fontSize=w>720?15:13;
      pen.font='600 '+fontSize+'px "PingFang SC","Microsoft YaHei",sans-serif';pen.textAlign='center';
      const half=pen.measureText(terrain[i].name).width*.5+9,tx=clamp(x,half,w-half);
      const endY=above?ty+20:ty-13,dir=above?-1:1;
      pen.beginPath();pen.moveTo(x,y+dir*7);pen.lineTo(x,(y+endY)/2);pen.lineTo(tx,endY);
      pen.strokeStyle=here?'#a4c5ad':'#7b9990';pen.lineWidth=.9;pen.stroke();
      pen.fillStyle=here?'#c1f2d9':'#e1e9db';pen.fillText(terrain[i].name,tx,ty);
      pen.fillStyle='#b3c8be';pen.font='11px "PingFang SC",sans-serif';pen.fillText(stageCharts[i].waveLabel,tx,ty+15);
    }else{
      pen.font='bold 11px sans-serif';pen.textAlign='center';pen.fillStyle='#112025';pen.fillRect(x-10,y-22,20,13);
      pen.fillStyle='#e3e8d9';pen.fillText(label,x,y-12);
    }
  });
  if(!briefing){
    const [x,y]=px(player.feet.x,player.feet.z);
    pen.beginPath();pen.arc(x,y,7,0,TAU);pen.lineWidth=.9;pen.strokeStyle='#a8ead1';pen.stroke();
    pen.beginPath();pen.arc(x,y,2.6,0,TAU);pen.fillStyle='#ffedb7';pen.fill();
  }
  const nx=w-22,ny=22;
  pen.beginPath();pen.moveTo(nx-5,ny+2);pen.lineTo(nx+7,ny-2);pen.lineTo(nx+2,ny+4);pen.strokeStyle='#b5c9c0';pen.lineWidth=1.15;pen.stroke();
  pen.fillStyle='#cfddd1';pen.font='bold 10px sans-serif';pen.textAlign='right';pen.fillText('N',nx-8,ny+4);
}
function buildRouteLists(){
  const home=byId('home-route'),menu=byId('route-list'),ticks=byId('wave-ticks');
  byId('campaign-order').textContent='守住沿线北闸，击退 '+waves.length+' 波尸潮后撤离。';
  for(const wave of waves)ticks.append(document.createElement('i'));
  terrain.forEach((is,i)=>{
    const stop=document.createElement('li');stop.textContent=is.name;home.append(stop);
    const row=document.createElement('li'),num=document.createElement('b'),name=document.createElement('span'),waves=document.createElement('small');
    num.textContent=String(i+1).padStart(2,'0');name.textContent=is.name;waves.textContent=stageCharts[i].waveLabel;
    row.append(num,name,waves);menu.append(row);
  });
}
function refreshRoute(){
  const briefing=mode==='briefing',result=mode==='won'||mode==='lost';
  byId('route-title').textContent=result?'行动回顾':'行动路线';
  byId('route-phase').textContent=briefing?waves.length+' 波尸潮':activeIsland===extractionSector?'已抵达撤离区':'尸潮 '+(waveIndex+1)+' / '+waves.length;
  Array.from(byId('route-list').children).forEach((el,i)=>{
    el.dataset.phase=briefing?'planned':activeIsland===i?'current':activeIsland>i?'passed':'planned';
    if(!briefing&&activeIsland===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
  byId('run-stats').hidden=briefing;
  byId('position-key').hidden=briefing;byId('stat-goal').hidden=!result;
  if(result)byId('stat-goal').textContent='/ '+waves.reduce((total,w)=>total+w.roster.length,0);
  if(!briefing){byId('stat-kills').textContent=kills;byId('stat-time').textContent=timeLabel(elapsed);byId('stat-level').textContent=String(level).padStart(2,'0');}
  byId('route-map').setAttribute('aria-label',briefing?terrain.map(is=>is.name).join('、'):'行动路线，当前位于'+terrain[activeIsland].name);
  drawRoute();
}
function choosePanel(kind){
  const settings=kind==='settings';
  byId('route-panel').hidden=settings;byId('settings-panel').hidden=!settings;
  byId('open-brief').setAttribute('aria-pressed',String(!settings));byId('open-settings').setAttribute('aria-pressed',String(settings));
  if(!settings)refreshRoute();
}
function showCommand(tab='route'){
  const preparing=mode==='briefing',paused=mode==='paused',result=!preparing&&!paused,won=mode==='won';
  byId('modal-title').textContent=preparing?'行动准备':paused?'行动暂停':won?'撤离成功':'行动中断';
  byId('modal-copy').textContent=preparing?'守住沿线 '+combatSites.length+' 座站区，抵达云顶接应点。':paused?byId('task').textContent:
    won?'云顶测风站已收到你的撤离信号。':'最后一次信号来自'+terrain[activeIsland].name+'。';
  byId('menu-location').textContent=preparing?'失联哨站':terrain[activeIsland].name;
  byId('primary').querySelector('span').textContent=preparing?'进入隔离区':paused?'继续行动':'再次出发';
  byId('primary').disabled=preparing&&!!loadProblem;
  if(preparing&&loadProblem){
    byId('modal-copy').textContent=byId('problem').textContent;
    byId('primary').querySelector('span').textContent='无法进入';
  }
  byId('restart').hidden=!paused;byId('panel-nav').hidden=result;
  byId('key-guide').open=false;
  choosePanel(tab);byId('modal').scrollTop=0;
  const target=preparing?byId(tab==='settings'?'open-settings':'open-brief'):byId('primary');
  target.focus({preventScroll:true});
}
function openPreparation(kind,opener){
  titleOpener=opener;setMode('briefing');showCommand(kind);
}
function returnTitle(){
  const button=mode==='briefing'&&titleOpener?titleOpener:byId('start');
  setMode('title');byId('damage').style.opacity=0;showBest();
  (button.disabled?byId('title-settings'):button).focus({preventScroll:true});titleOpener=null;
}
function toggleAudio(){
  soundOn=!soundOn;try{localStorage.setItem('windward-audio',soundOn?'on':'off');}catch{}
  unlockAudio();syncAudio();
}
function installInterface(){
  initMixSliders();
  buildRouteLists();
  for(const [id,panel] of [['title-brief','route'],['title-settings','settings']])byId(id).addEventListener('click',e=>openPreparation(panel,e.currentTarget));
  byId('open-brief').addEventListener('click',()=>choosePanel('route'));
  byId('open-settings').addEventListener('click',()=>choosePanel('settings'));
  byId('home').addEventListener('click',returnTitle);byId('menu-audio').addEventListener('change',toggleAudio);
  byId('sound').addEventListener('click',toggleAudio);
  document.addEventListener('keydown',e=>{
    if(mode==='title'&&e.key==='Enter'&&!e.repeat&&(e.target===document.body||e.target===document.documentElement)){
      e.preventDefault();byId('start').click();return;
    }
    if(mode==='briefing'&&e.key==='Escape'){e.preventDefault();returnTitle();return;}
    const dialog=!byId('modal').hidden;
    if(dialog&&e.key==='Tab'){
      const list=Array.from(byId('modal').querySelectorAll('button:not(:disabled),input:not(:disabled),summary')).filter(el=>el.getClientRects().length);
      if(!list.length)return;
      const first=list[0],last=list[list.length-1],focused=document.activeElement;
      if(e.shiftKey&&focused===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus();}
    }
    const nav=e.target.closest?.('.command-nav,.launch-nav');
    if(nav&&['ArrowUp','ArrowDown'].includes(e.key)){
      const items=Array.from(nav.querySelectorAll('button:not(:disabled)')).filter(el=>el.getClientRects().length);
      if(items.length){e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
    }
  });
  if(typeof ResizeObserver==='function')new ResizeObserver(drawRoute).observe(byId('route-map'));
  else window.addEventListener('resize',drawRoute);
}

