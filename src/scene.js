import * as T from 'three';
import { terrain } from './terrain.js';
import { damage } from './damage.js';
import { creek, leaves, plantColors, woodland } from './landscape.js';
import { extractTraffic, traffic } from './traffic.js';
import { campusMap } from './radar.js';
import { lite } from './quality.js';
import { outdoorSky, finishExterior, outskirts, shadeCrowns } from './dusk.js';
import { boulevard } from './street.js';

const palette = {};
for (const [name, hex] of Object.entries({
  '溪流':0x41b9c7, '湖岸':0x83dbd5, '湖蓝':0x478295, '玻璃':0x275269,
  '天光':0x81bbca, '石板':0xd9d5cb, '金属':0x476272, '瓷白':0xfffcf1
})) palette[name] = new T.Color(hex).toArray();

function texture(size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'));
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = lite?1:4;
  return tex;
}

function shadowSpot(ctx, x, y, w, h, opacity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const g = ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0, `rgba(35,48,44,${opacity})`);
  g.addColorStop(1, 'rgba(35,48,44,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

// A soft footprint under trees and furniture complements the directional shadow map.
function contactMap(inside, trees) {
  return texture(2048, ctx => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,2048,2048);
    if (!inside) {
      ctx.translate(800,948);
      for (const [x,y,r] of trees) {
        shadowSpot(ctx,x,-y,r*1.3,r*1.3,.76);
        if(lite)shadowSpot(ctx,x+1,9-y,r,2*r,.62);
      }
      return;
    }
    ctx.scale(2048/26,2048/30);
    ctx.translate(13,15);
    ctx.fillStyle = '#e4e5e7';
    ctx.fillRect(-13,-15,26,30);
    for (let i=-14;i<15;i++) {
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath();
      ctx.moveTo(-13,i);
      ctx.lineTo(-7,i+2);
      ctx.lineTo(-7,i+2.92);
      ctx.lineTo(-13,i+.92);
      ctx.fill();
    }
    for (const [x,y,w,d] of window.campus.obstacles) {
      shadowSpot(ctx,x,-y,w*.9+.4,d*.8+.55,.42);
      ctx.fillStyle = '#49362a33';
      ctx.fillRect(x-w*.48,-y-d*.46,w*.96,d*.92);
    }
  });
}

function windowView() {
  return texture(1024,ctx => {
    const sky=ctx.createLinearGradient(0,0,0,1024);
    sky.addColorStop(0,'#a4d7f3');
    sky.addColorStop(.69,'#fffdf0');
    sky.addColorStop(1,'#c4ddac');
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,1024,1024);
    for(let i=0;i<130;i++) {
      ctx.fillStyle=['#95bc9666','#619e9066','#b4d87966','#f3da7c66'][i%4];
      ctx.beginPath();
      ctx.arc(i*71%1024,930+180*Math.cos(i*.8),60+38*Math.sin(i),0,Math.PI*2);
      ctx.fill();
    }
  });
}

function sign(scene, text, x, y, z, width, facing=0) {
  const map=texture(512,ctx=>{
    ctx.fillStyle='#fffef1';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='600 50px Microsoft YaHei';
    ctx.scale(1,4.9);
    ctx.fillText(text,256,52,485);
  });
  const obj=new T.Mesh(new T.PlaneGeometry(width,width/4.9),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  obj.rotation.order='ZXY';
  obj.rotation.set(Math.PI/2,0,facing);
  obj.position.set(x,y,z);
  scene.add(obj);
}

function indoorSigns(scene) {
  sign(scene,'2F   |   开 放 阅 览 区',0,-11.39,3.11,3.1);
  sign(scene,'2F   |   开 放 阅 览 区',0,-11.21,3.11,3.1,Math.PI);
  sign(scene,'三 峡 大 学   ·   图 书 馆',0,-14.77,2.16,4.9,Math.PI);
  for (let i=0;i<5;i++) {
    const y=-6.5+i*4;
    sign(scene,'0'+(i+1)+'  /  BOOKS',3.217,y,1.68,.49,-Math.PI/2);
  }
  for (const [x, name] of [[-4.7,'←  自习阅览区'],[4.7,'开架书区  →']]) {
    const mesh=new T.Mesh(new T.BoxGeometry(2.2,.07,.51),new T.MeshBasicMaterial({color:0x166859}));
    mesh.position.set(x,-7.98,2.99);
    scene.add(mesh);
    sign(scene,name,x,-8.02,2.99,2);
  }
}

function decodeBase64(encoded){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded);
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}

async function unzip(encoded) {
  const bytes = decodeBase64(encoded);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  // Undo the byte planes and signed delta encoding in model.py.
  const p=new Uint8Array(await new Response(stream).arrayBuffer());
  const n=p.length/4,delta=new Int32Array(n);
  for(let i=0;i<n;i++){
    const u=p[i]|(p[i+n]<<8)|(p[i+2*n]<<16)|(p[i+3*n]<<24);
    delta[i]=(u>>>1)^-(u&1);
  }
  return delta;
}

// Share the building buffers, omitting sub-pixel trim on the overview map.
function distantBuildings(geometry){
  const far=new T.BufferGeometry(),indices=[];
  for(const [name,attr] of Object.entries(geometry.attributes))far.setAttribute(name,attr);
  const p=geometry.attributes.position,idx=geometry.index.array;
  const triangle=new T.Triangle();
  for(let i=0;i<idx.length;i+=3){
    triangle.setFromAttributeAndIndices(p,idx[i],idx[i+1],idx[i+2]);
    if(triangle.getArea()>=.75)indices.push(idx[i],idx[i+1],idx[i+2]);
  }
  far.setIndex(indices);
  return far;
}

// The exterior is exported by material. Split the campus-wide solid mesh
// into tiles so both the camera and the shadow pass can cull distant blocks.
// Only the indices are partitioned. Vertex buffers stay shared across tiles.
function addTiles(scene,geometry,material,ground=false) {
  const size=lite?40:96;
  const tiles=new Map(), p=geometry.attributes.position.array;
  const indices=geometry.index.array, point=new T.Vector3();
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const x=Math.floor((p[a]+p[b]+p[c])/(3*size));
    const y=Math.floor((p[a+1]+p[b+1]+p[c+1])/(3*size));
    const id=x+1024*y;
    let tile=tiles.get(id);
    if(!tile){
      tile={bounds:new T.Box3(),indices:[]};
      tiles.set(id,tile);
    }
    tile.indices.push(indices[i],indices[i+1],indices[i+2]);
    tile.bounds.expandByPoint(point.fromArray(p,a));
    tile.bounds.expandByPoint(point.fromArray(p,b));
    tile.bounds.expandByPoint(point.fromArray(p,c));
  }
  for(const {bounds,indices} of tiles.values()){
    const part=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(geometry.attributes))part.setAttribute(name,attr);
    part.setIndex(new T.BufferAttribute(new Uint32Array(indices),1));
    part.boundingBox=bounds;
    part.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(part,material);
    mesh.castShadow=mesh.receiveShadow=!lite;
    if(!ground)scene.userData.damage.register(mesh);
    (scene.userData.detail??scene).add(mesh);
  }
}

export async function loadScene(inside) {
  const scene = new T.Scene();
  if (!inside){
    scene.userData.damage=damage();
    scene.userData.terrain=terrain(scene.userData.damage);
    if(lite){
      scene.userData.detail=new T.Group();
      scene.userData.overview=new T.Group();
      scene.add(scene.userData.detail,scene.userData.overview);
    }
  }
  const {parts,data} = inside ? window.campus.inside : window.campus.outside;
  const stream = await unzip(data);
  const groups = new Map(), trees = [];
  let pos=0;
  for (const [name,n,m] of parts) {
    const coords=stream.subarray(pos,pos+3*n);
    pos+=3*n;
    const indices=stream.subarray(pos,pos+m);
    pos+=m;
    for (let i=3;i<coords.length;i++) coords[i]+=coords[i-3];
    for (let i=1;i<m;i++) indices[i]+=indices[i-1];
    if (name==='树干') {
      for (let i=0;i+35<coords.length;i+=36) {
        trees.push([coords[i]/1000,coords[i+1]/1000,Math.max(2.3,(coords[i+20]-coords[i+2])*.00092)]);
      }
    }
    let type='solid';
    if(!inside&&leaves.has(name))type='canopy';
    if(!inside&&['波光','湖岸'].includes(name)&&coords[2]===143)continue;
    if (inside && ['地砖','板缝','浅铝'].includes(name) && coords[2]<=0) type='floor';
    if (!inside && ['草甸','石板','溪流','草皮','条草','支路','柏油','坡地'].includes(name) && coords[2]<1000) type='ground';
    if(!inside&&name==='溪流'&&coords[2]===132)type='creek';
    if (['窗景','灯管','隔断'].includes(name)) type=name;
    if (!inside && name==='校红') type='text'+pos;
    if (!groups.has(type)) groups.set(type,[]);
    groups.get(type).push({name,coords,indices});
  }

  if(!inside){
    const items=[...groups.values()].flat();
    scene.userData.traffic=traffic(scene,extractTraffic(items));
    scene.userData.lamps=boulevard(scene,items);
    scene.userData.map=campusMap(items);
  }
  const contact=contactMap(inside,trees);
  const planting=[];
  for (const [type,items] of groups) {
    const vertices=items.reduce((k,a)=>k+a.coords.length/3,0);
    const xyz=new Float32Array(vertices*3), colors=new Float32Array(vertices*3);
    const colorAttr=new T.BufferAttribute(colors,3);
    const idx=new Uint32Array(items.reduce((k,a)=>k+a.indices.length,0));
    const ground=type==='ground'||type==='floor'||type==='creek';
    const finish=!inside&&(type==='ground'||type==='solid')?new Uint8Array(vertices):null;
    const uv=ground||type==='窗景'? new Float32Array(vertices*2):null;
    let i=0,j=0;
    for (const {name,coords,indices} of items) {
      const base=i;
      const [r,g,b]=palette[name]??window.campus.colors[name];
      const shades=!inside&&plantColors[name]?new Float32Array(coords.length/3):null;
      if(shades)planting.push({name,base,shades,colorAttr});
      for (const k of indices) idx[j++]=k+i;
      const glass=['湖蓝','玻璃','天光'].includes(name);
      if(finish){
        // All six exported bridge decks share the same two base elevations in mm.
        const deck=name==='白石'&&(coords[2]===164||coords[2]===214);
        let code=deck?2:Number(glass);
        if(ground)code=name==='柏油'?1:name==='石板'||name==='支路'?2:0;
        if(code)finish.fill(code,i,i+coords.length/3);
      }
      for (let k=0;k<coords.length;k+=3,i++) {
        const x=xyz[i*3]=coords[k]/1000;
        const y=xyz[i*3+1]=coords[k+1]/1000;
        const z=xyz[i*3+2]=coords[k+2]/1000;
        let f=1;
        if(type==='canopy')f=.66+.18*Math.sin(x*11+y*22)+.32*Math.min(1,z*.13);
        if (type==='solid') {
          f=inside ? .69+.31*Math.min(1,z*1.35) : .75+.25*Math.min(1,z*.12);
          if (glass) f*=.84+.34*Math.sin((x+y)*.14+z*.32)+z*.014;
        }
        if(shades)shades[i-base]=f;
        colors[i*3]=r*f;
        colors[i*3+1]=g*f;
        colors[i*3+2]=b*f;
        if (uv) {
          uv[i*2]=inside?x/26+.5:(800+x)/2048;
          uv[i*2+1]=inside?y/30+.5:(1100+y)/2048;
          if (type==='窗景') {
            uv[i*2]=(x+y)/8;
            uv[i*2+1]=(z-.77)/2.82;
          }
        }
      }
      if (!inside) scene.userData.terrain.add(name,xyz,indices,base,!ground);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
    geometry.setAttribute('color',colorAttr);
    geometry.setIndex(new T.BufferAttribute(idx,1));
    // Flat faces use derivatives for lighting. Shadow projection still needs a
    // nonzero normal attribute for the world-space bias in Three's vertex shader.
    if (!inside) geometry.computeVertexNormals();
    if (uv) geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(finish)geometry.setAttribute('finish',new T.BufferAttribute(finish,1));
    let mat=new T.MeshPhongMaterial({side:T.DoubleSide,flatShading:true,vertexColors:true,
      specular:0x090b0c,map:ground?contact:null});
    if (type==='隔断') mat=new T.MeshBasicMaterial({color:0x80c2bf,transparent:true,opacity:.14,depthWrite:false});
    if (type==='灯管') mat=new T.MeshBasicMaterial({color:0xfffef7});
    if (type==='窗景') {
      const map=windowView();
      map.wrapS=T.RepeatWrapping;
      mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
      scene.userData.window=mat;
    }
    if(type==='canopy'){
      mat.flatShading=false;
      addTiles(scene,geometry,mat);
      scene.userData.woodland=woodland(scene,items,mat.onBeforeCompile);
      shadeCrowns(mat);
      continue;
    }
    if(!inside&&(type==='solid'||(lite&&type==='ground'))){
      addTiles(scene,geometry,mat,ground);
      finishExterior(mat,ground);
      if(lite)scene.userData.overview.add(new T.Mesh(ground?geometry:distantBuildings(geometry),mat));
      continue;
    }
    const mesh=new T.Mesh(geometry,mat);
    if(finish)finishExterior(mat,ground);
    if(type==='creek')scene.userData.creek=creek(scene,mesh);
    mesh.receiveShadow=true;
    mesh.castShadow=!ground && type==='solid';
    if(!inside&&!ground)scene.userData.damage.register(mesh);
    if(lite&&type.startsWith('text'))scene.userData.detail.add(mesh);
    else scene.add(mesh);
  }
  if (inside) {
    indoorSigns(scene);
    scene.add(new T.AmbientLight(0xfff9f0,1.52));
    const sun=new T.DirectionalLight(0xfff7df,1.86);
    sun.position.set(-10,6,8);
    const fill=new T.HemisphereLight(0xeefaff,0xffc689,1);
    fill.position.set(0,0,1);
    scene.add(sun,fill);
    scene.userData.sun=sun;
    scene.fog=new T.FogExp2(0xfffdf2,.012);
  } else {
    scene.background=new T.Color(0xdceae6);
    scene.fog=new T.Fog(0xc68b9d,300,930);
    const sky=outdoorSky();
    // The tiled meshes share these color buffers. Repaint only the planted
    // spans on a season change, retaining the original variation per vertex.
    scene.userData.plants=season=>{
      for(const {name,base,shades,colorAttr} of planting){
        const {r,g,b}=plantColors[name][season];
        for(let j=0;j<shades.length;j++){
          const f=shades[j];
          colorAttr.setXYZ(base+j,r*f,g*f,b*f);
        }
        colorAttr.needsUpdate=true;
      }
      scene.userData.woodland.season(season);
    };
    scene.add(sky);
    scene.userData.sky=sky;
    scene.userData.outskirts=outskirts();
    scene.add(scene.userData.outskirts);
    const sun=new T.DirectionalLight(0xffa366,3.9);
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.bias=-.00011;
    sun.shadow.normalBias=.045;
    sun.shadow.camera.far=4000;
    const fill=new T.HemisphereLight(0xbbcbff,0xc391aa,1.42);
    fill.position.set(0,0,1);
    scene.add(sun,sun.target,fill);
    scene.userData.fill=fill;
    scene.userData.sun=sun;
  }
  return scene;
}
