const roadTime={value:0},rainAmount={value:.72},rainDeck={value:0},rainLamp={value:v3()};
const courtMeshes=[],lampBeams=[],lowMist=[];
let gateFill,wetPixels;
function bindRoadSurfaces(){
  const tile=textures.wetdetail;tile.colorSpace=T.NoColorSpace;
  const cv=document.createElement('canvas');cv.width=tile.image.width;cv.height=tile.image.height;
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(tile.image,0,0);
  wetPixels={data:ctx.getImageData(0,0,cv.width,cv.height).data,width:cv.width,height:cv.height};
  courtMeshes.forEach((mesh,i)=>{
    const is=terrain[i],surface=mesh.material.clone(),capture=textures['stationenv'+i];
    capture.wrapT=T.ClampToEdgeWrapping;
    surface.roughness=.80;surface.metalness=.09;surface.userData.court=i;
    surface.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{waterDetail:{value:tile},localSky:{value:capture},filmClock:roadTime,
        wetScale:{value:sectorProfiles[i].wet},fallRate:{value:sectorProfiles[i].rain},
        probePoint:{value:v3(is.x,is.y+1.15,is.z+1.5)}});
      shader.vertexShader='varying vec3 filmPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nfilmPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=[
        'varying vec3 filmPosition; uniform sampler2D waterDetail,localSky; uniform vec3 probePoint; uniform float filmClock,wetScale,fallRate;',
        'float rainSeed(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.1);return fract((v.x+v.y)*v.z);}',
        'vec2 ringSlope(vec2 p){vec2 id=floor(p),loc=fract(p)-(.18+.64*vec2(rainSeed(id),rainSeed(id+8.2)));',
        'float r=length(loc),age=fract(filmClock*.81+rainSeed(id+2.91));float d=r-age*.41;',
        'float ripple=sin(86.*d)*exp(-28.*abs(d))*(1.-age)*smoothstep(0.,.07,age);return loc/max(r,.02)*ripple;}',
        'vec2 skyUV(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}',
        shader.fragmentShader].join('\n');
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',[
        '#include <map_fragment>','vec3 film=texture2D(waterDetail,filmPosition.xz*.064).rgb;',
        'float wet=smoothstep(.415,.615,film.r)*wetScale;diffuseColor.rgb*=mix(1.06,.57,wet);'].join('\n'));
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.105,wet);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',[
        '#include <normal_fragment_maps>','vec3 eye=normalize(cameraPosition-filmPosition);',
        'vec2 ripple=(film.gb-.5)*.10;',
        'float detail=1.-smoothstep(6.,18.,length(cameraPosition-filmPosition));',
        'if(detail>.001&&wet>.12&&fallRate>.05)ripple+=ringSlope(filmPosition.xz*2.18)*(.10*detail*fallRate);',
        'vec3 wetNormal=normalize(vec3(ripple.x,1.,ripple.y));',
        'normal=normalize(mix(normal,normalize(mat3(viewMatrix)*wetNormal),wet*.91));'].join('\n'));
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
        'vec3 refl=reflect(-eye,wetNormal);refl.y=max(.012,refl.y);',
        'vec3 extent=vec3(10.,6.,13.),local=filmPosition-probePoint;',
        'vec3 bound=mix(-extent,extent,step(vec3(0.),refl));',
        'vec3 reach=(bound-local)/(sign(refl+vec3(.000001))*max(abs(refl),vec3(.001)));',
        'float hitT=max(.0,min(min(reach.x,reach.y),reach.z));',
        'vec3 sampleDir=normalize(local+refl*hitT);vec3 reflected=texture2D(localSky,skyUV(sampleDir),1.1).rgb;',
        'float fresnel=.065+.85*pow(1.-clamp(dot(eye,wetNormal),0.,1.),3.);',
        'outgoingLight=mix(outgoingLight,reflected*1.43,wet*fresnel*.88);','#include <opaque_fragment>'].join('\n'));
    };
    surface.customProgramCacheKey=()=> 'windward-film-1';
    mesh.material=surface;
  });
}
function wetAt(x,z,sector){
  if(!wetPixels)return 0;
  const fract=n=>n-Math.floor(n),{width,height,data}=wetPixels;
  const ix=Math.floor(fract(x*.064)*width),iy=height-1-Math.floor(fract(z*.064)*height);
  return T.MathUtils.smoothstep(data[(iy*width+ix)*4]/255,.415,.615)*sectorProfiles[sector].wet;
}
function buildRain(){
  const count=560,seeds=new Float32Array(count*8),ends=new Float32Array(count*2);
  let sequence=31711;
  const rand=()=>{sequence=(Math.imul(sequence,1664525)+1013904223)>>>0;return sequence/4294967296;};
  for(let i=0;i<count;i++){
    const a=[rand(),rand(),rand(),rand()];seeds.set(a,i*8);seeds.set(a,i*8+4);ends[i*2+1]=1;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(count*6),3));
  geometry.setAttribute('aSeed',new T.BufferAttribute(seeds,4));geometry.setAttribute('aEnd',new T.BufferAttribute(ends,1));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:roadTime,deck:rainDeck,lightAt:rainLamp,wet:rainAmount},
    vertexShader:[
      'attribute vec4 aSeed;attribute float aEnd;uniform float clock,deck,wet;uniform vec3 lightAt;varying vec4 tint;',
      'void main(){float span=mix(17.,38.,step(.37,aSeed.w));float speed=5.4+aSeed.w*3.4;',
      'vec2 wind=vec2(-.82,-.26);vec2 xz=cameraPosition.xz+mod(aSeed.xy*span+wind*clock-cameraPosition.xz+span*.5,span)-span*.5;',
      'float y=deck-.12+mod(aSeed.z*10.7-clock*speed,10.7);vec3 p=vec3(xz.x,y,xz.y);',
      'float nearLamp=1.-smoothstep(1.,6.2,distance(p,lightAt));float depth=distance(p,cameraPosition);',
      'p+=aEnd*vec3(.057,.23+.14*aSeed.w,.018);float fade=smoothstep(.48,2.,depth)*(1.-smoothstep(11.,23.,depth));',
      'tint=vec4(mix(vec3(.42,.60,.74),vec3(1.,.78,.53),nearLamp*.77),(.11+nearLamp*.28)*fade*(1.-.70*aEnd)*wet);',
      'gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'].join('\n'),
    fragmentShader:'varying vec4 tint;void main(){gl_FragColor=tint;}'});
  const rain=new T.LineSegments(geometry,material);rain.frustumCulled=false;rain.renderOrder=3;scene.add(rain);return rain;
}
function makeLampBeam(){
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
    uniforms:{origin:{value:v3()},hue:{value:new T.Color()},density:{value:.12}},
    vertexShader:'varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:[
      'uniform vec3 hue,origin;uniform float density;varying vec3 world;',
      'void main(){vec3 rd=normalize(world-cameraPosition),ro=cameraPosition-origin;',
      'vec3 inv=sign(rd+vec3(.0000001))/max(abs(rd),vec3(.0001));',
      'vec3 a=(vec3(-1.98,-4.70,-1.98)-ro)*inv,b=(vec3(1.98,.03,1.98)-ro)*inv;',
      'vec3 lo=min(a,b),hi=max(a,b);float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));',
      'float seg=max(0.,end-start)/7.,energy=0.;',
      'for(int i=0;i<7;i++){vec3 p=ro+rd*(start+(float(i)+.5)*seg);float h=max(.02,-p.y);',
      'float cone=length(p.xz)/(.10+.42*h);energy+=(1.-smoothstep(.12,1.,cone))*(1.-smoothstep(3.3,4.65,h))*seg/(.65+.46*h*h);}',
      'gl_FragColor=vec4(hue,clamp(energy*density,0.,.45));}'].join('\n')});
  const mesh=new T.Mesh(new T.BoxGeometry(3.98,4.74,3.98),material);mesh.renderOrder=1;scene.add(mesh);return mesh;
}
const mistSites=[[-7.0,-4.0,6.7],[-4.1,-10.0,4.2],[4.3,-9.2,5.1],[7.2,1.1,6.4],[-7.8,5.2,6.1],[7.6,-15.2,7.1]];
function buildStationAir(){
  for(let i=0;i<3;i++)lampBeams.push(makeLampBeam());
  for(const [dx,dz,width] of mistSites){
    const layer=new T.Sprite(new T.SpriteMaterial({map:textures.mist,transparent:true,depthWrite:false,fog:true,color:0x9ab7c6}));
    layer.scale.set(width,1.58,1);scene.add(layer);lowMist.push(layer);
  }
  gateFill=new T.PointLight(0xa2d4dd,18,9,2);scene.add(gateFill);placeStationAir(0);
}
function placeStationAir(i){
  if(!gateFill)return;
  const is=terrain[i],profile=sectorProfiles[i],g=hordeGates[i];
  gateFill.position.set(g?g.mouth.x-.9:is.x+2,g?g.mouth.y+.88:is.y+2.35,g?g.mouth.z-.65:is.z+1);
  gateFill.color.setHex(profile.fill);gateFill.intensity=profile.power;
  lampBeams.forEach((beam,n)=>{
    const pos=lightSites[i][n],u=beam.material.uniforms;
    beam.position.copy(pos);beam.position.y-=2.335;u.origin.value.copy(pos);u.hue.value.setHex(profile.lamps[n][2]);
    u.density.value=profile.beam*(n<2?1:.8);
  });
}
function updateStationAir(){
  const is=terrain[activeIsland],t=elapsed;
  rainDeck.value=flight?player.feet.y-.7:is.y;rainLamp.value.copy(activeLights[0].position);
  const entering=flight?Math.max(0,1-flight.t/.65):1;
  for(let i=0;i<lowMist.length;i++){
    const [dx,dz]=mistSites[i],air=lowMist[i],phase=i*1.79,wind=t*(reduceMotion?.10:.23)+phase;
    const x=is.x+dx+Math.sin(wind)*1.33,z=is.z+dz+Math.cos(wind*.65)*.64;
    air.position.set(x,heightOn(is,x,z)+.50+.11*Math.sin(wind*.73),z);
    const away=T.MathUtils.smoothstep(air.position.distanceTo(camera.position),2.0,6.5);
    air.material.color.setHex(i===1||i===2?sectorProfiles[activeIsland].mist:0x99b7c4);
    air.material.opacity=sectorProfiles[activeIsland].mistAlpha*(.81+.19*Math.sin(wind))*away*entering;
  }
  const spare=pixelTarget>=.89?1:.58,n=wetAir.geometry.attributes.position.count;
  wetAir.geometry.setDrawRange(0,2*Math.floor(n*.5*rainAmount.value*spare*(reduceMotion?.48:1)));
}

