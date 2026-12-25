# Membangun satu model: benda bebas dari model/benda/<id>.py, atau kendaraan dari model/kendaraan/<id>.py (ukurannya dibaca dari src/kendaraan.js). Panduannya: references/geometri.md.
#   blender --background --factory-startup --python model/bangun.py -- <id> --lihat [--sudut depan34,samping] [--hitam | --liat] [--ringan] [--ukuran 960x540] [--sampel 32] --foto FOLDER     kendaraan juga: [--sopir] [--tumbukan]
#   blender --background --factory-startup --python model/bangun.py -- <id> --panggang [--lipat 1 --sampel .15 uji cepat] [--cpu]    menulis model/sumber/<jenis>/<id>.glb
#   node model/kemas.mjs <id>                                                                                                menulis public/<jenis>/<id>.glb
import bpy, bmesh, math, os, re, sys, random, time, json, subprocess, tempfile, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
from alat import *
import alat
T0 = time.time(); jam = lambda s: print(f'{time.time() - T0:6.1f} dtk  {s}', flush=True)
ARG = sys.argv[sys.argv.index('--') + 1:]; ID = ARG[0]
opsi = lambda k, d=None: ARG[ARG.index(k) + 1] if k in ARG else d
if '--kerja' not in ARG: ARG += ['--kerja', os.path.join(tempfile.gettempdir(), f'panggang-{ID}-{zlib.crc32(DIR.encode()):08x}')]   # angka di belakangnya dari alamat proyek: dua proyek dengan nama benda yang sama tidak saling menimpa
BENDA = os.path.exists(os.path.join(DIR, 'benda', ID + '.py')); FOLDER = 'benda' if BENDA else 'kendaraan'
if '--glb' not in ARG: ARG += ['--glb', os.path.join(DIR, 'sumber', FOLDER, ID + '.glb')]
[os.makedirs(d, exist_ok=True) for d in (opsi('--kerja'), os.path.dirname(opsi('--glb')), opsi('--foto', '.'))]
K = dict(geo=dict(front=0, rear=0, R=0, track=0, droop=-.13), kursi=(0, 0, 0, 1), slot=[], badan=[]) if BENDA else json.loads(subprocess.run(['node', '--input-type=module', '-e', "import(process.argv[1]).then(m => console.log(JSON.stringify(m.KENDARAAN[process.argv[2]])))", 'file:///' + os.path.join(DIR, '..', 'src', 'kendaraan.js').replace(os.sep, '/'), ID], capture_output=True, text=True, check=True).stdout)   # benda: alasnya di y = 0, tengahnya di x = z = 0
GEO = K['geo']; FX, RX, WR, TRACK, YR = GEO['front'], GEO['rear'], GEO['R'], GEO['track'], GEO['droop'] + .13   # YR = tinggi poros roda saat kendaraan diam
ZD = GEO.get('depan', TRACK)   # z roda depan (0 = satu roda di tengah)
kx, ky, kz, ks = K['kursi']; SETIR = Vector((kx + .58 * ks, ky + .71 * ks, kz - .1)); TANGAN = .175   # titik tengah kemudi yang dipegang sopir; tangan di z +-TANGAN
if 'stang' in K: SETIR = Vector((K['stang'][0], K['stang'][1], kz)); TANGAN = K['stang'][2]   # motor: kedua gagang stang
CAT1, CAT1G, CAT2, CAT3 = '#10a294', '#0a6d64', '#f1e3c3', '#ef7a1f'
WHITE, DARK, IRON, STEEL, KROMA, RUBBER, WOOD, WOOD2, KULITC, RED = '#efece4', '#1d1c20', '#4c4f57', '#a9adb5', '#e9edf0', '#1b1a1c', '#b27a42', '#8f5e33', '#7c4a28', '#c9281c'
lerp = lambda a, b, t: a + (b - a) * t
def antara(tab, x):
    for (a, b), (c, d) in zip(tab, tab[1:]):
        if x <= c: return lerp(b, d, max(0, (x - a) / ((c - a) or 1)))
    return tab[-1][1]
def ban(r, w, blok=16, tapak=.05, dalam=.60, putih=None, tulisan=''):   # ban gembung absurd di titik nol, sumbu z; w = setengah lebar, dalam = jari-jari lubang velg (bagian dari r); tapak = tinggi balok
    ri, rk = r * dalam, r - tapak; P = [(ri, w * .72), (ri + (rk - ri) * .30, w * .97), (ri + (rk - ri) * .62, w), (rk - .035, w * .84), (rk, w * .55), (rk + .004, 0)]; P = P + [(a, -b) for a, b in reversed(P[:-1])]
    putar(alat.halusKurva(P, 40) if hd() else P, (0, 0, 0), (0, 0, 1), RUBBER, KARET, n=24, tutup=False)
    for s in (1, -1):
        for i in range(blok):
            a = (i + (.25 if s > 0 else .75)) / blok * 2 * PI; l = rk * 2 * PI / blok * .62; m = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((rk, 0, 0)); q = lambda x, y, z: tuple(m @ Vector((x, y, z)))
            R = [[q(-.02 - max(0, abs(z) / w - .5) ** 2 * .22, y - .05 * abs(z) / w, z) for y, z in bulat([(-l / 2, s * w * .06), (l / 2, s * w * .06), (l / 2, s * w * .92), (-l / 2, s * w * .92)], .02, 1)], [q(tapak - max(0, abs(z) / w - .5) ** 2 * .22, y - .05 * abs(z) / w, z) for y, z in bulat([(-l / 2, s * w * .08), (l / 2, s * w * .08), (l / 2, s * w * .88), (-l / 2, s * w * .88)], .02, 1)]]; loft(R, RUBBER, KARET, bevel=.010)
        if hd():
            rt = ri + (rk - ri) * .46
            for q in range(3 if tulisan else 0): teks(tulisan, (rk - ri) * .34, lambda v, q=q, s=s: (lambda rr, aa: (math.cos(aa) * rr, math.sin(aa) * rr * s, s * (w * .985 + .004 + v.z)))(rt + v.y, -v.x / rt + q * 2 * PI / 3 + PI / 2), putih or '#f3ecda', KARET, .007)
def cermin(f):   # panggil f(1) dan f(-1): dua sisi kendaraan
    for s in (1, -1): f(s)

SIMETRI = {}; exec(open(os.path.join(DIR, FOLDER, ID + '.py'), encoding='utf8').read())   # mendefinisikan SUSUN = {grup: fungsi} dan SIMETRI = {grup roda: jumlah juring kembar}
assert ({'bodi'} if BENDA else {'bodi', 'roda-d', 'roda-b'}) <= set(SUSUN), 'benda wajib punya grup bodi; kendaraan juga roda-d dan roda-b'
if 'CATKU' in globals(): CAT1, CAT1G, CAT2, CAT3 = CATKU   # (cat utama, gelapnya, cat kedua, aksen): warna yang bisa diganti di halaman tanpa memanggang ulang
exec(open(os.path.join(DIR, 'studio.py'), encoding='utf8').read())
kerja_ = ARG; ARG = [a for a in ARG if a not in ('--panggang', '--ekspor')]; exec(open(os.path.join(DIR, 'panggang.py'), encoding='utf8').read()); ARG = kerja_
RODA = [g for g in SUSUN if g.startswith(('roda', 'velg'))]; SUKU = [g for g in SUSUN if re.fullmatch(r'(bemper|kit|atap|knalpot)\d', g)]   # suku yang bisa ditukar: atlasnya sendiri
ATLAS = {'bodi': (globals().get('TEKSTUR', 1024), list(SUSUN))} if BENDA else {'bodi': (2048, [g for g in SUSUN if g not in RODA + SUKU]), **({'suku': (2048, SUKU)} if SUKU else {}), 'roda': (1024, RODA)}; KELUARGA = {CAT1: 0, CAT1G: 0, CAT2: 1, CAT3: 2} if 'CATKU' in globals() else {}
def simetri(g):
    C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); M = [Matrix.Rotation(i / k * 2 * PI, 4, 'Z') for k in [SIMETRI.get(g, 1)] for i in range(k)] if g in RODA else [Matrix(), Matrix.Diagonal((1, 1, -1, 1))]
    return [C @ m @ C.inverted() for m in M[1:]]
def antreGPU():   # beberapa sesi bisa bekerja bersamaan; hanya satu yang memakai GPU. Kunci lepas sendiri bila prosesnya mati
    global KUNCI; KUNCI = open(os.path.join(tempfile.gettempdir(), 'panggang-gpu.lock'), 'a+'); t = time.time()
    try: import msvcrt; kunci = lambda: (KUNCI.seek(0), msvcrt.locking(KUNCI.fileno(), msvcrt.LK_NBLCK, 1))
    except ImportError: import fcntl; kunci = lambda: fcntl.flock(KUNCI, fcntl.LOCK_EX | fcntl.LOCK_NB)
    while True:
        try: kunci(); break
        except OSError: time.time() - t > 30 and (jam('menunggu giliran GPU'), globals().__setitem__('_', t := time.time())); time.sleep(2)

POROS = list(dict.fromkeys((x, YR, s * z) for x, z in ((FX, ZD), (RX, TRACK)) for s in ((1, -1) if z else (1,))))
PANDANG.update(atas=(-1.5, 11, 3), kiri=(.08, 1.35, -13.6), bak=(-6.2, 4.2, 5.2))
def lihat():
    HD[0] = '--ringan' not in ARG; random.seed(5); [f() for f in SUSUN.values()]; jam('bentuk')
    if '--sopir' in ARG:   # boneka pengganti: tinggi 1,9 x skala, kepala besar; dan karung di tiap slot
        alat.grup('boneka'); bola(.36 * ks, (kx + .05, ky + 1.42 * ks, kz), '#c98a4a', BULU, .95, 1.05, 1.1); bola(.30 * ks, (kx, ky + .72 * ks, kz), '#4c7cf0', KAIN, .9, 1.25, 1); [pipa([(kx + .05, ky + .95 * ks, kz + s * .24 * ks), (kx + .2, ky + .72 * ks, kz + s * .34 * ks), (SETIR.x, SETIR.y, SETIR.z + s * TANGAN)], .065 * ks, '#c98a4a', BULU) for s in (1, -1)]; [pipa([(kx, ky + .42 * ks, kz + s * .15 * ks), (kx + .32 * ks, ky + .34 * ks, kz + s * .26 * ks), (kx + .42 * ks, ky + .06 * ks, kz + s * .28 * ks)], .085 * ks, '#c98a4a', BULU) for s in (1, -1)]
        for x, y in K['slot']: bantal(.72, .32, .92, x, y + .02, 0, '#b98d57', KAIN, r=.14, t=.13)
    if '--tumbukan' in ARG: alat.grup('tumbuk'); [prisma(p, .0, .02, '#ff2030', NYALA, 0, ubah=lambda x, y, z: (x, y, z + 1.6)) for p in K['badan']]
    PAKAI = {re.sub(r'\d.*', '', q): q[-1] for q in opsi('--rakit', '').split(',') if q}; tampil = lambda n: not (m := re.match(r'(bemper|kit|atap|knalpot|velg)(\d)', n)) or m[2] == PAKAI.get(m[1], '0')   # --rakit bemper1,velg3: suku yang dipotret, sisanya bawaan
    [bpy.data.objects.remove(o) for n, L in BAGIAN[HD[0]].items() if not tampil(n) for o in L]   # suku yang tidak dipasang tidak ikut difoto
    O = {n: gabung(L, n) for n, L in list(BAGIAN[HD[0]].items()) if L and n != '_' and tampil(n)}; print('SEGITIGA', {n: segitiga(o) for n, o in O.items()}, sum(segitiga(o) for o in O.values()))
    if '--tumbukan' not in ARG: [print(f'  {n}: x {min(v.co.x for v in o.data.vertices):.2f}..{max(v.co.x for v in o.data.vertices):.2f}  y {min(v.co.z for v in o.data.vertices):.2f}..{max(v.co.z for v in o.data.vertices):.2f}  z {-max(v.co.y for v in o.data.vertices):.2f}..{-min(v.co.y for v in o.data.vertices):.2f}') for n, o in O.items()]
    HITAM = '--hitam' in ARG; T, KC, Y = [satuWarna(0 if HITAM else .62, HITAM)] * 3 if HITAM or '--liat' in ARG else (bahanLihat(), bahanKaca(), bahanNyala())
    for n, o in O.items(): o.data.materials.clear(); o.data.materials.append(KC if n.endswith('-k') else T); o.data.materials.append(Y); J = [0.] * len(o.data.polygons); o.data.attributes['jenis'].data.foreach_get('value', J); o.data.polygons.foreach_set('material_index', [int(abs(v - NYALA) < .3 or abs(v - BARA) < .3) for v in J])
    for a, P in (('d', [p for p in POROS if p[0] == FX]), ('b', [p for p in POROS if p[0] == RX])):
        if 'as-' + a in O: O['as-' + a].location = G(P[0][0], YR, 0)
        velg = [n for n in O if re.fullmatch(r'velg\d(-' + a + ')?', n)]
        for n in ('roda-' + a, 'garpu-' + a, *velg):
            for i, p in enumerate(P if n in O else ()):
                asli = i == 0 and not (a == 'b' and n[-2:] != '-b'); o = O[n] if asli else O[n].copy(); asli or SC.collection.objects.link(o); o.location = G(*p); o.rotation_euler = (0, .3 * i if n[0] in 'rv' else 0, PI if p[2] < 0 and n[0] in 'rv' else 0)
    sudutK = [Vector((f(v.co.x for v in o.data.vertices), f(v.co.z for v in o.data.vertices), -f(-v.co.y for v in o.data.vertices))) for f in (min, max) for o in O.values()]; lo, hi = [Vector([f(p[i] for p in sudutK) for i in range(3)]) for f in (min, max)]; tengah, sk = ((lo + hi) / 2, max(hi.x - lo.x, (hi.y - lo.y) * 1.9, hi.z - lo.z) / 6.2) if BENDA else ((0, .72, 0), 1)   # benda: kamera menyesuaikan ukurannya
    antreGPU(); gpu(); studio(YR - WR); HITAM and bpy.data.objects['latar'].data.materials.__setitem__(0, satuWarna(1, True)); w, h = map(int, opsi('--ukuran', '960x540').split('x')); out = os.path.abspath(opsi('--foto', tempfile.gettempdir()))   # Blender di Windows menaruh alamat relatif di pangkal drive
    for n in opsi('--sudut', 'depan34,samping').split(','): f = os.path.join(out, f"{ID}{opsi('--nama', '')}-{n}.png"); foto(n, f, w, h, lens=52, target=tengah, skala=sk, sampel=int(opsi('--sampel', 32))); jam('foto ' + f)
if '--lihat' in ARG: lihat()
if '--panggang' in ARG: antreGPU(); panggang()
if '--panggang' in ARG or '--ekspor' in ARG: ekspor()
