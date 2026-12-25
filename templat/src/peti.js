// Peti harta karun yang setengah terkubur: miring, tertimbun pasir, dan mendengkur. Satu angka, `isi`, adalah udara yang terperangkap di dalamnya: makin penuh, tutupnya bergetar, lalu terangkat dan melepaskan gelembung, lalu turun lagi.
import * as THREE from 'three';
import { campur, landai, pegas } from './bantu.js';
import { sebar } from './butir.js';
import { tambal } from './cahaya.js';
import { buatGelembung } from './laut.js';
import { buatBenda } from './model.js';
import { letak } from './tanah.js';
import { bahanTanaman, tumbuhan } from './tanaman.js';

const PUTAR = .34, BUKA = .98, S = 1.18, ENGSEL = [0, 1.015, -.775];   // arah hadap, bukaan terbesar (radian), besarnya, garis engsel di model
const LETAK = new THREE.Matrix4().compose(new THREE.Vector3(0, -.50 * S, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(.13, PUTAR, -.16, 'YXZ')), new THREE.Vector3(S, S, S));   // terbenam dan miring
/** Untuk buatLapang: pasir yang menimbun petinya [x, z, jari-jari, tinggi], dan pasir yang menggelap di kakinya. Cekungan terakhir menjaga lubang kuncinya tetap terlihat */
export const TANAH = {
  gunduk: [[-1.25, -.55, .95, .30], [.1, -1.2, .9, .3], [1.45, -.35, .8, .3], [1.15, .85, .62, .16], [-1.9, .75, .8, -.1], [-.1, 1.05, .5, -.1]].map(g => g.map(v => v * S)),
  // d = jarak mendatar ke dinding peti, dihitung di ruang petinya sendiri: pasir di dalam dinding tidak digambar, yang menempel di luarnya menggelap
  basah: `{ vec3 q = (mat4(${LETAK.clone().invert().elements.map(v => v.toFixed(5))}) * vec4(vO, 1.)).xyz; vec2 d = abs(q.xz) - vec2(1.10, .67) * (.85 + .15 * q.y); if (max(d.x, d.y) < 0.) discard; k *= mix(vec3(.5, .5, .6), vec3(1.), smoothstep(-.1, .42, length(max(d, 0.)))); }`,
};
export async function buat(adegan, K, { hemat = false, lapang }) {
  const akar = await buatBenda('peti-harta'), engsel = new THREE.Group(), [tutup, koin] = ['tutup', 'koin'].map(n => akar.getObjectByName(n)), gelembung = buatGelembung(adegan, K, hemat ? 80 : 150), tenang = matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : 1;
  const bahan = new Set(); akar.traverse(o => { if (o.isMesh) bahan.add(o.material); }); for (const m of bahan) tambal(m, 'tepi', s => { s.uniforms.uTepi.value = 1.1; });   // tepi bawaan benda panggangan (.3) tenggelam di latar air yang terang
  engsel.position.set(...ENGSEL); akar.add(engsel); engsel.attach(tutup); akar.applyMatrix4(LETAK); adegan.add(akar);
  const tumbuh = new THREE.Mesh(tumbuhan('karangTanduk', K, !hemat), bahanTanaman); tumbuh.castShadow = tumbuh.receiveShadow = true; tumbuh.position.set(-.93, 1.70, -.25).sub(engsel.position); tumbuh.rotation.set(-.35, 1, .2); tumbuh.scale.setScalar(.36); engsel.add(tumbuh);   // sudah lama di sana: ada karang yang tumbuh di tutupnya
  // Koin yang tercecer di pasir: setengah tertanam, miring ke mana-mana
  akar.remove(koin); koin.updateMatrix(); const T = [[1.75, 1.45, .5], [1.2, 1.8, -.3], [-.85, 1.6, .35], [-1.7, 1.45, -.7], [.35, 2.0, .15], [2.2, .85, .9], [-.3, 2.6, -.2]], C = new THREE.InstancedMesh(koin.geometry, koin.material, T.length);
  T.forEach(([x, z, a], i) => C.setMatrixAt(i, letak(x, lapang.H(x, z) + .012, z, a, i * 2.4, a * .6, 1).multiply(koin.matrix))); C.castShadow = C.receiveShadow = true; adegan.add(C);

  const s = { x: .05, v: 0 }, p = new THREE.Vector3(); let isi = .8, lepas = false, kecil = 0, besar = 0;
  const lepaskan = (x, y, z, r) => { akar.localToWorld(p.set(x, y, z)); gelembung.lepas(p.x, p.y, p.z, r); };
  return { akar, gelembung, tutup: s, perbarui(dt, waktu) {
    isi += dt * tenang / (lepas ? -8 : 4.2); if (isi >= 1) lepas = true; else if (isi <= 0) lepas = false;
    pegas(s, lepas ? BUKA * landai(1, .62, isi) * landai(0, .38, isi) : .035 + .02 * tenang * Math.sin(waktu * 21) * landai(.72, 1, isi), dt, 3.4, 3); s.x = Math.max(.015, s.x); engsel.rotation.x = -s.x;
    const buka = landai(.1, .4, s.x);   // hampir tertutup: hanya merembes lewat celah depan
    for (kecil += dt * (3 + 5 * buka) * (hemat ? .6 : 1); kecil > 1; kecil--) buka > Math.random() ? lepaskan(sebar(-.75, .75), 1.08, sebar(.12, .5), sebar(.014, .034)) : lepaskan(sebar(-.95, .95), 1.03, .84, sebar(.012, .026));
    for (besar += Math.max(0, s.v) * dt * 34 * (hemat ? .6 : 1); besar > 1; besar--) lepaskan(sebar(-.7, .7), 1.1, campur(.75, .2, buka), sebar(.04, .075) + .06 * Math.random() ** 3);   // udara yang terperangkap keluar selama tutupnya naik
    gelembung.perbarui(dt);
  } };
}
