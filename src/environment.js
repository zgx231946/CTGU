import * as T from 'three';
import { lite } from './quality.js';
import { setLight } from './dusk.js';

// Recycle one field of world-space particles around the camera. Only the
// shader moves them, so turning in place doesn't turn the rain with you.
function precipitation(scene){
  const count=lite?3100:6200;
  const seeds=Float32Array.from({length:3*count},()=>T.MathUtils.seededRandom());
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  const uniforms={seconds:{value:0},snowing:{value:false},height:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds,height;
      uniform bool snowing;
      varying float alpha;
      varying vec2 wind;
      void main(){
        float t=seconds;
        vec3 box=vec3(26.,26.,18.);
        vec3 drift=snowing?vec3(.48,.19,-1.05):vec3(1.9,.4,-13.);
        vec3 p=position*box+drift*t*(.77+.5*position.y);
        if(snowing)p.xy+=.48*sin(t*1.7+position.zx*43.);
        vec3 offset=mod(p-cameraPosition+.5*box,box)-.5*box;
        vec4 v=viewMatrix*vec4(cameraPosition+offset,1.);
        gl_Position=projectionMatrix*v;
        float dist=length(offset);
        alpha=smoothstep(.8,2.2,dist)*(1.-smoothstep(7.,12.,dist));
        gl_PointSize=clamp(height*(snowing?.033:.18)/max(1.,-v.z),2.,snowing?10.:26.);
        vec3 w=mat3(viewMatrix)*drift;
        wind=normalize(w.xy+vec2(.0001));
      }`,
    fragmentShader:`
      uniform bool snowing;
      varying float alpha;
      varying vec2 wind;
      void main(){
        vec2 p=gl_PointCoord-vec2(.5);
        float a=snowing?.94*(1.-smoothstep(.16,.5,length(p))):
          .66*(1.-smoothstep(.01,.105,abs(dot(p,wind.yx))))*(1.-smoothstep(.1,.5,length(p)));
        gl_FragColor=vec4(.84,.93,1.,a*alpha);
        #include <colorspace_fragment>
      }`
  });
  const field=new T.Points(geometry,material);
  field.frustumCulled=false;
  field.layers.set(1);
  field.renderOrder=3;
  const size=new T.Vector2();
  field.onBeforeRender=renderer=>uniforms.height.value=renderer.getDrawingBufferSize(size).y;
  scene.add(field);
  return (visible,snow,seconds)=>{
    field.visible=visible;
    uniforms.snowing.value=snow;
    uniforms.seconds.value=seconds;
  };
}

const seasonalWeather=['cloud','sun','rain','snow'];
// Illustrative daylight hours for the campus, with a longer summer day.
const sunrise=[360,300,375,420];

export function environment(scene,room,svg,refresh){
  const $=id=>document.getElementById(id);
  const seasons=[...$('seasons').children],weatherButtons=[...$('weather').children];
  const slider=$('dayTime'),cycle=$('cycle'),trigger=$('climate');
  const particles=precipitation(scene);
  const falling=()=>weather==='rain'||weather==='snow';
  let season=0,weather=seasonalWeather[0];
  let minute=1050,playing=false,previous=0,elapsed=0,lastDraw=0;
  let particleTime=0;
  let icon='',visibility=1;
  function light(){
    const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
    slider.value=minute;
    slider.setAttribute('aria-valuetext',time);
    $('clock').textContent=trigger.querySelector('time').textContent=time;
    const symbol=weather==='sun'&&(minute<sunrise[season]||minute>1440-sunrise[season])?'moon':weather;
    if(symbol!==icon){
      icon=symbol;
      trigger.querySelector('i').innerHTML=svg(icon);
    }
    visibility=setLight(scene,room,minute,sunrise[season],weather,season);
    refresh();
  }
  function changeWeather(next){
    weather=next;
    $('seasonWeather').disabled=weather===seasonalWeather[season];
    for(const b of weatherButtons)b.setAttribute('aria-pressed',b.dataset.weather===weather);
    light();
  }
  function selectSeason(index){
    season=index;
    $('seasonLabel').textContent=seasons[index].textContent;
    seasons.forEach((b,i)=>b.setAttribute('aria-pressed',i===season));
    scene.userData.plants(season);
    changeWeather(seasonalWeather[season]);
  }
  seasons.forEach((b,i)=>b.onclick=()=>selectSeason(i));
  for(const b of weatherButtons)b.onclick=()=>changeWeather(b.dataset.weather);
  $('seasonWeather').onclick=()=>changeWeather(seasonalWeather[season]);
  function play(on){
    playing=on;
    cycle.setAttribute('aria-pressed',on);
    cycle.querySelector('i').innerHTML=svg(on?'pause':'play');
    cycle.querySelector('span').textContent=on?'暂停昼夜':'自动昼夜';
  }
  function setTime(value){
    play(false);
    elapsed=0;
    minute=value;
    light();
  }
  cycle.onclick=()=>play(!playing);
  slider.oninput=()=>setTime(slider.valueAsNumber);
  [...$('moments').children].forEach((b,i)=>b.onclick=()=>{
    setTime([sunrise[season]+30,720,1410-sunrise[season],0][i]);
  });
  selectSeason(0);
  return {
    tick(t,outside,reduced){
      const dt=Math.min(.5,(t-previous)/1000);
      previous=t;
      if(playing){
        elapsed+=dt*6;
        if(elapsed>=1){
          minute=(minute+Math.floor(elapsed))%1440;
          elapsed%=1;
          light();
        }
      }
      if(!outside||reduced||!falling())return false;
      particleTime+=dt;
      return t-lastDraw>=(lite?48:30);
    },
    draw(walking,t){
      lastDraw=t;
      particles(walking&&falling(),weather==='snow',particleTime);
      if(walking){
        scene.fog.near*=visibility;
        scene.fog.far*=visibility;
      }
    }
  };
}
