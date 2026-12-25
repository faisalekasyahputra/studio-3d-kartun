// Memuat hasil panggangan Blender: kendaraan dari public/kendaraan/<id>.glb dan benda dari public/benda/<id>.glb (dibuat model/bangun.py, dipadatkan model/kemas.mjs).
// Selama berkas kendaraannya belum ada, bentuknya digambar dari poligon tumbukan: cukup untuk mencoba angkanya.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sinema } from './cahaya.js';
import { KENDARAAN } from './kendaraan.js';

// GLB dari panggangan TIDAK bisa dipakai apa adanya: warna titiknya (COLOR_0) adalah topeng cat, bukan warna.
//   topeng merah = cat utama, hijau = cat kedua, biru = aksen; 1,1,1 = lampu; 1,1,0 = bara. Cat dipanggang kelabu netral .8 supaya bisa diwarnai di sini.
//   saluran biru tekstur orm: 0 = cat, .5 = bahan biasa, 1 = logam. Perbatasannya digelapkan tipis (fwidth): nilai tengahnya terbaca sebagai bahan terang, jadi baut di atas cat akan bercincin putih
function bahanPanggang(m, cat) {
  m.vertexColors = false; m.roughness = m.metalness = 1; const warna = { value: cat }; m.userData.warna = warna;
  m.onBeforeCompile = s => {
    s.uniforms.catWarna = warna;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 topeng; varying vec3 vTopeng;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTopeng = topeng.rgb;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 catWarna[3]; varying vec3 vTopeng;')
      .replace('#include <color_fragment>', `float jenisB = texture2D(metalnessMap, vMetalnessMapUv).b, lampu = step(.5, vTopeng.r) * step(.5, vTopeng.g), dicat = (1. - smoothstep(.16, .36, jenisB)) * (1. - lampu) * min(1., vTopeng.r + vTopeng.g + vTopeng.b);
        vec3 asli = diffuseColor.rgb; diffuseColor.rgb = mix(asli, asli.b / .8 * (vTopeng.r * catWarna[0] + vTopeng.g * catWarna[1] + vTopeng.b * catWarna[2]), dicat); diffuseColor.rgb *= (1. - lampu) * (1. - .75 * smoothstep(.05, .22, fwidth(jenisB)));`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(jenisB * 2. - 1., 0., 1.);').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, asli * 2., lampu);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'panggang'; return sinema(m);
}
const kaca = new THREE.MeshStandardMaterial({ color: '#cfeaf2', transparent: true, opacity: .15, roughness: .05, metalness: .1, depthWrite: false });
async function dariBerkas(id, cat, folder = 'kendaraan') {
  const alamat = `${import.meta.env.BASE_URL}${folder}/${id}.glb`, r = await fetch(alamat, { method: 'HEAD' }); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) return null;   // server vite menjawab index.html untuk berkas yang tidak ada
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(alamat), grup = {}, bahan = new Map();
  cat ||= (scene.userData.cat || ['#fff', '#fff', '#fff']).map(c => new THREE.Color(c)); scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry; if (g.attributes.color) { g.setAttribute('topeng', g.attributes.color); g.deleteAttribute('color'); if (!bahan.has(o.material)) bahan.set(o.material, bahanPanggang(o.material, cat)); } else o.material = kaca; o.castShadow = o.receiveShadow = o.material !== kaca; grup[o.name] = o; });
  return grup;
}
function dariKotak(V, cat) {   // pengganti sementara: poligon tumbukan ditebalkan, roda silinder
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .5 }), g = V.geo, w = (g.track || .25) * .92, badan = new THREE.Group();
  V.badan.forEach((p, i) => { const s = new THREE.Shape(p.map(q => new THREE.Vector2(...q))), e = new THREE.ExtrudeGeometry(s, { depth: w * 2 - .16, bevelSize: .06, bevelThickness: .08, bevelSegments: 3 }); e.translate(0, 0, .08 - w); badan.add(new THREE.Mesh(e, M(cat[i % 2]))); });
  const roda = new THREE.Group(), ban = new THREE.Mesh(new THREE.CylinderGeometry(g.R, g.R, .5, 28), M('#23232a')), velg = new THREE.Mesh(new THREE.CylinderGeometry(g.R * .55, g.R * .55, .54, 6), M(cat[2])); roda.add(ban, velg); roda.children.forEach(m => { m.rotation.x = Math.PI / 2; });
  for (const o of [badan, roda]) o.traverse(m => { m.castShadow = m.receiveShadow = m.isMesh === true; }); return { bodi: badan, 'roda-d': roda, 'roda-b': roda.clone() };
}
/** Benda diam atau hiasan dari model/benda/<id>.py. cat = [utama, kedua, aksen] mengganti warna muka yang dicat; kosongkan untuk warna aslinya */
export async function buatBenda(id, cat) { const S = await dariBerkas(id, cat?.map(c => new THREE.Color(c)), 'benda'); if (!S) throw Error(`public/benda/${id}.glb belum ada`); const g = new THREE.Group(); g.add(...Object.values(S)); return g; }
export async function buatKendaraan(id, rakit = {}) {   // rakit = { bemper: 1, velg: 0, ... }: suku yang dipasang, bawaannya 0
  const V = KENDARAAN[id], cat = V.cat.map(c => new THREE.Color(c)), g = V.geo, S = await dariBerkas(id, cat).catch(e => (console.warn('model gagal dimuat:', e.message), null)) || dariKotak(V, cat), akar = new THREE.Group(), roda = [];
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
