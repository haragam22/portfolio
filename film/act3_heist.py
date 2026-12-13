# Act 3 — Security: the heist. Night, rain, wet asphalt, sodium lamps, CCTV screens, an alarm at the gate.
# Opens craning down from the night sky (match cut from Act 2's Earth), ends on the gate as the alarm resolves.
# Run: blender -b --python act3_heist.py -- <out_dir> <frames|all>
import bpy, math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import filmlib as F

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, FR = argv[0], (argv[1] if len(argv) > 1 else '1,60,140,260,380,520,590')
TOTAL = 914   # 150 + 3 x (pass 50 + ease 18 + focus 36) + 2 x travel 68 + gate 166 + epilogue 150 (crane up into dawn: end credits)
random.seed(11)
TEX = os.path.join(F.ASSETS, 'tex')

sc = F.setup(TOTAL, exposure=0.3, look='AgX - Medium High Contrast')
sc.eevee.volumetric_end = 120.0

# --- sky: dark navy for the camera, the night HDRI only for reflections/fill ---
w = bpy.data.worlds.new('Night'); sc.world = w; w.use_nodes = True
n, l = w.node_tree.nodes, w.node_tree.links
env = n.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(F.ASSETS, 'cobblestone_street_night.exr'))
lp = n.new('ShaderNodeLightPath')
mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'
l.new(env.outputs['Color'], mx.inputs['A']); mx.inputs['B'].default_value = (0.006, 0.009, 0.018, 1)
l.new(lp.outputs['Is Camera Ray'], mx.inputs['Factor'])
# epilogue: the sky the camera sees turns to dawn (lighting of the street is unchanged)
tcw = n.new('ShaderNodeTexCoord'); sz = n.new('ShaderNodeSeparateXYZ'); l.new(tcw.outputs['Generated'], sz.inputs['Vector'])
sky = n.new('ShaderNodeValToRGB'); l.new(sz.outputs['Z'], sky.inputs['Fac'])
se = sky.color_ramp.elements; se[0].position = 0.0; se[0].color = (0.55, 0.22, 0.10, 1); se[1].position = 0.3; se[1].color = (0.03, 0.06, 0.16, 1)
se.new(0.08).color = (0.42, 0.24, 0.18, 1)
dawn = n.new('ShaderNodeValue'); dawn.outputs[0].default_value = 0.0
dawn.outputs[0].keyframe_insert('default_value', frame=790); dawn.outputs[0].default_value = 1.0; dawn.outputs[0].keyframe_insert('default_value', frame=914)
dm = n.new('ShaderNodeMix'); dm.data_type = 'RGBA'; dm.inputs['A'].default_value = (0.006, 0.009, 0.018, 1)
l.new(dawn.outputs[0], dm.inputs['Factor']); l.new(sky.outputs['Color'], dm.inputs['B']); l.new(dm.outputs['Result'], mx.inputs['B'])
l.new(mx.outputs['Result'], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = 0.35

def pbr(name, tid, scale, rough_mul=1.0, rough_add=0.0, puddles=False, tint=(1, 1, 1)):
    m, n, l = F.mat(name); b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
    l.new(geo.outputs['Position'], mp.inputs['Vector'])  # world space: textures keep real scale on scaled boxes
    def img(key, non_color):
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, f'{tid}_{key}.jpg'))
        t.projection = 'BOX'; t.projection_blend = 0.2
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        l.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    d, r, nm = img('diff', False), img('rough', True), img('nor', True)
    tint_n = n.new('ShaderNodeMix'); tint_n.data_type = 'RGBA'; tint_n.blend_type = 'MULTIPLY'; tint_n.inputs['Factor'].default_value = 1
    l.new(d.outputs['Color'], tint_n.inputs['A']); tint_n.inputs['B'].default_value = (*tint, 1)
    nmap = n.new('ShaderNodeNormalMap'); l.new(nm.outputs['Color'], nmap.inputs['Color']); l.new(nmap.outputs['Normal'], b.inputs['Normal'])
    rr = n.new('ShaderNodeMath'); rr.operation = 'MULTIPLY_ADD'; rr.inputs[1].default_value = rough_mul; rr.inputs[2].default_value = rough_add
    l.new(r.outputs['Color'], rr.inputs[0])
    if puddles:
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.18; nz.inputs['Detail'].default_value = 4
        l.new(geo.outputs['Position'], nz.inputs['Vector'])
        pm = n.new('ShaderNodeMapRange'); pm.inputs['From Min'].default_value = 0.5; pm.inputs['From Max'].default_value = 0.56
        l.new(nz.outputs['Fac'], pm.inputs['Value'])
        mr = n.new('ShaderNodeMix'); mr.data_type = 'FLOAT'; l.new(pm.outputs[0], mr.inputs['Factor'])
        l.new(rr.outputs[0], mr.inputs['A']); mr.inputs['B'].default_value = 0.015
        l.new(mr.outputs['Result'], b.inputs['Roughness'])
        dk = n.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'
        l.new(pm.outputs[0], dk.inputs['Factor']); l.new(tint_n.outputs['Result'], dk.inputs['A']); dk.inputs['B'].default_value = (0.25, 0.25, 0.27, 1)
        l.new(dk.outputs['Result'], b.inputs['Base Color'])
    else:
        l.new(rr.outputs[0], b.inputs['Roughness']); l.new(tint_n.outputs['Result'], b.inputs['Base Color'])
    return m, n, l

# --- street and pavements ---
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 30, 0)); road = bpy.context.object; road.scale = (14, 140, 1)
road.data.materials.append(pbr('Asphalt', 'asphalt_02', 0.25, rough_mul=0.35, rough_add=0.02, puddles=True, tint=(0.55, 0.55, 0.58))[0])
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * 7.6, 30, 0.08)); pv = bpy.context.object; pv.scale = (2.2, 140, 0.16)
    pv.data.materials.append(F.principled('Kerb', (0.08, 0.08, 0.085), rough=0.25))

# --- buildings: brick blocks with lit windows ---
def building_mat(name, tid, seed):
    m, n, l = pbr(name, tid, 0.5, rough_mul=0.8, tint=(0.75, 0.7, 0.68))
    b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry')
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sep.inputs['Vector'])
    def cell(axis, size, frac_hi):
        d = n.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = size; l.new(sep.outputs[axis], d.inputs[0])
        fr = n.new('ShaderNodeMath'); fr.operation = 'FRACT'; l.new(d.outputs[0], fr.inputs[0])
        fl = n.new('ShaderNodeMath'); fl.operation = 'FLOOR'; l.new(d.outputs[0], fl.inputs[0])
        a = n.new('ShaderNodeMath'); a.operation = 'GREATER_THAN'; a.inputs[1].default_value = 0.22; l.new(fr.outputs[0], a.inputs[0])
        c = n.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = frac_hi; l.new(fr.outputs[0], c.inputs[0])
        m_ = n.new('ShaderNodeMath'); m_.operation = 'MULTIPLY'; l.new(a.outputs[0], m_.inputs[0]); l.new(c.outputs[0], m_.inputs[1])
        return m_, fl
    wy, fy = cell('Y', 3.2, 0.78); wz, fz = cell('Z', 3.4, 0.75)
    win = n.new('ShaderNodeMath'); win.operation = 'MULTIPLY'; l.new(wy.outputs[0], win.inputs[0]); l.new(wz.outputs[0], win.inputs[1])
    above = n.new('ShaderNodeMath'); above.operation = 'GREATER_THAN'; above.inputs[1].default_value = 3.6; l.new(sep.outputs['Z'], above.inputs[0])
    wall = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Normal'], wall.inputs['Vector'])
    wa = n.new('ShaderNodeMath'); wa.operation = 'ABSOLUTE'; l.new(wall.outputs['Z'], wa.inputs[0])
    wv = n.new('ShaderNodeMath'); wv.operation = 'LESS_THAN'; wv.inputs[1].default_value = 0.5; l.new(wa.outputs[0], wv.inputs[0])   # walls only, not roofs
    ab2 = n.new('ShaderNodeMath'); ab2.operation = 'MULTIPLY'; l.new(above.outputs[0], ab2.inputs[0]); l.new(wv.outputs[0], ab2.inputs[1])
    win2 = n.new('ShaderNodeMath'); win2.operation = 'MULTIPLY'; l.new(win.outputs[0], win2.inputs[0]); l.new(ab2.outputs[0], win2.inputs[1])
    cid = n.new('ShaderNodeCombineXYZ'); l.new(fy.outputs[0], cid.inputs['X']); l.new(fz.outputs[0], cid.inputs['Y']); cid.inputs['Z'].default_value = seed
    wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; l.new(cid.outputs[0], wn.inputs['Vector'])
    lit = n.new('ShaderNodeMath'); lit.operation = 'GREATER_THAN'; lit.inputs[1].default_value = 0.6; l.new(wn.outputs['Value'], lit.inputs[0])
    on = n.new('ShaderNodeMath'); on.operation = 'MULTIPLY'; l.new(win2.outputs[0], on.inputs[0]); l.new(lit.outputs[0], on.inputs[1])
    warm = n.new('ShaderNodeMix'); warm.data_type = 'RGBA'; l.new(wn.outputs['Color'], warm.inputs['Factor'])
    warm.inputs['A'].default_value = (1.0, 0.55, 0.22, 1); warm.inputs['B'].default_value = (0.75, 0.82, 1.0, 1)
    l.new(warm.outputs['Result'], b.inputs['Emission Color'])
    es = n.new('ShaderNodeMath'); es.operation = 'MULTIPLY'; es.inputs[1].default_value = 0.2; l.new(on.outputs[0], es.inputs[0])
    l.new(es.outputs[0], b.inputs['Emission Strength'])
    # glass: unlit windows are dark and glossy
    gr = n.new('ShaderNodeMix'); gr.data_type = 'FLOAT'; l.new(win2.outputs[0], gr.inputs['Factor'])
    l.new(b.inputs['Roughness'].links[0].from_socket, gr.inputs['A']); gr.inputs['B'].default_value = 0.22
    l.new(gr.outputs['Result'], b.inputs['Roughness'])
    return m

bmats = [building_mat('BrickA', 'dark_brick_wall', 1.0), building_mat('BrickB', 'red_brick_03', 2.0)]
y = -24.0; side_blocks = {-1: [], 1: []}
for sx in (-1, 1):
    y = -24.0
    while y < 95:
        wdt = random.uniform(10, 16); h = random.uniform(14, 32)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * (8.7 + 6), y + wdt / 2, h / 2))
        bl = bpy.context.object; bl.scale = (12, wdt - 0.3, h)
        bl.data.materials.append(random.choice(bmats))
        side_blocks[sx].append((y, y + wdt)); y += wdt

# ground floor shutters and fire escapes
for sx in (-1, 1):
    for i, (y0, y1) in enumerate(side_blocks[sx]):
        F.import_gltf('rollershutter_door', 2.4, (sx * 8.68, (y0 + y1) / 2, 0.16), math.radians(-90 * sx))
        if i % 2 == 0:
            F.import_gltf('modular_fire_escape', 9.5, (sx * 8.2, (y0 + y1) / 2 + 2.5, 4.0), math.radians(-90 * sx))

# --- street lamps: sodium, with light cones in the rain haze ---
for sx in (-1, 1):
    for yy in range(-14, 90, 15):
        yy2 = yy + (7 if sx > 0 else 0)
        F.import_gltf('street_lamp_01', 4.6, (sx * 6.9, yy2, 0.16), math.radians(90 if sx < 0 else -90))
        sl = bpy.data.lights.new('Sodium', 'SPOT'); sl.energy = 900; sl.color = (1.0, 0.58, 0.24); sl.spot_size = math.radians(95); sl.spot_blend = 0.6
        sl.shadow_soft_size = 0.15
        so = bpy.data.objects.new('Sodium', sl); sc.collection.objects.link(so); so.location = (sx * 6.9, yy2, 4.55)

# street props
F.import_gltf('covered_car', 1.45, (-5.2, 18, 0), math.radians(3))
F.import_gltf('concrete_road_barrier', 0.82, (3.5, 40, 0), math.radians(80))
F.import_gltf('concrete_road_barrier', 0.82, (4.6, 41.2, 0), math.radians(95))
F.import_gltf('metal_trash_can', 0.91, (7.2, 12, 0.16), math.radians(-90))
F.import_gltf('utility_box_01', 1.12, (-7.6, 33, 0.16), math.radians(90))
F.import_gltf('utility_box_01', 1.12, (7.7, 52, 0.16), math.radians(-90))

# --- the gate at the end: the target ---
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 72, 6)); wall = bpy.context.object; wall.scale = (17.4, 1.0, 12)
wall.data.materials.append(bmats[0])
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 71.4, 1.5)); hole = bpy.context.object; hole.scale = (3.2, 0.4, 3.0)
hole.data.materials.append(F.principled('Void', (0.0, 0.0, 0.0), rough=1.0))
F.import_gltf('large_iron_gate', 2.92, (0, 71.0, 0), 0.0)
alarm = []
for ax in (-2.4, 2.4):
    a = bpy.data.lights.new('Alarm', 'POINT'); a.shadow_soft_size = 0.1
    ao = bpy.data.objects.new('Alarm', a); sc.collection.objects.link(ao); ao.location = (ax, 70.6, 3.4)
    a.color = (1.0, 0.05, 0.03); a.energy = 0
    for f, e in [(1, 0), (634, 0)] + [(634 + k * 8, 600 if k % 2 == 0 else 40) for k in range(1, 11)] + [(724, 0)]:
        a.energy = e; a.keyframe_insert('energy', frame=f)
    alarm.append(a)
calm = bpy.data.lights.new('Calm', 'AREA'); calm.size = 4; calm.volume_factor = 0.08; calm.color = (0.85, 0.92, 1.0)
co = bpy.data.objects.new('Calm', calm); sc.collection.objects.link(co); co.location = (0, 67, 5.5); co.rotation_euler = (math.radians(-60), 0, 0)
for f, e in [(1, 0), (720, 0), (738, 4500)]:
    calm.energy = e; calm.keyframe_insert('energy', frame=f)

# --- CCTV screens on the walls, one per security project ---
def cctv_mat(name, seed):
    m, n, l = F.mat(name); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs['Vector'])
    # 2x2 feeds below a title band (object coords -0.5..0.5)
    below = n.new('ShaderNodeMath'); below.operation = 'LESS_THAN'; below.inputs[1].default_value = 0.18; l.new(sep.outputs['Y'], below.inputs[0])
    gx = n.new('ShaderNodeMath'); gx.operation = 'ABSOLUTE'; l.new(sep.outputs['X'], gx.inputs[0])
    gxl = n.new('ShaderNodeMath'); gxl.operation = 'GREATER_THAN'; gxl.inputs[1].default_value = 0.006; l.new(gx.outputs[0], gxl.inputs[0])
    gy0 = n.new('ShaderNodeMath'); gy0.operation = 'ADD'; gy0.inputs[1].default_value = 0.16; l.new(sep.outputs['Y'], gy0.inputs[0])
    gy = n.new('ShaderNodeMath'); gy.operation = 'ABSOLUTE'; l.new(gy0.outputs[0], gy.inputs[0])
    gyl = n.new('ShaderNodeMath'); gyl.operation = 'GREATER_THAN'; gyl.inputs[1].default_value = 0.008; l.new(gy.outputs[0], gyl.inputs[0])
    edge = n.new('ShaderNodeMath'); edge.operation = 'MULTIPLY'; l.new(gxl.outputs[0], edge.inputs[0]); l.new(gyl.outputs[0], edge.inputs[1])
    feeds = n.new('ShaderNodeMath'); feeds.operation = 'MULTIPLY'; l.new(edge.outputs[0], feeds.inputs[0]); l.new(below.outputs[0], feeds.inputs[1])
    nz = n.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 9; nz.inputs['Detail'].default_value = 6
    l.new(tc.outputs['Object'], nz.inputs['Vector']); nz.inputs['W'].driver_add('default_value').driver.expression = f'frame*0.02+{seed}'
    wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '4D'; l.new(tc.outputs['Object'], wn.inputs['Vector'])
    wn.inputs['W'].driver_add('default_value').driver.expression = 'frame'
    img = n.new('ShaderNodeMix'); img.data_type = 'FLOAT'; img.inputs['Factor'].default_value = 0.12
    l.new(nz.outputs['Fac'], img.inputs['A']); l.new(wn.outputs['Value'], img.inputs['B'])
    ctr = n.new('ShaderNodeMapRange'); ctr.inputs['From Min'].default_value = 0.35; ctr.inputs['From Max'].default_value = 0.7; ctr.inputs['To Max'].default_value = 0.55
    l.new(img.outputs['Result'], ctr.inputs['Value'])
    sl = n.new('ShaderNodeMath'); sl.operation = 'MULTIPLY'; sl.inputs[1].default_value = 700; l.new(sep.outputs['Y'], sl.inputs[0])
    sn = n.new('ShaderNodeMath'); sn.operation = 'SINE'; l.new(sl.outputs[0], sn.inputs[0])
    sm = n.new('ShaderNodeMapRange'); sm.inputs['From Min'].default_value = -1; sm.inputs['To Min'].default_value = 0.7; l.new(sn.outputs[0], sm.inputs['Value'])
    v = n.new('ShaderNodeMath'); v.operation = 'MULTIPLY'; l.new(ctr.outputs[0], v.inputs[0]); l.new(sm.outputs[0], v.inputs[1])
    v2 = n.new('ShaderNodeMath'); v2.operation = 'MULTIPLY'; l.new(v.outputs[0], v2.inputs[0]); l.new(feeds.outputs[0], v2.inputs[1])
    col = n.new('ShaderNodeMix'); col.data_type = 'RGBA'; col.inputs['A'].default_value = (0.004, 0.01, 0.012, 1); col.inputs['B'].default_value = (0.45, 0.95, 1.0, 1)
    l.new(v2.outputs[0], col.inputs['Factor'])
    em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.6; l.new(col.outputs['Result'], em.inputs['Color'])
    gl = n.new('ShaderNodeBsdfPrincipled'); gl.inputs['Base Color'].default_value = (0, 0, 0, 1); gl.inputs['Roughness'].default_value = 0.05
    ad = n.new('ShaderNodeAddShader'); l.new(em.outputs[0], ad.inputs[0]); l.new(gl.outputs[0], ad.inputs[1])
    l.new(ad.outputs[0], n['Material Output'].inputs['Surface'])
    return m

neon = F.emissive('Neon', (1.0, 0.15, 0.55), 6.0)
STATIONS = [  # (x side, y), title, sub
    (-1, 10.0, 'ANCHOR', 'activation-level firewall for agents'),
    (1, 30.0, 'CRESCENDO DEFENCE', 'stops slow multi-turn jailbreaks'),
    (-1, 50.0, 'HORIZON', 'forecasts network attacks'),
]
faces = []; screens = []; ARTIFACTS = []
for i, (sx, yy, title, sub) in enumerate(STATIONS):
    yaw = math.radians(90 if sx < 0 else -90)
    c = (sx * 8.62, yy, 3.4)
    face, fwd = F.panel(f'CCTV{i}', c, yaw, 2.4, 1.4, depth=0.12, frame_mat=neon)
    shot = ('anchor', 'crescendo-defence', 'horizon')[i]
    face.data.materials.append(F.screen_mat(f'CCTV{i}', f'{shot}-screen.png', strength=F.SCREEN_GAIN[2], tint=(0.82, 0.95, 1.0), scan=0.18, lines=300))
    F.text('REC', 0.035, face, 0.36, 0.32, color=(1.0, 0.1, 0.08), strength=3.0)
    cam_m = F.import_gltf('security_camera_01', 0.5, (sx * 8.4, yy + 1.9, 4.6), yaw + math.radians(180))
    lt = bpy.data.lights.new(f'Spill{i}', 'AREA'); lt.energy = 60; lt.color = (0.4, 0.9, 1.0); lt.size = 2.0
    lo = bpy.data.objects.new(f'Spill{i}', lt); sc.collection.objects.link(lo)
    lo.location = Vector(c) + fwd * 0.2; lo.rotation_euler = (math.radians(-90), 0, yaw)
    faces.append((Vector(c), fwd)); screens.append(face); ARTIFACTS.append(cam_m)

# --- rain: thin streaks around the route ---
rain = F.emissive('Rain', (0.7, 0.8, 0.95), 0.18)
bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.0035, depth=0.5, location=(0, 0, -100)); drop = bpy.context.object
drop.data.materials.append(rain)
rc = bpy.data.collections.new('Rain'); sc.collection.children.link(rc)
fall = bpy.data.objects.new('RainFall', None); rc.objects.link(fall)
fall.driver_add('location', 2).driver.expression = '-((frame*0.42) % 14)'   # two stacked 14 m bands: seamless loop
for i in range(4200):
    o = bpy.data.objects.new(f'r{i}', drop.data); rc.objects.link(o); o.parent = fall
    o.location = (random.uniform(-7, 7), random.uniform(-20, 72), random.uniform(0.2, 28))
    o.rotation_euler = (math.radians(6), 0, 0)

# --- haze so the lamps throw cones ---
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 30, 10)); hz = bpy.context.object; hz.scale = (17, 130, 20)
hm, hn, hl = F.mat('Haze'); hn.remove(hn['Principled BSDF'])
pv = hn.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = 0.012; pv.inputs['Anisotropy'].default_value = 0.55
hl.new(pv.outputs['Volume'], hn['Material Output'].inputs['Volume']); hz.data.materials.append(hm)

# --- camera on a rig so it can roll (dutch angles) ---
cam, tgt = F.camera(lens=28, fstop=4.0)
rig = bpy.data.objects.new('Rig', None); sc.collection.objects.link(rig)
for c_ in list(cam.constraints): rig.constraints.new('TRACK_TO').target = tgt; cam.constraints.remove(c_)
rc_ = rig.constraints[0]; rc_.track_axis = 'TRACK_NEGATIVE_Z'; rc_.up_axis = 'UP_Y'
cam.parent = rig; cam.location = (0, 0, 0)
def around(i, deg, dist, dz=-0.6):
    c, fwd = faces[i]; v = fwd.copy(); v.rotate(Matrix.Rotation(math.radians(deg), 3, 'Z'))
    return tuple(c + v * dist + Vector((0, 0, dz)))
S = [tuple(f[0]) for f in faces]
ST, BEATS, END = F.station_keys(around, S, 150, pass_len=50, travel=68, pass_deg=32, pass_d=(6.0, 5.4), lens=35,
                                focus_d=4.6, focus_dz=-0.5,
                                travel_keys=[((-1.0, 20.0, 1.3), (8, 30, 3.2), 26), ((1.5, 40.0, 1.6), (-8, 50, 3.2), 26)])
assert END == 598, END
ROLL = {ST[0][0]: 3, ST[4][0]: -7, ST[5][0]: -3, ST[9][0]: 7, ST[10][0]: 3}   # dutch angles on the passes and the fast crosses
K = [  # frame, pos, target, lens, roll(deg)
    (1,   (0.0, -20.0, 30.0), (0, 40, 80), 24, 0),        # night sky (match from Act 2's Earth)
    (66,  (0.0, -16.0, 12.0), (0, 22, 1.5), 24, -4),      # crane down into the street
    (120, (2.4, -2.0, 1.5),   (-8, 10, 3.0), 28, 6),      # skim the wet road toward ANCHOR
] + [k + (ROLL.get(k[0], 0),) for k in ST] + [
    (640, (0.0, 56.0, 1.4),   (0, 71, 1.8), 30, -5),      # the gate: alarm trips
    (720, (0.0, 62.0, 1.5),   (0, 71, 1.6), 35, 2),
    (764, (0.0, 64.5, 1.6),   (0, 71, 1.7), 40, 0),       # alarm resolves to white: the defence holds
    (800, (0.0, 61.0, 6.0),   (0, 71, 9.0), 35, 0),       # epilogue: crane up off the gate
    (860, (0.0, 53.0, 26.0),  (0, 170, 30.0), 30, 0),     # over the rooftops, toward the horizon
    (914, (0.0, 47.0, 38.0),  (0, 260, 26.0), 28, 0),     # dawn: end credits roll over this
]
for f, p, t, fl, roll in K:
    rig.location = p; rig.keyframe_insert('location', frame=f)
    tgt.location = t; tgt.keyframe_insert('location', frame=f)
    cam.data.lens = fl; cam.data.keyframe_insert('lens', frame=f)
    cam.rotation_euler = (0, 0, math.radians(roll)); cam.keyframe_insert('rotation_euler', frame=f)
F.handheld(cam, 1.3)
IDS = ['anchor', 'crescendo-defence', 'horizon']
for b in BEATS: b['id'] = IDS[b['i']]
F.export_meta(OUT, TOTAL, {**{f'{IDS[i]}:screen': [screens[i]] for i in range(3)}, **{f'{IDS[i]}:artifact': [ARTIFACTS[i]] for i in range(3)}}, BEATS)
F.render(OUT, FR, TOTAL)
