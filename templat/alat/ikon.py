# Mengumpulkan ikon menjadi satu gambar (src/ikon.webp: 8 kolom, petak 256 px, dihitung dari 0 kiri ke kanan). Atlasnya dibuat sendiri bila belum ada.
#   python alat/ikon.py lihat                      lembar bernomor semua petak -> potret/ikon.png
#   python alat/ikon.py tambah <gambar.png> <petak> [<gambar.png> <petak> ...]   gambar berlatar PUTIH POLOS; menolak petak yang sudah terisi (--timpa untuk mengganti)
# Atlasnya WebP lossy: tiap `tambah` menggeser warna petak lain sekitar 1 dari 255, jadi tambahkan beberapa ikon dalam satu perintah.
# Cara menampilkannya di halaman ada di references/gambar.md.
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.join(S, 'src', 'ikon.webp'); C = 256
atl = np.asarray(Image.open(F).convert('RGBA')).copy() if os.path.exists(F) else np.tile(np.array([10, 9, 16, 0], 'uint8'), (C, C * 8, 1)); isi = lambda i: atl[i // 8 * C:i // 8 * C + C, i % 8 * C:i % 8 * C + C]
def lihat():
    b = Image.new('RGBA', (atl.shape[1], atl.shape[0]), (106, 63, 208, 255)); b.alpha_composite(Image.fromarray(atl)); g = ImageDraw.Draw(b); n = atl.shape[0] // C * 8
    for i in range(n): g.text((i % 8 * C + 6, i // 8 * C + 4), str(i) + ('' if isi(i)[..., 3].max() else ' KOSONG'), fill='white', font_size=34)
    os.makedirs(os.path.join(S, 'potret'), exist_ok=True); k = os.path.join(S, 'potret', 'ikon.png'); b.convert('RGB').resize((b.width // 2, b.height // 2), Image.LANCZOS).save(k); print(k.replace('\\', '/'), '| petak kosong:', [i for i in range(n) if not isi(i)[..., 3].max()])
def tambah(gambar, i):
    global atl
    if i // 8 * C >= atl.shape[0]: atl = np.vstack([atl, np.tile(np.array([10, 9, 16, 0], 'uint8'), ((i // 8 + 1) * C - atl.shape[0], atl.shape[1], 1))]); print('atlas sekarang', atl.shape[0] // C, 'baris')
    assert not isi(i)[..., 3].max() or '--timpa' in sys.argv, f'petak {i} sudah terisi'
    im = np.asarray(Image.open(gambar).convert('RGB')).astype(float); putih = im.min(2) > 225; lab, _ = nd.label(nd.binary_erosion(putih, iterations=9, border_value=1)); tepi = [q for q in set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]) if q]; assert tepi, 'latarnya bukan putih polos'
    benih = np.isin(lab, tepi); luar = nd.binary_dilation(benih, iterations=60, mask=putih & nd.binary_dilation(benih, iterations=14))   # celah kecil di garis tepi tidak bocor ke bagian putih di dalam gambar
    dekat = nd.binary_dilation(luar, iterations=3); A = np.where(luar, 0, np.where(dekat, 1 - np.clip((im.min(2) - 20) / 225, 0, 1), 1)); R = im.copy(); R[dekat] = [10, 9, 16]
    l, m = nd.label(A > .5); uk = nd.sum(A > .5, l, range(1, m + 1)); A = A * nd.binary_dilation(np.isin(l, [k + 1 for k, u in enumerate(uk) if u > 150]), iterations=2)
    ys, xs = np.where(A > .02); q = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; A = A[q]; R = R[q]; h, w = A.shape; s = (C - 12) / max(h, w); nw, nh = round(w * s), round(h * s)
    ch = [np.asarray(Image.fromarray(k.astype('float32')).resize((nw, nh), Image.LANCZOS)) for k in (R[..., 0] * A, R[..., 1] * A, R[..., 2] * A, A * 255)]; al = np.clip(ch[3], 0, 255); r = np.dstack([np.where(al > 0, c * 255 / np.maximum(al, 1), 10) for c in ch[:3]] + [al])
    isi(i)[:] = [10, 9, 16, 0]; isi(i)[(C - nh) // 2:(C - nh) // 2 + nh, (C - nw) // 2:(C - nw) // 2 + nw] = np.clip(r, 0, 255); 
if sys.argv[1:2] == ['lihat']: lihat()
elif sys.argv[1:2] == ['tambah'] and len(sys.argv) >= 4:
    b = [a for a in sys.argv[2:] if a != '--timpa']; [tambah(g, int(i)) for g, i in zip(b[::2], b[1::2])]; Image.fromarray(atl).save(F, quality=90, method=6, exact=True); lihat()
else: sys.exit('python alat/ikon.py lihat | tambah <gambar.png> <petak> [...]')
