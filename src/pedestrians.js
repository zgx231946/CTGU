import * as T from 'three';

// Sidewalk paths run along the outside edge of each carriageway.
// Use one instance buffer for the visible walkers and their moving limbs.
export function pedestrians(scene,paths){
  const walkers=paths.flatMap((points,side)=>{
    const path=new T.CatmullRomCurve3(points);
    const length=path.getLength();
    return Array.from({length:12},(_,i)=>({
      path,length,d:(i+.55+side*.12)*length/12,pace:1.17+.11*(i%4),
      shirt:[0x76a6c6,0xffe6ce,0xd35739,0x6477a8,0xf2b73e][(i+side)%5],
      scale:.94+.035*(i%3),flash:0
    }));
  });
  const bodies=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
    new T.MeshLambertMaterial(),walkers.length*16);
  bodies.frustumCulled=false;
  bodies.count=0;
  bodies.userData.targets=[];
  bodies.receiveShadow=true;
  bodies.layers.set(1);
  scene.add(bodies);
  const pose=new T.Object3D(),frame=new T.Matrix4(),color=new T.Color();
  const bounds=new T.Sphere(new T.Vector3(),1.2);
  const hair=0x251e25,skin=0xe7aa81,jeans=0x213151;
  let current;
  const highlight=new T.Color(0x67faff);
  function piece(paint,x,y,z,w,d,h,tilt=0){
    pose.position.set(x,y,z);
    pose.rotation.x=tilt;
    pose.scale.set(w,d,h);
    pose.updateMatrix();
    bodies.setMatrixAt(bodies.count,pose.matrix.premultiply(frame));
    bodies.userData.targets[bodies.count]=current;
    bodies.setColorAt(bodies.count++,color.setHex(paint).lerp(highlight,current.flash));
  }
  function draw({path,length,d,scale,shirt},eye,frustum){
    const returning=d>length;
    const t=returning?2-d/length:d/length,p=path.getPointAt(t);
    bounds.center.copy(p).z+=.86;
    if(!frustum.intersectsSphere(bounds)||p.distanceToSquared(eye)>95**2)return;
    const dir=path.getTangentAt(t);
    if(returning)dir.negate();
    frame.makeRotationZ(-Math.atan2(dir.x,dir.y)).scale(pose.scale.setScalar(scale)).setPosition(p);
    const phase=d*4.65,bob=.034*Math.abs(Math.cos(phase));
    piece(shirt,0,0,1.16+bob,.223,.147,.37);
    piece(skin,0,.02,1.61+bob,.103,.11,.15);
    piece(hair,0,-.014,1.679+bob,.116,.124,.111);
    piece(0x372f41,0,-.139,1.19+bob,.183,.091,.234);
    for(const s of [-1,1]){
      const step=s*Math.sin(phase),lift=Math.max(0,s*Math.cos(phase));
      const knee=.16*step+.09*lift,foot=.31*step;
      piece(jeans,s*.097,knee/2,.666+bob,.098,.106,.29,knee*2);
      piece(jeans,s*.097,(knee+foot)/2,.275+.06*lift,.076,.077,.243,(foot-knee)*2.5);
      piece(0xffeee2,s*.097,foot+.037,.067+.106*lift,.081,.148,.066);
      piece(shirt,s*.221,-step*.056,1.288+bob,.074,.083,.205,-step*.36);
      piece(skin,s*.228,.032-step*.166,1.006+bob,.052,.06,.18,.23-step*.35);
      piece(skin,s*.228,.084-step*.204,.844+bob,.049,.055,.074);
    }
  }
  function walk(dt,eye,frustum){
    const previous=bodies.count;
    bodies.count=0;
    for(const walker of walkers){
      current=walker;
      walker.flash=Math.max(0,walker.flash-dt*2.5);
      if(!walker.flash)walker.d=(walker.d+walker.pace*dt)%(2*walker.length);
      draw(walker,eye,frustum);
    }
    if(bodies.count){
      bodies.boundingSphere=null;
      bodies.instanceMatrix.needsUpdate=bodies.instanceColor.needsUpdate=true;
    }
    return previous>0||bodies.count>0;
  }
  return {walk,bodies};
}
