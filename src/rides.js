import * as T from 'three';
import { car } from './cars.js';
import { bike } from './bikes.js';
import { workshop, combine, ink, glass, white, gold, red, alloy, steel, led, tail, wheel, ball } from './coachwork.js';

export const fleet=[
  {name:'赛车',speed:34,turn:1.65,arm:7,eye:1.12},
  {name:'汽车',speed:21,turn:1.4,arm:7.5,eye:1.35},
  {name:'飞机',speed:44,turn:.85,arm:13,eye:1.6,air:true},
  {name:'坦克',speed:12,turn:1.25,arm:8.8,eye:1.85},
  {name:'游艇',speed:13,turn:1,arm:9,eye:1.65,boat:true},
  {name:'摩托车',speed:28,turn:1.85,arm:4.95,eye:1.56,bike:'motor',paint:red},
  {name:'自行车',speed:7,turn:2.15,arm:4.85,eye:1.67,bike:'pedal',paint:gold},
  {name:'电动自行车',speed:11,turn:1.95,arm:4.72,eye:1.58,bike:'electric',paint:0x23c3bc}
];

// Local +Y points toward the nose. All dimensions are in campus metres.
export function vehicle(spec){
  if(spec.bike)return bike(spec);
  const root=new T.Group();
  const {air,boat,name}=spec;
  let prop,roll;
  const {part,soft,trim,badge}=workshop(root);
  // Taper the hull and cabin independently.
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
    soft(gold,0,-3.03,1.42,.13,1.19,1.65,.062).rotation.x=.38;
    part(ink,0,-3.27,1.88,.16,.78,.18);
    for(const s of [-1,1]){
      soft(gold,s*2.26,.01,.76,4.92,1.52,.19,.094).rotation.z=-s*.16;
      part(ink,s*4.27,-.31,.76,.27,1.55,.21).rotation.z=-s*.16;
      soft(white,s*4.64,-.37,.94,.12,1.44,.57).rotation.y=s*.32;
      soft(gold,s*.94,-2.84,1,2.25,.82,.13,.061).rotation.z=-s*.23;
      part(red,s*.67,.19,.96,.13,3,.16,ball);
      const wing=new T.Group();
      root.add(wing);
      wing.position.set(s*2.26,.01,.76);
      wing.rotation.z=-s*.16;
      for(const dx of [1.52,1.76])part(white,s*dx,0,.097,.106,1.41,.012,undefined,wing);
      part(steel,s*.35,-.414,.099,3.59,.018,.013,undefined,wing);
      for(const dx of [0,1.65])part(steel,s*dx,-.556,.1,.018,.302,.012,undefined,wing);
      for(let i=0;i<14;i++)part(alloy,s*(.12*i+.08),-.353,.1,.022,.022,.019,ball,wing);
      part(s===1?0x43f28c:tail,s*4.75,.095,1.18,.1,.28,.09,ball);
      part(steel,s*.48,2.28,.83,.177,.537,.389,ball);
      soft(ink,s*.089,-3.33,1.626,.052,.053,.948).rotation.x=.38;
      trim(white,.035,[[s*.622,.48,1.29],[s*.49,.48,1.675],[s*.31,.48,1.789],[0,.48,1.843]]);
      part(ink,s*.61,-.3,.48,.48,.98,.32,ball);
      part(ink,s*.64,-.39,.345,.117,.486,.486,wheel);
      part(alloy,s*.714,-.39,.345,.034,.276,.276,wheel);
      combine(wing);
    }
    part(led,0,-3.361,2.146,.139,.163,.118,ball);
    part(ink,0,3.3,.922,.754,.839,.839,wheel).rotation.z=Math.PI/2;
    prop=new T.Group();
    root.add(prop);
    prop.position.set(0,3.69,.93);
    for(let i=0;i<3;i++){
      const a=2*Math.PI*i/3;
      part(ink,Math.sin(a)*.76,0,Math.cos(a)*.76,.19,.13,1.51,ball,prop).rotation.y=a;
      part(gold,Math.sin(a)*1.396,0,Math.cos(a)*1.396,.127,.095,.124,ball,prop).rotation.y=a;
    }
    part(red,0,3.78,.93,.46,.59,.46,ball);
  }else if(boat){
    body(0x164466,[[-2.7,.86,-.23,.54,1.08],[.6,.89,-.3,.57,1.15],[2.25,.39,-.15,.74,.64],[3,.02,.32,.87,.04]]);
    body(white,[[-2.71,1.09,.47,.72],[.6,1.16,.5,.81],[2.24,.66,.68,.95],[3,.05,.8,1.03]]);
    part(0xb77944,0,-1.57,.74,1.75,2,.08);
    body(glass,[[-.87,.91,.78,1.61],[.44,.92,.79,1.63],[1.38,.8,.82,.92]]);
    soft(white,0,-.29,1.67,1.83,1.79,.129,.064);
    soft(glass,0,-.24,1.736,1.21,.953,.04);
    part(alloy,0,-.68,1.98,.076,.061,.54);
    soft(white,0,-.68,2.21,.739,.142,.119);
    soft(white,0,-2.754,.417,1.96,.643,.133);
    badge('Q I U S U O',0,-2.718,.595,.873);
    for(let j=-7;j<=7;j++){
      part(0xd2a16f,j*.113,-1.795,.788,.102,1.748,.019);
      part(0xb28258,j*.119,-2.872,.49,.11,.385,.021);
    }
    for(let i=0;i<4;i++)part(alloy,.644,-3.11,.147+i*.115,.472,.045,.043);
    part(white,0,-.61,1.96,.065,.065,.53);
    part(gold,0,-.61,2.18,.27,.3,.2,ball);
    for(const s of [-1,1]){
      soft(white,s*.78,-1.86,.93,.357,1.36,.38);
      for(let j=0;j<3;j++)soft(0xd99a52,s*.75,-1.44-j*.43,1.141,.418,.412,.132,.058);
      trim(alloy,.023,[[s*.985,-2.43,1.16],[s*1.012,.876,1.23],[s*.602,2.21,1.27],[0,2.91,1.32]]);
      for(const y of [-2.36,-.76,.74])part(alloy,s*.996,y,.962,.042,.042,.506);
      trim(white,.048,[[s*.91,-.879,.809],[s*.737,-.879,1.631]]);
      trim(white,.042,[[s*.741,.442,1.631],[s*.838,1.327,.912]]);
      trim(alloy,.019,[[s*1.087,-2.69,.556],[s*1.15,.56,.612],[s*.647,2.245,.786],[0,3,.891]]);
      for(const y of [-1.89,-1.28,-.67,-.06,.55])part(ink,s*1.036,y,.38,.06,.34,.105,ball);
      const ring=new T.TorusGeometry(.181,.045,10,26);
      part(0xff5931,s*.582,-.95,1.219,1,1,1,ring).rotation.x=Math.PI/2;
      for(const z of [1.04,1.394])soft(white,s*.582,-.951,z,.068,.094,.094);
      trim(alloy,.025,[[.64+s*.213,-2.83,.513],[.64+s*.213,-3.115,.6],[.64+s*.213,-3.13,.06]]);
    }
    part(alloy,0,-.903,1.235,.041,.062,.832);
    soft(0xdec297,0,1.74,.961,1.056,.689,.115);
  }else if(name==='坦克'){
    const green=0x64704d;
    body(green,[[-2,1.13,.44,1.12],[1.17,1.22,.46,1.15],[2.1,1.09,.63,.85]]);
    part(0x425a40,0,-.23,1.18,1.92,2.17,.27);
    body(0x8c9c64,[[-1.37,.89,1.25,1.78],[.45,.9,1.25,1.81],[1,.68,1.26,1.59]]);
    part(ink,0,2.08,1.52,2.77,.26,.26,wheel).rotation.z=Math.PI/2;
    part(green,0,3.19,1.52,.7,.37,.37,wheel).rotation.z=Math.PI/2;
    part(ink,.34,-.45,1.84,.13,.79,.79,wheel).rotation.y=Math.PI/2;
    badge('CTGU  09',0,-1.392,1.526,.612);
    part(ink,0,3.549,1.52,.017,.255,.255,wheel).rotation.z=Math.PI/2;
    for(const y of [1.09,1.21,2.57,2.87,3.435])part(0x47543c,0,y,1.52,.07,.385,.385,wheel).rotation.z=Math.PI/2;
    soft(0x455237,0,.931,1.54,.851,.493,.498,.112);
    for(let j=-4;j<=4;j++)part(steel,j*.162,-1.732,1.138,.105,.47,.047);
    part(0x879066,.34,-.45,1.934,.083,.712,.712,wheel).rotation.y=Math.PI/2;
    trim(steel,.025,[[.228,-.64,1.96],[.28,-.64,2.048],[.42,-.64,2.048],[.47,-.64,1.96]]);
    soft(green,-.414,.075,1.9,.367,.494,.213);
    soft(glass,-.414,.322,1.927,.274,.033,.122);
    part(ink,-.546,-.936,2.25,.023,.023,1.05).rotation.x=.11;
    for(const s of [-1,1]){
      soft(ink,s*1.03,0,.46,.55,3.98,.85,.256);
      part(green,s*1.04,0,.94,.6,4.17,.14);
      for(let i=-9;i<=9;i++)part(steel,s*1.04,i*.192,.459,.589,.135,.891);
      for(let i=-2;i<=2;i++){
        const y=i*.741;
        part(ink,s*1.341,y,.44,.099,.712,.712,wheel);
        part(green,s*1.394,y,.44,.054,.612,.612,wheel);
        part(steel,s*1.43,y,.44,.052,.261,.261,wheel);
        for(let j=0;j<7;j++){
          const a=j*Math.PI*2/7;
          part(alloy,s*1.426,y+.21*Math.sin(a),.44+.21*Math.cos(a),.042,.042,.042,wheel);
        }
        soft(i%2?0x53613e:0x747857,s*1.322,y,.968,.149,.694,.272);
        soft(0x435237,s*.882,i*.335-.31,1.494,.151,.306,.338);
      }
      soft(ink,s*.893,1.919,.963,.436,.153,.172);
      soft(led,s*.894,2.003,.962,.306,.042,.094);
      soft(tail,s*.921,-2.091,.924,.281,.027,.08);
      soft(green,s*.627,-1.412,1.503,.388,.287,.383);
      part(steel,s*.623,-1.571,1.542,.425,.041,.05);
      trim(0x394636,.03,[[s*.796,.118,1.665],[s*1.055,.118,1.83],[s*1.055,-.872,1.83],[s*.81,-1.056,1.688]]);
    }
  }else{
    roll=car(root,name==='赛车');
  }
  combine(root);
  if(!air){
    const shade=part(ink,0,0,.025,2.7,boat?6:4.8,.035,ball);
    shade.material=new T.MeshBasicMaterial({color:0x172332,transparent:true,opacity:.28,depthWrite:false});
  }
  const mount=new T.Group(),roof=air?1.81:boat?1.73:name==='坦克'?1.8:name==='赛车'?1.26:1.52;
  mount.position.set(.31,air?.54:-.12,roof+.345);
  part(ink,0,0,-.343,.078,.31,.31,wheel,mount).rotation.y=Math.PI/2;
  part(steel,0,0,-.202,.126,.126,.25,undefined,mount);
  part(ink,0,0,-.082,.172,.178,.139,ball,mount);
  mount.visible=false;
  root.add(mount);
  return {root,spec,mount,animate(dt,speed,turn,time){
    roll?.(dt*speed,turn);
    if(prop)prop.rotation.y+=dt*37;
    root.rotation.order='ZYX';
    root.rotation.y=air?turn*.32:boat?Math.sin(time*2)*.035:0;
    root.rotation.x=boat?Math.cos(time*2.4)*.022:0;
  }};
}
