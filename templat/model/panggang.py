# Panggang: detail versi rapat dipindahkan ke tekstur versi ringan, lalu semuanya ditulis sebagai satu GLB. Dijalankan dari bangun.py.
#   warna  = warna dasar; muka yang dicat ditulis kelabu netral supaya warnanya bisa dikalikan di halaman
#   orm    = R celah (AO), G kekasaran, B gabungan: 0 cat - .5 biasa - 1 logam
#   normal = lekuk halus (ruang singgung)
import numpy as np, json, struct
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from bpy_extras.mesh_utils import mesh_linked_uv_islands
import tempfile
KERJA = opsi('--kerja', os.path.join(tempfile.gettempdir(), 'panggang-kendaraan')); os.makedirs(KERJA, exist_ok=True)   # hasil antara: ratusan MB, jangan di folder proyek
NETRAL = .8;   # ATLAS, KELUARGA, dan simetri() ditentukan bangun.py
# JANGKAU (m, boleh ditulis di berkas modelnya) = sejauh mana permukaan versi rapat boleh menonjol di luar versi ringan. Sinar panggang mulai dari situ lalu menembak ke dalam; yang lebih menonjol tidak tertangkap, dan pada lembaran tipis sinarnya tembus ke sisi belakang
def rupa(o, peta=None):   # {titik-titik muka: (jenis, warna)}: bentuk yang sama dengan bahan berbeda bukan kembaran
    J, W = o.data.attributes['jenis'].data, o.data.attributes['warna'].data; return {frozenset(peta[v] if peta else v for v in p.vertices): (round(J[p.index].value), *(round(c, 2) for c in W[p.loop_start].color)) for p in o.data.polygons}
def kembaran(L, M):   # {benda: (sumber, peta titik)}
    K = {}; S = []
    for o in L:
        V = [v.co for v in o.data.vertices]; c = sum(V, Vector()) / len(V); kd = None
        for s, cs, Vs in S if not o.get('unik') else ():
            if s.get('unik') or len(Vs) != len(V) or len(s.data.polygons) != len(o.data.polygons): continue
            for m in M:
                if ((m @ cs) - c).length > 3e-4: continue
                if kd is None: kd = KDTree(len(V)); [kd.insert(v, i) for i, v in enumerate(V)]; kd.balance()
                P = [kd.find(m @ v) for v in Vs]
                peta = {p[1]: i for i, p in enumerate(P)}
                if max(p[2] for p in P) < 4e-4 and len(peta) == len(V) and rupa(o, peta) == rupa(s): K[o] = (s, peta); break
            if o in K: break
        if o not in K: S.append((o, c, V))
    return K, [s[0] for s in S]
ARAH = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(72) for z in ((i + .5) / 36 - 1,)]
def keterbukaan(o, B):   # tiap muka: berapa bagian langit yang terlihat (0 = tertutup benda lain sepenuhnya)
    H = []
    for p in o.data.polygons:
        n = p.normal; c = p.center; S = [(o.data.vertices[v].co - c) * .95 for v in p.vertices]; m = min(8, 1 + int(math.sqrt(p.area) / .05)); lihat = 0; N = 0   # titik uji rapat: muka lebar yang hanya mengintip di celah tidak ikut terbuang
        T = [c] + [c + a * (i / m * (1 - j / i)) + b * (i / m * (j / i)) for a, b in zip(S, S[1:] + S[:1]) for i in range(1, m + 1) for j in range(i)]
        for j, t in enumerate(T):
            for d in ARAH[j % 3::3]:
                if d.dot(n) > .06: N += 1; lihat += all(b.ray_cast(t + n * 5e-4, d, 9)[0] is None for b in B)
        H.append(lihat / max(1, N))
    return H
def pohon(L):
    bm = bmesh.new(); [bm.from_mesh(o.data) for o in L]; b = BVHTree.FromBMesh(bm); bm.free(); return b

def bukaUV():   # buang muka tersembunyi, buka lipatan, tata rapat per atlas; kembaran menumpuk di tempat yang sama
    R = BAGIAN[False]; bodi = pohon(R['bodi']); hasil = {}
    for nama, (px, G_) in ATLAS.items():
        sumber = []; kembar = []
        for g in G_:
            K, S = kembaran(R[g], simetri(g)); B = [pohon(R[g])] + ([bodi] if nama == 'suku' else []); buang = 0; TL = {}
            for o in S:
                H = keterbukaan(o, B); at = o.data.attributes.new('buka', 'FLOAT', 'FACE'); at.data.foreach_set('value', H); TL[o] = [h <= 0 and g[:3] != 'ban' for h in H]; buang += sum(TL[o])
            for o, (s, peta) in K.items():   # samakan urutan muka kembaran, lalu salin nanti
                kunci = {frozenset(p.vertices): p.index for p in s.data.polygons}; F = [kunci[frozenset(peta[v] for v in p.vertices)] for p in o.data.polygons]; kembar.append((o, s, peta, F))
            sumber += S; hasil[g] = (TL, K)
            print(f'  {g}: {len(S)} bentuk, {len(K)} kembar, {buang} muka tersembunyi', flush=True)
        for o in sumber:   # UV pipa sudah ada; sisanya dibuka otomatis
            if 'uv' not in o.data.uv_layers: o.data.uv_layers.new(name='uv'); o['buka'] = 1
        def pilih(L): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
        for o in sumber:   # muka tersembunyi dibuang sebelum dibuka
            TL = hasil[next(g for g in G_ if o in R[g])][0][o]
            if any(TL): bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); il = bm.faces.layers.int.new('asal'); [f.__setitem__(il, f.index) for f in bm.faces]; bmesh.ops.delete(bm, geom=[f for f in bm.faces if TL[f.index]], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free()
        S2 = [o for o in sumber if len(o.data.polygons)]; pilih([o for o in S2 if o.get('buka')]); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, area_weight=.2, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        pilih(S2); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        for o in S2:   # pulau yang jarang terlihat diperkecil
            uv = o.data.uv_layers['uv'].data; bk = o.data.attributes['buka'].data
            for pulau in mesh_linked_uv_islands(o.data):
                A = sum(o.data.polygons[i].area for i in pulau) or 1; h = sum(bk[i].value * o.data.polygons[i].area for i in pulau) / A; bawah = sum(max(0, -o.data.polygons[i].normal.z) * o.data.polygons[i].area for i in pulau) / A if nama != 'roda' else 0
                k = (.45 + .55 * min(1, h / .30)) * (1 - .45 * bawah) * o.get('kuat', 1); L = [l for i in pulau for l in o.data.polygons[i].loop_indices]; c = sum((uv[l].uv for l in L), Vector((0, 0))) / len(L)
                for l in L: uv[l].uv = c + (uv[l].uv - c) * k
        pilih(S2); t = time.time(); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=(5 if px > 1024 else 4) / px, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
        luas = sum(abs(sum(a.x * b.y - b.x * a.y for a, b in zip(P, P[1:] + P[:1]))) / 2 for o in S2 for p in o.data.polygons for P in [[o.data.uv_layers['uv'].data[l].uv for l in p.loop_indices]]); jam(f'atlas {nama}: {len(S2)} benda, terisi {luas:.0%}, tata {time.time() - t:.0f} dtk')
        for o, s, peta, F in kembar:   # salin UV sumber ke kembarannya, digeser +1 supaya tidak ikut terpanggang
            if 'uv' not in o.data.uv_layers: o.data.uv_layers.new(name='uv')
            asal = {a.value: i for i, a in enumerate(s.data.attributes['asal'].data)} if 'asal' in s.data.attributes else {i: i for i in range(len(s.data.polygons))}; uo, us = o.data.uv_layers['uv'].data, s.data.uv_layers['uv'].data; mati = set()
            for p, f in zip(o.data.polygons, F):
                if f not in asal: mati.add(p.index); continue
                q = s.data.polygons[asal[f]]; T = {v: us[l].uv for v, l in zip(q.vertices, q.loop_indices)}
                for v, l in zip(p.vertices, p.loop_indices): uo[l].uv = T[peta[v]] + Vector((1, 0))
            if mati: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index in mati], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free()

def bahanPanggang(debuTinggi):   # tiga keluaran dari bahan yang sama; dipilih dengan menyambung ulang
    m, k = bahan(debuTinggi=debuTinggi); T, N, L = k['T'], k['N'], k['L']; e1, e2, d, o = N('ShaderNodeEmission'), N('ShaderNodeEmission'), N('ShaderNodeBsdfDiffuse'), N('ShaderNodeOutputMaterial')
    L(k['netral'], e1.inputs[0]); c = N('ShaderNodeCombineColor'); mt = lambda op, a, b: (lambda n: ([L(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b))], n.outputs[0])[1])(N('ShaderNodeMath', operation=op))
    L(k['ao'](.35, s=8), c.inputs[0]); L(k['kasar'], c.inputs[1]); L(mt('ADD', .5, mt('MULTIPLY', .5, mt('SUBTRACT', k['logam'], k['cat']))), c.inputs[2]); L(c.outputs[0], e2.inputs[0]); L(k['nrm'], d.inputs['Normal'])
    return m, {'warna': e1, 'orm': e2, 'normal': d}, o
def panggang():
    HD[0] = False; random.seed(5); [f() for f in SUSUN.values()]; jam('versi ringan'); bukaUV(); RINGAN = {}
    for n, L in list(BAGIAN[False].items()):
        if n == '_' or not L: continue
        L = [o for o in L if len(o.data.polygons)]; [o.data.uv_layers.new(name='uv') for o in L if 'uv' not in o.data.uv_layers]
        for o in L: o.data.uv_layers.active = o.data.uv_layers['uv']; [o.data.attributes.remove(o.data.attributes[a]) for a in ('asal', 'buka') if a in o.data.attributes]
        RINGAN[n] = gabung(L, 'R-' + n, True)
    print('SEGITIGA', {n: segitiga(o) for n, o in RINGAN.items()}, sum(segitiga(o) for o in RINGAN.values()), flush=True)
    HD[0] = True; random.seed(5); [f() for f in SUSUN.values()]; jam('versi rapat')
    RAPAT = {n: gabung(L, 'H-' + n) for n, L in list(BAGIAN[True].items()) if L and n != '_' and not n.endswith('-k')}; print('SEGITIGA RAPAT', sum(segitiga(o) for o in RAPAT.values()), flush=True); jam('gabung')
    gpu(); SC.render.bake.use_selected_to_active = True; SC.render.bake.margin = 0; SC.render.bake.use_clear = False; SC.render.bake.normal_space = 'TANGENT'; SC.cycles.use_denoising = False
    for o in SC.objects: o.hide_render = True
    W = KERJA; hanya = opsi('--atlas', ','.join(ATLAS)).split(','); lipat = int(opsi('--lipat', 2)); smp = float(opsi('--sampel', .4))
    for nama in hanya:
        px, G_ = ATLAS[nama]; m, keluar, out = bahanPanggang(nama != 'roda'); datar, keluarD, outD = bahanPanggang(False)
        for pas in ('warna', 'orm', 'normal'):
            n = px * lipat; img = bpy.data.images.new(f'{nama}-{pas}', n, n, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; img.pixels.foreach_set(np.full(n * n * 4, -1, np.float32))
            for mm, kk, oo in ((m, keluar, out), (datar, keluarD, outD)): mm.node_tree.links.new(kk[pas].outputs[0], oo.inputs[0])
            for g in G_:
                H, Lp = RAPAT[g], RINGAN[g]; lokal = nama == 'roda'; H.data.materials.clear(); H.data.materials.append(datar if lokal else m); b = Lp.data.materials
                if not b: q = bpy.data.materials.new('r-' + g); q.use_nodes = True; b.append(q); ti = q.node_tree.nodes.new('ShaderNodeTexImage'); ti.name = 'sasaran'
                q = b[0]; ti = q.node_tree.nodes['sasaran']; ti.image = img; q.node_tree.nodes.active = ti; H.hide_render = Lp.hide_render = False; konteks = nama == 'suku'; RAPAT['bodi'].hide_render = not (g == 'bodi' or konteks)
                if konteks and not RAPAT['bodi'].data.materials: RAPAT['bodi'].data.materials.append(m)
                bpy.ops.object.select_all(action='DESELECT'); H.select_set(True); Lp.select_set(True); bpy.context.view_layer.objects.active = Lp; SC.cycles.samples = max(1, round({'warna': 14, 'orm': 24, 'normal': 14}[pas] * smp))
                ex = globals().get('JANGKAU', .020 if g == 'bodi' or nama == 'roda' else .014); bpy.ops.object.bake(type='NORMAL' if pas == 'normal' else 'EMIT', use_selected_to_active=True, cage_extrusion=ex, max_ray_distance=0, margin=0, use_clear=False); H.hide_render = Lp.hide_render = True; RAPAT['bodi'].hide_render = True
            a = np.empty(n * n * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(n, n, 4)[..., :3]; np.save(os.path.join(W, f'{nama}-{pas}.npy'), a.astype(np.float16)); bpy.data.images.remove(img); jam(f'panggang {nama} {pas}')
    simpanGeometri(RINGAN, W); jam('geometri')

def simpanGeometri(RINGAN, W):   # titik unik per kelompok, sudah dalam ruang three.js
    D = {}
    for n, o in RINGAN.items():
        me = o.data; kaca = n.endswith('-k'); kaca or me.calc_tangents(uvmap='uv'); L = len(me.loops); vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[vi]
        N = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); ke = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); kol = [ke(P), ke(N)]
        if not kaca:
            U = np.empty(L * 2, np.float32); me.uv_layers['uv'].data.foreach_get('uv', U); U = U.reshape(-1, 2); U[:, 0] -= np.repeat((U.reshape(-1, 3, 2)[:, :, 0].mean(1) > 1).astype(np.float32), 3); Tn = np.empty(L * 3, np.float32); me.loops.foreach_get('tangent', Tn); sg = np.empty(L, np.float32); me.loops.foreach_get('bitangent_sign', sg)
            warna = np.empty(L * 4, np.float32); me.attributes['warna'].data.foreach_get('color', warna); warna = warna.reshape(-1, 4)[:, :3]; jn = np.empty(len(me.polygons), np.float32); me.attributes['jenis'].data.foreach_get('value', jn); jn = np.repeat(np.round(jn).astype(int), 3); K = np.zeros((L, 3), np.float32)
            for h, i in KELUARGA.items(): K[(np.abs(warna - np.array(hexc(h), np.float32)).max(1) < .004) & (jn == CAT), i] = 1
            K[jn == NYALA] = 1; K[jn == BARA] = (1, 1, 0); kol += [U, ke(Tn.reshape(-1, 3)), sg[:, None], K]
        D[n] = np.concatenate(kol, 1)
    np.savez_compressed(os.path.join(W, 'geometri.npz'), **D)

def penuhi(a, ada):   # isi celah antar pulau dari tetangganya (piramida), supaya tepi pulau tidak bocor
    if ada.all() or a.shape[0] < 2: return a
    n = a.shape[0] // 2; s = lambda x: x.reshape(n, 2, n, 2, -1).sum((1, 3)); w = ada[..., None].astype(np.float32); ws = s(w); c = penuhi(s(a * w) / np.maximum(ws, 1), ws[..., 0] > 0); return np.where(ada[..., None], a, c.repeat(2, 0).repeat(2, 1))
kecil = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3))
def ekspor():   # tekstur diperkecil dan ditulis WebP, geometri dibulatkan (KHR_mesh_quantization), semuanya jadi satu GLB
    W = KERJA; biner = bytearray(); V = []; A = []; J = dict(asset=dict(version='2.0', generator='model/bangun.py'), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], images=[], textures=[], materials=[], meshes=[], nodes=[])
    def potong(b, target=None): biner.extend(b'\0' * (-len(biner) % 4)); V.append(dict(buffer=0, byteOffset=len(biner), byteLength=len(b), **({'target': target} if target else {}))); biner.extend(b); return len(V) - 1
    for nama, (px, G_) in ATLAS.items():
        t = {}
        for pas, mutu in (('warna', 86), ('orm', 86), ('normal', 90)):
            a = np.load(os.path.join(W, f'{nama}-{pas}.npy')).astype(np.float32); ada = a.min(-1) > -.5
            if pas == 'normal': v = a * 2 - 1; v *= np.where(v[..., 2:] < -.2, -1, 1); v[..., 2] = np.maximum(v[..., 2], .08); a = np.where(ada[..., None], v * .5 + .5, a)   # sinar yang mengenai sisi dalam lembaran tipis: dibalik
            a = penuhi(a, ada); target = px // 2 if pas == 'orm' and px > 1024 else px
            while a.shape[0] > target: a = kecil(a)
            if pas == 'warna': a = np.clip(a, 0, 1); a = np.where(a > .0031308, 1.055 * a ** (1 / 2.4) - .055, a * 12.92)
            if pas == 'normal': v = a * 2 - 1; a = v / np.maximum(1e-6, np.linalg.norm(v, axis=-1, keepdims=True)) * .5 + .5
            n = a.shape[0]; im = bpy.data.images.new(nama + pas, n, n, alpha=False); im.colorspace_settings.name = 'sRGB' if pas == 'warna' else 'Non-Color'; im.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), np.ones((n, n, 1), np.float32)], -1).ravel().astype(np.float32)); f = os.path.join(W, f'{nama}-{pas}.webp'); im.file_format = 'WEBP'; im.save(filepath=f, quality=mutu); b = open(f, 'rb').read(); print(f'  {nama}-{pas} {n} px {len(b) // 1024} KB')
            J['images'].append(dict(name=f'{nama}-{pas}', mimeType='image/webp', bufferView=potong(b))); J['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(J['images']) - 1)))); t[pas] = dict(index=len(J['textures']) - 1)
        J['materials'].append(dict(name=nama, pbrMetallicRoughness=dict(baseColorTexture=t['warna'], metallicRoughnessTexture=t['orm']), normalTexture=t['normal'], occlusionTexture=t['orm']))
    D = np.load(os.path.join(W, 'geometri.npz')); total = 0
    for n in D.files:
        d = D[n]; P = d[:, :3]; lo, hi = P.min(0), P.max(0); c, sk = (lo + hi) / 2, float((hi - lo).max() / 2) or 1; q = lambda a, m, t: np.clip(np.round(a * m), -m if t in (np.int8, np.int16) else 0, m).astype(t); nol = lambda k, t: np.zeros((len(d), k), t)
        kol = [('POSITION', np.concatenate([q((P - c) / sk, 32767, np.int16), nol(1, np.int16)], 1), 5122, 'VEC3', True), ('NORMAL', np.concatenate([q(d[:, 3:6], 32767, np.int16), nol(1, np.int16)], 1), 5122, 'VEC3', True)]
        if d.shape[1] > 6: kol += [('TEXCOORD_0', q(np.stack([d[:, 6], 1 - d[:, 7]], 1), 65535, np.uint16), 5123, 'VEC2', True), ('TANGENT', q(d[:, 8:12], 127, np.int8), 5120, 'VEC4', True), ('COLOR_0', np.concatenate([q(d[:, 12:15], 255, np.uint8), nol(1, np.uint8)], 1), 5121, 'VEC4', True)]
        baris = np.concatenate([k[1].view(np.uint8).reshape(len(d), -1) for k in kol], 1); _, satu, balik = np.unique(baris, axis=0, return_index=True, return_inverse=True); urut = np.argsort(np.argsort(satu)); idx = urut[balik.ravel()].astype(np.uint16 if len(satu) < 65536 else np.uint32); satu = np.sort(satu); total += len(idx) // 3; at = {}
        for nm, a, ct, tp, nr in kol:
            a = a[satu]; v = dict(bufferView=potong(a.tobytes(), 34962), componentType=ct, count=len(a), type=tp, normalized=nr); V[-1]['byteStride'] = a.dtype.itemsize * a.shape[1]
            if nm == 'POSITION': v['min'], v['max'] = [int(x) for x in a[:, :3].min(0)], [int(x) for x in a[:, :3].max(0)]
            A.append(v); at[nm] = len(A) - 1
        A.append(dict(bufferView=potong(idx.tobytes(), 34963), componentType=5123 if idx.dtype == np.uint16 else 5125, count=len(idx), type='SCALAR')); pr = dict(attributes=at, indices=len(A) - 1); g = next((i for i, (px, G_) in enumerate(ATLAS.values()) if n in G_), None)
        if g is not None: pr['material'] = g
        J['meshes'].append(dict(name=n, primitives=[pr])); J['nodes'].append(dict(name=n, mesh=len(J['meshes']) - 1, translation=[float(x) for x in c], scale=[sk] * 3))
    biner.extend(b'\0' * (-len(biner) % 4)); J.update(accessors=A, bufferViews=V, buffers=[dict(byteLength=len(biner))], scene=0, scenes=[dict(nodes=list(range(len(J['nodes']))), extras=dict(cat=[CAT1, CAT2, CAT3]))])
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); keluar = opsi('--glb'); open(keluar, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(js) + len(biner), len(js), 0x4E4F534A) + js + struct.pack('<II', len(biner), 0x004E4942) + biner); jam(f'{keluar}: {(28 + len(js) + len(biner)) / 1048576:.2f} MB, {total} segitiga')
