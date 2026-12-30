import * as T from 'three';
import { runningLights } from './street.js';
import { pedestrians } from './pedestrians.js';
import { workshop, shell, combine, alloy, rubber, glass, ink, led, tail, wheel, steel } from './coachwork.js';

// Identify the exported blocks by their measured dimensions, even when the
// exporter has batched car bodies together with street lights of the same paint.
export function extractTraffic(items){
  const lanes=[],paths=[],cars=[];
  for(const item of items){
    const {coords:p,indices,name}=item;
    if(name==='柏油'&&(p[2]===321||p[2]===324)){
      const lane=[],path=[];
      for(let i=0;i<p.length;i+=12){
        // Each exported strip spans two lanes. Follow the inner lane, easing
        // back to the midpoint at both turns to leave room for the chassis.
        const y=(p[i+1]+p[i+10])/2000;
        const f=.5+.225*T.MathUtils.smoothstep(Math.min(y+291,337-y),0,18);
        const x=T.MathUtils.lerp(p[i],p[i+9],f)/1000;
        if(y>=-291&&y<=337){
          lane.push(new T.Vector3(x,y,.327));
          const curb=new T.Vector3(p[i]-p[i+9],p[i+1]-p[i+10],0).setLength(.58);
          path.push(curb.add(new T.Vector3(p[i]/1000,p[i+1]/1000,(p[2]-75)/1000)));
        }
      }
      if(lane.length>100){
        lanes.push(lane);
        paths.push(path);
      }
    }
    if(!['校红','金属','白石','瓷白','黛瓦','玻璃','淡灰'].includes(name))continue;
    const remove=new Set();
    for(let i=0;i+23<p.length;i+=3){
      const bottom=p[i+2],top=p[i+14];
      const size=bottom===490&&top===1350?[1860,4500]:
        bottom===1350&&top===1970?[1760,2800]:bottom===1980&&top===2030?[1720,2000]:null;
      if(!size)continue;
      if(Math.abs(Math.hypot(p[i+3]-p[i],p[i+4]-p[i+1])-size[0])>2||
         Math.abs(Math.hypot(p[i+9]-p[i],p[i+10]-p[i+1])-size[1])>2)continue;
      if(bottom===490)cars.push(name);
      for(let j=0;j<8;j++)remove.add(i/3+j);
      i+=21;
    }
    if(remove.size) item.indices=indices.filter(i=>!remove.has(i));
  }
  return {lanes,paths,cars};
}

function trafficModel(tall){
  const root=new T.Group(),{part,soft}=workshop(root);
  const paint=new T.MeshStandardMaterial({roughness:.27,metalness:.2});
  const top=tall?1.56:1.367;
  part(paint,0,0,0,1,1,1,shell([
    [-2.16,.823,.242,.789,.74],[-1.75,.926,.19,.93,.817],
    [.992,.922,.19,.864,.8],[1.884,.911,.21,.735,.755],[2.14,.779,.243,.661,.702]
  ]));
  part(glass,0,0,0,1,1,1,shell([
    [tall?-1.93:-1.61,.762,.891,.938,.687],[-.98,.84,.895,top-.028,.668],
    [.17,.839,.851,top,.691],[1.14,.752,.803,.895,.613]
  ]));
  soft(paint,0,-.39,top,1.354,1.283,.079);
  soft(ink,0,2.131,.454,1.2,.081,.212);
  for(const z of [.386,.441,.496])part(steel,0,2.176,z,1.08,.015,.018);
  soft(ink,0,-2.161,.382,1.57,.082,.106);
  soft(ink,0,-2.164,.681,1.545,.067,.15);
  part(alloy,0,-2.178,.514,.45,.046,.122);
  for(const s of [-1,1]){
    soft(led,s*.581,2.116,.601,.398,.091,.076);
    soft(tail,s*.564,-2.203,.687,.471,.026,.072);
    part(alloy,s*.618,-2.212,.305,.137,.101,.101,wheel).rotation.z=Math.PI/2;
    part(ink,s*.958,.012,.249,.07,1.934,.102);
    part(alloy,s*.92,-.575,.769,.031,.181,.039);
    part(ink,s*.781,-.419,(.88+top)/2,.079,.107,top-.856).rotation.y=-s*.26;
    soft(paint,s*.955,.647,.961,.202,.136,.11);
    for(const y of [-1.365,1.321]){
      part(rubber,s*.873,y,.337,.238,.668,.668,wheel);
      part(alloy,s*.994,y,.337,.031,.474,.474,wheel);
      part(steel,s*1.017,y,.337,.025,.355,.355,wheel);
    }
  }
  runningLights(part,2.14,-2.16);
  combine(root);
  return {root,paint};
}

const colors=[0x974037,0x396280,0x606870,0xe7e1cf,0xb4babc,0x253744,0xe9edf0,0x24766c];
export function traffic(scene,{lanes,paths,cars}){
  if(lanes.length!==2||!cars.length)throw new Error('大学路车道或车辆数据不完整');
  const [north,south]=lanes;
  const {walk,bodies}=pedestrians(scene,paths);
  function onRoad(point){
    return lanes.some(lane=>lane.some(p=>Math.abs(p.y-point.y)<3&&Math.abs(p.x-point.x)<7));
  }
  function bend(a,b,sign){
    const mid=a.clone().lerp(b,.5);
    mid.y+=sign*5.25;
    return mid;
  }
  const route=new T.CatmullRomCurve3([...north,bend(north.at(-1),south[0],1),
    ...south,bend(south.at(-1),north[0],-1)],true);
  route.arcLengthDivisions=2400;
  const length=route.getLength(),at=d=>route.getPointAt((d/length+1)%1);
  const entries=cars.map((_,i)=>({
    d:(i+.45)*length/cars.length,pace:7+i%5,speed:7,position:new T.Vector3(),dir:new T.Vector3(),
    color:new T.Color(colors[i%colors.length]),group:i%2,flash:0
  }));
  const visibleCars=[[],[]],highlight=new T.Color(0x67faff),paintColor=new T.Color();
  const batches=[false,true].map((tall,g)=>{
    const {root,paint}=trafficModel(tall);
    root.updateMatrixWorld();
    return root.children.map(({geometry,material,matrix})=>{
      const geo=geometry.clone().applyMatrix4(matrix);
      const mesh=new T.InstancedMesh(geo,material,Math.ceil((cars.length-g)/2));
      mesh.userData.targets=visibleCars[g];
      mesh.frustumCulled=false;
      mesh.receiveShadow=true;
      scene.add(mesh);
      if(material===paint)mesh.setColorAt(0,entries[g].color);
      return mesh;
    });
  });
  // Resolve a rendered instance to its owner before the next visibility pass
  // compacts the buffers. Moving meshes cannot reuse stale bounding spheres.
  const targets=[bodies,...batches.flat().filter(m=>!m.material.transparent)],ray=new T.Raycaster();
  ray.layers.enable(1);
  function aim(origin,dir,limit){
    ray.set(origin,dir);
    ray.far=limit;
    const hit=ray.intersectObjects(targets,false)[0];
    if(hit)return {point:hit.point,npc:hit.object.userData.targets[hit.instanceId]};
  }
  function blocked(x,y,margin){
    return entries.some(({position:p,dir:v})=>{
      const dx=x-p.x,dy=y-p.y;
      return Math.abs(dx*v.x+dy*v.y)<2.18+margin&&Math.abs(dx*v.y-dy*v.x)<1+margin;
    });
  }
  const spokes=new T.InstancedMesh(new T.BoxGeometry(.019,.408,.044),new T.MeshLambertMaterial({color:alloy}),cars.length*12);
  const shadows=new T.InstancedMesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({
    color:0x15202b,transparent:true,opacity:.32,depthWrite:false
  }),cars.length);
  for(const mesh of [spokes,shadows]){
    mesh.frustumCulled=false;
    scene.add(mesh);
  }
  const matrix=new T.Matrix4(),local=new T.Matrix4();
  const footprint=new T.Vector3(1.24,2.51,1);
  const bounds=new T.Sphere(new T.Vector3(),3);
  function update(dt,player,margin,frustum){
    let visible=false;
    for(const [i,car] of entries.entries()){
      const {position:p,dir:v}=car;
      car.flash=Math.max(0,car.flash-dt*2.5);
      const gap=(entries[(i+1)%entries.length].d-car.d+length)%length;
      let room=gap-6;
      if(player&&player.z<3){
        const dx=player.x-p.x,dy=player.y-p.y;
        const ahead=dx*v.x+dy*v.y;
        if(ahead>0&&Math.abs(dx*v.y-dy*v.x)<1.18+margin)room=Math.min(room,ahead-3-margin);
      }
      const bend=Math.abs(v.y)<.76;
      const target=Math.max(0,Math.min(bend?4.2:car.pace,room*1.19));
      car.speed=T.MathUtils.damp(car.speed,target,target<car.speed?6:1.7,dt);
      car.d=(car.d+Math.min(car.speed*dt,Math.max(0,room)))%length;
      p.copy(at(car.d));
      v.subVectors(at(car.d+1),at(car.d-1)).normalize();
      bounds.center.copy(p);
      if(frustum.intersectsSphere(bounds))visible=true;
    }
    // Draw one last frame when the final car leaves the view.
    return visible||shadows.count>0;
  }
  function draw(frustum){
    for(const batch of batches)for(const mesh of batch)mesh.count=0;
    shadows.count=spokes.count=0;
    for(const car of entries){
      const {position:p,dir:v}=car;
      bounds.center.copy(p);
      if(!frustum.intersectsSphere(bounds))continue;
      matrix.makeRotationZ(-Math.atan2(v.x,v.y)).setPosition(p);
      visibleCars[car.group][batches[car.group][0].count]=car;
      for(const mesh of batches[car.group]){
        if(mesh.instanceColor)mesh.setColorAt(mesh.count,paintColor.copy(car.color).lerp(highlight,car.flash));
        mesh.setMatrixAt(mesh.count++,matrix);
      }
      shadows.setMatrixAt(shadows.count++,local.copy(matrix).scale(footprint));
      for(let w=0;w<4;w++)for(let j=0;j<3;j++){
        local.makeRotationX(j*Math.PI/3-car.d/.337);
        local.setPosition(w%2?1.037:-1.037,w<2?1.321:-1.365,.337);
        spokes.setMatrixAt(spokes.count++,local.premultiply(matrix));
      }
    }
    spokes.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    for(const batch of batches)for(const mesh of batch){
      mesh.boundingSphere=null;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  update(0,null,0,new T.Frustum());
  function startPoint(){
    for(let y=109;y>=60;y-=6){
      if(!blocked(-299,y,4))return new T.Vector3(-299,y,.321);
    }
    return new T.Vector3(-308,107,.324);
  }
  return {blocked,update,draw,startPoint,walk,onRoad,aim};
}
