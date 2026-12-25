# Merapikan tokoh bertulang hasil Meshy untuk web: satu jaring, warna rata berpalet kecil, tekstur 1024 WebP, tanpa animasi bawaan.
#   blender -b --factory-startup --python model/tokoh.py -- <rig.glb> <keluaran.glb> [--warna 16] [--foto gambar.png]
#   node model/kemas.mjs <nama> <keluaran.glb> public/tokoh/<nama>.glb
# --warna = banyaknya warna palet (0 = tekstur asli hanya dihaluskan). Terlalu kecil: bagian mungil seperti pupil ikut hilang.
import bpy, sys, numpy as np
ARG = sys.argv[sys.argv.index('--') + 1:]; asal, ke = ARG[:2]; opsi = lambda k, d: ARG[ARG.index(k) + 1] if k in ARG else d; WARNA = int(opsi('--warna', 16))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=asal)
A = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); O = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); A.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
for o in list(bpy.data.objects):
    if o not in (A, O): bpy.data.objects.remove(o)   # impor GLB menambahkan bola penanda tulang
bsdf = next(n for n in O.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); img = bsdf.inputs['Base Color'].links[0].from_node.image; img.scale(1024, 1024); R = 1024
px = np.empty(R * R * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(R, R, 4)[..., :3].copy()
for lebar in (1, 2, 3):   # menghaluskan coretan tanpa mengaburkan batas warna
    S, B = px.copy(), np.ones((R, R, 1), np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if dx or dy: g = np.roll(px, (dy * lebar, dx * lebar), (0, 1)); w = np.exp(-((g - px) ** 2).sum(-1, keepdims=True) / .012 - (dx * dx + dy * dy) / 5); S += g * w; B += w
    px = S / B
if WARNA:
    uv = np.empty(len(O.data.loops) * 2, np.float32); O.data.uv_layers.active.data.foreach_get('uv', uv); t = (uv.reshape(-1, 3, 2) % 1 * R).astype(int).clip(0, R - 1); r = np.random.default_rng(1); w = r.dirichlet((1, 1, 1), len(t)); q = (t * w[..., None]).sum(1).astype(int); C = px[q[:, 1], q[:, 0]]   # contoh warna hanya dari permukaan tokoh, bukan latar tekstur
    P = [np.median(C, 0)]
    for _ in range(WARNA - 1): d = np.min([((C - p) ** 2).sum(1) for p in P], 0); P.append(C[np.argsort(d)[-max(1, len(C) // 400)]])   # warna berikutnya = yang paling beda dari palet sejauh ini
    P = np.array(P)
    for _ in range(12): m = np.argmin([((C - p) ** 2).sum(1) for p in P], 0); P = np.array([C[m == i].mean(0) if (m == i).any() else p for i, p in enumerate(P)])
    d = np.stack([((px - p) ** 2).sum(-1) for p in P], -1); b = np.exp(-(d - d.min(-1, keepdims=True)) / .0016); lukis = (b / b.sum(-1, keepdims=True)) @ P
    px = lukis * (1 + .3 * np.clip((px - lukis).mean(-1, keepdims=True) * 2.2, -.3, .3)); print('PALET', ['#%02x%02x%02x' % tuple(int(v * 255) for v in p) for p in P])
k = px.mean(-1, keepdims=True); px = np.clip(k + (px - k) * 1.12, 0, 1); img.pixels.foreach_set(np.concatenate([px, np.ones((R, R, 1))], -1).astype(np.float32).ravel()); img.pack()
nt = O.data.materials[0].node_tree   # satu tekstur warna saja, permukaan kesat
for s in ('Normal', 'Metallic', 'Roughness', 'Emission Color'): [nt.links.remove(l) for l in list(bsdf.inputs[s].links)]
bsdf.inputs['Metallic'].default_value = 0; bsdf.inputs['Roughness'].default_value = .85; bsdf.inputs['Emission Strength'].default_value = 0
bpy.ops.export_scene.gltf(filepath=ke, export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_animations=False, export_tangents=False, export_yup=True, export_skins=True); print('JADI', ke, len(O.data.polygons), 'segitiga', len(A.data.bones), 'tulang')
if '--foto' in ARG:   # depan dan samping berdampingan
    import math; from mathutils import Vector
    sc = bpy.context.scene; W = [O.matrix_world @ Vector(c) for c in O.bound_box]; t = max(v.z for v in W); sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.display.shading.show_object_outline = True; sc.view_settings.view_transform = 'Standard'
    A.hide_render = True; c = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = t * 1.15; sc.render.resolution_x = sc.render.resolution_y = 700; hasil = []
    for a in (0, 90): c.location = (math.sin(math.radians(a)) * 9, -math.cos(math.radians(a)) * 9, t / 2); c.rotation_euler = (math.pi / 2, 0, math.radians(a)); f = opsi('--foto', '') + ('' if not a else '.samping.png'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); hasil.append(f)
    print('FOTO', *hasil)
