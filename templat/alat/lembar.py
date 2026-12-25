# Beberapa gambar menjadi satu lembar, supaya cukup dilihat sekali: python alat/lembar.py <keluaran.jpg> <kolom> <gambar> [gambar ...]
import sys; from PIL import Image
o, k, *L = sys.argv[1:]; k = int(k); I = [Image.open(n).convert('RGB') for n in L]; w = min(960, max(i.width for i in I), 2400 // k); I = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in I]; B = [I[i:i + k] for i in range(0, len(I), k)]; T = [max(i.height for i in b) for b in B]
W = Image.new('RGB', (w * k, sum(T)), '#333'); [W.paste(x, (i * w, sum(T[:j]))) for j, b in enumerate(B) for i, x in enumerate(b)]; W.save(o, quality=88); print(o, W.size)
