"""Original low-poly Army Chess miniature sculptures.
Run: blender -b --factory-startup --python create-army-models.py -- /tmp/army-chess-assets
CC0 1.0: original art/mesh source and generated assets, no external models.
Coordinates: x transverse, +y forward, z up. Models in bind/rest pose.
"""
import bpy, math, json, os, sys
from mathutils import Vector, Matrix
ROOT = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else os.getcwd()
os.makedirs(ROOT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
keys=['team','metal','dark','gold','leather','face','light']
colors=[(0.26,0.42,0.28),(0.38,0.43,0.48),(0.055,0.081,0.095),(0.82,0.58,0.21),(0.22,0.13,0.075),(0.67,0.39,0.23),(0.84,0.82,0.68)]
mats=[]
for name,col in zip(keys,colors):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,1); mats.append(m)
def roundv(v): return [round(float(c),4) for c in v]
class Mesh:
    def __init__(self, name, pivot):
        self.name=name; self.pivot=Vector(pivot); self.v=[];self.f=[];self.m=[]
    def poly(self, verts, polygons, material):
        i=len(self.v); self.v.extend([Vector(v) for v in verts]);self.f.extend([tuple(i+k for k in p) for p in polygons]);self.m.extend([material]*len(polygons))
    def rings(self,rings,mat):
        # rings = [(cx,cy,z,rx,ry),..] stable face order; octagon has rounded/chamfered corners
        verts=[(cx+x*rx,cy+y*ry,z) for cx,cy,z,rx,ry in rings for x,y in [(-.78,-1),(.78,-1),(1,-.65),(1,.65),(.78,1),(-.78,1),(-1,.65),(-1,-.65)]]
        n=8
        faces=[tuple(reversed(range(n)))]
        for j in range(len(rings)-1):
            faces.extend([(j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k) for k in range(n)])
        faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
        self.poly(verts,faces,mat)
    def box(self,c,d,m):
        x,y,z=c; a,b,e=[n*.5 for n in d];self.poly([(x+i*a,y+j*b,z+k*e) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],m)
    def segment(self,a,b,w0,w1,d0,d1,m):
        a,b=Vector(a),Vector(b);axis=(b-a).normalized(); x=Vector((1,0,0));x=(x-axis*x.dot(axis)).normalized();y=axis.cross(x)
        # 4 sided taper, rotated along bone
        verts=[]
        for point,ww,dd in [(a,w0*.5,d0*.5),(b,w1*.5,d1*.5)]:
            for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]: verts.append(point+x*ww*i+y*dd*j)
        self.poly(verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def blade(self,x,y,z,h=.38):
        # Stylized fantasy chess-token sword: graphic silhouette only; all imaginary proportions.
        a=len(self.v)
        self.poly([(x-.025,y,z),(x+.025,y,z),(x,y-.018,z),(x,y+.018,z),(x,y,z+h)],[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(0,3,1,2)],1)
        self.box((x,y,z-.015),(.11,.035,.035),3)
    def badge(self,x,y,z,s=.025):
        self.poly([(x-s,y,z),(x,y,z+s),(x+s,y,z),(x,y,z-s),(x,y+.018,z)],[(0,4,1),(1,4,2),(2,4,3),(3,4,0),(0,1,2,3)],3)
    def mesh(self,label,xshift):
        me=bpy.data.meshes.new(label+"_"+self.name)
        me.from_pydata(self.v,[],self.f);me.update()
        for mat in mats: me.materials.append(mat)
        for p,ma in zip(me.polygons,self.m): p.material_index=ma
        # Rigged parts: object origin is bind pivot; local geometry offset to preserve rest coordinates.
        ob=bpy.data.objects.new(label+"_"+self.name,me);bpy.context.collection.objects.link(ob)
        for v in me.vertices:v.co-=self.pivot
        ob.location=Vector((xshift,0,0))+self.pivot
        ob["bindPivot"]=roundv(self.pivot)
        # actual Blender evaluated triangle tessellation
        me.calc_loop_triangles()
        part={"name":self.name,"pivot":roundv(self.pivot),"vertices":[roundv(v.co+self.pivot) for v in me.vertices],"faces":[list(t.vertices)+[me.polygons[t.polygon_index].material_index] for t in me.loop_triangles]}
        return part,ob
def build(role,xshift):
    # Shared stylized proportions; rank-specific shoulder width, armor, and helmet.
    scale={'p':.91,'n':1.0,'b':1.03,'r':1.06,'q':1.09,'k':1.13}[role]
    heavy=role=='r'; 
    w=.165 if not heavy else .205
    pivots={"torso":(0,0,.53),"head":(0,0,1.04),"leftArm":(-w-.025,0,.94),"rightArm":(w+.025,0,.94),"leftLeg":(-.084,0,.53),"rightLeg":(.084,0,.53)}
    parts={name:Mesh(name,pivot) for name,pivot in pivots.items()}
    torso=parts['torso']
    # Belt, armored tunic sculpt. Collar and shoulder silhouette.
    torso.rings([(0,-.005,.46,w*.71,.094),(0,0,.54,w*.83,.105),(0,0,.91,w,.115),(0,0,.99,w*.69,.085)],0)
    torso.box((0,.017,.535),(w*1.65,.24,.07),2)
    torso.box((0,.146,.54),(.07,.035,.055),3)
    # chest faceted center plate; metal for guards, lighter textile for other ranks
    torso.rings([(0,.097,.62,w*.63,.038),(0,.1,.87,w*.8,.047),(0,.095,.91,w*.62,.04)],1 if heavy or role=='n' else 0)
    torso.badge(0,.155,.815,.04 if role in ('b','q','k') else .025)
    torso.box((0,-.12,.73),(.16,.10,.20),2)
    # rank sash/cape silhouettes, procedural prism behind the model.
    if role in ('q','k'):
        torso.poly([(-w*.9,-.11,.93),(w*.9,-.11,.93),(w*1.2,-.18,.43),(-w*1.2,-.18,.43),(0,-.22,.68)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,3,2,1)],0)
        torso.poly([(-w*.88,.166,.91),(-w*.55,.167,.91),(w*.72,.167,.60),(w*.88,.166,.61)],[(0,1,2,3),(3,2,1,0)],3)
    if role=='b':
        torso.box((-.10,.142,.75),(.07,.027,.035),3)
        torso.box((.10,.142,.75),(.07,.027,.035),3)
    # Legs: stance, trousers, boots. Boots extend modestly forward.
    for s,label in [(-1,'leftLeg'),(1,'rightLeg')]:
        leg=parts[label]; x=s*.084
        leg.segment((x,0,.52),(x+s*.025,-.01,.22),.135,.106,.14,.125,0)
        leg.segment((x+s*.025,-.01,.23),(x+s*.035,.008,.075),.116,.121,.132,.133,2)
        leg.box((x+s*.035,.045,.045),(.139,.215,.09),2)
        if heavy: leg.box((x+s*.027,.069,.24),(.10,.033,.087),1)
    # Shoulders, arm gauntlets, gloves. Each arm is independently pivotable.
    for s,label in [(-1,'leftArm'),(1,'rightArm')]:
        arm=parts[label];x=s*(w+.025)
        hand=(x+s*.040,.075,.57)
        arm.segment((x,0,.93),(x+s*.037,-.013,.75),.13 if not heavy else .17,.105,.133,.12,0 if role=='p' else 1)
        arm.segment((x+s*.037,-.013,.75),hand,.105,.094,.11,.105,1 if heavy else 0)
        arm.box(hand,(.09,.10,.11),2 if role!='q' else 4)
        if role in ('r','k','q'):
            arm.box((x,0,.92),(.155 if heavy else .14,.155,.08),1 if heavy else 3)
    # Pawn: stylized shield; higher ranks carry different abstract chess-weapon silhouettes.
    right=parts['rightArm'];x=w+.065
    right.blade(x,.075,.62,.26 if role=='p' else (.43 if role in ('q','k') else .34))
    if role=='r':
        left=parts['leftArm'];x=-w-.053;y=.10
        left.poly([(x-.125,y,.80),(x+.125,y,.80),(x+.10,y,.51),(x,y,.44),(x-.10,y,.51),(x,y+.067,.66)],[(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5),(0,4,3,2,1)],1)
        left.badge(x,y+.070,.66,.045)
    if role=='b':
        # Officer's insignia on hat and tabard.
        torso.badge(0,.154,.68,.028)
    # Sculpted jaw, cheek, forehead, visor/facial mark.
    head=parts['head']
    head.rings([(0,.012,1.04,.084,.068),(0,.022,1.10,.110,.088),(0,.017,1.27,.116,.099),(0,0,1.30,.092,.084)],5)
    head.box((0,.112,1.205),(.167,.028,.035),2)
    head.box((0,.117,1.166),(.047,.040,.048),5)
    head.box((0,.095,1.102),(.089,.033,.018),2)
    # Military hats (not real-world uniform insignia), clear role silhouettes.
    if role=='p':
        head.rings([(0,.0,1.235,.148,.116),(0,-.009,1.325,.125,.102),(0,-.011,1.359,.082,.078)],0)
        head.box((0,.054,1.243),(.281,.16,.027),1)
    elif role=='n':
        head.rings([(0,0,1.218,.146,.12),(0,0,1.34,.117,.087),(0,0,1.43,.028,.029)],1)
        head.box((0,.111,1.224),(.25,.055,.047),2)
    elif role=='b':
        head.rings([(0,-.014,1.25,.153,.114),(0,-.01,1.32,.14,.112),(0,-.022,1.36,.114,.104)],0)
        head.box((0,.113,1.254),(.265,.125,.024),2)
        head.badge(0,.112,1.30,.032)
    elif role=='r':
        head.rings([(0,0,1.18,.155,.131),(0,0,1.34,.155,.115),(0,-.02,1.386,.09,.08)],1)
        head.box((0,.132,1.219),(.237,.034,.045),2)
        head.box((0,.124,1.284),(.045,.03,.136),3)
    elif role=='q':
        head.rings([(0,0,1.245,.145,.116),(0,-.015,1.35,.12,.094),(0,-.025,1.395,.105,.073)],0)
        head.box((0,.113,1.26),(.267,.125,.025),2)
        head.poly([(0,-.035,1.36),(-.058,-.039,1.46),(0,-.06,1.53),(.058,-.039,1.46),(0,-.07,1.45)],[(0,1,2,3),(1,4,2),(2,4,3),(3,4,0),(0,4,1)],3)
    elif role=='k':
        head.rings([(0,0,1.24,.152,.121),(0,-.013,1.36,.137,.111),(0,-.016,1.40,.114,.083)],0)
        head.box((0,.107,1.25),(.288,.13,.034),2)
        head.box((0,.103,1.33),(.235,.04,.035),3)
        head.poly([(-.123,-.06,1.355),(.123,-.06,1.355),(.106,-.045,1.49),(.045,-.035,1.426),(0,-.03,1.52),(-.045,-.035,1.426),(-.106,-.045,1.49)],[(0,1,2,3,4,5,6),(6,5,4,3,2,1,0)],3)
        head.badge(0,.13,1.33,.035)
    # Uniform rank scaling around board-space origin. Geometry, origins and pivots share same scale.
    out=[]
    for label,p in parts.items():
        p.pivot*=scale;p.v=[v*scale for v in p.v]
        exp,ob=p.mesh(role,xshift)
        out.append(exp)
    ymax=max(v[2] for p in out for v in p['vertices'])
    return {'height':round(ymax,4),'parts':out}
roles="pnbrqk"
models={}
for i,role in enumerate(roles):
    models[role]=build(role,(i-2.5)*.88)
data={'materials':keys,'models':models}
# Write compact portable app data, no network loading. CommonJS export for validation.
with open(os.path.join(ROOT,'army-models.js'),'w') as f:
    f.write("/* Original Army Chess models, Blender 4.3.2. CC0-1.0. */\n(function(root){'use strict';const data="+json.dumps(data,separators=(',',':'))+";if(typeof module==='object'&&module.exports)module.exports=data;else root.ArmyChessModels=data;})(typeof window!=='undefined'?window:globalThis);\n")
with open(os.path.join(ROOT,'army-models.json'),'w') as f:json.dump(data,f,separators=(',',':'))
# Render edited actual Blender models with studio material colors.
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
disp=scene.display.shading
disp.light='STUDIO';disp.studio_light='paint.sl';disp.color_type='MATERIAL'
disp.show_shadows=True;disp.show_cavity=True;disp.cavity_type='BOTH';disp.curvature_ridge_factor=1.5;disp.curvature_valley_factor=1.1
disp.background_type='WORLD';scene.world.color=(.07,.085,.10)
scene.render.resolution_x=1500;scene.render.resolution_y=550;scene.render.resolution_percentage=100
camdata=bpy.data.cameras.new('Contact camera');cam=bpy.data.objects.new('Contact camera',camdata);bpy.context.collection.objects.link(cam)
cam.location=(1.55,7,3.45);target=Vector((0,0,.76));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
camdata.type='ORTHO';camdata.ortho_scale=5.8;scene.camera=cam
scene.render.filepath=os.path.join(ROOT,'army-characters.png')
# Save actual edit-enabled scene, with individual body segment objects and origins.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'army-characters.blend'))
bpy.ops.render.render(write_still=True)
for role,model in models.items():
    tris=sum(len(p['faces']) for p in model['parts'])
    count=sum(len(p['vertices']) for p in model['parts'])
    print('ARMY_CHESS',role,'height',model['height'],'verts',count,'tris',tris)

