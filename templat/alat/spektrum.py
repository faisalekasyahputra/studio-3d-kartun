# Melihat suara mesin sebagai gambar: python alat/spektrum.py <suara.wav> <gambar.png>. WAV-nya dibuat oleh: node test/suara.test.mjs wav <folder>
import sys, wave, numpy as np
from PIL import Image, ImageDraw
w = wave.open(sys.argv[1]); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; n, F = 4096, 4000
S = np.array([np.abs(np.fft.rfft(a[i:i + n] * np.hanning(n))) for i in range(0, len(a) - n, 1024)]).T[:int(F / sr * n)]; D = np.clip((20 * np.log10(S / n * 4 + 1e-6) + 95) / 80, 0, 1); T = len(a) / sr
im = Image.fromarray((np.flipud(D) * 255).astype(np.uint8)).resize((1200, 520)).convert('RGB'); g = ImageDraw.Draw(im); [g.text((2, 509 - f / F * 520), f'{f} Hz', fill='#ffd25a') for f in range(0, F, 500)]; [g.text((t / T * 1200 + 2, 506), f'{t} dtk', fill='#ff8282') for t in range(1, int(T) + 1)]; im.save(sys.argv[2])
for t in np.arange(0, T - .5, .5): s = a[int(t * sr):int((t + .5) * sr)]; q = np.abs(np.fft.rfft(s * np.hanning(len(s)))); f = np.fft.rfftfreq(len(s), 1 / sr); print(f'{t:4.1f} dtk  keras {np.sqrt((s ** 2).mean()):.3f}  pusat nada {(q * f).sum() / max(q.sum(), 1e-9):5.0f} Hz')
