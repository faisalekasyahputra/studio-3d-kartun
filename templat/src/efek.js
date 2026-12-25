// Jembatan antara gerak dan efek: slip ban menjadi debu dan gumpalan tanah, gas menjadi asap, jatuh menjadi hempasan, air menjadi percikan.
// Semua efek membaca keadaan fisika yang sama, jadi besarnya selalu cocok dengan yang terjadi. Mau efek baru? Tambahkan sumbernya di perbarui().
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F, UDARA, film } from './cahaya.js';
import { buatAir } from './air.js';
import { buatGas } from './gas.js';
import { gumpal, pipa } from './tanaman.js';

const sebar = (a, b) => a + Math.random() * (b - a);

/** Gumpalan tanah, salju, atau pasir yang terlempar: memantul, menggelinding, lalu mengecil. */
function buatGumpalan(adegan, medan, K, N) {
  const m = new THREE.InstancedMesh(gumpal([[0, 0, 0, 1]], K.bongkah, { detail: 1, benjol: .45 }), film({ gores: .04 }), N), S = Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), q: new THREE.Vector3(), r: 0, sisa: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), U = new THREE.Vector3(); let i = 0;
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; adegan.add(m);
  return { lempar(x, y, z, vx, vy, vz, r) { const s = S[i = (i + 1) % N]; s.p.set(x, y, z); s.v.set(vx, vy, vz); s.q.set(sebar(-9, 9), sebar(-9, 9), sebar(-9, 9)); s.r = r; s.sisa = sebar(1.4, 2.6); },
    perbarui(dt) { S.forEach((s, j) => { if (s.sisa > 0) { s.sisa -= dt; s.v.y -= 9.81 * dt; s.p.addScaledVector(s.v, dt); const h = medan.H(s.p.x, s.p.z) + s.r * .6; if (s.p.y < h) { s.p.y = h; if (s.v.y < 0) s.v.y *= -.36; s.v.x *= .72; s.v.z *= .72; } } const k = s.r * Math.min(1, Math.max(0, s.sisa) / .5); E.set(s.q.x * s.sisa, s.q.y * s.sisa, s.q.z * s.sisa); m.setMatrixAt(j, M.compose(s.p, Q.setFromEuler(E), U.set(k, k * .8, k))); }); m.instanceMatrix.needsUpdate = true; } };
}
/** Jejak ban: pita yang menggelapkan tanah di bawahnya. Ujung pita selalu persis di titik sentuh ban, tidak pernah mendahuluinya. */
function buatJejak(adegan, medan, warna, N = 260) {
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(N * 12), 3), A = new THREE.BufferAttribute(new Float32Array(N * 12), 3), I = []; for (let i = 0; i < N; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); P.setUsage(THREE.DynamicDrawUsage); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('isi', A); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...F, uWarna: { value: new THREE.Color(warna) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: 'attribute vec3 isi; varying vec3 vI, vW; void main() { vI = isi; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vI, vW; uniform sampler2D tDerau; uniform vec3 uWarna; void main() { float a = abs(vI.y), kembang = smoothstep(.35, .5, abs(fract(vI.x * 3.4 + a * .55) - .5) * 2.) * smoothstep(.12, .2, a), k = vI.z * smoothstep(1., .78, a + (texture2D(tDerau, vW.xz * .8).g - .5) * .5) * (.45 + .55 * kembang) * smoothstep(60., 30., distance(vW, cameraPosition)); gl_FragColor = vec4(mix(vec3(1.), uWarna, k), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = .5; adegan.add(m); let i = 0; const roda = new Map(), tulis = (j, x, z, l, u, k, lereng) => { for (const s of [0, 1]) { const zz = z + (s ? l : -l); P.setXYZ(j + s, x, medan.H(x, zz) + .018, zz); A.setXYZ(j + s, u, s ? 1 : -1, k); } };
  return { sentuh(nama, x, z, l, kuat) {   // panggil tiap bingkai selama ban menyentuh tanah; kuat = 0 memutus jejaknya
    let r = roda.get(nama); if (!kuat) { roda.delete(nama); return; } if (!r || Math.abs(x - r.x) > 3) { r = { x, u: r?.u || 0, k: kuat, i: i = (i + 1) % N }; roda.set(nama, r); tulis(r.i * 4, x, z, l, r.u, kuat); }
    const u = r.u + Math.abs(x - r.x); tulis(r.i * 4 + 2, x, z, l, u, kuat); if (Math.abs(x - r.x) > .24) { Object.assign(r, { x, u, k: kuat, i: i = (i + 1) % N }); tulis(r.i * 4, x, z, l, u, kuat); tulis(r.i * 4 + 2, x, z, l, u, kuat); } P.needsUpdate = A.needsUpdate = true; } };
}
/** Butiran yang melayang di udara: serbuk sari, salju, debu gurun. Kotaknya mengikuti kamera dan isinya berputar, jadi tidak pernah habis. */
function buatButiran(adegan, K, hemat) {
  const [warna, banyak, turun, terang = 1] = K.udara, n = Math.round((hemat ? 160 : 420) * banyak), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => Math.random()), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...F, uWarna: { value: new THREE.Color(warna).multiplyScalar(terang) } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float fWaktu, fAngin; varying float vA; const vec3 B = vec3(46., 17., 26.); void main() { vec3 a = position * B, f = position.yzx * 6.283; a += vec3(-fAngin * 1.4, ${(-turun).toFixed(2)}, .1) * fWaktu * (.6 + .8 * position.z) + vec3(sin(fWaktu * .7 + f.x), .5 * sin(fWaktu * .9 + f.y), cos(fWaktu * .6 + f.z)) * .5; vec3 c = cameraPosition + vec3(0., 0., -14.); vec3 p = mod(a - c, B) - B * .5; vA = smoothstep(0., .12, 1. - max(max(abs(p.x) / B.x, abs(p.y) / B.y), abs(p.z) / B.z) * 2.) * (.35 + .65 * fract(position.x * 7.)); vec4 v = viewMatrix * vec4(p + c, 1.); gl_Position = projectionMatrix * v; gl_PointSize = projectionMatrix[1][1] * ${turun > .4 ? '34' : '20'}. * (.5 + position.y) / -v.z * float(${typeof devicePixelRatio === 'number' ? Math.min(devicePixelRatio, 2).toFixed(1) : '1.0'}); }`,
    fragmentShader: `varying float vA; uniform vec3 uWarna, fSurya, fTeduh; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uWarna * (fSurya * .7 + fTeduh * .6), vA * smoothstep(1., .3, r) * .8);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 4; adegan.add(m);
}
/** Tabung jet gemuk di bak, inti semburannya, dan lampunya. Lidah apinya sendiri datang dari gas.js. */
function buatJet(induk, [x, y, z]) {
  const w = ['#fff6e0', '#ff7a2c'], cincin = (a, r, l, c) => pipa([[x + a, y, z], [x + a + l * .5, y, z], [x + a + l, y, z]], t => r * Math.min(1, 6 * Math.min(t, 1 - t) + .55), c, 6, 22), tabung = new THREE.Mesh(mergeGeometries([pipa([[x + .12, y, z], [x + .8, y, z], [x + 1.55, y, z]], t => .3 * Math.sqrt(Math.max(.01, 1 - Math.max(0, t - .55) ** 2 * 4.6)), w, 16, 26), cincin(.28, .325, .12, ['#5b4a5e', '#5b4a5e']), cincin(.86, .325, .12, ['#5b4a5e', '#5b4a5e']), pipa([[x - .16, y, z], [x, y, z], [x + .2, y, z]], t => .31 - .12 * Math.sin(t * 2.6), ['#4b4050', '#7a6a78'], 8, 26)]), film({ gores: .05 })); tabung.castShadow = tabung.receiveShadow = true;
  const uKuat = { value: 0 }, api = new THREE.Mesh(new THREE.PlaneGeometry(1, 2, 1, 1).translate(.5, 0, 0), new THREE.ShaderMaterial({ uniforms: { ...F, uKuat }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uKuat; varying vec2 vK; void main() { vK = position.xy; vec3 a = normalize(mat3(modelMatrix) * vec3(-1., 0., 0.)), o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, s = normalize(cross(a, cameraPosition - o)); gl_Position = projectionMatrix * viewMatrix * vec4(o + a * position.x * 3.1 * uKuat + s * position.y * .52, 1.); }`,
    fragmentShader: `varying vec2 vK; uniform float fWaktu, uKuat; uniform sampler2D tDerau; void main() { float x = vK.x, n = texture2D(tDerau, vec2(x * .8 - fWaktu * 2.7, vK.y * .2 + fWaktu * .3)).g - .5, d = abs(vK.y) / (mix(.46, .8, smoothstep(0., .3, x)) * (1. - .8 * smoothstep(.3, 1., x)) * (1. + n * 1.2 * x)); float inti = smoothstep(.55, 0., d) * smoothstep(.62, .04, x), berlian = pow(.5 + .5 * cos(x * 34.), 4.) * smoothstep(.4, 0., d) * smoothstep(.6, .05, x);   // berlian = simpul terang pada semburan cepat
      vec3 c = mix(vec3(1., .3, .04), vec3(1., .72, .25), smoothstep(1., .3, d)) * smoothstep(1., .5, d) * smoothstep(1., .25, x); c += vec3(.35, .6, 1.) * inti * .9 + vec3(1., .96, .9) * berlian * 1.2; gl_FragColor = vec4(c * uKuat * .75, 1.); }` })), lampu = new THREE.PointLight('#ff8a3a', 0, 13, 1.7);
  api.position.set(x - .12, y, z); api.frustumCulled = false; api.renderOrder = 5; lampu.position.set(x - 1.2, y + .2, z + .9); induk.add(tabung, api, lampu); return { set(k) { uKuat.value = k; api.visible = k > .02; lampu.intensity = k * (30 + 10 * Math.random()); } };   // lampu diredupkan ke 0, bukan disembunyikan: menyembunyikannya memaksa semua shader disusun ulang
}

export function pasangEfek(adegan, renderer, { sim, mobil, medan, jalan, K, hemat = false }) {
  const V = sim.V, geo = V.geo, sepi = matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : 1, gas = buatGas(renderer, { tinggi: jalan.tinggi, K, hemat }), air = buatAir(adegan, medan, K, hemat), tanah = buatGumpalan(adegan, medan, K, hemat ? 40 : 90), jejak = buatJejak(adegan, medan, K.jejak), jet = V.jet && buatJet(mobil.akar, V.jet), lalu = new Map(); adegan.add(gas.mesh); buatButiran(adegan, K, hemat);
  air.U.uCat.value.set(V.cat[0]); const garis = (k, q) => { const d = lalu.get(k) || q; lalu.set(k, q); return Math.hypot(q[0] - d[0], q[1] - d[1]) > 4 ? q : d; }; let kuatJet = 0, gasDulu = 0, kepul = 0;   // garis = letak di bingkai lalu: sumbernya berupa garis, jadi asap tidak putus-putus saat kencang
  return { gas, air, tanah, perbarui(dt, tekan) {
    const p = mobil.akar.position, a = mobil.akar.rotation.z, c = Math.cos(a), s = Math.sin(a), v = sim.badan.getLinearVelocity(), putar = (x, y) => [c * x - s * y, s * x + c * y], dunia = (x, y) => { const [i, j] = putar(x, y); return [p.x + i, p.y + j]; };
    const roda = sim.gardan.map((g, i) => { const [x, y] = dunia(g.x, geo.droop + g.tekan); return { g, i, x, y, R: geo.R, l: .52, vx: v.x, w: g.w, napak: g.udara < .03, geser: g.w * geo.R - sim.laju }; }), sisi = geo.track ? [geo.track, -geo.track] : [0];
    const benam = air.perbarui(dt, p.x, roda.flatMap(r => sisi.map(z => ({ ...r, z }))), gas); air.U.uKotak.value.set(...dunia(.1, .7), 0, a); air.U.uUkuran.value.set(1.9, .8, 1, 1);

    for (const r of roda) {   // ban: debu, gumpalan, jejak
      const kering = r.y - r.R > (air.kolam && r.x > air.kolam.kiri && r.x < air.kolam.kanan ? air.kolam.muka : -1e9), sel = Math.abs(r.geser), arah = Math.sign(r.geser) || 1, kuat = Math.min(1, sel * .13 + Math.abs(sim.laju) * .02) * sepi, kaki = [r.x - arah * r.R * .3, r.y - r.R + .16], dari = garis('ban' + r.i, kaki);
      if (r.napak && kering && kuat > .05) { gas.sumber({ dari, ke: kaki, r: .24 + .28 * kuat, v: [v.x * .3 - arah * Math.min(6, sel) * .5, .5 + 1.7 * kuat], dorong: .28, debu: .3 + .95 * kuat }); if (sel > 1.6 && Math.random() < sel * dt * 5 * sepi) for (const z of sisi) tanah.lempar(kaki[0], kaki[1], z + sebar(-.2, .2), -arah * sebar(1, 2.4 + sel * .5) + v.x * .3, sebar(1.6, 3.4 + sel * .25), sebar(-.7, .9), sebar(.035, .1)); }
      for (const z of sisi) jejak.sentuh(r.i + '|' + z, r.x, z, .2, r.i && r.napak && kering ? Math.min(.9, .42 + sel * .12) : 0);
    }
    for (const e of sim.peristiwa) if (e.jenis === 'mendarat' && e.kuat > 9000) { const x = e.gardan.roda.getPosition().x, k = Math.min(1, e.kuat / 6e4), y = jalan.tinggi(x) + .15; for (const d of [-1, 1]) gas.sumber({ dari: [x + d * .3, y], ke: [x + d * .9, y], r: .34 + .3 * k, v: [d * (2.2 + 3.5 * k) + v.x * .4, 1.1 + k], dorong: .9, debu: .5 + .8 * k }); for (let i = 0; i < 10 * k * sepi; i++) tanah.lempar(x + sebar(-.5, .5), y, sebar(-1.3, 1.3), sebar(-3, 3) + v.x * .3, sebar(1.5, 4.5), sebar(-1, 1), sebar(.04, .11)); }

    kepul = Math.max(0, kepul - dt * 2.6); if (sim.gas > .5 && gasDulu < .35) kepul = 1; gasDulu += (sim.gas - gasDulu) * Math.min(1, dt * 8);
    (V.corong || []).forEach(([x, y, , dx, dy, r], i) => { const q = dunia(x, y), [vx, vy] = putar(dx, dy), kencang = 1.6 + 4 * sim.gas + 3 * kepul; gas.sumber({ dari: garis('corong' + i, q), ke: q, r: r * 2.1 + .1 * kepul, v: [v.x * .55 + vx * kencang, v.y * .3 + vy * kencang + .3], dorong: .6, asap: .1 + .34 * sim.gas * (1 - Math.min(.75, sim.laju / 24)) + .75 * kepul }); });

    if (jet) { kuatJet += ((tekan.jet ? 1 : 0) - kuatJet) * (1 - Math.exp(-dt * (tekan.jet ? 9 : 5))); jet.set(kuatJet); sim.dorong = kuatJet * V.massa * 6; const [x, y] = V.jet, q = dunia(x - .3, y), ujung = dunia(x - 1.5, y), [vx, vy] = putar(-15, 0); if (kuatJet > .08) { gas.sumber({ dari: q, ke: ujung, r: .24, v: [v.x * .6 + vx, v.y * .6 + vy], dorong: .75 * kuatJet, api: 1.15 * kuatJet }); gas.sumber({ dari: ujung, ke: dunia(x - 2.3, y), r: .34, v: [v.x * .4 + vx * .6, v.y * .4 + vy * .6], dorong: .4 * kuatJet, api: .62 * kuatJet, asap: .2 * kuatJet }); } }
    tanah.perbarui(dt); gas.langkah(dt, p.x, { ...Object.fromEntries(['x', 'y'].map((k, i) => [k, dunia(0, .55)[i]])), a, l: 1.9, t: .7, vx: v.x, vy: v.y }); return benam;
  } };
}
