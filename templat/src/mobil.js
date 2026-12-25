// Merakit kendaraan dari public/kendaraan/<id>.glb: badan, roda di kedua sisi, garpu, suku yang terpasang, sopir. Geraknya mengikuti simulasi di fisika.js.
// Selama berkasnya belum ada, bentuknya digambar dari poligon tumbukan: cukup untuk mencoba angkanya.
import * as THREE from 'three';
import { KENDARAAN } from './kendaraan.js';
import { muatPanggang } from './model.js';

function dariKotak(V, cat) {   // pengganti sementara: poligon tumbukan ditebalkan, roda silinder
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .5 }), g = V.geo, w = (g.track || .25) * .92, badan = new THREE.Group();
  V.badan.forEach((p, i) => { const s = new THREE.Shape(p.map(q => new THREE.Vector2(...q))), e = new THREE.ExtrudeGeometry(s, { depth: w * 2 - .16, bevelSize: .06, bevelThickness: .08, bevelSegments: 3 }); e.translate(0, 0, .08 - w); badan.add(new THREE.Mesh(e, M(cat[i % 2]))); });
  const roda = new THREE.Group(), ban = new THREE.Mesh(new THREE.CylinderGeometry(g.R, g.R, .5, 28), M('#23232a')), velg = new THREE.Mesh(new THREE.CylinderGeometry(g.R * .55, g.R * .55, .54, 6), M(cat[2])); roda.add(ban, velg); roda.children.forEach(m => { m.rotation.x = Math.PI / 2; });
  for (const o of [badan, roda]) o.traverse(m => { m.castShadow = m.receiveShadow = m.isMesh === true; }); return { bodi: badan, 'roda-d': roda, 'roda-b': roda.clone() };
}
export async function buatKendaraan(id, rakit = {}) {   // rakit = { bemper: 1, velg: 0, ... }: suku yang dipasang, bawaannya 0
  const V = KENDARAAN[id], cat = V.cat.map(c => new THREE.Color(c)), g = V.geo, S = await muatPanggang(id, cat, 'kendaraan').catch(e => (console.warn('model gagal dimuat:', e.message), null)) || dariKotak(V, cat), akar = new THREE.Group(), roda = [];
  const tampil = n => { const m = /^(bemper|kit|atap|knalpot|velg)(\d)/.exec(n); return !m || +m[2] === (rakit[m[1]] ?? 0); };
  const tokoh = V.tokoh && await import('./tokoh.js').then(m => m.dudukkan(V.tokoh, V)).catch(e => (console.warn('tokoh gagal dimuat:', e.message), null)); if (tokoh) { delete S.sopir; akar.add(tokoh.akar); }   // tokoh sungguhan menggantikan sopir sederhana
  for (const [n, o] of Object.entries(S)) if (tampil(n) && !/^(roda|velg|garpu)/.test(n)) akar.add(o);
  for (const [i, [x, z]] of [[g.front, g.depan ?? g.track], [g.rear, g.track]].entries()) for (const s of z ? [1, -1] : [1]) {   // roda di sisi jauh = salinan yang diputar setengah lingkaran
    const poros = new THREE.Group(), putar = new THREE.Group(), a = i ? 'b' : 'd'; poros.position.set(x, 0, z * s); if (s < 0) poros.rotation.y = Math.PI; poros.add(putar);
    for (const [n, o] of Object.entries(S)) if (tampil(n) && (n === 'roda-' + a || RegExp(`^velg\\d(-${a})?$`).test(n))) putar.add(o.clone()); else if (n === 'garpu-' + a) poros.add(o.clone());
    akar.add(poros); roda.push({ poros, putar, gardan: i, s });
  }
  let condong = 0, lajuDulu = 0;
  return { akar, cat, perbarui(sim, sisa = 0, dt = 1 / 60) {   // sisa = detik sejak langkah fisika terakhir, supaya gerak tetap mulus di layar 144 Hz
    const p = sim.badan.getPosition(), v = sim.badan.getLinearVelocity(); akar.position.set(p.x + v.x * sisa, p.y + v.y * sisa, 0); akar.rotation.z = sim.badan.getAngle() + sim.badan.getAngularVelocity() * sisa;
    for (const r of roda) { const a = sim.gardan[r.gardan]; r.poros.position.y = g.droop + a.tekan; r.putar.rotation.z = -a.putar * r.s; }
    const t = Math.max(-.2, Math.min(.2, (sim.laju - lajuDulu) / Math.max(dt, .004) * .035)); lajuDulu = sim.laju; condong += (t - condong) * (1 - Math.exp(-dt * 6)); if (S.sopir) S.sopir.rotation.z = condong; tokoh?.perbarui(condong, dt);   // sopir terdorong ke belakang saat digas, ke depan saat direm
  } };
}
