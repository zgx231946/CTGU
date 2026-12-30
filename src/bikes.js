import * as T from 'three';
import { workshop, combine, ink, glass, white, gold, red, alloy, steel, rubber, led, tail, wheel, ball } from './coachwork.js';
import { lite } from './quality.js';

function rollingWheel(parent,y,r,tire,paint,motor){
  const hub=new T.Group(),{part}=workshop(hub);
  parent.add(hub);
  hub.position.set(0,y,r);
  function ring(color,radius,thickness){
    const torus=new T.TorusGeometry(radius,thickness,lite?6:10,lite?22:40);
    part(color,0,0,0,1,1,1,torus).rotation.y=Math.PI/2;
  }
  ring(rubber,r-tire,tire);
  const rim=r-tire*2;
  ring(motor?paint:alloy,rim,.014);
  part(steel,0,0,0,.131,.094,.094,wheel);
  if(motor)part(alloy,.047,0,0,.014,.26,.26,wheel);
  const count=motor?6:14;
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count;
    part(motor?steel:alloy,0,Math.sin(a)*rim/2,Math.cos(a)*rim/2,
      motor?.054:.009,motor?.048:.008,rim).rotation.x=-a;
  }
  part(gold,0,0,rim*.78,.032,.071,.029);
  combine(hub);
  return hub;
}

// The rider and the steering pivot share the chassis frame. Solve each pair
// of limbs in that frame so the hands stay on the grips through a turn.
function rider(body,fork,{paint,motor,pedal,seat,bar,mount}){
  const suit=new T.Group(),{part,soft}=workshop(suit);
  body.add(suit);
  const jacket=motor?ink:paint,accent=motor?paint:ink;
  const hip=seat+.095,reach=motor?.245:pedal?.17:.085;
  const chestY=reach-.17,chestZ=hip+.416;
  part(ink,0,-.17,hip,.365,.308,.262,ball);
  const torso=new T.Group();
  suit.add(torso);
  torso.position.set(0,-.17+reach*.55,hip+.243);
  torso.rotation.x=-reach*2;
  soft(jacket,0,0,0,.39,.253,.509,.094,torso);
  soft(accent,0,-.126,.081,.308,.026,.115,.012,torso);
  for(const s of [-1,1]){
    part(white,s*.067,-.143,.08,.143,.014,.028,undefined,torso).rotation.y=-s*.31;
    part(jacket,s*.191,chestY,chestZ,.171,.235,.18,ball);
  }
  const headY=chestY+.053,headZ=chestZ+.245;
  part(ink,0,chestY,chestZ+.099,.17,.163,.204,ball);
  part(white,0,headY,headZ,.361,.389,.371,ball);
  part(paint,0,headY,headZ,.148,.402,.385,ball);
  part(ink,0,headY+.036,headZ,.38,.405,.2,ball);
  part(glass,0,headY+.087,headZ+.009,.365,.361,.155,ball);
  soft(rubber,0,headY-.19,headZ-.017,.139,.026,.036,.012);
  part(white,0,headY-.204,headZ-.017,.078,.005,.01);
  for(const s of [-1,1])part(alloy,s*.182,headY+.018,headZ,.022,.071,.071,wheel);
  combine(torso);
  combine(suit);

  const {part:joint}=workshop(body),axis=new T.Vector3(0,1,0),delta=new T.Vector3();
  function limb(color,r){
    const mesh=joint(color,0,0,0,1,1,1,new T.CylinderGeometry(r*.78,r,1,10));
    return (from,to)=>{
      delta.subVectors(to,from);
      mesh.position.lerpVectors(from,to,.5);
      mesh.scale.y=delta.length()+r*.44;
      mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
    };
  }
  const sides=[-1,1].map(s=>{
    const glove=new T.Group();
    fork.add(glove);
    joint(rubber,s*.308,-.092,bar,.115,.118,.115,ball,glove);
    joint(white,s*.308,-.088,bar+.036,.102,.093,.066,ball,glove);
    const x=s*(motor?.217:.151);
    const shoulder=new T.Vector3(s*.191,chestY,chestZ),wrist=new T.Vector3(),elbow=new T.Vector3();
    const top=new T.Vector3(s*.129,-.17,hip),foot=new T.Vector3(),knee=new T.Vector3();
    const upper=limb(jacket,.083),lower=limb(ink,.069),thigh=limb(ink,.102),shin=limb(0x253041,.08);
    const shoe=joint(white,x,0,0,.141,.268,.115,ball);
    const cap=joint(steel,x,0,0,.157,.151,.153,ball);
    const peg=joint(steel,x,0,0,.128,.09,.033);
    const crank=limb(alloy,.017),axle=new T.Vector3(x*.63,0,.323);
    return phase=>{
      glove.visible=s<0||!mount.visible;
      if(glove.visible)wrist.set(s*.308,-.092,bar).applyMatrix4(fork.matrix);
      else wrist.copy(mount.position);
      elbow.lerpVectors(shoulder,wrist,.49);
      elbow.x+=s*.066;
      elbow.y-=.105;
      elbow.z-=.061;
      upper(shoulder,elbow);
      lower(elbow,wrist);
      peg.position.set(x,pedal?s*Math.cos(phase)*.155:motor?-.124:.113,.323+(pedal?s*Math.sin(phase)*.155:0));
      crank(axle,peg.position);
      shoe.position.copy(peg.position).z+=.066;
      foot.copy(shoe.position);
      foot.y-=.059;
      foot.z+=.028;
      knee.lerpVectors(top,foot,.5);
      const dy=foot.y-top.y,dz=foot.z-top.z,d=Math.hypot(dy,dz);
      const bend=Math.sqrt(Math.max(0,.419**2-d*d/4))/d;
      knee.y-=dz*bend;
      knee.z+=dy*bend;
      knee.x=x;
      cap.position.copy(knee);
      thigh(top,knee);
      shin(knee,foot);
    };
  });
  return phase=>{for(const update of sides)update(phase)};
}

export function bike(spec){
  const root=new T.Group(),body=new T.Group(),fork=new T.Group(),frame=new T.Group();
  root.add(body);
  body.add(frame,fork);
  const motor=spec.bike==='motor',pedal=spec.bike==='pedal';
  const paint=spec.paint,r=motor?.337:pedal?.355:.292,tire=motor?.083:pedal?.026:.042;
  const span=motor?.712:pedal?.561:.625,seat=motor?.806:pedal?.921:.825;
  const bar=motor?1.012:pedal?1.054:1.129;
  fork.position.y=.421;
  const front=rollingWheel(fork,span-fork.position.y,r,tire,paint,motor);
  const rear=rollingWheel(body,-span,r,tire,paint,motor);
  const {part,trim,soft}=workshop(frame);
  const post=[0,-.17,seat-.06],stem=[0,.421,.843],drive=[0,0,.323];
  soft(rubber,0,-.184,seat,motor?.336:.216,motor?.613:.334,.097,.044);
  trim(steel,.032,[post,drive]);
  trim(paint,motor?.073:.038,[drive,stem]);
  trim(paint,pedal?.032:.045,pedal?[post,stem]:[post,[0,.31,.504],stem]);
  for(const s of [-1,1]){
    const axle=[s*.079,-span,r];
    trim(motor?steel:paint,motor?.038:.018,[axle,[s*.071,0,.323]]);
    trim(paint,motor?.043:.016,[axle,[s*.06,-.17,seat-.068]]);
    trim(motor?gold:alloy,motor?.036:.018,[[s*.093,span-.421,r],[s*.093,0,bar-.031]],fork);
    trim(steel,.021,[[0,0,bar-.045],[s*.161,-.013,bar],[s*.364,-.098,bar]],fork);
    part(ink,s*.308,-.092,bar,.171,.051,.051,wheel,fork);
    if(!pedal){
      trim(ink,.012,[[s*.18,-.031,bar],[s*.339,.062,bar+.164]],fork);
      part(ink,s*.352,.058,bar+.161,.166,.058,.104,ball,fork);
      part(alloy,s*.352,.041,bar+.161,.154,.034,.091,ball,fork);
    }
  }
  if(motor){
    part(paint,0,.16,.827,.482,.644,.357,ball);
    part(white,0,.169,.851,.114,.614,.324,ball);
    soft(steel,0,.038,.498,.377,.407,.36,.073);
    soft(paint,0,-.526,.798,.328,.41,.143,.061).rotation.x=-.19;
    soft(tail,0,-.731,.835,.264,.035,.054,.018);
    for(const s of [-1,1]){
      part(paint,s*.174,.246,.607,.149,.526,.49,ball).rotation.x=.48;
      part(ink,s*.197,.006,.471,.041,.239,.239,wheel);
      part(alloy,s*.225,.006,.471,.028,.158,.158,wheel);
      part(steel,s*.206,-.47,.389,.512,.122,.122,wheel).rotation.set(-.19,0,Math.PI/2);
      part(ink,s*.206,-.721,.438,.042,.091,.091,wheel).rotation.z=Math.PI/2;
      part(led,s*.101,.302,.864,.17,.072,.084,ball,fork).rotation.y=s*.25;
    }
    part(paint,0,.181,.853,.447,.288,.34,ball,fork);
    part(glass,0,.143,1.016,.343,.174,.274,ball,fork).rotation.x=.45;
    part(paint,0,.269,.685,.197,.446,.095,ball,fork);
  }else if(pedal){
    part(steel,.078,0,.323,.019,.197,.197,wheel);
    for(const z of [-1,1])trim(ink,.007,[[.086,0,.323+z*.092],[.086,-span,r+z*.041]]);
    part(led,0,.04,.917,.088,.096,.082,ball,fork);
    part(tail,0,-.34,seat-.012,.083,.052,.049,ball);
  }else{
    soft(ink,0,-.147,.551,.182,.227,.418,.038).rotation.x=.18;
    soft(paint,0,-.148,.536,.194,.239,.255,.021).rotation.x=.18;
    soft(steel,0,.104,.314,.304,.408,.058,.018);
    soft(paint,0,-.556,.679,.346,.482,.087,.039);
    soft(ink,0,-.546,.74,.304,.369,.068,.033);
    soft(tail,0,-.794,.678,.24,.024,.056,.012);
    soft(white,0,.081,1.046,.304,.151,.154,.049,fork);
    part(led,0,.144,1.046,.202,.052,.107,ball,fork);
    soft(steel,0,.22,.705,.421,.312,.036,.012,fork);
    for(let i=0;i<4;i++){
      const z=.733+i*.052;
      trim(ink,.01,[[-.203,.083,z],[-.203,.353,z],[.203,.353,z],[.203,.083,z]],fork);
    }
    for(const s of [-1,1])for(const y of [.091,.35])part(ink,s*.204,y,.809,.018,.018,.22,undefined,fork);
  }
  combine(frame);
  combine(fork);
  // Anchor the right wrist to the rider instead of the moving handlebars.
  const mount=new T.Object3D();
  body.add(mount);
  mount.position.set(.366,.293,bar+.139);
  mount.visible=false;
  const pose=rider(body,fork,{paint,motor,pedal,seat,bar,mount});
  const shadow=workshop(root).part(ink,0,0,.021,.807,span*2+.71,.026,ball);
  shadow.material=new T.MeshBasicMaterial({color:0x172332,transparent:true,opacity:.31,depthWrite:false});
  let phase=0;
  function animate(dt,speed,turn){
    const distance=speed*dt;
    front.rotation.x-=distance/r;
    rear.rotation.x-=distance/r;
    fork.rotation.z=-turn*.32;
    fork.updateMatrix();
    body.rotation.y=turn*T.MathUtils.clamp(speed/spec.speed,-1,1)*(motor?.38:.22);
    phase-=distance*1.65;
    pose(phase);
  }
  animate(0,0,0);
  return {root,spec,animate,mount,refreshPose:()=>pose(phase)};
}
