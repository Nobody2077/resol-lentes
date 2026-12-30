# Modela los tres lentes de RESOL. Uso: blender -b --python lentes.py -- SALIDA.glb PREVIA.png
# Medidas en milímetros sobre el plano (x derecha, v arriba); al final todo pasa a centímetros.
import bpy, bmesh, sys, math, numpy as np
SAL, PRE = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
P = .35; X, Y = np.meshgrid(np.arange(-90, 90, P), np.arange(-45, 45, P))

# --- formas planas como campos de distancia ---
def poli(pts, r=0, x=None, y=None):
    x = X if x is None else x; y = Y if y is None else y
    d = np.full(x.shape, 1e9); s = np.ones(x.shape); n = len(pts)
    for i in range(n):
        ax, ay = pts[i]; bx, by = pts[i - 1]; ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c = np.stack([y >= ay, y < by, ex * wy > ey * wx]); s = np.where(c.all(0) | (~c).all(0), -s, s)
    return s * np.sqrt(d) - r
circ = lambda cx, cy, r, ax=1, ay=1: (np.hypot((X - cx) / ax, (Y - cy) / ay) - r) * min(ax, ay)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
quita = lambda a, b, k: -une(-a, b, k)
espejo = lambda f: np.minimum(f, f[:, ::-1])
def contornos(F, paso=1.7):
    """Marching squares: devuelve lazos cerrados, repartidos y alisados."""
    seg = {}; H, W = F.shape
    def cruce(a, b):
        fa, fb = F[a], F[b]; t = fa / (fa - fb); return (X[a] + (X[b] - X[a]) * t, Y[a] + (Y[b] - Y[a]) * t)
    N = F < 0; mix = N[:-1, :-1].astype(int) + N[:-1, 1:] + N[1:, 1:] + N[1:, :-1]
    for i, j in zip(*np.where((mix > 0) & (mix < 4))):
        q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; sal = ent = None
        for k in range(4):
            a, b = q[k], q[(k + 1) % 4]
            if N[a] != N[b]:
                key = (min(a, b), max(a, b))
                if N[a]: sal = key
                else: ent = key
        seg[sal] = ent
    L = []
    while seg:
        k0 = k = next(iter(seg)); lazo = []
        while k in seg: lazo.append(cruce(*k)); k = seg.pop(k)
        A = np.array(lazo + lazo[:1]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))]
        if s[-1] < 20: continue
        n = max(24, int(s[-1] / paso)); u = np.linspace(0, s[-1], n, endpoint=False); B = np.c_[np.interp(u, s, A[:, 0]), np.interp(u, s, A[:, 1])]
        for _ in range(3): B = .5 * B + .25 * (np.roll(B, 1, 0) + np.roll(B, -1, 0))
        L.append(B)
    return L

# --- plano -> pieza maciza con cantos redondos, rebanada para poder curvarla ---
def pieza(nombre, F, grosor, canto, corte, doblez, mat, cortev=None):
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = grosor / 2 - canto; cu.bevel_depth = canto; cu.offset = -canto; cu.bevel_resolution = 2
    for B in contornos(F):
        s = cu.splines.new('POLY'); s.points.add(len(B) - 1); s.use_cyclic_u = True
        for p, (a, b) in zip(s.points, B): p.co = (a, b, 0, 1)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01)
    for eje, paso in ((0, corte), (1, cortev)):
        if not paso: continue
        v = [w.co[eje] for w in bm.verts]
        for c in np.arange(math.ceil(min(v) / paso) * paso, max(v), paso):
            no = [0, 0, 0]; no[eje] = 1; co = [0, 0, 0]; co[eje] = c
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=.02, plane_co=co, plane_no=no)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for v in bm.verts: v.co = doblez(*v.co)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return cierra(nombre, bm, mat)
def cierra(nombre, bm, mat):
    me = bpy.data.meshes.new(nombre); bmesh.ops.scale(bm, vec=(.1, .1, .1), verts=bm.verts); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); me.materials.append(M[mat])
    m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); m.weight = 80; m.keep_sharp = False
    return o
M = {}
for k, c in dict(armazon=(.1, .02, .01, 1), cristal=(1, .3, .05, 1), metal=(.8, .7, .5, 1), goma=(.9, .8, .7, 1)).items(): M[k] = bpy.data.materials.new(k); M[k].diffuse_color = c

def cil(bm, x, y, z, r, h, eje='Z'):
    from mathutils import Matrix
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=r, radius2=r, depth=h)['verts']
    m = Matrix.Translation((x, y, z)) @ (Matrix.Rotation(math.pi / 2, 4, 'X') if eje == 'Y' else Matrix())
    bmesh.ops.transform(bm, matrix=m, verts=g)

def lentes(n, hueco, marco, bis, R, grosor, doble, alto):
    """bis = (x, v) de la bisagra; R = radio de curvatura; alto = altura de la patilla."""
    fy = lambda x: x * x / (2 * R)                       # +y es hacia atrás
    dob = lambda x, v, z: (x, fy(x) - z, v)
    if doble: hueco, marco = espejo(hueco), espejo(marco)
    pieza(n + '_frente', np.maximum(marco, -hueco), grosor, 1.05, 3, dob, 'armazon')
    dl = lambda x, v, z: (x, fy(x) + v * v / 260 - z - .3, v)
    c = hueco - .7
    if doble:
        for lado, sg in (('i', -1), ('d', 1)): pieza(f'{n}_cristal_{lado}', np.maximum(c, -sg * X), 1.6, .3, 3, dl, 'cristal', 3)
    else: pieza(n + '_cristal_d', c, 1.6, .3, 3, dl, 'cristal', 3)
    # patilla: camino con radio variable, visto de costado (u = hacia atrás)
    u = np.linspace(0, 1, 260); L = 142; cam = -26 * np.clip((u - .66) / .34, 0, 1) ** 1.7; r = alto / 2 * (1 - .52 * np.clip(u / .62, 0, 1) ** .8) + 1.1 * np.clip((u - .72) / .2, 0, 1)
    D = np.full(X.shape, 1e9)
    for a, b, q in zip(u * L - 72, cam, r): D = np.minimum(D, np.hypot(X - a, Y - b) - q)
    D = np.maximum(D, -72 - X)                            # corte recto en la bisagra
    bx, bv = bis; y0 = fy(bx) + grosor / 2 + .5
    for lado, sg in (('i', -1), ('d', 1)):
        def dp(a, b, z, sg=sg): t = (a + 72) / L; return (sg * (bx - 1.6 - 9 * t ** 2.2) + z, y0 + a + 72, bv + b)
        pieza(f'{n}_patilla_{lado}', D, 3.7, 1.0, 4, dp, 'armazon')
        xi = sg * (bx - 4.6)
        for parte, hs in (('bisf', (-3.1, 3.1)), ('bisp', (0,))):
            bm = bmesh.new()
            for h in hs: cil(bm, xi, y0 + .6, bv + h, 1.5, 2.9)
            g = bmesh.ops.create_cube(bm, size=1)['verts']; bmesh.ops.scale(bm, vec=(1.3, 3 if parte == 'bisf' else 11, 8.6 if parte == 'bisf' else 2.7), verts=g)
            bmesh.ops.translate(bm, vec=(xi + sg * 1.0, y0 + (-1.2 if parte == 'bisf' else 5.6), bv), verts=g); cierra(f'{n}_{parte}_{lado}', bm, 'metal')
        bm = bmesh.new(); cil(bm, xi, y0 + .6, bv, .7, 11); cil(bm, xi, y0 + .6, bv + 5.2, 1.5, 1.1); cierra(f'{n}_tornillo_{lado}', bm, 'metal')
        bm = bmesh.new(); xr = sg * (bx - 3.4)
        for d in (-1.9, 1.9): cil(bm, xr, fy(xr) - grosor / 2, bv + d, 1.05, .7, 'Y')
        cierra(f'{n}_remache_{lado}', bm, 'metal')
        bm = bmesh.new(); g = bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)['verts']; bmesh.ops.scale(bm, vec=(1.7, 3.6, 6.4), verts=g)
        from mathutils import Matrix; bmesh.ops.transform(bm, matrix=Matrix.Translation((sg * NARIZ[n][0], grosor / 2 + 2.6, NARIZ[n][1])) @ Matrix.Rotation(sg * -.42, 4, 'Y') @ Matrix.Rotation(sg * .35, 4, 'Z'), verts=g); cierra(f'{n}_plaqueta_{lado}', bm, 'goma')

NARIZ = dict(sajama=(9.2, -4), titicaca=(8.6, -3), tunupa=(8.6, -8))
# Sajama: anguloso, puntas hacia arriba
h = poli([(16, 9), (60, 15), (50, -12), (23, -10)], 6.5); m = poli([(16, 11), (62, 17.5), (51, -12), (23, -10)], 11)
m = une(m, poli([(-12, 6), (12, 6), (12, 11), (-12, 11)], 2.2), 7); m = une(m, poli([(62, 15), (70, 17), (70, 20), (62, 21)], 3.2), 4)
lentes('sajama', h, m, (72.5, 18.2), 118, 5.2, True, 12)
# Titicaca: redondo
h = circ(34.5, -1, 23.2); m = circ(34.5, -1, 28)
m = une(m, poli([(-10, 6.5), (10, 6.5), (10, 9.5), (-10, 9.5)], 1.6), 7); m = une(m, poli([(58, 5.6), (67, 5.8), (67, 7.8), (58, 8)], 2.4), 5)
lentes('titicaca', h, m, (68.8, 6.8), 125, 4.8, True, 9)
# Tunupa: visor de una pieza
def visor(e): return quita(poli([(-61, 15), (61, 15), (52, -13), (-52, -13)], 7 + e), circ(0, -27, 15.5 - e, 1.05, 1.25), 5)
h = visor(0); m = np.minimum(visor(4), espejo(poli([(60, 11), (69, 12), (69, 19), (60, 19)], 3.2)))
m = une(visor(4), espejo(poli([(60, 12), (69, 13), (69, 18), (60, 19)], 3)), 4)
lentes('tunupa', h, m, (71.8, 15.6), 92, 5, False, 12.5)

for o in bpy.data.objects:
    if '_bisf' in o.name or '_remache' in o.name: pass
print('TRIANGULOS', sum(len(p.vertices) - 2 for o in bpy.data.objects for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_apply=True, export_texcoords=False, export_yup=True)
# vista rápida
from mathutils import Vector
for i, n in enumerate(('sajama', 'titicaca', 'tunupa')):
    for o in bpy.data.objects:
        if o.name.startswith(n):
            c = o.copy(); bpy.context.collection.objects.link(c); c.location = (20, 0, -8 * i); o.location = (0, 0, -8 * i); c.rotation_euler = (0, 0, .9)
cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 42; cam = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(cam); cam.location = (11, -60, 6); cam.rotation_euler = (Vector((11, 0, -8)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
s = bpy.context.scene; s.camera = cam; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = 1600; s.render.resolution_y = 1050; s.display.shading.color_type = 'MATERIAL'; s.display.shading.light = 'STUDIO'; s.display.shading.show_specular_highlight = True; s.display.shading.show_cavity = True
s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.color = (.9, .9, .9); s.render.filepath = PRE; bpy.ops.render.render(write_still=True)
