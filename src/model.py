"""Run in Blender on the original .blend. All distances in metres, Z up."""
from pathlib import Path
import base64
import json
import math
import random
import zlib

import bpy
import bmesh
import numpy as np
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1]
campus = bpy.context.scene
rng = random.Random(24)
materials = bpy.data.materials
room = bpy.data.scenes.new('图书馆 · 二楼阅览区（示意）')
room.world = campus.world
obstacles = []


def new_material(name, hex_color):
    m = materials.new(name)
    m.diffuse_color = [((v / 255 + .055) / 1.055) ** 2.4 for v in bytes.fromhex(hex_color)] + [1]
    inputs=m.node_tree.nodes.get('Principled BSDF').inputs
    inputs['Base Color'].default_value=m.diffuse_color
    if name in ('灯管','窗景'):
        inputs['Emission Color'].default_value=m.diffuse_color
        inputs['Emission Strength'].default_value=4 if name=='灯管' else 1.5
    return m


for name, color in {
    '浅铝':'b1c7cb', '靛灰':'384f5c', '铜棕':'965739', '暖木':'cd9563',
    '胡桃':'774536', '红木':'984f38', '板缝':'b9bcb7', '墙漆':'f7f4ea',
    '地砖':'e4e0d5', '灯管':'fffdf2', '窗景':'c6e6f3', '竹绿':'3a896d',
    '隔断':'adddd9','墨绿':'185850','花岗岩':'b5afa6', '天蓝':'81b8cd',
    '象牙':'ffedd5','橘红':'d7744e','藏青':'364861','叶青':'72ac72',
    '松石':'42abb4','波光':'9fe4df','桃粉':'f294a1','新芽':'a4c966',
}.items():
    new_material(name, color)


class Parts:
    """Batch small components by editable assembly, rather than one object per book."""
    def __init__(self, scene, name):
        self.scene, self.name = scene, name
        self.points, self.faces, self.indices, self.slots = [], [], [], {}

    def add(self, mat, pts, faces):
        start = len(self.points)
        self.points.extend(pts)
        self.faces.extend(tuple(start + i for i in f) for f in faces)
        self.indices.extend([self.slots.setdefault(mat, len(self.slots))] * len(faces))

    def box(self, mat, x, y, z, w, d, h, a=0):
        c, s = math.cos(a), math.sin(a)
        pts = [(x+u*c-v*s, y+u*s+v*c, z+t) for t in (-h/2,h/2)
               for u,v in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
        self.add(mat, pts, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])

    def pole(self, mat, p, q, r, end=None, n=8):
        axis = (Vector(q) - Vector(p)).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        ring = [u*math.cos(math.tau*i/n)+v*math.sin(math.tau*i/n) for i in range(n)]
        pts = [Vector(p)+r*b for b in ring] + [Vector(q)+(end if end is not None else r)*b for b in ring]
        self.add(mat, pts, [tuple(reversed(range(n))), tuple(range(n,2*n))] +
                 [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        for name in self.slots:
            mesh.materials.append(materials[name])
        mesh.polygons.foreach_set('material_index', np.asarray(self.indices, dtype=np.int32))
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        self.scene.collection.objects.link(obj)
        return obj


def library():
    # Two older landscaping trees were embedded in the solid front wings.
    trees=campus.objects['林冠 · 01']
    mesh=bmesh.new()
    mesh.from_mesh(trees.data)
    pending=[v for v in mesh.verts if any(
        (trees.matrix_world@v.co-Vector((-147,y,0))).xy.length<2 for y in (81,169))]
    moved=set()
    while pending:
        v=pending.pop()
        if v not in moved:
            moved.add(v)
            v.co.x-=11
            pending.extend(e.other_vert(v) for e in v.link_edges)
    mesh.to_mesh(trees.data)
    mesh.free()
    b = Parts(campus, '精修 · 弧面遮阳百叶与幕墙点支座')
    for sign in (-1,1):
        for i in range(32):
            angle = (i+.5)*math.pi/64
            for level in range(5):
                for dz in (.48,1.42,2.38):
                    b.box('靛灰', -132-19.77*math.cos(angle),125+sign*(30-19.77*math.sin(angle)),
                          1+level*4.46+dz,.87,1.02,.105,sign*angle)
        for i in range(5):
            for j in range(5):
                y, z = 125+sign*(32.5+j*3.08), 2.62+i*4.46
                b.box('浅铝',-151.41,y,z,.18,.09,2.48)
                b.box('浅铝',-151.42,y,z+.52,.22,2.5,.1)
                b.box('白石',-151.5,y,z-1.23,.52,2.64,.14)
        for i in range(5):
            b.box('白石', -94,125+sign*49.94, 1.33+4.5*i,78,.54,.18)
            for j in range(32):
                b.box('浅铝',-132+j*2.45,125+sign*49.89, 2.7+4.5*i,.09,.32,2.64)
    for i in range(13):
        y=113+i*2
        b.box('浅铝',-135.68,y,14.54,.14,.07,19.88)
        for j in range(10):
            b.box('银灰',-135.8,y,5+j*2,.24,.23,.2)
    b.finish()
    b=Parts(campus,'精修 · 馆前门厅与求索石屏风')
    b.box('白石',-139.54,125,.81,7.1,23.4,1.1)
    for i in range(6):
        y=125+(i-2.5)*2.25
        b.box('靛灰',-136.1,y,2.69,.25,2.24,3.26)
        for s in (-1,1):
            b.box('天光',-136.24,y+.545*s,2.72,.08,1.03,2.98)
            b.box('铜边',-136.33,y+.14*s,2.55,.08,.07,.92)
    for s in (-1,1):
        for y in (125+8.4*s,125+11*s):
            b.pole('银灰',(-147.45,y,1.33),(-143.25,y,2.34),.075)
            b.pole('银灰',(-143.25,y,2.34),(-141,y,2.34),.075)
            for i in range(5):
                x=-147.45+i*1.05
                b.pole('银灰',(x,y,.28+i*.25),(x,y,1.33+i*.25),.055)
            b.pole('银灰',(-141,y,1.36),(-141,y,2.34),.055)
        b.box('靛灰',-185,125+s*5.6,5.15,.32,.32,7.85)
        for x in (-213,-179):
            for y in (125+14*s,125+35*s):
                for k in range(4):
                    b.box('木色',x,y+s*k*.135,.82,3.4,.11,.1)
                for k in (-1,1):
                    b.box('金属',x+k*1.24,y+s*.2,.55,.16,.54,.54)
    for h in (1.4,8.98):
        b.box('靛灰',-185,125,h,.32,11.3,.24)
    for row in range(6):
        for col in range(9):
            y,z=125+(col-4)*1.24,2.04+row*1.25
            b.box('靛灰',-185,y,z,.18,1.24,.105)
            b.box('靛灰',-185,y-.5,z+.54,.18,.11,1.23)
            b.box('靛灰',-185,y+.18,z+.3,.18,.6,.1)
            b.box('靛灰',-185,y+.44,z+.67,.18,.1,.74)
    b.finish()
    # Roof glazing frames, service vents and parapet copings.
    b=Parts(campus,'精修 · 采光顶与通风设备')
    for s in (-1,1):
        b.box('白石',-102,125+s*49.75,24.4,98,.66,.22)
        for i in range(5):
            x=-72-i*9.1
            for j in range(8):
                b.box('银灰',x+j*.43,125+s*33,24.46,.14,18,.16)
        for x in (-139,-135,-131,-127):
            b.box('浅铝',x,125+s*31,25.94,.14,9.4,.16)
    for y in range(112,139,4):
        b.box('白石',-90.5,y,25.75,49,.14,.16)
    b.finish()


def grounds():
    # Derive extra mullions from the window panels already placed on each facade.
    b=Parts(campus,'精修 · 教学楼窗框与窗台')
    for obj in list(campus.objects):
        if not obj.users_collection[0].name.startswith(('05 ','06 ','07 ')) or '题字' in obj.name:
            continue
        for f in obj.data.polygons:
            if len(f.vertices)!=4 or obj.material_slots[f.material_index].name not in ('湖蓝','玻璃'):
                continue
            pts=[obj.matrix_world@obj.data.vertices[k].co for k in f.vertices]
            lo,hi=min(p.z for p in pts),max(p.z for p in pts)
            if not 1.5<hi-lo<3.4 or f.area<14:
                continue
            p,q=[p for p in pts if p.z<lo+.1][:2]
            if q.x<p.x or (q.x==p.x and q.y<p.y):
                continue
            a=math.atan2(q.y-p.y,q.x-p.x)
            length=(p-q).length
            b.box('白石',(p.x+q.x)/2,(p.y+q.y)/2,lo,length,.52,.12,a)
            n=round(length/2.5)
            for j in range(1,n):
                c=p.lerp(q,j/n)
                b.box('浅铝',c.x,c.y,(lo+hi)/2,.085,.39,hi-lo,a)
    b.finish()
    b=Parts(campus,'精修 · 溪岸春花与水光')
    creek=next(o for o in campus.objects if o.name.startswith('求索溪 · 石'))
    for face in creek.data.polygons:
        if creek.material_slots[face.material_index].name!='溪流':
            continue
        a,c,d,e=[creek.matrix_world@creek.data.vertices[k].co for k in face.vertices]
        for i in range(int(face.area/26)):
            u=rng.uniform(.05,.95)
            p=a.lerp(c,u).lerp(e.lerp(d,u),rng.uniform(.1,.9))
            b.box(rng.choice(['波光','松石','湖岸']),p.x,p.y,.149,rng.uniform(.045,.17),rng.uniform(.36,2.2),.012,.15)
    for y in range(28,224,9):
        if 114<y<140:
            continue
        for x in (-236,-231):
            if x==-231 and 83<y<167:
                continue
            z=rng.uniform(4.1,6.6)
            b.pole('树干',(x,y,0),(x,y,z),.21,.14)
            for j in range(5):
                a=j*math.tau/5
                px,py=x+1.7*math.cos(a),y+1.7*math.sin(a)
                h=z+rng.uniform(-.7,1)
                b.pole('树干',(x,y,z*.55),(px,py,h),.12,.05)
                b.pole(rng.choice(['桃粉','樱花','春桃']),(px,py,h-1.4),(px,py,h+.55),.85,1.92,7)
                b.pole(rng.choice(['樱花','花白']),(px,py,h+.55),(px,py,h+1.86),1.92,.76,7)
    b.finish()
    b=Parts(campus,'精修 · 体育馆侧窗与入口格栅')
    for sign in (-1,1):
        for k in range(9):
            x=-180+6.6*k
            y=241+sign*32.76
            b.box('玻璃',x,y,5.58,6.28,.15,8.3)
            b.box('白石',x-3.19,y,5.55,.35,.57,11.1)
            for j in range(4):
                b.box('浅铝',x,y,1.42+j*2.77,6.5,.36,.15)
            for j in (-1,0,1):
                b.box('银灰',x+j*1.58,y,5.58,.1,.29,8.3)
        for j in range(8):
            b.box('暖木',-186.12,241+sign*(8+j*3.25),4.95,.48,.45,9.9)
    b.finish()
    b=Parts(campus,'精修 · 三处运动场球网')
    for name in ('中心体育场','东苑体育场','沁苑体育场'):
        obj=next(o for o in campus.objects if o.name.startswith(name))
        posts=[obj.matrix_world@f.center for f in obj.data.polygons
               if obj.material_slots[f.material_index].name=='白石'
               and abs(f.center.z-2.9)<.01 and f.area<.09]
        assert len(posts)==4, posts
        center=sum(posts,Vector())/4
        for i in (0,2):
            left,right=posts[i:i+2]
            back=((left+right)/2-center).normalized()*1.84
            down=Vector((0,0,2.5))
            for j in range(25):
                p=left.lerp(right,j/24)
                b.pole('白石',p+back,p+back-down,.015,n=4)
                b.pole('白石',p,p+back,.015,n=4)
            for j in range(10):
                delta=back-down*(j/9)
                b.pole('白石',left+delta,right+delta,.015,n=4)
                for p in (left,right):
                    b.pole('白石',p+delta-back,p+delta,.015,n=4)
    b.finish()


def plant(b,x,y,size=1):
    b.pole('象牙',(x,y,0),(x,y,.54*size),.2*size,.29*size,16)
    b.pole('胡桃',(x,y,.53*size),(x,y,.55*size),.26*size)
    for j in range(17):
        a=j*2.4
        r=rng.uniform(.25,.63)*size
        pt=Vector((x+r*math.cos(a),y+r*math.sin(a),.52*size+rng.uniform(.34,1.04)*size))
        root=Vector((x,y,.52*size))
        mid=root.lerp(pt,.65)
        mid.z+=.12*size
        mat=rng.choice(['叶青','竹绿','新芽','松青'])
        b.pole(mat,root,mid,.018*size,.103*size,5)
        b.pole(mat,mid,pt,.103*size,.006,5)
    obstacles.append([x,y,size*.68,size*.68])


def interior():
    glass=materials['隔断']
    glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.16
    glass.diffuse_color[3]=.16
    b=Parts(room,'02F · 阅览厅与采光窗')
    box=b.box
    box('板缝',0,0,-.09,26,30,.16)
    for i in range(-13,13):
        for j in range(-15,15):
            accent=abs(i+.5)==.5 and j%3==0
            box('浅铝' if accent else '地砖',i+.5,j+.5,-.03,.994,.994,.06)
    box('墙漆',0,-15,2.2,26,.2,4.4)
    box('墙漆',0,0,4.45,26,30,.1)
    for x,y,w,a in ((-13,0,30,math.pi/2),(13,0,30,math.pi/2),(0,15,26,0)):
        for z,h in ((.39,.78),(3.99,.82)):
            box('墙漆',x,y,z,w,.32,h,a)
        box('窗景',x,y,2.18,w,.05,2.82,a)
        for k in range(1,int(w)):
            off=k-w/2
            box('墙漆',x+off*math.cos(a),y+off*math.sin(a),2.18,.085,.21,2.84,a)
        for z in (.79,2.93,3.57):
            box('瓷白',x,y,z,w,.4,.092,a)
    for y in range(-12,15,4):
        box('墙漆',0,y,4.13,26,.35,.58)
    for x in (-9.8,-2,2,9.8):
        for y in (-9,1,11):
            box('墙漆',x,y,2.16,.52,.52,4.32)
            box('暖灰',x,y,.095,.54,.54,.19)
            obstacles.append([x,y,.54,.54])
    for x in (-10.8,-6.5,-3.1,0,3.1,6.5,10.8):
        for y in range(-14,15,4):
            for dx in (-.61,.61):
                box('金属',x+dx,y,3.97,.014,.014,.94)
            box('银灰',x,y,3.51,1.6,.21,.074)
            box('灯管',x,y,3.464,1.56,.181,.024)
    for s in (-1,1):
        x=s*7.15
        box('隔断',x,-11.3,1.74,11.7,.044,3.48)
        box('墨绿',x,-11.3,1.16,11.7,.057,.16)
        box('浅铝',x,-11.3,3.5,11.7,.12,.14)
        for i in range(9):
            box('银灰',s*(1.3+i*1.46),-11.3,1.75,.052,.1,3.5)
        for i in (-1,1):
            box('金属',s*1.48,-11.3+i*.1,1.18,.042,.046,.8)
        obstacles.append([x,-11.3,11.7,.1])
        for y in (13.8,-10,-13.6):
            plant(b,11.66*s,y,1.28)
        plant(b,2.03*s,-9.67,1.1)
        plant(b,2.16*s,11.73,1.25)
    box('墨绿',0,-11.3,3.11,3.4,.16,.66)
    box('墨绿',0,-14.85,2.15,5,.12,1.1)
    b.finish()

    colors=['象牙','象牙','藏青','竹绿','橘红','暖木','天蓝','墨绿','花白','红瓦']
    for row,y in enumerate((-6.8,-2.75,1.3,5.35,9.4)):
        b=Parts(room,f'02F · 阅览桌椅 {row+1}')
        box=b.box
        for x in (-7.85,-4.18):
            obstacles.append([x,y,3.02,2.56])
            box('红木',x,y,.757,3,1.29,.09)
            box('胡桃',x,y,.97,2.99,.046,.4)
            box('暖木',x,y,1.19,3,.23,.055)
            for s in (-1,1):
                box('胡桃',x+s*1.42,y,.37,.09,1.21,.74)
                box('红木',x+s*1.42,y,1,.09,.38,.48)
                for k in (-1,0,1):
                    cx,cy=x+k*.96,y+s*.97
                    box('胡桃',cx,cy,.44,.48,.49,.067)
                    box('铜棕',cx,cy+s*.224,.79,.47,.046,.22)
                    for side in (-1,1):
                        box('铜棕',cx+side*.207,cy+s*.21,.47,.042,.046,.94)
                        box('铜棕',cx+side*.207,cy-s*.21,.22,.042,.046,.44)
                    box('暖木',cx,cy+s*.22,.91,.49,.055,.045)
                    if rng.random()<.64:
                        a=rng.uniform(-.28,.28)
                        box(rng.choice(colors),cx,y+s*.35,.822,.37,.264,.036,a)
                        box('象牙',cx,y+s*.35,.846,.355,.25,.012,a)
                    if rng.random()<.32:
                        b.pole('天蓝',(cx+.33,y+s*.24,.81),(cx+.33,y+s*.24,1.04),.042)
                        b.pole('浅铝',(cx+.33,y+s*.24,1.04),(cx+.33,y+s*.24,1.08),.034)
        b.finish()
    for row,y in enumerate((-6.5,-2.5,1.5,5.5,9.5)):
        b=Parts(room,f'02F · 开架书列 {row+1}')
        box=b.box
        for x in (4.65,8.13):
            obstacles.append([x,y,2.78,.7])
            box('胡桃',x,y,1,2.74,.05,1.92)
            for k in range(4):
                box('红木',x+(k-1.5)*.9,y,.99,.052,.66,1.98)
            for j in range(6):
                z=.13+j*.36
                box('铜棕',x,y,z,2.78,.69,.047)
                if j==5:
                    break
                for s in (-1,1):
                    for k in range(3):
                        off=-1.315+.90*k
                        for i in range(rng.randint(8,11)):
                            w=rng.uniform(.048,.083)
                            h=rng.uniform(.21,.305)
                            if off+w>-.49+.90*k:
                                break
                            box(rng.choice(colors),x+off+w/2,y+s*rng.uniform(.15,.185),z+.024+h/2,w-.004,.245,h)
                            if i%3==0:
                                box('象牙',x+off+w/2,y+s*.312,z+.088,w-.007,.01,.026)
                            off+=w
            box('象牙',x-1.384,y,1.09,.034,.52,1.68)
            box('墨绿',x-1.41,y,1.68,.027,.51,.24)
        b.finish()
    # A real camera and lighting for previewing the independent Blender scene.
    data=bpy.data.cameras.new('二楼中轴')
    cam=bpy.data.objects.new(data.name,data)
    room.collection.objects.link(cam)
    cam.location=(0,-9.6,1.58)
    cam.rotation_euler=(math.pi/2,0,0)
    data.lens=21
    room.camera=cam
    room.render.engine='CYCLES'
    room.cycles.samples=32
    room.cycles.use_denoising=True
    for x in (-7,0,7):
        light=bpy.data.lights.new('采光','AREA')
        light.energy=1300
        light.shape='RECTANGLE'
        light.size=6
        light.size_y=24
        obj=bpy.data.objects.new(light.name,light)
        obj.location=(x,0,3.4)
        room.collection.objects.link(obj)


def encode_stream(stream):
    # Zigzag maps small signed deltas to small unsigned values. Group bytes
    # of equal significance so DEFLATE can compress the mostly zero high bytes.
    delta=np.frombuffer(stream,dtype='<i4')
    zigzag=((delta<<1)^(delta>>31)).astype('<u4')
    planes=zigzag.view(np.uint8).reshape(-1,4).T.tobytes()
    return base64.b64encode(zlib.compress(planes,9)).decode()


def pack(scene):
    """Millimetre integer positions and delta indices. Split shared vertices at colour seams."""
    chunks=[]
    for obj in scene.objects:
        if obj.type!='MESH' or obj.name.startswith('摄影棚') or obj.users_collection[0].name[:2] in ('13','14'):
            continue
        mesh=obj.data
        n=len(mesh.loop_triangles)
        triangles=np.empty(n*3,dtype=np.int32)
        mesh.loop_triangles.foreach_get('vertices',triangles)
        mats=np.empty(n,dtype=np.int32)
        mesh.loop_triangles.foreach_get('material_index',mats)
        pts=np.empty(len(mesh.vertices)*3,dtype=np.float32)
        mesh.vertices.foreach_get('co',pts)
        transform=np.array(obj.matrix_world)
        xyz=pts.reshape(-1,3)@transform[:3,:3].T+transform[:3,3]
        for index,slot in enumerate(obj.material_slots):
            faces=triangles.reshape(-1,3)[mats==index].ravel()
            if not faces.size:
                continue
            used,indices=np.unique(faces,return_inverse=True)
            coords=np.rint(xyz[used]*1000).astype('<i4')
            chunks.append((slot.name,coords,indices.astype('<i4')))
    header=[]
    stream=bytearray()
    for name,coords,indices in chunks:
        header.append([name,len(coords),len(indices)])
        for array in (coords,indices):
            array[1:]-=array[:-1]
            stream.extend(array.tobytes())
    print(scene.name,len(chunks),sum(h[2] for h in header)//3,'triangles')
    return dict(parts=header,data=encode_stream(stream))


library()
grounds()
interior()
bpy.context.view_layer.update()
room.view_layers[0].update()
# Keep the working file immutable, even on repeated builds.
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT.parent/'三峡大学_精修与室内.blend'),compress=True,copy=True)
palette={m.name:[round(c,4) for c in m.diffuse_color[:3]] for m in materials}
result=dict(colors=palette,outside=pack(campus),inside=pack(room),obstacles=obstacles)
(OUT/'campus.js').write_text('window.campus='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
