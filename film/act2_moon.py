# Act 2 — Agents: a lunar outpost. Cold, silent, hard white sun, black shadows, Earth in the sky.
# Opens tilting down from the stars (match cut from Act 1's sky), ends tilting up to the Earth (match to Act 3).
# Run: blender -b --python act2_moon.py -- <out_dir> <frames|all>
import bpy, math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import filmlib as F

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, FR = argv[0], (argv[1] if len(argv) > 1 else '1,90,150,300,440,552')
TOTAL = 714   # same beat grid as Act 1
random.seed(7)

sc = F.setup(TOTAL, exposure=0.1, look='AgX - High Contrast')
sc.render.use_motion_blur = False  # stars must stay points

# --- sky: black with stars for the camera, almost no ambient light (black shadows) ---
w = bpy.data.worlds.new('Space'); sc.world = w; w.use_nodes = True
n, l = w.node_tree.nodes, w.node_tree.links
bg = n['Background']
tc = n.new('ShaderNodeTexCoord')
vor = n.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 300; l.new(tc.outputs['Generated'], vor.inputs['Vector'])
thr = n.new('ShaderNodeMath'); thr.operation = 'LESS_THAN'; thr.inputs[1].default_value = 0.07; l.new(vor.outputs['Distance'], thr.inputs[0])
wn = n.new('ShaderNodeTexWhiteNoise'); l.new(tc.outputs['Generated'], wn.inputs['Vector'])
bri = n.new('ShaderNodeMath'); bri.operation = 'POWER'; bri.inputs[1].default_value = 4; l.new(wn.outputs['Value'], bri.inputs[0])
st = n.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; l.new(thr.outputs[0], st.inputs[0]); l.new(bri.outputs[0], st.inputs[1])
st2 = n.new('ShaderNodeMath'); st2.operation = 'MULTIPLY'; st2.inputs[1].default_value = 30.0; l.new(st.outputs[0], st2.inputs[0])
lp = n.new('ShaderNodeLightPath')
mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
mix.inputs['A'].default_value = (0.004, 0.006, 0.012, 1)   # ambient for lighting: a whisper of earthshine
l.new(lp.outputs['Is Camera Ray'], mix.inputs['Factor'])
sc_col = n.new('ShaderNodeCombineColor'); [l.new(st2.outputs[0], sc_col.inputs[i]) for i in range(3)]
l.new(sc_col.outputs[0], mix.inputs['B'])
l.new(mix.outputs['Result'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0

# --- hard low sun from the right of the route: long black shadows ---
F.sun(7.0, (1.0, 0.98, 0.95), elev_deg=9, travel_az_deg=200, angle_deg=0.5)

# --- regolith ---
bpy.ops.mesh.primitive_grid_add(x_subdivisions=400, y_subdivisions=400, size=420, location=(0, 40, 0))
g = bpy.context.object
tex1 = bpy.data.textures.new('Broad', 'CLOUDS'); tex1.noise_scale = 18; tex1.noise_depth = 3
d1 = g.modifiers.new('Broad', 'DISPLACE'); d1.texture = tex1; d1.strength = 2.2; d1.mid_level = 0.5
tex2 = bpy.data.textures.new('Craters', 'VORONOI'); tex2.noise_scale = 6; tex2.distance_metric = 'DISTANCE'
d2 = g.modifiers.new('Craters', 'DISPLACE'); d2.texture = tex2; d2.strength = 0.9; d2.mid_level = 0.6
bpy.ops.object.shade_smooth()
m, nn, ll = F.mat('Regolith'); b = nn['Principled BSDF']
b.inputs['Base Color'].default_value = (0.16, 0.155, 0.15, 1); b.inputs['Roughness'].default_value = 1.0
nz = nn.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; nz.inputs['Detail'].default_value = 10
bm = nn.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.8
ll.new(nz.outputs['Fac'], bm.inputs['Height']); ll.new(bm.outputs['Normal'], b.inputs['Normal'])
cr = nn.new('ShaderNodeValToRGB'); ll.new(nz.outputs['Fac'], cr.inputs['Fac'])
cr.color_ramp.elements[0].color = (0.07, 0.068, 0.065, 1); cr.color_ramp.elements[1].color = (0.2, 0.195, 0.19, 1)
ll.new(cr.outputs['Color'], b.inputs['Base Color'])
g.data.materials.append(m)

def ground_z(x, y):
    # sample the displaced surface by ray cast from above
    dg = bpy.context.evaluated_depsgraph_get()
    hit, loc, *_ = sc.ray_cast(dg, Vector((x, y, 50)), Vector((0, 0, -1)))
    return loc.z if hit else 0.0

bpy.context.view_layer.update()
# boulders
rocks = ['moon_rock_01', 'moon_rock_03', 'moon_rock_05', 'moon_rock_06']
for i in range(34):
    x = random.uniform(-40, 40); y = random.uniform(-25, 110)
    if abs(x) < 4.5: x += 9 * (1 if x >= 0 else -1)   # keep the camera lane clear
    sz = random.choice([0.6, 0.9, 1.4, 2.2, 3.5, 6.0]) if abs(x) > 12 else random.choice([0.4, 0.7, 1.1])
    F.import_gltf(random.choice(rocks), sz, (x, y, ground_z(x, y) - sz * 0.25), random.uniform(0, 6.28), fit='xy')

# pebbles and small stones everywhere (scale and grit)
meshes = []
for r in rocks:
    src = F.import_gltf(r, 1.0, (0, -500, -50))
    meshes += [o.data for o in src.children_recursive if o.type == 'MESH']
pc = bpy.data.collections.new('Pebbles'); sc.collection.children.link(pc)
for i in range(900):
    x = random.uniform(-30, 30); y = random.uniform(-30, 100)
    if abs(x) < 1.2: continue
    o = bpy.data.objects.new(f'peb{i}', random.choice(meshes)); pc.objects.link(o)
    k = random.choice([0.04, 0.07, 0.1, 0.15, 0.25, 0.4])
    o.scale = (k, k, k * random.uniform(0.5, 1.0)); o.rotation_euler = (random.uniform(0, 6.28),) * 3
    o.location = (x, y, ground_z(x, y) - k * 0.2)

# --- Earth, large and low over the far horizon (a cheat for the frame) ---
bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=95, location=(25, 760, 150))
earth = bpy.context.object; bpy.ops.object.shade_smooth()
earth.rotation_euler = (math.radians(15), 0, math.radians(200))
m, nn, ll = F.mat('Earth'); b = nn['Principled BSDF']
it = nn.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(os.path.join(F.ASSETS, 'nasa', 'earth.png'))
ll.new(it.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.6
fr = nn.new('ShaderNodeLayerWeight'); fr.inputs['Blend'].default_value = 0.25
b.inputs['Emission Color'].default_value = (0.25, 0.5, 1.0, 1)
pw = nn.new('ShaderNodeMath'); pw.operation = 'MULTIPLY'; pw.inputs[1].default_value = 0.25
ll.new(fr.outputs['Facing'], pw.inputs[0]); ll.new(pw.outputs[0], b.inputs['Emission Strength'])
earth.data.materials.append(m)
# Earth gets its own key light (light linking) so it reads as a lit gibbous, not a dark disc
ec = bpy.data.collections.new('EarthOnly'); sc.collection.children.link(ec); ec.objects.link(earth); sc.collection.objects.unlink(earth)
es = F.sun(5.0, (1.0, 0.98, 0.95), elev_deg=-10, travel_az_deg=60)
es.light_linking.receiver_collection = ec

# --- stations: tripod CRTs, amber phosphor (this world's colour) ---
metal = F.principled('Metal', (0.55, 0.55, 0.52), rough=0.35, metal=1.0)
dark = F.principled('Dark', (0.02, 0.02, 0.02), rough=0.5)

def crt_mat(name, seed):
    m, n, l = F.mat(name); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs['Vector'])
    # scanlines
    sl = n.new('ShaderNodeMath'); sl.operation = 'MULTIPLY'; sl.inputs[1].default_value = 900; l.new(sep.outputs['Y'], sl.inputs[0])
    sn = n.new('ShaderNodeMath'); sn.operation = 'SINE'; l.new(sl.outputs[0], sn.inputs[0])
    sm = n.new('ShaderNodeMapRange'); sm.inputs['From Min'].default_value = -1; sm.inputs['To Min'].default_value = 0.65; l.new(sn.outputs[0], sm.inputs['Value'])
    # scrolling agent log: rows of bars on the right half
    sy = n.new('ShaderNodeMath'); sy.operation = 'ADD'; l.new(sep.outputs['Y'], sy.inputs[0])
    sy.inputs[1].driver_add('default_value').driver.expression = 'frame*0.004'
    rows = n.new('ShaderNodeMath'); rows.operation = 'MULTIPLY'; rows.inputs[1].default_value = 22; l.new(sy.outputs[0], rows.inputs[0])
    rf = n.new('ShaderNodeMath'); rf.operation = 'FLOOR'; l.new(rows.outputs[0], rf.inputs[0])
    fr_ = n.new('ShaderNodeMath'); fr_.operation = 'FRACT'; l.new(rows.outputs[0], fr_.inputs[0])
    gap = n.new('ShaderNodeMath'); gap.operation = 'LESS_THAN'; gap.inputs[1].default_value = 0.55; l.new(fr_.outputs[0], gap.inputs[0])
    wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '1D'; l.new(rf.outputs[0], wn.inputs['W'])
    wn.inputs['W'].default_value = seed
    ln = n.new('ShaderNodeMath'); ln.operation = 'MULTIPLY_ADD'; ln.inputs[1].default_value = 0.42; ln.inputs[2].default_value = -0.02
    l.new(wn.outputs['Value'], ln.inputs[0])
    lt = n.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; l.new(sep.outputs['X'], lt.inputs[0]); l.new(ln.outputs[0], lt.inputs[1])
    rgt = n.new('ShaderNodeMath'); rgt.operation = 'GREATER_THAN'; rgt.inputs[1].default_value = -0.02; l.new(sep.outputs['X'], rgt.inputs[0])
    low = n.new('ShaderNodeMath'); low.operation = 'LESS_THAN'; low.inputs[1].default_value = 0.12; l.new(sep.outputs['Y'], low.inputs[0])
    a1 = n.new('ShaderNodeMath'); a1.operation = 'MULTIPLY'; l.new(lt.outputs[0], a1.inputs[0]); l.new(gap.outputs[0], a1.inputs[1])
    a2 = n.new('ShaderNodeMath'); a2.operation = 'MULTIPLY'; l.new(a1.outputs[0], a2.inputs[0]); l.new(rgt.outputs[0], a2.inputs[1])
    a3 = n.new('ShaderNodeMath'); a3.operation = 'MULTIPLY'; l.new(a2.outputs[0], a3.inputs[0]); l.new(low.outputs[0], a3.inputs[1])
    lvl = n.new('ShaderNodeMath'); lvl.operation = 'MULTIPLY_ADD'; lvl.inputs[1].default_value = 0.6; lvl.inputs[2].default_value = 0.004
    l.new(a3.outputs[0], lvl.inputs[0])
    tot = n.new('ShaderNodeMath'); tot.operation = 'MULTIPLY'; l.new(lvl.outputs[0], tot.inputs[0]); l.new(sm.outputs[0], tot.inputs[1])
    col = n.new('ShaderNodeMix'); col.data_type = 'RGBA'; col.inputs['A'].default_value = (0, 0, 0, 1); col.inputs['B'].default_value = (1.0, 0.55, 0.12, 1)
    l.new(tot.outputs[0], col.inputs['Factor'])
    em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 4.0; l.new(col.outputs['Result'], em.inputs['Color'])
    gl = n.new('ShaderNodeBsdfPrincipled'); gl.inputs['Base Color'].default_value = (0, 0, 0, 1); gl.inputs['Roughness'].default_value = 0.06
    gl.inputs['Specular IOR Level'].default_value = 0.2
    ad = n.new('ShaderNodeAddShader'); l.new(em.outputs[0], ad.inputs[0]); l.new(gl.outputs[0], ad.inputs[1])
    l.new(ad.outputs[0], n['Material Output'].inputs['Surface'])
    return m

STATIONS = [
    ((2.6, 0.0), -24, 'KARIGAR', 'five agents, one castable design'),
    ((-3.2, 26.0), 26, 'WHITE-BOX COMPOSER', 'an agent that writes music'),
    ((2.8, 52.0), -22, 'GALLASAATHI', 'a voice-first copilot'),
]
faces = []; screens = []
for i, ((x, y), yaw, title, sub) in enumerate(STATIONS):
    gz = ground_z(x, y); cz = gz + 1.35
    face, fwd = F.panel(f'CRT{i}', (x, y, cz), math.radians(yaw), 1.2, 0.8, depth=0.22, frame_mat=dark)
    shot = ('karigar', 'sonicscript', 'gallasaathi')[i]
    face.data.materials.append(F.screen_mat(f'CRT{i}', f'{shot}-screen.png', strength=F.SCREEN_GAIN[1], tint=(1.0, 0.86, 0.7), scan=0.25))
    back = Vector((-fwd.x, -fwd.y, 0)) * 0.15
    for k in range(3):   # tripod legs
        a = math.radians(yaw + 90 + k * 120)
        foot = Vector((x + math.cos(a) * 0.7, y + math.sin(a) * 0.7, gz - 0.1))
        top = Vector((x, y, cz - 0.45)) + back
        mid = (foot + top) / 2; dvec = top - foot
        bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=dvec.length, location=mid)
        leg = bpy.context.object; leg.rotation_mode = 'QUATERNION'; leg.rotation_quaternion = dvec.to_track_quat('Z', 'Y')
        leg.data.materials.append(metal)
    lt = bpy.data.lights.new(f'Glow{i}', 'AREA'); lt.energy = 10; lt.color = (1.0, 0.55, 0.15); lt.size = 1.0
    lo = bpy.data.objects.new(f'Glow{i}', lt); sc.collection.objects.link(lo)
    lo.location = Vector((x, y, cz)) + fwd * 0.15; lo.rotation_euler = (math.radians(-90), 0, math.radians(yaw))
    faces.append((Vector((x, y, cz)), fwd)); screens.append(face)
# props beside each station
# one distinct artifact per station
ARTIFACTS = [
    F.import_gltf('vintage_spacecraft_instrument', 1.4, (3.9, -1.0, ground_z(3.9, -1.0) - 0.05), math.radians(200), fit='xy'),
    F.import_gltf('vintage_radio_transceiver', 1.1, (-4.6, 25.0, ground_z(-4.6, 25.0) - 0.03), math.radians(20), fit='xy'),
    F.import_gltf('portable_searchlight', 1.6, (4.2, 53.2, ground_z(4.2, 53.2) - 0.05), math.radians(160)),
]

# --- camera: steady survey drone, low ---
cam, tgt = F.camera(lens=30, fstop=8.0)
def around(i, deg, dist, dz=0.1):
    c, fwd = faces[i]; v = fwd.copy(); v.rotate(Matrix.Rotation(math.radians(deg), 3, 'Z'))
    return tuple(c + v * dist + Vector((0, 0, dz)))
S = [tuple(f[0]) for f in faces]
ST, BEATS, END = F.station_keys(around, S, 126, pass_d=(4.6, 4.2), lens=38, focus_d=2.3,
                                travel_keys=[((0.0, 12.0, 1.2), (-3, 26, 1.3), 30), ((0.0, 38.0, 1.2), (3, 52, 1.3), 30)])
assert END + 78 == TOTAL, END
F.keys(cam, tgt, [
    (1,   (0.0, -40.0, 2.0),  (10, 200, 160), 26),       # open in the stars (match from Act 1's sky)
    (72,  (0.0, -34.0, 1.6),  (0, 0, 1.2), 26),          # tilt down onto the surface
] + ST + [
    (TOTAL, (1.0, 66.0, 1.4), (25, 760, 150), 40),       # tilt up to the Earth: match cut to Act 3's night sky
])
F.handheld(cam, 0.15)
IDS = ['karigar', 'sonicscript', 'gallasaathi']
for b in BEATS: b['id'] = IDS[b['i']]
F.export_meta(OUT, TOTAL, {**{f'{IDS[i]}:screen': [screens[i]] for i in range(3)}, **{f'{IDS[i]}:artifact': [ARTIFACTS[i]] for i in range(3)}}, BEATS)
F.render(OUT, FR, TOTAL)
