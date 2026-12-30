import * as T from 'three';

// All exterior materials use the same sky, including the creek's mirror pass.
export const sunlight=new T.Vector3();
export const skyLight={
  sun:{value:new T.Vector3()},moon:{value:new T.Vector3()},
  skyTint:{value:new T.Color()},glare:{value:new T.Color()},waterTone:{value:new T.Color()},
  daylight:{value:1},twilight:{value:0},clouds:{value:0},lamps:{value:0},
  wetness:{value:0},snowCover:{value:0},winter:{value:0}
};
const {smoothstep}=T.MathUtils;
const tint=new T.Color();
export function setLight(scene,room,minute,rise,weather,season){
  const {sun,fill,lamps,outskirts}=scene.userData;
  const sky=skyLight;
  const phase=(minute-720)*Math.PI/720;
  const altitude=Math.cos(phase)-Math.cos((720-rise)*Math.PI/720);
  const day=smoothstep(altitude,-.22,.17);
  const haze={sun:0,cloud:.27,rain:1,snow:.84}[weather];
  const dusk=(1-smoothstep(Math.abs(altitude),.08,.41))*(1-haze)*day;
  const rain=Number(weather==='rain'),snow=Number(weather==='snow');
  const lights=1-smoothstep(altitude,-.08,.32)*(1-.57*haze);
  sky.daylight.value=day;
  sky.twilight.value=dusk;
  sky.clouds.value=haze;
  sky.wetness.value=rain;
  sky.snowCover.value=snow;
  sky.winter.value=Number(season===3);
  sky.lamps.value=lights;
  sky.sun.value.set(-.08-.44*Math.cos(phase),Math.sin(phase),altitude).normalize();
  sky.moon.value.set(-Math.sin(phase)*1.7-.17,-Math.cos(phase),.31).normalize();
  sky.skyTint.value.setHex(0x263961).lerp(tint.setHex(0xb5e2ff),day)
    .lerp(tint.setHex(0xf39688),dusk)
    .lerp(tint.setHex(snow?0xd2dfef:0x9baec6).multiplyScalar(.06+.94*day),haze);
  sky.glare.value.setHex(0xfff3d4).lerp(tint.setHex(0xff9e52),dusk).multiplyScalar(day*(1-haze));
  sky.waterTone.value.setHex(0x10223c).lerp(tint.setHex(0x237c98),day)
    .lerp(tint.setHex(0x243962),dusk).lerp(tint.setHex(0x506b80),day*haze);
  scene.fog.color.copy(sky.skyTint.value);
  scene.background.copy(scene.fog.color).multiplyScalar(1+.34*day);
  outskirts.material.color.setHex([0x5c784d,0x426942,0x896338,0x635e53][season])
    .lerp(tint.setHex(0xd2dce5),snow).multiplyScalar(.11+.89*day);

  // Keep the key above the horizon for short, stable ground projections.
  sunlight.copy(sky.sun.value).lerp(sky.moon.value,1-day);
  sunlight.z=Math.max(.43,sunlight.z);
  sunlight.setLength(1500);
  sun.position.copy(sun.target.position).add(sunlight);
  sun.color.setHex(0x92bcff).lerp(tint.setHex(0xfff3da),day).lerp(tint.setHex(0xff9955),dusk);
  sun.intensity=(.68+day*2.55+dusk*1.1)*(1-.82*haze);
  fill.color.setHex(0x89abfa).lerp(tint.setHex(0xcfebff),day).lerp(tint.setHex(0xbdc8ff),dusk);
  fill.groundColor.setHex(0x685b89).lerp(tint.setHex(0xe3d6b6),day).lerp(tint.setHex(0xc68aa5),dusk);
  fill.intensity=.61+day*(1.06+haze*.61-dusk*.33);
  lamps(lights,rain);
  room.userData.sun.intensity=day*(1.86-1.4*haze);
  room.userData.sun.color.copy(sun.color);
  room.userData.window.color.copy(scene.fog.color);
  return 1-.45*rain-.32*snow-.1*(1-day);
}

function noiseMap(){
  const bytes=new Uint8Array(256*256);
  for(let i=0;i<bytes.length;i++)bytes[i]=T.MathUtils.seededRandom()*256;
  const map=new T.DataTexture(bytes,256,256,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
const grain=noiseMap();

// Continue the landscape below the edge of the tabletop in flight only.
// The map and the walkable mesh still end at the original campus boundary.
export function outskirts(){
  const land=new T.Mesh(new T.PlaneGeometry(3600,3800),new T.MeshBasicMaterial({color:0x4d6550}));
  land.position.z=-.55;
  land.visible=false;
  land.material.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:grain};
    shader.vertexShader='varying vec2 field;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      field=position.xy;`);
    shader.fragmentShader='varying vec2 field; uniform sampler2D grain;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float tree=texture2D(grain,field*.002).r;
        float grove=texture2D(grain,field*.00023).r;
        float hill=texture2D(grain,field*.00005).r;
        outgoingLight*=.23+tree*.36+grove*.58+hill*.73;
        outgoingLight+=vec3(.21,.084,.036)*smoothstep(.54,.95,grove*hill);
        #include <opaque_fragment>`);
  };
  return land;
}

// A continuous strip around the horizon. Keep the distant city out of the
// campus mesh, radar and collision data.
function skyline(){
  const c=document.createElement('canvas');
  const w=c.width=4096,h=c.height=256;
  const ctx=c.getContext('2d'),rand=T.MathUtils.seededRandom;
  for(let layer=0;layer<3;layer++){
    const waves=Array.from({length:16},(_,i)=>[rand()*6.28,7+i*i,15/(1+i*.8)]);
    ctx.fillStyle=['#c48194','#986d88','#625a79'][layer];
    for(let x=0;x<w;x++){
      const a=x*2*Math.PI/w;
      let height=103-layer*21;
      for(const [phase,freq,amp] of waves)height+=Math.sin(a*freq+phase)*amp;
      ctx.fillRect(x,h-height,1,height+1);
    }
  }
  for(let x=0;x<w;){
    const width=Math.floor(5+rand()*17);
    const roof=h-Math.round(36+rand()**3*65+Math.sin(x*.03)*12);
    ctx.fillStyle=rand()<.5?'#43455f':'#53506b';
    ctx.fillRect(x,roof,width,h-roof);
    ctx.fillRect(x+2,roof-3,width*.5,4);
    ctx.fillStyle='#292f4c';
    ctx.fillRect(x,roof,width*.3,h-roof);
    if(roof<h-80){
      ctx.fillRect(x+3,roof-13,1,12);
      ctx.fillStyle='#ff6458';
      ctx.fillRect(x+3,roof-14,1,2);
    }
    for(let y=roof+3;y<h;y+=4)for(let j=2;j<width-1;j+=3){
      if(rand()<.7)continue;
      ctx.fillStyle=rand()<.5?'#ffcb92':'#93afd4';
      ctx.fillRect(x+j,y,1.6,1.3);
    }
    x+=width+Math.round(rand()*6);
  }
  const map=new T.CanvasTexture(c);
  map.wrapS=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function outdoorSky(){
  const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{grain:{value:grain},horizon:{value:skyline()},...skyLight},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;
      }`,
    fragmentShader:`varying vec3 ray;
      uniform sampler2D grain,horizon;
      uniform vec3 sun,moon,skyTint,glare;
      uniform float daylight,twilight,clouds;
      void main(){
        vec3 d=normalize(ray);
        float a=max(d.z,0.),r=length(d-sun);
        float west=pow(max(0.,dot(d,sun)),4.);
        vec3 base=mix(skyTint,vec3(1.,.34,.11),west*twilight);
        vec3 blue=mix(vec3(.005,.009,.035),vec3(.085,.39,.87),daylight);
        blue=mix(blue,vec3(.068,.106,.32),twilight);
        blue=mix(blue,skyTint*.55,clouds);
        vec3 sky=mix(base,blue,smoothstep(.035,.44,a));
        sky*=1.-.63*smoothstep(.28,.9,a);
        float night=(1.-daylight)*(1.-clouds);
        if(night>.01){
          vec2 stars=d.xy/(1.+a)*188.;
          float seed=texture2D(grain,(floor(stars)+.5)/256.).r;
          float dotSize=length(fract(stars)-.5);
          sky+=vec3(.86,.92,1.)*night*step(.966,seed)*(1.-smoothstep(.02,.22,dotSize))*smoothstep(.05,.22,a);
          float m=length(d-moon);
          sky+=vec3(.8,.91,1.)*night*(.25*exp(-m*14.)+1.-smoothstep(.031,.034,m));
        }
        vec2 uv=d.xy*vec2(.022,.044)/(a+.115);
        float cloud=0.,weight=.52;
        for(int i=0;i<5;i++){
          cloud+=weight*texture2D(grain,uv).r;
          uv=mat2(1.82,1.,-1.,1.82)*uv;
          weight*=.5;
        }
        vec3 edge=mix(vec3(.055,.075,.14),vec3(1.),daylight);
        edge=mix(edge,mix(vec3(.69,.29,.36),vec3(1.,.45,.17),west),twilight);
        float density=cloud+clouds*.10-.12*(1.-smoothstep(0.,.26,clouds));
        vec3 bank=mix(edge,blue*.62,smoothstep(.53,.76,density));
        bank=mix(bank,skyTint*.72,smoothstep(.5,1.,clouds)*.6);
        sky=mix(sky,bank,smoothstep(.06,.19,a)*smoothstep(.44,.61,density)*.87);
        sky+=glare*(.56*exp(-r*6.)+1.5*exp(-r*22.));
        sky+=vec3(1.,1.,.83)*daylight*(1.-smoothstep(.3,.72,clouds))*(1.-smoothstep(.043,.046,r));
        float altitude=d.z+min(.18,cameraPosition.z*.00055);
        vec4 city=texture2D(horizon,vec2(atan(d.x,d.y)/6.283185+.5,(altitude+.035)*2.55));
        vec3 cityTone=mix(vec3(.05,.1,.19),vec3(.57,.82,1.),daylight);
        cityTone=mix(cityTone,vec3(1.),twilight);
        float windows=smoothstep(.67,.92,max(city.r,city.b));
        vec3 buildings=city.rgb*mix(cityTone,vec3(1.),(1.-daylight)*windows);
        sky=mix(sky,mix(buildings,base,.19+.32*daylight+.16*west+.15*clouds),city.a);
        sky=mix(skyTint,sky,smoothstep(-.022,.036,altitude));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=1;
  return sky;
}

export function shadeCrowns(material){
  const cut=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'leaves';
  material.onBeforeCompile=shader=>{
    cut(shader);
    shader.uniforms.grain={value:grain};
    Object.assign(shader.uniforms,skyLight);
    shader.fragmentShader='uniform sampler2D grain; uniform float winter,snowCover; uniform vec3 skyTint,glare;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=surface.xy+surface.z*vec2(.47,.75);
      float leaf=texture2D(grain,uv*.087).r;
      float clump=texture2D(grain,(surface.yz-surface.x*.61)*.018).r;
      float edge=max(0.,1.-abs(dot(normal,normalize(vViewPosition))));
      float bare=winter*step(vColor.g,vColor.r);
      if(leaf+.48*clump<.69*edge+bare*.42)discard;
      outgoingLight*=.1+leaf*.83+clump*.77;
      outgoingLight+=glare*.54*pow(edge,3.)*clump*leaf;
      float top=inverseTransformDirection(normal,viewMatrix).z;
      outgoingLight=mix(outgoingLight,skyTint*(.52+leaf*.5),
        snowCover*smoothstep(.12,.7,top+clump*.61));
      #include <opaque_fragment>`);
  };
}

// The source meshes batch all paints together. Store a surface code per
// vertex to preserve the same draw calls, damage cutouts and terrain index.
export function finishExterior(material,ground){
  const original=material.onBeforeCompile;
  material.customProgramCacheKey=()=>ground?'paving':'facade';
  material.onBeforeCompile=shader=>{
    original(shader);
    shader.uniforms.grain={value:grain};
    Object.assign(shader.uniforms,skyLight);
    shader.vertexShader='attribute float finish; varying float coating; varying vec3 site;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        site=position;
        coating=finish;`);
    shader.fragmentShader=`
      uniform sampler2D grain;
      uniform vec3 sun,glare,skyTint;
      uniform float wetness,snowCover,lamps,daylight;
      varying float coating;
      varying vec3 site;
    `+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-site);
        ${ground?paving:facade}
        #include <opaque_fragment>`);
  };
}

const paving=`
  vec2 p=site.xy;
  float grit=texture2D(grain,p*.29).r;
  float patchy=texture2D(grain,p*.011).r*.38+texture2D(grain,p*.0031).r*.62;
  outgoingLight*=.37+.66*grit+.54*patchy;
  if(coating>.5){
    float wet=smoothstep(.22,.76,patchy+.18*(grit-.5));
    float rough=texture2D(grain,p*vec2(.05,.23)).r-.5;
    vec3 ray=vec3(-eye.xy,eye.z);
    float shine=pow(1.-abs(eye.z),3.);
    vec3 sky=mix(skyTint*.52,glare+skyTint*.2,pow(max(dot(ray,sun),0.),10.));
    // Reproject the tree footprints onto the approximate canopy plane.
    vec2 offset=ray.xy*(5.+rough*3.)/max(.13,eye.z);
    float openSky=smoothstep(.28,.98,texture2D(map,vMapUv+offset/2048.).r);
    float streak=length((ray-sun+vec3(rough*.12,0.,0.))*vec3(1.,1.,.26));
    sky+=glare*1.8*exp(-streak*19.);
    if(coating>1.5){
      vec2 tile=abs(fract(p*vec2(.84,1.68))-.5);
      float joint=smoothstep(.48,.5,max(tile.x,tile.y));
      outgoingLight*=1.-.44*joint;
      wet*=.55;
    }else outgoingLight*=.84-.32*wetness;
    float reflectivity=mix(.07+.64*lamps*daylight,1.,wetness);
    outgoingLight+=sky*(.08+wet*.84)*(.11+.7*shine)*(.15+.85*openSky)*reflectivity;
  }
  float cover=coating<.5?.94:coating>1.5?.72:.31;
  // Retain road and lawn contrast at campus-map scale.
  cover*=1.-.52*smoothstep(160.,750.,cameraPosition.z);
  outgoingLight=mix(outgoingLight,skyTint*(.67+.31*grit),
    snowCover*cover*smoothstep(.05,.64,patchy));
`;

const facade=`
  if(coating>1.5){
    float grit=texture2D(grain,site.xy*.21).r;
    vec2 joint=abs(fract(site.xy*vec2(.62,1.24))-.5);
    outgoingLight*=.68+grit*.44-.29*smoothstep(.48,.5,max(joint.x,joint.y));
  }else if(coating>.5){
    vec3 n=normalize(cross(dFdx(site),dFdy(site)));
    vec3 ray=reflect(-eye,n);
    vec2 cell=vec2((site.x+site.y)*.36,site.z*.31);
    float light=texture2D(grain,(floor(cell)+.5)/256.).r;
    vec2 frame=abs(fract(cell)-.5);
    float pane=1.-smoothstep(.46,.5,max(frame.x,frame.y));
    float band=smoothstep(.0,.24,ray.z)*(1.-smoothstep(.24,.72,ray.z));
    vec3 tint=mix(vec3(.014,.041,.095),skyTint*.56,band);
    tint+=glare*pow(max(dot(ray,sun),0.),28.);
    vec3 room=mix(vec3(.025,.063,.13),vec3(1.,.49,.16),lamps*smoothstep(.61,.87,light));
    outgoingLight=mix(outgoingLight,tint+room*(.42+.44*frame.y),pane*.84);
  }
  if(snowCover>.5){
    float top=inverseTransformDirection(normal,viewMatrix).z;
    float cover=coating>1.5?.63:.78;
    cover*=1.-.54*smoothstep(160.,750.,cameraPosition.z);
    outgoingLight=mix(outgoingLight,skyTint*.83,cover*smoothstep(.48,.87,top));
  }
`;
