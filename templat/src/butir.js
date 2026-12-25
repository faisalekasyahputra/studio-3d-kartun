// Efek kecil yang tidak bergantung pada kendaraan: butiran di udara, pendar lampu, bayangan sentuh, gumpalan yang terlempar. Dipakai kedua panggung.
import * as THREE from 'three';
import { F, film } from './cahaya.js';
import { gumpal } from './tanaman.js';

export const sebar = (a, b) => a + Math.random() * (b - a);
const bundar = {}, noda = (kunci, henti) => bundar[kunci] ||= (() => { const k = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), c = k.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of henti) g.addColorStop(t, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(k); })();

/** Pendar di sekeliling api atau lampu: satu gambar yang menempel ke kamera, jauh lebih murah daripada bloom selayar. ukuran = garis tengahnya (m) */
export function buatPendar(warna, ukuran = 2.6, kuat = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noda('pendar', [[0, 1], [.14, .62], [.38, .2], [.7, .05], [1, 0]]), color: warna, opacity: kuat, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(ukuran); return s; }

/** Benda yang bernyala: lampu titik dan pendarnya ditempel di o. Isinya kolom nyala di konsep: [x, y, z, warna, kuat, jangkauan (m)] */
export function pasangNyala(o, [x, y, z, warna, kuat, jangkauan]) { const p = new THREE.PointLight(warna, kuat, jangkauan, 1.7), s = buatPendar(warna); p.position.set(x, y, z); s.position.set(x, y, z * .5); o.add(p, s); return p; }

/** Bayangan sentuh: noda gelap di kaki benda. Lampu titik di sini tidak membuat bayangan, jadi tanpa noda ini benda yang diterangi lampu tampak melayang.
 *  daftar = [[x, z, putar derajat, setengah panjang, setengah lebar]], H(x, z) = tinggi tanah */
export function buatSentuh(adegan, H, daftar, warna = '#0b0722', kuat = .75) {
  if (!daftar.length) return; const o = new THREE.Object3D(), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: noda('sentuh', [[0, .9], [.45, .72], [.75, .26], [1, 0]]), color: warna, opacity: kuat, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), daftar.length);
  const atas = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), e = .3; daftar.forEach(([x, z, a, p, l], i) => { o.position.set(x, H(x, z) + .015, z); o.quaternion.setFromUnitVectors(atas, v.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize()); o.rotateY(THREE.MathUtils.degToRad(a)); o.scale.set(p, 1, l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.renderOrder = .4; m.frustumCulled = false; adegan.add(m); return m;
}

/** Butiran yang melayang: serbuk sari, salju, debu, kunang-kunang, hujan. Kotaknya selalu di depan kamera, ke mana pun kamera menghadap, dan isinya berputar, jadi tidak pernah habis.
 *  K.udara = [warna, banyaknya, laju turun m/dtk, terang]. Turun lebih dari 3 m/dtk digambar sebagai garis hujan */
export function buatButiran(adegan, K, hemat = false) {
  const [warna, banyak, turun, terang = 1] = K.udara, hujan = turun > 3, n = Math.round((hemat ? 160 : 420) * banyak), g = new THREE.BufferGeometry(), padat = Math.min(globalThis.devicePixelRatio || 1, 2).toFixed(1); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => Math.random()), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...F, uWarna: { value: new THREE.Color(warna).multiplyScalar(terang) } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float fWaktu, fAngin; varying float vA; const vec3 B = vec3(36., 17., 36.);
      void main() { vec3 a = position * B, f = position.yzx * 6.283; a += vec3(-fAngin * 1.4, ${(-turun).toFixed(2)}, .1) * fWaktu * (.6 + .8 * position.z) + vec3(sin(fWaktu * .7 + f.x), .5 * sin(fWaktu * .9 + f.y), cos(fWaktu * .6 + f.z)) * ${hujan ? '.1' : '.5'};
        vec3 c = cameraPosition - vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) * 14., p = mod(a - c, B) - B * .5; vA = smoothstep(0., .12, 1. - max(max(abs(p.x) / B.x, abs(p.y) / B.y), abs(p.z) / B.z) * 2.) * (.35 + .65 * fract(position.x * 7.));   // kotaknya 14 m di depan kamera
        vec4 v = viewMatrix * vec4(p + c, 1.); gl_Position = projectionMatrix * v; gl_PointSize = projectionMatrix[1][1] * ${hujan ? '230' : turun > .4 ? '34' : '20'}. * (.5 + position.y) / -v.z * ${padat}; }`,
    fragmentShader: `varying float vA; uniform vec3 uWarna, fSurya, fTeduh; uniform float fAngin; void main() { vec2 q = gl_PointCoord - .5; ${hujan ? 'q.x = (q.x + q.y * fAngin * .16) * 26.;' : ''} float r = length(q) * 2.; if (r > 1.) discard; gl_FragColor = vec4(uWarna * (fSurya * .7 + fTeduh * .6), vA * smoothstep(1., .3, r) * ${hujan ? '.42' : '.8'});
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 4; adegan.add(m); return m;
}

/** Gumpalan tanah, salju, atau pasir yang terlempar: memantul, menggelinding, lalu mengecil. medan = { H(x, z) } */
export function buatGumpalan(adegan, medan, K, N = 90) {
  const m = new THREE.InstancedMesh(gumpal([[0, 0, 0, 1]], K.bongkah, { detail: 1, benjol: .45 }), film({ gores: .04 }), N), S = Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), q: new THREE.Vector3(), r: 0, sisa: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), U = new THREE.Vector3(); let i = 0;
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; adegan.add(m);
  return { lempar(x, y, z, vx, vy, vz, r) { const s = S[i = (i + 1) % N]; s.p.set(x, y, z); s.v.set(vx, vy, vz); s.q.set(sebar(-9, 9), sebar(-9, 9), sebar(-9, 9)); s.r = r; s.sisa = sebar(1.4, 2.6); },
    perbarui(dt) { S.forEach((s, j) => { if (s.sisa > 0) { s.sisa -= dt; s.v.y -= 9.81 * dt; s.p.addScaledVector(s.v, dt); const h = medan.H(s.p.x, s.p.z) + s.r * .6; if (s.p.y < h) { s.p.y = h; if (s.v.y < 0) s.v.y *= -.36; s.v.x *= .72; s.v.z *= .72; } } const k = s.r * Math.min(1, Math.max(0, s.sisa) / .5); E.set(s.q.x * s.sisa, s.q.y * s.sisa, s.q.z * s.sisa); m.setMatrixAt(j, M.compose(s.p, Q.setFromEuler(E), U.set(k, k * .8, k))); }); m.instanceMatrix.needsUpdate = true; } };
}
