// Panggung berjalan: satu benda bergerak di dalam satu konsep, supaya bentuk, alam, cahaya, dan efek terlihat bekerja bersama. Untuk benda diam yang dikitari kamera, lihat keliling.js. Ini bukan game; aturan main, menu, atau situsnya dirancang sesuai kebutuhan di atasnya.
//   ?konsep=<baris di konsep.js>   ?mobil=<id di kendaraan.js>   ?hemat=1 memaksa versi HP
import * as THREE from 'three';
import { $, K, adegan, benih, hemat, jalankan, kamera, pilih, renderer, tanya, ukurLayar } from './panggung.js';
import { F, pasangCahaya } from './cahaya.js';
import { pasangLangit } from './langit.js';
import { pegas } from './bantu.js';
import { pasangNyala } from './butir.js';
import { buatBerkas } from './laut.js';
import { AWAL, buatMedan } from './medan.js';
import { JALAN, buatJalan } from './jalan.js';
import { buatSim, DT } from './fisika.js';
import { KENDARAAN } from './kendaraan.js';
import { buatKendaraan } from './mobil.js';
import { buatBenda } from './model.js';
import { pasangEfek } from './efek.js';
import urlMesin from './suara-mesin.js?url&no-inline';

const ID = pilih(KENDARAAN, tanya.get('mobil'), 'kotak'), cahaya = pasangCahaya(adegan, K, hemat), langit = pasangLangit(adegan, renderer, K, hemat), jalan = buatJalan({ ...JALAN, ...K.garis }), medan = buatMedan(adegan, jalan, K, { hemat, benih, jejak: KENDARAAN[ID].geo.track }); if (K.berkas) buatBerkas(adegan, K, true);
const mobil = await buatKendaraan(ID), sim = buatSim(jalan, { id: ID }); adegan.add(mobil.akar); const efek = pasangEfek(adegan, renderer, { sim, mobil, medan, jalan, K, hemat });

/* ---------- Benda dari Blender di sepanjang jalan: empat salinan yang berpindah mengikuti kendaraan ---------- */
const hiasan = (await Promise.all((K.benda || []).map(async ([id, jarak, z, sudut = 0, cat, nyala]) => { const asal = await buatBenda(id, cat); asal.rotation.y = THREE.MathUtils.degToRad(sudut); if (nyala) pasangNyala(asal, nyala); return [0, 1, 2, 3].map(i => { const o = asal.clone(); adegan.add(o); return { id, o, i, jarak, z, s: { x: 0, v: 0 } }; }); }))).flat();
function pindahkanHiasan(x, dt) { for (const q of hiasan) { const a = (Math.floor(x / q.jarak) - 1 + q.i) * q.jarak + AWAL; if (a !== q.x) { q.x = a; q.o.position.set(a, medan.H(a, q.z) - .04, q.z); } q.o.rotation.z = pegas(q.s, -.012 * sim.laju * Math.exp(-.25 * (x - a) ** 2), dt); } }   // terdorong angin kendaraan yang lewat, lalu bergoyang kembali

/* ---------- Suara: baru boleh berbunyi sesudah pengguna menekan sesuatu ---------- */
let suara = null, audio = null;
async function nyalakanSuara() { if (audio) return; audio = new AudioContext(); await audio.audioWorklet.addModule(urlMesin); suara = new AudioWorkletNode(audio, 'mesin', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { id: ID } }); const v = audio.createGain(); v.gain.value = .45; suara.connect(v).connect(audio.destination); }
document.addEventListener('visibilitychange', () => { audio?.[document.hidden ? 'suspend' : 'resume'](); });

/* ---------- Kendali ---------- */
const tekan = { gas: false, rem: false, jet: false }, TOMBOL = { KeyD: 'gas', ArrowRight: 'gas', KeyA: 'rem', ArrowLeft: 'rem', Space: 'jet' }, injak = (k, v) => { tekan[k] = v; $('#' + k).toggleAttribute('data-injak', v); if (v) nyalakanSuara(); };
addEventListener('keydown', e => { if (TOMBOL[e.code] && !(e.target instanceof HTMLAnchorElement)) { injak(TOMBOL[e.code], true); e.preventDefault(); } }); addEventListener('keyup', e => TOMBOL[e.code] && injak(TOMBOL[e.code], false)); addEventListener('blur', () => Object.keys(tekan).forEach(k => injak(k, false)));
for (const k of Object.keys(tekan)) { const b = $('#' + k); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); injak(k, true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => injak(k, false)); }
const putar = { a: 0, t: 0 }; let seret = null; $('#layar').addEventListener('pointerdown', e => { seret = [e.clientX, e.clientY, putar.a, putar.t]; $('#layar').setPointerCapture(e.pointerId); }); $('#layar').addEventListener('pointermove', e => { if (seret) { putar.a = THREE.MathUtils.clamp(seret[2] - (e.clientX - seret[0]) * .005, -1.25, 1.25); putar.t = THREE.MathUtils.clamp(seret[3] + (e.clientY - seret[1]) * .003, -.12, .6); } }); for (const t of ['pointerup', 'pointercancel']) $('#layar').addEventListener(t, () => { seret = null; });   // seret layar untuk mengitari benda

/* ---------- Putaran ---------- */
let sisa = 0, waktu = 0, goyang = 0; for (let i = 0; i < 6; i++) medan.siapkan(0, 9);
const pusat = new THREE.Vector3(3, jalan.tinggi(0) + 1.6, 0); ukurLayar();
function perbarui(dt) {
  waktu += dt; F.fWaktu.value = waktu; sisa += dt; while (sisa >= DT) { sim.langkah(tekan); sisa -= DT; } sim.siapkan(sim.x); medan.siapkan(sim.x); mobil.perbarui(sim, sisa, dt); const p = mobil.akar.position; F.fLewat.value.set(p.x, 0, sim.laju); pindahkanHiasan(p.x, dt); efek.perbarui(dt, tekan);
  for (const e of sim.peristiwa) if (e.jenis === 'mendarat') goyang = Math.min(.3, e.kuat / 1e5); sim.peristiwa.length = 0;
  // Kamera: lensa panjang, rendah, benda di sepertiga kiri; mundur saat kencang dan di layar sempit
  const jauh = 15.5 + sim.laju * .2 + Math.max(0, 1.5 - kamera.aspect) * 13, lebar = jauh * .54 * kamera.aspect, h = 1 - Math.exp(-dt * 4), h2 = 1 - Math.exp(-dt * 9); goyang *= Math.exp(-dt * 7);
  pusat.x += (p.x + lebar * (.17 + sim.laju * .005) * Math.cos(putar.a) - pusat.x) * h2; pusat.y += (p.y + 1.55 + Math.sin(waktu * 50) * goyang - pusat.y) * h; const r = jauh, naik = .12 + putar.t;
  kamera.position.set(pusat.x + Math.sin(putar.a) * r * Math.cos(naik), pusat.y + Math.sin(naik) * r, Math.cos(putar.a) * r * Math.cos(naik)); kamera.position.y = Math.max(kamera.position.y, medan.H(kamera.position.x, kamera.position.z) + .6); kamera.lookAt(pusat);
  cahaya.ikuti(p.x + 3, p.y); langit.ikuti(kamera, waktu); medan.ikuti(kamera); suara?.port.postMessage({ rpm: sim.rpm, gas: sim.gas });
}
jalankan(perbarui, { injak: t => Object.assign(tekan, { gas: false, rem: false, jet: false }, t), sim, mobil, medan, efek, hiasan, tekan, putar });
