import * as T from 'three';
import { skyLight } from './dusk.js';
import { workshop, combine, ink, steel, rubber, alloy, gold, red, ball } from './coachwork.js';
import { windshield } from './windshield.js';
import { roadDash, bikeDash, flightDeck, armor, helm } from './dashboards.js';

// The fingers curl around the far side of the rim, the thumb rests on its inner edge.
function glove(wheel,side,bike){
  const hand=new T.Group();
  wheel.add(hand);
  hand.rotation.z=side*(bike?Math.PI/2:.4);
  if(bike)hand.position.set(side*.273,-.204,0);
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
  const wrist=new T.Vector3(side*.222,-.064,.036).applyQuaternion(hand.quaternion).add(hand.position);
  return {hand,wrist};
}

export function sleeve(scene){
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

function controls(group,spec){
  const {part,soft,trim}=workshop(group);
  const wheel=new T.Group(),arms=[];
  group.add(wheel);
  const tank=spec.name==='坦克',race=spec.name==='赛车';
  wheel.position.set(0,race?-.262:-.284,race?-.64:-.59);
  wheel.rotation.x=-.24;
  if(spec.bike)wheel.position.set(0,-.246,-.625);
  for(const s of [-1,1]){
    const grip=tank?new T.Group():wheel;
    if(spec.bike){
      trim(spec.bike==='motor'?ink:alloy,.015,[[0,-.044,-.063],[s*.121,-.041,-.056],[s*.194,0,-.01],[s*.362,0,0]],wheel);
      soft(rubber,s*.28,0,0,.158,.044,.044,.018,wheel);
      soft(steel,s*.19,0,-.014,.049,.066,.058,.008,wheel);
      soft(s===1?red:gold,s*.19,.015,.015,.029,.017,.009,.003,wheel);
      trim(alloy,.007,[[s*.196,.008,-.038],[s*.223,.026,-.074],[s*.35,.02,-.059]],wheel);
      trim(rubber,.005,[[s*.19,0,-.041],[s*.14,.025,-.162],[s*.077,-.15,-.159]],wheel);
    }else if(tank){
      wheel.add(grip);
      trim(steel,.014,[[s*.223,-.383,-.106],[s*.205,-.09,0],[s*.185,0,0]],grip);
      soft(rubber,s*.176,.042,0,.042,.181,.048,.02,grip).rotation.z=s*.32;
      part(red,s*.149,.135,0,.026,.02,.029,ball,grip);
    }else if(spec.air){
      trim(ink,.023,[[0,-.05,0],[s*.125,-.043,0],[s*.185,.017,0],[s*.159,.118,0]],wheel);
      soft(steel,s*.155,.119,.003,.072,.058,.053,.015,wheel);
      part(s===1?gold:red,s*.15,.129,.035,.023,.023,.019,ball,wheel);
    }else if(race){
      trim(rubber,.023,[[0,-.126,0],[s*.115,-.126,0],[s*.185,-.04,0],[s*.17,.075,0],[s*.109,.15,0],[s*.044,.18,0],[0,.185,0]],wheel);
      soft(ink,s*.119,0,0,.158,.064,.036,.013,wheel);
      for(let i=0;i<3;i++)part([gold,red,alloy][i],s*(.083+i*.028),0,.023,.021,.021,.013,ball,wheel);
    }else if(!spec.boat){
      soft(steel,s*.113,-.014,0,.15,.046,.029,.012,wheel).rotation.z=s*.14;
      soft(alloy,s*.113,-.03,.014,.144,.007,.012,.003,wheel).rotation.z=s*.14;
    }
    arms.push({grip,arm:sleeve(group),...glove(grip,s,spec.bike),elbow:new T.Vector3(s*.342,-.61,-.16),side:s});
  }
  if(spec.bike)combine(wheel);
  else if(!tank){
    if(!spec.air&&!race){
      part(spec.boat?0x87452a:rubber,0,0,0,1,1,1,new T.TorusGeometry(.185,.021,16,80),wheel);
      if(spec.boat){
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4;
          part(alloy,.102*Math.sin(a),-.102*Math.cos(a),0,.025,.172,.022,undefined,wheel).rotation.z=a;
        }
      }else soft(alloy,0,-.116,0,.055,.13,.022,.01,wheel);
    }
    if(race){
      part(gold,0,.185,0,.022,.048,.046,undefined,wheel);
      soft(steel,0,-.099,0,.043,.088,.022,.009,wheel);
    }
    const r=spec.boat?.049:spec.air?.055:.073,y=spec.air?-.035:0;
    const hub=new T.CylinderGeometry(r,r,.048,48).rotateX(Math.PI/2);
    part(spec.boat?alloy:ink,0,y,.006,1,1,1,hub,wheel);
    part(spec.boat?ink:alloy,0,y,.031,1,1,1,new T.TorusGeometry(r*.7,.003,6,44),wheel);
    for(let i=-1;i<=1;i++)part(spec.boat?ink:gold,i*.013,y,.032,.008,.029,.004,undefined,wheel).rotation.z=-.42;
    combine(wheel);
  }
  const up=new T.Vector3(0,1,0),axis=new T.Vector3();
  return (steering,armed)=>{
    if(spec.bike)wheel.rotation.y=-steering*.31;
    else if(!tank)wheel.rotation.z=-steering*.48;
    for(const {arm,hand,grip,wrist,elbow,side} of arms){
      if(tank){
        const travel=side*steering*.09;
        grip.position.z=travel;
        grip.rotation.x=travel/.383;
      }
      arm.visible=hand.visible=side<0||!armed;
      if(!arm.visible)continue;
      grip.updateWorldMatrix(true,false);
      arm.position.copy(wrist).applyMatrix4(grip.matrixWorld);
      axis.subVectors(arm.position,elbow);
      arm.scale.y=axis.length();
      arm.quaternion.setFromUnitVectors(up,axis.normalize());
    }
  };
}

export function cockpit(spec){
  // Driver coordinates: +X right, +Y up, -Z forward. Keep the interior out of
  // world reflections, terrain clipping and the exterior vehicle previews.
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(69,1,.025,5);
  const sunlight=new T.DirectionalLight(0xffdbb7,2.2);
  sunlight.position.set(-2,4,-1);
  scene.add(sunlight,new T.HemisphereLight(0xfff1ef,0x939ec3,1.65));
  if(!spec.bike)workshop(scene).part(rubber,0,-.85,0,2.45,.12,2.4);
  const glass=spec.bike?null:windshield(scene,spec);
  const update=spec.bike?bikeDash(scene,spec):spec.air?flightDeck(scene):spec.boat?helm(scene,spec):
    spec.name==='坦克'?armor(scene):roadDash(scene,spec);
  combine(scene);
  const steer=controls(scene,spec);
  return (renderer,camera,look,pitch,steering,speed,height,time,armed)=>{
    glass?.(skyLight.wetness.value);
    sunlight.intensity=2.2*skyLight.daylight.value*(1-.72*skyLight.clouds.value);
    update(speed,height,time);
    steer(steering,armed);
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
