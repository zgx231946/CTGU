import * as T from 'three';
import { workshop, combine, ink, steel, alloy, rubber, gold, ball } from './coachwork.js';

// Local +Y points down the barrel. The grip is the pivot for the firing animation.
const specs=[
  {name:'AK 步枪',delay:.14,muzzle:.7,hint:'连续射击',rifle:true},
  {name:'手枪',delay:.34,muzzle:.22,hint:'精准点射',pistol:true},
  {name:'火箭筒',delay:1.25,muzzle:.76,hint:'飞行弹体，爆破外墙',rocket:true},
  {name:'冲锋枪',delay:.095,muzzle:.39,hint:'快速连发',compact:true},
  {name:'霰弹枪',delay:.68,muzzle:.84,hint:'扇形散射，可击碎外墙',scatter:true}
];

function model({rifle,pistol,rocket,compact,scatter,muzzle}){
  const root=new T.Group(),{part,soft,trim}=workshop(root);
  const wood=0xb95829,darkWood=0x78321d,olive=0x73804d;
  function tube(color,y,z,r,length,end=r){
    part(color,0,y,z,1,1,1,new T.CylinderGeometry(end,r,length,16));
  }
  soft(rubber,0,-.014,-.103,.053,.074,.16,.013).rotation.x=-.24;
  soft(steel,0,-.032,-.182,.057,.08,.018,.006);
  trim(ink,.006,[[0,.02,-.112],[0,.092,-.1],[0,.094,-.035]]);
  if(rocket){
    tube(olive,.02,0,.085,1.08);
    tube(steel,-.57,0,.136,.14,.084);
    tube(ink,-.647,0,.145,.025);
    tube(darkWood,-.2,0,.093,.34);
    for(const y of [-.4,-.346,-.05,.13,.475,.56])tube(ink,y,0,.098,.032);
    tube(gold,.42,0,.087,.023);
    tube(steel,.61,0,.068,.11,.107);
    tube(olive,.71,0,.107,.1,.012);
    soft(ink,0,.28,-.133,.05,.079,.156,.016);
    soft(steel,-.085,.11,.065,.052,.09,.107,.01);
    part(ink,-.093,.097,.12,1,1,1,new T.CylinderGeometry(.037,.043,.23,16));
    part(0x3c9e96,-.093,-.02,.12,.06,.009,.06,ball);
  }else if(pistol){
    soft(ink,0,.076,-.039,.059,.262,.056,.009);
    soft(0x798491,0,.076,.006,.061,.28,.058,.008);
    for(let i=0;i<6;i++)part(steel,0,-.032+i*.009,.006,.063,.004,.045).rotation.x=-.2;
    tube(ink,muzzle-.01,0,.019,.02);
    for(const s of [-1,1])part(ink,s*.018,-.036,.04,.015,.03,.018);
    part(gold,0,.194,.043,.009,.018,.016);
  }else{
    const color=rifle?wood:scatter?0xc4985e:steel;
    soft(ink,0,.089,-.023,.076,.35,.108,.019);
    tube(steel,.096,.018,.037,.32);
    tube(ink,(muzzle+.24)/2,0,.023,muzzle-.24);
    tube(steel,muzzle-.044,0,.03,.088);
    soft(color,0,-.233,-.052,.068,.32,.103,.025).rotation.x=.13;
    soft(rubber,0,-.397,-.076,.081,.036,.143,.012);
    soft(steel,0,.145,.062,.068,.07,.024,.006);
    for(const s of [-1,1]){
      part(ink,s*.024,.144,.079,.018,.026,.027);
      for(let i=0;i<3;i++)part(alloy,s*.039,i*.055,-.014,.006,.012,.012,ball);
    }
    if(scatter){
      tube(steel,.464,-.053,.022,.448);
      soft(color,0,.432,-.055,.084,.244,.091,.024);
      for(let i=0;i<7;i++)tube(darkWood,.36+i*.024,-.056,.059,.008);
      part(gold,0,.803,.03,.009,.011,.017);
    }else{
      soft(steel,0,.13,-.159,.058,.104,.19,.012).rotation.x=rifle?.22:-.14;
      if(rifle){
        soft(steel,0,.19,-.278,.058,.104,.125,.011).rotation.x=.67;
        tube(steel,.391,.043,.019,.278);
        soft(wood,0,.362,.033,.077,.189,.058,.017);
        soft(wood,0,.365,-.026,.088,.221,.07,.019);
        for(const y of [.261,.465])soft(ink,0,y,.003,.09,.018,.105,.006);
      }else{
        soft(ink,0,.26,-.006,.09,.15,.105,.014);
        for(let i=0;i<6;i++)part(steel,0,.207+.02*i,.049,.069,.01,.023);
      }
      part(ink,0,muzzle-.1,.04,.033,.039,.093);
      part(gold,0,muzzle-.116,.08,.008,.009,.024);
    }
  }
  combine(root);
  return root;
}

export function arsenal(){
  return [{name:'收起'},...specs.map(spec=>({...spec,root:model(spec)}))];
}

export function weaponPortraits(renderer){
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1.42,1.42,.5,-.5,.1,10);
  eye.up.set(0,0,1);
  const key=new T.DirectionalLight(0xfff4df,3);
  key.position.set(2,1,4);
  scene.background=new T.Color(0x39414a);
  scene.add(key,new T.HemisphereLight(0xfffaff,0xc4e1ff,1.8));
  renderer.setSize(256,90,false);
  return specs.map(spec=>{
    const root=model(spec);
    const box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3());
    const size=box.getSize(new T.Vector3());
    eye.position.copy(center).add(new T.Vector3(3,-.8,.48));
    eye.lookAt(center);
    eye.zoom=.8/Math.max(size.z+.045,size.y/2.84);
    eye.updateProjectionMatrix();
    scene.add(root);
    renderer.render(scene,eye);
    scene.remove(root);
    return renderer.domElement.toDataURL('image/webp',.92);
  });
}
