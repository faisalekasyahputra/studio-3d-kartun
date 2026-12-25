// Tekstur bersama, seluruhnya digambar kode saat halaman dibuka: tidak ada berkas yang diunduh. Semuanya kelabu dan bisa diulang tanpa sambungan; warnanya datang dari konsep.
// Mau memakai lukisan sendiri? Buat dengan alat/tekstur.py, lalu ganti isi salah satunya dengan new THREE.TextureLoader().load(...).
import * as THREE from 'three';
import { acak, derau } from './bantu.js';

const siap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
function kanvas(n, dasar, isi, miring = 0) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = n; k.fillStyle = dasar; k.fillRect(0, 0, n, n);
  isi(k, (x, y, r, gambar) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) { k.setTransform(1, 0, 0, 1, x + dx, y + dy); gambar(); } });   // digambar ulang di seberang tepi supaya menyambung
  if (miring) { k.setTransform(1, 0, 0, 1, 0, 0); const g = k.getImageData(0, 0, n, n), d = g.data, t = d.filter((_, i) => i % 4 === 0), a = (x, y) => t[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i + 1] = 128 + (a(x + 2, y) - a(x - 2, y)) * miring; d[i + 2] = 128 - (a(x, y + 2) - a(x, y - 2)) * miring; } k.putImageData(g, 0, 0); }   // G, B = kemiringan ke kanan dan ke atas: relief halus tanpa turunan layar
  return siap(new THREE.CanvasTexture(c));
}

// Sapuan kuas pendek yang searah. Rata-ratanya kelabu .5; dipakai tipis saja (sekitar 6 sampai 9% warna)
const goresan = () => kanvas(512, '#808080', (k, ulang) => {
  const r = acak(7); k.lineCap = 'round';
  for (let i = 0; i < 3400; i++) { const p = 14 + r() * 60, a = (r() - .5) * .55, t = r() < .5 ? 20 : 236, lengkung = (r() - .5) * 14; k.strokeStyle = `rgba(${t},${t},${t},${.05 + r() * .12})`; k.lineWidth = 1.2 + r() * r() * 8; ulang(r() * 512, r() * 512, p + 12, () => { k.rotate(a); k.beginPath(); k.moveTo(-p, 0); k.quadraticCurveTo(0, lengkung, p, 0); k.stroke(); }); }
});
// Rimbun: daun-daun kecil bertumpuk dilihat dari luar tajuk; lapisan atas terang, celahnya gelap
const rimbun = () => kanvas(512, '#2c2c2c', (k, ulang) => {
  const r = acak(3);
  for (let lapis = 0; lapis < 4; lapis++) for (let i = 0; i < 210; i++) {
    const s = 17 + r() * 13, a = r() * 6.283, t = 62 + lapis * 38 + r() * 34;
    ulang(r() * 512, r() * 512, s * 1.6, () => { k.rotate(a); const g = k.createLinearGradient(0, -s * .6, 0, s * .6); g.addColorStop(0, `rgb(${t + 26},${t + 26},${t + 26})`); g.addColorStop(1, `rgb(${t * .62},${t * .62},${t * .62})`); k.fillStyle = g; k.beginPath(); k.moveTo(-s, 0); k.quadraticCurveTo(-s * .2, -s * .85, s * 1.15, 0); k.quadraticCurveTo(-s * .2, s * .85, -s, 0); k.fill(); k.strokeStyle = `rgba(0,0,0,.16)`; k.lineWidth = 1.4; k.beginPath(); k.moveTo(-s * .8, 0); k.lineTo(s * .8, 0); k.stroke(); });
  }
}, .5);
// Derau serbaguna: R lembut besar, G lembut sedang, B gumpalan bulat (sel), A halus
function awanDerau(n = 256) {
  const d = new Uint8Array(n * n * 4), r = acak(5), SEL = 9, P = Array.from({ length: SEL * SEL }, () => [r(), r()]);
  const lapis = (x, y, kotak, oktaf, b) => { let s = 0, w = 0, a = 1; for (let o = 0; o < oktaf; o++, a *= .5, kotak *= 2) { s += derau(x * kotak, y * kotak, b + o, kotak) * a; w += a; } return s / w; }, tegas = (v, k) => Math.min(1, Math.max(0, .5 + (v - .5) * k)) * 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, sx = Math.floor(x * SEL), sy = Math.floor(y * SEL); let dekat = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const [a, b] = P[((sy + q + SEL) % SEL) * SEL + (sx + p + SEL) % SEL]; dekat = Math.min(dekat, Math.hypot(sx + p + a - x * SEL, sy + q + b - y * SEL)); }
    d.set([tegas(lapis(x, y, 4, 4, 1), 1.9), tegas(lapis(x, y, 8, 3, 11), 1.8), Math.max(0, 1 - dekat) * 255, tegas(lapis(x, y, 32, 2, 21), 1.5)], (j * n + i) * 4);
  }
  return siap(new THREE.DataTexture(d, n, n));
}
/** Jaring cahaya di dasar air: tepi sel yang dibengkokkan derau, paling terang di simpulnya. Dibuat hanya bila konsepnya punya kolom `riak` */
export function buatRiak(n = 256) {
  const d = new Uint8Array(n * n * 4), r = acak(17), SEL = 6, P = Array.from({ length: SEL * SEL }, () => [r(), r()]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n, v = j / n, x = (u + (derau(u * 6, v * 6, 31, 6) - .5) * .15 + (derau(u * 14, v * 14, 33, 14) - .5) * .05) * SEL, y = (v + (derau(u * 6, v * 6, 32, 6) - .5) * .15 + (derau(u * 14, v * 14, 34, 14) - .5) * .05) * SEL, sx = Math.floor(x), sy = Math.floor(y); let a = 9, b = 9, c = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const [e, f] = P[((sy + q) % SEL + SEL) % SEL * SEL + ((sx + p) % SEL + SEL) % SEL], l = Math.hypot(sx + p + e - x, sy + q + f - y); if (l < a) { c = b; b = a; a = l; } else if (l < b) { c = b; b = l; } else if (l < c) c = l; }
    d.fill(Math.min(1, Math.exp(-(b - a) * 6.5) * .8 + Math.exp(-(c - a) * 6) * .7) * 255, (j * n + i) * 4, (j * n + i) * 4 + 4);
  }
  return siap(new THREE.DataTexture(d, n, n));
}
export const TEKSTUR = { tGores: goresan(), tDaun: rimbun(), tDerau: awanDerau() };
