import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lite } from './quality.js';

export const ink=0x121821,glass=0x1a3649,white=0xf6f3e9,gold=0xffb218,red=0xcb1426;
export const alloy=0xabb4bd,rubber=0x101115,steel=0x39424b,led=0xe9faff,tail=0xff1635;
export const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,lite?12:28,lite?8:18);
export const wheel=new T.CylinderGeometry(.5,.5,1,lite?14:40).rotateZ(Math.PI/2);

// Panoramic skylight for polished paint, glass and metal, also used in the garage.
function skylight(){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);
  for(const [level,color] of [[0,'#629bce'],[.4,'#deeffa'],[.49,'#fffefa'],
    [.51,'#435646'],[.59,'#9aa099'],[1,'#54585c']])g.addColorStop(level,color);
  ctx.fillStyle=g;
  ctx.fillRect(0,0,512,256);
  for(let i=0;i<62;i++){
    ctx.fillStyle=i%3?'#314441':'#192e33';
    ctx.fillRect(i*8.4,115+Math.sin(i*3)*9,4+i%9,20);
  }
  ctx.fillStyle='#ffffff';
  ctx.fillRect(34,60,123,13);
  ctx.fillRect(185,93,201,7);
  const tex=new T.CanvasTexture(canvas);
  tex.mapping=T.EquirectangularReflectionMapping;
  tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
const envMap=lite?null:skylight(),paints=new Map();
function finish(color){
  if(color.isMaterial)return color;
  if(paints.has(color))return paints.get(color);
  const polished=[glass,alloy,red,0x1164a3,white,gold].includes(color);
  const mat=lite?new T.MeshPhongMaterial({color,shininess:polished?50:12,
    specular:polished?0x555555:0x181818}):new T.MeshStandardMaterial({
    color,envMap,envMapIntensity:polished?1.1:.43,
    roughness:color===glass?.085:polished?.21:.64,
    metalness:color===alloy?.84:color===glass?.61:polished?.38:.16
  });
  if(color===led||color===tail)mat.emissive.setHex(color).multiplyScalar(.93);
  paints.set(color,mat);
  return mat;
}

export function workshop(root){
  function part(color,x,y,z,w,d,h,shape=box,parent=root){
    const mesh=new T.Mesh(shape,finish(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,d,h);
    parent.add(mesh);
    return mesh;
  }
  function soft(color,x,y,z,w,d,h,r=.04,parent=root){
    if(lite)return part(color,x,y,z,w,d,h,box,parent);
    return part(color,x,y,z,1,1,1,new RoundedBoxGeometry(w,d,h,2,r),parent);
  }
  function trim(color,r,points,parent=root){
    const line=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return part(color,0,0,0,1,1,1,new T.TubeGeometry(line,points.length*(lite?1:3),r,lite?4:6),parent);
  }
  function badge(text,x,y,z,width){
    const canvas=document.createElement('canvas');
    canvas.width=384;canvas.height=92;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#131b27';ctx.fillRect(0,0,384,92);
    ctx.fillStyle='#f6eecf';ctx.font='bold 59px Arial';ctx.textAlign='center';
    ctx.fillText(text,192,68,345);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const plate=part(new T.MeshBasicMaterial({map}),x,y,z,width,width*.24,1,new T.PlaneGeometry());
    plate.rotation.x=Math.PI/2;
  }
  return {part,soft,trim,badge};
}

// Smooth longitudinal stations with separate end caps for a crisp bonnet edge.
export function shell(stations){
  const section=([y,w,b,t,r])=>{
    const h=t-b;
    return [[0,b],[w*.84,b],[w*.95,b+.1*h],[w,b+.49*h],[w*.985,b+.76*h],
      [r+(w-r)*.48,t-.085*h],[r,t-.024*h],[r*.72,t],[0,t+.014*h]]
      .map(([x,z])=>new T.Vector3(x,y,z));
  };
  const rings=stations.map(section);
  const rails=rings[0].map((_,i)=>new T.CatmullRomCurve3(rings.map(q=>q[i])));
  const segments=stations.length*(lite?1:4),points=[],indices=[],n=16;
  for(let j=0;j<=segments;j++){
    const arc=rails.map(c=>c.getPoint(j/segments));
    const loop=arc.concat(arc.slice(1,-1).reverse().map(v=>new T.Vector3(-v.x,v.y,v.z)));
    for(const p of loop)points.push(...p.toArray());
    if(j)for(let k=0;k<n;k++){
      const a=j*n+k,b=j*n+(k+1)%n;
      indices.push(a-n,a,b,b,b-n,a-n);
    }
  }
  for(const j of [0,segments]){
    const k=points.length/3;
    points.push(...points.slice(j*n*3,(j+1)*n*3));
    for(let i=1;i<n-1;i++){
      if(j)indices.push(k,k+i+1,k+i);
      else indices.push(k,k+i,k+i+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Bake fixed trim into one draw call per finish. Moving groups keep their pivots.
export function combine(group){
  const batches=new Map();
  for(const mesh of group.children){
    if(!mesh.isMesh)continue;
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);
    batches.get(mesh.material).push(mesh);
  }
  for(const [material,meshes] of batches){
    if(meshes.length===1)continue;
    const parts=meshes.map(mesh=>{
      mesh.updateMatrix();
      const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      if(!material.map)g.deleteAttribute('uv');
      mesh.removeFromParent();
      return g.applyMatrix4(mesh.matrix);
    });
    group.add(new T.Mesh(mergeGeometries(parts),material));
  }
}
