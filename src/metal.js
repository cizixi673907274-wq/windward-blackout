function wornFinish(m,cloth=false){
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 wearPoint; varying vec3 wearNormal;\n'+sh.vertexShader;
    sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwearPoint=position;wearNormal=normal;');
    sh.fragmentShader='varying vec3 wearPoint; varying vec3 wearNormal;\nfloat stain(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);vec4 n=fract(sin(vec4(dot(a,vec2(41.0,289.0)),dot(a+vec2(1,0),vec2(41.0,289.0)),dot(a+vec2(0,1),vec2(41.0,289.0)),dot(a+vec2(1,1),vec2(41.0,289.0))))*43758.54);return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);}\n'+sh.fragmentShader;
    const metal='vec3 wn=abs(normalize(wearNormal)); float bevel=clamp((1.0-max(max(wn.x,wn.y),wn.z))*1.8,0.0,.65); vec2 uvw=vec2(wearPoint.z+wearPoint.x*.77,wearPoint.y+wearPoint.x*.60); float dirt=stain(uvw*130.0); float scratch=smoothstep(.815,.925,stain(uvw*vec2(64.0,3600.0)+vec2(.0,uvw.x*120.0))); float edge=bevel*smoothstep(.49,.89,dirt)*.32+scratch*.14; diffuseColor.rgb=diffuseColor.rgb*(.72+.41*dirt)+vec3(.13,.15,.16)*edge;';
    const fabric='vec2 weave=vec2(wearPoint.z+wearPoint.x,wearPoint.y)*1100.0; float lint=stain(weave*.12); diffuseColor.rgb*=.66+.42*lint+.1*abs(sin(weave.x)*sin(weave.y));';
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(cloth?fabric:metal));
  };
  m.customProgramCacheKey=()=>cloth?'quarantine-cloth':'quarantine-metal';
}
function marking(id){
  const c=document.createElement('canvas');c.width=256;c.height=88;const ctx=c.getContext('2d');
  ctx.clearRect(0,0,256,88);ctx.fillStyle='#bbc2b5';ctx.font='bold 31px monospace';ctx.fillText('QRF / '+id,5,35);
  ctx.font='14px monospace';ctx.fillText('FIELD  ·  '+(1307+id*71),6,60);
  for(let i=0;i<22;i++)ctx.fillRect(165+i*3,44,1+(i*7%3),19);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.17,depthWrite:false,toneMapped:false,color:0xb4b8aa});
}
function gunTrim(g,id){
  const large=id===6,launcher=id===5,pistol=id===0,w=large?.119:launcher?.096:pistol?.033:id===4?.049:.041;
  const z=large?.127:launcher?.035:pistol?.016:.045,y=large?.027:launcher?.069:pistol?.020:.020;
  const stamp=put(g,new T.PlaneGeometry(pistol?.067:.106,pistol?.023:.036),marking(id+1),-w-.002,y,z);
  stamp.rotation.y=-Math.PI/2;stamp.castShadow=false;
  if(id===1||id===3||id===4){
    const railWidth=id===4?.047:.039;
    // Cast panels and raised outlines give the visible side a distinct material break.
    block(g,-railWidth-.003,.013,-.024,.005,.045,.118,gunEdge,.003);
    block(g,-railWidth-.006,.015,-.031,.004,.033,.099,gunPoly,.002);
    block(g,-railWidth-.008,.018,-.002,.004,.017,.041,gunSteel,.002);
    for(const sign of [-1,1]){
      const x=sign*(railWidth+.005);
      for(const z of [-.117,.120]){
        const ring=cyl(g,x,.045,z,.009,.009,.005,gunEdge,12);ring.rotation.z=Math.PI/2;
        const mark=block(g,x+sign*.003,.045,z,.002,.0028,.009,gunPoly,.0007);mark.rotation.x=.35;
      }
    }
    for(let j=0;j<5;j++)block(g,0,.061,-.213-j*.020,railWidth*1.74,.005,.005,gunEdge,.001);
  }
  if(large||launcher){
    for(const zz of (large?[.159,.08,-.063]:[.112,-.091,-.289,-.49])){
      for(const s of [-1,1]){
        const collar=block(g,s*(w-.004),large?.021:.077,zz,.015,.042,.038,gunSteel,.007);
        const bolt=cyl(g,s*(w+.005),large?.021:.077,zz,.011,.011,.006,gunEdge,6);bolt.rotation.z=Math.PI/2;
      }
    }
  }
}

