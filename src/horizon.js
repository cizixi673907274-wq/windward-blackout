const hazeIntensity={value:.43},hazeRotation=new T.Matrix3();
function installHorizon(){
  const seen=new Set(courtMeshes.map(mesh=>mesh.material));
  hazeRotation.setFromMatrix4(new T.Matrix4().makeRotationY(-scene.backgroundRotation.y));
  scene.traverse(node=>{
    const m=node.material;
    if(!node.isMesh||!m?.isMeshStandardMaterial||seen.has(m)||m.transparent)return;
    seen.add(m);
    const previous=m.onBeforeCompile,baseKey=m.customProgramCacheKey();
    m.onBeforeCompile=function(shader,device){
      previous.call(this,shader,device);
      shader.uniforms.hazeSky={value:textures.sky};shader.uniforms.hazeIntensity=hazeIntensity;shader.uniforms.hazeRotation={value:hazeRotation};
      shader.vertexShader='varying vec3 horizonRay;\n'+shader.vertexShader.replace('#include <fog_vertex>',
        '#include <fog_vertex>\nhorizonRay=transpose(mat3(viewMatrix))*mvPosition.xyz;');
      shader.fragmentShader='varying vec3 horizonRay;uniform sampler2D hazeSky;uniform mat3 hazeRotation;uniform float hazeIntensity;\n'+shader.fragmentShader.replace('#include <fog_fragment>',[
        '#ifdef USE_FOG','#ifdef FOG_EXP2',
        'float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);',
        'float distanceTint=smoothstep(21.,86.,vFogDepth);vec3 airColor=fogColor;',
        'if(distanceTint>.001){vec3 ray=normalize(hazeRotation*horizonRay);',
        'vec2 uv=vec2(atan(ray.z,ray.x)*.15915494+.5,asin(clamp(ray.y,-1.,1.))*.31830989+.5);',
        'vec3 sky=texture2D(hazeSky,uv,1.7).rgb*hazeIntensity;',
        '#ifdef TONE_MAPPING','sky=toneMapping(sky);','#endif',
        'airColor=mix(airColor,linearToOutputTexel(vec4(sky,1.)).rgb,distanceTint*.94);}',
        'gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor,min(haze,.95));',
        '#else','gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));',
        '#endif','#endif'].join('\n'));
    };
    m.customProgramCacheKey=()=>baseKey+'|station-aerial-v1';
  });
}

