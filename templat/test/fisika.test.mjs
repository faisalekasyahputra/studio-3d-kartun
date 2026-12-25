// Uji fisika tanpa browser: node test/fisika.test.mjs [id kendaraan]. Menolak kendaraan yang geraknya tidak masuk akal.
import assert from 'node:assert';
import { JALAN, buatJalan } from '../src/jalan.js';
import { buatSim, sopirOtomatis, DT } from '../src/fisika.js';
import { KENDARAAN } from '../src/kendaraan.js';
const jalankan = (s, detik, kendali) => { for (let i = 0; i < detik / DT; i++) { s.langkah(typeof kendali === 'function' ? kendali(s) : kendali); if (i % 60 === 0) { assert(Number.isFinite(s.x), 'fisika meledak (NaN)'); s.siapkan(s.x); } } return s; };
const datar = buatJalan({ ...JALAN, gelombang: [[0, .1]] });
for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(KENDARAAN)) {
  const g = KENDARAAN[id].geo; let s = jalankan(buatSim(datar, { id }), 3, {}); const turun = s.gardan[0].tekan;
  for (const a of s.gardan) assert(a.tekan > .05 && a.tekan < .22, `${id}: per turun ${a.tekan.toFixed(3)} m saat diam`);
  let t = 0; while (s.laju < 13.9 && t < 30) { jalankan(s, .1, { gas: true }); t += .1; } assert(t > 2 && t < 14, `${id}: 0-50 km/jam ${t.toFixed(1)} detik`);
  const x = s.x; while (s.laju > .8) jalankan(s, .05, { rem: true }); const rem = s.x - x; assert(rem < 28, `${id}: jarak rem ${rem.toFixed(1)} m`);
  s = buatSim(datar, { id }); s.badan.setTransform({ x: 0, y: datar.tinggi(0) + 3 }, Math.PI); for (const a of s.gardan) a.roda.setTransform(s.badan.getWorldPoint({ x: a.x, y: g.droop + .1 }), 0);
  jalankan(s, 6, {}); assert(Math.cos(s.badan.getAngle()) > .9 && s.peristiwa.some(p => p.jenis === 'balik'), `${id}: tidak berdiri lagi sesudah terguling`);
  s = jalankan(buatSim(buatJalan(), { id }), 40, sopirOtomatis); assert(s.x > 200, `${id}: di jalan berbukit hanya sampai ${s.x.toFixed(0)} m dalam 40 detik`);
  console.log(`${id}: per turun ${turun.toFixed(2)} m, 0-50 km/jam ${t.toFixed(1)} detik, rem ${rem.toFixed(0)} m, ${s.x.toFixed(0)} m dalam 40 detik di jalan berbukit`);
}
console.log('LULUS');
