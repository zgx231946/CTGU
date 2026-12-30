import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { lite } from './quality.js';
import { skyLight } from './dusk.js';

export const leaves=new Set(['深绿','嫩绿','香樟','松青','银杏','柳叶','花白','春桃','樱花','桃粉']);

// Spring flowers turn into green leaves, then amber and sparse brown crowns.
// Evergreens keep distinct greens even in winter.
export const plantColors={
  '草甸':[0x9dc76b,0x68ae55,0xcbb465,0xb8ad90],
  '草皮':[0x84c95b,0x419749,0xbba653,0xb9af91],
  '条草':[0x6bb64b,0x398044,0xb09048,0x9d927b],
  '坡地':[0x86b957,0x478851,0xb2924d,0x96947f],
  '山林':[0x71ad50,0x397f48,0x996a36,0x61736b],
  '松青':[0x438768,0x257053,0x476c45,0x365b59],
  '香樟':[0x6ba04a,0x358249,0x90812f,0x496b52],
  '深绿':[0x438f58,0x156442,0xbb4b25,0x4c675d],
  '嫩绿':[0x9fd348,0x65b32d,0xed7220,0x947963],
  '银杏':[0xb2d54d,0x86b72e,0xffbd19,0xa08a70],
  '柳叶':[0xaddc5a,0x76aa36,0xde9629,0x8e836c],
  '花白':[0xfff6eb,0x58a031,0xffa83a,0xaf9683],
  '春桃':[0xff87ac,0x65ab40,0xdf5223,0x907563],
  '樱花':[0xffbed6,0x73b044,0xe66b30,0xa28270],
  '桃粉':[0xf36c99,0x50913f,0xbe471e,0x816c60]
};
for(const colors of Object.values(plantColors)){
  for(let i=0;i<4;i++)colors[i]=new T.Color(colors[i]);
}

// Seed each plant by its position so revisiting a bank never changes its shape.
function randomAt(x,y){
  let seed=Math.round(x*8191+y*131071);
  return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

function ripples(){
  const size=128,bytes=new Uint8Array(size*size*4);
  const random=randomAt(17,43);
  const waves=Array.from({length:21},()=>[
    Math.floor(random()*7)-3,1+Math.floor(random()*12),random()*6.28
  ]);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let x=0,y=0;
    for(const [u,v,phase] of waves){
      const f=Math.cos((u*i+v*j)*2*Math.PI/size+phase);
      x+=u*f;
      y+=v*f;
    }
    bytes.set([128+x*2,128+y*1.4,255,255],4*(j*size+i));
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

function batch(scene,shape,material,limit,breakable=false){
  const mesh=new T.InstancedMesh(shape,material,limit);
  mesh.count=0;
  // The reflected camera only needs the main tree crowns and shoreline.
  mesh.layers.set(1);
  mesh.receiveShadow=true;
  if(breakable)scene.userData.damage.register(mesh);
  scene.add(mesh);
  const item=new T.Object3D();
  function put(color,x,y,z,w,d,h,rx=0,ry=0,rz=0){
    if(mesh.count>=limit)return;
    item.position.set(x,y,z);
    item.scale.set(w,d,h);
    item.rotation.set(rx,ry,rz,'ZXY');
    item.updateMatrix();
    mesh.setMatrixAt(mesh.count,item.matrix);
    mesh.setColorAt(mesh.count++,color);
  }
  function finish(){
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  return {mesh,put,finish};
}

// Follow the actual two edges of the exported creek strip, including its bends.
function banks(scene,points){
  const stone=new T.DodecahedronGeometry(1),blade=new T.ConeGeometry(1,1,4).rotateX(Math.PI/2);
  const leaf=new T.CircleGeometry(1,10,.25,5.7);
  const stoneMat=new T.MeshLambertMaterial({flatShading:true}),bladeMat=new T.MeshLambertMaterial();
  const leafMat=new T.MeshLambertMaterial({side:T.DoubleSide});
  const sections=[];
  const random=randomAt(39,26),color=new T.Color();
  for(let k=0;k<points.length;k+=12){
    const rock=batch(scene,stone,stoneMat,500);
    const reed=batch(scene,blade,bladeMat,1600);
    const pad=batch(scene,leaf,leafMat,350);
    for(const [a,b] of [[0,3],[9,6]]){
      const x=points[k+a],y=points[k+a+1],dx=points[k+b]-x,dy=points[k+b+1]-y;
      const length=Math.hypot(dx,dy),sign=a===0?1:-1;
      const nx=-dy*sign/length,ny=dx*sign/length;
      for(let s=.2;s<length;s+=.58+random()*.73){
        const px=x+dx*s/length,py=y+dy*s/length;
        const r=.17+random()*.3;
        rock.put(color.setHex(0xa99e83).multiplyScalar(.43+random()*.66),
          px,py,.14,r*1.63,r,r*.74,random()*.46,0,Math.atan2(dy,dx));
        if(random()<.21){
          for(let j=0;j<14;j++){
            const offset=.13+random()*.42;
            reed.put(color.setHSL(.17+random()*.09,.41,.27+random()*.21),
              px+nx*offset+random()*.5-.25,py+ny*offset+random()*.5-.25,.32,
              .033,.034,.44+random()*.93,random()-.5,random()-.5,random()*6);
          }
        }
        if(random()<.058)for(let j=0;j<7;j++){
          const offset=.54+random()*1.49,r=.09+random()*.17;
          pad.put(color.setHSL(.21+random()*.08,.46,.28+random()*.19),
            px+nx*offset+random()-.5,py+ny*offset+random()-.5,.155+j*.003,r,r,1,0,0,random()*6);
        }
      }
    }
    const bounds=new T.Box3().setFromArray(points.subarray(k,k+12)).expandByScalar(3);
    const meshes=[rock,reed,pad].filter(group=>group.mesh.count>0).map(group=>{
      group.finish();
      return group.mesh;
    });
    sections.push({bounds,meshes});
  }
  scene.userData.bankPlants=season=>{
    bladeMat.color.setHex([0xe0ff9e,0x99ef83,0xff9f53,0xcba883][season]);
    leafMat.visible=season!==3;
    leafMat.color.setHex(season===2?0xf8b359:0xffffff);
  };
  return sections;
}

export function creek(scene,base){
  if(lite){
    // Use the existing river mesh and a small animated ripple shader instead
    // of rendering a second mirrored campus on a CPU rasterizer.
    const clock={value:0};
    base.material=new T.ShaderMaterial({
      side:T.DoubleSide,fog:true,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time:clock,...skyLight},
      vertexShader:`varying vec3 point;
        #include <fog_pars_vertex>
        void main(){
          point=position;
          vec4 mvPosition=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`varying vec3 point;
        #include <fog_pars_fragment>
        uniform float time,daylight;
        uniform vec3 sun,skyTint,glare,waterTone;
        void main(){
          vec3 view=cameraPosition-point;
          float wave=sin(point.y*5.+sin(point.x*1.7+time)+time*2.);
          float ripple=wave*sin(point.y*8.2-point.x*.8-time);
          float shine=pow(1.-abs(normalize(view).z),4.);
          vec3 ray=normalize(vec3(-view.xy,view.z));
          vec3 water=mix(waterTone,skyTint*.67,shine);
          float glint=length((ray-sun+vec3(.17*ripple,0.,0.))*vec3(1.,1.,.45));
          water+=glare*1.65*exp(-glint*9.);
          water+=ripple*(.008+.041*daylight)*(1.-smoothstep(12.,54.,length(view)));
          gl_FragColor=vec4(water,1.);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
    const bounds=[];
    const p=base.geometry.attributes.position.array;
    for(let i=0;i<p.length;i+=12)bounds.push(new T.Box3().setFromArray(p.subarray(i,i+12)));
    return (camera,time,frustum)=>{
      clock.value=time;
      return bounds.some(b=>frustum.intersectsBox(b)&&b.distanceToPoint(camera.position)<55);
    };
  }
  const geom=base.geometry.clone();
  const points=geom.attributes.position.array;
  const elevation=points[2];
  const sections=banks(scene,points);
  geom.translate(0,0,-elevation);
  const water=new Water(geom,{
    textureWidth:512,textureHeight:384,waterNormals:ripples(),distortionScale:1.45,
    sunDirection:skyLight.sun.value,
    waterColor:0x19365b,fog:true,side:T.DoubleSide
  });
  water.position.z=elevation;
  water.material.uniforms.size.value=15;
  water.material.uniforms.sunColor=skyLight.glare;
  water.material.uniforms.waterColor=skyLight.waterTone;
  // Water's shader assumes Y-up. The Blender export and its mirror plane use Z-up.
  water.material.fragmentShader=water.material.fragmentShader
    .replace('worldPosition.xz','worldPosition.xy')
    .replace('noise.xzy * vec3( 1.5, 1.0, 1.5 )','noise.xyz * vec3( 1.1, 1.1, 1.0 )')
    .replace('surfaceNormal.xz','surfaceNormal.xy')
    .replace('float rf0 = 0.3;', 'float rf0 = 0.17;')
    .replace('vec3 outgoingLight = albedo;',`
      vec3 outgoingLight=mix(albedo,waterColor,0.26);
      outgoingLight+=vec3(.75,.91,1.)*smoothstep(.19,.33,noise.y)*.12;`);
  water.receiveShadow=true;
  scene.add(water);
  // Water projects the last mirror image in world space. Let ripples animate
  // every frame but avoid rendering the whole campus twice for tiny motions.
  const reflect=water.onBeforeRender;
  const last=new T.Vector3(),orientation=new T.Quaternion();
  let stamp=-Infinity;
  water.onBeforeRender=(renderer,scene,camera)=>{
    const now=performance.now();
    const moved=last.distanceToSquared(camera.position);
    const turn=1-Math.abs(orientation.dot(camera.quaternion));
    if(now-stamp<350&&moved<.0001&&turn<1e-8)return;
    if(now-stamp<66&&moved<4&&turn<.001)return;
    reflect(renderer,scene,camera);
    last.copy(camera.position);
    orientation.copy(camera.quaternion);
    stamp=now;
  };
  return (camera,time,frustum)=>{
    let near=false;
    for(const {bounds,meshes} of sections){
      const visible=frustum.intersectsBox(bounds);
      const distance=visible?bounds.distanceToPoint(camera.position):Infinity;
      for(const mesh of meshes)mesh.visible=distance<165;
      if(distance<105)near=true;
    }
    water.visible=near;
    base.visible=!near;
    if(!near)stamp=-Infinity;
    water.material.uniforms.time.value=time;
    return near;
  };
}

// Find connected crowns without assuming a fixed number of rings per tree.
function crowns(items){
  const result=[];
  for(const {name,coords:p,indices} of items){
    const parent=Int32Array.from({length:p.length/3},(_,i)=>i);
    function root(i){
      while(i!==parent[i])i=parent[i]=parent[parent[i]];
      return i;
    }
    for(let i=0;i<indices.length;i+=3){
      const a=root(indices[i]);
      parent[root(indices[i+1])]=a;
      parent[root(indices[i+2])]=a;
    }
    const bounds=new Map(),v=new T.Vector3();
    for(let i=0;i<parent.length;i++){
      const key=root(i);
      if(!bounds.has(key))bounds.set(key,new T.Box3());
      bounds.get(key).expandByPoint(v.fromArray(p,i*3).multiplyScalar(.001));
    }
    for(const box of bounds.values()){
      const size=box.getSize(new T.Vector3()),r=(size.x+size.y)/4;
      if(r<.7||size.z<1.5||r>12)continue;
      const {x,y,z}=box.getCenter(new T.Vector3());
      result.push({x,y,z,r,h:size.z/2,name});
    }
  }
  return result;
}

function leafTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),random=randomAt(7,33);
  for(let i=0;i<310;i++){
    const a=i*2.4,r=Math.sqrt(random())*57;
    const value=Math.floor(152+random()*103);
    ctx.fillStyle='rgb('+value+','+value+','+value+')';
    ctx.beginPath();
    ctx.ellipse(64+r*Math.cos(a),64+r*Math.sin(a),3+random()*6,2+random()*2,a,0,Math.PI*2);
    ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// One instanced strip of crossed grass tufts per nearby planting, with
// spring wildflowers. Use the flat meadow only, leaving paving and water clear.
function meadow(scene){
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=96;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.42});
  const patches=batch(scene,new T.PlaneGeometry().rotateX(Math.PI/2),mat,lite?250:800);
  patches.mesh.receiveShadow=false;
  function season(index){
    mat.visible=index!==3;
    if(!mat.visible)return;
    const rand=randomAt(36,7);
    const blades=ctx.createLinearGradient(0,12,0,96);
    blades.addColorStop(0,['#a6db43','#7fc147','#e6b953'][index]);
    blades.addColorStop(1,['#3b671f','#264b19','#684824'][index]);
    ctx.clearRect(0,0,256,96);
    for(let i=0;i<240;i++){
      const x=rand()*256,y=12+rand()*70,bend=rand()*26-13;
      ctx.fillStyle=blades;
      ctx.beginPath();
      ctx.moveTo(x,96);
      ctx.lineTo(x+bend,y);
      ctx.lineTo(x+5,96);
      ctx.fill();
      if(index!==0||i%7)continue;
      ctx.fillStyle=['#fff8d2','#ffb5dc','#ffda52'][i%3];
      ctx.beginPath();
      ctx.arc(x+bend,y,4+rand()*5,0,2*Math.PI);
      ctx.fill();
    }
    map.needsUpdate=true;
  }
  const color=new T.Color();
  function plant(x,y,rand){
    if(!mat.visible||patches.mesh.count>=patches.mesh.instanceMatrix.count)return;
    const ground=scene.userData.terrain.height(x,y,0);
    if(ground===null||Math.abs(ground)>.01)return;
    for(let i=0;i<5;i++){
      const a=i*1.26+rand(),d=.55+rand()*.85,h=.17+rand()*.17;
      const px=x+d*Math.cos(a),py=y+d*Math.sin(a);
      color.setScalar(.55+rand()*.49);
      for(const angle of [a,a+1.57])patches.put(color,px,py,h*.48,1.13,1,h,0,0,angle);
    }
  }
  return {mesh:patches.mesh,finish:patches.finish,plant,season};
}

// At campus scale each crown spans only a few pixels.
function distantTrees(group,trees,cut){
  const material=new T.MeshLambertMaterial();
  material.onBeforeCompile=cut;
  const canopy=batch(group,new T.OctahedronGeometry(1),material,trees.length);
  return season=>{
    canopy.mesh.count=0;
    for(const {x,y,z,r,h,name} of trees){
      canopy.put(plantColors[name][season],x,y,z,r,r,h);
    }
    canopy.finish();
  };
}

export function woodland(scene,items,cut){
  const all=crowns(items);
  const overview=lite?distantTrees(scene.userData.overview,all,cut):null;
  const grass=meadow(scene);
  let season=0;
  const cluster=new T.PlaneGeometry(1,1,lite?1:2,lite?1:2);
  const p=cluster.attributes.position;
  if(!lite)for(let i=0;i<p.count;i++)p.setZ(i,-.57*(p.getX(i)**2+p.getY(i)**2));
  cluster.computeVertexNormals();
  const foliage=batch(scene,cluster,new T.MeshLambertMaterial({
    map:leafTexture(),side:T.DoubleSide,alphaTest:.41
  }),lite?420:9600,true);
  // Draw opaque canopy cores first so hidden layers of leaves fail the depth test.
  foliage.mesh.renderOrder=2;
  foliage.mesh.receiveShadow=false;
  const branch=batch(scene,new T.CylinderGeometry(.43,1,1,lite?3:6,1,true).rotateX(Math.PI/2),
    new T.MeshLambertMaterial(),lite?240:2800,true);
  const bark=new T.Color(0x725039),shade=new T.Color();
  const last=new T.Vector3(Infinity,0,0);
  function draw(position){
    if(last.distanceTo(position)<(lite?8:18))return;
    last.copy(position);
    grass.mesh.count=branch.mesh.count=foliage.mesh.count=0;
    const nearby=[];
    for(const crown of all){
      const d=position.distanceToSquared(crown);
      if(d<(lite?36:80)**2)nearby.push({crown,d});
    }
    nearby.sort((a,b)=>a.d-b.d);
    for(const {crown,d:distance} of nearby){
      if(foliage.mesh.count>=foliage.mesh.instanceMatrix.count)break;
      const {x,y,z,r,h,name}=crown;
      const color=plantColors[name][season];
      const sparse=season===3&&color.r>color.g;
      const random=randomAt(x,y);
      if(distance<32**2)grass.plant(x,y,randomAt(y,x));
      for(let i=0;i<4;i++){
        const a=i*1.57+random()*.9;
        const length=Math.hypot(h*.95,r*.73);
        branch.put(bark,x+.34*r*Math.cos(a),y+.34*r*Math.sin(a),z-h*.85,
          .055*r,.055*r,length,0,Math.atan2(r*.73,h*.95),a);
      }
      const n=sparse?3:lite?10:distance<36**2?50:distance<54**2?22:10;
      for(let i=0;i<n;i++){
        const a=i*2.4+random()*.55,t=2*(i+.5)/n-1;
        const spread=r*Math.sqrt(1-t*t)*(1+random()*.2);
        const w=r*((sparse?.34:lite?1.02:.66)+random()*.37);
        shade.copy(color).multiplyScalar(.84+.38*t+random()*.72);
        foliage.put(shade,x+Math.cos(a)*spread,y+Math.sin(a)*spread,z+h*t,
          w,w*(.8+.43*random()),w,Math.acos(t)+random()*.55-.27,0,a+1.57);
      }
    }
    grass.finish();
    branch.finish();
    foliage.finish();
  }
  draw.season=index=>{
    season=index;
    last.x=Infinity;
    grass.season(index);
    overview?.(index);
    scene.userData.bankPlants?.(index);
  };
  return draw;
}
