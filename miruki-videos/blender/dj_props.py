"""Requisiten für die Miruki-Folge "DJ-Nacht", gerendert mit Blender (bpy) im flachen 2D-Look.
Alle Materialien sind reine Emission mit harten Farbstufen, Konturen per umgestülpter Hülle.
Aufruf: python dj_props.py <ball|case|deck> <zielordner> [teil/anzahl]
"""
import math, os, sys, random
import bpy
from mathutils import Vector, Matrix

kind, out = sys.argv[1], sys.argv[2]
part = [int(x) for x in sys.argv[3].split('/')] if len(sys.argv) > 3 else None  # z. B. 1/4 = jedes vierte Bild ab 1
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = 12
S.cycles.use_denoising = False
S.cycles.max_bounces = 0
S.cycles.transparent_max_bounces = 8
S.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
S.render.film_transparent = True
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'Standard'
S.render.use_persistent_data = True
S.render.fps = 30
if part:
    S.render.threads_mode = 'FIXED'; S.render.threads = 1
S.world = bpy.data.worlds.new('w')


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


LIGHT = Vector((-.55, -.6, .75)).normalized()
_m = {}


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = 'CONSTANT'
    e = r.color_ramp.elements
    while len(e) > 1:
        e.remove(e[0])
    e[0].position = stops[0][0]; e[0].color = lin(stops[0][1])
    for p, c in stops[1:]:
        q = e.new(p); q.color = lin(c)
    nt.links.new(fac, r.inputs[0])
    return r.outputs[0]


def base(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(em.outputs[0], o.inputs[0])
    return m, nt, em, o


def toon(dark, mid, light, shine='#ffffff', spec=.93, lo=.38, hi=.8):
    """drei harte Stufen plus Glanzfleck aus der Spiegelrichtung"""
    key = (dark, mid, light, shine, spec, lo, hi)
    if key in _m:
        return _m[key]
    m, nt, em, _ = base('toon')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
    d.inputs[1].default_value = LIGHT
    nt.links.new(geo.outputs['Normal'], d.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1
    nt.links.new(d.outputs['Value'], mr.inputs[0])
    col = ramp(nt, mr.outputs[0], [(0, dark), (lo, mid), (hi, light)])
    if shine:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        d2 = nt.nodes.new('ShaderNodeVectorMath'); d2.operation = 'DOT_PRODUCT'
        d2.inputs[1].default_value = LIGHT
        nt.links.new(tc.outputs['Reflection'], d2.inputs[0])
        gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = spec
        nt.links.new(d2.outputs['Value'], gt.inputs[0])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        nt.links.new(gt.outputs[0], mx.inputs['Factor'])
        cols = [i for i in mx.inputs if i.type == 'RGBA']
        nt.links.new(col, cols[0]); cols[1].default_value = lin(shine)
        col = [o for o in mx.outputs if o.type == 'RGBA'][0]
    nt.links.new(col, em.inputs[0])
    _m[key] = m
    return m


def flat(c):
    if c in _m:
        return _m[c]
    m, nt, em, _ = base('flat')
    em.inputs[0].default_value = lin(c)
    _m[c] = m
    return m


def outline_mat(c='#2a0a1c'):
    k = 'o' + c
    if k in _m:
        return _m[k]
    m, nt, em, o = base('outline')
    em.inputs[0].default_value = lin(c)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    # Hülle hat umgedrehte Normalen: nur die abgewandten Seiten bleiben als Kontur sichtbar
    nt.links.new(geo.outputs['Backfacing'], mx.inputs[0])
    nt.links.new(em.outputs[0], mx.inputs[1])
    nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs[0])
    _m[k] = m
    return m


def finish(ob, mat, ol=.012, smooth=True, bevel=0, seg=6, olc='#2a0a1c'):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'
        w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    if ol:
        ob.data.materials.append(outline_mat(olc))
        s = ob.modifiers.new('s', 'SOLIDIFY'); s.thickness = ol; s.offset = 1; s.use_flip_normals = True
        s.material_offset = 1; s.use_rim = False
    return ob


def mesh(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob)
    return ob


def cyl(r, h, loc, mat, ol=.012, seg=96, bevel=.0, r2=None, **k):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc)
    return finish(bpy.context.object, mat, ol, bevel=bevel, smooth=bevel > 0, seg=3, **k)


def box(size, loc, mat, bevel=.03, ol=.012, seg=4, **k):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
    return finish(o, mat, ol, bevel=bevel, seg=seg, **k)


def ball(r, loc, mat, ol=.01, seg=32, **k):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    return finish(bpy.context.object, mat, ol, **k)


def poly(name, pts, depth, mat, ol=.01, bevel=.0, **k):
    """Fläche in der XZ-Ebene, nach vorn (-Y) extrudiert"""
    n = len(pts)
    v = [(x, 0, z) for x, z in pts] + [(x, -depth, z) for x, z in pts]
    f = [tuple(range(n - 1, -1, -1))[::-1], tuple(range(n, 2 * n))[::-1]] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    ob = mesh(name, v, f)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    return finish(ob, mat, ol, bevel=bevel, seg=3, smooth=bevel > 0, **k)


def heart_pts(s, n=48):
    r = []
    for i in range(n):
        t = i / n * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        r.append((x / 17 * s, (z + 2) / 17 * s))
    return r


def heart(s, depth, mat, rim=0, loc=(0, 0, 0), parent=None):
    """Herz mit sauberer Kerbe: Kontur ist eine größere dunkle Herzplatte dahinter"""
    e = empty(loc, parent)
    if rim:
        r = poly('rim', heart_pts(s + rim), depth * .5, flat('#2a0a1c'), ol=0); r.parent = e; r.location = (0, 0, -rim * .12)
    h = poly('heart', heart_pts(s), depth, mat, ol=0); h.parent = e
    return e


def star_pts(s, k=.48, n=5):
    return [((s if i % 2 == 0 else s * k) * math.sin(i / n * math.pi), (s if i % 2 == 0 else s * k) * math.cos(i / n * math.pi)) for i in range(2 * n)]


def camera(loc, target, lens=50, ortho=None):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    c.lens = lens
    if ortho:
        c.type = 'ORTHO'; c.ortho_scale = ortho
    S.camera = o
    return o


def empty(loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new('e', None); e.location = loc; S.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e


def attach(ob, parent):
    ob.parent = parent
    return ob


PINK = ('#c4126f', '#ff4fa6', '#ff8cc6')
WHITE = ('#b9a8cf', '#efe6f7', '#ffffff')
BLACK = ('#07040c', '#1b1424', '#3a2c50')
SILVER = ('#6d6a94', '#b9bcd8', '#eef0ff')
GOLD = ('#9a5a0c', '#efb23a', '#ffe08a')


def record(r, z, parent, label=PINK):
    """Schallplatte: Rillen als flache Ringe, Lichtkeile stehen still, Label dreht mit"""
    disc = cyl(r, .03, (0, 0, z), flat('#120c19'), ol=.014)
    attach(disc, parent)
    for i in range(7):
        rr = r * (.94 - i * .075)
        bpy.ops.mesh.primitive_torus_add(major_radius=rr, minor_radius=.0035, major_segments=96, minor_segments=5, location=(0, 0, z + .016))
        attach(finish(bpy.context.object, flat('#3a2d4c'), 0), parent)
    attach(cyl(r * .36, .012, (0, 0, z + .02), flat(label[1]), ol=0), parent)
    attach(cyl(r * .3, .006, (0, 0, z + .027), flat('#ffd0e8'), ol=0), parent)
    for a in range(0, 360, 90):
        h = poly('h', heart_pts(r * .075), .003, flat(label[0]), ol=0)
        h.rotation_euler = (-math.pi / 2, 0, 0)
        e = empty((0, 0, z + .032), parent); h.parent = e; h.location = (0, r * .21, 0); e.rotation_euler = (0, 0, math.radians(a))
    attach(cyl(r * .03, .06, (0, 0, z + .05), flat('#ffffff'), ol=.006, seg=24), parent)


def sheen(r, z, parent, angs=(35, 215), w=16, col='#5d4a7c', r0=.4):
    """feststehende Lichtkeile auf der Platte"""
    for a in angs:
        for dw, c, dz in ((w, col, 0), (w * .45, '#cdbdea', .002)):
            n = 10
            v = []
            for i in range(n + 1):
                t = math.radians(a - dw / 2 + dw * i / n)
                v.append((r * r0 * math.cos(t), r * r0 * math.sin(t), 0)); v.append((r * .965 * math.cos(t), r * .965 * math.sin(t), 0))
            f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
            o = mesh('sheen', v, f); finish(o, flat(c), 0, smooth=False); o.location = (0, 0, z + .022 + dz); o.parent = parent


def render(frames, update):
    os.makedirs(out, exist_ok=True)
    for f in (range(part[0], frames, part[1]) if part else range(frames)):
        update(f)
        S.render.filepath = os.path.join(out, f'{f:03d}.png')
        bpy.ops.render.render(write_still=True)


BEAT = 15
def ease(x):
    x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def back(x, k=1.9):
    x = max(0, min(1, x)) - 1; return 1 + (k + 1) * x ** 3 + k * x * x

# ------------------------------------------------------------------ Discokugel
if kind == 'ball':
    S.render.resolution_x = S.render.resolution_y = 760
    LOOP = 105
    m, nt, em, _ = base('mirror')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.6; no.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Reflection'], no.inputs['Vector'])
    ge = nt.nodes.new('ShaderNodeNewGeometry')
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .22
    nt.links.new(ge.outputs['Random Per Island'], ad.inputs[0]); nt.links.new(no.outputs[0], ad.inputs[2])
    nt.links.new(ramp(nt, ad.outputs[0], [(0, '#1d1233'), (.42, '#4a3a78'), (.5, '#8b83bd'), (.57, '#c3c1e2'), (.64, '#f1efff'), (.71, '#ff9fd2'), (.76, '#ffffff')]), em.inputs[0])
    piv = empty()
    core = ball(.985, (0, 0, 0), flat('#160b26'), ol=.03, seg=64); core.parent = piv
    v, f = [], []
    rows = 21
    for i in range(rows):
        t0, t1 = math.pi * i / rows, math.pi * (i + 1) / rows
        n = max(5, round(2 * rows * math.sin((t0 + t1) / 2)))
        for j in range(n):
            p0, p1 = 2 * math.pi * j / n, 2 * math.pi * (j + 1) / n
            c = [Vector((math.sin(t) * math.cos(p), math.sin(t) * math.sin(p), math.cos(t))) for t, p in ((t0, p0), (t1, p0), (t1, p1), (t0, p1))]
            ce = sum(c, Vector()) / 4
            k = len(v)
            v += [ce + (q - ce) * .86 for q in c]
            f.append((k, k + 1, k + 2, k + 3))
    ob = mesh('facets', v, f); finish(ob, m, 0, smooth=False); ob.parent = piv
    cyl(.13, .16, (0, 0, 1.05), toon(*SILVER), ol=.02)
    camera((0, -8, -1.2), (0, 0, .03), ortho=2.3)

    def upd(fr):
        piv.rotation_euler = (0, 0, 2 * math.pi * fr / LOOP * .5)
    render(LOOP, upd)

# ------------------------------------------------------------------ Kopfhörer-Case auf dem Plattenteller
if kind == 'case':
    S.render.resolution_x, S.render.resolution_y = 1080, 1920
    N = 45
    turn = empty((0, 0, 0)); record(2.05, 0, turn); fixed = empty(); sheen(2.05, 0, fixed, angs=(20, 160, 262), w=20)
    rig = empty((0, 0, 0)); rig.rotation_euler = (0, 0, math.radians(-14))
    W, D, H1, H2 = 1.75, .82, .98, .56
    shell = toon(*PINK, spec=.965)
    lower = box((W, D, H1), (0, 0, H1 / 2 + .1), shell, bevel=.3, seg=10, ol=.022); lower.parent = rig
    inner = box((W * .84, D * .72, .1), (0, 0, H1 + .075), flat('#8d0d52'), bevel=.04, ol=0); inner.parent = rig
    hinge = empty((0, D * .42, H1 + .11), rig)
    lid = box((W, D, H2), (0, -D * .42, H2 / 2 + .015), shell, bevel=.25, seg=10, ol=.022); lid.parent = hinge
    lin_ = box((W * .84, D * .7, .05), (0, -D * .42, .0), flat('#ffd0e8'), bevel=.02, ol=0); lin_.parent = hinge
    random.seed(4)
    # Strass-Herz vorn
    y0 = -D / 2 - .005
    heart(.36, .05, flat('#ffffff'), .028, (-.02, y0 + .01, .6), rig)
    heart(.25, .02, flat('#ff4fa6'), 0, (-.02, y0 - .045, .6), rig)
    crystals = []
    hp = heart_pts(.44, 22)
    for i, (x, z) in enumerate(hp):
        c = ball(.036, (x - .02, y0 - .012, z + .6), toon('#d58ab8', '#ffffff', '#ffffff', spec=2), ol=.01, seg=12); c.parent = rig; crystals.append(c)
    # Sticker-Sterne und Strass auf dem Deckel
    for x, z, s, c in ((-.5, .27, .12, GOLD), (.48, .31, .1, GOLD)):
        o = poly('st', star_pts(s), .03, toon(*c, spec=2), ol=.012); o.location = (x, -D * .42 - D / 2 + .012, z); o.parent = hinge
    for i in range(9):
        c = ball(.034, (-.28 + i * .07, -D * .42 - D / 2 + .004, .27 + .045 * math.cos((i - 4) * .6)), toon('#d58ab8', '#ffffff', '#ffffff', spec=2), ol=.009, seg=12); c.parent = hinge
    # Ohrstöpsel, springen beim Öffnen hoch
    buds = []
    for sx in (-1, 1):
        b = empty((sx * .36, 0, H1 - .1), rig)
        s1 = cyl(.085, .56, (0, 0, .0), toon(*WHITE), ol=.018, seg=32); s1.parent = b
        h1 = ball(.225, (0, 0, .36), toon(*WHITE, spec=.95), ol=.018); h1.scale = (1, .85, 1); h1.parent = b
        tip = ball(.125, (sx * .17, -.04, .42), toon(*PINK), ol=.014); tip.parent = b
        heart(.1, .02, flat('#ff4fa6'), .016, (-sx * .03, -.2, .37), b)
        buds.append(b)
    # Anhängerkette an der Seite
    ring = empty((W / 2 + .02, -.1, .86), rig)
    bpy.ops.mesh.primitive_torus_add(major_radius=.09, minor_radius=.022, location=(.06, 0, 0), rotation=(math.pi / 2, 0, 0))
    o = finish(bpy.context.object, toon(*GOLD), .01); o.parent = ring
    pend = empty((.12, 0, -.06), ring)
    cols = [WHITE, PINK, GOLD, ('#7a52c4', '#b48cf0', '#dcc8ff')]
    links = []
    par = pend
    for i, c in enumerate(cols):
        e = empty((0, 0, -.0 if i == 0 else -.125), par)
        b = ball(.066 if i % 2 == 0 else .056, (0, 0, -.06), toon(*c, spec=.9), ol=.012, seg=24); b.parent = e
        links.append(e); par = e
    e = empty((0, 0, -.13), par); links.append(e)
    # hängt über den Plattenrand hinaus nach vorn rechts
    st = poly('star', star_pts(.2), .08, toon(*GOLD, spec=.9), ol=.016, bevel=.015); st.location = (0, .04, -.19); st.parent = e
    camera((0, -9.5, 4.1), (.16, 0, .8), lens=71)
    ring.location.z = 1.06

    def upd(fr):
        t = fr / BEAT
        turn.rotation_euler = (0, 0, -t * 1.9)
        drop = back(fr / 9)
        rig.location = (0, 0, (1 - drop) * 3.2)
        rig.rotation_euler = (0, 0, math.radians(-16 + 5 * math.sin(t * math.pi * .8)))
        sq = 1 - .1 * math.exp(-max(0, fr - 6) / 3) * (fr >= 6) * math.cos((fr - 6) * .9)
        rig.scale = (2 - sq, 2 - sq, sq)
        op = back((fr - 13) / 9, 2.2) if fr > 13 else 0
        hinge.rotation_euler = (math.radians(-104 * op), 0, 0)
        for k, b in enumerate(buds):
            u = back((fr - 15 - k * 3) / 10, 2.4) if fr > 15 + k * 3 else 0
            b.location.z = H1 - .28 + u * .56 + .04 * math.sin(t * math.pi * 2 + k) * u
            b.rotation_euler = (0, math.radians((-1 if k == 0 else 1) * 9 * u), math.radians((8 if k else -8) * math.sin(t * math.pi)))
        for i, l in enumerate(links):
            a = 15 * math.sin(t * math.pi * 1.0 * 2 - i * .45) * math.exp(-fr / 60) * (.35 + i * .12)
            l.rotation_euler = (0, math.radians(a - (9 if i == 0 else 0)), 0)
    render(N, upd)

# ------------------------------------------------------------------ DJ-Pult
if kind == 'deck':
    S.render.resolution_x, S.render.resolution_y = 1080, 900
    N = 105
    # Pult mit glänzender Front
    box((7.4, 2.6, .24), (0, 0, -.14), toon(*BLACK, shine=None), bevel=.05, ol=.02)
    box((7.4, .16, 2.4), (0, -1.28, -1.45), toon('#0d0714', '#1b1026', '#33204a', shine=None), bevel=.03, ol=.02)
    discs = []
    for sx in (-1, 1):
        x = sx * 1.72
        box((2.05, 1.9, .16), (x, .02, .07), toon(*SILVER, shine=None), bevel=.06, ol=.02)
        cyl(.88, .07, (x - .1, .05, .18), toon(*SILVER, shine=None), ol=.016)
        for i in range(44):
            a = i / 44 * 2 * math.pi
            ball(.016, (x - .1 + .885 * math.cos(a), .05 + .885 * math.sin(a), .19), flat('#5d5a86'), ol=0, seg=8)
        d = empty((x - .1, .05, 0)); record(.82, .235, d, PINK if sx < 0 else GOLD); discs.append(d)
        fx = empty((x - .1, .05, 0)); sheen(.82, .235, fx, angs=(60, 235), w=22)
        # Tonarm
        cyl(.12, .16, (x + .84, .66, .22), toon(*BLACK), ol=.014, seg=32)
        cyl(.07, .12, (x + .84, .66, .34), toon(*PINK), ol=.012, seg=32)
        p0, p1 = Vector((x + .84, .66, .38)), Vector((x + .4, -.34, .3))
        mid = (p0 + p1) / 2; dv = p1 - p0
        bpy.ops.mesh.primitive_cylinder_add(radius=.024, depth=dv.length, location=mid, rotation=dv.to_track_quat('Z', 'Y').to_euler())
        finish(bpy.context.object, toon(*WHITE), .012)
        b = box((.11, .2, .07), p1, toon(*PINK), bevel=.02, ol=.012); b.rotation_euler = (0, 0, -.42)
        # Start-Knopf und Pitch-Regler
        cyl(.09, .06, (x - .88, -.76, .18), toon(*PINK), ol=.012, seg=32)
        box((.07, .55, .03), (x + .88, -.42, .16), flat('#2a2140'), bevel=.01, ol=.008)
        box((.14, .07, .07), (x + .88, -.5, .2), toon(*WHITE), bevel=.015, ol=.01)
    # Mixer
    box((1.2, 1.9, .24), (0, .02, .1), toon(*BLACK, shine=None), bevel=.05, ol=.02)
    knobs = []
    for i in range(3):
        for j in range(3):
            c = (PINK, WHITE, GOLD)[(i + j) % 3]
            cyl(.085, .1, (-.36 + i * .36, .72 - j * .27, .27), toon(*c), ol=.012, seg=32)
    leds = []
    for sx in (-1, 1):
        for j in range(7):
            o = box((.1, .075, .02), (sx * .1, -.14 - j * .098, .235), flat('#ff4fa6'), bevel=.005, ol=0); leds.append((o, j, sx))
    for sx in (-1, 1):
        box((.05, .6, .02), (sx * .38, -.42, .23), flat('#4a3b63'), bevel=.005, ol=0)
    faders = [box((.17, .09, .09), (sx * .38, -.4, .27), toon(*WHITE), bevel=.02, ol=.012) for sx in (-1, 1)]
    box((.6, .05, .02), (0, -.86, .23), flat('#4a3b63'), bevel=.005, ol=0)
    cross = box((.1, .15, .09), (0, -.86, .27), toon(*PINK), bevel=.02, ol=.012)
    # Strass-Herz und Sternenreihe an der Pultfront
    h = heart(.62, .06, flat('#ff4fa6'), .04, (0, -1.36, -1.3))
    h2 = heart(.42, .03, flat('#ffb1d6'), 0, (0, -1.43, -1.3))
    bulbs = []
    for i, (x, z) in enumerate(heart_pts(.82, 28)):
        bulbs.append((ball(.045, (x, -1.4, z - 1.3), flat('#ffffff'), ol=.014, seg=12), i))
    for sx in (-1, 1):
        for i in range(4):
            for j in range(3):
                bulbs.append((ball(.07, (sx * (1.25 + i * .5 + (j % 2) * .25), -1.4, -.72 - j * .46), flat('#ffffff'), ol=.012, seg=14), i + j * 3 + (9 if sx > 0 else 0)))
    camera((0, -9.2, 6.6), (0, -.2, -.52), lens=63)
    on = ['#ff4fa6', '#ffe08a', '#ffffff']

    def upd(fr):
        t = fr / BEAT
        # linke Platte wird im Takt gescratcht (gleiche Formel wie Mikas Hand)
        discs[0].rotation_euler = (0, 0, -.55 * math.sin(t * math.pi * 2) - t * .25)
        discs[1].rotation_euler = (0, 0, -t * 1.75)
        lvl = 3 + 4 * math.exp(-(t % 1) * 2.6)
        for o, j, sx in leds:
            lit = (6 - j) < lvl + (.6 if sx > 0 else 0)
            o.data.materials[0] = flat(('#ff2f6e' if j < 2 else '#ffd24a' if j < 4 else '#62f0c4') if lit else '#2a2140')
        cross.location.x = .22 * math.sin(t * math.pi)
        faders[0].location.y = -.4 + .16 * math.sin(t * math.pi * .5)
        faders[1].location.y = -.4 - .16 * math.sin(t * math.pi * .5)
        for b, i in bulbs:
            b.data.materials[0] = flat(on[(i + int(t * 2)) % 3])
        p = 1 + .1 * math.exp(-(t % 1) * 5)
        h.scale = h2.scale = (p, 1, p)
    render(N, upd)
