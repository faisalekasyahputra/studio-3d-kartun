// Uji suara mesin tanpa peramban. node test/suara.test.mjs wav FOLDER menulis satu WAV per kendaraan; lihat gambarnya dengan: python alat/spektrum.py FOLDER/kotak.wav suara.png
import assert from 'node:assert'; import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
import { WATAK, buatMesin } from '../src/suara-mesin.js';
const sr = 44100, [, , mode, folder] = process.argv;
for (const [id, W] of Object.entries(WATAK)) {
  const m = buatMesin(sr, W), n = sr * 4, d = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = m(t < 1 ? 900 : Math.min(5600, 900 + (t - 1) * 2300), t < 1 ? 0 : 1); }
  const keras = (a, b) => Math.sqrt(d.slice(a * sr, b * sr).reduce((s, x) => s + x * x, 0) / ((b - a) * sr)), diam = keras(.3, 1), gas = keras(2.5, 3.5); assert(d.every(x => Number.isFinite(x) && Math.abs(x) <= 1), id + ': sampel rusak'); assert(diam > .01 && gas > diam * 1.3 && gas < .5, `${id}: diam ${diam.toFixed(3)}, gas ${gas.toFixed(3)}`); console.log(`suara ${id}: diam ${diam.toFixed(3)}, gas ${gas.toFixed(3)}`);
  if (mode === 'wav') { mkdirSync(folder, { recursive: true }); const b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); d.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), 44 + i * 2)); writeFileSync(join(folder, id + '.wav'), b); }
}
