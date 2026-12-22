import * as T from 'three';

// Index just the nearby triangles for footsteps and the chase camera.
// All coordinates use the Z-up frame of the exported campus.
export function terrain(damage) {
  const cells=new Map(), cell=x=>Math.floor(x/12), key=(x,y)=>x+1024*y;
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), hit=new T.Vector3();
  const ray=new T.Ray(), down=new T.Vector3(0,0,-1);

  function add(name,xyz,indices,base,solid) {
    if(['校红','松石','波光','斑线','条草','花白','桃粉','银杏','香樟','嫩绿','樱花','深绿','松青','柳叶','春桃'].includes(name))return;
    const water=name==='溪流';
    for(let i=0;i<indices.length;i+=3) {
      const u=3*(base+indices[i]), v=3*(base+indices[i+1]), w=3*(base+indices[i+2]);
      a.fromArray(xyz,u); b.fromArray(xyz,v); c.fromArray(xyz,w);
      if(Math.min(a.z,b.z,c.z)>24||Math.max(a.z,b.z,c.z)<-.1)continue;
      const left=cell(Math.min(a.x,b.x,c.x)),right=cell(Math.max(a.x,b.x,c.x));
      const bottom=cell(Math.min(a.y,b.y,c.y)),top=cell(Math.max(a.y,b.y,c.y));
      const triangle={xyz,u,v,w,water,solid};
      for(let x=left;x<=right;x++)for(let y=bottom;y<=top;y++){
        const id=key(x,y);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(triangle);
      }
    }
  }

  function trace(origin,direction,length) {
    ray.set(origin,direction);
    const x0=cell(origin.x),y0=cell(origin.y);
    const x1=cell(origin.x+direction.x*length),y1=cell(origin.y+direction.y*length);
    let distance=length,water=false;
    for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++){
      for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++){
        const list=cells.get(key(x,y));
        if(!list)continue;
        for(const tri of list) {
          const {xyz,u,v,w}=tri;
          if(!ray.intersectTriangle(a.fromArray(xyz,u),b.fromArray(xyz,v),c.fromArray(xyz,w),false,hit))continue;
          if(tri.solid&&damage.missing(hit)&&(hit.z>1.1||Math.abs(b.sub(a).cross(c.sub(a)).normalize().z)<.75))continue;
          const d=origin.distanceTo(hit);
          if(d<distance){distance=d;water=tri.water;}
        }
      }
    }
    return {distance,water};
  }

  function height(x,y,z) {
    const origin=new T.Vector3(x,y,z+.52);
    const {distance,water}=trace(origin,down,1.16);
    return water||distance>=1.16 ? null : origin.z-distance;
  }

  function step(p,dx,dy,clearance=.36) {
    const z=height(p.x+dx,p.y+dy,p.z);
    if(z===null)return;
    const direction=new T.Vector3(dx,dy,0), length=direction.length()+clearance;
    direction.normalize();
    const origin=p.clone();
    // The bridge handrail spans .97–1.12 m above the deck, between the other probes.
    for(const level of [.58,1.04,1.22]) {
      origin.z=p.z+level;
      if(trace(origin,direction,length).distance<length)return;
    }
    p.set(p.x+dx,p.y+dy,z);
    return true;
  }
  return {add,trace,height,step};
}
