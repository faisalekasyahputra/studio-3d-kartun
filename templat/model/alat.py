# Alat bentuk. Kode yang sama dibangun dua kali: HD = True menghasilkan versi rapat (pahatan), False versi ringan untuk web.
# Tiap fungsi membuat satu bagian dan mencatatnya di grup yang sedang aktif. Ruang three.js: x depan, y atas, z kanan.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, noise
DIR = os.path.dirname(os.path.abspath(__file__)); PI = math.pi
hexc = lambda h: tuple(int(h[i:i+2], 16) / 255 for i in (1, 3, 5))
CAT, LOGAM, KAYU, KAIN, POLOS, KARET, KROM, KACA, NYALA, BULU, KULIT, KAYUZ, BARA, KAYUY = range(14)   # jenis bahan; serat kayu KAYU searah x, KAYUY tegak, KAYUZ searah z; BARA = nozel jet yang menyala menurut gas
G = lambda x, y, z: Vector((x, -z, y))
BAGIAN = {False: {}, True: {}}; AKTIF = ['bodi']; HD = [False]
hd = lambda: HD[0]
kali = lambda n, k=3: n * k if HD[0] else n
def grup(n): AKTIF[0] = n; BAGIAN[HD[0]].setdefault(n, [])
def hemat(P, tol=.0065):   # versi ringan: buang titik profil yang nyaris segaris (Douglas-Peucker); lekuk halusnya ada di peta normal
    if hd() or len(P) < 3: return P
    a, b = Vector(P[0]), Vector(P[-1]); d = b - a; L = d.length or 1e-9; J = [abs(d.x * (p[1] - a.y) - d.y * (p[0] - a.x)) / L if L > 1e-6 else (Vector(p) - a).length for p in P[1:-1]]; m = max(J)
    return [P[0], P[-1]] if m < tol else hemat(P[:J.index(m) + 2], tol)[:-1] + hemat(P[J.index(m) + 1:], tol)

def tumpul(bm, lebar, seg=1, sudut=28):
    ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(sudut)]
    bmesh.ops.bevel(bm, geom=ed, offset=lebar, offset_type='OFFSET', segments=5 if hd() else seg, profile=.5, affect='EDGES', clamp_overlap=True)
def selesai(bm, col, jenis, akhir='', bevel=0, seg=1, sudut=28, warna=None, arahkan=True):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); arahkan and bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel and (hd() or bevel >= .02): tumpul(bm, bevel, seg, sudut)
    n = AKTIF[0] + akhir; me = bpy.data.meshes.new(n); cl = bm.loops.layers.float_color.new('warna'); jl = bm.faces.layers.float.new('jenis')
    for f in bm.faces:
        c = hexc(warna(f) if warna else col); f[jl] = jenis; f.smooth = True
        for l in f.loops: l[cl] = (*c, 1)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); BAGIAN[hd()].setdefault(n, []).append(o); return o

def isi(bm, a, b):   # sambung dua cincin titik sejajar
    n = len(a)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
def bulat(pts, r, n=3):   # sudut poligon dilengkungkan; r satu angka atau satu per sudut, jumlah titik selalu sama
    n = kali(n); N = len(pts); out = []
    for i in range(N):
        p0, p, p1 = (Vector(pts[(i + k) % N]) for k in (-1, 0, 1)); q = r[i] if isinstance(r, (list, tuple)) else r
        a, b = p + (p0 - p).normalized() * min(q, (p0 - p).length * .49), p + (p1 - p).normalized() * min(q, (p1 - p).length * .49)
        for k in range(n + 1): t = k / n; out.append(tuple(a * (1 - t) ** 2 + p * 2 * t * (1 - t) + b * t * t))
    return out
def loft(R, col, jenis=CAT, tutup=True, alur=False, **k):   # kulit melalui deretan cincin titik (x,y,z); alur = beri UV alami (keliling x panjang), untuk pipa
    bm = bmesh.new(); V = [[bm.verts.new(G(*p)) for p in r] for r in R]
    for a, b in zip(V, V[1:]): isi(bm, a, b)
    if alur and not hd():
        uv = bm.loops.layers.uv.new('uv'); bm.faces.ensure_lookup_table(); n = len(R[0]); q = 0; kel = [0]
        for j in range(n): kel.append(kel[-1] + math.dist(R[len(R) // 2][j], R[len(R) // 2][(j + 1) % n]))
        for i in range(len(R) - 1):
            d = sum(math.dist(a, b) for a, b in zip(R[i], R[i + 1])) / n
            for j in range(n):
                for l, c in zip(bm.faces[i * n + j].loops, ((kel[j], q), (kel[j + 1], q), (kel[j + 1], q + d), (kel[j], q + d))): l[uv].uv = c
            q += d
    if tutup: bm.faces.new(V[0]); bm.faces.new(V[-1])
    return selesai(bm, col, jenis, **k)
def prisma(pts, z0, z1, col, jenis=CAT, bevel=.03, ubah=None, **k):   # profil samping (x,y) ditarik sepanjang z
    f = ubah or (lambda x, y, z: (x, y, z)); return loft([[f(x, y, z) for x, y in pts] for z in (z0, z1)], col, jenis, bevel=bevel, **k)
def denah(pts, y0, y1, col, jenis=CAT, bevel=.03, ubah=None, **k):   # denah (x,z) ditarik ke atas
    f = ubah or (lambda x, y, z: (x, y, z)); return loft([[f(x, y, z) for x, z in pts] for y in (y0, y1)], col, jenis, bevel=bevel, **k)
def muka(pts, x0, x1, col, jenis=CAT, bevel=.03, ubah=None, **k):   # bentuk tampak depan (z,y) ditarik sepanjang x
    f = ubah or (lambda x, y, z: (x, y, z)); return loft([[f(x, y, z) for z, y in pts] for x in (x0, x1)], col, jenis, bevel=bevel, **k)

putarM = lambda x, y, z, rz=0, rx=0, ry=0: Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
def kotak(w, h, d, x, y, z, col, jenis=CAT, bevel=.02, rz=0, rx=0, ry=0, **k):
    m = putarM(x, y, z, rz, rx, ry); return loft([[tuple(m @ Vector((a * w / 2, j * h / 2, b * d / 2))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for j in (-1, 1)], col, jenis, bevel=bevel, **k)
def bantal(w, h, d, x, y, z, col, jenis=CAT, r=.08, t=.04, rz=0, rx=0, ry=0, n=None, seg=None, kubah=0, **k):   # kotak gembung: denah w x d bersudut r, tepi atas-bawah membulat t. n = titik tiap sudut di versi ringan: bagian kecil atau tipis dapat 1, yang lain 2; papan tipis bersudut besar beri n=5 supaya siluetnya tidak patah
    kecil = 1 if not hd() and (max(w, h, d) < .20 or min(w, h, d) < .20) else 2; n, seg = n or kecil, seg or kecil
    m = putarM(x, y, z, rz, rx, ry); seg = kali(seg); P = [(t * (1 - math.sin(i / seg * PI / 2)), -h / 2 + t * (1 - math.cos(i / seg * PI / 2))) for i in range(seg + 1)]; P += [(e, -b) for e, b in reversed(P)]
    if kubah: P += [(min(w, d) * .2, h / 2 + kubah * .7), (min(w, d) * .36, h / 2 + kubah)]
    R = []
    for e, b in P: a, c = w / 2 - e, d / 2 - e; R.append([tuple(m @ Vector((p, b, q))) for p, q in bulat([(-a, -c), (a, -c), (a, c), (-a, c)], max(.004, r - e * .6), n)])
    return loft(R, col, jenis, **k)
def putar(prof, o, arah, col, jenis=LOGAM, n=18, bevel=0, warna=None, tutup=True, ubah=None, **k):   # profil (r, t) diputar pada sumbu arah
    w = Vector(arah).normalized(); u = (Vector((0, 1, 0)) - w * w.y if abs(w.y) < .9 else Vector((1, 0, 0)) - w * w.x).normalized(); v = w.cross(u); O = Vector(o); rm = max(r for r, t in prof); n = kali(n) if hd() else min(n, 6 if rm < .035 else 8 if rm < .06 else 11 if rm < .12 else 14 if rm < .2 else n); prof = hemat(prof, .0065 if rm > .2 else .010); f = ubah or (lambda p, r, a: p)
    return loft([[tuple(f(O + w * t + (u * math.cos(i / n * 2 * PI) + v * math.sin(i / n * 2 * PI)) * max(r, 1e-4), r, i / n * 2 * PI)) for i in range(n)] for r, t in prof], col, jenis, tutup, bevel=bevel, warna=warna, **k)
def juring(prof, n, k, col, jenis=LOGAM, kuat=1, dua=False):   # versi ringan: permukaan putar pada sumbu z dari profil (r, z), dibagi k juring kembar yang memakai tekstur sama; menghadap ke kiri arah profil; dua = juga sisi seberang (diputar 180 derajat pada x)
    for f in (1, -1) if dua else (1,):
        for q in range(k):
            bm = bmesh.new(); V = [[bm.verts.new(G(math.cos(a) * max(r, 1e-4), math.sin(a) * max(r, 1e-4) * f, z * f)) for a in (2 * PI * (q / k + i / n) for i in range(n // k + 1))] for r, z in prof]
            [bm.faces.new((a[i], b[i], b[i + 1], a[i + 1])) for a, b in zip(V, V[1:]) for i in range(n // k)]; o = selesai(bm, col, jenis, arahkan=False); o['kuat'] = kuat
silinder = lambda r, p, a, L, col, jenis=LOGAM, b=.012, **k: putar([(r - b, -L / 2), (r, -L / 2 + b), (r, L / 2 - b), (r - b, L / 2)], p, a, col, jenis, **k)
def bola(r, p, col, jenis=CAT, sx=1, sy=1, sz=1, n=16, rz=0, rx=0, ry=0, **k):
    m = putarM(*p, rz, rx, ry); n = kali(n); j = max(4 if not hd() else 5, round(n * .55)); return loft([[tuple(m @ Vector((math.sin(a) * math.cos(i / n * 2 * PI) * r * sx, -math.cos(a) * r * sy, math.sin(a) * math.sin(i / n * 2 * PI) * r * sz))) for i in range(n)] for a in ((q + .5) / j * PI for q in range(j))], col, jenis, **k)
def jalur(pts, belok, seg=3):   # garis patah dengan belokan berjari-jari tetap; seg di atas 3 = ruas belokan di versi ringan juga sebanyak itu, untuk lengkung besar yang siluetnya terlihat
    seg = seg * 3 if hd() else seg if seg > 3 else min(seg, 2); P = [Vector(p) for p in pts]; J = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        d1, d2 = (a - b), (c - b); q = min(belok, d1.length * .48, d2.length * .48); s, e = b + d1.normalized() * q, b + d2.normalized() * q
        for i in range(seg + 1): t = i / seg; J.append(s * (1 - t) ** 2 + b * 2 * t * (1 - t) + e * t * t)
    return J + [P[-1]]
def pipa(pts, r, col, jenis=LOGAM, belok=.12, n=8, seg=3, r2=None, **k):   # pipa dengan belokan rapi; r2 = jari-jari ujung
    J = jalur(pts, belok, seg); u = None; R = []; n = n * 2 if hd() else min(n, 4 if r < .017 else 5 if r < .036 else 6 if r < .06 else n)
    for i, p in enumerate(J):
        t = (J[min(i + 1, len(J) - 1)] - J[max(i - 1, 0)]).normalized(); u = (t.orthogonal() if u is None else u - t * u.dot(t)).normalized(); v = t.cross(u); q = r + ((r2 or r) - r) * i / (len(J) - 1)
        R.append([tuple(p + (u * math.cos(j / n * 2 * PI) + v * math.sin(j / n * 2 * PI)) * q) for j in range(n)])
    return loft(R, col, jenis, alur=True, **k)
def gelang(pts, arah, r, col, jenis=KARET, r2=None, n=6, **k):   # bingkai: pipa tertutup mengikuti kurva datar; r melebar di bidangnya, r2 menonjol ke arah
    P = [Vector(p) for p in pts]; P = [p for i, p in enumerate(P) if (p - P[i - 1]).length > 1e-5]; w = Vector(arah).normalized(); N = len(P); R = []; n = n * 2 if hd() else 4
    for i in range(N): t = (P[(i + 1) % N] - P[i - 1]).normalized(); u = t.cross(w).normalized(); R.append([tuple(P[i] + u * math.cos(j / n * 2 * PI) * r + w * math.sin(j / n * 2 * PI) * (r2 or r)) for j in range(n)])
    return loft(R + [R[0]], col, jenis, False, alur=True, **k)
def baut(p, arah, r=.018, col='#8d929c', jenis=LOGAM, t=None):   # baut segi enam dengan ring; hanya ada di versi rapat, versi ringan mendapatnya dari peta normal
    if not hd(): return
    t = t or r * .55; w = Vector(arah).normalized(); P = Vector(p); putar([(r * 1.45, -.004), (r * 1.45, t * .25), (r * 1.3, t * .4)], p, arah, col, jenis, n=8); u = (Vector((0, 1, 0)) - w * w.y if abs(w.y) < .9 else Vector((1, 0, 0)) - w * w.x).normalized(); v = w.cross(u); a0 = random.random() * 6
    loft([[tuple(P + w * h + (u * math.cos(a0 + i * PI / 3) + v * math.sin(a0 + i * PI / 3)) * q) for i in range(6)] for q, h in ((r, 0), (r, t), (r * .82, t * 1.25))], col, jenis)
def las(pts, r=.009, col='#6d6862', belok=0):   # manik las: deretan tumpukan logam di sepanjang jalur
    if not hd(): return
    J = jalur(pts, belok) if belok else [Vector(p) for p in pts]; T = [0]
    for a, b in zip(J, J[1:]): T.append(T[-1] + (b - a).length)
    n = max(2, int(T[-1] / (r * .9))); u = None; R = []; m = 8
    for i in range(n * 3 + 1):
        d = i / (n * 3) * T[-1]; k = next(q for q in range(1, len(T)) if T[q] >= d - 1e-9); a, b = J[k - 1], J[k]; p = a.lerp(b, (d - T[k - 1]) / max(1e-9, T[k] - T[k - 1])); t = (b - a).normalized(); u = (t.orthogonal() if u is None else u - t * u.dot(t)).normalized(); v = t.cross(u); q = r * (1.12 if i % 3 == 1 else .82)
        R.append([tuple(p + (u * math.cos(j / m * 2 * PI) + v * math.sin(j / m * 2 * PI)) * q) for j in range(m)])
    loft(R, col, LOGAM)

FONT = os.path.join(DIR, 'huruf.ttf'); FONT = bpy.data.fonts.load(FONT) if os.path.exists(FONT) else None   # taruh huruf tebal pilihan sendiri di model/huruf.ttf; tanpa itu dipakai huruf bawaan Blender
def teks(s, tinggi, m, col, jenis=POLOS, tebal=.012, akhir=''):   # huruf timbul; m = matriks yang membawa bidang (x kanan, y atas, z keluar) ke ruang three.js. Jangan CAT: di halaman ia ikut berwarna sama dengan papannya
    if not hd(): return   # versi ringan mendapat huruf dari tekstur panggang
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = tinggi * 1.45; cu.align_x = cu.align_y = 'CENTER'; cu.extrude = tebal; cu.resolution_u = 8 if hd() else 2
    if FONT: cu.font = FONT
    if hd(): cu.bevel_depth = .002; cu.bevel_resolution = 1
    t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    ys = [v.co.y for v in me.vertices]; xs = [v.co.x for v in me.vertices]; c = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, 0))
    for v in me.vertices: v.co = G(*(m(v.co - c) if callable(m) else m @ (v.co - c)))
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me); return selesai(bm, col, jenis, akhir)
hadap = lambda x, y, z, s=1: Matrix(((0, 0, s, x), (0, 1, 0, y), (-s, 0, 0, z), (0, 0, 0, 1)))   # bidang menghadap +x (s=1) atau -x

def bolong(o, *cut, bevel=0, seg=1, sudut=50):   # potong o dengan benda lain, lalu benda pemotong dibuang; bevel = tumpulkan bibirnya
    for c in cut:
        m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        for L in BAGIAN[hd()].values():
            if c in L: L.remove(c)
        bpy.data.objects.remove(c)
    if bevel: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); tumpul(bm, bevel, seg, sudut); [setattr(f, 'smooth', True) for f in bm.faces]; bm.to_mesh(o.data); bm.free()
    return o
def pahat(objs, voxel, f=None, halus=.12, sisa=0):   # pahatan: satukan beberapa benda jadi satu gumpalan (voxel), haluskan sambungannya selebar `halus` meter, lalu geser tiap titik menurut f(p, n); versi ringan disusutkan sampai `sisa` segitiga
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    L = next(l for l in BAGIAN[hd()].values() if objs[0] in l); [L.remove(o) for o in objs[1:]]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; asal = o.copy(); asal.data = o.data.copy(); bpy.context.scene.collection.objects.link(asal)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True; bpy.ops.object.modifier_apply(modifier='r')
    if halus: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = round((halus / voxel) ** 2) or 1; bpy.ops.object.modifier_apply(modifier='s')   # putaran menurut ukuran voxel: versi rapat dan ringan sama halusnya
    if f:
        me = o.data; N = [v.normal.copy() for v in me.vertices]
        for v, n in zip(me.vertices, N): v.co += n * f(Vector((v.co.x, v.co.z, -v.co.y)), Vector((n.x, n.z, -n.y)))
    if not hd(): m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, sisa / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))); bpy.ops.object.modifier_apply(modifier='d')
    # warna dan jenis dipindahkan kembali dari bentuk asal, titik terdekat
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new(); bm.from_mesh(asal.data); bv = BVHTree.FromBMesh(bm); bm.faces.ensure_lookup_table(); cl = bm.loops.layers.float_color['warna']; jl = bm.faces.layers.float['jenis']
    b2 = bmesh.new(); b2.from_mesh(o.data); c2 = b2.loops.layers.float_color.get('warna') or b2.loops.layers.float_color.new('warna'); j2 = b2.faces.layers.float.get('jenis') or b2.faces.layers.float.new('jenis')
    for q in b2.faces:
        h = bv.find_nearest(q.calc_center_median())[2]; s = bm.faces[h]; q[j2] = s[jl]; q.smooth = True
        for l in q.loops: l[c2] = s.loops[0][cl]
    b2.to_mesh(o.data); b2.free(); bm.free(); bpy.data.objects.remove(asal); return o
gelombang = lambda p, sk, det=3: noise.fractal(p * sk, 1, 2, det)
def halusKurva(P, n):   # Catmull-Rom melalui titik-titik (a,b), n ruas
    P = [Vector(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; m = len(P) - 1
    for i in range(n + 1):
        t = i / n * m; k = min(int(t), m - 1); t -= k; a, b, c, d = Q[k:k + 4]; out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out
