// Yang membuat sebuah tempat terbaca sebagai bawah air, di luar warnanya: berkas cahaya yang turun dari permukaan, dan gelembung. Jaring cahaya di pasir ada di cahaya.js (kolom `riak`).
import * as THREE from 'three';
import { acak, campur, jepit } from './bantu.js';
import { F, UDARA } from './cahaya.js';

/** Berkas cahaya: bidang panjang searah matahari yang berputar pada sumbunya sendiri menghadap kamera, jadi benar dari segala arah. K.berkas = banyaknya. jalan = true: berulang tiap 64 m di sekitar kamera yang berjalan */
export function buatBerkas(adegan, K, jalan = false) {
  const n = K.berkas * (jalan ? 2 : 1), r = acak(23), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 1)), B = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const a = (i + r() * .6) / n * 6.283 + .5, d = campur(1.5, 13, r() ** .8); B.set([...(jalan ? [(i + r()) / n * 64, campur(-1, -15, r())] : [Math.cos(a) * d, Math.sin(a) * d]), campur(.7, 2.4, r()), r() * 9], i * 4); }
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...F }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,   // cahaya ditambahkan sebanyak sisa menuju putih: pasir yang sudah terang tidak gosong
    vertexShader: `attribute vec4 aB; uniform vec3 fArah; varying vec2 vU; varying float vF, vD;
      void main() { vU = uv; vF = aB.w; vec3 b = ${jalan ? 'vec3(cameraPosition.x + mod(aB.x - cameraPosition.x, 64.) - 32., cameraPosition.y - 7., aB.y)' : 'vec3(aB.x, 0., aB.y)'} + fArah * (uv.y * 17. - .6), k = cameraPosition - b; vD = length(k); vec3 s = normalize(cross(fArah, k)); gl_Position = projectionMatrix * viewMatrix * vec4(b + s * (uv.x - .5) * aB.z * (1.25 - .4 * uv.y), 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vF, vD; ${UDARA}
      void main() { float garis = texture2D(tDerau, vec2(vU.x * .22 + vF, fWaktu * .012 + vF * .37)).g, a = pow(sin(3.1416 * vU.x), 1.6) * smoothstep(0., .3, vU.y) * smoothstep(1., .72, vU.y) * smoothstep(.22, .75, garis) * (.7 + .3 * sin(fWaktu * .4 + vF * 5.)) * smoothstep(1.5, 5., vD) * exp(-vD * .018);
        gl_FragColor = vec4(mix(fSurya / max(fSurya.r, max(fSurya.g, fSurya.b)), vec3(.75, 1., 1.), .5) * a * .7, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 3.5; adegan.add(m); return m;
}

/** Gelembung udara: naiknya makin cepat bila besar, berkelok, gepeng, dan membesar sedikit karena tekanan air berkurang. lepas(x, y, z, r) melepaskan satu; panggil perbarui(dt) tiap bingkai */
export function buatGelembung(adegan, K, N = 140) {
  const g = new THREE.IcosahedronGeometry(1, 3), S = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: 0, r: 0, t: 0, f: 0 })), aF = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(), P = new THREE.Vector3(); let i = 0; g.setAttribute('aF', aF);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { ...F, uAtas: { value: new THREE.Color(K.langit[0]) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aF; uniform float fWaktu; varying vec3 vN, vW; void main() { vec3 p = position * (1. + .07 * sin(fWaktu * 7. + aF + position.y * 3. + position.x * 2.)); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * (normal / vec3(1., .62, 1.))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uAtas; varying vec3 vN, vW; ${UDARA}
      void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 2.), tepi = smoothstep(.16, .5, f), kilau = smoothstep(.9, .97, dot(r, fArah)), balik = smoothstep(.45, .95, dot(n, -fArah)) * (1. - tepi);
        vec3 c = mix(fKabut * 1.15, uAtas, clamp(smoothstep(-.5, .8, r.y) * .75 + tepi * .4, 0., 1.)); c += uAtas * balik * .3 + kilau; gl_FragColor = vec4(udara(c, vW), clamp(.13 + .62 * tepi + .3 * balik + kilau, 0., .95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), N); m.frustumCulled = false; m.renderOrder = 4.2; adegan.add(m);
  return { mesh: m, lepas(x, y, z, r) { const s = S[i]; aF.setX(i, s.f = Math.random() * 6.28); aF.needsUpdate = true; i = (i + 1) % N; s.p.set(x, y, z); s.r = r; s.v = .1; s.t = 0; },
    perbarui(dt) { S.forEach((s, j) => {
      if (s.r) { s.t += dt; s.v += (1.1 * Math.sqrt(9.81 * s.r) - s.v) * Math.min(1, dt * 5); s.p.y += s.v * dt; s.p.x -= F.fAngin.value * .12 * dt; if (s.p.y > 7.6) s.r = 0; }
      const k = s.r * jepit(s.t / .18) * (1 + .05 * s.p.y) * jepit((7.6 - s.p.y) / .8), A = (s.r * .9 + .012) * jepit(s.t / 1.2), w = 4.2 + 14 * Math.max(0, .12 - s.r); m.setMatrixAt(j, M.compose(P.set(s.p.x + Math.sin(s.t * w + s.f) * A, s.p.y, s.p.z + Math.cos(s.t * w * .83 + s.f) * A), Q, U.set(k * (1 + s.r), k * (1 - 1.6 * s.r), k * (1 + s.r)))); }); m.instanceMatrix.needsUpdate = true; } };
}
