import * as T from 'three';

export const fleet=[
  {name:'赛车',speed:34,turn:1.65,arm:7,eye:1.12},
  {name:'汽车',speed:21,turn:1.4,arm:7.5,eye:1.35},
  {name:'飞机',speed:44,turn:.85,arm:13,eye:1.6,air:true},
  {name:'坦克',speed:12,turn:1.25,arm:8.8,eye:1.85},
  {name:'游艇',speed:13,turn:1,arm:9,eye:1.65,boat:true}
];
const ink=0x1b2431, glass=0x294c65, white=0xfff9e6, gold=0xffad23, red=0xe62d35;
const box=new T.BoxGeometry(), ball=new T.SphereGeometry(.5,24,14);
const wheel=new T.CylinderGeometry(.5,.5,1,20).rotateZ(Math.PI/2);
const paints=new Map();

// Local +Y points toward the nose. All dimensions are in campus metres.
export function vehicle(spec){
  const root=new T.Group(), wheels=[];
  const {air,boat,name}=spec;
  let prop;
  function part(color,x,y,z,w,d,h,shape=box,parent=root){
    if(!paints.has(color))paints.set(color,new T.MeshPhongMaterial({
      color,shininess:color===glass?90:26,specular:color===glass?0xa2d4ff:0x303030
    }));
    const mesh=new T.Mesh(shape,paints.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,d,h);
    parent.add(mesh);
    return mesh;
  }
  // Rings along the length taper the hull, bonnet and cabin independently.
  function body(color,rings){
    const points=[],indices=[];
    for(const [y,w,b,t,r=w*.82] of rings){
      const i=points.length/3;
      points.push(-w,y,b, w,y,b, r,y,t, -r,y,t);
      if(i)for(let j=0;j<4;j++){
        const a=i+j,c=i+(j+1)%4;
        indices.push(a-4,a,c,c,c-4,a-4);
      }
    }
    const k=points.length/3-4;
    indices.push(0,1,2,0,2,3,k,k+2,k+1,k,k+3,k+2);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(indices);
    const hull=geo.toNonIndexed();
    hull.computeVertexNormals();
    part(color,0,0,0,1,1,1,hull);
  }
  if(air){
    part(white,0,0,.91,1.48,7.5,1.46,ball);
    part(glass,0,.49,1.34,1.24,2.9,1.02,ball);
    part(gold,0,.62,1.36,1.28,.13,1.05,ball);
    part(gold,0,-3.03,1.42,.13,1.19,1.65).rotation.x=.38;
    part(ink,0,-3.27,1.88,.16,.78,.18);
    for(const s of [-1,1]){
      part(gold,s*2.26,.01,.76,4.92,1.52,.19).rotation.z=-s*.16;
      part(ink,s*4.27,-.31,.76,.27,1.55,.21).rotation.z=-s*.16;
      part(white,s*4.64,-.37,.91,.12,1.44,.46);
      part(gold,s*.94,-2.84,1,2.25,.82,.13).rotation.z=-s*.23;
      part(red,s*.67,.19,.96,.13,3,.16,ball);
    }
    prop=new T.Group();
    root.add(prop);
    prop.position.set(0,3.69,.93);
    for(let i=0;i<2;i++)part(ink,0,0,0,.19,.13,2.95,ball,prop).rotation.y=i*Math.PI/2;
    part(red,0,3.78,.93,.46,.59,.46,ball);
  }else if(boat){
    body(0x164466,[[-2.7,.86,-.23,.54,1.08],[.6,.89,-.3,.57,1.15],[2.25,.39,-.15,.74,.64],[3,.02,.32,.87,.04]]);
    body(white,[[-2.71,1.09,.47,.72],[.6,1.16,.5,.81],[2.24,.66,.68,.95],[3,.05,.8,1.03]]);
    part(0xb77944,0,-1.57,.74,1.75,2,.08);
    body(glass,[[-.87,.91,.78,1.61],[.44,.92,.79,1.63],[1.38,.8,.82,.92]]);
    part(white,0,-.29,1.67,1.73,1.67,.13);
    part(white,0,-.61,1.96,.065,.065,.53);
    part(gold,0,-.61,2.18,.27,.3,.2,ball);
    for(const s of [-1,1]){
      part(white,s*.8,-1.86,.93,.27,1.3,.38);
      part(gold,s*.79,-1.89,1.14,.28,1.25,.1);
      part(white,s*1.02,-.42,1.08,.046,3.85,.05);
      for(const y of [-2.23,-.76,.74])part(white,s*1.02,y,.86,.05,.05,.48);
    }
  }else if(name==='坦克'){
    const green=0x627d52;
    body(green,[[-2,1.13,.44,1.12],[1.17,1.22,.46,1.15],[2.1,1.09,.63,.85]]);
    part(0x425a40,0,-.23,1.18,1.92,2.17,.27);
    body(0x8c9c64,[[-1.37,.89,1.25,1.78],[.45,.9,1.25,1.81],[1,.68,1.26,1.59]]);
    part(ink,0,2.08,1.52,2.77,.26,.26,wheel).rotation.z=Math.PI/2;
    part(green,0,3.19,1.52,.7,.37,.37,wheel).rotation.z=Math.PI/2;
    part(ink,.34,-.45,1.84,.13,.79,.79,wheel).rotation.y=Math.PI/2;
    part(gold,0,-1.39,1.53,.62,.045,.17);
    for(const s of [-1,1]){
      part(ink,s*1.03,0,.46,.55,3.98,.85);
      part(green,s*1.04,0,.94,.6,4.17,.14);
      for(let i=-6;i<=6;i++)part(0x3e4846,s*1.04,i*.31,.47,.58,.14,.88);
      for(let i=-2;i<=2;i++)part(green,s*1.34,i*.74,.44,.09,.61,.61,wheel);
    }
  }else{
    const race=name==='赛车',color=race?red:0x168bc5;
    const top=race?1.22:1.55;
    body(ink,[[-2,.98,.19,.39],[2.1,.96,.18,.37]]);
    body(color,[[-2.06,.96,.33,.83],[-1.52,1,.29,.91],[.94,1,.3,.86],[2.12,.92,.33,race?.57:.73]]);
    body(glass,[[-1.58,.84,.81,.91],[-.85,.88,.83,top],[.27,.87,.82,top],[1.15,.82,.8,.86]]);
    part(color,0,-.29,top,1.49,1.18,.074);
    part(ink,0,-2.08,.55,1.78,.055,.23);
    part(white,0,-2.12,.53,.48,.05,.14);
    for(const s of [-1,1]){
      part(0xff3830,s*.64,-2.13,.67,.44,.06,.13);
      part(white,s*.6,2.12,.5,.49,.065,.12);
      part(color,s*1.01,.59,.92,.24,.24,.13,ball);
      part(ink,s*.8,-.35,(top+.84)/2,.09,.1,top-.81).rotation.y=-s*.21;
      if(race){
        part(ink,s*.67,-1.82,1.03,.07,.17,.44);
        part(white,s*.18,-.29,top+.04,.19,1.18,.01);
        part(white,s*.18,1.55,.72,.19,1.12,.024).rotation.x=-.24;
      }
      for(const y of [-1.33,1.36]){
        const tire=new T.Group();
        tire.position.set(s*.97,y,.36);
        root.add(tire);
        part(ink,0,0,0,.3,.72,.72,wheel,tire);
        part(0x8896a2,s*.15,0,0,.045,.49,.49,wheel,tire);
        for(let i=0;i<3;i++)part(ink,s*.18,0,0,.03,.1,.45,box,tire).rotation.x=i*Math.PI/3;
        part(gold,s*.21,0,0,.04,.14,.14,wheel,tire);
        wheels.push(tire);
      }
    }
    if(race)part(ink,0,-1.87,1.27,2.24,.4,.09);
  }
  if(!air){
    const shade=part(ink,0,0,.025,2.7,boat?6:4.8,.035,ball);
    shade.material=new T.MeshBasicMaterial({color:0x172332,transparent:true,opacity:.28,depthWrite:false});
  }
  return {root,spec,animate(dt,speed,turn,time){
    for(const w of wheels)w.rotation.x-=dt*speed/.36;
    if(prop)prop.rotation.y+=dt*37;
    root.rotation.order='ZYX';
    root.rotation.y=air?turn*.32:boat?Math.sin(time*2)*.035:0;
    root.rotation.x=boat?Math.cos(time*2.4)*.022:0;
  }};
}
