import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadScene } from './scene.js';
import { drawRadar } from './radar.js';
import { fleet, vehicle } from './rides.js';
import { cockpit } from './cockpit.js';
import { launchers } from './launchers.js';
import { lite } from './quality.js';
import { sunlight } from './dusk.js';
import { environment } from './environment.js';

import { character, names } from './characters.js';

const $ = id => document.getElementById(id);
const icons={
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon:'M20.8 14.4A9 9 0 0 1 9.6 3.2a9 9 0 1 0 11.2 11.2Z',
  cloud:'M7 19a5 5 0 0 1-1-9.9A6.4 6.4 0 0 1 18.5 11a4 4 0 1 1-.5 8Z',
  rain:'M5 14a4 4 0 0 1 1-7.8A6.4 6.4 0 0 1 18 8a3.4 3.4 0 0 1 1 6M9 14l-2 5m7-5-3 8m7-5-1 3',
  snow:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4.7-.5L6 5M18 19l-1.7-4.5L21 14M6 19l1.7-4.5L3 14M18 5l-1.7 4.5L21 10',
  check:'M5 12l4 4L19 6',pause:'M8 5v14M16 5v14',
  car:'M3 16V9l3-5h12l3 5v7H3ZM3 10h18M6 13h2m8 0h2M5 16v3h2v-3m10 0v3h2v-3',
  burst:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 11v2',
  play:'M6 4l13 8-13 8z',skip:'M4 5l11 7-11 7zM19 5v14',
  walk:'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0ZM5 13l2-4 5-2 4 5 4 1M12 7l-2 7-5 7m5-7 5 2 2 6',
  eye:'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  door:'M3 21h18M5 21V4l10-2v19M15 5h4v16m-7-9v1',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  tag:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.3 9a2.8 2.8 0 1 1 4.5 2.3c-1.1.8-1.8 1.1-1.8 2.5M12 17h.01',
  focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m13-3a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M5 19 19 5',
  arrow:'M4 12h16m-6-6 6 6-6 6',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  up:'M5 14l7-7 7 7',
  library:'M3 5q4-2 9 1 5-3 9-1v14q-5-2-9 1-5-3-9-1zM12 6v14',
  block:'M3 21h18M5 21V4h10v17m0-12h4v12M9 8h2m-2 4h2m-2 4h2',
  water:'M2 8q2 2 5 0t5 0 5 0 5 0M2 13q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0',
  sport:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2v20M5 5q8 7 0 14M19 5q-8 7 0 14',
  home:'M3 10l9-7 9 7M5 9v12h14V9m-9 12v-8h4v8'
};
const svg=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));

// Arrival coordinates are [ground X, ground Y, heading, approximate floor height].
const places=[
  {name:'图书馆',icon:'library',arrival:[-166,125,1.57,.26],at:[-114,125,26],target:[-151,124,5],eye:[-390,24,178],desc:'沿求索广场拾级而上，穿过玻璃门厅，探索二楼阅览空间。'},
  {name:'求索溪',icon:'water',arrival:[-267,125,.23,.97],at:[-267,127,2],target:[-264,120,1.5],eye:[-325,31,58],desc:'沿溪而行，欣赏石桥、春花与两岸相连的校园步道。'},
  {name:'文科楼群',icon:'block',arrival:[126,125,1.57,.67],at:[146,125,6],target:[146,125,5],eye:[-8,41,153],desc:'从弧形连廊望向中心广场，八条步道串起两侧教学楼。'},
  {name:'中心体育场',icon:'sport',arrival:[-379,220,0,.34],at:[-379,241,4],target:[-382,241,3],eye:[-553,135,191],desc:'俯瞰椭圆形跑道、足球场和大学路旁的运动场地。'},
  {name:'水电楼',icon:'block',arrival:[-483,433,0,.19],at:[-483,455,53],target:[-483,455,18],eye:[-423,301,77],desc:'圆形塔冠位于主楼中央，两翼沿教学区向东西展开。'},
  {name:'全校鸟瞰',icon:'map',target:[-127,-98,0],eye:[-2387,442,2110],desc:'查看主校区全貌，点击地图上的地标前往各处。'},
  {name:'计算机楼',icon:'block',arrival:[-239,5,1.57,0],at:[-185,5,27],target:[-185,5,9],eye:[-307,-52,95],desc:'从求索溪畔望向教学楼，桥面与校园道路在这里相接。'},
  {name:'大学生体育馆',icon:'sport',arrival:[-209,241,1.57,.25],at:[-156,241,23],target:[-155,241,8],eye:[-270,184,81],desc:'沿图书馆北侧步道，近看体育馆的折板山墙。'},
  {name:'南校门',icon:'block',arrival:[-329,-395,0,.32],at:[-324,-366,9],target:[-324,-366,4],eye:[-359,-446,31],desc:'沿大学路进入主校区。校门外观为原沙盘示意。'},
  {name:'行政楼',icon:'block',arrival:[-236,-63,1.57,.18],at:[-191,-63,23],target:[-191,-63,8],eye:[-294,-92,84],desc:'位于计算机楼以南，沿溪分布的教学办公建筑之一。'},
  {name:'东苑体育场',icon:'sport',arrival:[336,172,0,.45],at:[336,172,3],target:[336,172,3],eye:[170,66,188],desc:'位于文科楼群东侧，跑道东面是成片的室外球场。'},
  {name:'沁苑体育场',icon:'sport',arrival:[-198,-516,0,.45],at:[-198,-516,3],target:[-198,-516,3],eye:[-373,-622,191],desc:'从主校区南部俯瞰运动场与周边宿舍。'},
  {name:'南苑',icon:'block',arrival:[-420,-882,0,.22],at:[-420,-861,23],target:[-420,-861,7],eye:[-535,-919,94],desc:'从校园南端回望学生生活区。'},
  {name:'智慧电力中心',icon:'block',arrival:[-378,620,0,.23],at:[-378,666,39],target:[-378,666,14],eye:[-477,570,82],desc:'从北侧教学区近看智慧电力中心。'},
  {name:'生材楼',icon:'block',arrival:[13,-285,1.57,0],at:[74,-285,23],target:[74,-285,6],eye:[-132,-368,157],desc:'生物制药与材料化工教学实验中心楼。'}
];
const rooms=[
  {name:'玻璃门厅',arrival:[0,-12.05,0],desc:'穿过玻璃门，前方就是二楼阅览区。'},
  {name:'阅览区',arrival:[-5.85,-9.1,-.99],desc:'红木长桌与分隔书板围合出安静的自习座位。'},
  {name:'开架书区',arrival:[2.12,-4.7,1.04],desc:'沿书架之间的过道行走，近看开放书架和分区标识。'},
  {name:'窗边座位',arrival:[-10.38,7.27,2.19],desc:'从采光窗一侧回望阅览区和中央通道。'}
];
const view=$('view');
const camera=new T.PerspectiveCamera(36,1,.8,6000);
camera.layers.enable(1);
const frustum=new T.Frustum(),projection=new T.Matrix4();
camera.up.set(0,0,1);
const controls=new OrbitControls(camera,view);
controls.screenSpacePanning=false;
controls.minPolarAngle=.09;
controls.maxPolarAngle=1.475;
controls.rotateSpeed=.67;
controls.minDistance=24;
controls.maxDistance=5100;
const keys=new Set();
const touch=matchMedia('(pointer: coarse)');
const joystick=$('joystick'),stick=$('stick');
const axes=new T.Vector2();
let stickDrag=null;
let renderer, campus, room, climate, indoors=false, walking=false, index=0, stop=0, yaw=0, pitch=0;
let flying=null, drag=null, dirty=true, shadowCenter=null, showTags=true;
let byWater=false,waterFrame=0;
const player=new T.Vector3(), models=[];
let selected=0, first=false, heading=0, phase=0, intro=null, action=null;
let outdoors=null, sprint=0;
const vehicles=[];
let ride=null, speed=0, returnPoint=null, weapon=0, effects, pendingRide, pendingWeapon;
let steering=0;
const chasePitch=-.19;
const roadPitch=-.115;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const vec=a=>new T.Vector3(...a);
const current=()=>indoors?rooms[stop]:places[index];
const clamp=T.MathUtils.clamp;
const markers=places.map((p,i)=>{
  if(!p.at) return null;
  const b=document.createElement('button');
  b.innerHTML=`<i>${svg(p.icon)}</i>${p.name}`;
  b.onclick=()=>visit(i);
  $('markers').append(b);
  return b;
});

function layoutMarkers(distance) {
  $('markers').hidden=walking||!!intro||!showTags;
  if(walking||intro||!showTags)return;
  const occupied=[];
  const order=[index,...places.map((_,i)=>i).filter(i=>i!==index)];
  for(const i of order){
    const b=markers[i];
    if(!b)continue;
    const p=vec(places[i].at), projected=p.clone().project(camera);
    const x=(1+projected.x)*innerWidth/2,y=(1-projected.y)*innerHeight/2-24;
    const w=places[i].name.length*15+53;
    const near=p.distanceTo(controls.target)<Math.max(170,distance*1.25);
    const top=innerWidth<=660?162:116;
    b.hidden=projected.z>1||projected.z< -1||!near||x<w/2+9||x>innerWidth-w/2-9||
      y<top||y>innerHeight-108||(x<268&&y>innerHeight-222)||
      (x>innerWidth-120&&Math.abs(y-innerHeight*.5)<135)||
      occupied.some(q=>Math.abs(q.x-x)<(q.w+w)/2+12&&Math.abs(q.y-y)<71);
    if (!b.hidden) {
      b.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;
      occupied.push({x,y,w});
    }
  }
}

function resetStick(){
  stickDrag=null;
  axes.set(0,0);
  stick.style.transform='';
}

function resetInput(){
  resetStick();
  keys.clear();
  drag=null;
  for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('down');
  speed=0;
  steering=0;
  if(ride?.spec.bike)ride.animate(0,0,0);
}

function display() {
  document.body.classList.toggle('riding',!!ride);
  document.body.classList.toggle('cockpit',!!ride&&first);
  document.body.classList.toggle('airborne',!!ride?.spec.air);
  document.body.classList.toggle('armed',walking&&!indoors&&!!weapon);
  $('garage').querySelector('span').textContent=ride?.spec.name||'载具与武器';
  $('fire').querySelector('span').textContent=effects.weapons[weapon].name;
  $('exitRide').textContent=ride?.spec.air?'结束飞行':ride?.spec.boat?'上岸':'下车';
  document.body.classList.toggle('inside',indoors);
  document.body.classList.toggle('walking',walking);
  $('exterior').classList.toggle('selected',!walking);
  $('explore').classList.toggle('selected',walking&&!indoors);
  $('interior').classList.toggle('selected',indoors);
  $('name').textContent=current().name;
  $('area').textContent='宜昌 · 主校区';
  $('desc').textContent=current().desc;
  $('go').querySelector('span').textContent=index===5?'前往图书馆':'在这里漫游';
  $('go').firstElementChild.innerHTML=svg(index===5?'library':'walk');
  $('pov').querySelector('span').textContent=first?'第一人称':'第三人称';
  $('pov').title=touch.matches?'切换视角':'切换视角 (V)';
  markers.forEach((b,i)=>b?.classList.toggle('selected',index===i));
  const active=$('tour').children[indoors?stop:index];
  for(const b of $('tour').children)b.classList.toggle('selected',b===active);
  active?.scrollIntoView({block:'nearest',inline:'nearest'});
  dirty=true;
}

function tour(){
  $('tour').replaceChildren();
  const list=indoors?rooms:places.slice(0,6);
  list.forEach((place,i)=>{
    const button=document.createElement('button');
    button.innerHTML=`<img alt="" loading="lazy" src="views/${indoors?'in':'out'}${i}.webp"><span>${place.name}</span>`;
    button.onclick=()=>indoors?enter(i):visit(i);
    $('tour').append(button);
  });
}

function placeModel(){
  const {root,shadows,pose}=models[selected];
  root.removeFromParent();
  shadows.removeFromParent();
  if(!walking||ride)return;
  (indoors?room:campus).add(root);
  if(!indoors&&!lite)campus.add(shadows);
  pose(0,false);
}

function visit(i,instant=false) {
  leaveRide();
  effects.clear();
  if(walking||!$('tour').children.length){
    if(walking&&!indoors)outdoors=snapshot();
    walking=indoors=false;
    resetInput();
    tour();
    instant=true;
  }
  index=i;
  controls.enabled=true;
  placeModel();
  setLens(36,.8,6500);
  const place=places[i],target=vec(place.target);
  const scale=clamp((i===5 ? .99 : .78)/camera.aspect,1,2.25);
  const offset=vec(place.eye).sub(target).multiplyScalar(scale);
  if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){
    flying=null;
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    controls.update();
  } else {
    flying={start:performance.now(),from:controls.target.clone(),a:camera.position.clone().sub(controls.target),
      target,offset,duration:clamp(controls.target.distanceTo(target)*.64+520,540,1100)};
  }
  display();
}

function setLens(fov,near,far){
  if(lite&&walking&&!indoors)far=ride?.spec.air?440:152;
  Object.assign(camera,{fov,near,far});
  camera.updateProjectionMatrix();
}

function snapshot(){
  return {p:player.clone(),yaw,pitch,heading,index,stop,indoors,walking};
}

function walk(inside,i,state=null){
  leaveRide();
  effects.clear();
  if(walking&&!indoors&&inside)outdoors=snapshot();
  resetInput();
  flying=null;
  controls.enabled=false;
  if(!walking||inside!==indoors){
    indoors=inside;
    tour();
  }
  walking=true;
  sprint=phase=0;
  if(inside)stop=i;
  else index=i;
  if(state){
    player.copy(state.p);
    ({yaw,pitch,heading,index,stop}=state);
  } else {
    const [x,y,angle,z]=current().arrival;
    player.set(x,y,inside ? 0 : campus.userData.terrain.height(x,y,z)??z);
    yaw=angle;
    heading=yaw;
    pitch=first?0:chasePitch;
  }
  placeModel();
  setLens(walkFov(),indoors ? .034 : .07,indoors?75:400);
  display();
}
function enter(i=0){walk(true,i)}
function resumeOutside(){
  walk(false,outdoors?.index??0,outdoors);
}
function togglePOV(){
  first=!first;
  if(ride){
    yaw=heading;
    pitch=first?0:ridePitch(ride.spec);
  }else pitch=clamp(pitch+(first ? -chasePitch : chasePitch),-.85,.85);
  setLens(walkFov(),camera.near,camera.far);
  display();
}

function getVehicle(i){
  return vehicles[i]??=vehicle(fleet[i]);
}

function setupGarage(){
  $('restore').onclick=()=>{
    effects.clear();
    campus.userData.damage.reset();
    $('restore').hidden=true;
    shadowCenter=null;
    walk(false,index);
  };
  [null,...fleet].forEach((spec,i)=>{
    const b=document.createElement('button');
    b.innerHTML=`<img alt="" loading="lazy" src="views/${spec?'ride'+i:'avatar0'}.webp"><span>${spec?.name??'步行'}</span>`;
    b.onclick=()=>{pendingRide=i;highlight()};
    $('fleet').append(b);
  });
  for(const [i,{name}] of effects.weapons.entries()){
    const b=document.createElement('button');
    b.innerHTML=(i?`<img alt="" loading="lazy" src="views/weapon${i}.webp">`:svg('close'))+`<span>${name}</span>`;
    b.onclick=()=>{pendingWeapon=i;highlight()};
    $('weapons').append(b);
  }
  $('garage').onclick=openGarage;
  $('exitRide').onclick=leaveRide;
  $('fire').onpointerdown=e=>{
    $('fire').setPointerCapture(e.pointerId);
    effects.fire(camera,weapon);
    keys.add('Space');
  };
  $('fire').onlostpointercapture=()=>keys.delete('Space');
  $('apply').onclick=()=>{
    $('equipment').close();
    effects.clear();
    const equip=!weapon&&pendingWeapon;
    weapon=pendingWeapon;
    const next=pendingRide?getVehicle(pendingRide-1):null;
    if(!next)leaveRide();
    else if(ride!==next)board(next);
    if(equip&&!ride)pitch=0;
    display();
  };
}

function highlight(){
  for(const [id,value] of [['fleet',pendingRide],['weapons',pendingWeapon]]){
    [...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===value));
  }
  const spec=fleet[pendingRide-1];
  let hint;
  if(!spec)hint=touch.matches?'轻推摇杆慢走，推到底快跑，滑动画面环顾。':'WASD 移动，拖动环顾。';
  else if(spec.air)hint=touch.matches?'摇杆控制飞行，按住“升”或“降”调整高度。':'从上空起飞，按 R / F 升降。';
  else if(spec.boat)hint=touch.matches?'摇杆控制游艇，靠近桥梁请掉头。':'从求索溪出发，靠近桥梁请掉头。';
  else hint=touch.matches?'上下推摇杆前进或倒退，左右推转向。':'大学路出发，W/S 加减速，A/D 转向。';
  if(pendingWeapon){
    hint+=` ${effects.weapons[pendingWeapon].hint}。`;
    hint+=touch.matches?'滑动瞄准，点按发射。':'拖动瞄准，空格或点按发射。';
  }
  $('hint').textContent=hint;
}

function openGarage(){
  pendingRide=vehicles.indexOf(ride)+1;
  pendingWeapon=weapon;
  $('fleet').querySelector('img').src=$('portrait').src;
  highlight();
  showDialog('equipment');
}

function ridePitch({air,boat,bike}){
  return air?-.42:boat?-.26:bike?-.17:roadPitch;
}

function board(next){
  resetInput();
  if(!ride)returnPoint=snapshot();
  ride?.root.removeFromParent();
  ride=next;
  if(ride.spec.bike)ride.animate(0,0,0);
  placeModel();
  campus.add(ride.root);
  const {air,boat}=ride.spec;
  if(air)player.set(-304,-160,98);
  else if(boat)player.set(-266,154,.132);
  else player.copy(campus.userData.traffic.startPoint());
  heading=yaw=air?0:boat?.13:.034;
  pitch=ridePitch(ride.spec);
  first=false;
  setLens(walkFov(),.07,air?760:400);
  display();
}

function leaveRide(){
  if(!ride)return;
  resetInput();
  const {air,boat}=ride.spec;
  ride.root.removeFromParent();
  ride=null;
  if(air||boat){
    player.copy(returnPoint.p);
    ({yaw,heading,pitch}=returnPoint);
  }else pitch=chasePitch;
  first=false;
  placeModel();
  setLens(walkFov(),.07,400);
  display();
}

function drive(dt,throttle,steer){
  const {air,boat,bike,turn,speed:max}=ride.spec;
  if(!air&&!boat&&!throttle&&!steer&&!speed&&!steering)return;
  steering=T.MathUtils.damp(steering,steer,12,dt);
  if(Math.abs(steering)<.001)steering=0;
  const terrain=campus.userData.terrain;
  const delta=steer*turn*dt;
  heading+=delta;
  yaw+=delta;
  speed=T.MathUtils.damp(speed,throttle*max*(throttle<0?.42:1),throttle?2.8:4,dt);
  if(Math.abs(speed)<.025)speed=0;
  const x=Math.sin(heading),y=Math.cos(heading);
  if(air){
    player.x=clamp(player.x+dt*speed*x,-670,780);
    player.y=clamp(player.y+dt*speed*y,-990,830);
    player.z=clamp(player.z+dt*24*(keys.has('KeyR')-keys.has('KeyF')),72,240);
  }else if(speed){
    const clearance=boat?2.65:bike?1:1.85,halfWidth=bike?.37:1;
    const count=Math.ceil(Math.abs(speed*dt)/.3),step=speed*dt/count;
    const probe=new T.Vector3(),down=new T.Vector3(0,0,-1);
    const direction=new T.Vector3(x,y,0).multiplyScalar(Math.sign(step));
    for(let i=0;i<count;i++){
      const reach=step+Math.sign(step)*clearance;
      const cx=player.x+x*reach,cy=player.y+y*reach;
      let blocked=!boat&&campus.userData.traffic.blocked(cx,cy,halfWidth+.08);
      if(blocked){speed=0;break}
      for(const side of [-halfWidth,0,halfWidth]){
        probe.set(cx+y*side,cy-x*side,boat?2.5:player.z+1);
        if(boat)blocked=!terrain.trace(probe,down,3).water;
        else{
          blocked=terrain.height(probe.x,probe.y,player.z)===null;
          probe.set(player.x+y*side,player.y-x*side,player.z+.85);
          blocked||=terrain.trace(probe,direction,Math.abs(reach)).distance<Math.abs(reach);
        }
        if(blocked)break;
      }
      if(blocked||(!boat&&!terrain.step(player,x*step,y*step,clearance))){speed=0;break;}
      if(boat){player.x+=x*step;player.y+=y*step;}
    }
  }
  ride.animate(dt,speed,bike?steering:steer,last/1000);
  dirty=true;
}

function move(dt) {
  const held=(k,arrow)=>+(keys.has('Key'+k)||keys.has('Arrow'+arrow));
  const push=axes.length();
  const forward=push?axes.y:held('W','Up')-held('S','Down');
  const right=push?axes.x:held('D','Right')-held('A','Left');
  if(ride){
    drive(dt,forward,right);
    return;
  }
  const model=models[selected];
  const walkSpeed=indoors?2.65:4.9,runSpeed=10;
  const running=!indoors&&(keys.has('ShiftLeft')||keys.has('ShiftRight'));
  const speed=push?push*(indoors?walkSpeed:runSpeed):running?runSpeed:walkSpeed;
  const runFraction=clamp((speed-walkSpeed)/(runSpeed-walkSpeed),0,1);
  const target=!first&&(forward||right)?runFraction:0;
  if(sprint!==target){
    sprint=T.MathUtils.damp(sprint,target,6,dt);
    if(Math.abs(sprint-target)<.002)sprint=target;
    dirty=true;
  }
  if(!forward&&!right){
    if(phase){model.pose(0,false);phase=0;dirty=true;}
    return;
  }
  const distance=dt*speed,steps=Math.ceil(distance/.18)||1;
  const step=distance/(steps*Math.hypot(forward,right));
  const dx=step*(Math.sin(yaw)*forward+Math.cos(yaw)*right);
  const dy=step*(Math.cos(yaw)*forward-Math.sin(yaw)*right);
  const p=player, start=p.clone();
  const free=(x,y)=>Math.abs(x)<12.52&&Math.abs(y)<14.5&&!window.campus.obstacles.some(
    ([cx,cy,w,h])=>Math.abs(cx-x)<w/2+.34&&Math.abs(cy-y)<h/2+.34);
  for(let i=0;i<steps;i++) {
    if(indoors){
      if(free(p.x+dx,p.y))p.x+=dx;
      if(free(p.x,p.y+dy))p.y+=dy;
    } else {
      const {terrain,traffic}=campus.userData;
      if(dx&&!traffic.blocked(p.x+dx,p.y,.35))terrain.step(p,dx,0);
      if(dy&&!traffic.blocked(p.x,p.y+dy,.35))terrain.step(p,0,dy);
    }
  }
  const turn=Math.atan2(dx,dy)-heading;
  heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*15);
  phase+=dt*(11*Math.min(1,speed/walkSpeed)+5*runFraction);
  model.pose(phase,p.distanceTo(start)>.001);
  dirty=true;
}

function near(x,y,r){
  return Math.hypot(x-player.x,y-player.y)<r;
}
function interaction(){
  let place=null, label='', run;
  let district;
  if(indoors){
    district='图书馆 · 二楼';
    if(player.y<-10.6&&Math.abs(player.x)<2.7){
      label='返回校园';run=resumeOutside;
    } else if(player.x>2)place=rooms[2];
    else if(player.x< -10)place=rooms[3];
    else if(player.x< -1)place=rooms[1];
  } else {
    let nearest=Infinity;
    for(const p of places){
      if(!p.arrival)continue;
      const distance=Math.hypot(p.arrival[0]-player.x,p.arrival[1]-player.y);
      if(distance<nearest){nearest=distance;place=p;}
    }
    district=nearest<100?place.name:'主校区';
    if(ride&&!ride.spec.air&&!ride.spec.boat&&campus.userData.traffic.onRoad(player))district='大学路';
    if(nearest>(place===places[0]?19:24))place=null;
    if(near(-140,125,12)){
      place=null;
      label='进入图书馆二楼';run=()=>enter();
    }
  }
  if($('district').textContent!==district)$('district').textContent=district;
  if(ride){
    action=null;
    $('interact').hidden=true;
    return;
  }
  if(place){
    label='了解'+place.name;
    run=()=>{
      $('detail').querySelector('h2').textContent=place.name;
      $('detail').querySelector('p').textContent=place.desc;
      showDialog('detail');
    };
  }
  action=run;
  $('interact').hidden=!run;
  if($('interact').querySelector('span').textContent!==label)$('interact').querySelector('span').textContent=label;
}

function follow(){
  if(ride){
    const {spec,root}=ride;
    const fov=walkFov();
    if(Math.abs(camera.fov-fov)>.02){
      camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    root.position.copy(player);
    root.rotation.z=-heading;
    const back=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),-Math.sin(pitch));
    camera.position.copy(player);
    camera.position.z+=spec.eye;
    // Keep the reticle above the roof or tail when aiming in chase view.
    if(spec.bike&&!first)camera.position.z+=weapon?.421:.32;
    else if(weapon&&!first)camera.position.z+=spec.air?2.4:1.38;
    else if(!first&&!spec.air&&!spec.boat)camera.position.z+=.53;
    const arm=spec.air?spec.arm:campus.userData.terrain.trace(camera.position,back,spec.arm+.2).distance-.2;
    root.visible=!first&&arm>3.1;
    if(root.visible)camera.position.addScaledVector(back,arm);
    else camera.position.z=player.z+spec.eye;
    camera.lookAt(camera.position.clone().sub(back));
    drawRadar($('radar'),campus.userData.map,places,player,yaw,heading);
    interaction();
    const readout=String(Math.round(Math.abs(speed)*3.6));
    if($('speed').textContent!==readout){
      $('speed').textContent=readout;
      $('drive').style.setProperty('--pace',Math.min(1,Math.abs(speed)/spec.speed));
    }
    if(spec.air){
      const altitude=Math.round(player.z)+' m';
      if($('height').textContent!==altitude)$('height').textContent=altitude;
    }
    return;
  }
  const model=models[selected],root=model.root;
  root.position.copy(player);
  root.rotation.z=Math.PI-heading;
  const d=Math.cos(pitch);
  const back=new T.Vector3(-Math.sin(yaw)*d,-Math.cos(yaw)*d,-Math.sin(pitch));
  const focus=player.clone();
  focus.z+=first ? model.eye : indoors ? .91 : 1.21;
  if(weapon&&!indoors&&!first){
    const side=new T.Vector3(Math.cos(yaw),-Math.sin(yaw),0);
    const space=campus.userData.terrain.trace(focus,side,.94).distance;
    focus.addScaledVector(side,Math.max(0,space-.14));
    focus.z+=.19;
  }
  let arm=indoors?2.6:3.28+sprint*.52;
  if(!first){
    if(indoors){
      const ray=new T.Ray(focus,back),point=new T.Vector3();
      const clip=(x,y,w,h,z)=>{
        const box=new T.Box3(new T.Vector3(x-w/2,y-h/2,0),new T.Vector3(x+w/2,y+h/2,z));
        if(ray.intersectBox(box,point))arm=Math.min(arm,focus.distanceTo(point)-.12);
      };
      for(const [x,y,w,h] of window.campus.obstacles)clip(x,y,w,h,w===3.02?1.18:3.5);
      clip(0,-15,26,.25,5);clip(0,15,26,.25,5);
      clip(-13,0,.3,30,5);clip(13,0,.3,30,5);
      if(back.z>0)arm=Math.min(arm,(3.36-focus.z)/back.z);
    } else {
      const terrain=campus.userData.terrain;
      arm=terrain.trace(focus,back,arm+.15).distance-.15;
      // A bridge rail can obscure the character while clearing the higher camera target.
      for(const level of [.94,.66]){
        if(arm<=1.15)break;
        const origin=player.clone();
        origin.z+=level;
        const sight=focus.clone().addScaledVector(back,arm).sub(origin);
        const length=sight.length();
        const hit=terrain.trace(origin,sight.normalize(),length).distance;
        if(hit<length)arm=arm*hit/length-.16;
      }
    }
    if(back.z<0)arm=Math.min(arm,(focus.z-player.z-.18)/-back.z);
  }
  root.visible=!first&&arm>1.15;
  if(!root.visible)focus.z=player.z+model.eye;
  camera.position.copy(focus);
  if(root.visible)camera.position.addScaledVector(back,arm);
  camera.lookAt(camera.position.clone().sub(back));
  if(!indoors){
    if(!lite)model.projectShadow(sunlight,campus.userData.terrain);
    drawRadar($('radar'),campus.userData.map,places,player,yaw,root.visible?heading:yaw);
  }
  interaction();
}

function render(){
  if(walking)follow();
  effects.place(walking&&!indoors?weapon:0,player,camera,ride,models[selected].root.visible,first);
  if(!indoors){
    const center=walking?player:controls.target;
    const dist=camera.position.distanceTo(center);
    if(lite){
      const overview=!walking&&dist>650;
      campus.userData.detail.visible=!overview;
      campus.userData.overview.visible=overview;
      if(!walking){
        camera.far=Math.min(6500,dist*2.7+160);
        camera.updateProjectionMatrix();
      }
    }
    campus.userData.woodland?.(camera.position);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    campus.userData.traffic.draw(frustum);
    byWater=campus.userData.creek(camera,last/1000,frustum);
    waterFrame=last;
    const size=clamp(dist*1.05,walking?58:110,2350);
    campus.fog.near=walking?(lite?camera.far*.32:ride?.spec.air?170:65):dist*.94;
    campus.fog.far=walking?(lite?camera.far-4:ride?.spec.air?710:380):dist*2.7+155;
    climate.draw(walking,last);
    campus.userData.sky.visible=walking;
    campus.userData.outskirts.visible=!!ride?.spec.air;
    if(walking){
      campus.userData.sky.position.copy(camera.position);
      campus.userData.sky.scale.setScalar(Math.min(1,(camera.far-2)/390));
    }
    if (!lite&&(!shadowCenter || center.distanceTo(shadowCenter)>size*.14 || Math.abs(shadowCenter.size-size)>size*.24)) {
      const sun=campus.userData.sun;
      sun.target.position.copy(center);
      sun.position.copy(center).add(sunlight);
      const d=size*.78;
      Object.assign(sun.shadow.camera,{left:-d,right:d,bottom:-d,top:d});
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate=true;
      shadowCenter=center.clone();
      shadowCenter.size=size;
    }
    if(!walking)yaw=Math.atan2(center.x-camera.position.x,center.y-camera.position.y);
  }
  $('needle').style.transform=`rotate(${-yaw}rad)`;
  renderer.render(indoors?room:campus,camera);
  if(ride&&first){
    ride.cabin??=cockpit(ride.spec);
    ride.cabin(renderer,camera,heading-yaw,pitch,steering,speed,player.z,last/1000,!!weapon);
    if(weapon)effects.drawGrip(camera);
  }
  layoutMarkers(camera.position.distanceTo(controls.target));
  dirty=false;
}

// Cut points in the two 60 fps exports. The media clock also drives the HUD.
const video=$('tourVideo');
const chapters=[
  [0,'三峡大学'],[3.8,'南校门'],[6.9,'文科楼群'],[10.3,'水电楼'],
  [13.6,'中心体育场'],[16.8,'求索溪'],[20.4,'图书馆']
];

function caption(time) {
  const i=chapters.findLastIndex(([start])=>time>=start);
  if(i!==intro.shot){
    intro.shot=i;
    $('chapter').textContent='CTGU   /   '+String(i+1).padStart(2,'0')+'   —   '+String(chapters.length).padStart(2,'0');
    $('title').textContent=chapters[i][1];
  }
  const end=chapters[i+1]?.[0]??video.duration;
  const opacity=clamp(Math.min(i?time-chapters[i][0]:1,end-time)/.2,0,1);
  video.style.opacity=opacity;
  $('caption').style.opacity=opacity;
  $('progress').style.transform=`scaleX(${time/video.duration||0})`;
}

function beginFilm(){
  resetInput();
  flying=null;
  controls.enabled=false;
  const session=intro={shot:-1};
  const portrait=innerWidth<innerHeight;
  video.className=portrait?'portrait':'landscape';
  const src=portrait?'views/tour-portrait.mp4':'views/tour.mp4';
  if(video.getAttribute('src')!==src)video.src=src;
  else video.currentTime=0;
  document.body.classList.add('intro');
  caption(0);
  video.play().catch(()=>{
    // A missing file or a browser autoplay restriction must not block exploration.
    if(intro===session)finishFilm();
  });
}

function finishFilm(){
  if(!intro)return;
  intro=null;
  video.pause();
  document.body.classList.remove('intro');
  controls.enabled=!walking;
  dirty=true;
}
video.onended=finishFilm;
video.onerror=finishFilm;

function walkFov() {
  // Preserve the width of the entrance in portrait view.
  const widen=ride&&!ride.spec.air&&!ride.spec.boat&&!reduceMotion.matches
    ? 3.5*T.MathUtils.smoothstep(speed,4,34):0;
  const halfAngle=first||indoors?34.5:29+widen;
  return T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(halfAngle))*clamp(.72/camera.aspect,1,1.45)));
}
// Only sample consecutive frames requested by movement. Idle redraws, the
// opening film and a background tab say nothing about sustained GPU load.
let pixelScale=1,previousDraw=0,sampleMs=0,samples=0;
function adaptResolution(t){
  const start=previousDraw;
  previousDraw=t;
  const elapsed=t-start;
  if(!start||elapsed<=0||document.hidden){
    samples=sampleMs=0;
    return;
  }
  sampleMs+=Math.min(elapsed,150);
  samples++;
  if(sampleMs<1500)return;
  const average=sampleMs/samples;
  samples=sampleMs=0;
  let next=pixelScale;
  if(average<(lite?24:14))next=1;
  else if(lite&&average>58)next=.7;
  else if(average>(lite?36:22))next=Math.min(pixelScale,.8);
  if(next!==pixelScale){
    pixelScale=next;
    resize();
  }
}
function resize() {
  camera.aspect=innerWidth/innerHeight;
  if (walking) camera.fov=walkFov();
  camera.updateProjectionMatrix();
  // Limit the 3D buffer on high-DPI displays. DOM controls retain native resolution.
  const budget=lite?480000:1600000;
  const ratio=Math.min(devicePixelRatio,1.8,Math.sqrt(budget/(innerWidth*innerHeight)));
  renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio*pixelScale);
  dirty=true;
}
let last=0,trafficFrame=0;
function frame(t) {
  const dt=clamp((t-last)/1000,0,.065);
  last=t;
  if(intro){
    if(video.currentTime!==intro.time){
      intro.time=video.currentTime;
      caption(intro.time);
    }
    requestAnimationFrame(frame);
    return;
  }
  if(flying) {
    const f=flying, u=clamp((t-f.start)/f.duration,0,1),s=u*u*(3-2*u);
    controls.target.lerpVectors(f.from,f.target,s);
    camera.position.lerpVectors(f.a,f.offset,s).add(controls.target);
    camera.position.z+=Math.sin(s*Math.PI)*Math.min(215,f.from.distanceTo(f.target)*.32);
    controls.update();
    if(u===1)flying=null;
    dirty=true;
  }
  const paused=!!document.querySelector('dialog[open]');
  if(walking&&!paused){
    move(dt);
    if(!indoors&&weapon&&effects.tick(dt,keys.has('Space'),camera,weapon)){
      dirty=true;
      if(campus.userData.damage.changed){
        renderer.shadowMap.needsUpdate=true;
        campus.userData.damage.changed=false;
      }
    }
  }
  if(!paused&&climate.tick(t,walking&&!indoors,reduceMotion.matches))dirty=true;
  if(dirty&&!paused)adaptResolution(t);
  else previousDraw=0;
  if(!indoors&&!paused&&(dirty||t-trafficFrame>=(walking?16:33))){
    const elapsed=Math.min(.1,(t-trafficFrame)/1000);
    if(campus.userData.traffic.update(elapsed,walking?player:null,ride?.spec.bike?1:ride?2.25:.43,frustum))dirty=true;
    if(campus.userData.traffic.walk(elapsed,camera.position,frustum))dirty=true;
    trafficFrame=t;
  }
  if(byWater&&!indoors&&t-waterFrame>50&&!paused&&!reduceMotion.matches)dirty=true;
  if(dirty)render();
  requestAnimationFrame(frame);
}

controls.addEventListener('change',()=>dirty=true);
controls.addEventListener('start',()=>flying=null);
view.addEventListener('pointerdown',e=>{
  if(!walking)return;
  view.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
});
view.addEventListener('pointermove',e=>{
  if(!walking||drag?.id!==e.pointerId)return;
  yaw-=(e.clientX-drag.x)*.004;
  pitch=clamp(pitch+(e.clientY-drag.y)*.004,first?-1.25:-.95,first?1.25:.49);
  drag.x=e.clientX;drag.y=e.clientY;
  dirty=true;
});
view.addEventListener('lostpointercapture',()=>drag=null);

// Keep small thumb movements from steering a vehicle that's going straight.
function stickResponse(value){
  const deadZone=.12;
  return Math.sign(value)*Math.max(0,(Math.abs(value)-deadZone)/(1-deadZone));
}
function moveStick(e){
  if(stickDrag?.id!==e.pointerId)return;
  const {x,y,radius}=stickDrag;
  axes.set(e.clientX-x,y-e.clientY).clampLength(0,radius);
  stick.style.transform=`translate(${axes.x}px,${-axes.y}px)`;
  axes.divideScalar(radius);
  if(ride)axes.set(stickResponse(axes.x),stickResponse(axes.y));
  else axes.setLength(stickResponse(axes.length()));
}
// A quick flick can otherwise suppress the browser's next tap on a button.
joystick.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
joystick.onpointerdown=e=>{
  if(stickDrag||e.button!==0)return;
  const rect=joystick.getBoundingClientRect();
  stickDrag={id:e.pointerId,x:rect.left+rect.width/2,y:rect.top+rect.height/2,
    radius:(rect.width-stick.getBoundingClientRect().width)/2};
  joystick.setPointerCapture(e.pointerId);
  moveStick(e);
};
joystick.onpointermove=moveStick;
joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=e=>{
  if(stickDrag?.id===e.pointerId)resetStick();
};
window.addEventListener('resize',resetStick);
for(const btn of document.querySelectorAll('[data-key]')){
  btn.onpointerdown=e=>{
    btn.setPointerCapture(e.pointerId);
    keys.add(btn.dataset.key);
    btn.classList.add('down');
  };
  btn.onlostpointercapture=()=>{
    keys.delete(btn.dataset.key);
    btn.classList.remove('down');
  };
}
function showDialog(id){
  resetInput();
  $(id).showModal();
}
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||$('environment').matches(':popover-open'))return;
  if(intro){
    if(['Escape','Space','Enter'].includes(e.code)){e.preventDefault();finishFilm();}
    return;
  }
  if(!walking)return;
  if(!indoors&&e.code==='KeyG'&&!e.repeat){openGarage();return;}
  if(ride&&['KeyX','Escape'].includes(e.code)){leaveRide();return;}
  if(!indoors&&weapon&&e.code==='Space'){
    e.preventDefault();
    if(!e.repeat)effects.fire(camera,weapon);
    keys.add('Space');
    return;
  }
  if(e.code==='Escape'&&indoors)resumeOutside();
  else if(e.code==='KeyV'&&!e.repeat)togglePOV();
  else if(e.code==='KeyE'&&!e.repeat)action?.();
  else if(/^(Key[WASDRF]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){
    keys.add(e.code);
    e.preventDefault();
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',resetInput);
$('compass').onclick=()=>{
  if(walking)yaw=0;
  else{
    flying=null;
    const offset=camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add(new T.Vector3(0,-Math.hypot(offset.x,offset.y),offset.z));
    controls.update();
  }
  dirty=true;
};
function zoom(factor){
  flying=null;
  camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
  controls.update();
}
$('plus').onclick=()=>zoom(.73);
$('minus').onclick=()=>zoom(1/.73);
$('reset').onclick=()=>ride?board(ride):walking?walk(indoors,indoors?stop:index):visit(index);
$('go').onclick=()=>index===5?visit(0):walk(false,index);
$('explore').onclick=()=>{
  if(indoors||index===5)resumeOutside();
  else if(!walking)walk(false,index);
};
$('exterior').onclick=()=>visit(5);
$('openMap').onclick=$('exterior').onclick;
$('interior').onclick=()=>enter();
$('skip').onclick=finishFilm;
$('replay').onclick=beginFilm;
$('pov').onclick=togglePOV;
$('interact').onclick=()=>action?.();
$('choose').onclick=()=>{leaveRide();showDialog('cast')};
function choose(i){
  models[selected]?.root.removeFromParent();
  models[selected]?.shadows.removeFromParent();
  models[i]??=character(i);
  selected=i;
  placeModel();
  $('nickname').textContent=names[i];
  $('portrait').src=$('choices').children[i].querySelector('img').src;
  for(const b of $('choices').children)b.setAttribute('aria-pressed',String(b===$('choices').children[i]));
  $('cast').close();
  dirty=true;
}
$('tags').onclick=()=>{
  showTags=!showTags;
  $('tags').setAttribute('aria-pressed',String(showTags));
  layoutMarkers(camera.position.distanceTo(controls.target));
};
// Fullscreen the host so the rotated mobile viewport stays in place.
const host=window.frameElement?.id==='landscape'?parent.document:document;
$('screen').onclick=async()=>{
  if(host.fullscreenElement)await host.exitFullscreen();
  else await host.documentElement.requestFullscreen();
};
if(!host.fullscreenEnabled)$('screen').hidden=true;
$('help').onclick=()=>showDialog('guide');
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}

async function start(){
  if(typeof DecompressionStream==='undefined'){
    $('loading').textContent='此浏览器不支持模型解压，请更新浏览器后重试。';
    return;
  }
  window.campus=await window.campusReady;
  if(!window.campus)return;
  $('loading').textContent='正在生成校园场景…';
  renderer=new T.WebGLRenderer({canvas:view,antialias:!lite,stencil:!lite,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=!lite;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  [campus,room]=await Promise.all([loadScene(false),loadScene(true)]);
  climate=environment(campus,room,svg,()=>{
    dirty=true;
    shadowCenter=null;
  });
  effects=launchers(campus,renderer);
  setupGarage();
  names.forEach((name,i)=>{
    const button=document.createElement('button');
    button.innerHTML=`<img alt="" loading="lazy" src="views/avatar${i}.webp"><span>0${i+1} · ${name}</span>`;
    button.onclick=()=>choose(i);
    $('choices').append(button);
  });
  choose(0);
  resize();
  window.addEventListener('resize',resize);
  // Start on the live street. The pre-rendered campus tour remains on replay.
  walk(false,0);
  board(getVehicle(0));
  render();
  document.body.classList.remove('intro');
  $('loading').hidden=true;
  requestAnimationFrame(frame);
}
start().catch(err=>{
  console.error(err);
  $('loading').textContent='模型加载失败，请使用支持 WebGL 2 的新版 Chrome 或 Edge 打开完整文件夹中的 index.html。';
});
