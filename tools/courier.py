"""Regenerate the courier GLB using Blender's bpy 4.5.3 Python module."""
import bpy as b
from pathlib import Path
from math import pi
b.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color,metal=.3):
    m=b.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.metallic=metal
    m.roughness=.32
    return m
ivory=mat("Porcelain",(.94,.89,.77))
steel=mat("Gunmetal",(.065,.086,.09),.76)
glass=mat("Visor",(.003,.007,.01),.12)
gold=mat("Honey",(.96,.43,.044),.65)
led=mat("Light",(.22,.95,1))
bones={"Hull":(0,0,.48),"Dome":(0,0,.88),"Eyes":(0,-.405,1.19)}
parts=[]
def part(pos,dims,m,bone="Hull",rounding=.04,axis=None):
    if axis:
        b.ops.mesh.primitive_cylinder_add(vertices=20,radius=dims[0],depth=dims[1],location=pos,rotation=(pi/2 if axis=="y" else 0,pi/2 if axis=="x" else 0,0))
    else:
        b.ops.mesh.primitive_cube_add(size=1,location=pos)
        b.context.object.dimensions=dims
    ob=b.context.object
    b.ops.object.transform_apply(location=False,rotation=True,scale=True)
    bevel=ob.modifiers.new("Roll","BEVEL")
    bevel.width=rounding
    bevel.segments=4
    b.ops.object.modifier_apply(modifier=bevel.name)
    ob.data.materials.append(m)
    group=ob.vertex_groups.new(name=bone)
    group.add(list(range(len(ob.data.vertices))),1,"REPLACE")
    parts.append(ob)
part((0,0,.61),(.66,.51,.59),ivory,rounding=.13)
part((0,0,.89),(.42,.35,.17),steel)
part((0,0,1.19),(1.06,.72,.72),ivory,"Dome",.21)
part((0,-.301,1.19),(.94,.21,.57),steel,"Dome",.10)
part((0,-.335,1.19),(.88,.17,.5),glass,"Dome",.084)
part((0,.31,.62),(.7,.32,.6),gold,rounding=.08)
part((0,.41,.68),(.71,.15,.1),steel)
part((0,-.252,.62),(.36,.06,.19),steel)
part((0,-.29,.62),(.22,.03,.06),gold)
part((-.25,.06,1.68),(.034,.032,.4),steel,"Dome")
part((-.25,.06,1.87),(.14,.14,.14),gold,"Dome",.065)
for side in (-1,1):
    arm,foot=("ArmL","BootL") if side<0 else ("ArmR","BootR")
    bones[arm]=(side*.4,0,.77)
    bones[foot]=(side*.18,0,.37)
    part((side*.178,-.423,1.19),(.092,.06,.21),led,"Eyes",.029)
    for off,r,m in [(.514,.19,steel),(.56,.125,gold),(.59,.065,steel)]:
        part((side*off,0,1.18),(r,.08),m,"Dome",.015,"x")
    part((side*.405,0,.71),(.125,.16),steel,arm,.02,"x")
    part((side*.425,0,.54),(.21,.27,.32),ivory,arm,.078)
    part((side*.425,-.03,.36),(.19,.25,.16),steel,arm,.06)
    part((side*.18,0,.28),(.21,.21,.31),steel,foot)
    part((side*.18,-.035,.139),(.31,.45,.23),ivory,foot,.085)
    part((side*.18,-.035,.055),(.32,.45,.11),steel,foot)
for ob in parts: ob.select_set(True)
b.ops.object.join()
mesh=b.context.object
mesh.name="Pip"
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.ops.object.armature_add(enter_editmode=True)
rig=b.context.object
eb=rig.data.edit_bones
eb.remove(eb[0])
for name,pos in bones.items():
    bone=eb.new(name)
    bone.head=pos
    bone.tail=(*pos[:2],pos[2]+.15)
    if name!="Hull":bone.parent=eb["Dome" if name=="Eyes" else "Hull"]
b.ops.object.mode_set(mode="OBJECT")
mesh.parent=rig
mesh.modifiers.new("Armature","ARMATURE").object=rig
b.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/"assets"/"courier.glb"),export_format="GLB",export_animations=False)
