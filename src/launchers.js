import * as T from 'three';
import { arsenal } from './weapons.js';
import { sleeve } from './cockpit.js';
import { glow } from './street.js';
import { workshop, combine, ink, gold, ball } from './coachwork.js';

function grip(){
  const hand=new T.Group(),{part}=workshop(hand),ivory=0xe8e7df;
  part(ink,.029,-.036,-.111,.113,.122,.128,ball);
  part(ivory,.029,-.053,-.112,.111,.112,.118,ball);
  for(let i=0;i<4;i++){
    const z=-.072-i*.025;
    part(ink,.007,.025,z,.112,.056,.031,ball);
    part(ivory,-.033,.008,z,.036,.062,.025,ball);
    part(ivory,.046,.011,z,.049,.064,.025,ball);
  }
  part(ink,-.026,-.056,-.089,.056,.122,.054,ball).rotation.x=.36;
  part(ivory,-.036,-.059,-.086,.046,.117,.044,ball).rotation.x=.36;
  part(ink,.038,-.103,-.118,.078,.026,.071,ball);
  for(let i=-1;i<=1;i++)part(gold,.038+i*.014,-.117,-.118,.008,.008,.034,ball).rotation.y=-.43;
  combine(hand);
  return hand;
}

export function launchers(scene,renderer){
  const {terrain,damage,traffic}=scene.userData;
  const weapons=arsenal(renderer),gun=new T.Group(),hand=grip(),active=[];
  const arm=sleeve(gun);
  arm.position.set(.044,-.077,-.151);
  const forearm=new T.Vector3(-.21,.32,.37),wristOffset=new T.Vector3();
  arm.scale.y=forearm.length();
  arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),forearm.normalize());
  // Draw the driver's weapon after the windshield. Keeping the world camera
  // here also keeps the muzzle and the tracer in the same coordinate system.
  const foreground=new T.Scene(),key=new T.DirectionalLight(0xffdbb7,2);
  foreground.add(key,key.target,new T.HemisphereLight(0xfff1ef,0x939ec3,1.65));
  function drawGrip(camera){
    key.target.position.copy(gun.position);
    key.position.set(-2,4,1).applyQuaternion(camera.quaternion).add(gun.position);
    const autoClear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(foreground,camera);
    renderer.autoClear=autoClear;
  }
  const aim=document.getElementById('aim');
  const amber=new T.MeshBasicMaterial({color:0xffba36});
  const hot=new T.MeshBasicMaterial({color:0xfff4bc});
  const cyan=new T.MeshBasicMaterial({color:0x59fff3});
  const flame=glow(0xff6120,1),flare=glow(0xffdd78,1),plane=new T.PlaneGeometry();
  const flash=new T.Mesh(new T.OctahedronGeometry(),hot);
  const ring=new T.RingGeometry(.9,1,32),beam=new T.BoxGeometry();
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),256);
  sparks.frustumCulled=false;
  sparks.count=0;
  const particle=new T.Object3D(),paint=new T.Color(),debris=[];
  scene.add(gun,sparks);
  gun.add(hand,flash);
  gun.visible=false;
  let current=0,cooldown=0,kick=0,marker=0;

  function place(mode,player,camera,ride,avatar,first){
    gun.visible=!!mode;
    if(ride&&ride.mount.visible!==!!mode){
      ride.mount.visible=!!mode;
      ride.refreshPose?.();
    }
    if(!mode)return;
    const spec=weapons[mode];
    if(current!==mode){
      weapons[current].root?.removeFromParent();
      gun.add(spec.root);
      current=mode;
    }
    const close=ride?!ride.root.visible:!avatar;
    const driving=ride&&first;
    const layer=driving?foreground:scene;
    if(gun.parent!==layer)layer.add(gun);
    hand.visible=close||!!ride?.spec.bike;
    arm.visible=close;
    gun.quaternion.copy(camera.quaternion);
    gun.scale.setScalar(driving?.77:close?.84:ride&&!ride.spec.bike?1.38:1);
    if(driving){
      const x=Math.min(.236,.31*camera.aspect);
      gun.position.set(x,-.094,-.49).applyQuaternion(camera.quaternion).add(camera.position);
      gun.rotateY(x*.91);
      gun.rotateX(.047);
    }else if(close){
      const offset=spec.pistol?.42:.33;
      gun.position.set(.18,-.158,-offset).applyQuaternion(camera.quaternion).add(camera.position);
      gun.rotateY(.153);
      gun.rotateX(.059);
    }else if(ride){
      ride.mount.getWorldPosition(gun.position);
    }else{
      gun.position.copy(player);
      gun.position.z+=.75;
      gun.translateX(.5);
      gun.translateZ(-.35);
    }
    if(!ride?.spec.bike||close)gun.translateZ(kick*.054);
    gun.rotateX(kick*.078-Math.PI/2);
    if(ride?.spec.bike&&!close)gun.position.sub(wristOffset.copy(arm.position).applyQuaternion(gun.quaternion));
    flash.visible=kick>.46;
    flash.position.set(0,spec.muzzle+.08,0);
    flash.scale.set(.07,.19,.07).multiplyScalar(kick);
  }

  function effect(mesh,duration,animate){
    scene.add(mesh);
    active.push({mesh,duration,animate,age:0});
  }
  function spark(point,color,size,speed){
    const velocity=new T.Vector3().randomDirection().multiplyScalar(speed);
    velocity.z+=speed*.38;
    debris.push({position:point.clone(),velocity,color,size,life:.28+Math.random()*.34});
  }
  function openWall(point,radius){
    damage.breakAt(point,radius);
    damage.changed=true;
    document.getElementById('restore').hidden=false;
  }
  function impact(point,npc,weapon,camera){
    const blast=weapon.rocket;
    if(npc)npc.flash=1;
    if(!marker||npc||aim.dataset.hit!=='npc'){
      aim.dataset.hit=npc?'npc':'surface';
      marker=.24;
    }
    const halo=new T.Mesh(ring,npc?cyan:amber);
    halo.position.copy(point).lerp(camera.position,.003);
    halo.scale.setScalar(.1);
    effect(halo,blast?.44:.24,u=>{
      halo.quaternion.copy(camera.quaternion);
      halo.scale.setScalar((blast?3.3:npc?.8:.48)*Math.sqrt(u));
    });
    if(blast){
      for(let i=0;i<9;i++){
        const plume=new T.Mesh(plane,i%3?flame:flare);
        const offset=new T.Vector3(Math.cos(i*2.4),Math.sin(i*2.4),0).applyQuaternion(camera.quaternion);
        plume.position.copy(point);
        effect(plume,.46+i*.034,u=>{
          plume.quaternion.copy(camera.quaternion);
          plume.position.copy(point).addScaledVector(offset,Math.sqrt(u)*i*.54).lerp(camera.position,.014);
          plume.position.z+=u*u*3;
          plume.scale.setScalar((12-i*.64)*Math.sin(Math.PI*Math.sqrt(u)));
        });
      }
    }
    for(let i=0;i<(blast?48:weapon.scatter?7:16);i++){
      const color=npc?(i%2?0x50fff2:0xe3ffff):[0xff9832,0xffdf81,0x948477,0xfffce1][i%4];
      spark(point,color,blast?.34:.09,(blast?13:5)*(.3+Math.random()));
    }
  }

  function shoot(camera,weapon,start,dir){
    const origin=camera.position.clone();
    const reach=terrain.trace(origin,dir,110).distance;
    const wall=damage.aim(origin,dir,reach+.03);
    const length=wall?origin.distanceTo(wall):reach;
    const end=wall||origin.clone().addScaledVector(dir,length);
    if(weapon.rocket){
      // Sweep each travelled segment so moving traffic can enter or leave the path.
      const shell=new T.Mesh(ball,amber);
      shell.position.copy(start);
      shell.lookAt(end);
      shell.scale.set(.19,.19,.58);
      const delta=new T.Vector3();
      effect(shell,Math.max(.1,length/48),u=>{
        const next=start.clone().lerp(end,u);
        delta.subVectors(next,shell.position);
        const distance=delta.length();
        const hit=traffic.aim(shell.position,delta.normalize(),distance);
        if(hit||u===1){
          if(hit||wall||reach<110)impact(hit?.point||end,hit?.npc,weapon,camera);
          if(wall&&!hit)openWall(wall,4.8);
          return true;
        }
        shell.position.copy(next);
        spark(next,0xffb342,.13,1.2);
        spark(next,0x998c83,.22,.85);
      });
      return;
    }
    const hit=traffic.aim(origin,dir,length);
    const point=hit?.point||end;
    const trace=new T.Mesh(beam,hot);
    trace.position.lerpVectors(start,point,.5);
    trace.lookAt(point);
    trace.scale.set(.019,.019,start.distanceTo(point));
    effect(trace,.095,u=>{trace.scale.x=trace.scale.y=.019*(1-u)});
    if(hit||wall||reach<110)impact(point,hit?.npc,weapon,camera);
    if(!hit)return wall;
  }

  function fire(camera,mode){
    if(!mode||current!==mode||!gun.visible||cooldown>0)return;
    const weapon=weapons[mode],dir=camera.getWorldDirection(new T.Vector3());
    const start=gun.localToWorld(new T.Vector3(0,weapon.muzzle,0));
    cooldown=weapon.delay;
    kick=1;
    const wall=shoot(camera,weapon,start,dir);
    if(!weapon.scatter)return;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3+Math.random()*.45;
      const spread=new T.Vector3(.048*Math.cos(angle),.036*Math.sin(angle),-1);
      shoot(camera,weapon,start,spread.normalize().applyQuaternion(camera.quaternion));
    }
    if(wall)openWall(wall,1.2);
  }

  function tick(dt,held,camera,mode){
    cooldown=Math.max(0,cooldown-dt);
    const changed=active.length||sparks.count||debris.length||kick||marker;
    kick=Math.max(0,kick-dt*7);
    marker=Math.max(0,marker-dt);
    if(!marker)delete aim.dataset.hit;
    for(let i=active.length-1;i>=0;i--){
      const s=active[i],u=Math.min(1,(s.age+=dt)/s.duration);
      if(s.animate(u)||u===1){
        s.mesh.removeFromParent();
        active.splice(i,1);
      }
    }
    sparks.count=0;
    for(let i=debris.length-1;i>=0;i--){
      const p=debris[i];
      p.life-=dt;
      if(p.life<=0||sparks.count===sparks.instanceMatrix.count){
        debris.splice(i,1);
        continue;
      }
      p.velocity.z-=dt*9;
      p.position.addScaledVector(p.velocity,dt);
      particle.position.copy(p.position);
      particle.rotation.set(p.life*9,i*3,p.life*7);
      const fade=Math.min(1,p.life*4,p.position.distanceTo(camera.position)*.23);
      particle.scale.set(.65,.65,1.7).multiplyScalar(p.size*fade);
      particle.updateMatrix();
      sparks.setMatrixAt(sparks.count,particle.matrix);
      sparks.setColorAt(sparks.count++,paint.setHex(p.color));
    }
    if(sparks.count)sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true;
    if(held)fire(camera,mode);
    return !!(changed||kick);
  }
  function clear(){
    for(const {mesh} of active)mesh.removeFromParent();
    active.length=debris.length=sparks.count=0;
    cooldown=kick=marker=0;
    delete aim.dataset.hit;
    gun.visible=false;
  }
  return {weapons,place,drawGrip,fire,tick,clear};
}
