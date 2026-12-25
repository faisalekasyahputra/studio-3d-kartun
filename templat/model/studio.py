# Bahan nyata (cat, baja, karet, kayu, kain, kulit, kaca) dan studio foto. Dijalankan dari bangun.py.
def jaring(nama):
    m = bpy.data.materials.new(nama); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); L = T.links.new
    def N(t, **k):
        n = T.nodes.new(t); [setattr(n, a, b) for a, b in k.items()]; return n
    def isi_(n, i, v): L(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', (*v, 1) if isinstance(v, tuple) and len(v) == 3 and n.inputs[i].type == 'RGBA' else v)
    def mat(op, a, b=None, c=None, clamp=False):
        n = N('ShaderNodeMath', operation=op, use_clamp=clamp); [isi_(n, i, v) for i, v in enumerate((a, b, c)) if v is not None]; return n.outputs[0]
    def mix(f, a, b, mode='MIX'): n = N('ShaderNodeMix', data_type='RGBA', blend_type=mode); [isi_(n, i, v) for i, v in ((0, f), (6, a), (7, b))]; return n.outputs[2]
    def ramp(v, a, b, c=0, d=1): n = N('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); [isi_(n, i, q) for i, q in enumerate((v, a, b, c, d))]; return n.outputs[0]
    return m, T, N, L, mat, mix, ramp
NETRAL = .8   # kelabu pengganti cat di tekstur panggang
lin = lambda h: tuple(((c + .055) / 1.055) ** 2.4 if c > .04 else c / 12.92 for c in hexc(h))

def bahan(lokal=False, debu=1.0, debuTinggi=True):
    m, T, N, L, mat, mix, ramp = jaring('nyata')
    at = N('ShaderNodeAttribute', attribute_name='warna'); g = N('ShaderNodeGamma'); L(at.outputs[0], g.inputs[0]); g.inputs[1].default_value = 2.2; col0 = g.outputs[0]
    jn = N('ShaderNodeAttribute', attribute_name='jenis').outputs[2]; apa = lambda *k: (lambda v: v[0] if len(v) == 1 else mat('ADD', v[0], v[1] if len(v) == 2 else mat('ADD', v[1], v[2]), clamp=True))([mat('COMPARE', jn, q, .3) for q in k])
    pos = N('ShaderNodeTexCoord').outputs[3]; sep = N('ShaderNodeSeparateXYZ'); L(pos, sep.inputs[0]); geo = N('ShaderNodeNewGeometry')
    def bising(sk, det=3, skala=None, jenis='ShaderNodeTexNoise', kasar=.5):
        n = N(jenis); n.inputs['Scale'].default_value = sk
        if jenis == 'ShaderNodeTexNoise': n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = kasar
        if skala: mp = N('ShaderNodeMapping'); L(skala, mp.inputs['Scale']) if hasattr(skala, 'links') else setattr(mp.inputs['Scale'], 'default_value', skala); L(pos, mp.inputs[0]); L(mp.outputs[0], n.inputs[0])
        else: L(pos, n.inputs[0])
        return n.outputs[0]
    def ao(d, dalam=False, s=6): n = N('ShaderNodeAmbientOcclusion', inside=dalam, samples=s, only_local=lokal or dalam); n.inputs['Distance'].default_value = d; return n.outputs[1]
    cat_, logam, kain, polos, karet, krom, bulu, kulit = (apa(k) for k in (CAT, LOGAM, KAIN, POLOS, KARET, KROM, BULU, KULIT)); kayu = apa(KAYU, KAYUZ, KAYUY)
    celah = ao(.10); nt = N('ShaderNodeBevel', samples=8); nt.inputs[0].default_value = .010; dt = N('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(nt.outputs[0], dt.inputs[0]); L(geo.outputs[1], dt.inputs[1]); tepi = mat('MULTIPLY', mat('SUBTRACT', 1, dt.outputs[1], clamp=True), ramp(celah, .72, .90)); b1, b2, b3 = bising(3.2, 4), bising(14, 5), bising(55, 4)
    # warna dasar
    def arah(sk, d, a, b): v = N('ShaderNodeCombineXYZ'); [L(mat('MULTIPLY_ADD', apa(j), a - b, b), v.inputs[i]) for i, j in enumerate((KAYU, KAYUZ, KAYUY))]; return bising(sk, d, v.outputs[0])   # bising ditarik memanjang searah serat tiap jenis kayu
    serat = arah(5, 5, .35, 9); urat = arah(26, 4, .12, 5)
    aus = mat('MULTIPLY', mat('MULTIPLY', ramp(tepi, .03, .12), ramp(b2, .57, .64)), cat_)   # cat terkelupas tipis di tepi sampai logam terlihat, hanya di sudut yang sering terbentur
    dbk = mat('MULTIPLY', mat('SUBTRACT', 1, ramp(sep.outputs[2], -.45, .30)), ramp(bising(4.5, 5), .36, .70)) if debuTinggi else 0.0; dcl = mat('MULTIPLY', mat('SUBTRACT', 1, ramp(celah, .25, .85)), ramp(b1, .3, .62, .15, .7))   # debu jalan: naik dari bawah dan mengendap di celah
    db = mat('MULTIPLY', mat('ADD', mat('MULTIPLY', dbk, .34), mat('MULTIPLY', dcl, .20), clamp=True), debu); db = mat('MULTIPLY', db, mat('SUBTRACT', 1, mat('ADD', mat('MULTIPLY', bulu, .8), mat('MULTIPLY', karet, .62))))
    def dasarWarna(col):
        col = mix(mat('MULTIPLY', kayu, ramp(serat, .38, .66, 0, .62)), col, lin('#4f2d16')); col = mix(mat('MULTIPLY', kayu, ramp(urat, .52, .70, 0, .55)), col, lin('#2f1a0d'))
        col = mix(mat('MULTIPLY', mat('ADD', kain, kulit, clamp=True), ramp(b2, .35, .7, .0, .22)), col, (.12, .07, .04)); col = mix(mat('MULTIPLY', bulu, ramp(bising(60, 3), .38, .66, 0, .5)), col, (.03, .018, .012)); col = mix(mat('MULTIPLY', logam, ramp(b1, .35, .7, 0, .28)), col, (.10, .09, .085))
        col = mix(mat('MULTIPLY', aus, .85), col, lin('#8c8f94')); col = mix(db, col, lin('#a98257')); return mix(mat('SUBTRACT', 1, ramp(celah, .05, .75)), col, mix(1.0, col, (.42, .38, .36), 'MULTIPLY'))
    def sama(h): v = N('ShaderNodeVectorMath', operation='DISTANCE'); L(col0, v.inputs[0]); v.inputs[1].default_value = tuple(c ** 2.2 for c in hexc(h)); return mat('LESS_THAN', v.outputs[1], .01)
    keluarga = mat('MULTIPLY', cat_, mat('ADD', mat('ADD', sama(CAT1), sama(CAT1G)), mat('ADD', sama(CAT2), sama(CAT3)), clamp=True)); col = dasarWarna(col0); g2 = mat('SUBTRACT', 1, mat('MULTIPLY', sama(CAT1G), .52)); ab = N('ShaderNodeCombineColor'); [L(mat('MULTIPLY', g2, NETRAL), ab.inputs[i]) for i in range(3)]; netral = dasarWarna(mix(keluarga, col0, ab.outputs[0]))
    # kekasaran dan logam
    ks = 0
    for k, v in ((cat_, .24), (logam, .38), (kayu, .62), (kain, .85), (polos, .42), (karet, .74), (krom, .07), (bulu, .95), (kulit, .46)): ks = mat('ADD', ks, mat('MULTIPLY', k, v))
    ks = mat('ADD', ks, mat('MULTIPLY', mat('SUBTRACT', b2, .5), .16)); ks = mat('ADD', ks, mat('MULTIPLY', db, .5), clamp=True); ks = mat('MAXIMUM', ks, mat('MULTIPLY', aus, .5)); lg = mat('MULTIPLY', mat('ADD', mat('ADD', logam, krom), aus, clamp=True), mat('SUBTRACT', 1, mat('MULTIPLY', db, .9)), clamp=True)
    # permukaan halus: gelombang pelat, kulit jeruk, serat, anyaman, pori karet
    def bump(h, d, s=1.0, n=None): b = N('ShaderNodeBump'); b.inputs['Strength'].default_value = s; b.inputs['Distance'].default_value = d; L(h, b.inputs['Height']); (n and L(n, b.inputs['Normal'])); return b.outputs[0]
    any_ = N('ShaderNodeTexMagic', turbulence_depth=0); any_.inputs['Scale'].default_value = 130; L(pos, any_.inputs[0]); vor = bising(38, jenis='ShaderNodeTexVoronoi')
    h = mat('MULTIPLY', cat_, mat('ADD', mat('MULTIPLY', bising(2.6, 2), .0060), mat('MULTIPLY', bising(420, 1), .00004)))
    for k, v, a in ((logam, bising(30, 4), .0012), (kayu, serat, .0040), (kayu, urat, .0022), (kain, b3, .0010), (karet, bising(120, 3), .0007), (kulit, vor, .0030), (bulu, bising(90, 4, (1, 1, 2.2)), .0070)): h = mat('ADD', h, mat('MULTIPLY', mat('MULTIPLY', k, v), a))
    nb = N('ShaderNodeBevel', samples=6); nb.inputs[0].default_value = .004; nrm = bump(h, 1.0, 1.0, nb.outputs[0])
    return m, dict(T=T, N=N, L=L, col=col, netral=netral, kasar=ks, logam=lg, nrm=nrm, cat=mat('MULTIPLY', keluarga, mat('SUBTRACT', 1, mat('MULTIPLY', aus, .85))), kilap=mat('MULTIPLY', cat_, mat('SUBTRACT', 1, mat('MAXIMUM', aus, db))), ao=ao)

def bahanLihat():
    m, k = bahan(); N, L = k['N'], k['L']; b = N('ShaderNodeBsdfPrincipled'); L(k['col'], b.inputs['Base Color']); L(k['kasar'], b.inputs['Roughness']); L(k['logam'], b.inputs['Metallic']); L(k['nrm'], b.inputs['Normal']); L(k['kilap'], b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .05
    o = N('ShaderNodeOutputMaterial'); L(b.outputs[0], o.inputs[0]); return m
def bahanKaca(tint=(.88, .94, .93)):
    m, T, N, L, mat, mix, ramp = jaring('kaca'); f = N('ShaderNodeFresnel'); f.inputs[0].default_value = 1.5; t = N('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*tint, 1); g = N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; x = N('ShaderNodeMixShader'); L(mat('MULTIPLY', f.outputs[0], .5), x.inputs[0]); L(t.outputs[0], x.inputs[1]); L(g.outputs[0], x.inputs[2]); o = N('ShaderNodeOutputMaterial'); L(x.outputs[0], o.inputs[0]); return m
def bahanNyala(k=2.6):
    m, T, N, L, mat, mix, ramp = jaring('nyala'); at = N('ShaderNodeAttribute', attribute_name='warna'); g = N('ShaderNodeGamma'); L(at.outputs[0], g.inputs[0]); g.inputs[1].default_value = 2.2; e = N('ShaderNodeEmission'); L(g.outputs[0], e.inputs[0]); e.inputs[1].default_value = k; o = N('ShaderNodeOutputMaterial'); L(e.outputs[0], o.inputs[0]); return m
def satuWarna(v, nyala):   # tanah liat (bentuk tanpa warna) atau siluet hitam
    m, T, N, L, *_ = jaring('satu'); b = N('ShaderNodeEmission' if nyala else 'ShaderNodeBsdfPrincipled'); b.inputs[0].default_value = (v, v, v, 1); o = N('ShaderNodeOutputMaterial'); L(b.outputs[0], o.inputs[0]); return m

SC = bpy.context.scene
def gpu():
    SC.render.engine = 'CYCLES'
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in () if '--cpu' in ARG else ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: pr.compute_device_type = t; pr.get_devices()
        except Exception: continue
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            SC.cycles.device = 'GPU'; print('Kartu grafis:', t); return
    SC.cycles.device = 'CPU'; print('Memakai CPU: jauh lebih lama daripada kartu grafis')
def gabung(L, nama, segitigakan=False):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = nama
    if segitigakan: bm = bmesh.new(); bm.from_mesh(o.data); nama[2:5] in ('ban', 'vel', 'rem') and bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY'); bm.to_mesh(o.data); bm.free()
    o.data.set_sharp_from_angle(angle=math.radians(50)); m = o.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; bpy.ops.object.modifier_apply(modifier='w'); return o
def segitiga(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

def studio(lantai=-1.06):
    def luas(p, ke, w, h, daya, warna=(1, 1, 1)):
        l = bpy.data.lights.new('softbox', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = w, h, daya, warna; o = bpy.data.objects.new('softbox', l); SC.collection.objects.link(o); o.location = G(*p); o.rotation_euler = (G(*ke) - G(*p)).to_track_quat('-Z', 'Y').to_euler()
    luas((.4, 6.2, 1.0), (.2, 0, 0), 7.5, 3.4, 620, (1, .97, .92)); luas((6.5, 2.6, 5.6), (.6, .4, 0), 3.2, 2.6, 330, (1, .95, .88)); luas((-6.8, 3.0, 4.6), (-.6, .5, 0), 1.6, 4.2, 300, (.80, .90, 1)); luas((4.5, 3.2, -6.5), (.4, .7, 0), 5.0, 1.6, 420, (.85, .93, 1)); luas((-6, 2.4, -5), (0, .6, 0), 3, 2, 240, (1, .86, .70))
    l = bpy.data.lights.new('kabin', 'POINT'); l.energy = 0 if BENDA else 9; l.color = (1, .93, .82); l.shadow_soft_size = .2; o = bpy.data.objects.new('kabin', l); SC.collection.objects.link(o); o.location = G(.72, 1.78, .25)
    # latar mulus melengkung
    bm = bmesh.new(); prof = [(0, 0), (15, 0)] + [(15 + math.sin(a) * 6, 6 - math.cos(a) * 6) for a in (i / 16 * PI / 2 for i in range(1, 17))] + [(21, 22)]; R = [[bm.verts.new((math.cos(t) * max(r, 1e-3), math.sin(t) * max(r, 1e-3), lantai + y)) for r, y in prof] for t in (i / 96 * 2 * PI for i in range(96))]
    for j in range(96):
        for i in range(len(prof) - 1): bm.faces.new((R[j][i], R[(j + 1) % 96][i], R[(j + 1) % 96][i + 1], R[j][i + 1])).smooth = True
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('latar'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('latar', me); SC.collection.objects.link(o)
    m, T, N, L, mat, mix, ramp = jaring('latar'); b = N('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (.30, .325, .345, 1); b.inputs['Roughness'].default_value = .42; ot = N('ShaderNodeOutputMaterial'); L(b.outputs[0], ot.inputs[0]); me.materials.append(m)
    SC.world = bpy.data.worlds.new('w'); SC.world.use_nodes = True; SC.world.node_tree.nodes['Background'].inputs[0].default_value = (.10, .12, .15, 1); SC.world.node_tree.nodes['Background'].inputs[1].default_value = .55
    SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'; SC.view_settings.exposure = float(opsi('--terang', 0))
PANDANG = {'depan34': (10.8, 2.1, 7.2), 'samping': (.08, 1.35, 13.6), 'depan': (13.4, 1.3, 0), 'belakang34': (-8.8, 3.1, 8.6), 'jauh': (-3.9, 3.3, 13.4), 'dekat': (5.4, 1.9, 4.6), 'wajah': (3.6, 1.5, 6.4)}
def foto(nama, ke, w=1280, h=720, lens=60, target=(0, .72, 0), skala=1, sampel=64):
    cam = SC.camera or bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); SC.camera is None and SC.collection.objects.link(cam); SC.camera = cam; cam.data.lens = lens; cam.location = G(*(Vector(target) + (Vector(PANDANG[nama]) - Vector((0, .72, 0))) * skala)); cam.rotation_euler = (G(*target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    SC.cycles.samples = sampel; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y, SC.render.resolution_percentage = w, h, 100; SC.render.filepath = ke; bpy.ops.render.render(write_still=True)
