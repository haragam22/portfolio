# /fly world export (spec §5.3): builds an act's scene with its own script, strips what the browser
# cannot use (camera animation, the animated ocean, haze volumes, text objects on the screens) and
# writes, to <out>:
#   world.glb    the static scene (WebP textures; optimised later by film/fly_assets.py)
#   scene.json   sun, sky, exposure, fog, the camera pose at each project's hold, each screen's
#                four world corners (glTF axes: x right, y up, z towards the viewer)
#   sky.hdr      the act's HDRI, 1024x512, for image-based lighting and the background
# Run: blender -b --python film/export_world.py -- <act 1|2|3> <out_dir>
import bpy, json, math, os, runpy, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import filmlib as F
import uvbox

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = {1: 'act1_shallows.py', 2: 'act2_moon.py', 3: 'act3_heist.py'}
argv = sys.argv[sys.argv.index('--') + 1:]
ACT, OUT = int(argv[0]), os.path.abspath(argv[1])
# What gets its lighting baked into textures (Cycles): nothing in Act I (image-textured models, lit live by
# the same HDRI and sun); objects whose look is procedural in Act II (glTF cannot carry Blender's node
# maths); everything in Act III (the night city is lit by dozens of lamps).
# Act III's brick is an image texture: baked at a few texels a metre it went to blocky glow, so
# only untextured objects bake there and the lamps stay live.
BAKE = {1: 'none', 2: 'procedural', 3: 'untextured'}[ACT]
BAKE_SAMPLES = 12
BAKE_MAX = {2: 10, 3: 9}.get(ACT, 10)      # log2 of the largest baked texture
TEXELS_PER_M = 24
os.makedirs(OUT, exist_ok=True)

# Build the scene with the act's own code; skip its meta export and its render.
F.export_meta = lambda *a, **k: None
F.render = lambda *a, **k: None
sys.argv = [sys.argv[0], '--', OUT, 'none']
g = runpy.run_path(os.path.join(HERE, SCRIPTS[ACT]), run_name='__act__')
sc = bpy.context.scene
cam = sc.camera
meta = json.load(open(os.path.join(HERE, f'act{ACT}', 'meta.json')))


def gl(v):
    """Blender (z up) → glTF (y up, z towards the viewer)."""
    return [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]


# Camera pose at the middle of each hold and at frame 1 (where the act opens).
poses = []
for b in [{'id': '_start', 'focus': [1, 1]}] + meta['beats']:
    f = (b['focus'][0] + b['focus'][1]) // 2
    sc.frame_set(f)
    m = cam.matrix_world
    fwd = m.to_quaternion() @ Vector((0, 0, -1))
    # Vertical field of view of the 16:9 render (angle_x is exact under the default auto sensor fit).
    vfov = 2 * math.atan(math.tan(cam.data.angle_x / 2) * 9 / 16)
    poses.append({'id': b['id'], 'frame': f, 'pos': gl(m.translation), 'look': gl(m.translation + fwd * 10),
                  'fov': round(math.degrees(vfov), 3)})

# Screen corners, in the same loop order as meta.json quads (plane vertices are a Z: 0,1,3,2).
screens = {}
for sid, face in zip(g['IDS'], g['screens']):
    vs = [face.matrix_world @ v.co for v in face.data.vertices]
    screens[sid] = [gl(vs[i]) for i in (0, 1, 3, 2)]

# Sun and sky, for the browser's lights.
sun = next((o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'SUN'), None)
SUN = {'dir': gl(sun.matrix_world.to_quaternion() @ Vector((0, 0, -1))) if sun else [0, -1, 0],
       'color': [round(c, 3) for c in sun.data.color] if sun else [1, 1, 1],
       'energy': round(sun.data.energy, 3) if sun else 0}
world = sc.world
env = next((n for n in world.node_tree.nodes if n.type == 'TEX_ENVIRONMENT'), None) if world and world.use_nodes else None
mapping = next((n for n in world.node_tree.nodes if n.type == 'MAPPING'), None) if env else None
bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None) if world and world.use_nodes else None
SKY_SRC = os.path.basename(env.image.filepath) if env and env.image else None
if env and env.image:
    img = env.image
    bgi = img.copy()                      # the background needs detail the lighting does not: 4096 px sRGB
    bgi.scale(4096, 2048)
    bgi.filepath_raw = os.path.join(OUT, 'sky.webp')
    bgi.file_format = 'WEBP'
    bgi.save(quality=80)
    img.scale(1024, 512)
    img.filepath_raw = os.path.join(OUT, 'sky.hdr')
    img.file_format = 'HDR'
    img.save()

# Strip: cameras, text, haze volumes, anything driven by the clock; the sea becomes a flat plane.
water = []
for o in list(sc.objects):
    if o.type in ('CAMERA', 'FONT') or (o.type == 'EMPTY' and o.name.startswith('Target')):
        bpy.data.objects.remove(o, do_unlink=True)
        continue
    if o.type != 'MESH':
        continue
    if any(m.type == 'OCEAN' for m in o.modifiers):
        for m in list(o.modifiers):
            o.modifiers.remove(m)
        o.scale = (600, 600, 1)
        o.name = 'Water'
        water.append(o.name)
        continue
    mats = [s.material for s in o.material_slots if s.material]
    if mats and all(m.use_nodes and m.node_tree.nodes.get('Material Output') and
                    m.node_tree.nodes['Material Output'].inputs['Volume'].is_linked and
                    not m.node_tree.nodes['Material Output'].inputs['Surface'].is_linked for m in mats):
        bpy.data.objects.remove(o, do_unlink=True)
for o in sc.objects:
    o.animation_data_clear()
for sid, face in zip(g['IDS'], g['screens']):
    if face.name in sc.objects:
        bpy.data.objects.remove(face, do_unlink=True)   # the browser draws the screen from its still


def textured(o):
    """True if the object wears image textures: glTF carries those at full resolution."""
    return any(s.material and s.material.node_tree and any(n.type == 'TEX_IMAGE' for n in s.material.node_tree.nodes)
               for s in o.material_slots)


def procedural(o):
    """True if any material's surface depends on nodes glTF cannot export (noise, maths, ramps...)."""
    plain = {'BSDF_PRINCIPLED', 'OUTPUT_MATERIAL', 'TEX_IMAGE', 'NORMAL_MAP', 'MAPPING', 'TEX_COORD', 'UVMAP',
             'SEPARATE_COLOR', 'SEPRGB', 'EMISSION', 'BSDF_TRANSPARENT', 'MIX_SHADER'}
    for s in o.material_slots:
        m = s.material
        if m and m.use_nodes and any(n.type not in plain for n in m.node_tree.nodes):
            return True
    return False


def use_gpu():
    """Cycles on the GPU when there is one (owner PC: Intel Arc via oneAPI), else the CPU."""
    p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try:
            p.compute_device_type = t
            p.get_devices()
        except (TypeError, ValueError):
            continue
        gpus = [d for d in p.devices if d.type == t]
        if gpus:
            for d in p.devices:
                d.use = d.type == t
            sc.cycles.device = 'GPU'
            print('cycles on', t, [d.name for d in gpus], flush=True)
            return


def bake(objs):
    """Bake each object's full lighting (Cycles COMBINED) into its own texture on a fresh UV map, and
    swap its materials for one emission material showing that texture."""
    sc.render.engine = 'CYCLES'
    use_gpu()
    sc.cycles.samples = BAKE_SAMPLES
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 4
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        if o.data.users > 1:
            o.data = o.data.copy()
        bpy.ops.object.convert(target='MESH')          # apply modifiers (bevels, arrays) before unwrapping
        uv = o.data.uv_layers.new(name='bake')
        o.data.uv_layers.active = uv
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(island_margin=0.02)
        bpy.ops.object.mode_set(mode='OBJECT')
        area = sum(p.area for p in o.data.polygons) * max(o.matrix_world.to_scale()) ** 2
        size = 2 ** max(6, min(BAKE_MAX, round(math.log2(max(1, math.sqrt(area) * TEXELS_PER_M)))))
        img = bpy.data.images.new(f'bake_{o.name}', size, size, float_buffer=True)
        mats = []
        for s in o.material_slots:
            m = (s.material.copy() if s.material else bpy.data.materials.new('blank'))
            m.use_nodes = True
            t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
            m.node_tree.nodes.active = t
            s.material = m; mats.append(m)
        if not o.material_slots:
            continue
        bpy.ops.object.bake(type='COMBINED', uv_layer='bake')
        out = bpy.data.materials.new(f'baked_{o.name}')
        out.use_nodes = True
        nt = out.node_tree; nt.nodes.clear()
        uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'bake'
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
        em = nt.nodes.new('ShaderNodeEmission')
        mo = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
        nt.links.new(tex.outputs['Color'], em.inputs['Color'])
        nt.links.new(em.outputs['Emission'], mo.inputs['Surface'])
        for s in o.material_slots:
            s.material = out
        img.pack()
        print('baked', o.name, size, flush=True)


def boxed(m):
    """The film's world-space box-projected material (act3_heist.pbr): its Mapping node, or None."""
    if not (m and m.node_tree):
        return None
    for t in m.node_tree.nodes:
        if t.type == 'TEX_IMAGE' and t.projection == 'BOX' and t.inputs['Vector'].links:
            mp = t.inputs['Vector'].links[0].from_node
            if mp.type == 'MAPPING':
                return mp
    return None


def tinted(img, tint):
    """A 1024 px copy of img with its colour multiplied by tint, packed into the .blend."""
    import numpy as np
    c = img.copy(); c.name = f'{img.name}_tint'
    c.scale(1024, 1024)
    px = np.empty(1024 * 1024 * 4, dtype=np.float32); c.pixels.foreach_get(px)
    px = px.reshape(-1, 4); px[:, :3] *= np.array(tint[:3], dtype=np.float32)
    c.pixels.foreach_set(px.ravel()); c.pack()
    return c


_unboxed = {}


def unboxed(m):
    """A glTF-ready copy of a box-projected material: the same images on UV set 'box' (base colour
    with the film's tint multiplied in, normal map), constant roughness, and for the brick the lit
    windows as an emissive texture on UV set 'win'."""
    if m.name in _unboxed:
        return _unboxed[m.name]
    nodes = m.node_tree.nodes
    imgs = [t for t in nodes if t.type == 'TEX_IMAGE' and t.image]
    diff = next(t.image for t in imgs if t.image.colorspace_settings.name != 'Non-Color')
    nor = next((t.image for t in imgs if any(l.to_node.type == 'NORMAL_MAP' for l in t.outputs['Color'].links)), None)
    tint = next((list(n.inputs['B'].default_value) for n in nodes if n.type == 'MIX' and n.blend_type == 'MULTIPLY'
                 and n.data_type == 'RGBA' and n.inputs['A'].links and n.inputs['A'].links[0].from_node.type == 'TEX_IMAGE'),
                [1, 1, 1, 1])
    out = bpy.data.materials.new(f'{m.name}_uv'); out.use_nodes = True
    nt = out.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new
    def tex(image, uv):
        u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = uv
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = image; L(u.outputs['UV'], t.inputs['Vector'])
        return t
    L(tex(tinted(diff, tint), 'box').outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.85
    if nor:
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'box'
        L(tex(nor, 'box').outputs['Color'], nm.inputs['Color']); L(nm.outputs['Normal'], b.inputs['Normal'])
    if any(n.type == 'TEX_WHITE_NOISE' for n in nodes):        # building_mat: the lit windows
        w = bpy.data.images.new(f'{m.name}_windows', uvbox.CELL_PX * uvbox.CELLS, uvbox.CELL_PX * uvbox.CELLS)
        w.pixels.foreach_set(uvbox.window_pixels(seed=m.name)); w.pack()
        L(tex(w, 'win').outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 0.2
    _unboxed[m.name] = out
    return out


def unbox(o, scale):
    """Write the film's world-space box projection into UV sets 'box' (first, so TEXCOORD_0) and
    'win', and swap each box-projected material for its glTF-ready copy."""
    if o.data.users > 1:
        o.data = o.data.copy()
    me = o.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    box, win = me.uv_layers.new(name='box'), me.uv_layers.new(name='win')
    M = o.matrix_world; N = M.inverted().transposed().to_3x3()
    for p in me.polygons:
        n = tuple(N @ p.normal)
        for li in p.loop_indices:
            w = tuple(M @ me.vertices[me.loops[li].vertex_index].co)
            box.data[li].uv = uvbox.box_uv(w, n, scale)
            win.data[li].uv = uvbox.window_uv(w, n)
    for s in o.material_slots:
        if boxed(s.material):
            s.material = unboxed(s.material)


for o in [o for o in sc.objects if o.type == 'MESH']:
    mp = next((boxed(s.material) for s in o.material_slots if boxed(s.material)), None)
    if mp:
        unbox(o, mp.inputs['Scale'].default_value[0])
print('unboxed materials', sorted(_unboxed), flush=True)


# Never bake shared meshes: instances stay instanced (one draw call for hundreds of pebbles).
meshes = [o for o in sc.objects if o.type == 'MESH' and o.name not in water and o.material_slots]
targets = [o for o in meshes if o.data.users == 1
           and (BAKE == 'all' or (BAKE == 'procedural' and procedural(o))
                or (BAKE == 'untextured' and not textured(o)))]
print('bake targets', len(targets), 'of', len(meshes), flush=True)
if targets:
    bake(targets)
# glTF has no area lights: a wide spot facing the same way stands in for each.
for o in [o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'AREA']:
    o.data.type = 'SPOT'
    o.data.spot_size = math.radians(150)
    o.data.spot_blend = 1.0
# The sun is in the baked textures; the browser adds its own for the rest (scene.json 'sun').
for o in [o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'SUN']:
    bpy.data.objects.remove(o, do_unlink=True)
if BAKE == 'all' and len(targets) == len(meshes):       # the lamps are in the textures now
    for o in [o for o in sc.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)

# No HDRI: render the world itself (stars, procedural sky) as an equirectangular background.
if not (env and env.image) and world:
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 16
    hidden = [o for o in sc.objects if not o.hide_render]
    for o in hidden:
        o.hide_render = True
    pano = bpy.data.cameras.new('pano'); pano.type = 'PANO'
    pano.panorama_type = 'EQUIRECTANGULAR'
    pc = bpy.data.objects.new('pano', pano); sc.collection.objects.link(pc)
    pc.rotation_euler = (math.radians(90), 0, math.radians(-90))
    sc.camera = pc
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 4096, 2048, 100
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.quality = 80
    sc.render.filepath = os.path.join(OUT, 'sky.webp')
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(pc, do_unlink=True)
    for o in hidden:
        o.hide_render = False

bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'world.glb'), export_format='GLB', export_apply=True,
                          export_cameras=False, export_lights=True, export_image_format='WEBP',
                          export_animations=False, export_extras=False)

json.dump({
    'act': ACT,
    'exposure': round(sc.view_settings.exposure, 3),
    'sun': SUN,
    'sky': {'file': 'sky.hdr' if env and env.image else None, 'source': SKY_SRC,
            'rotZ': round(mapping.inputs['Rotation'].default_value[2], 4) if mapping else 0.0,
            'strength': round(bg.inputs['Strength'].default_value, 3) if bg else 1.0},
    'water': water,
    'poses': poses,
    'screens': screens,
}, open(os.path.join(OUT, 'scene.json'), 'w'), indent=1)
print('exported act', ACT, 'to', OUT, flush=True)
