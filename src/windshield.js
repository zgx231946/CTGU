import * as T from 'three';
import { workshop, ink, alloy, gold } from './coachwork.js';

// Repaint the same pane only when the rain starts or stops.
// Leave the central sightline clear. The pane moves with the frame when looking around.
function glazing(canvas,spec,rain){
  const c=canvas.getContext('2d'),tint=c.createLinearGradient(0,0,0,512);
  c.clearRect(0,0,1024,512);
  tint.addColorStop(0,spec.boat?'#52cadd88':'#104669a3');
  tint.addColorStop(.28,'#75c7db26');
  tint.addColorStop(.72,'#b7edff0c');
  tint.addColorStop(1,'#82c7dd54');
  c.fillStyle=tint;
  c.fillRect(0,0,1024,512);
  for(const [x,w] of [[205,60],[278,10],[874,118],[1007,16]]){
    const shine=c.createLinearGradient(x,0,x+w,0);
    shine.addColorStop(0,'#ebfcff04');
    shine.addColorStop(1,'#ebfcff30');
    c.save();
    c.transform(1,0,-.53,1,0,0);
    c.fillStyle=shine;
    c.fillRect(x,0,w,512);
    c.restore();
  }
  if(rain)for(let i=0;i<350;i++){
    const x=(i*379)%1024,y=(i*i*13+i*247)%509;
    if(Math.abs(x-512)<350&&y>112&&y<455)continue;
    const r=1.1+1.4*Math.sin(i*24)**2;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle='#18394940';
    c.fill();
    c.beginPath();
    c.arc(x,y,r,-2.9,-.6);
    c.strokeStyle='#ffffffa1';
    c.stroke();
  }
  if(spec.name==='赛车'){
    c.fillStyle='#101822f5';
    c.fillRect(0,0,1024,63);
    c.fillStyle='#e9323b';
    c.fillRect(0,60,1024,4);
    c.fillStyle='#ffffff';
    c.textAlign='center';
    c.font='italic 900 22px Arial';
    c.fillText('CTGU   RACING     //     07',512,51);
  }
  if(spec.name==='汽车'||spec.name==='赛车'){
    c.strokeStyle='#161c25';
    c.lineCap='round';
    for(const x of spec.name==='汽车'?[259,762]:[512]){
      c.beginPath();
      c.moveTo(x+165,510);
      c.lineTo(x,479);
      c.lineWidth=9;
      c.stroke();
      c.beginPath();
      c.moveTo(x-182,465);
      c.lineTo(x+160,493);
      c.lineWidth=6;
      c.stroke();
    }
  }
}

export function windshield(group,spec){
  const {air,boat}=spec,tank=spec.name==='坦克';
  const {trim,part}=workshop(group);
  const upper=[],lower=[],points=[],uv=[],indices=[];
  // Sample both rails together so even a curved canopy seals against its frame.
  for(let i=0;i<=32;i++){
    const t=i/16-1,bend=t*t;
    const top=air?[.72*t,.4-.52*bend,-.71+.16*bend]:
      boat?[1.03*t,.196-.051*bend,-1.06+.39*bend]:
      tank?[.79*t,.29,-.76]:[.69*t,.35,-.55+.11*bend];
    const bottom=air?[.72*t,-.235,-1.08+.53*bend]:
      boat?[1.04*t,-.262,-1.31+.43*bend]:
      tank?[.79*t,-.172,-.76]:[.89*t,-.243,-1.06+.13*bend];
    upper.push(top);
    lower.push(bottom);
    points.push(...bottom,...top);
    uv.push(i/32,0,i/32,1);
    const j=i*2;
    if(i)indices.push(j-2,j,j-1,j-1,j,j+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=512;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const pane=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  group.add(new T.Mesh(geo,pane));
  trim(ink,boat?.015:air?.029:.038,upper);
  trim(ink,.019,lower);
  if(air||boat)trim(air?gold:alloy,air?.013:.009,upper.map(([x,y,z])=>[x,y,z+(air?.026:.014)]));
  for(const i of [0,32]){
    trim(boat?alloy:ink,boat?.018:.052,[lower[i],upper[i]]);
  }
  if(!air&&!boat&&!tank)part(ink,0,.401,.04,1.55,.102,1.21);
  let wet;
  return rain=>{
    if(wet===rain)return;
    wet=rain;
    glazing(canvas,spec,rain);
    map.needsUpdate=true;
  };
}
