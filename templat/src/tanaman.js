// Bentuk alam dari tiga alat saja: gumpal (tajuk, semak, salju), helai (rumput, daun, kelopak), dan pipa (batang, dahan, kaktus). Benda buatan manusia yang jauh atau berulang (rumah, peti, bangku) memakai alat keempat: balok. Gemuk dan halus seperti tanah liat.
// Tiap resep setinggi 1, berdiri di y = 0, muka depannya ke +z. Gelap di celah dan gradasi atas-bawah dipanggang ke warna titik. Atribut lentur: x = goyangnya, y = 1 dedaunan, di bawah 0 = menyala sendiri.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { acak, campur, derau, jepit, landai } from './bantu.js';
import { film } from './cahaya.js';

const TAU = Math.PI * 2, W = h => new THREE.Color(h), ring = (n, f, a0 = 0) => Array.from({ length: n }, (_, i) => f(a0 + i / n * TAU, i));
const jadi = (P, N, C, I, daun) => { const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('lentur', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => i % 2 ? (daun.length ? daun[i >> 1] : daun) : 0), 2)); g.setIndex(I); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g; };

/** Gumpalan bola yang melebur. B = [[x, y, z, r, (warna)]], warna = [atas, bawah]. Normal dibaurkan di pertemuan, segitiga di dalam dibuang, celah digelapkan.
 *  daun = 1 memberi gambar dedaunan | tutup = warna yang menempel di sisi atas (salju, pasir) | gepeng = pengali tinggi */
const bolaDasar = {};
export function gumpal(B, warna, { detail = 4, benjol = .07, baur = .25, daun = 0, tutup = null, gepeng = 1 } = {}) {
  const D = bolaDasar[detail] ||= (() => { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-4); })(), U = D.attributes.position, y0 = Math.min(...B.map(b => b[1] - b[3])), y1 = Math.max(...B.map(b => b[1] + b[3])), T = tutup && W(tutup);
  return mergeGeometries(B.map(([x, y, z, r, w = warna], bi) => {
    const P = [], N = [], C = [], L = [], dalam = [], atas = W(w[0]), bawah = W(w[1]);
    for (let i = 0; i < U.count; i++) {
      const ux = U.getX(i), uy = U.getY(i), uz = U.getZ(i), k = r * (1 + (derau(ux * 2.2 + bi * 7.3 + 9, uy * 2.2 + uz * 1.8 + 9, 3) - .5) * 2 * benjol), p = [x + ux * k, y + uy * k * gepeng, z + uz * k]; let s = 1e9, n = [ux, uy / gepeng, uz];
      B.forEach(([a, b, c, q], j) => { if (j === bi) return; const v = [p[0] - a, p[1] - b, p[2] - c], l = Math.hypot(...v) || 1, e = l - q, m = Math.exp(-Math.max(e, 0) / (r * baur)); s = Math.min(s, e); n = n.map((o, h) => o + v[h] / l * m); });
      const l = Math.hypot(...n) || 1, ny = n[1] / l, t = landai(.02, .98, .55 * (uy * .5 + .5) + .45 * (p[1] - y0) / (y1 - y0)), ao = .42 + .58 * landai(-.02 * r, .42 * r, s), c = bawah.clone().lerp(atas, t), salju = T ? landai(.05, .3, ny + (derau(p[0] * 9 + 3, p[2] * 9 + p[1] * 5, 5) - .5) * .6) : 0; if (T) c.lerp(T, salju);
      P.push(...p); N.push(n[0] / l, ny, n[2] / l); C.push(c.r * ao, c.g * ao, c.b * ao); L.push(daun * (1 - salju)); dalam.push(s < -.05 * r);
    }
    const I = [], X = D.index.array; for (let i = 0; i < X.length; i += 3) if (!(dalam[X[i]] && dalam[X[i + 1]] && dalam[X[i + 2]])) I.push(X[i], X[i + 1], X[i + 2]);
    return jadi(P, N, C, I, L);
  }));
}
// Selongsong: n ruas x m sisi mengikuti f(t, sudut) -> [x, y, z], ujungnya meruncing ke satu titik
function selongsong(n, m, f, ujung, warna, daun = 0) {
  const P = [], C = [], I = [], a = W(warna[0]), b = W(warna[1]);
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const c = b.clone().lerp(a, i / n); P.push(...f(i / n, j / m * TAU)); C.push(c.r, c.g, c.b); if (i < n) { const o = i * m + j, q = i * m + (j + 1) % m; I.push(o, o + m, q, q, o + m, q + m); } }
  P.push(...ujung); C.push(a.r, a.g, a.b); for (let j = 0; j < m; j++) I.push(n * m + j, (n + 1) * m, n * m + (j + 1) % m); return jadi(P, null, C, I, daun);
}
/** Helai: a = arah mata angin, miring lalu bengkok (radian dari tegak), p = panjang, l = setengah lebar, tebal = perbandingan tebal, bentuk = profil lebarnya */
const PROFIL = { rumput: t => Math.sin(Math.PI * (.22 + .78 * t)) ** .7, daun: t => Math.sin(Math.PI * (.06 + .94 * t ** .85)) ** .7, tebal: t => (.75 + .25 * Math.sin(Math.PI * Math.min(1, t * 1.7))) * Math.max(0, 1 - t ** 3.2) ** .75, kelopak: t => (.25 + .75 * t) * Math.max(0, 1 - t ** 5) ** .5 };
export function helai({ x = 0, y = 0, z = 0, a = 0, miring = .2, bengkok = .5, p = 1, l = .1, tebal = .42, bentuk = 'rumput', n = 5, m = 4 }, warna) {
  const T = [[x, y, z, miring]], cs = Math.cos(a), sn = Math.sin(a); for (let i = 1; i <= n; i++) { const [px, py, pz] = T[i - 1], h = miring + bengkok * i / n; T.push([px + cs * Math.sin(h) * p / n, py + Math.cos(h) * p / n, pz + sn * Math.sin(h) * p / n, h]); }
  return selongsong(n, m, (t, s) => { const [px, py, pz, h] = T[Math.round(t * n)], w = l * PROFIL[bentuk](Math.min(t, .99)), c = Math.cos(s) * w, q = Math.sin(s) * w * tebal; return [px - sn * c - cs * Math.cos(h) * q, py + Math.sin(h) * q, pz + cs * c - sn * Math.cos(h) * q]; }, T[n].slice(0, 3), warna);
}
/** Pipa: titik = jalurnya, r(t, sudut) = jari-jari; rusuk kaktus atau akar pohon cukup dengan mengubah r */
export function pipa(titik, r, warna, n = 12, m = 8) {
  const c = new THREE.CatmullRomCurve3(titik.map(p => new THREE.Vector3(...p))), K = c.computeFrenetFrames(n), q = typeof r === 'function' ? r : t => campur(r[0], r[1], t), u = c.getPointAt(1);
  return selongsong(n, m, (t, s) => { const i = Math.round(t * n), p = c.getPointAt(t), k = q(t, s), a = Math.cos(s) * k, b = -Math.sin(s) * k, N = K.normals[i], B = K.binormals[i]; return [p.x + N.x * a + B.x * b, p.y + N.y * a + B.y * b, p.z + N.z * a + B.z * b]; }, [u.x, u.y, u.z], warna);
}
const pindah = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)));
/** Balok bersudut bulat: w, h, d = ukuran, x, y, z = titik TENGAHNYA, warna = [atas, bawah]. r = bulatnya sudut | runcing = [x, z] mengecilkan sisi atasnya 0..1 (atap) | nyala = 0..1 menyala sendiri (jendela, lampu) */
export function balok(w, h, d, x, y, z, warna, { r = .02, runcing = [0, 0], rx = 0, ry = 0, rz = 0, nyala = 0 } = {}) {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * .45, h * .45, d * .45)), P = g.attributes.position, C = [], a = W(warna[0]), b = W(warna[1]); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  for (let i = 0; i < P.count; i++) { const t = P.getY(i) / h + .5, c = b.clone().lerp(a, t); P.setX(i, P.getX(i) * (1 - runcing[0] * t)); P.setZ(i, P.getZ(i) * (1 - runcing[1] * t)); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const q = mergeVertices(g, 1e-4); return pindah(jadi([...q.attributes.position.array], null, [...q.attributes.color.array], [...q.index.array], -nyala), x, y, z, rx, ry, rz);
}
const terang = (g, k = .65) => { const N = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i).multiplyScalar(1 - k); v.y += k; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; };   // rumput disinari seperti tanahnya, jadi hamparannya tidak belang
const rumpun = (n, w, l = .1, sebar = .55, b = 1) => { const r = acak(b); return [helai({ miring: .04, bengkok: .14, l: l * 1.1 }, w), ...ring(n, (a, i) => { const luar = i % 2; return helai({ x: Math.cos(a) * .06, z: Math.sin(a) * .06, a: a + r() * .5, miring: (luar ? .42 : .15) + r() * .16, bengkok: sebar * (luar ? 1.3 : .7) * (.7 + r() * .6), p: (luar ? .52 : .74) + r() * .2, l }, w); })].map(g => terang(g)); };
// Juntaian selebar 1 m di bibir tebing: baris belakang panjang dan gelap, baris depan pendek dan terang. Yang leleh dipakai untuk salju, krim, lumpur
const juntai = (n, w, l, b) => { const r = acak(b), gelap = [w[0], w[1]].map(c => '#' + W(c).multiplyScalar(.62).getHexString()); return [0, 1].flatMap(baris => Array.from({ length: n }, (_, i) => helai({ x: (i + r()) / n - .5, y: baris * .02, z: -.12 + baris * .06, a: Math.PI / 2 + (r() - .5) * .9, miring: .75 + r() * .3, bengkok: 1.5 + r() * .7, p: (baris ? .48 : .85) + r() * .4, l: l * (.8 + r() * .5), n: 6 }, baris ? w : gelap))).map(g => terang(g, .45)); };
const juntaiLeleh = (w, b) => { const r = acak(b); return [gumpal(Array.from({ length: 6 }, (_, i) => [(i + .5) / 6 - .5, -.06 + r() * .05, -.1, .17 + r() * .05]), w, { detail: 3, benjol: .03, gepeng: .9 }), ...Array.from({ length: 5 }, (_, i) => { const x = (i + .3 + r() * .4) / 5 - .5, p = .22 + r() * .5; return pipa([[x, -.05, .02], [x, -.05 - p * .5, .06], [x, -.05 - p, .06]], t => .075 * (1 - t) ** .55 + .02 * Math.sin(t * 3.1416) + .012, w, 7, 7); })]; };
const bunga = (kelopak, tengah, daun) => [[0, .8, 0, 1.1], [-.25, .55, .09, .9], [.26, .5, .03, .9]].flatMap(([x, h, z, s]) => [pipa([[x * .2, 0, z * .2], [x * .6, h * .55, z * .6], [x, h, z]], [.03, .022], daun, 5, 5), pindah(mergeGeometries([...ring(7, a => helai({ x: Math.cos(a) * .035, z: Math.sin(a) * .035, a, miring: 1.25, bengkok: -.35, p: .17, l: .085, bentuk: 'kelopak', n: 3 }, kelopak)), gumpal([[0, .035, 0, .058]], tengah, { detail: 1 })]), x, h, z, 1 + z, 0, -x * .8, s)]).concat(ring(4, a => helai({ a, miring: .75, bengkok: .6, p: .42, l: .08, bentuk: 'daun' }, daun), .7));
const tajuk = (n, dekat, warna, b) => { const r = acak(b); return gumpal([[0, .66, 0, .25], [.02, .85, .01, .16], ...ring(4, a => [Math.cos(a) * .17, .76 + r() * .04, Math.sin(a) * .17, .15 + r() * .03], .4), ...ring(n, a => [Math.cos(a) * (.25 + r() * .04), .57 + r() * .05, Math.sin(a) * (.25 + r() * .04), .14 + r() * .04]), ...ring(4, a => [Math.cos(a) * .15, .43, Math.sin(a) * .15, .12], .9)], warna, { detail: dekat ? 5 : 2, daun: 1 }); };
const batang = w => pipa([[0, -.03, 0], [.02, .16, .01], [-.01, .33, 0], [0, .5, 0]], (t, s) => .062 - .02 * t + .045 * (1 - t) ** 5 * (1 + .35 * Math.cos(s * 5)), w, 8, 10);

const cemara = (warna, kulit, tutup) => (K, dekat) => [pipa([[0, -.02, 0], [.01, .16, 0], [0, .32, 0]], (t, s) => .05 + .032 * (1 - t) ** 4 * (1 + .3 * Math.cos(s * 5)), kulit, 4, 9), ...[[.24, .24, 8, .105], [.42, .185, 7, .092], [.59, .13, 6, .078], [.74, .075, 5, .062]].map(([y, R, n, r], i) => gumpal([[0, y + .07, 0, R * .78], ...ring(n, a => [Math.cos(a) * R, y - .012, Math.sin(a) * R, r], i * .5)], warna, { detail: dekat ? 4 : 2, daun: 1, tutup })), gumpal([[0, .87, 0, .06], [0, .94, 0, .035]], [tutup || warna[0], warna[0]], { detail: 2, daun: tutup ? 0 : 1 })];

/* ---------- Buatan manusia ---------- */
const KAYU = ['#a9744a', '#4b2f3c'], FONDASI = ['#8a84a0', '#4a4668'];
// Rumah: fondasi yang tertanam supaya tidak melayang di lereng, atap genteng empat susun yang gemuk, teritis, tiga jendela. gelap = jendela yang lampunya mati
const rumah = (dinding, atap, gelap) => () => [
  balok(.93, .30, .66, 0, -.09, 0, FONDASI, { r: .04 }), balok(.84, .62, .56, 0, .31, 0, dinding, { r: .035 }),
  ...[0, 1, 2, 3].map(i => balok(1.06 - .15 * i, .125, .82 - .19 * i, 0, .655 + .088 * i, 0, atap, { r: .05, runcing: [.1, .22] })), balok(.60, .06, .12, 0, .985, 0, atap, { r: .03 }),
  balok(.92, .035, .20, 0, .285, .345, ['#c2576a', '#6a2f5c'], { r: .012, rx: .38 }),
  ...[-.26, 0, .26].flatMap((x, i) => [balok(.18, .21, .04, x, .45, .275, KAYU, { r: .015 }), balok(.13, .16, .04, x, .45, .287, i === gelap ? ['#4a4a90', '#2d2c66'] : ['#ffdc8a', '#ff9440'], { r: .012, nyala: i === gelap ? 0 : .8 }), balok(.014, .16, .045, x, .45, .29, KAYU, { r: .004 })]),
  balok(.42, .21, .04, -.12, .115, .275, ['#ffb35c', '#b4512f'], { r: .012, nyala: .45 }), balok(.16, .23, .04, .27, .125, .275, ['#5a4a94', '#34285f'], { r: .012 }),
];
const peti = () => [...[.17, .50, .83].flatMap(y => [[0, .47], [0, -.47]].map(([x, z]) => balok(1.36, .27, .07, x, y, z, KAYU, { r: .025 })).concat([-.66, .66].map(x => balok(.07, .27, .90, x, y, 0, KAYU, { r: .025 })))), ...[-.60, .60].flatMap(x => [-.42, .42].map(z => balok(.13, 1, .13, x, .5, z, ['#8a5a3c', '#3d2636'], { r: .025 }))), gumpal(Array.from({ length: 15 }, (_, i) => [(i % 5 - 2) * .25, .93 + (i % 2) * .05, (Math.floor(i / 5) - 1) * .26, .15]), ['#ffa63e', '#b4442e'], { detail: 2, benjol: .02, baur: .1 })];   // peti kayu penuh jeruk
const bangku = w => () => [balok(.86, .13, .86, 0, .935, 0, w, { r: .05 }), ...[-1, 1].flatMap(x => [-1, 1].map(z => pipa([[x * .32, .9, z * .32], [x * .37, .45, z * .37], [x * .43, 0, z * .43]], [.075, .06], w, 3, 6))), ...[-1, 1].flatMap(s => [balok(.62, .07, .05, 0, .42, s * .37, w), balok(.05, .07, .62, s * .37, .42, 0, w)])];
const kayuDuduk = () => { const kulit = ['#ad7a56', '#6b4538'], isi = ['#ecc28c', '#c98f58'], iris = (a, b, r) => pipa([a, a.map((v, i) => (v + b[i]) / 2), b], t => r * Math.sqrt(1 - t * t * .9), isi, 4, 20); return [pipa([[-2.1, .46, 0], [0, .52, .1], [2.1, .45, 0]], (t, s) => .5 * (1 + .05 * Math.cos(s * 7 + Math.sin(t * 6)) + .03 * Math.cos(s * 13 + t * 5) + .05 * Math.sin(t * 9 + s * 2)), kulit, 18, 30), pipa([[.8, .7, .1], [.95, 1.1, .2], [1.02, 1.24, .24]], [.17, .13], kulit, 4, 9), iris([1.02, 1.23, .24], [1.04, 1.28, .25], .115), ...[-1, 1].map(a => iris([a * 2.02, .46, 0], [a * 2.15, .46, 0], .45))]; };

/* ---------- Bawah laut ---------- */
const membulat = (t, k = .8) => Math.sqrt(Math.max(.04, 1 - (Math.max(0, t - k) / (1.02 - k)) ** 2));   // ujung dahan yang tumpul
/** Menyatukan bentuk, menjadikannya setinggi 1, lalu mewarnainya menurut tinggi: pangkalnya gelap, ujungnya terang. Untuk yang bercabang: warna per dahan membuatnya belang */
const rakit = (L, [a, b, c = a]) => { const g = mergeGeometries(L), P = g.attributes.position, C = g.attributes.color, [A, B, U] = [a, b, c].map(w => W(w)), w = new THREE.Color(); g.computeBoundingBox(); const s = 1 / g.boundingBox.max.y; g.scale(s, s, s); for (let i = 0; i < P.count; i++) { const y = P.getY(i); w.copy(B).lerp(A, landai(0, .8, y)).lerp(U, landai(.62, 1, y)); C.setXYZ(i, w.r, w.g, w.b); } return [g]; };   // satu benda setinggi 1 m; warna: badan (a), pangkal (b), ujung (c)
const ukir = (g, f) => { const { position: P, normal: N, color: C } = g.attributes; for (let i = 0; i < P.count; i++) { const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], [d, k] = f(x, y, z); P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } return g; };   // f = [geser searah permukaan (m), pengali terang]
const karangTanduk = (w, b) => (K, dekat) => { const r = acak(b), L = [], CB = [dekat ? 5 : 4, 3, 2], tumbuh = (p, a, m, l, j, d) => { const q = [p[0] + Math.cos(a) * Math.sin(m) * l, p[1] + Math.cos(m) * l, p[2] + Math.sin(a) * Math.sin(m) * l], n = CB[d]; L.push(pipa([p, [campur(p[0], q[0], .62), campur(p[1], q[1], .42), campur(p[2], q[2], .62)], q], t => j * (1 - .3 * t) * (n ? 1 : membulat(t, .7)), w, dekat ? 4 : 3, dekat ? 6 : 5)); for (let i = 0; i < (n || 0); i++) tumbuh(q, d ? a + (i - (n - 1) / 2) * 1.5 + (r() - .5) * .7 : (i + r() * .6) / n * TAU, d ? m * (.25 + r() * .95) : .4 + r() * .55, l * (d ? .5 + r() * .5 : 1.3 + r() * .5), j * .77, d + 1); }; tumbuh([0, -.04, 0], 0, .05, .2, .085, 0); return rakit(L, w); };
const kipasLaut = (w, b) => (K, dekat) => { const r = acak(b), L = [], tumbuh = (x, y, m, l, j, d) => { const u = x + Math.sin(m) * l, v = y + Math.cos(m) * l; L.push(pipa([[x, y, 0], [x + Math.sin(m * .7) * l * .5, y + Math.cos(m * .7) * l * .5, (r() - .5) * .03], [u, v, 0]], t => j * (1 - .3 * t), w, dekat ? 4 : 2, dekat ? 5 : 4)); if (d) for (const s of d > 3 ? [-1.25, 0, 1.25] : [-1, 1]) tumbuh(u, v, m * .82 + s * (.3 + r() * .16), l * (.76 + r() * .16), j * .73, d - 1); }; tumbuh(0, -.03, 0, .2, .045, 4); return rakit(L, w); };   // pipih menghadap +z
const rumputLaut = (w, b) => (K, dekat) => { const r = acak(b); return [[0, 0, 1], [.085, .05, .78], [-.06, .085, .6]].flatMap(([x, z, h], q) => [pipa([[x, -.02, z], [x + .025, h * .33, z], [x - .02, h * .66, z + .01], [x + .01, h * .97, z]], [.013, .007], w, 7, 4), ...Array.from({ length: Math.round((dekat ? 17 : 11) * h) }, (_, i, A) => helai({ x, y: h * (.07 + .9 * i / (17 * h) * (dekat ? 1 : 1.55)), z, a: i * 2.4 + q, miring: .95 + r() * .35, bengkok: -.75 - r() * .35, p: .17 + r() * .09, l: .023, tebal: .3, bentuk: 'daun', n: 5 }, w))]).map(g => terang(g, .4)); };

// Resep: (K = baris konsep, dekat = versi rinci) -> daftar bentuk. Resep baru cukup ditambahkan di sini lalu disebut di konsep.js
export const RESEP = {
  rumput: K => rumpun(9, [K.tanah[2], K.tanah[1]], .1, .6, 3),
  rumputBeku: K => rumpun(7, ['#ffffff', '#8f9ec4'], .075, .7, 4),
  rumputKering: K => rumpun(8, [K.tanah[2], '#a8503a'], .075, .75, 5),
  juntai: K => juntai(12, [K.tanah[2], K.tanah[1]], .075, 3),
  juntaiKering: K => juntai(6, [K.tanah[2], '#a8503a'], .055, 5),
  juntaiSalju: () => juntaiLeleh(['#ffffff', '#9db6e6'], 4),
  bunga: K => bunga(['#ffffff', '#cfd2ea'], ['#ffd62e', '#ee9c14'], [K.tanah[2], K.tanah[1]]),
  bungaJingga: K => bunga(['#ffa63e', '#ee5a1c'], ['#ffe768', '#f2b322'], [K.tanah[2], K.tanah[1]]),
  semak: (K, dekat) => [gumpal([[0, .5, 0, .48], [-.42, .36, .06, .34], [.42, .38, .02, .35], [-.16, .32, .36, .31], [.22, .33, .34, .3], [.16, .68, -.06, .3], [-.2, .62, -.03, .28]], [K.tanah[0], '#1f6a34'], { detail: dekat ? 4 : 2, daun: 1 })],
  pohon: (K, dekat) => [batang(['#a86c42', '#5e3626']), tajuk(7, dekat, ['#a4dc42', '#2c7c36'], 8)],
  pohonMekar: (K, dekat) => [batang(['#9c6350', '#58322f']), tajuk(6, dekat, ['#ffc4d6', '#d9608f'], 21)],
  gundukan: (K, dekat) => [gumpal([[0, .2, 0, .8], [-.8, .1, .1, .5], [.75, .08, -.1, .55]], ['#ffffff', '#a9c0ea'], { detail: dekat ? 4 : 2, gepeng: .8, benjol: .04 })],
  semakSalju: (K, dekat) => [gumpal([[0, .5, 0, .46], [-.42, .34, .06, .33], [.42, .36, .02, .34], [-.12, .3, .36, .3], [.18, .68, -.06, .28]], ['#4f9a72', '#1c4a4c'], { detail: dekat ? 5 : 2, daun: 1, tutup: '#ffffff' })],
  cemara: cemara(['#58a886', '#143f48'], ['#8a5c46', '#4a2e2a'], '#ffffff'), pinus: cemara(['#5aa86a', '#153f4a'], ['#7a6354', '#40312f'], null),
  ranting: () => { const w = ['#a78a94', '#4d3c4c'], S = [[0, .5, 0, -.32, .86, .1], [.02, .42, 0, .34, .8, -.08], [0, .62, 0, .1, 1, .06], [0, .34, 0, -.36, .58, -.1], [.01, .56, 0, .2, .84, .24]]; return [pipa([[0, -.02, 0], [.03, .2, 0], [-.02, .42, .01], [0, .66, 0]], t => .055 - .03 * t + .03 * (1 - t) ** 5, w, 8, 8), ...S.map(([x, y, z, a, b, c]) => pipa([[x, y, z], [campur(x, a, .6), campur(y, b, .4), campur(z, c, .6)], [a, b, c]], [.03, .008], w, 6, 5)), gumpal(S.map(([, , , a, b, c]) => [a, b, c, .05]), ['#ffffff', '#b5c6ea'], { detail: 1 })]; },
  kaktus: (K, dekat) => { const w = ['#7fc46a', '#1f6b5e'], r = R => (t, s) => R * (1 + .1 * Math.cos(s * 9)) * Math.sqrt(Math.max(.02, 1 - Math.max(0, t - .86) ** 2 / .0208)) * (.92 + .08 * Math.sin(t * 3)), n = dekat ? 16 : 8, m = dekat ? 36 : 18; return [pipa([[0, -.03, 0], [.01, .4, 0], [0, .97, 0]], r(.115), w, n, m), pipa([[.08, .36, 0], [.24, .37, .02], [.29, .48, .02], [.29, .74, .01]], r(.068), w, n, m), pipa([[-.08, .5, 0], [-.21, .5, -.02], [-.26, .59, -.02], [-.26, .82, 0]], r(.06), w, n, m), ...[[0, .98, 0, .05], [.29, .75, .01, .035], [-.26, .83, 0, .032]].map(b => gumpal([b, ...ring(5, a => [b[0] + Math.cos(a) * b[3], b[1] + .01, b[2] + Math.sin(a) * b[3], b[3] * .6])], ['#ffd3e2', '#e8487c'], { detail: 1 }))]; },
  agave: () => [...ring(8, (a, i) => helai({ x: Math.cos(a) * .09, z: Math.sin(a) * .09, a, miring: .95 + (i % 2) * .14, bengkok: -.25, p: .8, l: .13, bentuk: 'tebal', tebal: .5, n: 6, m: 6 }, ['#b9e08e', '#2d7f78'])), ...ring(6, a => helai({ x: Math.cos(a) * .05, z: Math.sin(a) * .05, a, miring: .48, bengkok: -.2, p: .9, l: .115, bentuk: 'tebal', tebal: .5, n: 6, m: 6 }, ['#cdeb9a', '#3c9080']), .4), helai({ miring: .05, bengkok: .05, p: .95, l: .09, bentuk: 'tebal', tebal: .7, n: 5, m: 6 }, ['#d8f0a6', '#4aa08a'])],
  jamur: (K, dekat) => [[0, 0, 1, 0], [-.3, .14, .58, .5], [.27, .2, .46, -.45]].flatMap(([x, z, s, a]) => { const d = dekat ? 20 : 10; return [pipa([[x, 0, z], [x + a * .05 * s, .35 * s, z], [x + a * .12 * s, .7 * s, z]], t => s * (.13 - .05 * Math.sin(t * 3.1416) + .03 * (1 - t) ** 3), ['#fff3dc', '#c9a9a0'], 6, 9), pipa([[x + a * .12 * s, .55 * s, z], [x + a * .13 * s, .78 * s, z], [x + a * .15 * s, 1.0 * s, z]], t => s * .36 * Math.sqrt(Math.max(.004, 1 - Math.max(0, t - .16) ** 2 / .7056)) * Math.min(1, .72 + t * 1.75), ['#ff7d5e', '#c22f52'], 10, d), ...[[.18, .3, .06], [-.2, .1, .05], [.02, -.24, .055], [.05, .05, .07]].map(([dx, dz, r]) => gumpal([[x + a * .14 * s + dx * s, (.93 - Math.hypot(dx, dz) * .52) * s, z + dz * s, r * s]], ['#fff6e4', '#f0d2c8'], { detail: 1, gepeng: .6 }))]; }),
  rumah: rumah(['#fff0d2', '#b98d84'], ['#d0604a', '#7c2f3e'], 1), rumahB: rumah(['#9fd0c8', '#4f7f92'], ['#8a5fb0', '#46307c'], 2), rumahC: rumah(['#f2b9a4', '#a05a72'], ['#4a78b8', '#2a3c7c'], 0),
  lamun: () => rumpun(10, ['#b4cf62', '#24705f'], .045, .8, 3), rumputLaut: rumputLaut(['#b4cc4e', '#2f7550'], 12),
  karangTanduk: karangTanduk(['#ff9c84', '#c23f6c', '#ffe0cf'], 5), karangBiru: karangTanduk(['#8fb2ff', '#5a48b4', '#e4efff'], 9), kipasLaut: kipasLaut(['#d79bff', '#7a3bb0'], 4),
  karangOtak: (K, dekat) => [[[[0, .34, 0, .62]], dekat ? 12 : 9], [[[.42, .2, .16, .36], [-.38, .22, -.08, .4]], dekat ? 7 : 5]].map(([B, detail]) => ukir(gumpal(B, ['#f1efa2', '#7da35c'], { detail, benjol: .03 }), (x, y, z) => { const [a, b, c] = [x, y, z].map(v => v * 14), s = 1 - landai(.1, .7, Math.abs(Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a))); return [-.04 * s, 1 - .66 * s]; })),   // alur berliku seperti otak: garis nol sebuah giroid
  karangTabung: (K, dekat) => [[0, 0, .97], [.21, .07, .72], [-.17, .13, .62], [.05, -.21, .8], [-.2, -.1, .84], [.15, .23, .46]].flatMap(([x, z, h], i) => { const q = [x * 1.25, h, z * 1.25]; return [pipa([[x * .55, -.02, z * .55], [x * .9, h * .5, z * .9], q], t => .105 * (.68 + .5 * t + .05 * Math.sin(t * 24 + i)), ['#ffc851', '#d5553c'], dekat ? 12 : 5, dekat ? 12 : 7), gumpal([[...q, .1]], ['#7a2c3c', '#5a2038'], { detail: 1, gepeng: .16 })]; }),
  karangMeja: (K, dekat) => { const w = ['#ffc4cf', '#9a64a8']; return [pipa([[0, -.03, 0], [.05, .3, 0], [0, .8, .02]], t => .15 - .07 * t + .16 * t ** 5, w, 7, 9), ...[[[[0, .9, 0, .62], [.44, .87, .2, .4], [-.42, .9, -.12, .44], [.05, .88, .46, .36]], 8], [[[.3, .52, .12, .34], [.52, .5, -.1, .24]], 5]].map(([B, detail]) => ukir(gumpal(B, w, { detail: dekat ? detail : 3, gepeng: .15, benjol: .1 }), (x, y, z) => { const R = Math.hypot(x, z), e = landai(.3, .75, R); return [e * .035 * Math.sin(Math.atan2(z, x) * 17 + R * 4), .82 + .4 * e]; }))]; },   // tepinya berombak dan lebih terang
  anemon: (K, dekat) => [pipa([[0, -.02, 0], [0, .2, 0], [0, .42, 0]], t => .23 + .1 * t * t, ['#d96a9c', '#7a3272'], 5, 11), ...[[.3, 12, 1], [.19, 9, .6], [.07, 5, .22]].flatMap(([d, n, m], i) => ring(n, a => { const f = k => [Math.cos(a) * k, Math.sin(a) * k], [p, q, u] = [f(d * .7), f(d + .16 * m), f(d + .34 * m)]; return pipa([[p[0], .36, p[1]], [q[0], .66, q[1]], [u[0], .84 + i * .07, u[1]]], t => (.044 - .014 * t) * (1 + .7 * landai(.62, .9, t)) * membulat(t, .86), ['#ffe3ea', '#ee6f9f'], dekat ? 7 : 4, dekat ? 6 : 4); }, i * .3))],
  peti, kayuDuduk, bangku: bangku(['#3f8fe0', '#234a9c']), bangkuMerah: bangku(['#e8503c', '#8a2440']),
};
// Buatan manusia: berjajar rapi dan menghadap jalan (medan.js) atau pusat lapangan (lapang.js), tidak disebar acak seperti tanaman
export const BERJAJAR = new Set(['rumah', 'rumahB', 'rumahC']);
// Seberapa lentur tiap resep digoyang angin; yang tidak disebut diam
const LENTUR = { juntai: .1, juntaiKering: .12, rumput: .24, rumputBeku: .12, rumputKering: .26, bunga: .22, bungaJingga: .22, semak: .05, pohon: .035, pohonMekar: .035, cemara: .03, pinus: .03, semakSalju: .02, ranting: .02, agave: .015, lamun: .26, rumputLaut: .11, anemon: .2, kipasLaut: .05 };
const simpan = {};
export function tumbuhan(nama, K, dekat) {
  if (!RESEP[nama]) throw Error(`resep '${nama}' tidak ada di tanaman.js; pilihannya ${Object.keys(RESEP).join(', ')}`);
  const k = nama + dekat; if (simpan[k]) return simpan[k]; const g = mergeGeometries(RESEP[nama](K, dekat)), P = g.attributes.position, L = g.attributes.lentur; for (let i = 0; i < P.count; i++) L.setX(i, (LENTUR[nama] || 0) * jepit(Math.abs(P.getY(i)), 0, 2) ** 1.5); return simpan[k] = g;
}
export const bahanTanaman = film({ kunci: 'tanaman', goyang: true, relief: 1, tembus: .3, tepi: .45, gores: .05, side: THREE.DoubleSide, warna: `if (vDaun < -.01) totalEmissiveRadiance += diffuseColor.rgb * -vDaun * 1.7;
  if (vDaun > .02) {
  vec3 b = pow(abs(vNO), vec3(5.)), p = vO * .42; b /= b.x + b.y + b.z; vec3 x = texture2D(tDaun, p.zy).rgb, y = texture2D(tDaun, p.xz).rgb, z = texture2D(tDaun, p.xy).rgb; float g = x.r * b.x + y.r * b.y + z.r * b.z, k = smoothstep(80., 14., length(vViewPosition)) * smoothstep(.1, .9, vDaun);
  gN = (vec3(0., x.b, x.g) * b.x + vec3(y.g, 0., y.b) * b.y + vec3(z.g, z.b, 0.) * b.z - .5 * vec3(b.y + b.z, b.x + b.z, b.x + b.y)) * 2.2 * k; diffuseColor.rgb *= mix(1., mix(.55, 1.36, smoothstep(.12, .75, g)), (.3 + .7 * k) * vDaun); }` });
