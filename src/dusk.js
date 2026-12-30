import * as T from 'three';

// Z-up, looking along University Road. Lift the key light above the disc
// to keep the street readable and the shadow frustum reasonably short.
export const sunlight=new T.Vector3(-165,1380,570);
export const sunset=new T.Vector3(-.119,1,.143).normalize();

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

export function eveningSky(){
  const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{grain:{value:grain},horizon:{value:skyline()},sun:{value:sunset}},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;
      }`,
    fragmentShader:`varying vec3 ray;
      uniform sampler2D grain,horizon;
      uniform vec3 sun;
      void main(){
        vec3 d=normalize(ray);
        float a=max(d.z,0.),r=length(d-sun);
        float west=pow(max(0.,dot(d,sun)),4.);
        vec3 base=mix(vec3(.69,.32,.38),vec3(1.,.34,.11),west);
        vec3 sky=mix(base,vec3(.068,.106,.32),smoothstep(.035,.38,a));
        sky=mix(sky,vec3(.009,.029,.11),smoothstep(.28,.84,a));
        vec2 uv=d.xy*vec2(.022,.044)/(a+.115);
        float cloud=0.,weight=.52;
        for(int i=0;i<5;i++){
          cloud+=weight*texture2D(grain,uv).r;
          uv=mat2(1.82,1.,-1.,1.82)*uv;
          weight*=.5;
        }
        vec3 edge=mix(vec3(.69,.29,.36),vec3(1.,.45,.17),west);
        vec3 bank=mix(edge,vec3(.088,.052,.184),smoothstep(.48,.69,cloud));
        sky=mix(sky,bank,smoothstep(.09,.19,a)*smoothstep(.41,.59,cloud)*.87);
        sky+=vec3(1.,.38,.095)*(.56*exp(-r*6.)+1.5*exp(-r*22.));
        sky+=vec3(1.,1.,.83)*(1.-smoothstep(.043,.046,r));
        float altitude=d.z+min(.18,cameraPosition.z*.00055);
        vec4 city=texture2D(horizon,vec2(atan(d.x,d.y)/6.283185+.5,(altitude+.035)*2.55));
        vec3 haze=mix(vec3(.31,.20,.31),vec3(.93,.38,.21),west);
        sky=mix(sky,mix(city.rgb,haze,.19+.36*west),city.a);
        sky=mix(vec3(.558,.275,.342),sky,smoothstep(-.022,.036,altitude));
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
    shader.fragmentShader='uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=surface.xy+surface.z*vec2(.47,.75);
      float leaf=texture2D(grain,uv*.087).r;
      float clump=texture2D(grain,(surface.yz-surface.x*.61)*.018).r;
      float edge=max(0.,1.-abs(dot(normal,normalize(vViewPosition))));
      if(leaf+.48*clump<.69*edge)discard;
      outgoingLight*=.1+leaf*.83+clump*.77;
      outgoingLight+=vec3(.62,.24,.055)*pow(edge,3.)*clump*leaf;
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
    shader.uniforms.sunset={value:sunset};
    shader.vertexShader='attribute float finish; varying float coating; varying vec3 site;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        site=position;
        coating=finish;`);
    shader.fragmentShader='uniform sampler2D grain; uniform vec3 sunset; varying float coating; varying vec3 site;\n'+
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
    vec3 sky=mix(vec3(.086,.127,.29),vec3(1.,.33,.143),
        pow(max(dot(ray,sunset),0.),10.));
    // Reproject the tree footprints onto the approximate canopy plane.
    vec2 offset=ray.xy*(5.+rough*3.)/max(.13,eye.z);
    float openSky=smoothstep(.28,.98,texture2D(map,vMapUv+offset/2048.).r);
    float streak=length((ray-sunset+vec3(rough*.12,0.,0.))*vec3(1.,1.,.26));
    sky+=vec3(1.,.52,.16)*1.8*exp(-streak*19.);
    if(coating>1.5){
      vec2 tile=abs(fract(p*vec2(.84,1.68))-.5);
      float joint=smoothstep(.48,.5,max(tile.x,tile.y));
      outgoingLight*=1.-.44*joint;
      wet*=.55;
    }else outgoingLight*=.62;
    outgoingLight+=sky*(.08+wet*.84)*(.11+.7*shine)*(.15+.85*openSky);
  }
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
    vec3 tint=mix(vec3(.014,.041,.095),vec3(.48,.24,.29),band);
    tint+=vec3(1.,.35,.09)*pow(max(dot(ray,sunset),0.),28.);
    vec3 room=mix(vec3(.025,.063,.13),vec3(1.,.49,.16),smoothstep(.7,.93,light));
    outgoingLight=mix(outgoingLight,tint+room*(.42+.44*frame.y),pane*.84);
  }
`;
