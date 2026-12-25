// Medan: tanah, jalan, tebing, batu, tanaman, kolam, dan pegunungan. Dibuat per potongan 64 m di depan kamera dan dibuang di belakang.
// Susunannya selalu lima lapis: tanaman gelap di depan, jalan, padang bunga, hutan, pegunungan berkabut. Itulah yang membuat gambarnya terasa dalam.
import * as THREE from 'three';
import { DX, POTONG } from './jalan.js';
import { acak, campur, derau, landai } from './bantu.js';
import { BERJAJAR, bahanTanaman, tumbuhan } from './tanaman.js';
import { BATU, KERIKIL, bahanBatu, bahanTanah, buatPunggung, glsl3, letak, tanam } from './tanah.js';

export const TEPI = 3.35;   // z bibir tebing di sisi kamera
export const AWAL = 7;      // x benda pertama dari kolom `benda`; selanjutnya tiap `jarak` meter
const LEBAR = 2.25, ZS = [-70, -58, -48, -40, -33, -27, -22, -18, -15, -12.5, -10.5, -8.8, -7.4, -6.2, -5.2, -4.4, -3.7, -3.2, -2.8, -2.5, -2.25, -2, -1.6, -1.2, -.6, 0, .6, 1.2, 1.6, 2, 2.25, 2.5, 2.8, 3.1, TEPI, 3.45, 3.62, 3.85, 4.4, 5.2, 6.4, 8, 10.5, 15];

export function buatMedan(adegan, jalan, K, { hemat = false, benih = K.benih ?? 5, jejak = 1.04 } = {}) {
  const h = jalan.tinggi, grup = new THREE.Group(), potongan = new Map(), lembut = x => (h(x - 26) + h(x - 13) + h(x) + h(x + 13) + h(x + 26)) / 5; adegan.add(grup);

  /* ---------- Kolam di cekungan jalan ---------- */
  const daftar = new Map();
  function kolamDi(k) {
    if (daftar.has(k)) return daftar.get(k); const r = acak(benih * 577 + k * 31), L = []; daftar.set(k, L);
    for (let x = k * POTONG; x < (k + 1) * POTONG; x += .5) if (x > 26 && h(x) < h(x - .5) && h(x) <= h(x + .5) && r() < K.air[3]) { let d = campur(.2, .42, r()), a, b; for (let n = 0; n < 8; n++, d *= .84) { a = b = x; while (h(a) < h(x) + d && x - a < 8) a -= .25; while (h(b) < h(x) + d && b - x < 8) b += .25; if (b - a < 11) break; } if (b - a > 3 && b - a < 11) L.push({ x: (a + b) / 2, muka: h(x) + d, kiri: a, kanan: b }); }
    return L;
  }
  const kolam = x => { const k = Math.floor(x / POTONG); for (let i = k - 1; i <= k + 1; i++) for (const p of kolamDi(i)) if (x > p.kiri - 3 && x < p.kanan + 3) return p; return null; };

  /** Tinggi tanah di titik mana pun. Di z = 0 persis sama dengan jalan yang dipakai fisika. */
  function H(x, z) {
    const y0 = h(x), a = Math.abs(z), jauh = landai(3, 36, -z); let y = y0;
    if (jauh) y = campur(y0, lembut(x), jauh * .9) + jauh * ((derau(x * .021 + 40, z * .034, benih) - .28) * 15 + (derau(x * .07, z * .08, benih + 1) - .5) * 3);
    y += landai(LEBAR - .1, LEBAR + .5, a) * .12 + landai(2.6, 4.4, a) * (derau(x * .5, z * .5, benih + 2) - .5) * .34;
    const p = a > 1.3 && kolam(x); if (p) y += Math.max(0, p.muka + .13 + .16 * derau(x * .6, z, 8) - y0) * landai(1.35, 2.75, a) * (1 - landai(6, 14, a));   // tepi jalan dinaikkan, jadi airnya tertampung
    if (z > TEPI) y -= 2.2 * landai(TEPI, TEPI + .26, z) + landai(4, 15, z) * 5.5; return y;
  }

  /* ---------- Bahan ---------- */
  const D = K.tebing.map(glsl3), basah = { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -1e4)) };   // basah = tiga kolam terdekat: kiri, kanan, tinggi muka air
  const tanah = bahanTanah(K, { kunci: 'jalan', injak: `abs(p.z) - ${LEBAR.toFixed(2)}`, serat: 'vec2(p.x * .035, p.z * .3)', u: { uBasah: basah }, pars: 'uniform vec3 uBasah[3];', vertexColors: false,
    dalam: `j *= 1. - .22 * exp(-pow((abs(p.z) - ${jejak.toFixed(2)}) / .3, 2.));`,   // alur roda
    akhir: `vec4 b1 = texture2D(tDerau, vec2(p.x * .045 + p.z * .02, p.y * .2)), b2 = texture2D(tDerau, vec2(p.x * .16, p.y * .62));                                 // tebing: lapisan batu mendatar
    vec3 d = mix(${D[0]}, ${D[1]}, smoothstep(.4, .62, b1.r * .7 + b2.g * .3)); d = mix(d, ${D[2]}, smoothstep(.56, .7, b1.g * .7 + b2.r * .3) * .75); d *= .86 + b2.b * .28;
    for (int i = 0; i < 3; i++) k *= mix(vec3(1.), vec3(.6, .57, .6), smoothstep(.16, .0, p.y - uBasah[i].z - (n3.g - .5) * .14) * smoothstep(1.2, .0, max(uBasah[i].x - p.x, p.x - uBasah[i].y)) * (1. - smoothstep(2.6, 3.4, abs(p.z))));   // tanah di tepi air menggelap
    k = mix(k, d, tegak); hT = mix(hT, b1.r * .5 + b2.b * .12, tegak);` });
  const batuan = bahanBatu(K), kerikil = bahanBatu(K, { kunci: 'kerikil', tutup: .4 });

  /* ---------- Potongan ---------- */
  const terisi = (x, z) => (K.benda || []).some(([, jarak, zb]) => { const d = ((x - AWAL) % jarak + jarak) % jarak; return Math.min(d, jarak - d) < 1.1 && Math.abs(z - zb) < 1; });   // tanaman tidak menembus benda
  function buat(k) {
    const g = new THREE.Group(), x0 = k * POTONG, nX = POTONG / DX, nZ = ZS.length, r = acak(benih * 131 + k * 17), Y = Array.from({ length: nX + 3 }, (_, i) => ZS.map(z => H(x0 + (i - 1) * DX, z))), pos = [], nor = [], idx = [], n = new THREE.Vector3();
    for (let i = 0; i <= nX; i++) for (let j = 0; j < nZ; j++) { const a = Math.max(0, j - 1), b = Math.min(nZ - 1, j + 1); n.set(-(Y[i + 2][j] - Y[i][j]) / (2 * DX), 1, -(Y[i + 1][b] - Y[i + 1][a]) / (ZS[b] - ZS[a])).normalize(); pos.push(x0 + i * DX, Y[i + 1][j], ZS[j]); nor.push(n.x, n.y, n.z); if (i < nX && j < nZ - 1) { const q = i * nZ + j; idx.push(q, q + 1, q + nZ, q + 1, q + nZ + 1, q + nZ); } }   // normal dari beda tinggi: sambungan antar potongan tidak terlihat
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); t.setIndex(idx); const tm = new THREE.Mesh(t, tanah); tm.receiveShadow = true; g.add(tm);
    for (const [nama, jumlah, za, zb, ha, hb] of K.tanam) {
      const r = acak(`${benih} ${k} ${nama} ${za}`), dekat = [], jauh = [], jajar = BERJAJAR.has(nama), lebat = jajar ? jumlah : Math.ceil(jumlah * (hemat ? .55 : 1));   // rumah dan sejenisnya berjajar menghadap jalan, tidak disebar acak
      for (let i = 0; i < lebat; i++) { const x = x0 + (jajar ? (i + .3 + r() * .4) / jumlah : r()) * POTONG, z = campur(za, zb, r() ** 1.25), s = campur(ha, hb, r()), a = .86 + r() * .26, b = .94 + r() * .12, putar = r(), lebar = .9 + r() * .25, p = kolam(x); if (p && Math.abs(z) < 3.4 || terisi(x, z)) continue; (z > -16 ? dekat : jauh).push([letak(x, H(x, z) - s * .04, z, 0, jajar ? (putar - .5) * .25 : putar * 6.28, 0, s * lebar, s), a * b, a, a * (2 - b)]); }
      tanam(g, tumbuhan(nama, K, !hemat), bahanTanaman, dekat); tanam(g, tumbuhan(nama, K, false), bahanTanaman, jauh, ha > 2);
    }
    // juntaian menutup sambungan tanah dan batu di bibir tebing
    const [resepB, nB, b0, b1] = K.bibir, jB = Math.ceil(nB * (hemat ? .7 : 1)); tanam(g, tumbuhan(resepB, K, !hemat), bahanTanaman, Array.from({ length: jB }, (_, i) => { const x = x0 + (i + r()) / jB * POTONG, s = campur(b0, b1, r()), a = .88 + r() * .2; return [letak(x, H(x, TEPI) + .015, TEPI + .06, 0, (r() - .5) * .3, Math.atan((h(x + .5) - h(x - .5))), s * (r() < .5 ? -1.15 : 1.15), s, Math.abs(s)), a, a, a]; }), false);
    const batu = (n, ukuran, z) => Array.from({ length: n }, () => { const x = x0 + r() * POTONG, zz = z(), s = ukuran(), a = .88 + r() * .24; return [letak(x, H(x, zz) - s * .08, zz, 0, r() * 6.28, 0, s * (1 + r() * .4), s * (.75 + r() * .4), s), a, a, a]; }).filter(([m]) => !(kolam(m.elements[12]) && Math.abs(m.elements[14]) < 3));
    tanam(g, BATU, batuan, [...batu(7, () => .35 + r() ** 2 * 1, () => -4 - r() * 13), ...batu(3, () => .4 + r() * .5, () => 4.4 + r() * 3), ...batu(9, () => .9 + r() ** 2 * 2, () => -18 - r() * 40)]);
    tanam(g, BATU, batuan, Array.from({ length: 15 }, () => { const x = x0 + r() * POTONG, s = .22 + r() ** 2 * .45, a = .9 + r() * .2; return [letak(x, H(x, TEPI) - .5 - r() * 1.2, TEPI + .02, .3, r() * 6.28, 0, s * 1.3, s, s), a, a, a]; }), false);   // batu setengah tertanam di dinding tebing
    tanam(g, KERIKIL, kerikil, batu(hemat ? 30 : 64, () => .07 + r() ** 2 * .16, () => (r() < .5 ? -1 : 1) * (1.7 + r() * 1)), false);
    grup.add(g); potongan.set(k, g);
  }
  const buang = (k, g) => { grup.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); g.children[0].geometry.dispose(); potongan.delete(k); };
  function siapkan(x, jatah = 1) { const k0 = Math.floor(x / POTONG); for (const k of [k0, k0 + 1, k0 - 1, k0 + 2]) if (!potongan.has(k) && jatah-- > 0) buat(k); for (const [k, g] of potongan) if (k < k0 - 2 || k > k0 + 3) buang(k, g);
    [k0 - 1, k0, k0 + 1].flatMap(kolamDi).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3).forEach((p, i) => basah.value[i].set(p.kiri, p.kanan, p.muka)); }   // satu potongan per bingkai: tidak tersendat

  const ikuti = buatPunggung(grup, K, { hemat, benih });
  return { H, kolam, kolamDi, siapkan, ikuti, grup };
}
