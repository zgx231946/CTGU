// Draw once from the same metre coordinates as the walkable mesh.
export function campusMap(parts){
  const map=document.createElement('canvas');
  map.width=map.height=2048;
  const ctx=map.getContext('2d');
  ctx.setTransform(1,0,0,-1,800,1100);
  const layers=[
    ['草甸','#444f4c'],['跑道 球场','#777976'],['草皮','#5a7062'],['溪流','#518da6'],
    ['石板','#858986'],['支路','#c6cac5'],['柏油','#f0eee6'],
    ['石板 暖灰 白石 淡灰 瓷白 米白 银灰 红瓦 黛瓦 檐板 靛灰','#222a30',3500]
  ];
  for(const [names,color,minHeight] of layers){
    const materials=names.split(' ');
    ctx.fillStyle=color;
    ctx.beginPath();
    let triangles=0;
    for(const {name,coords:p,indices} of parts){
      if(!materials.includes(name))continue;
      for(let i=0;i<indices.length;i+=3){
        const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
        if(minHeight&&Math.min(p[a+2],p[b+2],p[c+2])<minHeight)continue;
        // Upward triangles form the footprint without cancelling overlapping faces.
        if((p[b]-p[a])*(p[c+1]-p[a+1])<=(p[c]-p[a])*(p[b+1]-p[a+1]))continue;
        ctx.moveTo(p[a]/1000,p[a+1]/1000);
        ctx.lineTo(p[b]/1000,p[b+1]/1000);
        ctx.lineTo(p[c]/1000,p[c+1]/1000);
        ctx.closePath();
        // Filling a single path with the entire campus stalls mobile browsers.
        if(++triangles%512===0){
          ctx.fill();
          ctx.beginPath();
        }
      }
    }
    ctx.fill();
  }
  return map;
}

const hidden=matchMedia('(max-height:470px)');
export function drawRadar(canvas,map,places,player,yaw,heading){
  if(hidden.matches)return;
  const ctx=canvas.getContext('2d');
  const cx=canvas.width/2,cy=canvas.height*.58;
  ctx.fillStyle='#182329';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(-yaw);
  ctx.scale(1.75,1.75);
  ctx.translate(-player.x,player.y);
  ctx.drawImage(map,-800,-1100);
  for(const {at} of places){
    if(!at)continue;
    ctx.beginPath();
    ctx.arc(at[0],-at[1],5,0,2*Math.PI);
    ctx.fillStyle='#ffcd46';
    ctx.fill();
    ctx.lineWidth=2.5;
    ctx.strokeStyle='#141719';
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(heading-yaw);
  ctx.beginPath();
  ctx.moveTo(0,-21);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();
  ctx.lineJoin='round';
  ctx.lineWidth=6;
  ctx.strokeStyle='#13171c';
  ctx.stroke();
  ctx.fillStyle='white';
  ctx.fill();
  ctx.restore();
  const x=cx-Math.sin(yaw)*(cx-25),y=canvas.height/2-Math.cos(yaw)*(canvas.height/2-24);
  ctx.beginPath();
  ctx.arc(x,y,17,0,Math.PI*2);
  ctx.fillStyle='#141719';
  ctx.fill();
  ctx.fillStyle='#fff';
  ctx.font='bold 22px Arial';
  ctx.textAlign='center';
  ctx.fillText('N',x,y+8);
}
