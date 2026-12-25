# 廚房、臥室、陽台的產生器：從客廳拿牆、門、窗，其他家具在這裡堆出來，存成 assets/rooms/*.blend
# blender -b assets/room.blend -P tools/make_rooms.py -- 廚房 <貼圖資料夾> <輸出.blend>
# 只有要整間重做才需要跑；平常直接用 Blender 打開 assets/rooms/ 裡的檔案改就好
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix
which, TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:3]; random.seed(9)
KEEP = {'廚房': ['房間外殼', '窗戶', '窗外', '門', '吊燈', '時鐘', '櫻桃碗', '椅子'], '臥室': ['房間外殼', '窗戶', '窗外', '窗簾', '門', '吊燈', '落地燈', '掛畫小'], '陽台': ['房間外殼', '門', '落地燈']}[which]
col = bpy.data.collections['客廳']
for o in list(bpy.data.objects):
    r = o
    while r.parent: r = r.parent
    if r.name not in KEEP and r.type not in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
bpy.context.view_layer.update()
def root(name, x=0, y=0, z=0, rot=0):
    e = bpy.data.objects.new(name, None); col.objects.link(e); e.location = (x, y, z); e.rotation_euler[2] = rot; return e
def srgb(h): return [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]
MATS = {}
def mat(name, color='#ffffff', rough=.6, metal=0, glow=0, tex=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*srgb(color), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if glow: b.inputs['Emission Color'].default_value = (*srgb(color), 1); b.inputs['Emission Strength'].default_value = glow
        if tex: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{tex}'); m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    MATS[name] = m; return m
def finish(bm, m, parent, loc, rot=(0, 0, 0), uv=1.0, long=None):
    me = bpy.data.meshes.new(parent.name); L = bm.loops.layers.uv.new('UVMap'); bm.normal_update()
    for f in bm.faces:
        n = [abs(v) for v in f.normal]; k = n.index(max(n)); a, b = [(1, 2), (0, 2), (0, 1)][k]
        if long is not None and b == long: a, b = b, a
        for l in f.loops: l[L].uv = (l.vert.co[a] * uv, l.vert.co[b] * uv)
        f.smooth = True
    bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=.7); me.materials.append(m)
    o = bpy.data.objects.new(parent.name + '_件', me); col.objects.link(o); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o
def box(p, m, w, d, h, x=0, y=0, z=0, r=.008, rot=(0, 0, 0), uv=1.0): # z 是底部
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); r = min(r, w * .45, d * .45, h * .45)
    if r > .001: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=2, profile=.6, affect='EDGES')
    return finish(bm, m, p, (x, y, z + h / 2), rot, uv, max(range(3), key=lambda i: (w, d, h)[i]))
def turn(p, m, prof, x=0, y=0, z=0, seg=28, rot=(0, 0, 0)): # 車出來的形狀：[(半徑, 高)]
    bm = bmesh.new(); rings = []
    for r, h in prof: rings.append([bm.verts.new((r * math.cos(i / seg * 2 * math.pi), r * math.sin(i / seg * 2 * math.pi), h)) for i in range(seg)] if r > 1e-5 else [bm.verts.new((0, 0, h))])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(bm, m, p, (x, y, z), rot)
def cyl(p, m, r, h, x=0, y=0, z=0, r2=None, seg=24, rot=(0, 0, 0)): r2 = r if r2 is None else r2; e = min(.006, r * .3, r2 * .3 + .001, h * .3); return turn(p, m, [(0, 0), (r - e, 0), (r, e), (r2, h - e), (max(0, r2 - e), h), (0, h)], x, y, z, seg, rot)
def ball(p, m, r, x, y, z, sx=1, sy=1, sz=1, seg=18): return turn(p, m, [(r * math.sin(i / 10 * math.pi), -r * math.cos(i / 10 * math.pi)) for i in range(11)], x, y, z, seg).__setattr__('scale', (sx, sy, sz))
def soft(p, m, w, d, h, x=0, y=0, z=0, round=6, n=11, rot=(0, 0, 0), uv=1.5, bump=.008): # 布的東西：圓角、微鼓、一點皺
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True); s = random.random() * 9
    for v in bm.verts:
        a, b, c = v.co; q = (abs(a) ** round + abs(b) ** round + abs(c) ** round) ** (-1 / round); X, Y, Z = a * q * w / 2, b * q * d / 2, c * q * h / 2
        k = bump * (math.sin(X * 11 + s) * math.cos(Y * 9 + s * 2) + .6 * math.sin(Y * 17 + X * 7 + s)); v.co = (X, Y, Z + k * (1 if Z > 0 else 0))
    return finish(bm, m, p, (x, y, z + h / 2), rot, uv)
def move(name, **k):
    o = bpy.data.objects[name]
    for a in ('x', 'y', 'z'):
        if a in k: setattr(o.location, a, k[a])
    if 's' in k: o.scale = [v * k['s'] for v in o.scale]
    if 'rot' in k: o.rotation_mode = 'XYZ'; o.rotation_euler[2] += k['rot']
def bounds(name):
    bpy.context.view_layer.update(); o = bpy.data.objects[name]; P = [q.matrix_world @ Vector(c) for q in [o, *o.children_recursive] if q.type == 'MESH' for c in q.bound_box]; return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]
def place(name, x, y, z=None, s=1): # 把整件東西的底部中心搬到這裡
    o = bpy.data.objects[name]; o.scale = [v * s for v in o.scale]; a, b = bounds(name); o.location.x += x - (a[0] + b[0]) / 2; o.location.y += y - (a[1] + b[1]) / 2
    if z is not None: o.location.z += z - a[2]
def recolor(name, h, tex=None):
    m = bpy.data.materials[name]; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*srgb(h), 1)
def flower(p, x, y, z, c, h=.16, k=1.55): cyl(p, mat('葉子'), .004, h, x, y, z, seg=6); [ball(p, mat('花瓣' + c, c, .7), .021 * k, x + .024 * k * math.cos(i * 1.2566), y + .012 - .012 * math.sin(i * 1.2566), z + h + .024 * k * math.sin(i * 1.2566), 1, .5, 1, 8) for i in range(5)]; ball(p, mat('花心', '#e9b44c', .7), .016 * k, x, y - .012, z + h, 1, .7, 1, 8)
def leaf(p, x, y, z, a, l=.14, m='葉子'): turn(p, mat(m), [(0, 0), (.018, l * .3), (.024, l * .55), (.012, l * .85), (0, l)], x, y, z, 8, (.75 * math.cos(a), .75 * math.sin(a), a)).scale = (1, .3, 1)
def pot(p, x, y, z, r=.09, h=.13, c='#c9764c', m='陶'): turn(p, mat(m + c, c, .8), [(0, 0), (r * .72, 0), (r * .95, h * .82), (r * 1.08, h * .84), (r * 1.08, h), (r * .9, h), (r * .86, h * .86), (0, h * .84)], x, y, z)
walnut, oak, white, metal, brass, black = (bpy.data.materials.get(n) for n in ('胡桃木', '橡木', '白漆', '金屬', '黃銅', '黑塑膠'))
if which in ('廚房', '臥室'):
    fl = next(o for o in bpy.data.objects['房間外殼'].children_recursive if o.data and o.data.materials and o.data.materials[0].name == '圖_4')
if which == '廚房':
    recolor('牆', '#e3c894'); fl.data.materials[0] = mat('地磚', rough=.35, tex='tile.jpg')
    for l, v in zip(fl.data.uv_layers[0].data, [fl.data.vertices[l.vertex_index].co for l in fl.data.loops]): w = fl.matrix_world @ v; l.uv = (w.x / 1.5, w.y / 1.5)
    teal, cream, steel = mat('漆_櫃', '#4d8178', .5), mat('漆_檯面', '#f4ead6', .28), mat('不鏽鋼', '#c3c8c6', .28, .85)
    c = root('流理台', -.55, 4.05); box(c, teal, 2.9, .56, .62, 0, 0, .06); box(c, black, 2.8, .5, .06, 0, .02, 0, .002); box(c, cream, 2.98, .64, .05, 0, -.02, .68, .012)
    for i in range(6):
        x = -1.2 + i * .48; box(c, teal, .44, .02, .54, x, -.29, .1, .012); box(c, brass, .12, .022, .016, x, -.31, .56, .006)
    box(c, steel, .62, .4, .012, .05, -.03, .728, .004); box(c, black, .5, .3, .006, .05, -.03, .738, .002); box(c, mat('水', '#9cc9d4', .08), .48, .28, .004, .05, -.03, .744, .001)
    cyl(c, steel, .02, .24, .05, .2, .73); cyl(c, steel, .014, .2, .05, .2, .96, rot=(1.5708, 0, 0)); cyl(c, steel, .016, .05, .05, .01, .915); [cyl(c, brass, .018, .05, .05 + s * .11, .2, .73) for s in (-1, 1)]
    for i, (x, h, co) in enumerate([(-1.36, .2, '#d9563f'), (-1.24, .17, '#e9b44c'), (-1.13, .14, '#5d7d5a')]): cyl(c, mat('罐' + co, co, .4), .05, h, x, .16, .73); cyl(c, oak, .052, .025, x, .16, .73 + h)
    box(c, oak, .34, .22, .02, -.72, -.08, .73, .01); [ball(c, mat('番茄', '#c8402c', .35), .036, -.78 + i * .075, -.06 + (i % 2) * .05, .782, seg=12) for i in range(3)]
    b = root('磁磚牆', 0, 4.385); box(b, mat('小磁磚', rough=.3, tex='brick.jpg'), 4.56, .012, .5, 0, 0, .7, .001, uv=1.6)
    s = root('爐子', 1.24, 4.05); box(s, mat('爐身', '#efe3cc', .35), .62, .58, .7, 0, 0, .02, .02); box(s, black, .46, .02, .3, 0, -.29, .16, .02); cyl(s, steel, .011, .42, -.21, -.325, .53, rot=(0, 1.5708, 0)); box(s, black, .6, .56, .015, 0, 0, .72, .006)
    for i in range(4): cyl(s, brass, .022, .03, -.2 + i * .133, -.29, .62, rot=(1.5708, 0, 0))
    for x in (-.15, .15): turn(s, metal, [(.05, 0), (.095, 0), (.1, .012), (.095, .02), (.05, .02)], x, 0, .735)
    turn(s, mat('鍋', '#d9563f', .3), [(0, 0), (.1, 0), (.118, .02), (.122, .12), (.128, .125), (.118, .128), (.112, .02), (0, .014)], .15, .02, .755); turn(s, mat('湯', '#e8a33d', .35), [(0, 0), (.114, 0)], .15, .02, .85); [cyl(s, mat('鍋', '#d9563f', .3), .012, .05, .15 + q * .15, .02, .84, rot=(0, 1.5708, 0)) for q in (-1.1, .78)]
    h = root('排油煙機', 1.24, 4.18); box(h, steel, .62, .36, .1, 0, 0, 1.55, .012); box(h, steel, .26, .22, .75, 0, .07, 1.64, .01)
    f = root('冰箱', 1.93, 3.98); body = mat('冰箱漆', '#9fc4bd', .3); box(f, body, .62, .64, 1.62, 0, 0, .04, .06); box(f, black, .52, .5, .05, 0, 0, 0, .004); box(f, body, .6, .05, .5, 0, -.335, 1.14, .03); box(f, body, .6, .05, 1.0, 0, -.335, .1, .03); [cyl(f, steel, .013, l, -.23, -.385, z) for l, z in ((.2, 1.2), (.34, .66))]
    for x, z, co in [(.02, 1.42, '#e9b44c'), (.14, 1.35, '#d9563f'), (.08, .92, '#4f7fb8')]: box(f, mat('磁鐵' + co, co, .5), .055, .012, .055, x, -.366, z, .01)
    box(f, mat('紙', '#fbf5e6', .9), .16, .004, .2, .1, -.364, .7, .001)
    t = root('餐桌', -.72, 2.5); cyl(t, oak, .56, .04, 0, 0, .46, seg=48); [cyl(t, oak, .03, .46, .36 * math.cos(a), .36 * math.sin(a), 0, .024) for a in (.785, 2.356, 3.927, 5.498)]; cyl(t, mat('布_桌巾', '#f1dfc0', .95), .42, .004, 0, 0, .5, seg=48); place('櫻桃碗', -.62, 2.56, .505)
    place('椅子', .28, 2.42, 0); k = root('地墊', -.5, 3.42); box(k, mat('布_地墊', '#c8664a', .95), 1.3, .44, .014, 0, 0, 0, .006); [box(k, mat('布_地墊條', '#f1e2c6', .95), .06, .44, .003, x, 0, .0135, .001) for x in (-.56, -.44, .44, .56)]
    r = root('層架', -1.72, 4.26); [box(r, walnut, .86, .22, .03, 0, 0, z, .006) for z in (1.42, 1.82)]
    for i in range(5): co = ['#f4ead6', '#8fa9b5', '#e9b44c', '#f4ead6', '#d98b6a'][i]; turn(r, mat('杯' + co, co, .35), [(0, 0), (.03, 0), (.042, .03), (.045, .085), (.04, .085), (.036, .02), (0, .012)], -.34 + i * .165, 0, 1.45)
    for i in range(4): co = ['#fbf5e6', '#cfe0dc', '#fbf5e6', '#f0d9a8'][i]; turn(r, mat('盤' + co, co, .3), [(0, 0), (.08, .004), (.1, .014), (0, .008)], -.32 + i * .2, .06, 1.95, rot=(1.35, 0, 0))
    pot(r, .33, 0, 1.85, .055, .08); [leaf(r, .33, 0, 1.92, a, .13, '葉子淺' if a > 3 else '葉子') for a in (0, 1.1, 2.2, 3.3, 4.4, 5.5)]
    l = root('落地燈', -1.86, 3.98); cyl(l, brass, .05, .015, 0, 0, .73); cyl(l, brass, .01, .17, 0, 0, .74); turn(l, mat('燈罩亮', '#ffdf9e', .8, 0, 3.2), [(.075, 0), (.05, .07), (.02, .1), (0, .105)], 0, 0, .87)
    g = root('掛鍋', .55, 4.33); cyl(g, brass, .008, .8, -.4, 0, 1.72, rot=(0, 1.5708, 0))
    for i, rr in enumerate((.09, .075, .06)): turn(g, [metal, mat('銅鍋', '#c9764c', .3, .8), metal][i], [(0, 0), (rr, .006), (rr * 1.08, .04), (rr, .036), (0, .012)], -.2 + i * .25, -.03, 1.42, rot=(1.5708, 0, 0)); box(g, walnut, .018, .012, .17, -.2 + i * .25, -.02, 1.42 + rr, .004)
if which == '臥室':
    recolor('牆', '#b7a5bd'); pink, wood, linen = mat('布_粉', '#e2a7a0', .95), mat('漆_奶白', '#f3e8d5', .45), mat('布_白', '#f7f0e2', .95)
    place('窗戶', -.72, bounds('窗戶')[0][1] + .12); 
    b = root('床', -1.12, 3.32); W, Dp = 1.5, 2.0
    box(b, wood, W + .1, .09, .98, 0, Dp / 2, 0, .035); box(b, wood, W + .1, .07, .42, 0, -Dp / 2, 0, .03); [box(b, wood, .05, Dp, .17, s * (W / 2 + .01), 0, .13, .015) for s in (-1, 1)]
    soft(b, linen, W, Dp - .08, .26, 0, 0, .16, 12, 9); soft(b, mat('布_被子', rough=.95, tex='quilt.jpg'), W + .1, 1.34, .16, 0, -.28, .33, 9, 17, uv=.8, bump=.014); soft(b, linen, W + .11, .24, .17, 0, .4, .335, 8, 11, uv=1, bump=.01)
    [soft(b, m, .56, .34, .17, s * .36, .74, .4, 3.4, 9, (.35, 0, s * .06)) for s, m in ((-1, pink), (1, linen))]
    n = root('床頭櫃', .05, 4.1); box(n, walnut, .46, .4, .42, 0, 0, .06, .015); [box(n, wood, .4, .016, .16, 0, -.2, z, .01) for z in (.1, .28)]; [ball(n, brass, .015, 0, -.22, z + .08, seg=10) for z in (.1, .28)]; [cyl(n, walnut, .018, .07, s * .19, t * .15, 0) for s in (-1, 1) for t in (-1, 1)]
    bpy.data.objects.remove(bpy.data.objects['落地燈'].children_recursive[0]) if False else None
    for o in list(bpy.data.objects['落地燈'].children_recursive): bpy.data.objects.remove(o)
    l = bpy.data.objects['落地燈']; l.location = (.05, 4.1, 0); l.rotation_euler = (0, 0, 0); l.scale = (1, 1, 1); turn(l, mat('瓷', '#8fb3cf', .3), [(0, 0), (.055, 0), (.075, .06), (.05, .12), (.02, .15), (0, .15)], 0, 0, .485); turn(l, mat('燈罩亮', '#ffdca0', .8, 0, 2.4), [(.13, 0), (.085, .17), (.08, .17), (.125, 0)], 0, 0, .65)
    w = root('衣櫃', 1.72, 4.07); box(w, wood, 1.0, .56, 1.86, 0, 0, .06, .02); box(w, walnut, 1.06, .6, .05, 0, 0, 1.92, .015); box(w, walnut, .96, .5, .06, 0, 0, 0, .006)
    for s in (-1, 1): box(w, wood, .47, .022, 1.32, s * .24, -.285, .52, .014); box(w, mat('漆_櫃面', '#ecdcc2', .5), .34, .01, 1.12, s * .24, -.298, .62, .02); ball(w, brass, .018, s * .05, -.31, 1.15, seg=10)
    box(w, wood, .95, .022, .36, 0, -.285, .12, .014); [ball(w, brass, .018, s * .22, -.31, .3, seg=10) for s in (-1, 1)]
    m = root('鏡子', -2.06, 1.72, 0, -.95); turn(m, wood, [(0, 0), (.36, 0), (.37, .02), (.36, .04), (0, .04)], 0, 0, .72, 40, (1.5708, 0, 0)).scale = (.72, 1.55, 1); turn(m, mat('鏡面', '#dfeaee', .04, .95), [(0, 0), (.32, 0)], 0, -.047, .72, 40, (1.5708, 0, 0)).scale = (.72, 1.58, 1)
    [box(m, walnut, .035, .03, .82, s * .24, .06, 0, .008, (-.1, 0, 0)) for s in (-1, 1)]; box(m, walnut, .5, .04, .04, 0, .05, .22, .01)
    p = root('鋼琴', .92, 2.32); red = mat('琴漆', '#b9566b', .28); box(p, red, .74, .3, .34, 0, 0, .08, .03); box(p, red, .78, .34, .03, 0, 0, .42, .012); box(p, mat('漆_琴鍵', '#fdf8ec', .3), .64, .12, .02, 0, .2, .26, .004); box(p, red, .74, .16, .04, 0, .21, .22, .01); [box(p, black, .018, .07, .014, -.27 + i * .0455, .225, .28, .003) for i in range(13) if i % 7 not in (2, 6)]; [cyl(p, brass, .022, .09, s * .33, t * .1, 0) for s in (-1, 1) for t in (-1, 1)]; box(p, mat('紙', '#fbf5e6', .9), .24, .01, .16, 0, .04, .45, .002, (.25, 0, 0)); [ball(p, brass, .02, -.18 + i * .18, -.155, .25, seg=10) for i in range(3)]
    p.scale = (.9, .9, .52)
    d = root('玩偶', -1.7, .86); fur, blue = mat('布_熊', '#b98050', .98), mat('布_鯨', '#5b8bcb', .98); soft(d, mat('布_籃', '#e9c98f', .98), .5, .42, .14, 0, 0, 0, 5, 9)
    ball(d, fur, .1, -.1, .04, .22, 1, .85, 1.05); ball(d, fur, .082, -.1, 0, .375); [ball(d, fur, .032, -.1 + s * .065, .01, .445, seg=12) for s in (-1, 1)]; ball(d, linen, .034, -.1, -.066, .36, 1, .7, .8, 12); [ball(d, black, .009, -.1 + s * .03, -.076, .395, seg=8) for s in (-1, 1)]; [ball(d, fur, .04, -.1 + s * .1, -.06, .2, .8, 1.3, .8, 12) for s in (-1, 1)]
    ball(d, blue, .1, .14, -.02, .2, 1.2, .9, .85); ball(d, linen, .085, .14, -.035, .175, 1.1, .85, .7); [ball(d, black, .009, .14 + s * .05, -.108, .215, seg=8) for s in (-1, 1)]; [ball(d, blue, .035, .14 + s * .05, .11, .27, 1.3, .6, .5, 12) for s in (-1, 1)]
    r = root('地毯', .3, 1.75); cyl(r, mat('布_地毯', '#efd9c3', .98), .92, .012, 0, 0, .0, seg=56); turn(r, pink, [(.8, 0), (.86, 0), (.86, .0135), (.8, .0135)], 0, 0, 0, 56); turn(r, pink, [(.3, 0), (.33, 0), (.33, .0135), (.3, .0135)], 0, 0, 0, 40)
    a = root('海報', 0, 0); box(a, walnut, .024, .5, .66, 2.285, 2.6, 1.35, .006); q = box(a, mat('海報紙', rough=.8, tex='poster.jpg'), .006, .44, .6, 2.27, 2.6, 1.38, .001)
    for l, v in zip(q.data.uv_layers[0].data, [q.data.vertices[l.vertex_index].co for l in q.data.loops]): l.uv = (.5 - v.y / .44, .5 + v.z / .6)
    st = root('夜光星', 0, 4.38); [turn(st, mat('星光', '#ffe9a6', .6, 0, .7), [(0, -.012), (.035 * s, 0), (0, .012)], x, 0, z, 5, (1.5708, .3 * x, 0)) for x, z, s in [(.75, 2.75, 1), (1.05, 2.5, .7), (1.35, 2.85, 1.2), (.6, 2.35, .6), (1.7, 2.6, .8), (2.0, 2.9, 1)]]
if which == '陽台':
    shell = bpy.data.objects['房間外殼']
    for o in list(shell.children_recursive):
        a = [o.matrix_world @ Vector(c) for c in o.bound_box]; lo, hi = [min(v[i] for v in a) for i in range(3)], [max(v[i] for v in a) for i in range(3)]
        if hi[2] < .01 and hi[0] - lo[0] > 4 or lo[0] > 2.2: continue
        bpy.data.objects.remove(o)
    fl = next(o for o in shell.children_recursive if o.data.materials[0].name == '圖_4'); fl.data.materials[0] = oak; recolor('牆', '#e8d6b8')
    deck = root('木地板'); [box(deck, oak, .205, 4.38, .012, -2.19 + i * .219, 2.2, -.004, .005) for i in range(21)]
    pg = root('棚架'); [box(pg, walnut, .09, .09, 3.2, x, y, 0, .012) for x, y in ((-2.22, .12), (-2.22, 4.3), (2.2, 4.3))]; [box(pg, walnut, 4.6, .07, .12, 0, y, 3.1, .01) for y in (.12, 1.5, 2.9, 4.3)]; [box(pg, walnut, .05, 4.4, .06, x, 2.2, 3.22, .008) for x in [-2.0 + i * .5 for i in range(9)]]
    rail = root('欄杆'); paint = mat('漆_欄杆', '#f4ecdc', .5)
    box(rail, paint, 4.4, .07, .05, 0, 4.3, .82, .012); box(rail, paint, 4.4, .04, .035, 0, 4.3, .1, .008); [box(rail, paint, .028, .028, .7, -2.1 + i * .14, 4.3, .13, .005) for i in range(31)]
    side = root('側欄杆'); box(side, paint, .07, 4.2, .05, -2.24, 2.2, .82, .012); box(side, paint, .04, 4.2, .035, -2.24, 2.2, .1, .008); [box(side, paint, .028, .028, .7, -2.24, .25 + i * .14, .13, .005) for i in range(29)]
    bpy.ops.mesh.primitive_plane_add(size=1); sky = bpy.context.object; sky.name = '窗外'; [c.objects.unlink(sky) for c in list(sky.users_collection)]; col.objects.link(sky); sky.scale = (19, 13, 1); sky.rotation_euler = (1.5708, 0, 0); sky.location = (0, 8, -1.5); sky.data.materials.append(mat('窗外_遠景', rough=1, tex='view.jpg'))
    ch = root('躺椅', -.98, 2.72); [box(ch, oak, .06, 1.5, .06, s * .33, 0, .24, .012) for s in (-1, 1)]; [box(ch, oak, .055, .055, .25, s * .33, y, 0, .01) for s in (-1, 1) for y in (-.66, .6)]; soft(ch, mat('布_躺椅', '#e8ddc4', .95), .66, 1.12, .13, 0, -.2, .27, 7, 9); soft(ch, mat('布_躺椅', '#e8ddc4', .95), .66, .72, .13, 0, .58, .44, 7, 9, (.95, 0, 0)); soft(ch, mat('布_抱枕', '#d98b6a', .95), .4, .2, .12, 0, .34, .4, 3.5, 7, (.5, 0, 0)); [box(ch, oak, .05, .62, .05, s * .33, .6, .5, .01, (.95, 0, 0)) for s in (-1, 1)]
    g = root('花圃', .15, 3.98); box(g, walnut, 1.9, .3, .26, 0, 0, 0, .012); box(g, bpy.data.materials.get('土') or mat('土', '#3a2616', 1), 1.82, .22, .02, 0, 0, .25, .002)
    for i in range(15): x = -.85 + i * .122; flower(g, x, random.uniform(-.06, .06), .26, ['#e2688a', '#f2a93b', '#f6efe0', '#b48bd0'][i % 4], random.uniform(.14, .27)); leaf(g, x + .04, 0, .26, i * 1.7, .12, '葉子淺' if i % 2 else '葉子'); leaf(g, x - .03, .02, .26, i * 2.3, .1)
    t = root('望遠鏡', 1.62, 3.3); [cyl(t, walnut, .016, .86, .15 * math.cos(a), .15 * math.sin(a), 0, rot=(-.17 * math.sin(a) * -1, -.17 * math.cos(a), 0)) for a in (.5, 2.6, 4.7)]; cyl(t, brass, .03, .07, 0, 0, .82); q = (-1.12, 0, -.62); tube = turn(t, brass, [(0, -.3), (.03, -.3), (.03, -.18), (.045, -.18), (.045, .25), (.062, .25), (.062, .36), (0, .36)], 0, 0, .95, 24, q); turn(t, mat('漆_鏡筒', '#2f5a66', .4), [(.049, -.12), (.049, .2)], 0, 0, .95, 24, q)
    t.scale = (.72, .72, .72)
    c = root('木箱', 1.36, 2.98); box(c, oak, .42, .36, .4, 0, 0, 0, .012); [box(c, walnut, .44, .02, .05, 0, -.18, z, .004) for z in (.05, .3)]
    s = root('小圓桌', .02, 2.6); cyl(s, white, .27, .03, 0, 0, .4, seg=40); cyl(s, white, .025, .4, 0, 0, 0); cyl(s, white, .16, .02, 0, 0, 0, seg=32); cyl(s, mat('泡泡水', '#8fd0d8', .15), .035, .1, .1, .06, .43); turn(s, mat('杯奶', '#fbf5e6', .35), [(0, 0), (.03, 0), (.042, .06), (.037, .06), (0, .012)], -.1, 0, .43)
    lamp = bpy.data.objects['落地燈']
    for o in list(lamp.children_recursive): bpy.data.objects.remove(o)
    lamp.location = (-2.0, 1.1, 0); lamp.rotation_euler = (0, 0, 0); lamp.scale = (1, 1, 1); box(lamp, black, .2, .2, .03, 0, 0, 0); box(lamp, black, .2, .2, .03, 0, 0, .3); [box(lamp, black, .014, .014, .28, s * .085, u * .085, .03, .002) for s in (-1, 1) for u in (-1, 1)]; cyl(lamp, mat('燈罩亮', '#ffce7a', .8, 0, 3.5), .045, .16, 0, 0, .04); turn(lamp, black, [(.08, 0), (.03, .07), (0, .07)], 0, 0, .33)
    st = root('吊燈'); wire = mat('電線', '#2b2b2b', .8); glow = mat('燈泡亮', '#ffd98a', .5, 0, 3)
    for y in (.9, 2.6):
        for i in range(12): x = -2.0 + i * .364; z = 3.02 - .3 * (1 - ((i - 5.5) / 5.5) ** 2); ball(st, glow, .032, x, y, z, seg=10); cyl(st, black, .014, .03, x, y, z + .028, seg=8); (box(st, wire, .37, .006, .006, x + .182, y, z + .06 + (.3 * (((i + 1 - 5.5) / 5.5) ** 2 - ((i - 5.5) / 5.5) ** 2)) / 2, .001, (0, -math.atan(.3 * (((i + 1 - 5.5) / 5.5) ** 2 - ((i - 5.5) / 5.5) ** 2) / .364), 0)) if i < 11 else None)
    for x, y, h in ((1.95, 2.55, .5), (-1.95, 3.85, .7)):
        q = root('盆景', x, y); pot(q, 0, 0, 0, .15, .22, '#8fa9b5'); [leaf(q, 0, 0, .2, a * .9, h * random.uniform(.6, 1), '葉子' if a % 2 else '葉子淺') for a in range(11)]
    [star for star in [turn(root('星空', 0, 7.9), mat('星星', '#fff6d8', 1, 0, 1), [(0, 0), (.02 + random.random() * .025, 0)], random.uniform(-7, 7), 0, random.choice([random.uniform(1.3, 2.5), random.uniform(1.3, 2.5), random.uniform(2.5, 4.6)]), 6, (1.5708, 0, 0)) for _ in range(110)]]
for i in list(bpy.data.objects):
    if i.type == 'MESH' and i.name not in col.all_objects and i.parent is None and i.name not in bpy.data.collections['預覽用（不會匯出）'].all_objects: bpy.data.objects.remove(i)
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True); print('MADE', which)
