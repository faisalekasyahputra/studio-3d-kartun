// Langit: kubah gradasi dengan piringan matahari, dan awan yang sungguh bervolume. Bukan gambar datar: gambar tampak aneh begitu kamera bergerak.
import * as THREE from 'three';
import { acak, jepit } from './bantu.js';
import { F, UDARA } from './cahaya.js';

export const LANGIT = `
uniform vec3 uLangit[4];
vec3 langit(vec3 d) {   // warna langit ke arah d; dipakai kubah, pantulan air, dan kejauhan awan
  float s = max(dot(d, fPiring), 0.), y = max(d.y, 0.); vec3 c = mix(mix(uLangit[2], uLangit[1], smoothstep(.0, .2, y)), uLangit[0], smoothstep(.12, .7, y));
  return mix(c, uLangit[3], (.62 * pow(s, 5.) + .3 * pow(s, 34.)) * (1. - smoothstep(.05, .6, y))); }`;
export const uLangit = { value: [0, 1, 2, 3].map(() => new THREE.Color()) };
const kubahBahan = piring => new THREE.ShaderMaterial({ uniforms: { ...F, uLangit }, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vA; void main() { vA = position; gl_Position = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }',
  fragmentShader: `varying vec3 vA; ${UDARA}${LANGIT}
    void main() { vec3 d = normalize(vA), c = langit(d); float s = dot(d, fPiring); c = mix(c, fSurya * ${piring.toFixed(2)} / max(fSurya.r, max(fSurya.g, fSurya.b)), smoothstep(.99885, .9992, s)); c += uLangit[3] * (.35 * smoothstep(.985, .9992, s) + .16 * smoothstep(.93, 1., s)); c = mix(c, mix(fKabut, fKabutM, .75 * pow(max(s, 0.), 7.)), smoothstep(.05, -.02, d.y));
      vec3 q = d * 70., g = floor(q); float h = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453), gelap = smoothstep(.16, .03, dot(c, vec3(.3, .6, .1)));   // bintang muncul sendiri di langit yang gelap
      c += gelap * smoothstep(.965, 1., h) * smoothstep(.3, .05, length(fract(q) - .5)) * (.6 + .4 * sin(fWaktu * (1. + 3. * fract(h * 91.)) + h * 400.)) * 1.3;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

/* ---------- Awan ---------- */
// Satu awan dipahat sekali di prosesor: gabungan bola yang melebur, dibenjolkan derau sel, dasarnya rata. Cahaya matahari dan langit dihitung sekalian, jadi menggambarnya murah.
function ukirAwan(benih, [nx, ny, nz], arah) {
  const r = acak(benih), B = [], n = 6 + Math.floor(r() * 3), sk = [1, .62, .62], isi = new Float32Array(nx * ny * nz), d = new Uint8Array(nx * ny * nz * 4);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, R = .2 + .17 * (1 - t * t) + r() * .06; B.push([t * .64, -.3 + R * .55 + r() * .1 * (1 - t * t), (r() - .5) * .3, R]); if (r() < .75) B.push([t * .5, -.12 + .3 * (1 - t * t) + r() * .08, (r() - .5) * .26, .15 + .1 * r()]); }
  const SEL = [5, 10, 19].map(k => ({ k, P: Array.from({ length: k ** 3 }, () => [r(), r(), r()]) }));
  const sel = ({ k, P }, x, y, z) => { x = (x * .5 + .5) * k; y = (y * .5 + .5) * k; z = (z * .5 + .5) * k; const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = P[(((l + c) % k + k) % k * k + ((j + b) % k + k) % k) * k + ((i + a) % k + k) % k]; m = Math.min(m, (i + a + p[0] - x) ** 2 + (j + b + p[1] - y) ** 2 + (l + c + p[2] - z) ** 2); } return Math.sqrt(m); };
  for (let c = 0, q = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++, q++) {
    const x = ((a + .5) / nx * 2 - 1) * sk[0], y = ((b + .5) / ny * 2 - 1) * sk[1], z = ((c + .5) / nz * 2 - 1) * sk[2]; let e = 0; for (const [bx, by, bz, R] of B) e += Math.exp(-(Math.hypot(x - bx, y - by, z - bz) - R) / .055); let j = -.055 * Math.log(e);   // jarak ke gabungan bola yang melebur
    if (j < .12 && j > -.22) j += (sel(SEL[0], x, y, z) - .55) * .15 + (sel(SEL[1], x, y, z) - .5) * .075 + (sel(SEL[2], x, y, z) - .5) * .034;
    j = Math.max(j, -.34 - y); isi[q] = jepit(-j / .05);
  }
  const baca = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : isi[((z | 0) * ny + (y | 0)) * nx + (x | 0)], [ax, ay, az] = arah, L = .055 * nx / 2;
  const tembus = (a, b, c, dx, dy, dz, n, s) => { let t = 0; for (let i = 1; i <= n; i++) t += baca(a + dx * s * i, b + dy * s * i * ny / nx / sk[1], c + dz * s * i * nz / nx / sk[2]); return Math.exp(-t * s * 2 / nx * 13); };
  for (let c = 0, q = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++, q++) d.set([isi[q] * 255, tembus(a, b, c, ax, ay, az, 12, L) * 255, tembus(a, b, c, 0, 1, 0, 6, L * 1.3) * 255, 255], q * 4);
  const t = new THREE.Data3DTexture(d, nx, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const awanBahan = (tA, langkah) => new THREE.ShaderMaterial({ uniforms: { ...F, uLangit, tA: { value: tA }, uTerang: { value: new THREE.Color() }, uGelap: { value: new THREE.Color() } }, side: THREE.BackSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec3 vP, vM; varying vec3 vW; void main() { vP = position; vM = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `precision highp sampler3D; uniform sampler3D tA; uniform vec3 uTerang, uGelap; varying vec3 vP, vM, vW; ${UDARA}${LANGIT}
    void main() {
      vec3 v = vP - vM, a = (-1. - vM) / v, b = (1. - vM) / v, n = min(a, b), f = max(a, b); float t0 = max(max(n.x, n.y), max(n.z, 0.)), t1 = min(min(f.x, f.y), f.z); if (t1 <= t0) discard;
      float N = float(${langkah}), dt = (t1 - t0) / N, t = t0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), pj = dt * length(v), T = 1., S = 0., K = 0.;
      for (int i = 0; i < ${langkah}; i++) { vec4 s = texture(tA, (vM + v * t) * .5 + .5); float o = 1. - exp(-s.r * pj * 9.); S += T * o * s.g; K += T * o * s.b; T *= 1. - o; if (T < .02) break; t += dt; }
      float A = 1. - T; if (A < .004) discard; S /= A; K /= A; vec3 d = normalize(vW - cameraPosition); float m = max(dot(d, fPiring), 0.);
      vec3 c = mix(uGelap * (.72 + .5 * K), uTerang * (1. + .35 * S), smoothstep(.06, .8, S)); c += uLangit[3] * (1. - smoothstep(.2, .85, A)) * pow(m, 6.) * .9;   // pinggir tipis menyala di dekat matahari
      c = mix(c, langit(d), smoothstep(240., 1150., length(vW - cameraPosition)) * .55); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * A, A); }` });

/** keliling = true untuk kamera yang bisa berputar penuh: awannya tersebar ke segala arah, bukan hanya di belakang panggung */
export function pasangLangit(adegan, renderer, K, hemat = false, { keliling = false } = {}) {
  K.langit.forEach((w, i) => uLangit.value[i].set(w)); const grup = new THREE.Group(), kubah = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), kubahBahan(1.6)); kubah.frustumCulled = false; kubah.renderOrder = -9; grup.add(kubah);
  // Pantulan untuk logam dan kaca: langit yang sama ditambah matahari terang
  const L = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), lantai = new THREE.Mesh(new THREE.CircleGeometry(30, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: K.pantul })); L.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), kubahBahan(1)), lantai);
  const lampu = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.cahaya[0]).multiplyScalar(14) })); lampu.position.copy(F.fArah.value).multiplyScalar(30); L.add(lampu); L.children[0].scale.setScalar(80); adegan.environment = pm.fromScene(L, .02).texture; adegan.environmentIntensity = .75; pm.dispose();

  const r = acak(91), busur = keliling ? 6.283 : 2.5, jumlah = Math.round((hemat ? 9 : 15) * K.awan[2] * (keliling ? 1.7 : 1)), bentuk = (jumlah ? [11, 29, 47] : []).map(b => ukirAwan(b, hemat ? [52, 32, 32] : [80, 50, 50], F.fArah.value.toArray())).map(t => awanBahan(t, hemat ? 18 : 48)), G = new THREE.BoxGeometry(2, 2, 2);
  for (const m of bentuk) { m.uniforms.uTerang.value.set(K.awan[0]); m.uniforms.uGelap.value.set(K.awan[1]); }
  const awan = Array.from({ length: jumlah }, (_, i) => { const a = ((i + r() * .7) / jumlah - .5) * busur, jauh = 420 + r() * 520, l = 46 + r() * 52, m = new THREE.Mesh(G, bentuk[i % 3]); m.scale.set(l, l * .62, l * .62); m.userData = { a, jauh, y: jauh * (.075 + r() * .2) }; m.renderOrder = -8 + (940 - jauh) / 1000; m.frustumCulled = false; grup.add(m); return m; });
  adegan.add(grup);
  return { grup, ikuti(kamera, waktu) { grup.position.copy(kamera.position); for (const m of awan) { const a = m.userData.a + waktu * .0011 - kamera.position.x * .00016; m.position.set(Math.sin(a) * m.userData.jauh, m.userData.y, -Math.cos(a) * m.userData.jauh); } } };
}
