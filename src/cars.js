import * as T from 'three';
import { lite } from './quality.js';
import { runningLights } from './street.js';
import { workshop, shell, combine, ink, glass, alloy, rubber, led, tail, red, steel, gold, ball, wheel, box } from './coachwork.js';

const tyre=new T.TorusGeometry(.286,.074,lite?6:14,lite?18:44).rotateY(Math.PI/2);
const bead=new T.TorusGeometry(.236,.012,lite?4:6,lite?18:40).rotateY(Math.PI/2);
const tread=new T.TorusGeometry(.349,.009,5,42).rotateY(Math.PI/2);
function roadWheel(root,part,s,y,race){
  const pivot=new T.Group(),rim=new T.Group();
  pivot.position.set(s*.925,y,.36);
  root.add(pivot);
  pivot.add(rim);
  part(rubber,0,0,0,.214,.699,.699,wheel,pivot);
  for(const x of [-.079,.079])part(rubber,x,0,0,1,1,1,tyre,pivot);
  if(!lite)for(const x of [-.04,0,.04])part(0x25272c,x,0,0,1,1,1,tread,pivot);
  part(ink,s*.117,0,0,.028,.504,.504,wheel,pivot);
  part(steel,s*.134,0,0,.015,.399,.399,wheel,pivot);
  part(red,s*.149,.145,.014,.022,.067,.194,box,pivot);
  part(alloy,s*.155,0,0,1,1,1,bead,rim);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    part(race?0x6d767c:alloy,s*.161,Math.cos(a)*.132,Math.sin(a)*.132,
      .03,.206,race?.025:.042,box,rim).rotation.x=a+.19;
    if(lite)continue;
    part(ink,s*.145,.17*Math.cos(a),.17*Math.sin(a),.01,.018,.018,wheel,rim);
    if(i%2===0)part(alloy,s*.188,.042*Math.cos(a),.042*Math.sin(a),.014,.015,.015,wheel,rim);
  }
  part(steel,s*.174,0,0,.028,.137,.137,wheel,rim);
  part(race?gold:ink,s*.19,0,0,.018,.054,.054,wheel,rim);
  combine(pivot);combine(rim);
  return {pivot,rim,front:y>0};
}

export function car(root,race){
  const {part,soft,trim,badge}=workshop(root),wheels=[];
  const color=race?red:0x1164a3,top=race?1.24:1.5;
  const rear=race?-1.99:-2.21,front=race?2.16:2.24;
  runningLights(part,front,rear);
  const belt=race?.845:.954;
  function panel(paint,stations){
    part(paint,0,0,0,1,1,1,shell(stations));
  }
  panel(color,[
    [rear,.876,.24,belt-.07,.75],[rear+.19,.986,.19,belt+.025,.84],
    [-1.36,1,.19,belt+.04,.84],[-.32,.962,.18,belt,.81],
    [.72,.968,.18,belt-.017,.82],[1.34,1,.19,belt-.048,.83],
    [front-.17,.946,.205,belt-.17,.75],[front,.813,.24,belt-.24,.72]
  ]);
  panel(glass,[
    [-1.66,.74,belt-.045,belt+.03,.64],[-.77,.875,belt-.028,top-.055,.65],
    [-.46,.883,belt-.04,top,.686],[.19,.875,belt-.04,top-.028,.666],
    [1.09,.83,belt-.08,belt-.012,.72]
  ]);
  soft(race?ink:color,0,-.256,top-.009,1.34,race?.94:1.09,.074,.036);
  soft(ink,0,0,.18,1.85,4.06,.108);
  soft(ink,0,front-.08,.19,1.87,.37,.088);
  soft(ink,0,front+.007,.404,1.07,.067,.254,.032);
  for(let j=0;j<5;j++)part(steel,0,front+.044,.326+j*.04,.94,.018,.012);
  soft(alloy,0,front+.067,.475,.14,.03,.041);
  soft(ink,0,rear-.005,.596,1.789,.089,.227);
  soft(ink,0,rear-.015,.277,1.74,.15,.184);
  badge(race?'CTGU  07':'CTGU  25',0,rear-.071,.465,.513);
  soft(alloy,0,rear-.063,.651,.144,.02,.033);
  for(let i=-3;i<=3;i++)part(steel,i*.127,rear-.062,.196,.029,.257,.135).rotation.x=.22;
  if(race){
    soft(ink,0,-1.884,1.072,2.08,.265,.053,.023).rotation.x=-.12;
    for(let i=-2;i<=2;i++)part(ink,i*.136,-1.74,.868,.08,.19,.024);
  }else{
    soft(color,0,rear+.024,.918,1.67,.14,.042);
    soft(tail,0,rear-.063,.577,1.39,.015,.022);
  }
  for(const s of [-1,1]){
    // Side glass, A and C pillars and the thin polished waist line.
    const line=(paint,r,pts)=>trim(paint,r,pts.map(([x,y,z])=>[s*x,y,z]));
    line(color,.046,[[.772,-1.61,belt+.02],[.749,-.78,top-.076],[.648,-.56,top]]);
    line(color,.039,[[.65,.159,top-.014],[.732,.545,top-.168],[.831,1.08,belt-.025]]);
    line(ink,.035,[[.887,-.235,belt],[.838,-.235,belt+.22],[.68,-.235,top]]);
    line(race?ink:alloy,.014,[[.754,-1.53,belt+.048],[.881,-.61,belt+.037],[.889,.25,belt+.022],[.842,1.06,belt-.018]]);
    line(ink,.013,[[.953,-.76,belt-.099],[.968,-.69,.51],[.946,-.63,.29],[.947,.67,.29],[.977,.801,.64]]);
    soft(ink,s*.949,.003,.207,.139,2.05,.109);
    soft(color,s*.995,.007,.259,.058,1.88,.055);
    soft(alloy,s*.965,-.53,belt-.132,.03,.174,.034);
    trim(ink,.026,[[s*.85,.67,belt],[s*1.068,.596,belt+.077]]);
    soft(color,s*1.077,.58,belt+.093,.228,.145,.123,.054);
    soft(alloy,s*1.078,.507,belt+.093,.184,.018,.081);
    soft(led,s*1.09,.652,belt+.085,.148,.015,.016);
    const z=belt-.278;
    soft(ink,s*.677,front-.063,z,.481,.193,.122).rotation.z=-s*.24;
    for(let j=0;j<2;j++)part(led,s*(.612+j*.134),front+.021,z,.094,.045,.074,ball);
    line(led,.016,[[.481,front+.06,z+.051],[.76,front+.025,z+.053],[.883,front-.049,z+.064]]);
    soft(ink,s*.722,front+.015,.345,.296,.054,.132);
    for(let i=0;i<3;i++)part(steel,s*.722,front+.045,.306+i*.036,.251,.012,.011);
    for(const y of [-1.326,1.348]){
      wheels.push(roadWheel(root,part,s,y,race));
      const arch=[];
      for(let i=0;i<=12;i++){
        const a=i*Math.PI/12;
        arch.push([1.003,y+.389*Math.cos(a),.35+.394*Math.sin(a)]);
      }
      line(ink,.03,arch);
      line(color,.023,arch.map(([x,y,z])=>[x+.013,y,z+.025]));
    }
    // Lamp signatures wrap around the rear corners.
    line(tail,.024,[[.284,rear-.057,.664],[.77,rear-.058,.664],[.899,rear-.018,.65],[.93,rear+.036,.61]]);
    line(tail,.014,[[.391,rear-.059,.595],[.767,rear-.059,.593],[.853,rear-.034,.636]]);
    soft(tail,s*.773,rear-.047,.403,.196,.019,.034);
    for(const x of race?[.561,.726]:[.68]){
      part(alloy,s*x,rear-.113,.286,.188,.139,.139,wheel).rotation.z=Math.PI/2;
      part(rubber,s*x,rear-.125,.286,.184,.108,.108,wheel).rotation.z=Math.PI/2;
    }
    if(race){
      part(ink,s*.591,-1.817,.961,.053,.112,.252).rotation.x=.37;
      soft(ink,s*1.014,-1.881,1.071,.042,.37,.136);
      soft(ink,s*.452,1.452,.772,.196,.55,.044).rotation.x=-.152;
      for(let i=0;i<4;i++)part(steel,s*.451,1.27+i*.09,.812-i*.013,.18,.018,.023);
      soft(ink,s*.966,-.763,.537,.06,.347,.21).rotation.x=-.33;
      part(gold,s*.991,.08,.234,.033,1.505,.014);
    }
  }
  return (distance,steer)=>{
    for(const {pivot,rim,front} of wheels){
      rim.rotation.x-=distance/.36;
      if(front)pivot.rotation.z=-steer*.28;
    }
  };
}
