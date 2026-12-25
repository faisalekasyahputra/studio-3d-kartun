// Bahan dan bentuk alam yang dipakai bersama oleh jalan berbukit (medan.js) dan tanah lapang (lapang.js): tanah, batu, cara menanam, pegunungan.
// Permukaan tanah baru atau bentuk pegunungan baru cukup ditambahkan di sini, lalu kedua panggung bisa memakainya.
import * as THREE from 'three';
import { acak, campur, derau, landai } from './bantu.js';
import { film } from './cahaya.js';
import { gumpal } from './tanaman.js';

export const glsl3 = w => { const c = new THREE.Color(w); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };   // '#rrggbb' menjadi vec3 untuk ditulis di dalam GLSL

/** GLSL ubin(p): susunan paving. x = 1 di batu, 0 di sela; y, z = dua angka acak tiap batu. Dipakai tanah dan cermin di basah.js, jadi susunannya selalu cocok */
export const UBIN = `vec3 ubin(vec2 p) { vec2 q = p * vec2(1.9, 2.5); q.x += .5 * mod(floor(q.y), 2.); vec2 s = floor(q), f = fract(q) - .5; return vec3(smoothstep(.05, -.04, length(max(abs(f) - .3, 0.)) - .13), fract(sin(dot(s, vec2(12.9, 78.2))) * 43758.5), fract(sin(dot(s, vec2(39.3, 11.7))) * 43758.5)); }`;

/** Tanah: dua nada warna dari derau, dan tanah terinjak (jalan, lapangan) yang tepinya tidak rata. Semuanya dihitung per piksel dari letaknya di dunia, jadi tidak ada gambar yang berulang.
 *  injak   GLSL: jarak titik p ke tepi tanah terinjak (m, negatif = di dalam)      serat = GLSL: koordinat corak tanah terinjak, memanjang searah jalan atau sama ke segala arah
 *  kasar   seberapa tidak rata tepinya      dalam = GLSL yang mengubah j, warna tanah terinjak      akhir = GLSL yang mengubah k, warna akhirnya, dan hT, reliefnya (m)
 *  Tersedia di dalamnya: p (titik dunia), dk (1 dekat, 0 jauh), n1 n2 n3 (derau besar, sedang, halus), jk (jarak ke tepi), tegak (1 = dinding). K.lantai = 'ubin' mengganti tanah terinjaknya menjadi paving */
export function bahanTanah(K, { kunci, injak, serat, kasar = 1, dalam = '', akhir = '', pars = '', ...lain }) {
  const [T, J] = [K.tanah, K.jalan].map(l => l.map(glsl3)), paving = K.lantai === 'ubin', pasir = K.lantai === 'pasir';
  return film({ kunci: 'tanah' + kunci + K.nama, gores: .05, tepi: .16, relief: 1, pars: (paving ? UBIN : '') + pars, ...lain, warna: `
    vec3 p = vO; float jauhnya = length(vViewPosition), dk = smoothstep(62., 9., jauhnya), tegak = smoothstep(.74, .5, vNO.y);
    vec4 n1 = texture2D(tDerau, p.xz * .017), n2 = texture2D(tDerau, mat2(.8, .6, -.6, .8) * p.xz * .11), n3 = texture2D(tDerau, mat2(.36, .93, -.93, .36) * p.xz * .46, 1.);
    vec3 k = mix(${T[0]}, ${T[1]}, smoothstep(.32, .72, n1.r * .6 + n2.g * .4)); k = mix(k, ${T[2]}, smoothstep(.55, .82, n2.r * .55 + n3.g * .45) * .6); hT = (n2.r * .16 + n3.g * .06) * dk;
    float jk = ${injak} - ((n2.r - .5) * .5 + (n2.a - .5) * .16 + (n3.g - .5) * .1) * ${kasar.toFixed(2)}, sr = texture2D(tDerau, ${serat}, .7).g, hJ = (sr * .05 + n3.g * .04) * dk;   // jk < 0: tanah terinjak
    vec3 j = mix(${J[0]}, ${J[1]}, smoothstep(.36, .74, sr * .6 + n2.g * .4)); j = mix(j, ${J[2]}, smoothstep(.56, .8, n3.r * .55 + sr * .45) * .55);
    ${paving ? `{ vec3 u = ubin(p.xz); float rinci = smoothstep(26., 8., jauhnya); j = mix(${J[0]}, ${J[1]}, smoothstep(.3, .75, n1.r * .6 + u.y * .4)); j = mix(j, ${J[2]}, step(.8, u.y) * .55); j = mix(${J[1]} * .62, j, mix(.8, u.x, rinci)); hJ = u.x * (.03 + .014 * u.y) * rinci; }` : ''}
    ${dalam} j *= mix(${pasir ? '1.' : '.8'}, 1., smoothstep(0., .5, -jk)); float lj = ${pasir ? '1.8' : '.04 + fwidth(jk)'}, g = smoothstep(-lj, lj, jk);                                                      // tepinya menggelap
    k = mix(j, k * mix(${pasir ? '1.' : '.72'}, 1., smoothstep(0., .5, jk)), g); hT = mix(hJ, hT, smoothstep(-.18, .18, jk));
    ${pasir ? `{ float f = dot(p.xz, vec2(.36, .93)) * 17. + (n1.r - .5) * 30. + (n2.g - .5) * 8., g2 = f + .6 * sin(f), kuat = smoothstep(34., 9., jauhnya) * smoothstep(.86, .985, vNO.y) * smoothstep(.2, .55, n1.g * .4 + n2.r * .6); k *= 1. + kuat * (.085 * sin(g2) - .03); hT = (hT * .5 + kuat * .02 * sin(g2)) * smoothstep(.06, .26, abs(dot(vNO, normalize(cameraPosition - vO)))); }   // riak pasir: punggungnya tajam sebelah, hilang di lereng dan di kejauhan` : ''}
    ${akhir} diffuseColor.rgb *= k;` });
}

/** Batu dua nada dengan penutup di sisi atasnya (lumut, salju, pasir). tutup = seberapa tebal: 1 penuh, .4 tipis untuk kerikil, 0 tanpa penutup | akhir = GLSL tambahan, misalnya jelaga; tersedia b (derau) */
export const bahanBatu = (K, { kunci = '', tutup = 1, akhir = '' } = {}) => film({ kunci: 'batu' + kunci + K.nama, gores: .06, tepi: .5, relief: 1, warna: `vec4 b = vec4(tiga(tDerau, vO * .5, vNO), 1.); hT = b.r * .1 + b.b * .05; diffuseColor.rgb *= mix(${glsl3(K.batu[1])}, ${glsl3(K.batu[0])}, smoothstep(.3, .66, b.r * .7 + b.g * .3)) * (.85 + .3 * b.b); ${tutup ? `diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl3(K.batu[2])}, smoothstep(.5, .62, vNO.y + (b.g - .5) * .5) * ${tutup.toFixed(2)});` : ''} ${akhir}` });
export const BATU = gumpal([[0, .1, 0, .62], [.42, -.02, .12, .4], [-.36, -.04, -.1, .42]], ['#ffffff', '#c8c4d2'], { detail: 3, benjol: .3, baur: .12 }), KERIKIL = gumpal([[0, 0, 0, .5]], ['#ffffff', '#b8b2bc'], { detail: 2, benjol: .3 });

/* ---------- Menanam: satu bentuk, banyak salinan, satu panggilan gambar ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export const letak = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).clone();
/** isi = [[letak(...), r, g, b]]: satu baris tiap salinan; r, g, b = pengali warnanya */
export function tanam(ke, g, bahan, isi, bayang = true) { if (!isi.length) return; const m = new THREE.InstancedMesh(g, bahan, isi.length); isi.forEach(([mt, ...w], i) => { m.setMatrixAt(i, mt); m.setColorAt(i, C.setRGB(...w)); }); m.castShadow = bayang; m.receiveShadow = true; m.computeBoundingSphere(); ke.add(m); return m; }

/* ---------- Pegunungan: tiga cincin mengelilingi kamera ---------- */
/** SATU ISIAN = SATU BENTUK. Sebut namanya di kolom `punggung` konsep.
 *  tinggi  [terendah, tertinggi] puncaknya (m) untuk tiga lapis, dari dekat ke jauh
 *  garis   satu puncak dilihat dari depan: u = 0 di tengah, 1 di tepi, hasilnya tinggi 0..1      naik = lerengnya dilihat dari samping: v = 0 di kaki, 1 di puncak, hasilnya 0..1
 *  warna   GLSL coraknya; mengalikan diffuseColor.rgb
 *  Boleh kosong: nada(f, acak) = letak warna atas, f = 0 di kaki | lipat = [banyaknya, dalamnya m] lipatan lereng | gerigi = kasarnya garis langit | puncak = banyaknya puncak tiap lapis, lebar = [tersempit, terlebar] radian | tebal = tebal ke arah kamera (m) | ruas = titik sekeliling */
const PUNGGUNG = {
  kubah: { tinggi: [[5, 12], [13, 24], [24, 40]], garis: u => Math.sqrt(1 - u * u), naik: v => Math.sin(v * Math.PI / 2), lipat: [60, 7], warna: 'vec3 b = tiga(tDerau, vO * .035, vNO); diffuseColor.rgb *= .86 + .28 * smoothstep(.3, .7, b.r);' },
  runcing: { tinggi: [[5, 13], [18, 34], [34, 58]], garis: u => (1 - u) ** 1.15, naik: v => v ** 1.25, lipat: [120, 11], gerigi: .16, nada: (f, n) => landai(.25, .75, f + (n - .5) * .5), warna: 'vec3 b = tiga(tDerau, vO * .03, vNO); diffuseColor.rgb *= mix(vec3(.52, .58, .72), vec3(1.06), smoothstep(.3, .52, vNO.y + (b.g - .5) * .55));' },
  meja: { tinggi: [[4, 12], [14, 26], [22, 38]], garis: u => 1 - landai(.62, 1, u) ** 1.4, naik: v => v < .62 ? v * .62 : campur(.384, 1, landai(.62, .9, v)), lipat: [120, 11], warna: 'float s = texture2D(tDerau, vec2(vO.x * .0016, vO.y * .055)).g, r = tiga(tDerau, vO * .05, vNO).g, u = texture2D(tDerau, vec2(atan(vO.x, vO.z) * 9., vO.y * .006 + r * .05)).b; diffuseColor.rgb *= (.74 + .5 * smoothstep(.38, .6, s)) * (.88 + .24 * r) * mix(1., mix(.66, 1.06, smoothstep(.22, .5, u)), smoothstep(.8, .45, vNO.y));' },
  atap: { tinggi: [[6, 11], [12, 19], [19, 30]], garis: u => u < .8 ? 1 - .42 * u : .5, naik: v => v, puncak: [40, 34, 28], lebar: [.05, .1], tebal: [5, 5, 5], ruas: 720,   // deret atap kampung atau kota; jendelanya menyala bila langitnya gelap
    warna: `vec2 w = vec2(atan(vO.x - cameraPosition.x, vO.z - cameraPosition.z) * 46., vO.y * .42), c = floor(w), f = abs(fract(w) - .5); float acak = fract(sin(dot(c, vec2(12.9, 78.2))) * 43758.5), malam = smoothstep(.75, .35, dot(fSurya, vec3(.34)));
      diffuseColor.rgb *= .8 + .3 * texture2D(tDerau, c * .13).r; totalEmissiveRadiance += vec3(1., .6, .22) * malam * step(.8, acak) * smoothstep(.2, .15, f.x) * smoothstep(.27, .22, f.y) * (.35 + acak * .5) * step(length(vO.xz - cameraPosition.xz), 160.);` },
};
export function buatPunggung(induk, K, { hemat = false, benih = 5 } = {}) {
  const JAUH = [430, 850, 1800], TAU = Math.PI * 2, B = PUNGGUNG[K.punggung[0]]; if (!B) throw Error(`punggung '${K.punggung[0]}' tidak ada; pilihannya ${Object.keys(PUNGGUNG).join(', ')}`);
  const bahan = film({ kunci: 'jauh' + K.punggung[0], gores: .035, tepi: .7, warna: B.warna }), [rapat, dalam] = B.lipat || [1, 0], nada = B.nada || (f => f * f);
  const lapis = [0, 1, 2].map(i => {
    const r = acak(benih * 5 + i), R = [125, 185, 255][i], n = (B.puncak || [15, 13, 10])[i], SEG = B.ruas || (hemat ? 240 : 400), ROW = 12, tebal = (B.tebal || [46, 60, 80])[i], [h0, h1] = B.tinggi[i], pos = [], wrn = [], idx = [], atas = new THREE.Color(K.punggung[i + 1][0]), bawah = new THREE.Color(K.punggung[i + 1][1]);
    const puncak = Array.from({ length: n }, (_, q) => [(q + r() * .8) / n * TAU, campur(...(B.lebar || [.15, .36]), r()), campur(h0, h1, r())]), ulang = (a, m, y, b) => derau(a / TAU * m, y, b, m);   // ulang = derau yang ujungnya bertemu sesudah satu putaran
    const langit = a => { let y = h0 * .45; for (const [p, w, t] of puncak) { const d = Math.abs(((a - p) % TAU + 1.5 * TAU) % TAU - Math.PI) / w; if (d < 1) y = Math.max(y, t * B.garis(d)); } return y + (ulang(a, 250, i, 3) - .5) * h1 * (B.gerigi || 0); };
    for (let q = 0; q <= SEG; q++) { const a = q % SEG / SEG * TAU, t = langit(a); for (let v = 0; v <= ROW; v++) {
      const f = v / ROW, d = R - tebal * (1 - f) + (ulang(a, rapat, f * 2 + i * 7, benih) - .5) * dalam * (i + 1) * Math.sin(f * Math.PI), c = bawah.clone().lerp(atas, nada(f, ulang(a, 376, f * 5, 2)));
      pos.push(Math.sin(a) * d, campur(-34, t, B.naik(f)), -Math.cos(a) * d); wrn.push(c.r, c.g, c.b); if (q < SEG && v < ROW) { const o = q * (ROW + 1) + v; idx.push(o, o + ROW + 1, o + 1, o + 1, o + ROW + 1, o + ROW + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(wrn, 3)); g.setIndex(idx); g.computeVertexNormals();
    const A = g.attributes.normal; for (let v = 0; v <= ROW; v++) { const o = SEG * (ROW + 1) + v, s = [A.getX(v) + A.getX(o), A.getY(v) + A.getY(o), A.getZ(v) + A.getZ(o)], l = Math.hypot(...s); for (const j of [v, o]) A.setXYZ(j, ...s.map(c => c / l)); }   // sambungan awal dan akhir putaran tidak terlihat
    const m = new THREE.Mesh(g, bahan); m.frustumCulled = false; induk.add(m); return m;
  });
  return kamera => lapis.forEach((m, i) => { m.position.set(kamera.position.x, kamera.position.y * .97 - 3, kamera.position.z); m.rotation.y = kamera.position.x / JAUH[i]; });   // panggil tiap bingkai. Berputar pelan menurut jauhnya: gunung dekat bergeser lebih cepat
}
