import * as T from 'three';
import { ShadowMesh } from 'three/addons/objects/ShadowMesh.js';
import { lite } from './quality.js';

export const names=['小奶蛙','奶蛙','奶蛋','奶鼠','奶粉','奶狗'];
const gold=0xffcf48, cocoa=0x715032, dark=0x241416;
const sphere=lite?new T.SphereGeometry(1,14,10):new T.SphereGeometry(1,32,24);
const paints=new Map();
// A soft camera-side fill keeps the silhouette legible when facing away from the sun.
function skin(options){
  const mat=new T.MeshStandardMaterial({roughness:.49,...options});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fill=max(dot(normal,vec3(-.46,.62,.63)),0.);
      float rim=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
      outgoingLight*=.78+.22*normal.y;
      outgoingLight+=diffuseColor.rgb*(.29*fill+.095);
      outgoingLight+=vec3(.18,.15,.115)*rim*smoothstep(-.7,.5,normal.y);
      #include <opaque_fragment>
    `);
  };
  return mat;
}
function paint(color) {
  if(!paints.has(color))paints.set(color,skin({color,roughness:color===0x100f11 ? .18 : .49}));
  return paints.get(color);
}
function mesh(parent,geometry,color,x=0,y=0,z=0) {
  const part=new T.Mesh(geometry,paint(color));
  part.position.set(x,y,z);
  parent.add(part);
  return part;
}
function oval(parent,color,x,y,z,w,d,h) {
  const part=mesh(parent,sphere,color,x,y,z);
  part.scale.set(w,d,h);
  return part;
}
function tube(parent,color,r,points) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(parent,new T.TubeGeometry(path,20,r,12,false),color);
}
function pivot(parent,x,y,z) {
  const group=new T.Group();
  parent.add(group);
  group.position.set(x,y,z);
  return group;
}

// Each cross-section gives radius, forward/back offset and elevation.
// The face points towards -Y. A single smooth surface joins head and belly.
function body(parent,color,profile,depth,id,belly) {
  // Mirror the next ring across each pole for a horizontal tangent at the crown and base.
  const points=profile.map(p=>new T.Vector3(...p));
  const mirror=p=>new T.Vector3(-p.x,p.y,p.z);
  const curve=new T.CatmullRomCurve3([mirror(points[1]),...points,mirror(points.at(-2))]);
  const vertices=[],uv=[],indices=[];
  const rings=lite?24:72,sides=lite?28:80;
  for(let j=0;j<=rings;j++) {
    const {x:r,y,z}=curve.getPoint((1+(points.length-1)*j/rings)/(points.length+1));
    for(let i=0;i<=sides;i++) {
      const t=(i/sides-.5)*Math.PI*2;
      vertices.push(r*Math.sin(t),y-depth*r*Math.cos(t),z);
      uv.push(i/sides,z/2);
      const k=j*(sides+1)+i;
      if(i<sides&&j<rings)indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  // The texture wraps at the back, directly in front of the chase camera.
  const normals=geo.attributes.normal, n=new T.Vector3();
  for(let j=0;j<=rings;j++){
    const start=j*(sides+1);
    if(j===0||j===rings){
      for(let i=0;i<=sides;i++)normals.setXYZ(start+i,0,0,j?1:-1);
    }else{
      n.fromBufferAttribute(normals,start).add(new T.Vector3().fromBufferAttribute(normals,start+sides)).normalize();
      normals.setXYZ(start,n.x,n.y,n.z);
      normals.setXYZ(start+sides,n.x,n.y,n.z);
    }
  }
  const torso=mesh(parent,geo,color);
  if(id===undefined)return;
  // Paint the smile on the curved surface so it stays flush at every viewing angle.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#'+new T.Color(color).getHexString();
  ctx.fillRect(0,0,1024,1024);
  if(belly){
    ctx.fillStyle=belly;
    ctx.beginPath();
    ctx.ellipse(512,604,218,124,0,0,2*Math.PI);
    ctx.fill();
  }
  const z=[.907,1.258,.824,.907,1.258,.804][id];
  ctx.translate(512,(2-z)*512);
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(-58,0);
  ctx.quadraticCurveTo(0,12,58,0);
  if(id===0||id===5) {
    const deep=id===5?110:76;
    ctx.bezierCurveTo(48,deep,-48,deep,-58,0);
    ctx.fillStyle='#541b10';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle='#f48061';
    ctx.beginPath();
    ctx.ellipse(0,deep*.74,39,17,0,0,2*Math.PI);
    ctx.fill();
    if(id===5){
      ctx.fillStyle='#fffdf3';
      ctx.fillRect(-46,0,92,16);
    }
  } else {
    ctx.strokeStyle='#472314';
    ctx.lineWidth=6;
    ctx.stroke();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  torso.material=skin({map});
}

function eyes(parent,y,z,eyeX,ring,r,dog=false) {
  for(const s of [-1,1]) {
    const x=s*eyeX;
    if(dog) {
      tube(parent,dark,.012,[[x-.06,y+.028*s,z],[x,y-.01,z+.023],[x+.06,y-.028*s,z]]);
    } else {
      const eye=pivot(parent,x,y,z);
      eye.rotation.z=s*.28;
      oval(eye,ring,0,0,0,r,r*.82,r*1.04);
      oval(eye,0x100f11,0,-r*.55,0,r*.7,r*.44,r*.77);
      oval(eye,0xffffff,-r*.22,-r*.93,r*.34,r*.12,r*.08,r*.12);
    }
  }
}

function shadowMaterial(){
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#211525b0');
  g.addColorStop(.48,'#24142758');
  g.addColorStop(1,'#21152500');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}
const shadow=shadowMaterial();
const floor=new T.Plane(new T.Vector3(0,0,1));
const light=new T.Vector4();

export function character(id) {
  const root=new T.Group(), model=pivot(root,0,0,0), limbs=[];
  const pear=id===1||id===4, egg=id===2, mouse=id===3, dog=id===5;
  const color=id===4?0xff91ac:mouse?0xffde45:gold;
  let tail;
  if(pear) {
    body(model,color,[
      [0,0,.37],[.24,0,.415],[.366,-.018,.545],[.402,-.026,.725],[.36,.005,.946],
      [.262,.032,1.106],[.19,-.028,1.194],[.168,-.076,1.267],[.143,-.078,1.39],[.093,-.075,1.46],[0,-.075,1.49]
    ],1,id,id===4?'#ffe2db':'#ffe7bc');
    eyes(model,-.199,1.35,.096,id===4?0x73bb86:0x91cc51,.046);
  } else if(egg) {
    body(model,color,[[0,0,0],[.26,0,.026],[.465,0,.19],[.52,0,.43],[.445,0,.75],[.25,0,1.035],[0,0,1.12]],1,id);
    eyes(model,-.315,.915,.158,0x83aa43,.059);
  } else if(dog) {
    oval(model,gold,0,.07,.47,.36,.56,.33);
    oval(model,0xffe6ad,0,.065,.351,.31,.46,.222);
    body(model,gold,[[0,-.23,.19],[.28,-.234,.33],[.328,-.276,.53],[.265,-.356,.77],[.248,-.38,.925],[.184,-.38,1.04],[0,-.38,1.106]],1,id);
    eyes(model,-.601,.899,.126,0,.062,true);
    for(const s of [-1,1]){
      const ear=oval(model,cocoa,s*.26,-.359,1.008,.113,.116,.166);
      ear.rotation.y=-s*.74;
      oval(model,0x90683a,s*.284,-.406,.938,.084,.099,.126).rotation.y=s*.48;
    }
    tail=pivot(model,0,.49,.54);
    tube(tail,gold,.053,[[0,0,0],[0,.16,.15],[0,.188,.32],[0,.13,.395]]);
    oval(tail,gold,0,.13,.395,.053,.053,.053);
  } else {
    body(model,color,[
      [0,0,.12],[.245,0,.17],[.399,0,.302],[.455,0,.524],[.413,.008,.701],
      [.346,-.006,.827],[.321,-.037,.988],[.28,-.044,1.11],[.178,-.044,1.21],[0,-.044,1.254]
    ],1.035,id);
    eyes(model,-.302,1.019,.167,mouse?0xa3c44e:0xb9bf52,.078);
    if(mouse) {
      for(const s of [-1,1]){
        const ear=pivot(model,s*.341,.02,1.238);
        ear.rotation.z=s*.32;
        oval(ear,color,0,0,0,.222,.132,.234);
        oval(ear,0xffab65,0,-.05,0,.185,.098,.196);
      }
      tail=pivot(model,0,.28,.285);
      tube(tail,color,.032,[[0,0,0],[.27,.14,-.15],[.54,.25,-.1],[.685,.32,.133],[.826,.36,.142]]);
    }
  }

  if(!egg)for(const s of [-1,1]){
    for(const row of dog?[-1,1]:[0]){
      const h=pear?.48:dog?.44:.26;
      const leg=pivot(model,s*(pear?.19:.215),row*.328,h);
      limbs.push([leg,s*(row||1)]);
      if(pear) {
        body(leg,color,[[0,0,-.45],[.045,0,-.42],[.085,0,-.23],[.119,0,-.04],[0,0,.08]],1);
      } else oval(leg,color,0,0,-h*.34,dog?.113:.145,.146,h*.62);
      oval(leg,pear?cocoa:color,0,-.04,-h+.065,pear?.087:.14,.162,.067);
      if(pear||dog)for(let j=-1;j<=1;j++)oval(leg,cocoa,j*.061,-.131,-h+.042,.042,.08,.045);
    }
    if(dog)continue;
    const arm=pivot(model,s*(pear?.258:.32),0,pear?1.069:.751);
    limbs.push([arm,-s]);
    if(pear) {
      tube(arm,color,.08,[[-s*.105,0,.052],[s*.04,0,-.026],[s*.141,0,-.182],[s*.19,-.02,-.345],[s*.152,-.077,-.492]]);
      oval(arm,cocoa,s*.152,-.08,-.498,.069,.068,.071);
      for(let j=-1;j<=1;j++)oval(arm,cocoa,s*.151,-.075+.04*j,-.548,.03,.023,.052);
    } else {
      oval(arm,color,s*.123,0,-.104,.119,.138,.239).rotation.y=-s*.84;
      if(mouse)oval(arm,color,s*.252,0,-.228,.089,.089,.089);
    }
  }
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),shadow);
  shade.position.z=.015;
  shade.scale.set(dog?1.14:1.35,dog?1.93:1.19,1);
  root.add(shade);
  function pose(phase,moving) {
    const swing=moving?Math.sin(phase):0;
    for(const [joint,sign] of limbs) joint.rotation.x=sign*swing*(pear?.56:.46);
    model.position.z=Math.abs(swing)*(egg?.194:.05);
    model.rotation.y=swing*(egg?.195:.048);
    if(tail)tail.rotation.z=swing*.46;
  }
  // Project only the moving avatar. The large campus shadow map stays cached.
  const shadows=new T.Group();
  model.traverse(part=>{
    if(!part.isMesh)return;
    const cast=new ShadowMesh(part);
    cast.material.opacity=.24;
    cast.material.color.setHex(0x161325);
    shadows.add(cast);
  });
  function projectShadow(sun,terrain){
    const {x,y,z}=root.position;
    // A planar shadow must not extend off the side of a bridge or float over stairs.
    const ground=root.visible?terrain.height(x-sun.x/sun.z*1.4,y-sun.y/sun.z*1.4,z):null;
    shadows.visible=ground!==null&&Math.abs(ground-z)<.07;
    if(!shadows.visible)return;
    root.updateMatrixWorld();
    // ShadowMesh uses normal · point = constant (positive elevation here).
    floor.constant=root.position.z+.01;
    // Keep projected w at 1 so that distance fog uses metres.
    light.set(sun.x/sun.z,sun.y/sun.z,1,0);
    for(const cast of shadows.children)cast.update(floor,light);
  }
  return {root,pose,shadows,projectShadow,eye:pear?1.35:egg?.915:dog?.9:1.019};
}

export function portraits(renderer,models,vehicles=false) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-.91,.91,.91,-.91,.1,12);
  camera.up.set(0,0,1);
  camera.position.set(1.4,-5,1.65);
  camera.lookAt(0,0,.73);
  if(vehicles){
    camera.position.set(3.6,4,2.8);
    camera.lookAt(0,0,0);
  }
  const sun=new T.DirectionalLight(0xfff4e6,2.65);
  sun.position.set(-4,-5,6);
  const fill=new T.HemisphereLight(0xfffcf4,0xffcca5,1.6);
  fill.position.set(0,0,1);
  scene.add(sun,fill);
  scene.background=new T.Color(0x39414a);
  renderer.setSize(176,176,false);
  return models.map(({root,spec})=>{
    if(vehicles){
      root.scale.setScalar(spec.bike?.81:spec.air?.166:spec.boat?.31:spec.name==='坦克'?.292:.36);
      root.position.z=spec.bike?-.74:-.34;
    }
    scene.add(root);
    renderer.render(scene,camera);
    scene.remove(root);
    if(vehicles){
      root.scale.setScalar(1);
      root.position.z=0;
    }
    return renderer.domElement.toDataURL('image/webp',.92);
  });
}
