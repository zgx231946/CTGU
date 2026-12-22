import * as T from 'three';

// Share the same spherical openings between the colour pass, shadows and collision tests.
export function damage(){
  const cuts=Array.from({length:16},()=>new T.Vector4(0,0,0,0));
  const count={value:0};
  const targets=[];
  const ray=new T.Raycaster();
  ray.layers.enable(1);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  function cutShader(shader){
    shader.uniforms.holes={value:cuts};
    shader.uniforms.holeCount=count;
    shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 p=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      surface=(modelMatrix*p).xyz;
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 surface; uniform vec4 holes[16]; uniform int holeCount;\n'+
      shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      vec3 face=cross(dFdx(surface),dFdy(surface));
      if(surface.z>1.1||abs(face.z)<.75*length(face)){
        for(int i=0;i<holeCount;i++){
          vec3 delta=surface-holes[i].xyz;
          if(dot(delta,delta)<holes[i].w)discard;
        }
      }`);
  }
  depth.onBeforeCompile=cutShader;
  function register(mesh){
    mesh.material.onBeforeCompile=cutShader;
    mesh.customDepthMaterial=depth;
    targets.push(mesh);
  }
  function missing(p){
    for(let i=0;i<count.value;i++){
      const q=cuts[i];
      if((p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2<q.w)return true;
    }
    return false;
  }
  function aim(origin,dir,limit){
    ray.set(origin,dir);
    ray.far=limit;
    const hit=ray.intersectObjects(targets,false).find(h=>
      (h.point.z<=1.1&&Math.abs(h.face.normal.z)>=.75)||!missing(h.point));
    return hit?.point;
  }
  function breakAt(point,radius){
    if(count.value===cuts.length)cuts.push(cuts.shift());
    else count.value++;
    cuts[count.value-1].set(point.x,point.y,point.z,radius*radius);
  }
  return {register,missing,aim,breakAt,reset(){count.value=0},count};
}
