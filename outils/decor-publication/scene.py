# Décor des publications Mi Housse Tech : mur en tadelakt, arche éclairée, sol carrelé.
# Usage : python scene.py <taille %> <échantillons> <sortie.png> [vide]
import bpy,math,sys,os
from mathutils import Vector
pct=int(sys.argv[1]);spp=int(sys.argv[2]);out=os.path.abspath(sys.argv[3])
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'produits','');VIDE='vide' in sys.argv[4:]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def link(o): S.collection.objects.link(o);return o
FL=3.9;ZC=7.5;D=22
cam=link(bpy.data.objects.new('c',bpy.data.cameras.new('c')));S.camera=cam
cam.location=(5.4,-D,ZC);cam.rotation_euler=(math.pi/2,0,0)
cd=cam.data;cd.sensor_fit='VERTICAL';cd.sensor_height=36;cd.lens=36*D/13.5;cd.shift_y=(6.75-ZC)/13.5
def mat(n,col,rough=.5,bump=0,scale=3,var=.0):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough
    b.inputs['Base Color'].default_value=(*col,1)
    if bump:
        tc=t.nodes.new('ShaderNodeTexCoord');no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=9;no.inputs['Roughness'].default_value=.62
        t.links.new(tc.outputs['Object'],no.inputs['Vector'])
        r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.3;e[1].position=.72
        e[0].color=(*[c*(1-var) for c in col],1);e[1].color=(*[min(1,c*(1+var)) for c in col],1)
        t.links.new(no.outputs['Fac'],r.inputs['Fac']);t.links.new(r.outputs['Color'],b.inputs['Base Color'])
        bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.05
        t.links.new(no.outputs['Fac'],bu.inputs['Height']);t.links.new(bu.outputs['Normal'],b.inputs['Normal'])
    return m
wall=mat('wall',(.34,.075,.022),.5,.35,1.3,.22);inner=mat('inner',(.62,.34,.17),.5,.3,1.6,.12);stone=mat('stone',(.80,.68,.53),.25,.08,4,.08)
def arch(x0,x1,zb,zc):
    w=x1-x0;cx=(x0+x1)/2;r=.681*w;e=.18*w;P=[(cx+.46*w,zb),(cx+.46*w,zc-r*math.sin(math.radians(20)))]
    a1=math.acos(e/r)
    R=[(cx-e+r*math.cos(a),zc+r*math.sin(a)) for a in [math.radians(-20)+(a1+math.radians(20))*i/48 for i in range(49)]]
    P=[P[0]]+R
    return P+[(2*cx-x,z) for x,z in reversed(P[:-1])]
def curve(n,polys,ext,bev,fill='BOTH',cyc=True):
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='2D' if fill else '3D'
    if fill:c.fill_mode=fill
    c.extrude=ext;c.bevel_depth=bev;c.bevel_resolution=4
    for p in polys:
        s=c.splines.new('POLY');s.points.add(len(p)-1);s.use_cyclic_u=cyc
        for q,(x,z) in zip(s.points,p):q.co=(x,z,0,1)
    o=link(bpy.data.objects.new(n,c));o.rotation_euler=(math.pi/2,0,0);return o
LARGE=1  # largeur de l'arche : 1 = petits produits, 1.26 = grands produits
A=[(1.6,9.2,FL-.5,5.55)]
def large(P): return [(5.4+(x-5.4)*LARGE,z) for x,z in P]
DEP=2.2
w=curve('wall',[[(-6,-2),(17,-2),(17,20),(-6,20)]]+[large(arch(*a)) for a in A],DEP/2-.05,.05);w.location.y=DEP/2;w.data.materials.append(wall)
def quad(n,vs,m):
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],[(0,1,2,3)]);uv=me.uv_layers.new()
    for l,q in zip(uv.data,((0,0),(1,0),(1,1),(0,1))):l.uv=q
    me.materials.append(m);return link(bpy.data.objects.new(n,me))
quad('back',[(-6,DEP,-2),(17,DEP,-2),(17,DEP,20),(-6,DEP,20)],inner)
def box(x0,x1,y0,y1,z0,z1,m,b=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(x1-x0,y1-y0,z1-z0);bpy.ops.object.transform_apply(scale=True)
    q=o.modifiers.new('b','BEVEL');q.width=b;q.segments=4;o.data.materials.append(m);return o
J=3.62*LARGE
box(-6,5.4-J,-.09,.2,FL,FL+.38,stone,.04);box(5.4+J,17,-.09,.2,FL,FL+.38,stone,.04)
# sol zellige
f=bpy.data.materials.new('floor');f.use_nodes=True;t=f.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.13
tc=t.nodes.new('ShaderNodeTexCoord');br=t.nodes.new('ShaderNodeTexBrick');br.offset=0;br.squash=1
for k,v in {'Scale':1,'Brick Width':.62,'Row Height':.62,'Mortar Size':.012,'Mortar Smooth':.3,'Color1':(.60,.49,.37,1),'Color2':(.46,.34,.24,1),'Mortar':(.36,.27,.19,1)}.items():br.inputs[k].default_value=v
t.links.new(tc.outputs['Object'],br.inputs['Vector']);t.links.new(br.outputs['Color'],b.inputs['Base Color'])
no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=2.2;t.links.new(tc.outputs['Object'],no.inputs['Vector'])
b1=t.nodes.new('ShaderNodeBump');b1.inputs['Strength'].default_value=.12;b1.inputs['Distance'].default_value=.1;t.links.new(no.outputs['Fac'],b1.inputs['Height'])
b2=t.nodes.new('ShaderNodeBump');b2.invert=True;b2.inputs['Strength'].default_value=.4;b2.inputs['Distance'].default_value=.03;t.links.new(br.outputs['Fac'],b2.inputs['Height']);t.links.new(b1.outputs['Normal'],b2.inputs['Normal']);t.links.new(b2.outputs['Normal'],b.inputs['Normal'])
quad('floor',[(-8,-21,FL),(19,-21,FL),(19,2.2,FL),(-8,2.2,FL)],f)
# produits
# prod(fichier, x, y, sol, hauteur) : x de 0 à 10,8 ; y négatif = plus près
def prod(fn,x,y,zb,h,em=.42):
    if VIDE:return
    im=bpy.data.images.load(C+fn);W,H=im.size;wd=h*W/H
    m=bpy.data.materials.new(fn);m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    i=N('ShaderNodeTexImage');i.image=im;i.extension='CLIP';i.interpolation='Cubic'
    d=N('ShaderNodeBsdfDiffuse');e=N('ShaderNodeEmission');e.inputs['Strength'].default_value=em;a=N('ShaderNodeAddShader');tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');o=N('ShaderNodeOutputMaterial')
    hs=N('ShaderNodeHueSaturation');hs.inputs['Value'].default_value=.62;L(i.outputs['Color'],hs.inputs['Color']);L(hs.outputs['Color'],d.inputs['Color'])
    L(i.outputs['Color'],e.inputs['Color']);L(d.outputs[0],a.inputs[0]);L(e.outputs[0],a.inputs[1])
    L(i.outputs['Alpha'],mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(a.outputs[0],mx.inputs[2]);L(mx.outputs[0],o.inputs[0])
    quad(fn,[(x-wd/2,y,zb),(x+wd/2,y,zb),(x+wd/2,y,zb+h),(x-wd/2,y,zb+h)],m)
N0=5.6
prod('purificateurs-1.webp',5.4,.2,FL,4.3);prod('purificateurs-2.webp',7.1,-.5,FL,3.2);prod('purificateurs-0.webp',8.55,-1.1,FL,2.3)
prod('st.png',3.45,-.5,FL,3.0);prod('ro.png',2.6,-3.4,FL,.92);prod('xiaomi-robot-vacuum-s40c.png',8.25,-3.6,FL,1.18)
prod('xiaomi-smart-camera-c300.png',4.5,-5.0,FL,.98);prod('securite-0.webp',5.45,-4.4,FL,.8);prod('xiaomi-smart-camera-c301.png',6.45,-5.0,FL,.93)
# vol = volume invisible qui porte l'ombre du produit ; contact = ombre au sol
def vol(x,y,z,rx,ry,h):
    if VIDE:return
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=1,depth=1,location=(x,y+ry+.03,z+h/2+.02));o=bpy.context.object;o.scale=(rx,ry,h);o.data.materials.append(white);o.visible_camera=False;o.visible_glossy=False;o.visible_diffuse=False
    # ombre de contact
white=mat('wh',(.8,.8,.8))
for q in((5.4,.2,.8,4.1),(7.1,-.5,.65,3.1),(8.55,-1.1,.6,2.2),(3.45,-.5,.85,2.9)):vol(q[0],q[1],FL,q[2],.5,q[3])
for q in((2.7,-3.4,1.05,.45),(8.25,-3.6,.9,.5),(4.5,-5,.28,.7),(5.35,-4.4,.38,.65),(6.45,-5,.28,.7)):vol(q[0],q[1],FL,q[2],q[2]*.8,q[3])
def contact(x,y,z,rx,ry,o=.8):
    if VIDE:return
    m=bpy.data.materials.new('ct');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Location'].default_value=(-1,-1,0);mp.inputs['Scale'].default_value=(2,2,1);g=N('ShaderNodeTexGradient');g.gradient_type='SPHERICAL';p=N('ShaderNodeMath');p.operation='POWER';p.inputs[1].default_value=.8
    q=N('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=o
    d=N('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.02,.008,.003,1);tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');u=N('ShaderNodeOutputMaterial')
    L(tc.outputs['UV'],mp.inputs[0]);L(mp.outputs[0],g.inputs[0]);L(g.outputs[1],p.inputs[0]);L(p.outputs[0],q.inputs[0]);L(q.outputs[0],mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(d.outputs[0],mx.inputs[2]);L(mx.outputs[0],u.inputs[0])
    quad('ct',[(x-rx,y-ry,z+.006),(x+rx,y-ry,z+.006),(x+rx,y+ry,z+.006),(x-rx,y+ry,z+.006)],m)
for x,y,rx,ry in((5.4,.5,1.25,.7),(7.1,-.2,1.05,.6),(8.55,-.8,1,.6),(3.45,-.2,1.3,.6),(2.65,-2.9,1.65,1.1),(8.25,-3.1,1.35,1.0),(4.5,-4.8,.5,.4),(5.45,-4.2,.75,.4),(6.45,-4.8,.5,.4)):contact(x,y,FL,rx,ry,1.25)
# lumieres
def area(loc,tgt,sx,sy,p,col):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col
    o=link(bpy.data.objects.new('a',l));o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
area((-4,-12,16),(5.5,0,6),3,3,2300,(1,.88,.74))
area((14,-14,9),(5.4,0,6),8,8,650,(1,.9,.82))
em=bpy.data.materials.new('led');em.use_nodes=True;t=em.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(1,.62,.3,1);e.inputs[1].default_value=9;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0])
for a in A:
    p=arch(*a);c=((a[0]+a[1])/2);p=[(c+(x-c)*.965,z-(.05 if z>a[3] else 0)) for x,z in large(p)]
    k=curve('led',[p],0,.022,None,False);k.location.y=DEP-.1;k.data.materials.append(em)
    area((c,.75,a[3]+.55*(a[1]-a[0])),(c,.75,0),2.5*LARGE,1,110*LARGE,(1,.78,.55))
S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.9,.75,.62,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.22
S.render.engine='CYCLES';cy=S.cycles;cy.device='CPU';cy.samples=spp;cy.use_denoising=True;cy.transparent_max_bounces=16;cy.max_bounces=6;cy.sample_clamp_indirect=4
S.render.resolution_x=2160;S.render.resolution_y=2700;S.render.resolution_percentage=pct;S.view_settings.view_transform='Standard';S.view_settings.look='None';S.render.filepath=out;S.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
