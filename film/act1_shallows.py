# Act 1 — Builds: monuments in the shallows at golden hour. Three stations, pass-by screen close-ups,
# ends tilting up into the sky (match cut to Act 2).
# Run: blender -b --python act1_shallows.py -- <out_dir> <frames|all>
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import filmlib as F

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, FR = argv[0], (argv[1] if len(argv) > 1 else '1,150,300,420,552')
TOTAL = 714   # 126 + 3 stations x (pass 60 + ease 18 + focus 36) + 2 travels x 84 + rise 78

sc = F.setup(TOTAL, exposure=-0.55)
F.hdri_world('kiara_8_sunset.exr', rot_z=0.875, strength=1.0)   # clear sunset; HDRI sun (u=.6162, 3.5 deg up) at azimuth ~88 deg, down the route
F.sun(3.0, (1.0, 0.72, 0.48), elev_deg=4, travel_az_deg=-92)

# --- sea: calm, dark, very reflective ---
bpy.ops.mesh.primitive_plane_add(size=2); sea = bpy.context.object
oc = sea.modifiers.new('Ocean', 'OCEAN')
oc.size, oc.spatial_size, oc.resolution = 1.0, 100, 10
oc.wave_scale, oc.choppiness, oc.wind_velocity = 0.18, 0.7, 5.0
oc.repeat_x = oc.repeat_y = 5
oc.time = 1.0; oc.keyframe_insert('time', frame=1); oc.time = 1.0 + TOTAL / 24 * 0.25; oc.keyframe_insert('time', frame=TOTAL)
sea.location = (-300, -200, 0)
sea.data.materials.append(F.principled('Water', (0.003, 0.009, 0.012), rough=0.02, IOR=1.33))

# --- monuments in the shallows, plinths submerged ---
# three different artifacts, one per project: a wreck (DEEPSIGHT finds seabed debris), a buoy, the bronze whale
wreck = F.import_gltf('dutch_ship_medium', 15.0, (-3.0, 6.0, -1.7), math.radians(28), fit='xy')
wreck.rotation_euler[1] = math.radians(14)          # listing to one side, half sunk
buoy = F.import_gltf('ocean_buoy', 4.6, (-6, 26, -0.7), math.radians(40))
whale = F.import_gltf('bronze_whale_statue', 6.0, (5, 52, -0.35), math.radians(-30))
ARTIFACTS = [wreck, buoy, whale]
# reef rocks for depth and scale
for loc, sz, rz in [((-12, 10, -0.6), 9, 0.4), ((14, 30, -0.7), 11, 1.9), ((-16, 46, -0.6), 8, 2.8), ((10, 4, -0.8), 6, 1.2), ((-4, 78, -0.7), 14, 0.9)]:
    F.import_gltf('coast_rocks_02', sz, loc, rz, fit='xy', zs=1.6)

# --- screens: one per project, sea-green sonar family ---
metal = F.principled('Metal', (0.025, 0.025, 0.027), rough=0.28, metal=1.0)

def sonar_mat(name, phase):
    m, n, l = F.mat(name); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs['Vector'])
    # scope centred on the left third of the face
    cx = n.new('ShaderNodeMath'); cx.operation = 'SUBTRACT'; cx.inputs[1].default_value = -0.2; l.new(sep.outputs['X'], cx.inputs[0])
    sx = n.new('ShaderNodeMath'); sx.operation = 'MULTIPLY'; sx.inputs[1].default_value = 1.6; l.new(cx.outputs[0], sx.inputs[0])  # undo face aspect
    cmb = n.new('ShaderNodeCombineXYZ'); l.new(sx.outputs[0], cmb.inputs['X']); l.new(sep.outputs['Y'], cmb.inputs['Y'])
    rot = n.new('ShaderNodeMapping'); l.new(cmb.outputs[0], rot.inputs['Vector'])
    rot.inputs['Rotation'].driver_add('default_value', 2).driver.expression = f'frame*0.09+{phase}'
    grad = n.new('ShaderNodeTexGradient'); grad.gradient_type = 'RADIAL'; l.new(rot.outputs[0], grad.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB'); l.new(grad.outputs['Fac'], ramp.inputs['Fac'])
    e = ramp.color_ramp.elements; e[0].color = (0, 0, 0, 1); e[1].position = 0.996; e[1].color = (0.4, 1.0, 0.65, 1)
    e.new(0.9).color = (0, 0, 0, 1); e.new(0.985).color = (0.02, 0.2, 0.08, 1)
    dist = n.new('ShaderNodeVectorMath'); dist.operation = 'LENGTH'; l.new(cmb.outputs[0], dist.inputs[0])
    pp = n.new('ShaderNodeMath'); pp.operation = 'PINGPONG'; pp.inputs[1].default_value = 0.07; l.new(dist.outputs['Value'], pp.inputs[0])
    rr = n.new('ShaderNodeMath'); rr.operation = 'LESS_THAN'; rr.inputs[1].default_value = 0.002; l.new(pp.outputs[0], rr.inputs[0])
    rc = n.new('ShaderNodeMath'); rc.operation = 'MULTIPLY'; rc.inputs[1].default_value = 0.06; l.new(rr.outputs[0], rc.inputs[0])
    add = n.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'; add.inputs['Factor'].default_value = 1
    l.new(ramp.outputs['Color'], add.inputs['A']); l.new(rc.outputs[0], add.inputs['B'])
    mask = n.new('ShaderNodeMath'); mask.operation = 'LESS_THAN'; mask.inputs[1].default_value = 0.4; l.new(dist.outputs['Value'], mask.inputs[0])
    fin = n.new('ShaderNodeMix'); fin.data_type = 'RGBA'; fin.inputs['A'].default_value = (0.004, 0.01, 0.007, 1)
    l.new(mask.outputs[0], fin.inputs['Factor']); l.new(add.outputs['Result'], fin.inputs['B'])
    em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 3.0; l.new(fin.outputs['Result'], em.inputs['Color'])
    gl = n.new('ShaderNodeBsdfPrincipled'); gl.inputs['Base Color'].default_value = (0, 0, 0, 1); gl.inputs['Roughness'].default_value = 0.1
    gl.inputs['Specular IOR Level'].default_value = 0.08
    a = n.new('ShaderNodeAddShader'); l.new(em.outputs[0], a.inputs[0]); l.new(gl.outputs[0], a.inputs[1])
    l.new(a.outputs[0], n['Material Output'].inputs['Surface'])
    return m

STATIONS = [  # screen centre, yaw (deg), title, subtitle
    ((3.4, -2.4, 1.55), -22, 'deepsight', 'side-scan sonar review'),
    ((-9.2, 23.0, 1.55), 24, 'jal-drishti', 'underwater surveillance'),
    ((8.6, 49.0, 1.55), -22, 'markettrace', 'MarketTrace'),
]
faces = []; screens = []
for i, (c, yaw, title, sub) in enumerate(STATIONS):
    face, fwd = F.panel(f'Screen{i}', c, math.radians(yaw), 1.5, 0.9, frame_mat=metal, post_to=-0.5)
    face.data.materials.append(F.screen_mat(f'Sonar{i}', f'{title}-screen.png', strength=F.SCREEN_GAIN[0]))
    lt = bpy.data.lights.new(f'Spill{i}', 'AREA'); lt.energy = 18; lt.color = (0.35, 1.0, 0.6); lt.size = 1.2
    lo = bpy.data.objects.new(f'Spill{i}', lt); sc.collection.objects.link(lo)
    lo.location = Vector(c) + fwd * 0.12; lo.rotation_euler = (math.radians(-90), 0, math.radians(yaw))
    faces.append((Vector(c), fwd)); screens.append(face)

# --- camera ---
cam, tgt = F.camera(lens=32, fstop=5.6)
def around(i, deg, dist, dz=0.05):
    c, fwd = faces[i]; v = fwd.copy(); v.rotate(Matrix.Rotation(math.radians(deg), 3, 'Z'))
    return tuple(c + v * dist + Vector((0, 0, dz)))
MON = [Vector((-3, 6, 2.6)), Vector((-6, 26, 2.4)), Vector((5, 52, 3.0))]
S = [tuple(faces[i][0].lerp(MON[i], 0.12)) for i in range(3)]  # frame the screen with its monument beside it
ST, BEATS, END = F.station_keys(around, S, 126, travel_keys=[((-1.0, 12.0, 2.4), (-6, 26, 2.4), 35), ((0.5, 38.0, 2.2), (5, 52, 3.0), 35)])
assert END + 78 == TOTAL, END
F.keys(cam, tgt, [
    (1,   (-3.0, -36.0, 0.55), (-3, 6, 3.0), 32),         # establishing: low over the water, the wreck against the sun
    (84,  (-7.5, -15.0, 1.1),  (-3, 6, 3.0), 35),
] + ST + [
    (TOTAL, (8.0, 64.0, 5.5),  (14, 160, 95), 28),        # rise and tilt to the sky: match cut to Act 2
])
F.handheld(cam, 0.8)
IDS = ['deepsight', 'jal-drishti', 'markettrace']
for b in BEATS: b['id'] = IDS[b['i']]
F.export_meta(OUT, TOTAL, {**{f'{IDS[i]}:screen': [screens[i]] for i in range(3)}, **{f'{IDS[i]}:artifact': [ARTIFACTS[i]] for i in range(3)}}, BEATS)
F.render(OUT, FR, TOTAL)
