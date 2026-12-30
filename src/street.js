import * as T from 'three';
import { workshop, combine } from './coachwork.js';

function paint(width,height,draw){
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

const falloff=paint(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');
  g.addColorStop(.14,'#ffffff9c');
  g.addColorStop(.44,'#ffffff36');
  g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,128,128);
});
export function glow(color,opacity){
  return new T.MeshBasicMaterial({map:falloff,color,opacity,transparent:true,forceSinglePass:true,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
}
const plane=new T.PlaneGeometry();
const tail=glow(0xff192b,.79),beam=glow(0xffe1ad,.87);
const reflection=glow(0xff192b,.55),headlights=glow(0xffda98,.49);

// These planes are batched with the rest of the car, including NPC instances.
export function runningLights(part,front,rear){
  for(const side of [-1,1]){
    part(tail,side*.61,rear-.108,.65,1.37,.64,1,plane).rotation.x=Math.PI/2;
    part(beam,side*.62,front+.125,.59,1.5,.8,1,plane).rotation.x=Math.PI/2;
    part(reflection,side*.61,rear-.78,.018,.83,3.1,1,plane);
    part(headlights,side*.62,front+2.52,.018,3.3,8.2,1,plane);
  }
}

function sign(chinese,english){
  const map=paint(512,196,ctx=>{
    ctx.fillStyle='#05645e';
    ctx.fillRect(0,0,512,196);
    ctx.strokeStyle=ctx.fillStyle='#fff9e7';
    ctx.lineWidth=6;
    ctx.strokeRect(7,7,498,182);
    ctx.font='bold 79px Microsoft YaHei';
    ctx.fillText(chinese,32,102,330);
    ctx.font='bold 35px Arial';
    ctx.fillText(english,37,155,320);
    ctx.lineWidth=14;
    ctx.beginPath();
    ctx.moveTo(378,98);ctx.lineTo(468,98);
    ctx.moveTo(428,57);ctx.lineTo(468,98);ctx.lineTo(428,139);
    ctx.stroke();
  });
  return new T.MeshBasicMaterial({map});
}

export function boulevard(scene,items){
  const root=new T.Group(),{part}=workshop(root);
  const warm=new T.Color(0xfff6cc);
  const lamp=new T.MeshBasicMaterial({color:0xfff6cc});
  const halo=glow(0xffb053,.93),pool=glow(0xffb466,.42);
  const backing=new T.MeshLambertMaterial({color:0x293945});
  const stripe=new T.MeshLambertMaterial({color:0xfff5da});
  const destinations=new Map([
    [-81,sign('行政楼','ADMINISTRATION')],[-9,sign('计算机楼','COMPUTER SCIENCE')],
    [111,sign('图书馆','LIBRARY')],[231,sign('体育馆','GYMNASIUM')]
  ]);
  // The lamp arms are 2.4 m white boxes above the east pavement.
  for(const {name,coords:p} of items){
    if(name!=='白石')continue;
    for(let i=0;i+23<p.length;i+=3){
      if(p[i+2]!==8000||p[i+14]!==8190||p[i+3]-p[i]!==2400)continue;
      const x=p[i]/1000,y=(p[i+1]+p[i+10])/2000;
      part(lamp,x+.38,y,7.97,.92,.38,.13);
      part(halo,x+.36,y,7.91,5,4,1,plane).rotation.x=Math.PI/2;
      part(pool,x-.88,y,.334,7,12,1,plane);
      if(destinations.has(y)){
        part(backing,x+.55,y-.17,4.72,3.55,.14,1.37);
        part(destinations.get(y),x+.55,y-.25,4.72,3.5,1.34,1,plane).rotation.x=Math.PI/2;
      }
      i+=21;
    }
  }
  // Mark the pedestrian link between the stadium side and the library bridge.
  for(const edge of [-315.4,-305.1]){
    for(let i=0;i<10;i++)part(stripe,edge+.46+i*.89,125,.334,.46,3.9,.008);
    part(stripe,edge+4.5,edge< -310?128.5:121.5,.334,8.6,.28,.008);
  }
  combine(root);
  scene.add(root);
  return (strength,wet)=>{
    lamp.color.setHex(0x84888b).lerp(warm,strength);
    halo.opacity=.93*strength;
    pool.opacity=strength*(.33+.18*wet);
    beam.opacity=.13+.74*strength;
    tail.opacity=.32+.47*strength;
    headlights.opacity=.49*strength;
    reflection.opacity=(.08+.47*wet)*(.22+.78*strength);
  };
}
