// Tanah lapang yang bisa dikitari kamera dari segala arah: tanah terinjak di tengah, padang di sekelilingnya, lalu hutan atau rumah, lalu pegunungan. Pusatnya (0, 0).
// Isinya dibaca dari baris konsep yang sama dengan jalan berbukit, jadi satu konsep tampil di kedua panggung.
import * as THREE from 'three';
import { acak, campur, derau, landai } from './bantu.js';
import { BERJAJAR, bahanTanaman, tumbuhan } from './tanaman.js';
import { BATU, KERIKIL, bahanBatu, bahanTanah, buatPunggung, letak, tanam } from './tanah.js';

const TAU = Math.PI * 2;
/** jari = jari-jari tanah terinjak yang rata (m) | luar = batas daerah kamera: benda yang lebih tinggi dari 1,1 m baru mulai di luarnya, supaya kamera tidak pernah berada di dalam pohon
 *  gunduk = timbunan di lapangan yang rata, [[x, z, jari-jari, tinggi (negatif = cekungan)], ...], misalnya pasir yang menimbun benda; tanahnya digambar lebih rapat
 *  gosong = tanah hangus di pusatnya, 1 = seukuran api unggun, 0 = tidak ada | terisi(x, z) = true di tempat yang tidak boleh ditanami | basah = GLSL yang mengubah k (lihat basah.js), pars = fungsi GLSL-nya */
export function buatLapang(adegan, K, { hemat = false, benih = K.benih ?? 5, jari = 3.4, luar = 16, gosong = 0, terisi = () => false, gunduk = [], basah = '', pars = '' } = {}) {
  const r = acak(benih * 97), grup = new THREE.Group(); adegan.add(grup);
  /** Tinggi tanah di titik mana pun: rata di lapangan, berbukit ke arah hutan */
  const H = (x, z) => { const d = Math.hypot(x, z); return landai(jari + 6, jari + 45, d) * ((derau(x * .021 + 40, z * .034, benih) - .28) * 15 + (derau(x * .07, z * .08, benih + 1) - .5) * 3) + landai(jari + .5, jari + 3, d) * (derau(x * .5, z * .5, benih + 2) - .5) * .3 + gunduk.reduce((s, [a, b, R, t]) => s + t * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (R * R)), 0); };

  /* ---------- Tanaman dan rumah. Tiap baris `tanam` punya acakannya sendiri: menambah atau mengubah satu baris tidak mengocok baris lain ---------- */
  const teduh = [], [cx, , cz] = K.dari, cl = Math.hypot(cx, cz);   // teduh = [x, z, jari-jari, kuat]: tanah di bawah tanaman digelapkan
  for (const [nama, jumlah, za, zb, ha, hb] of K.tanam) {
    if (za > 0) continue; const r = acak(`${benih} ${nama} ${za}`), jajar = BERJAJAR.has(nama), tinggi = hb > 1.1, d0 = Math.max(jari + .1, -za + (tinggi ? Math.max(0, luar - 9) : 0)), d1 = tinggi ? Math.max(-zb + 4, d0 + 8) : -zb * 2.3, gerombol = hb < .85 && !jajar;
    const n = Math.ceil(jumlah / (64 * (za - zb)) * Math.PI * (d1 * d1 - d0 * d0) * (jajar ? .8 : hemat ? .55 : 1) * (gerombol ? 2 : 1)), isi = Array.from({ length: 6 }, () => []);   // kerapatan yang sama dengan di jalan, disebar ke lingkaran
    for (let i = 0; i < n; i++) {
      const a = (jajar ? (i + r() * .35) / n : r()) * TAU, d = Math.sqrt(campur(d0 * d0, d1 * d1, r())), x = Math.cos(a) * d, z = Math.sin(a) * d, s = campur(ha, hb, r()), w = .86 + r() * .26, b = .94 + r() * .12, putar = r(), lebar = .9 + r() * .25;   // semua acakannya diambil dulu, jadi tanaman yang dilewati tidak menggeser sisanya
      if (terisi(x, z) || gerombol && derau(x * .3, z * .3, 9) < .5) continue;   // rumput dan bunga menggerombol, tidak rata
      if (s > 3 && d < 42 && (x * cx + z * cz) / d / cl > .86) continue;          // jangan menutup arah cahaya: sinarnya harus sampai ke lapangan
      if (hb > .85) teduh.push(jajar ? [x, z, s * .5, .6] : s > 3 ? [x, z, s * .26, .62] : [x, z, s * .8, .5]);
      isi[Math.floor(a / TAU * 6) % 6].push([letak(x, H(x, z) - s * (s > 3 && !jajar ? .085 : .04), z, 0, jajar ? Math.atan2(-x, -z) + (putar - .5) * .3 : putar * TAU, 0, s * lebar, s), w * b, w, w * (2 - b)]);
    }
    const bagian = tinggi ? isi : [isi.flat()]; for (const L of bagian) tanam(grup, tumbuhan(nama, K, d0 < 14 && !hemat), bahanTanaman, L, d0 < 24);   // yang tinggi dibagi enam arah, jadi yang di belakang kamera tidak digambar
  }

  /* ---------- Tanah: cincin yang makin renggang ke luar ---------- */
  const [cincin, rapat, e] = gunduk.length ? [104, .13, .1] : [72, .35, .3], ruas = 192, pos = [], nor = [], idx = [], wrn = [], v = new THREE.Vector3();
  for (let j = 0; j <= cincin; j++) for (let i = 0; i <= ruas; i++) {
    const d = rapat * j + (135.2 - rapat * cincin) * (j / cincin) ** 4, a = i / ruas * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; v.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); pos.push(x, H(x, z), z); nor.push(v.x, v.y, v.z);
    let t = 1; for (const [tx, tz, R, k] of teduh) { const q = ((x - tx) ** 2 + (z - tz) ** 2) / (R * R); if (q < 4) t *= 1 - k * Math.exp(-1.5 * q); } wrn.push(t ** 1.15, t, t ** .85);
    if (j < cincin && i < ruas) { const q = j * (ruas + 1) + i; idx.push(q, q + 1, q + ruas + 1, q + 1, q + ruas + 2, q + ruas + 1); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, d] of [['position', pos], ['normal', nor], ['color', wrn]]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, 3)); g.setIndex(idx);
  const tanah = new THREE.Mesh(g, bahanTanah(K, { kunci: 'lapang' + (basah ? 'basah' : ''), injak: `length(p.xz) - ${jari.toFixed(2)}`, serat: 'p.xz * .13', kasar: 2, pars,
    dalam: gosong ? `{ float d = length(p.xz) / ${gosong.toFixed(2)}; j *= mix(vec3(.3, .27, .3), vec3(1.), smoothstep(.75, 1.7, d + (n2.g - .5) * .9 + (n3.g - .5) * .3)) * (1. - .45 * exp(-pow((d - 1.08) / .2, 2.))); }` : '', akhir: basah })); tanah.receiveShadow = true; grup.add(tanah);

  /* ---------- Batu dan kerikil ---------- */
  const batuan = bahanBatu(K), sebaran = (n, d0, d1, f) => Array.from({ length: n }, () => { const a = r() * TAU, d = campur(d0, d1, r()), x = Math.cos(a) * d, z = Math.sin(a) * d, w = .88 + r() * .24; return terisi(x, z) ? null : [f(x, z), w, w, w]; }).filter(Boolean), batu = u => (x, z) => { const s = u(); return letak(x, H(x, z) - s * .08, z, 0, r() * TAU, 0, s * (1 + r() * .4), s * (.75 + r() * .4), s); };
  tanam(grup, BATU, batuan, [...sebaran(9, jari + 1.4, 14, batu(() => .22 + r() ** 2 * .5)), ...sebaran(22, luar, 58, batu(() => .7 + r() ** 2 * 2))]);
  tanam(grup, KERIKIL, bahanBatu(K, { kunci: 'kerikil', tutup: .4 }), sebaran(hemat ? 30 : 70, jari * .75, jari + 1.7, (x, z) => { const s = .06 + r() ** 2 * .13; return letak(x, H(x, z), z, 0, r() * TAU, 0, s * 1.3, s, s); }), false);
  return { H, grup, jari, ikuti: buatPunggung(grup, K, { hemat, benih }) };
}
