// Tokoh bertulang dari public/tokoh/<nama>.glb. dudukkan() = duduk di kendaraan (kolom `tokoh` di kendaraan.js): memegang setir, menginjak, terdorong saat digas. berdirikan() = berdiri dan berjalan di tanah.
// Keduanya bernapas dan sesekali menoleh ke kamera. Rangkanya rangka manusia dengan nama tulang Meshy: Hips, Spine02, Head, LeftArm, LeftForeArm, LeftHand, LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase, dan pasangan Right-nya.
// Angka pose memakai ruang tokoh: titik nol di telapak, x depan, y atas, z ke kamera, tingginya selalu 1,9 m.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sinema } from './cahaya.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), SISI = [['Right', 1], ['Left', -1]];
const POSE = { pinggul: .6, paha: V(1, .1, .34), betis: V(.42, -1, .06), telapak: V(1, .05, .12), siku: V(-.5, -.8, .7), lutut: V(1, .5, .6) };   // pinggul = tinggi tulang Hips saat duduk (permukaan jok .42)

async function muat(nama) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${import.meta.env?.BASE_URL ?? './'}tokoh/${nama}.glb`), akar = new THREE.Group(), T = {};
  scene.traverse(o => { if (o.isBone) T[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; sinema(o.material); } });   // kotak pembatas kulit tidak ikut bergerak: tanpa ini tokohnya bisa hilang di tepi layar
  const kurang = ['Hips', 'Spine02', 'Head', ...SISI.flatMap(([S]) => ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(n => S + n))].filter(n => !T[n]); if (kurang.length) throw Error('tulang tidak ada: ' + kurang.join(' '));
  const b = new THREE.Box3().setFromObject(scene, true), s = 1.9 / (b.max.y - b.min.y), bungkus = new THREE.Group(); bungkus.add(scene); bungkus.scale.setScalar(s); bungkus.rotation.y = Math.PI / 2; bungkus.position.y = -b.min.y * s; akar.add(bungkus);   // GLB menghadap +z, panggung menghadap +x
  const diam = Object.values(T).map(t => [t, t.quaternion.clone()]), pos = n => T[n].getWorldPosition(V()), QA = Q();
  const putar = (n, q) => { const p = T[n].parent.getWorldQuaternion(Q()); T[n].quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); };   // q = putaran di ruang dunia
  const bidik = (n, anak, arah) => putar(n, Q().setFromUnitVectors(pos(anak).sub(pos(n)).normalize(), arah.clone().normalize()));
  function raih(A, B, C, tuju, kutub) {   // dua ruas menuju satu titik, sendi tengahnya menekuk ke arah kutub
    const a = pos(A), r1 = a.distanceTo(pos(B)), r2 = pos(B).distanceTo(pos(C)), d = tuju.clone().sub(a), j = Math.min(d.length(), (r1 + r2) * .999), n = d.normalize(), k = kutub.clone().addScaledVector(n, -kutub.dot(n)).normalize(), u = (r1 * r1 + j * j - r2 * r2) / (2 * j);
    bidik(A, B, n.clone().multiplyScalar(u).addScaledVector(k, Math.sqrt(Math.max(0, r1 * r1 - u * u)))); bidik(B, C, tuju.clone().sub(pos(B)));
  }
  let waktu = 0;
  return { akar, bungkus, T, pos, putar, bidik, raih, ke: (p, z) => V(p.x, p.y, p.z * z).applyQuaternion(QA), sumbu: (v, a) => Q().setFromAxisAngle(v.clone().applyQuaternion(QA), a),
    mulai(dt) { waktu += dt; akar.updateWorldMatrix(true, false); akar.getWorldQuaternion(QA); for (const [t, q] of diam) t.quaternion.copy(q); return { napas: .02 * Math.sin(waktu * 1.9), toleh: -.8 * Math.max(0, Math.sin(waktu * .45) * 3 - 2) }; } };
}

export async function dudukkan(nama, { kursi: [kx, ky, kz, ks], stang, pijak }) {
  const { akar, bungkus, T, pos, putar, bidik, raih, ke, sumbu, mulai } = await muat(nama); bungkus.position.y += POSE.pinggul - pos('Hips').y; akar.position.set(kx, ky, kz); akar.scale.setScalar(ks);
  const setir = stang ? [stang[0], stang[1], kz] : [kx + .58 * ks, ky + .71 * ks, kz - .1], tangan = stang ? stang[2] : .175, titik = ([x, y, z], dz) => akar.parent.localToWorld(V(x, y, z + dz));   // rumus yang sama dengan SETIR dan TANGAN di model/bangun.py
  return { akar, perbarui(condong, dt) {   // condong = radian, positif = terdorong ke belakang
    const { napas, toleh } = mulai(dt); putar('Spine02', sumbu(Z, condong + napas)); putar('Head', sumbu(Y, toleh)); putar('Head', sumbu(Z, -condong * .7));
    for (const [S, z] of SISI) {
      if (pijak) raih(S + 'UpLeg', S + 'Leg', S + 'Foot', titik([pijak[0], pijak[1] + .1 * ks, kz], pijak[2] * z), ke(POSE.lutut, z)); else { bidik(S + 'UpLeg', S + 'Leg', ke(POSE.paha, z)); bidik(S + 'Leg', S + 'Foot', ke(POSE.betis, z)); }
      if (T[S + 'ToeBase']) bidik(S + 'Foot', S + 'ToeBase', ke(POSE.telapak, z)); raih(S + 'Arm', S + 'ForeArm', S + 'Hand', titik(setir, tangan * z), ke(POSE.siku, z));
    }
  } };
}

/** Berdiri atau berjalan. Letak dan arah hadapnya lewat akar.position dan akar.rotation.y; panggil perbarui(dt, laju m/dtk) tiap bingkai. Kaki yang menapak mundur secepat badannya maju, jadi tidak tergelincir */
export async function berdirikan(nama, skala = 1) {
  const { akar, bungkus, T, pos, putar, bidik, raih, ke, sumbu, mulai } = await muat(nama), y0 = bungkus.position.y, kaki = Object.fromEntries(SISI.map(([S]) => [S, pos(S + 'Foot')])); akar.scale.setScalar(skala); let fase = 0, k = 0;
  return { akar, perbarui(dt, laju = 0) {
    const l = Math.abs(laju) / skala, A = Math.min(.34, .15 + .07 * l); fase += l * dt / A; k += ((l > .05 ? 1 : 0) - k) * (1 - Math.exp(-dt * 8)); bungkus.position.y = y0 - .03 - .05 * k * Math.abs(Math.cos(fase));   // badan paling rendah saat kedua kaki terbuka
    const { napas, toleh } = mulai(dt); putar('Spine02', sumbu(Z, napas - .08 * k)); putar('Spine02', sumbu(X, .09 * k * Math.sin(fase))); putar('Head', sumbu(Y, toleh * (1 - k))); putar('Head', sumbu(X, -.07 * k * Math.sin(fase)));
    for (const [S, z] of SISI) {
      const f = fase + (z < 0 ? Math.PI : 0), c = Math.cos(f), angkat = k * Math.max(0, -Math.sin(f)), t = kaki[S]; raih(S + 'UpLeg', S + 'Leg', S + 'Foot', akar.localToWorld(V(t.x + A * k * c, t.y + .13 * angkat, t.z)), ke(V(1, .1, .2), z));
      if (T[S + 'ToeBase']) bidik(S + 'Foot', S + 'ToeBase', ke(V(1, -.12 - .5 * angkat * (c < 0 ? 1 : -.6), .18), z)); bidik(S + 'Arm', S + 'ForeArm', ke(V(-.6 * k * c, -1, .5), z)); bidik(S + 'ForeArm', S + 'Hand', ke(V(.3 + .25 * k - .5 * k * c, -1, .12), z));
    }
  } };
}
