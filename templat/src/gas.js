// Gas yang sungguh mengalir: asap, debu, uap, dan api dalam satu simulasi fluida 2D di kartu grafis (Navier-Stokes cara Stam: hanyutkan, dorong, buat tak termampatkan).
// Bidangnya sejajar jalan, 26 m x 9,75 m, mengikuti benda utama. Digambar sebagai beberapa lapis tegak di depan dan di belakang benda supaya terasa bervolume.
// Isi tiap petak: R asap, G debu, B uap, A api. Api naik paling cepat, mendingin, lalu sisanya menjadi asap. Gerakannya sungguhan, tetapi tepinya ditajamkan dan warnanya dua nada: itulah kartunnya.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { F, UDARA } from './cahaya.js';

const L = 26, T = 9.75, SEL = .125, NX = L / SEL, NY = T / SEL, MAKS = 24, KOLOM = 105;
const LAPIS = [[-1.3, .75, .13], [-.1, .85, .51], [1.02, .8, .77], [1.8, .5, .29]];   // z, pekat, geseran derau

const KEPALA = `varying vec2 vU; uniform sampler2D tV, tD, tP, tG, tDerau; uniform vec2 uGeser; uniform float uDt, uX0, fWaktu; const vec2 UK = vec2(${L.toFixed(2)}, ${T.toFixed(2)}), S = vec2(${1 / NX}, ${1 / NY}); const float SEL = ${SEL};
uniform int uN; uniform vec4 sA[${MAKS}], sB[${MAKS}], sC[${MAKS}];   // sumber: A = garis dari-ke (m), B = jari-jari, kecepatan, kuat dorong, C = isi
float kapsul(vec2 p, int i) { vec2 a = sA[i].xy, b = sA[i].zw - a, q = p - a; float d = length(q - b * clamp(dot(q, b) / max(dot(b, b), 1e-5), 0., 1.)) / sB[i].x; return smoothstep(1., .25, d + (texture2D(tDerau, p * .5 + vec2(float(i) * .37, fWaktu * 1.3)).g - .5) * 1.1); }
`;
const LANGKAH = {
  dorong: `uniform float uAngin; uniform vec4 uKotak, uKotakV;
    void main() {
      vec2 p = vU * UK, u = vU + uGeser, v = texture2D(tV, u).xy; u -= v * uDt / UK; v = texture2D(tV, u).xy; if (u.x < 0. || u.x > 1. || u.y > 1.) v = vec2(uAngin, 0.);   // hanyut mengikuti arusnya sendiri
      vec4 d = texture2D(tD, vU + uGeser); float isi = min(1., d.r + d.g + d.b + d.a);
      v.y += uDt * (d.a * 9. + d.b * 1.7 + d.r * .9 - d.g * .12); v = mix(vec2(uAngin, 0.), v, vec2(exp(-.35 * uDt), exp(-.2 * uDt)));                                      // panas naik, angin menyeret
      vec2 q = (p + vec2(uX0, 0.)) * .16 + vec2(0., -fWaktu * .05), e = vec2(.02, 0.); v += uDt * 24. * isi * vec2(texture2D(tDerau, q + e.yx).g - texture2D(tDerau, q - e.yx).g, texture2D(tDerau, q - e).g - texture2D(tDerau, q + e).g);   // pusaran kecil supaya bergulung
      for (int i = 0; i < uN; i++) v = mix(v, sB[i].yz, kapsul(p, i) * sB[i].w);
      vec2 k = p - uKotak.xy; float c = cos(uKotakV.z), s = sin(uKotakV.z); k = vec2(c * k.x + s * k.y, c * k.y - s * k.x); v = mix(v, uKotakV.xy, smoothstep(.4, 0., length(max(abs(k) - uKotak.zw, 0.))) * uKotakV.w);   // badan benda menyibak dan menyeret udara
      gl_FragColor = vec4(v, 0., 1.); }`,
  sebar: `void main() { float l = texture2D(tV, vU - vec2(S.x, 0.)).x, r = texture2D(tV, vU + vec2(S.x, 0.)).x, b = vU.y < S.y ? 0. : texture2D(tV, vU - vec2(0., S.y)).y, t = texture2D(tV, vU + vec2(0., S.y)).y; gl_FragColor = vec4(.5 * SEL * (r - l + t - b)); }`,
  tekan: `void main() { vec2 u = vU + uGeser; float p = (texture2D(tP, u - vec2(S.x, 0.)).x + texture2D(tP, u + vec2(S.x, 0.)).x + texture2D(tP, u - vec2(0., S.y)).x + texture2D(tP, u + vec2(0., S.y)).x - texture2D(tG, vU).x) * .25; if (vU.x < S.x || vU.x > 1. - S.x || vU.y > 1. - S.y) p = 0.; gl_FragColor = vec4(p); }`,
  rapat: `void main() { vec2 v = texture2D(tV, vU).xy - vec2(texture2D(tP, vU + vec2(S.x, 0.)).x - texture2D(tP, vU - vec2(S.x, 0.)).x, texture2D(tP, vU + vec2(0., S.y)).x - texture2D(tP, vU - vec2(0., S.y)).x) / (2. * SEL); if (vU.y < S.y) v.y = max(v.y, 0.); gl_FragColor = vec4(v, 0., 1.); }`,
  isi: `void main() {
      vec2 p = vU * UK, u = vU + uGeser - texture2D(tV, vU).xy * uDt / UK; vec4 d = u.x < 0. || u.x > 1. || u.y > 1. ? vec4(0.) : texture2D(tD, u);
      float bakar = d.a * (1. - exp(-6.5 * uDt)); d *= exp(-uDt * vec4(.75, .5, .8, 6.5)); d.r += bakar * .16; d = max(d - uDt * vec4(.05, .06, .05, .9), 0.);   // menipis; yang terbakar menjadi asap
      for (int i = 0; i < uN; i++) d = mix(d, max(d, sC[i]), kapsul(p, i) * (1. - exp(-uDt * 40.)));
      gl_FragColor = d * smoothstep(0., .04, vU.x) * smoothstep(1., .96, vU.x) * smoothstep(1., .86, vU.y); }`,
};
const TAMPIL = n => `varying vec2 vU, vL; varying vec3 vW; uniform sampler2D tD; uniform vec3 uAsap, uDebu, uUap; ${UDARA}
  const vec2 UK = vec2(${L.toFixed(2)}, ${T.toFixed(2)}); float berat(vec2 u) { vec4 d = texture2D(tD, u); return d.r + d.g + d.b; }
  void main() {
    vec2 w = vec2(vW.x, vU.y * UK.y); vec2 g = texture2D(tDerau, w * .09 + vL.y).rg - .5, u = vU + g * .8 / UK; vec4 d = texture2D(tD, u);
    float n = texture2D(tDerau, w * .34 + vec2(vL.y, vL.y - fWaktu * .06)).g - .5, h = texture2D(tDerau, w * .95 + vec2(-vL.y, vL.y - fWaktu * .1)).b - .45, isi = d.r + d.g + d.b, gumpal = 1. + n * 1.3 + h * .6;
    float a = smoothstep(.09, .4, isi * gumpal), panas = d.a * (1. + n * 1.1 + h * .5), api = smoothstep(.2, .34, panas); if (a + api < .01) discard;
    vec2 e = vec2(.16, 0.) / UK.x, f = vec2(0., .16) / UK.y; vec3 nr = normalize(vec3(berat(u - e) - berat(u + e) - n * .5, berat(u - f) - berat(u + f) + h * .5, .42)); vec2 m = normalize(fArah.xy); float tutup = 0.;
    for (int i = 1; i <= ${n}; i++) tutup += berat(u + m * (${(1.1 / n).toFixed(3)} * float(i)) / UK);                                                              // menembak ke arah matahari: gumpalan membayangi dirinya sendiri
    float sinar = smoothstep(.3, .78, dot(nr, fArah) * .5 + .5) * exp(-tutup * ${(2.6 / n).toFixed(3)}), k = mix(sinar, smoothstep(.22, .5, sinar), .5);
    vec3 c = (uAsap * d.r + uDebu * d.g + uUap * d.b) / max(isi, 1e-4); c *= fTeduh * (1.25 + .5 * nr.y) + fPantul * .3 + fSurya * (.12 + k);
    c += fSurya * .5 * pow(max(dot(normalize(vW - cameraPosition), fPiring), 0.), 4.) * (1. - smoothstep(.2, .9, a));                                                // pinggir tipis menyala melawan matahari
    vec3 b = mix(vec3(.75, .06, .005), vec3(1., .3, .03), smoothstep(.22, .45, panas)); b = mix(b, vec3(1., .68, .18), smoothstep(.45, .85, panas)); b = mix(b, vec3(1., .94, .76), smoothstep(.85, 1.35, panas));
    c = mix(udara(c, vW), b * 1.2, api); a = max(a * .92, api) * vL.x; gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - .45 * api)); }`;   // api setengah menambah cahaya, setengah menutup

/** tinggi(x) = garis tanah tempat gas ini berpijak | z = letak lapisannya; 0 = di jalur benda utama. Asap untuk benda di belakang: buat gas kedua dengan z benda itu */
export function buatGas(renderer, { tinggi, K, hemat = false, z = 0 }) {
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return { mesh: new THREE.Group(), sumber() {}, langkah() {} };   // tanpa tekstur pecahan: jalan terus tanpa gas
  const rapat = hemat ? 1 : 2, lapis = (hemat ? [LAPIS[0], LAPIS[2]] : LAPIS).map(([a, ...l]) => [a + z, ...l]), rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), dua = (...u) => [rt(...u), rt(...u)];
  const V = dua(NX, NY), D = dua(NX * rapat, NY * rapat), P = dua(NX, NY), G = rt(NX, NY), v4 = () => ({ value: Array.from({ length: MAKS }, () => new THREE.Vector4()) });
  const U = { tV: { value: null }, tD: { value: null }, tP: { value: null }, tG: { value: G.texture }, tDerau: F.tDerau, fWaktu: F.fWaktu, uGeser: { value: new THREE.Vector2() }, uDt: { value: 0 }, uX0: { value: 0 }, uAngin: { value: K.angin * -1.1 }, uKotak: { value: new THREE.Vector4() }, uKotakV: { value: new THREE.Vector4() }, uN: { value: 0 }, sA: v4(), sB: v4(), sC: v4() };
  const layar = new FullScreenQuad(), bahan = Object.fromEntries(Object.entries(LANGKAH).map(([k, f]) => [k, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: KEPALA + f, depthTest: false, depthWrite: false, blending: THREE.NoBlending })]));
  const hitung = (nama, ke) => { layar.material = bahan[nama]; renderer.setRenderTarget(ke); layar.render(renderer); }, tukar = (p, u) => { p.reverse(); u.value = p[0].texture; };   // p[0] selalu yang terbaru

  const g = new THREE.InstancedBufferGeometry(), titik = [], urut = [], tanah = new THREE.BufferAttribute(new Float32Array(KOLOM * 2), 1).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < KOLOM; i++) { titik.push(i / (KOLOM - 1), 0, 0, i / (KOLOM - 1), 1, 0); if (i) urut.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('tanah', tanah); g.setAttribute('lapis', new THREE.InstancedBufferAttribute(new Float32Array(lapis.flat()), 3)); g.setIndex(urut); g.instanceCount = lapis.length;
  const warna = w => ({ value: new THREE.Color(w) }), mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...F, tD: U.tD, uX0: U.uX0, uAsap: warna('#77707e'), uDebu: warna(K.debu), uUap: warna('#ffffff') }, side: THREE.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float tanah; attribute vec3 lapis; uniform float uX0; varying vec2 vU, vL; varying vec3 vW; void main() { vU = position.xy; vL = lapis.yz; vW = vec3(uX0 + position.x * ${L.toFixed(2)}, tanah + position.y * ${T.toFixed(2)} - .04, lapis.x); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`, fragmentShader: TAMPIL(hemat ? 3 : 5) }));
  mesh.frustumCulled = false; mesh.renderOrder = 3; let x0 = 1e9, antre = [];

  return { mesh,
    /** Semua dalam meter dan ruang dunia. dari, ke = [x, y] letaknya di bingkai lalu dan sekarang (supaya tidak putus-putus saat kencang), r = jari-jari, v = [vx, vy], dorong 0..1, lalu isinya 0..2 */
    sumber({ dari, ke = dari, r = .2, v = [0, 0], dorong = .5, asap = 0, debu = 0, uap = 0, api = 0 }) { if (antre.length < MAKS) antre.push([dari, ke, r, v, dorong, asap, debu, uap, api]); },
    /** x = pusat jendela. kotak = { x, y, a, l, t, vx, vy }: badan benda yang menyibak udara (setengah ukuran l, t) */
    langkah(dt, x, kotak) {
      const baru = Math.round((x + 2 - L / 2) / SEL) * SEL, geser = baru - x0; dt = Math.min(dt, 1 / 30); if (Math.abs(geser) > 1e-4) { x0 = baru; for (let i = 0; i < KOLOM; i++) tanah.array[2 * i] = tanah.array[2 * i + 1] = tinggi(x0 + i / (KOLOM - 1) * L); tanah.needsUpdate = true; }
      const lama = renderer.getRenderTarget(), h = ([a, b]) => [a - x0, b - tinggi(a)]; U.uX0.value = x0; U.uDt.value = dt; U.uGeser.value.set(Math.abs(geser) > L / 2 ? 9 : geser / L, 0); U.uN.value = antre.length;
      antre.forEach(([a, b, r, v, d, ...isi], i) => { U.sA.value[i].set(...h(a), ...h(b)); U.sB.value[i].set(r, v[0], v[1], d); U.sC.value[i].set(...isi); }); antre = [];
      if (kotak) { U.uKotak.value.set(...h([kotak.x, kotak.y]), kotak.l, kotak.t); U.uKotakV.value.set(kotak.vx, kotak.vy, kotak.a, .8); } else U.uKotakV.value.w = 0;
      U.tV.value = V[0].texture; U.tD.value = D[0].texture; U.tP.value = P[0].texture; hitung('dorong', V[1]); tukar(V, U.tV); hitung('sebar', G);
      for (let i = 0; i < (hemat ? 8 : 14); i++) { hitung('tekan', P[1]); tukar(P, U.tP); if (!i) U.uGeser.value.set(0, 0); }
      hitung('rapat', V[1]); tukar(V, U.tV); U.uGeser.value.set(Math.abs(geser) > L / 2 ? 9 : geser / L, 0); hitung('isi', D[1]); tukar(D, U.tD); renderer.setRenderTarget(lama);
    } };
}
