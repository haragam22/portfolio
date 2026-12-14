# Shared helpers for the Avyakt film spike (Blender 5.3, headless).
import bpy, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, 'assets')  # Poly Haven / NASA downloads, git-ignored (film/README.md)


def setup(frames, exposure=0.0, look='AgX - Medium High Contrast', res=(1280, 720), samples=32):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try: sc.render.engine = eng; break
        except TypeError: pass
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.fps = 24
    sc.frame_start, sc.frame_end = 1, frames
    for k, v in dict(taa_render_samples=samples, use_raytracing=True, volumetric_tile_size='4', volumetric_samples=64,
                     volumetric_end=300.0, use_shadows=True, use_volumetric_shadows=True, shadow_ray_count=1, shadow_step_count=6).items():
        try: setattr(sc.eevee, k, v)
        except Exception as e: print('skip eevee', k, e)
    try: sc.eevee.ray_tracing_options.resolution_scale = '2'
    except Exception: pass
    try: sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
    except Exception: pass
    if os.environ.get('FILM_HQ') != '0':   # on by default since 2026-12-14; FILM_HQ=0 renders the old look
        hq(sc)
    vs = sc.view_settings
    vs.view_transform = 'AgX'
    try: vs.look = look
    except Exception: pass
    vs.exposure = exposure
    return sc


def _act():
    """1, 2 or 3 from the act script's name (act1_shallows.py ...); 0 if unknown."""
    import sys
    for x in sys.argv:
        b = os.path.basename(x)
        if b.startswith('act') and b.endswith('.py') and b[3:4].isdigit(): return int(b[3])
    return 0


# Bloom per act: (threshold, strength). Act III's neon and lit windows carry it most.
BLOOM = {1: (1.2, 0.18), 2: (1.0, 0.22), 3: (1.0, 0.45)}  # III at 1.0: 0.75 washed the white HORIZON screen


def hq(sc):
    """The quality pass (owner 2026-12-14, last-lap C): global illumination for contact shadows and
    bounce light, twice the samples, finer shadows, full-resolution reflections, and a compositor
    bloom. Test frames 2026-12-14: 1.2-1.5x render time; visible mainly as Act III neon glow and Act I sun glints."""
    e = sc.eevee
    for k, v in dict(taa_render_samples=64, use_fast_gi=True, fast_gi_method='GLOBAL_ILLUMINATION',
                     fast_gi_ray_count=4, fast_gi_step_count=12, shadow_ray_count=2, shadow_step_count=12,
                     shadow_resolution_scale=1.0).items():
        try: setattr(e, k, v)
        except Exception as ex: print('skip hq', k, ex)
    try:
        e.ray_tracing_options.resolution_scale = '1'; e.ray_tracing_options.use_denoise = True
    except Exception as ex: print('skip hq rt', ex)
    thr, strength = BLOOM.get(_act(), (1.0, 0.2))
    ng = bpy.data.node_groups.new('HQ', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = ng.nodes.new('CompositorNodeRLayers')
    g = ng.nodes.new('CompositorNodeGlare')
    g.inputs['Type'].default_value = 'Bloom'; g.inputs['Quality'].default_value = 'High'
    g.inputs['Threshold'].default_value = thr; g.inputs['Strength'].default_value = strength
    g.inputs['Size'].default_value = 0.6
    out = ng.nodes.new('NodeGroupOutput')
    ng.links.new(rl.outputs['Image'], g.inputs['Image']); ng.links.new(g.outputs['Image'], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    print('HQ on: act', _act(), 'bloom', thr, strength, flush=True)


def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links


def principled(name, color, rough=0.5, metal=0.0, **kw):
    m, n, l = mat(name); b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m


def emissive(name, color, strength):
    m, n, l = mat(name); n.remove(n['Principled BSDF'])
    e = n.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = strength
    l.new(e.outputs[0], n['Material Output'].inputs['Surface'])
    return m


SCREEN_GAIN = (1.0, 1.0, 1.0)  # emission per act (I, II, III); tuned on test frames
SCREENS = os.path.join(ASSETS, 'screens')  # real captures of each project, cropped per act (docs/last-lap.md A)


def screen_mat(name, shot, strength=1.0, tint=(1.0, 1.0, 1.0), scan=0.0, lines=240):
    """A display showing a real capture: the image as emission (tinted, optional scanlines) under a
    thin glossy glass, so it reads as a lit screen, not a sticker. `shot` is a file in SCREENS."""
    m, n, l = mat(name); n.remove(n['Principled BSDF'])
    tex = n.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(os.path.join(SCREENS, shot))
    tex.interpolation = 'Cubic'; tex.extension = 'EXTEND'
    col = tex.outputs['Color']
    if tint != (1.0, 1.0, 1.0):
        mt = n.new('ShaderNodeMix'); mt.data_type = 'RGBA'; mt.blend_type = 'MULTIPLY'; mt.inputs['Factor'].default_value = 1.0
        mt.inputs['B'].default_value = (*tint, 1); l.new(col, mt.inputs['A']); col = mt.outputs['Result']
    if scan:
        uv = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(uv.outputs['UV'], sep.inputs[0])
        mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = lines * math.pi
        l.new(sep.outputs['Y'], mul.inputs[0])
        sn = n.new('ShaderNodeMath'); sn.operation = 'SINE'; l.new(mul.outputs[0], sn.inputs[0])
        mad = n.new('ShaderNodeMath'); mad.operation = 'MULTIPLY_ADD'; mad.inputs[1].default_value = scan / 2; mad.inputs[2].default_value = 1 - scan / 2
        l.new(sn.outputs[0], mad.inputs[0])
        ms = n.new('ShaderNodeMix'); ms.data_type = 'RGBA'; ms.blend_type = 'MULTIPLY'; ms.inputs['Factor'].default_value = 1.0
        l.new(col, ms.inputs['A']); cmb = n.new('ShaderNodeCombineColor')
        for c in ('Red', 'Green', 'Blue'): l.new(mad.outputs[0], cmb.inputs[c])
        l.new(cmb.outputs[0], ms.inputs['B']); col = ms.outputs['Result']
    em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = strength; l.new(col, em.inputs['Color'])
    gl = n.new('ShaderNodeBsdfPrincipled'); gl.inputs['Base Color'].default_value = (0, 0, 0, 1); gl.inputs['Roughness'].default_value = 0.12
    gl.inputs['Specular IOR Level'].default_value = 0.06
    a = n.new('ShaderNodeAddShader'); l.new(em.outputs[0], a.inputs[0]); l.new(gl.outputs[0], a.inputs[1])
    l.new(a.outputs[0], n['Material Output'].inputs['Surface'])
    return m


def hdri_world(file, rot_z, strength=1.0, background=True):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = n['Background']
    env = n.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(ASSETS, file))
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = rot_z
    l.new(tc.outputs['Generated'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], env.inputs['Vector'])
    l.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = strength
    return w


def sun(energy, color, elev_deg, travel_az_deg, angle_deg=0.6):
    """travel_az: compass direction the light travels toward (deg, 0 = +X, 90 = +Y)."""
    d = bpy.data.lights.new('Sun', 'SUN'); d.energy = energy; d.color = color; d.angle = math.radians(angle_deg)
    o = bpy.data.objects.new('Sun', d); bpy.context.scene.collection.objects.link(o)
    # light points along local -Z; tilt it down by elev, then yaw so it travels toward travel_az
    o.rotation_euler = (math.radians(90 - elev_deg), 0, math.radians(travel_az_deg - 90))
    return o


def import_gltf(id, size, loc, rot_z=0.0, fit='z', zs=1.0):
    sc = bpy.context.scene
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, id, id + '.gltf'))
    objs = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(id, None); sc.collection.objects.link(root)
    for o in objs:
        if o.parent is None: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ext = (hi.z - lo.z) if fit == 'z' else max(hi.x - lo.x, hi.y - lo.y)
    s = size / max(ext, 1e-6)
    root.scale = (s, s, s * zs)
    c = (lo + hi) / 2
    # rotate about the model's own centre: offset after rotation
    off = Vector((-c.x * s, -c.y * s, 0)); off.rotate(__import__('mathutils').Euler((0, 0, rot_z)))
    root.rotation_euler[2] = rot_z
    root.location = (loc[0] + off.x, loc[1] + off.y, loc[2] - lo.z * s * zs)
    return root


def text(body, size, parent, x, y, color=(0.9, 0.95, 0.9), strength=1.0, align='LEFT', font=None):
    bpy.ops.object.text_add(location=(0, 0, 0))
    t = bpy.context.object; t.data.body = body; t.data.size = size
    t.data.align_x = align; t.data.align_y = 'CENTER'
    if font: t.data.font = font
    t.data.materials.append(emissive('T' + body[:6], color, strength))
    t.parent = parent; t.matrix_parent_inverse.identity()
    sx = parent.scale
    t.location = (x, y, 0.003); t.scale = (1 / sx[0], 1 / sx[1], 1)
    return t


def panel(name, center, yaw, w, h, depth=0.05, frame_mat=None, post_to=None):
    """A thin display: bevelled bezel + a face plane (local x across, y up, faces -Y rotated by yaw).
    Returns the face object (UV/Object coords centred)."""
    cx, cy, cz = center
    fwd = Vector((math.sin(yaw), -math.cos(yaw), 0))
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx - fwd.x * depth / 2, cy - fwd.y * depth / 2, cz), rotation=(0, 0, yaw))  # bezel sits behind the face
    bz = bpy.context.object; bz.name = name + '_bezel'; bz.scale = (w + 0.06, depth, h + 0.06)
    b = bz.modifiers.new('B', 'BEVEL'); b.width = 0.012; b.segments = 3
    if frame_mat: bz.data.materials.append(frame_mat)
    if post_to is not None:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=cz - h / 2 - post_to, location=(cx - fwd.x * depth, cy - fwd.y * depth, (cz - h / 2 + post_to) / 2))
        if frame_mat: bpy.context.object.data.materials.append(frame_mat)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx + fwd.x * 0.002, cy + fwd.y * 0.002, cz), rotation=(math.radians(90), 0, yaw))
    f = bpy.context.object; f.name = name; f.scale = (w, h, 1)
    return f, fwd


def camera(lens=35, fstop=4.0):
    sc = bpy.context.scene
    d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', d); sc.collection.objects.link(cam); sc.camera = cam
    d.sensor_width = 36; d.clip_end = 3000; d.lens = lens
    tgt = bpy.data.objects.new('Target', None); sc.collection.objects.link(tgt)
    c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    d.dof.use_dof = True; d.dof.focus_object = tgt; d.dof.aperture_fstop = fstop
    return cam, tgt


def keys(cam, tgt, ks):
    for f, p, t, fl in ks:
        cam.location = p; cam.keyframe_insert('location', frame=f)
        tgt.location = t; tgt.keyframe_insert('location', frame=f)
        cam.data.lens = fl; cam.data.keyframe_insert('lens', frame=f)


def handheld(cam, amp=1.0):
    for i, (a, sp) in enumerate(((0.022, 0.9), (0.016, 1.3), (0.012, 0.7))):
        dr = cam.driver_add('delta_location', i).driver
        dr.expression = f'{a * amp}*(sin(frame*{sp}*0.11)+0.5*sin(frame*{sp}*0.29+{i}))'


def render(out, frames_arg, total):
    if frames_arg == 'meta': return               # meta.json only (export_meta already ran); no frames
    sc = bpy.context.scene
    os.makedirs(out, exist_ok=True)
    sc.render.image_settings.file_format = 'PNG'
    frames = range(1, total + 1) if frames_arg == 'all' else [int(x) for x in frames_arg.split(',')]
    for f in frames:
        p = os.path.join(out, f'f{f:04d}.png')
        if frames_arg == 'all' and os.path.exists(p): continue
        sc.frame_set(f); sc.render.filepath = p
        import time; t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print('rendered', f, f'{time.time()-t0:.1f}s', flush=True)


def _mesh_corners(obj):
    objs = [obj] + list(obj.children_recursive)
    return [o.matrix_world @ Vector(c) for o in objs if o.type in ('MESH', 'FONT') for c in o.bound_box]


def export_meta(out, total, items, beats, step=1):
    """Write <out>/meta.json: per-station beats (frames) and, every `step` frames, the 2D box
    (0..1, y down, full 16:9 frame) of each clickable item, so the scroll page can place hotspots
    and time captions to the actual camera holds. items: {id: [objects]}; beats: [{id, pass, focus}].
    For ':screen' items the first object is the face plane: its four projected corners go in `quads`
    (x0,y0,..x3,y3 per frame) so the page can outline the screen itself, not its tilted bounding box."""
    import json
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene; cam = sc.camera
    os.makedirs(out, exist_ok=True)
    muted = [m for o in sc.objects for m in o.modifiers if m.type == 'OCEAN' and m.show_viewport]
    for m in muted: m.show_viewport = False          # camera motion does not need the sea
    bpy.context.view_layer.update()
    pts = {k: [p for o in objs for p in _mesh_corners(o)] for k, objs in items.items()}
    boxes = {k: [] for k in items}
    corners = {k: [objs[0].matrix_world @ v.co for v in objs[0].data.vertices] for k, objs in items.items() if k.endswith(':screen')}
    quads = {k: [] for k in corners}
    for f in range(1, total + 1, step):
        sc.frame_set(f)
        for k, ps in corners.items():
            v = [world_to_camera_view(sc, cam, p) for p in ps]
            if len(v) == 4 and all(q.z > 0.05 for q in v):
                v = [v[0], v[1], v[3], v[2]]     # plane vertex order is a Z; make it a loop
                quads[k].append([f] + [round(c, 4) for q in v for c in (q.x, 1 - q.y)])
        for k, ps in pts.items():
            v = [world_to_camera_view(sc, cam, p) for p in ps]
            v = [q for q in v if q.z > 0.05]
            if not v: continue
            x0, x1 = max(0, min(q.x for q in v)), min(1, max(q.x for q in v))
            y0, y1 = max(0, 1 - max(q.y for q in v)), min(1, 1 - min(q.y for q in v))
            if x1 - x0 > 0.01 and y1 - y0 > 0.01:
                boxes[k].append([f, round(x0, 4), round(y0, 4), round(x1, 4), round(y1, 4)])
    for m in muted: m.show_viewport = True
    json.dump({'total': total, 'fps': 24, 'beats': beats, 'boxes': boxes, 'quads': quads}, open(os.path.join(out, 'meta.json'), 'w'))
    print('meta', {k: len(v) for k, v in boxes.items()}, flush=True)


def station_keys(around, S, start, n=3, pass_len=60, ease=18, focus_len=36, travel=84,
                 pass_deg=30, pass_d=(5.2, 4.8), lens=40, focus_d=2.9, focus_lens=45, focus_dz=0.0, travel_keys=None):
    """Camera keys for n stations: a passing arc, then a slow, near-frontal focus on the screen.
    Returns (keys, beats, end_frame). travel_keys[i] = (pos, target, lens) between station i and i+1."""
    ks, beats, f = [], [], start
    for i in range(n):
        s = 1 if i % 2 == 0 else -1
        ks += [(f, around(i, -s * pass_deg, pass_d[0]), S[i], lens),
               (f + pass_len, around(i, s * 14, pass_d[1]), S[i], lens)]
        a = f + pass_len + ease
        ks += [(a, around(i, s * 6, focus_d * 1.04, focus_dz), around(i, 0, 0, 0.0), focus_lens),
               (a + focus_len, around(i, -s * 3, focus_d * 0.94, focus_dz), around(i, 0, 0, 0.0), focus_lens)]
        beats.append({'i': i, 'pass': [f, f + pass_len], 'focus': [a, a + focus_len]})
        f = a + focus_len
        if i < n - 1:
            if travel_keys: ks.append((f + travel // 2,) + tuple(travel_keys[i]))
            f += travel
    return ks, beats, f
