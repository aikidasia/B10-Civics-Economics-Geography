import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_vcol_material(name: str, roughness: float = 0.78, metallic: float = 0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def paint_object(obj, base_rgb, ao_strength=0.25, z_grad=0.14):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()

    # Ensure UV layer exists
    uv_layer = bm.loops.layers.uv.verify()
    color_layer = bm.loops.layers.color.new("Col")

    zs = [v.co.z for v in bm.verts]
    min_z = min(zs) if zs else 0.0
    max_z = max(zs) if zs else 1.0
    span_z = max(max_z - min_z, 0.001)

    for face in bm.faces:
        n = face.normal
        # Subtle top-down lighting + ambient occlusion proxy
        up_bias = 0.5 + 0.5 * max(-1.0, min(1.0, n.z))
        for loop in face.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x * 0.5 + 0.5, co.z * 0.5 + 0.5)
            z_norm = (co.z - min_z) / span_z
            shade = (1.0 - ao_strength) + ao_strength * up_bias
            shade *= (1.0 - z_grad * 0.5) + z_grad * z_norm
            r = max(0.0, min(1.0, base_rgb[0] * shade))
            g = max(0.0, min(1.0, base_rgb[1] * shade))
            b = max(0.0, min(1.0, base_rgb[2] * shade))
            loop[color_layer] = (r, g, b, 1.0)

    bm.to_mesh(mesh)
    bm.free()


def join_and_ground(objs, name: str, mat):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Ground min Z to 0
    min_z = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= min_z
    obj.data.update()

    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def export_glb(filename: str):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_lights=False,
        export_cameras=False,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color="ACTIVE",
        export_apply=True,
    )
    print(f"Exported {path}")


def build_pine_tree():
    clear_scene()
    mat = make_vcol_material("PineMat", roughness=0.88)
    parts = []

    # Tapered trunk
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.14, depth=0.75, location=(0, 0, 0.375))
    trunk = bpy.context.active_object
    for v in trunk.data.vertices:
        if v.co.z > 0:
            v.co.x *= 0.65
            v.co.y *= 0.65
    paint_object(trunk, (0.34, 0.21, 0.12), ao_strength=0.22, z_grad=0.15)
    parts.append(trunk)

    # 3 lush tiered foliage cones with slight organic irregularity
    tiers = [
        (0.75, 0.85, 0.95, (0.13, 0.34, 0.17)),
        (1.22, 0.68, 0.88, (0.16, 0.42, 0.20)),
        (1.66, 0.46, 0.78, (0.21, 0.50, 0.24)),
    ]
    for i, (z, r, h, col) in enumerate(tiers):
        bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=r, radius2=0.05, depth=h, location=(0, 0, z))
        cone = bpy.context.active_object
        cone.rotation_euler.z = i * 0.38
        for idx, v in enumerate(cone.data.vertices):
            if v.co.z < 0:
                wobble = 1.0 + 0.12 * math.sin(idx * 2.3 + i)
                v.co.x *= wobble
                v.co.y *= wobble
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        paint_object(cone, col, ao_strength=0.28, z_grad=0.22)
        parts.append(cone)

    join_and_ground(parts, "PineTree", mat)
    export_glb("pine_tree.glb")


def build_hiker():
    clear_scene()
    mat = make_vcol_material("HikerMat", roughness=0.75)
    parts = []

    # Boots & legs (two sturdy legs)
    for sx in (-0.11, 0.11):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.08, depth=0.46, location=(sx, 0, 0.25))
        leg = bpy.context.active_object
        paint_object(leg, (0.22, 0.26, 0.20), ao_strength=0.25)
        parts.append(leg)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0.04, 0.06))
        boot = bpy.context.active_object
        boot.scale = (0.12, 0.20, 0.10)
        bpy.ops.object.transform_apply(scale=True)
        paint_object(boot, (0.28, 0.16, 0.09), ao_strength=0.2)
        parts.append(boot)

    # Torso (high-vis trail engineer vest / orange-ochre jacket)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.20, depth=0.52, location=(0, 0, 0.72))
    torso = bpy.context.active_object
    torso.scale = (1.0, 0.78, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    paint_object(torso, (0.86, 0.42, 0.14), ao_strength=0.25, z_grad=0.15)
    parts.append(torso)

    # Backpack (forest green canvas + rolled sleeping pad)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.22, 0.76))
    pack = bpy.context.active_object
    pack.scale = (0.30, 0.18, 0.40)
    bpy.ops.object.transform_apply(scale=True)
    paint_object(pack, (0.18, 0.38, 0.24), ao_strength=0.25)
    parts.append(pack)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.07, depth=0.34, location=(0, -0.24, 1.00))
    roll = bpy.context.active_object
    roll.rotation_euler.y = math.pi / 2
    bpy.ops.object.transform_apply(rotation=True)
    paint_object(roll, (0.82, 0.72, 0.42), ao_strength=0.2)
    parts.append(roll)

    # Arms
    for sx in (-0.24, 0.24):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.065, depth=0.42, location=(sx, 0.03, 0.70))
        arm = bpy.context.active_object
        arm.rotation_euler.x = 0.22
        bpy.ops.object.transform_apply(rotation=True)
        paint_object(arm, (0.78, 0.36, 0.12), ao_strength=0.22)
        parts.append(arm)

    # Head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.15, location=(0, 0.02, 1.13))
    head = bpy.context.active_object
    paint_object(head, (0.86, 0.68, 0.54), ao_strength=0.18)
    parts.append(head)

    # Ranger / trail brimmed hat
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.27, depth=0.04, location=(0, 0.02, 1.24))
    brim = bpy.context.active_object
    paint_object(brim, (0.45, 0.32, 0.18), ao_strength=0.2)
    parts.append(brim)

    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.15, radius2=0.11, depth=0.14, location=(0, 0.02, 1.32))
    crown = bpy.context.active_object
    paint_object(crown, (0.42, 0.29, 0.16), ao_strength=0.22)
    parts.append(crown)

    # Walking stick in right hand
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.022, depth=1.15, location=(0.28, 0.16, 0.58))
    stick = bpy.context.active_object
    paint_object(stick, (0.42, 0.26, 0.14), ao_strength=0.15)
    parts.append(stick)

    join_and_ground(parts, "Hiker", mat)
    export_glb("hiker.glb")


def build_helipad():
    clear_scene()
    mat = make_vcol_material("HelipadMat", roughness=0.72)
    parts = []

    # Octagonal stone/timber elevated pad
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=1.55, depth=0.28, location=(0, 0, 0.14))
    base = bpy.context.active_object
    paint_object(base, (0.34, 0.36, 0.37), ao_strength=0.22)
    parts.append(base)

    # Yellow perimeter ring (8 segments)
    for i in range(8):
        ang = i * (math.pi / 4) + math.pi / 8
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(math.cos(ang) * 1.25, math.sin(ang) * 1.25, 0.29))
        bar = bpy.context.active_object
        bar.scale = (0.12, 0.92, 0.04)
        bar.rotation_euler.z = ang
        bpy.ops.object.transform_apply(rotation=True, scale=True)
        paint_object(bar, (0.95, 0.76, 0.16), ao_strength=0.12)
        parts.append(bar)

    # Crisp 'H' marking
    for sx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0, 0.295))
        vbar = bpy.context.active_object
        vbar.scale = (0.18, 1.15, 0.04)
        bpy.ops.object.transform_apply(scale=True)
        paint_object(vbar, (0.97, 0.80, 0.18), ao_strength=0.1)
        parts.append(vbar)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.295))
    hbar = bpy.context.active_object
    hbar.scale = (0.86, 0.18, 0.04)
    bpy.ops.object.transform_apply(scale=True)
    paint_object(hbar, (0.97, 0.80, 0.18), ao_strength=0.1)
    parts.append(hbar)

    # Corner beacon posts + windsock pole
    for i in range(4):
        ang = i * (math.pi / 2) + math.pi / 4
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.07, depth=0.35, location=(math.cos(ang) * 1.42, math.sin(ang) * 1.42, 0.35))
        post = bpy.context.active_object
        paint_object(post, (0.88, 0.24, 0.18), ao_strength=0.15)
        parts.append(post)

    # Windsock pole
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.05, depth=1.55, location=(1.42, 0.0, 0.82))
    pole = bpy.context.active_object
    paint_object(pole, (0.72, 0.74, 0.76), ao_strength=0.15)
    parts.append(pole)

    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.16, radius2=0.07, depth=0.62, location=(1.74, 0.0, 1.48))
    sock = bpy.context.active_object
    sock.rotation_euler.y = math.pi / 2
    bpy.ops.object.transform_apply(rotation=True)
    paint_object(sock, (0.94, 0.38, 0.12), ao_strength=0.18)
    parts.append(sock)

    join_and_ground(parts, "Helipad", mat)
    export_glb("helipad.glb")


def build_trailhead():
    clear_scene()
    mat = make_vcol_material("TrailheadMat", roughness=0.82)
    parts = []

    # Timber posts
    for sx in (-0.82, 0.82):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.09, depth=1.65, location=(sx, 0, 0.825))
        post = bpy.context.active_object
        paint_object(post, (0.38, 0.24, 0.13), ao_strength=0.22)
        parts.append(post)

    # Top lintel beam
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 1.62))
    beam = bpy.context.active_object
    beam.scale = (2.05, 0.22, 0.24)
    bpy.ops.object.transform_apply(scale=True)
    paint_object(beam, (0.34, 0.20, 0.11), ao_strength=0.22)
    parts.append(beam)

    # Pitched shingle roof over sign
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, side * 0.24, 1.84))
        roof = bpy.context.active_object
        roof.scale = (2.22, 0.56, 0.08)
        roof.rotation_euler.x = side * 0.42
        bpy.ops.object.transform_apply(rotation=True, scale=True)
        paint_object(roof, (0.18, 0.36, 0.22), ao_strength=0.25)
        parts.append(roof)

    # Park map board hanging on side
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 1.24))
    sign = bpy.context.active_object
    sign.scale = (1.35, 0.08, 0.36)
    bpy.ops.object.transform_apply(scale=True)
    paint_object(sign, (0.86, 0.78, 0.60), ao_strength=0.14)
    parts.append(sign)

    join_and_ground(parts, "Trailhead", mat)
    export_glb("trailhead.glb")


def build_bridge():
    clear_scene()
    mat = make_vcol_material("BridgeMat", roughness=0.84)
    parts = []

    # Deck planks
    for i in range(-4, 5):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, i * 0.22, 0.14))
        plank = bpy.context.active_object
        plank.scale = (1.15, 0.18, 0.07)
        bpy.ops.object.transform_apply(scale=True)
        shade = 0.92 + 0.08 * ((i * 7) % 3)
        paint_object(plank, (0.48 * shade, 0.32 * shade, 0.18 * shade), ao_strength=0.2)
        parts.append(plank)

    # Side stringers & railings
    for sx in (-0.54, 0.54):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0, 0.08))
        stringer = bpy.context.active_object
        stringer.scale = (0.10, 2.1, 0.14)
        bpy.ops.object.transform_apply(scale=True)
        paint_object(stringer, (0.34, 0.21, 0.11), ao_strength=0.22)
        parts.append(stringer)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0, 0.62))
        rail = bpy.context.active_object
        rail.scale = (0.07, 2.05, 0.07)
        bpy.ops.object.transform_apply(scale=True)
        paint_object(rail, (0.42, 0.26, 0.14), ao_strength=0.2)
        parts.append(rail)

        for py in (-0.9, 0.0, 0.9):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, py, 0.36))
            post = bpy.context.active_object
            post.scale = (0.08, 0.08, 0.56)
            bpy.ops.object.transform_apply(scale=True)
            paint_object(post, (0.36, 0.22, 0.12), ao_strength=0.22)
            parts.append(post)

    join_and_ground(parts, "Bridge", mat)
    export_glb("bridge.glb")


def build_boulder():
    clear_scene()
    mat = make_vcol_material("BoulderMat", roughness=0.92)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.55, location=(0, 0, 0.45))
    rock = bpy.context.active_object
    for i, v in enumerate(rock.data.vertices):
        f = 0.85 + 0.24 * math.sin(v.co.x * 4.3 + v.co.y * 3.1 + v.co.z * 5.7)
        v.co.x *= f * 1.12
        v.co.y *= f * 0.95
        v.co.z *= f * 0.82
    bpy.ops.object.transform_apply(scale=True)
    paint_object(rock, (0.50, 0.48, 0.44), ao_strength=0.32, z_grad=0.18)
    join_and_ground([rock], "Boulder", mat)
    export_glb("boulder.glb")


if __name__ == "__main__":
    build_pine_tree()
    build_hiker()
    build_helipad()
    build_trailhead()
    build_bridge()
    build_boulder()
