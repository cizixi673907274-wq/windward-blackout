// First-person prop. All longitudinal parts use the view model's -Z forward axis.
function shotgunShell(parent,sections,material){
  const positions=[],uv=[],indices=[],sides=32;
  for(let row=0;row<sections.length;row++){
    const [z,centerY,w,h]=sections[row];
    for(let i=0;i<=sides;i++){
      const a=i*TAU/sides,s=Math.sin(a),c=Math.cos(a);
      positions.push(w*Math.sign(s)*Math.pow(Math.abs(s),.73),centerY+h*Math.sign(c)*Math.pow(Math.abs(c),.76),z);
      uv.push(2*i/sides,(z-sections[0][0])*5.2);
      if(row&&i){
        const n=row*(sides+1)+i;
        indices.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1);
      }
    }
  }
  for(const row of [0,sections.length-1]){
    const [z,centerY]=sections[row],center=positions.length/3,first=row*(sides+1);
    positions.push(0,centerY,z);uv.push(.5,.5);
    for(let i=0;i<sides;i++){
      const a=first+i,b=a+1;
      if(row)indices.push(center,b,a);else indices.push(center,a,b);
    }
  }
  return put(parent,surfaceGeometry(positions,uv,indices),material);
}
function turnedPart(parent,profile,y,material){
  const points=profile.map(([z,r])=>new T.Vector2(r,z));
  const geo=new T.LatheGeometry(points,48);geo.rotateX(Math.PI/2);
  return put(parent,geo,material,0,y,0);
}
