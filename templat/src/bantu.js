// Alat hitung kecil yang dipakai di mana-mana. Tidak memakai three.js, jadi bisa dipakai di uji.
export const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const campur = (a, b, t) => a + (b - a) * t;
export const landai = (a, b, x) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };   // smoothstep; a boleh lebih besar dari b

// Pembangkit acak berbenih: benih sama = hasil sama, jadi dunia yang sama muncul lagi setiap kali. Benihnya angka atau teks, misalnya '5 pinus -8'
export function acak(benih) {
  let s = typeof benih === 'string' ? [...benih].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619), 2166136261) : benih >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Derau halus 2D, 0..1. ulang > 0: berulang tiap sekian petak (untuk tekstur tanpa sambungan)
const titik = (i, j, b) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(b, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function derau(x, y, benih = 0, ulang = 0) {
  const i = Math.floor(x), j = Math.floor(y), u = landai(0, 1, x - i), v = landai(0, 1, y - j), w = ulang ? n => ((n % ulang) + ulang) % ulang : n => n;
  return campur(campur(titik(w(i), w(j), benih), titik(w(i + 1), w(j), benih), u), campur(titik(w(i), w(j + 1), benih), titik(w(i + 1), w(j + 1), benih), u), v);
}
/** Pegas berperedam untuk gerak susulan. s = { x, v }. Goyangnya = redam / (2 akar kaku): di bawah .4 bergoyang beberapa kali, .6 sekali lewat lalu diam, 1 tanpa goyang */
export const pegas = (s, tujuan, dt, kaku = 90, redam = 5) => { s.v += ((tujuan - s.x) * kaku - s.v * redam) * dt; return s.x += s.v * dt; };
