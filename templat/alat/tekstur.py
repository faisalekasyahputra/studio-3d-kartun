# Gambar persegi dari generator -> tekstur berulang tanpa sambungan, WebP.
#   python alat/tekstur.py bahan <gambar.png> <keluaran.webp>     bahan berwarna (batu, daun, dinding): selisih tepi disebar ke dalam, bentuknya utuh
#   python alat/tekstur.py goresan <gambar.png> <keluaran.webp>   goresan krayon kelabu: ditegakkan, diratakan ke kelabu tengah, 512 px
# Contoh ulang 2 x 2 ditulis di sebelah keluarannya (<keluaran>-ulang.jpg): lihat dulu sebelum dipakai.
import sys, os, numpy as np
from PIL import Image
def blur(a, r):   # kabur melingkar lewat FFT supaya tepinya ikut berulang
    h, w = a.shape; y, x = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None]; return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y))))
def sambung(a, b=90):
    for ax in (0, 1): a = np.moveaxis(a, ax, 0).copy(); d = a[0] - a[-1]; t = np.arange(b) / b; f = (.5 * (1 - t) ** 2 * (1 + 2 * t)).reshape(-1, *[1] * (a.ndim - 1)); a[:b] -= d * f; a[-b:] += (d * f)[::-1]; a = np.moveaxis(a, 0, ax)
    return a
def goresan(g):
    a = np.asarray(g).astype(float) / 255; gy, gx = np.gradient(blur(a, 4)); sudut = np.degrees(.5 * np.arctan2(2 * (gx * gy).sum(), (gx * gx - gy * gy).sum()))   # goresan tegak lurus pada arah gradien rata-rata
    p = g.rotate(sudut, Image.BICUBIC, expand=True); x, y, h = p.width // 2, p.height // 2, int(min(g.size) * .357); a = np.asarray(p.crop((x - h, y - h, x + h, y + h)).resize((768, 768), Image.LANCZOS)).astype(float) / 255
    a = sambung(a, 70); b = blur(a, 60); a = a - (b - b.mean()) * .9; return np.clip(.5 + (a - a.mean()) / a.std() * .235, 0, 1) * 255
if len(sys.argv) != 4 or sys.argv[1] not in ('bahan', 'goresan'): sys.exit('python alat/tekstur.py bahan|goresan <gambar.png> <keluaran.webp>')
_, jenis, asal, ke = sys.argv
if jenis == 'bahan': im = Image.fromarray((np.clip(sambung(np.asarray(Image.open(asal).convert('RGB')).astype(float)), 0, 255) + .5).astype('uint8')).resize((1024, 1024), Image.LANCZOS)
else: im = Image.fromarray((goresan(Image.open(asal).convert('L')) + .5).clip(0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS)
im.save(ke, quality=72, method=6); t = im.convert('RGB').resize((500, 500), Image.LANCZOS); W = Image.new('RGB', (1000, 1000)); [W.paste(t, (x, y)) for x in (0, 500) for y in (0, 500)]; W.save(os.path.splitext(ke)[0] + '-ulang.jpg', quality=88); print(ke, os.path.getsize(ke) // 1024, 'KB')
