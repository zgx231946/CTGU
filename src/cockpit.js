import * as T from 'three';
import { workshop, combine, ink, steel, rubber, alloy, gold, red, ball } from './coachwork.js';

function instruments(panel){
  const face=document.createElement('canvas');
  face.width=640;
  face.height=200;
  const ctx=face.getContext('2d'),map=new T.CanvasTexture(face);
  map.colorSpace=T.SRGBColorSpace;
  const display=new T.Mesh(new T.PlaneGeometry(.307,.096),new T.MeshBasicMaterial({map}));
  display.position.set(0,-.207,-.694);
  panel.add(display);
  let last;
  return (spec,speed)=>{
    const value=Math.round(Math.abs(speed)*3.6),gear=speed<0?'R':speed>0?'D':'N';
    const key=spec.name+gear+value;
    if(key===last)return;
    last=key;
    ctx.fillStyle='#090e19';
    ctx.fillRect(0,0,640,200);
    ctx.textAlign='center';
    for(let i=0;i<32;i++){
      ctx.fillStyle=i>Math.abs(speed)/spec.speed*31?'#243346':i>25?'#ff603b':'#4ceaff';
      ctx.fillRect(18+i*19,12,15,13);
    }
    ctx.fillStyle='#f4fbff';
    ctx.font='italic 900 102px Arial';
    ctx.fillText(value,316,126);
    ctx.font='bold 26px Arial';
    ctx.fillStyle='#74dcff';
    ctx.fillText('KM/H',320,167);
    ctx.fillStyle='#ffc644';
    ctx.font='bold 64px Arial';
    ctx.fillText(gear,138,123);
    ctx.font='italic 900 32px Arial';
    ctx.fillText('CTGU',504,108);
    map.needsUpdate=true;
  };
}

// The fingers curl around the far side of the rim, the thumb rests on its inner edge.
function glove(wheel,side){
  const hand=new T.Group();
  wheel.add(hand);
  hand.rotation.z=side*.4;
  const {part}=workshop(hand),ivory=0xe8e7df;
  function pad(color,x,y,z,w,h,d,angle=0){
    part(color,side*x,y,z,w,h,d,ball).rotation.z=side*angle;
  }
  pad(ink,.204,-.018,.026,.089,.136,.069,.23);
  pad(ivory,.207,-.011,.037,.081,.101,.058,.19);
  for(let i=0;i<4;i++){
    const y=.037-i*.024,x=.185-y*y/.37;
    pad(ink,x,y,-.019,.083,.026,.041);
    pad(ivory,x-.032,y,-.01,.031,.022,.043);
    pad(ivory,x+.029,y,.012,.043,.024,.068);
    pad(steel,x+.035,y,.025,.024,.017,.032);
  }
  pad(ink,.178,.001,.042,.045,.103,.044,.64);
  pad(ivory,.174,.006,.047,.037,.097,.038,.64);
  pad(ivory,.15,.04,.04,.035,.046,.04,.25);
  pad(ink,.206,-.015,.062,.057,.062,.014,.2);
  for(let j=-1;j<=1;j++)pad(gold,.206+j*.011,-.014,.07,.007,.028,.004,-.42);
  combine(hand);
  return new T.Vector3(side*.222,-.064,.036).applyQuaternion(hand.quaternion);
}

function sleeve(scene){
  const arm=new T.Group();
  scene.add(arm);
  const {part}=workshop(arm);
  // Local +Y ends at the wrist. The other end stays below the driver's shoulder.
  function band(color,y,h,r,base=r){
    part(color,0,y,0,1,1,1,new T.CylinderGeometry(r,base,h,24));
  }
  band(0x222d43,-.53,.94,.046,.086);
  band(ink,-.068,.14,.046,.054);
  band(gold,-.103,.019,.053);
  band(steel,-.025,.018,.048);
  combine(arm);
  return arm;
}

export function cockpit(){
  // Driver coordinates: +X right, +Y up, -Z forward. Keep the interior out of
  // world reflections, terrain clipping and the exterior vehicle previews.
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(69,1,.025,4);
  const sunlight=new T.DirectionalLight(0xffdbb7,2.2);
  sunlight.position.set(-2,4,-1);
  scene.add(sunlight,new T.HemisphereLight(0xfff1ef,0x939ec3,1.65));
  const paint=new T.MeshPhongMaterial({shininess:40});
  const {part,soft,trim}=workshop(scene);
  soft(ink,0,-.55,-1.02,2.4,.61,.49,.075);
  soft(paint,0,-.35,-1.48,2.2,.13,.72,.06);
  part(rubber,0,-.85,0,2.45,.12,2.4);
  soft(steel,0,-.245,-.76,.39,.207,.105,.043);
  soft(rubber,0,-.245,-.741,.376,.196,.092,.04);
  const updateDisplay=instruments(scene);
  for(const s of [-1,1]){
    trim(ink,.061,[[s*.87,-.29,-.96],[s*.77,.05,-.67],[s*.69,.42,-.32]]);
    trim(steel,.012,[[s*.81,-.29,-.96],[s*.71,.05,-.67],[s*.63,.42,-.32]]);
    for(let j=0;j<4;j++)part(rubber,s*.53,-.244,-1.07+j*.027,.46,.004,.016);
    soft(paint,s*.72,-.334,-.762,.95,.019,.044);
    soft(rubber,s*.462,-.41,-.758,.29,.081,.048);
    for(let j=0;j<3;j++)part(steel,s*.462,-.389-j*.021,-.731,.27,.006,.009);
    soft(ink,s*.82,-.62,-.08,.19,.75,1.53);
    soft(paint,s*.725,-.334,-.078,.016,.016,1.49);
    soft(steel,s*.717,-.409,-.39,.028,.036,.19,.013);
  }
  combine(scene);

  const column=new T.Group(),wheel=new T.Group();
  column.position.set(0,-.284,-.59);
  column.rotation.x=-.24;
  column.add(wheel);
  scene.add(column);
  const rim=new T.Group();
  wheel.add(rim);
  part(rubber,0,0,0,1,1,1,new T.TorusGeometry(.185,.021,16,80),rim);
  const stripe=part(gold,0,0,0,1,1,1,new T.TorusGeometry(.185,.022,16,6,.105),rim);
  stripe.rotation.z=Math.PI/2-.0525;
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36;
    part(steel,.173*Math.cos(a),.173*Math.sin(a),.017,.003,.009,.002,undefined,rim).rotation.z=a+.42;
  }
  combine(rim);
  const yoke=new T.Group();
  wheel.add(yoke);
  const arms=[];
  for(const s of [-1,1]){
    trim(rubber,.021,[[s*.15,-.105,0],[s*.185,0,0],[s*.17,.075,0],[s*.137,.124,0]],yoke);
    soft(ink,s*.116,0,0,.143,.051,.036,.015,wheel);
    soft(alloy,s*.11,-.021,.014,.115,.009,.012,.004,wheel);
    for(let i=0;i<3;i++)part(i===2?paint:steel,s*(.09+i*.023),.004,.019,.016,.014,.006,undefined,wheel);
    arms.push({arm:sleeve(scene),wrist:glove(wheel,s),elbow:new T.Vector3(s*.342,-.61,-.16)});
  }
  soft(steel,0,-.116,0,.046,.13,.024,.012,rim);
  const disk=new T.CylinderGeometry(.074,.074,.048,48).rotateX(Math.PI/2);
  part(ink,0,0,.006,1,1,1,disk,wheel);
  part(alloy,0,0,.031,1,1,1,new T.TorusGeometry(.044,.002,6,48),wheel);
  for(let i=-1;i<=1;i++)part(gold,i*.016,0,.032,.01,.036,.003,undefined,wheel).rotation.z=-.42;
  combine(wheel);

  const up=new T.Vector3(0,1,0),axis=new T.Vector3();
  return (renderer,camera,spec,look,pitch,steering,speed)=>{
    const tank=spec.name==='坦克';
    paint.color.setHex(spec.air?gold:spec.boat?0xa66232:tank?0x637453:spec.name==='赛车'?red:0x1164a3);
    yoke.visible=spec.air||tank;
    rim.visible=!yoke.visible;
    updateDisplay(spec,speed);
    wheel.rotation.z=-steering*.48;
    wheel.updateWorldMatrix(true,false);
    for(const {arm,wrist,elbow} of arms){
      arm.position.copy(wrist).applyMatrix4(wheel.matrixWorld);
      axis.subVectors(arm.position,elbow);
      arm.scale.y=axis.length();
      arm.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    // Keep both grips in frame even with a narrow portrait viewport.
    eye.aspect=camera.aspect;
    eye.fov=Math.max(camera.fov,T.MathUtils.radToDeg(2*Math.atan(.64/eye.aspect)));
    eye.updateProjectionMatrix();
    eye.rotation.set(pitch,look,0,'YXZ');
    const autoClear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,eye);
    renderer.autoClear=autoClear;
  };
}
