// Medan: tanah, jalan, tebing, batu, tanaman, kolam, dan pegunungan. Dibuat per potongan 64 m di depan kamera dan dibuang di belakang.
// Susunannya selalu lima lapis: tanaman gelap di depan, jalan, padang bunga, hutan, pegunungan berkabut. Itulah yang membuat gambarnya terasa dalam.
import * as THREE from 'three';
import { DX, POTONG } from './jalan.js';
import { acak, campur, derau, landai } from './bantu.js';
import { film } from './cahaya.js';
import { bahanTanaman, gumpal, tumbuhan } from './tanaman.js';

export const TEPI = 3.35;   // z bibir tebing di sisi kamera
export const AWAL = 7;      // x benda pertama dari kolom `benda`; selanjutnya tiap `jarak` meter
const LEBAR = 2.25, ZS = [-70, -58, -48, -40, -33, -27, -22, -18, -15, -12.5, -10.5, -8.8, -7.4, -6.2, -5.2, -4.4, -3.7, -3.2, -2.8, -2.5, -2.25, -2, -1.6, -1.2, -.6, 0, .6, 1.2, 1.6, 2, 2.25, 2.5, 2.8, 3.1, TEPI, 3.45, 3.62, 3.85, 4.4, 5.2, 6.4, 8, 10.5, 15];
const v3 = w => { const c = new THREE.Color(w); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

export function buatMedan(adegan, jalan, K, { hemat = false, benih = 5, jejak = 1.04 } = {}) {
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

  /* ---------- Bahan tanah: semuanya dari derau, dihitung per piksel ---------- */
  const [T, J, D] = [K.tanah, K.jalan, K.tebing].map(l => l.map(v3));
  const basah = { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -1e4)) };   // tiga kolam terdekat: kiri, kanan, tinggi muka air
  const tanah = film({ kunci: 'tanah' + K.nama, u: { uBasah: basah }, pars: 'uniform vec3 uBasah[3];', gores: .05, tepi: .16, relief: 1, vertexColors: false, warna: `
    vec3 p = vO; float a = abs(p.z), dk = smoothstep(62., 9., length(vViewPosition)), tegak = smoothstep(.74, .5, vNO.y);
    vec4 n1 = texture2D(tDerau, p.xz * .017), n2 = texture2D(tDerau, mat2(.8, .6, -.6, .8) * p.xz * .11), n3 = texture2D(tDerau, mat2(.36, .93, -.93, .36) * p.xz * .46, 1.);
    vec3 k = mix(${T[0]}, ${T[1]}, smoothstep(.32, .72, n1.r * .6 + n2.g * .4)); k = mix(k, ${T[2]}, smoothstep(.55, .82, n2.r * .55 + n3.g * .45) * .6); hT = (n2.r * .16 + n3.g * .06) * dk;
    float jk = a - ${LEBAR.toFixed(2)} - (n2.r - .5) * .5 - (n2.a - .5) * .16 - (n3.g - .5) * .1, sr = texture2D(tDerau, vec2(p.x * .035, p.z * .3), .7).g;                         // jk < 0: di jalan
    vec3 j = mix(${J[0]}, ${J[1]}, smoothstep(.36, .74, sr * .6 + n2.g * .4)); j = mix(j, ${J[2]}, smoothstep(.56, .8, n3.r * .55 + sr * .45) * .55);
    j *= 1. - .22 * exp(-pow((a - ${jejak.toFixed(2)}) / .3, 2.)); j *= mix(.8, 1., smoothstep(0., .5, -jk)); float lj = .04 + fwidth(jk), g = smoothstep(-lj, lj, jk);          // alur roda dan tepi jalan menggelap
    k = mix(j, k * mix(.72, 1., smoothstep(0., .5, jk)), g); hT = mix((sr * .05 + n3.g * .04) * dk, hT, g);
    vec4 b1 = texture2D(tDerau, vec2(p.x * .045 + p.z * .02, p.y * .2)), b2 = texture2D(tDerau, vec2(p.x * .16, p.y * .62));                                 // tebing: lapisan batu mendatar
    vec3 d = mix(${D[0]}, ${D[1]}, smoothstep(.4, .62, b1.r * .7 + b2.g * .3)); d = mix(d, ${D[2]}, smoothstep(.56, .7, b1.g * .7 + b2.r * .3) * .75); d *= .86 + b2.b * .28;
    for (int i = 0; i < 3; i++) k *= mix(vec3(1.), vec3(.6, .57, .6), smoothstep(.16, .0, p.y - uBasah[i].z - (n3.g - .5) * .14) * smoothstep(1.2, .0, max(uBasah[i].x - p.x, p.x - uBasah[i].y)) * (1. - smoothstep(2.6, 3.4, a)));   // tanah di tepi air menggelap
    k = mix(k, d, tegak); hT = mix(hT, b1.r * .5 + b2.b * .12, tegak); diffuseColor.rgb *= k;` });
  const bahanBatu = film({ kunci: 'batu' + K.nama, gores: .06, tepi: .5, relief: 1, vertexColors: true, warna: `vec4 b = vec4(tiga(tDerau, vO * .5, vNO), 1.); hT = b.r * .1 + b.b * .05; diffuseColor.rgb *= mix(${v3(K.batu[1])}, ${v3(K.batu[0])}, smoothstep(.3, .66, b.r * .7 + b.g * .3)) * (.85 + .3 * b.b); diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(K.batu[2])}, smoothstep(.5, .62, vNO.y + (b.g - .5) * .5));` });
  const batuG = gumpal([[0, .1, 0, .62], [.42, -.02, .12, .4], [-.36, -.04, -.1, .42]], ['#ffffff', '#c8c4d2'], { detail: 3, benjol: .3, baur: .12 }), kerikilG = gumpal([[0, 0, 0, .5]], ['#ffffff', '#b8b2bc'], { detail: 1, benjol: .5 });

  /* ---------- Potongan ---------- */
  const terisi = (x, z) => (K.benda || []).some(([, jarak, zb]) => { const d = ((x - AWAL) % jarak + jarak) % jarak; return Math.min(d, jarak - d) < 1.1 && Math.abs(z - zb) < 1; });   // tanaman tidak menembus benda
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), letak = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).clone();
  function tanam(ke, g, bahan, isi, bayang = true) { if (!isi.length) return; const m = new THREE.InstancedMesh(g, bahan, isi.length); isi.forEach(([mt, r, gr, b], i) => { m.setMatrixAt(i, mt); m.setColorAt(i, C.setRGB(r, gr, b)); }); m.castShadow = bayang; m.receiveShadow = true; m.computeBoundingSphere(); ke.add(m); }
  function buat(k) {
    const g = new THREE.Group(), x0 = k * POTONG, nX = POTONG / DX, nZ = ZS.length, r = acak(benih * 131 + k * 17), Y = Array.from({ length: nX + 3 }, (_, i) => ZS.map(z => H(x0 + (i - 1) * DX, z))), pos = [], nor = [], idx = [], n = new THREE.Vector3();
    for (let i = 0; i <= nX; i++) for (let j = 0; j < nZ; j++) { const a = Math.max(0, j - 1), b = Math.min(nZ - 1, j + 1); n.set(-(Y[i + 2][j] - Y[i][j]) / (2 * DX), 1, -(Y[i + 1][b] - Y[i + 1][a]) / (ZS[b] - ZS[a])).normalize(); pos.push(x0 + i * DX, Y[i + 1][j], ZS[j]); nor.push(n.x, n.y, n.z); if (i < nX && j < nZ - 1) { const q = i * nZ + j; idx.push(q, q + 1, q + nZ, q + 1, q + nZ + 1, q + nZ); } }   // normal dari beda tinggi: sambungan antar potongan tidak terlihat
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); t.setIndex(idx); const tm = new THREE.Mesh(t, tanah); tm.receiveShadow = true; g.add(tm);
    for (const [nama, jumlah, za, zb, ha, hb] of K.tanam) {
      const dekat = [], jauh = [], lebat = Math.ceil(jumlah * (hemat ? .55 : 1));
      for (let i = 0; i < lebat; i++) { const x = x0 + r() * POTONG, z = campur(za, zb, r() ** 1.25), s = campur(ha, hb, r()), a = .86 + r() * .26, b = .94 + r() * .12, p = kolam(x); if (p && Math.abs(z) < 3.4 || terisi(x, z)) continue; (z > -16 ? dekat : jauh).push([letak(x, H(x, z) - s * .04, z, 0, r() * 6.28, 0, s * (.9 + r() * .25), s), a * b, a, a * (2 - b)]); }
      tanam(g, tumbuhan(nama, K, !hemat), bahanTanaman, dekat); tanam(g, tumbuhan(nama, K, false), bahanTanaman, jauh, ha > 2);
    }
    // juntaian menutup sambungan tanah dan batu di bibir tebing
    const [resepB, nB, b0, b1] = K.bibir, jB = Math.ceil(nB * (hemat ? .7 : 1)); tanam(g, tumbuhan(resepB, K, !hemat), bahanTanaman, Array.from({ length: jB }, (_, i) => { const x = x0 + (i + r()) / jB * POTONG, s = campur(b0, b1, r()), a = .88 + r() * .2; return [letak(x, H(x, TEPI) + .015, TEPI + .06, 0, (r() - .5) * .3, Math.atan((h(x + .5) - h(x - .5))), s * (r() < .5 ? -1.15 : 1.15), s, Math.abs(s)), a, a, a]; }), false);
    const batu = (n, ukuran, z) => Array.from({ length: n }, () => { const x = x0 + r() * POTONG, zz = z(), s = ukuran(), a = .88 + r() * .24; return [letak(x, H(x, zz) - s * .08, zz, 0, r() * 6.28, 0, s * (1 + r() * .4), s * (.75 + r() * .4), s), a, a, a]; }).filter(([m]) => !(kolam(m.elements[12]) && Math.abs(m.elements[14]) < 3));
    tanam(g, batuG, bahanBatu, [...batu(7, () => .35 + r() ** 2 * 1, () => -4 - r() * 13), ...batu(3, () => .4 + r() * .5, () => 4.4 + r() * 3), ...batu(9, () => .9 + r() ** 2 * 2, () => -18 - r() * 40)]);
    tanam(g, batuG, bahanBatu, Array.from({ length: 15 }, () => { const x = x0 + r() * POTONG, s = .22 + r() ** 2 * .45, a = .9 + r() * .2; return [letak(x, H(x, TEPI) - .5 - r() * 1.2, TEPI + .02, .3, r() * 6.28, 0, s * 1.3, s, s), a, a, a]; }), false);   // batu setengah tertanam di dinding tebing
    tanam(g, kerikilG, bahanBatu, batu(hemat ? 30 : 64, () => .07 + r() ** 2 * .16, () => (r() < .5 ? -1 : 1) * (1.7 + r() * 1)), false);
    grup.add(g); potongan.set(k, g);
  }
  const buang = (k, g) => { grup.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); g.children[0].geometry.dispose(); potongan.delete(k); };
  function siapkan(x, jatah = 1) { const k0 = Math.floor(x / POTONG); for (const k of [k0, k0 + 1, k0 - 1, k0 + 2]) if (!potongan.has(k) && jatah-- > 0) buat(k); for (const [k, g] of potongan) if (k < k0 - 2 || k > k0 + 3) buang(k, g);
    [k0 - 1, k0, k0 + 1].flatMap(kolamDi).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3).forEach((p, i) => basah.value[i].set(p.kiri, p.kanan, p.muka)); }   // satu potongan per bingkai: tidak tersendat

  /* ---------- Pegunungan: tiga cincin mengelilingi kamera ---------- */
  const JAUH = [430, 850, 1800], jenis = K.punggung[0], bahanJauh = film({ kunci: 'jauh' + jenis, gores: .035, tepi: .7, warna: { kubah: 'vec3 b = tiga(tDerau, vO * .035, vNO); diffuseColor.rgb *= .86 + .28 * smoothstep(.3, .7, b.r);', runcing: 'vec3 b = tiga(tDerau, vO * .03, vNO); diffuseColor.rgb *= mix(vec3(.52, .58, .72), vec3(1.06), smoothstep(.3, .52, vNO.y + (b.g - .5) * .55));', meja: 'float s = texture2D(tDerau, vec2(vO.x * .0016, vO.y * .055)).g, r = tiga(tDerau, vO * .05, vNO).g, u = texture2D(tDerau, vec2(atan(vO.x, vO.z) * 9., vO.y * .006 + r * .05)).b; diffuseColor.rgb *= (.74 + .5 * smoothstep(.38, .6, s)) * (.88 + .24 * r) * mix(1., mix(.66, 1.06, smoothstep(.22, .5, u)), smoothstep(.8, .45, vNO.y));' }[jenis] });
  const punggung = [0, 1, 2].map(i => {
    const r = acak(benih * 5 + i), R = [125, 185, 255][i], n = [15, 13, 10][i], SEG = hemat ? 240 : 400, ROW = 12, lebar = [46, 60, 80][i], [h0, h1] = { kubah: [[5, 12], [13, 24], [24, 40]], runcing: [[5, 13], [18, 34], [34, 58]], meja: [[4, 12], [14, 26], [22, 38]] }[jenis][i], P = [], N = [], I = [], atas = new THREE.Color(K.punggung[i + 1][0]), bawah = new THREE.Color(K.punggung[i + 1][1]);
    const bentuk = { kubah: u => Math.sqrt(1 - u * u), runcing: u => (1 - u) ** 1.15, meja: u => 1 - landai(.62, 1, u) ** 1.4 }[jenis], naik = { kubah: v => Math.sin(v * Math.PI / 2), runcing: v => v ** 1.25, meja: v => v < .62 ? v * .62 : campur(.384, 1, landai(.62, .9, v)) }[jenis];
    const puncak = Array.from({ length: n }, (_, q) => [(q + r() * .8) / n * 6.2832, campur(.15, .36, r()), campur(h0, h1, r())]), ulang = (a, n, y, b) => derau(a / 6.2832 * n, y, b, n), tinggi = a => { let y = h0 * .45; for (const [p, w, t] of puncak) { const d = Math.abs(((a - p) % 6.2832 + 9.4248) % 6.2832 - 3.1416) / w; if (d < 1) y = Math.max(y, t * bentuk(d)); } return y + (jenis === 'runcing' ? (ulang(a, 250, i, 3) - .5) * h1 * .16 : 0); };
    for (let q = 0; q <= SEG; q++) { const a = q % SEG / SEG * 6.2832, t = tinggi(a); for (let v = 0; v <= ROW; v++) { const f = v / ROW, lipat = (ulang(a, 164, f * 2 + i * 7, benih) - .5) * 12 * (i + 1) * Math.sin(f * Math.PI), d = R - lebar * (1 - f) + lipat, c = bawah.clone().lerp(atas, jenis === 'runcing' ? landai(.25, .75, f + (ulang(a, 376, f * 5, 2) - .5) * .5) : f * f); P.push(Math.sin(a) * d, campur(-34, t, naik(f)), -Math.cos(a) * d); N.push(c.r, c.g, c.b); if (q < SEG && v < ROW) { const o = q * (ROW + 1) + v; I.push(o, o + ROW + 1, o + 1, o + 1, o + ROW + 1, o + ROW + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeVertexNormals(); const A = g.attributes.normal; for (let v = 0; v <= ROW; v++) { const o = SEG * (ROW + 1) + v, n = [A.getX(v) + A.getX(o), A.getY(v) + A.getY(o), A.getZ(v) + A.getZ(o)], l = Math.hypot(...n); A.setXYZ(v, ...n.map(c => c / l)); A.setXYZ(o, ...n.map(c => c / l)); } const m = new THREE.Mesh(g, bahanJauh); m.frustumCulled = false; grup.add(m); return m;
  });
  const ikuti = kamera => punggung.forEach((m, i) => { m.position.set(kamera.position.x, kamera.position.y * .97 - 3, kamera.position.z); m.rotation.y = kamera.position.x / JAUH[i]; });   // berputar pelan menurut jauhnya: gunung dekat bergeser lebih cepat
  return { H, kolam, kolamDi, siapkan, ikuti, grup };
}
