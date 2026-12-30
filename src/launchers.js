import * as T from 'three';

export function launchers(scene){
  const {terrain,damage}=scene.userData;
  const gun=new T.Group(),active=[];
  const sphere=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry();
  const blue=new T.MeshPhongMaterial({color:0x38cdfd,emissive:0x156188,transparent:true,opacity:.72});
  const yellow=new T.MeshBasicMaterial({color:0xffda43});
  const rim=new T.MeshPhongMaterial({color:0xff7042});
  const body=new T.MeshPhongMaterial({color:0xf7ffff});
  const barrel=new T.Mesh(new T.CylinderGeometry(.09,.135,.5,12).rotateX(Math.PI/2),body);
  const muzzle=new T.Mesh(new T.TorusGeometry(.105,.04,8,20),rim);
  muzzle.position.z=-.26;
  const tank=new T.Mesh(sphere,blue);
  tank.position.set(0,.11,.07);
  tank.scale.set(.095,.095,.17);
  gun.add(barrel,muzzle,tank);
  scene.add(gun);
  let cooldown=0;

  function place(mode,player,camera,ride,avatar,first){
    gun.visible=!!mode;
    if(!mode)return;
    tank.material=mode===1?blue:yellow;
    gun.quaternion.copy(camera.quaternion);
    const close=ride?!ride.root.visible:!avatar;
    gun.scale.setScalar(close?.54:ride?1.7:1);
    if(ride&&first){
      // Mount above the dashboard so the driver's hands stay visible.
      gun.position.set(.22,-.105,-.56).applyQuaternion(camera.quaternion).add(camera.position);
    }else if(close){
      gun.position.set(.22,-.16,-.46).applyQuaternion(camera.quaternion).add(camera.position);
    }else{
      gun.position.copy(player);
      gun.position.z+=ride?ride.spec.eye+.63:.69;
      gun.translateX(.54);
      gun.translateZ(ride?-.26:-.35);
    }
  }
  function fire(camera,mode){
    if(!mode||cooldown>0)return;
    cooldown=mode===1?.25:.64;
    const dir=camera.getWorldDirection(new T.Vector3()),origin=camera.position;
    const reach=terrain.trace(origin,dir,110).distance;
    const hit=damage.aim(origin,dir,reach+.08);
    const end=hit||origin.clone().addScaledVector(dir,reach);
    const start=gun.localToWorld(new T.Vector3(0,0,-.33));
    const orb=new T.Mesh(mode===1?sphere:star,mode===1?blue:yellow);
    orb.scale.setScalar(mode===1?.19:.36);
    orb.position.copy(start);
    scene.add(orb);
    active.push({orb,start,end,mode,hit,t:0,duration:Math.max(.13,start.distanceTo(end)/(mode===1?34:70))});
  }
  const star=new T.OctahedronGeometry();
  function burst(shot){
    const {hit,end,mode}=shot;
    if(hit){
      damage.breakAt(hit,mode===1?2.3:4.8);
      damage.changed=true;
      document.getElementById('restore').hidden=false;
    }
    const cloud=new T.Group();
    cloud.position.copy(end);
    for(let i=0;i<22;i++){
      const piece=new T.Mesh(mode===1?sphere:cube,i%3===0?body:mode===1?blue:yellow);
      const a=i*2.4,r=1+Math.random()*5;
      piece.userData.velocity=new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,Math.random()*8-2);
      cloud.add(piece);
    }
    scene.add(cloud);
    active.push({orb:cloud,t:0,duration:.68});
  }
  function tick(dt,held,camera,mode){
    cooldown=Math.max(0,cooldown-dt);
    if(held)fire(camera,mode);
    const changed=active.length>0;
    for(let i=active.length-1;i>=0;i--){
      const s=active[i],u=(s.t+=dt)/s.duration;
      if(u>=1){
        s.orb.removeFromParent();
        active.splice(i,1);
        if(s.end)burst(s);
      }else if(s.end){
        s.orb.position.lerpVectors(s.start,s.end,u);
        s.orb.rotation.z+=dt*8;
      }else for(const piece of s.orb.children){
        piece.position.copy(piece.userData.velocity).multiplyScalar(s.t);
        piece.position.z-=6*s.t*s.t;
        piece.rotation.x+=dt*7;
        piece.scale.setScalar(.22*(1-u));
      }
    }
    return changed;
  }
  function clear(){
    for(const shot of active)shot.orb.removeFromParent();
    active.length=0;
    cooldown=0;
    gun.visible=false;
  }
  return {place,fire,tick,clear};
}
