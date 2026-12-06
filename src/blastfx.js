function explosionVisual(hit,incoming){
  const pos=hit.clone();
  if(incoming)pos.addScaledVector(incoming,-.32);
  pos.y+=.09;
  const island=islandAt(pos.x,pos.z);
  if(island){
    const floor=heightOn(island,pos.x,pos.z)+.078;
    if(pos.y-floor<2.5){
      const ground=v3(pos.x,floor,pos.z),sector=terrain.indexOf(island);
      if(wetAt(pos.x,pos.z,sector)>.44)ringAt(ground,1.54,.59);
      for(let j=0;j<7;j++){
        const a=TAU*(j+Math.random()*.42)/7,x=Math.cos(a),z=Math.sin(a);
        const e=fx('mist',ground.clone().add(v3(x*.24,.14,z*.24)),0xa79b89,.57,.70+Math.random()*.30);
        e.vel.set(x*2.60,.25,z*2.60);e.obj.material.rotation=a;e.cover=.70;
      }
    }
  }
  const core=fx('glow',pos,0xff9d43,3.65,.24);core.obj.material.opacity=.85;
  for(let i=0;i<8;i++){
    const a=TAU*(i+.17)/7,ring=i?between(.19,.66):.05;
    const at=pos.clone().add(v3(Math.cos(a)*ring,i===0?.06:between(-.14,.43),Math.sin(a)*ring));
    const f=fx('flame',at,0xffedce,i===0?2.15:between(1.35,2.05),i===0?.40:between(.48,.75));
    f.obj.material.rotation=between(0,TAU);f.vel.set(Math.cos(a)*between(1.4,2.6),between(.85,3.15),Math.sin(a)*between(1.4,2.6));
  }
  for(let i=0;i<9;i++){
    const a=between(0,TAU),p=pos.clone().add(v3(Math.cos(a)*.49,between(.04,.52),Math.sin(a)*.49));
    const e=fx('mist',p,i%3?0x82786d:0xa39686,between(1.0,1.48),between(1.1,1.85));
    e.vel.set(Math.cos(a)*between(.95,1.70),between(1.2,2.62),Math.sin(a)*between(.95,1.70));
    e.obj.material.rotation=between(-.86,.86);e.cover=.92;
  }
  for(let i=0;i<10;i++){
    const a=between(0,TAU),r=between(2.2,6.4),coal=fx('spark',pos,i%3?0xff9b56:0xffcf78,between(.012,.022),between(.36,.91));
    coal.vel.set(Math.cos(a)*r,between(.9,5.2),Math.sin(a)*r);
  }
}
