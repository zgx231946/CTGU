import * as T from 'three';
import { workshop, ink, steel, rubber, alloy, gold, red, white, ball } from './coachwork.js';

function digitalDisplay(panel,spec){
  const face=document.createElement('canvas');
  face.width=640;
  face.height=200;
  const ctx=face.getContext('2d'),map=new T.CanvasTexture(face);
  map.colorSpace=T.SRGBColorSpace;
  const display=new T.Mesh(new T.PlaneGeometry(.307,.096),new T.MeshBasicMaterial({map}));
  display.position.set(0,-.163,-.694);
  panel.add(display);
  let last;
  return speed=>{
    const value=Math.round(Math.abs(speed)*3.6),gear=speed<0?'R':speed>0?'D':'N';
    const key=gear+value;
    if(key===last)return;
    last=key;
    ctx.fillStyle='#090e19';
    ctx.fillRect(0,0,640,200);
    ctx.textAlign='center';
    for(let i=0;i<32;i++){
      ctx.fillStyle=i>=Math.abs(speed)/spec.speed*32?'#243346':i>25?'#ff603b':'#4ceaff';
      ctx.fillRect(18+i*19,12,15,13);
    }
    ctx.fillStyle='#f4fbff';
    ctx.font='italic 900 102px Arial';
    ctx.fillText(value,316,126);
    ctx.font='bold 26px Arial';
    ctx.fillStyle='#74dcff';
    ctx.fillText('KM/H',320,167);
    ctx.fillStyle='#ffc644';
    ctx.font='bold 64px Arial';
    ctx.fillText(gear,138,123);
    ctx.font='italic 900 32px Arial';
    ctx.fillText('CTGU',504,108);
    map.needsUpdate=true;
  };
}

// Fixed scale with a separate moving needle. Each dial reads a simulation value.
function dial(group,x,y,r,unit,max,light=false){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.translate(128,128);
  c.fillStyle=light?'#fff4db':'#111b27';
  c.fillRect(-128,-128,256,256);
  c.textAlign='center';
  c.fillStyle=light?'#113754':'#b3e8fc';
  c.font='bold 23px Arial';
  c.fillText(unit,0,39);
  c.font='bold 22px Arial';
  for(let i=0;i<=40;i++){
    const a=(i/40-.5)*4.6;
    c.save();
    c.rotate(a);
    c.fillRect(-2,-115,4,i%5?9:19);
    c.restore();
    if(i%10===0)c.fillText(Math.round(max*i/40),Math.sin(a)*77,8-Math.cos(a)*77);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const face=new T.Group();
  group.add(face);
  face.position.set(x,y,-.704);
  face.scale.setScalar(r);
  const {part}=workshop(face);
  part(alloy,0,0,0,1,1,1,new T.TorusGeometry(1,.075,8,40));
  part(new T.MeshBasicMaterial({map}),0,0,0,1,1,1,new T.CircleGeometry(1,48));
  const needle=new T.Group();
  face.add(needle);
  part(new T.MeshBasicMaterial({color:0xff4b25}),0,.35,.035,.057,1.06,.02,undefined,needle);
  part(steel,0,0,.06,.22,.22,.09,ball);
  return value=>needle.rotation.z=(.5-Math.min(1,Math.abs(value)/max))*4.6;
}

export function bikeDash(group,spec){
  const {part,soft,trim}=workshop(group),{bike,paint}=spec;
  const motor=bike==='motor',pedal=bike==='pedal';
  trim(steel,.028,[[0,-.302,-.674],[0,-.391,-.59],[0,-.532,-.527]]);
  trim(paint,.039,[[0,-.491,-.544],[0,-.558,-.449],[0,-.61,-.078]]);
  soft(paint,0,-.335,-.64,.101,.123,.06,.019).rotation.x=-.55;
  if(pedal){
    soft(ink,0,-.24,-.741,.123,.128,.065,.024);
    const speed=dial(group,0,-.24,.051,'km/h',30,true);
    return v=>speed(v*3.6);
  }
  if(motor){
    part(paint,0,-.535,-.382,.435,.511,.719,ball);
    part(white,0,-.535,-.382,.117,.524,.72,ball);
    part(steel,0,-.294,-.49,.131,.033,.166,ball);
    for(const s of [-1,1]){
      soft(paint,s*.118,-.283,-.799,.082,.174,.158,.031).rotation.z=-s*.39;
      for(let i=0;i<3;i++)soft(alloy,s*.11,-.23-i*.025,-.714,.047,.01,.023,.004);
    }
  }else{
    soft(paint,0,-.298,-.773,.357,.17,.13,.054);
    for(let i=0;i<4;i++){
      const y=-.36-i*.048;
      trim(ink,.008,[[-.212,y,-.802],[-.235,y,-1.09],[.235,y,-1.09],[.212,y,-.802],[-.212,y,-.802]]);
    }
    for(const s of [-1,1])for(const z of [-.802,-1.09])part(ink,s*.219,-.433,z,.014,.16,.014);
  }
  soft(ink,0,-.254,-.745,.218,.114,.074,.02);
  const panel=new T.Group();
  panel.scale.setScalar(.61);
  panel.position.set(0,-.151,-.275);
  group.add(panel);
  return digitalDisplay(panel,spec);
}

export function roadDash(group,spec){
  const race=spec.name==='赛车';
  const {part,soft,trim}=workshop(group),paint=race?red:0x1164a3;
  soft(ink,0,-.55,-1.02,2.4,.61,.49,.075);
  soft(paint,0,-.35,-1.48,2.2,.13,.72,.06);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)part(rubber,s*.53,-.244,-1.07+j*.027,.46,.004,.016);
    soft(rubber,s*.462,-.41,-.758,.29,.081,.048);
    for(let j=0;j<3;j++)part(steel,s*.462,-.389-j*.021,-.731,.27,.006,.009);
    soft(ink,s*.82,-.62,-.08,.19,.75,1.53);
    soft(steel,s*.717,-.409,-.39,.028,.036,.19,.013);
    if(race){
      trim(red,.028,[[s*.79,-.34,-.89],[s*.67,.028,-.676],[s*.55,.34,-.475]]);
      part(ink,s*.146,-.282,-1.5,.235,.008,.66);
      soft(red,s*.64,-.334,-.762,.85,.019,.044);
    }else{
      soft(0x99603a,s*.61,-.319,-.77,.85,.064,.048);
      soft(alloy,s*.61,-.351,-.75,.85,.008,.026);
    }
  }
  if(race){
    soft(steel,0,-.201,-.76,.39,.207,.105,.043);
    soft(rubber,0,-.201,-.741,.376,.196,.092,.04);
    return digitalDisplay(group,spec);
  }
  soft(ink,0,-.254,-.81,.38,.205,.19,.07);
  soft(rubber,.47,-.247,-.752,.286,.154,.039,.016);
  for(let i=0;i<5;i++)soft(i===2?red:alloy,.39+i*.04,-.295,-.725,.025,.009,.008);
  for(let i=0;i<7;i++)part(i===3?gold:steel,.376+i*.032,-.235,-.73,.02,.017+(i%4)*.021,.005);
  const speed=dial(group,-.078,-.224,.066,'km/h',80);
  const percent=dial(group,.078,-.224,.066,'%',100);
  return v=>{speed(v*3.6);percent(v/spec.speed*100)};
}

export function flightDeck(group){
  const {part,soft,trim}=workshop(group);
  part(white,0,-.437,-1.78,.87,.59,1.86,ball);
  for(const s of [-1,1]){
    soft(gold,s*1.51,-.32,-.86,1.94,.078,.73).rotation.y=-s*.14;
    trim(ink,.035,[[s*.72,-.13,-.55],[s*.63,-.13,-.05],[s*.61,-.13,.62]]);
    soft(steel,s*.69,-.48,0,.14,.65,1.18);
    soft(ink,s*.37,-.348,-.855,.25,.317,.262,.06);
    for(let i=0;i<4;i++)part(i===0?red:alloy,s*(.301+i*.043),-.34,-.715,.02,.044,.035);
  }
  soft(ink,0,-.596,-.994,1.98,.646,.54);
  soft(0x424e5a,0,-.347,-.88,.572,.488,.335,.076);
  const airspeed=dial(group,-.125,-.17,.051,'km/h',160);
  const height=dial(group,0,-.207,.067,'ALT m',240);
  const velocity=dial(group,.125,-.17,.051,'m/s',48);
  const prop=new T.Group();
  prop.position.set(0,-.39,-2.52);
  group.add(prop);
  const blur=new T.MeshBasicMaterial({color:0x30343b,transparent:true,opacity:.1,depthWrite:false});
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    part(blur,-.52*Math.sin(a),.52*Math.cos(a),0,.134,1.04,.036,ball,prop).rotation.z=a;
  }
  return (v,z,time)=>{
    airspeed(v*3.6);height(z);velocity(v);
    prop.rotation.z=-time*37;
  };
}

export function armor(group){
  const {part,soft}=workshop(group),green=0x4c6045;
  // Recessed vision block and armored retaining plates.
  part(green,0,.673,-.795,2.5,.76,.22);
  soft(0x283526,0,.494,-.656,2.5,.155,.155,.04);
  part(green,0,-.53,-.795,2.5,.75,.144);
  for(const s of [-1,1]){
    part(green,s*.965,.01,-.795,.48,.6,.22);
    for(let j=0;j<6;j++){
      part(steel,s*(.07+.127*j),.349,-.677,.033,.033,.022,ball);
      part(steel,s*(.07+.127*j),-.187,-.711,.031,.031,.022,ball);
    }
    soft(ink,s*.45,-.326,-.712,.234,.16,.06,.016);
    for(let i=0;i<4;i++){
      part(i%2?gold:0x69bd82,s*(.38+i*.046),-.29,-.677,.023,.023,.014,ball);
      part(alloy,s*(.38+i*.046),-.35,-.676,.012,.042,.026);
    }
  }
  soft(ink,0,-.334,-.724,.246,.2,.031,.012);
  const speed=dial(group,0,-.317,.071,'km/h',48);
  const tube=new T.CylinderGeometry(.078,.078,2.1,24).rotateX(Math.PI/2);
  part(green,.31,-.315,-2.47,1,1,1,tube);
  for(const z of [-1.76,-2.71,-3.37])part(steel,.31,-.315,z,1,1,1,new T.CylinderGeometry(.092,.092,.114,24).rotateX(Math.PI/2));
  return v=>speed(v*3.6);
}

export function helm(group,spec){
  const {part,soft,trim}=workshop(group);
  part(white,0,-.41,-2.04,1.87,.246,2.14,ball);
  soft(white,0,-.566,-1.04,2.14,.658,.586,.099);
  soft(0x14324c,0,-.279,-.807,.805,.225,.18,.05);
  for(const s of [-1,1]){
    trim(alloy,.017,[[s*.86,-.129,-1.17],[s*.66,-.123,-2.19],[s*.3,-.101,-2.78],[0,-.093,-2.95]]);
    for(const [x,z] of [[.86,-1.17],[.66,-2.19],[.3,-2.78]])part(alloy,s*x,-.238,z,.02,.258,.02);
    soft(0x995631,s*.69,-.325,-.746,.87,.089,.064,.02);
  }
  for(const [x,color] of [[.451,red],[.532,ink]]){
    part(steel,x,-.26,-.664,.027,.167,.035).rotation.x=.36;
    part(color,x,-.18,-.636,.068,.068,.069,ball);
  }
  const speed=dial(group,0,-.226,.054,'km/h',48,true);
  const percent=dial(group,-.321,-.24,.052,'%',100,true);
  const knots=dial(group,.321,-.24,.052,'kn',28,true);
  return v=>{speed(v*3.6);percent(v/spec.speed*100);knots(v*1.944)};
}
