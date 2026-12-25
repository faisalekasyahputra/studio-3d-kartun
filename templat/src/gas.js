// Gas yang sungguh mengalir: asap, debu, uap, dan api dalam satu simulasi fluida 2D di kartu grafis (Navier-Stokes cara Stam: hanyutkan, dorong, buat tak termampatkan).
// Isi tiap petak: R asap, G debu, B uap, A api. Api naik paling cepat, mendingin, lalu sisanya menjadi asap. Gerakannya sungguhan, tetapi tepinya ditajamkan dan warnanya dua nada: itulah kartunnya.
// Hasilnya digambar sebagai beberapa lapis tegak supaya terasa bervolume. Ada dua cara memasangnya:
//   berjalan   bidang 26 m x 9,75 m sejajar jalan, mengikuti benda utama. Untuk kamera yang melihat dari samping.
//   berdiri    (isi `pusat`) bidang 13 m x 9,75 m di satu tempat yang selalu berputar menghadap kamera: api unggun, cerobong, panci, kawah. Benar dari segala arah.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { F, UDARA } from './cahaya.js';

const MAKS = 24, n4 = v => v.toFixed(4);
// L, T = ukuran bidang (m), sel = ukuran petak | lapis = [z, pekat asapnya (api selalu penuh), geseran derau] | padam, pudar = laju padamnya api dan menipisnya asap | kerut = [rapat, kuat, laju] lekukan tepinya
// lidah = kuat lidah api yang menjulur tegak | nyala = [mulai kuning penuh, mulai putih, putih penuh, terang], kuning, putih = warna api yang panas
const BERJALAN = { L: 26, T: 9.75, sel: .125, lapis: [[-1.3, .75, .13], [-.1, .85, .51], [1.02, .8, .77], [1.8, .5, .29]], padam: 6.5, pudar: .75, kerut: [.09, .8, 0], lidah: 0, nyala: [.85, .85, 1.35, 1.2], kuning: '1., .68, .18', putih: '1., .94, .76' };
const BERDIRI = { L: 13, T: 9.75, sel: .0625, lapis: [[-.34, .75, .13], [-.06, .85, .51], [.2, .8, .77], [.42, .5, .29]], padam: 4.6, pudar: .42, kerut: [.3, .34, .12], lidah: 2.2, nyala: [.95, 1.15, 2, 1.08], kuning: '1., .62, .13', putih: '1., .9, .6' };

/** GLSL condong(y): angin menyeret kolom gas makin ke atas makin jauh (m, ruang dunia). Dipakai juga oleh percik api supaya miringnya sama. Butuh uniform fWaktu dan fAngin */
export const CONDONG = (skala = 1) => `vec3 condong(float y) { y /= ${n4(skala)}; return vec3(-1., 0., .25) * fAngin * pow(max(y, 0.) * .25, 1.7) * (2.6 + .5 * sin(fWaktu * ${n4(.5 / Math.sqrt(skala))} - y * .35)) * ${n4(skala)}; }`;

const KEPALA = (A, NX, NY) => `varying vec2 vU; uniform sampler2D tV, tD, tP, tG, tDerau; uniform vec2 uGeser; uniform float uDt, uX0, uWaktu; const vec2 UK = vec2(${n4(A.L)}, ${n4(A.T)}), S = vec2(${1 / NX}, ${1 / NY}); const float SEL = ${A.sel};
uniform int uN; uniform vec4 sA[${MAKS}], sB[${MAKS}], sC[${MAKS}];   // sumber: A = garis dari-ke (m), B = jari-jari, kecepatan, kuat dorong, C = isi
float kapsul(vec2 p, int i) { vec2 a = sA[i].xy, b = sA[i].zw - a, q = p - a; float d = length(q - b * clamp(dot(q, b) / max(dot(b, b), 1e-5), 0., 1.)) / sB[i].x; return smoothstep(1., .25, d + (texture2D(tDerau, p * .5 + vec2(float(i) * .37, uWaktu * 1.3)).g - .5) * 1.1); }
`;
const LANGKAH = A => ({
  dorong: `uniform float uAngin; uniform vec4 uKotak, uKotakV;
    void main() {
      vec2 p = vU * UK, u = vU + uGeser, v = texture2D(tV, u).xy; u -= v * uDt / UK; v = texture2D(tV, u).xy; if (u.x < 0. || u.x > 1. || u.y > 1.) v = vec2(uAngin, 0.);   // hanyut mengikuti arusnya sendiri
      vec4 d = texture2D(tD, vU + uGeser); float isi = min(1., d.r + d.g + d.b + d.a);
      v.y += uDt * (d.a * 9. + d.b * 1.7 + d.r * .9 - d.g * .12); v = mix(vec2(uAngin, 0.), v, vec2(exp(-.35 * uDt), exp(-.2 * uDt)));                                      // panas naik, angin menyeret
      vec2 q = (p + vec2(uX0, 0.)) * .16 + vec2(0., -uWaktu * .05), e = vec2(.02, 0.); v += uDt * 24. * isi * vec2(texture2D(tDerau, q + e.yx).g - texture2D(tDerau, q - e.yx).g, texture2D(tDerau, q - e).g - texture2D(tDerau, q + e).g);   // pusaran kecil supaya bergulung
      for (int i = 0; i < uN; i++) v = mix(v, sB[i].yz, kapsul(p, i) * sB[i].w);
      vec2 k = p - uKotak.xy; float c = cos(uKotakV.z), s = sin(uKotakV.z); k = vec2(c * k.x + s * k.y, c * k.y - s * k.x); v = mix(v, uKotakV.xy, smoothstep(.4, 0., length(max(abs(k) - uKotak.zw, 0.))) * uKotakV.w);   // badan benda menyibak dan menyeret udara
      gl_FragColor = vec4(v, 0., 1.); }`,
  sebar: `void main() { float l = texture2D(tV, vU - vec2(S.x, 0.)).x, r = texture2D(tV, vU + vec2(S.x, 0.)).x, b = vU.y < S.y ? 0. : texture2D(tV, vU - vec2(0., S.y)).y, t = texture2D(tV, vU + vec2(0., S.y)).y; gl_FragColor = vec4(.5 * SEL * (r - l + t - b)); }`,
  tekan: `void main() { vec2 u = vU + uGeser; float p = (texture2D(tP, u - vec2(S.x, 0.)).x + texture2D(tP, u + vec2(S.x, 0.)).x + texture2D(tP, u - vec2(0., S.y)).x + texture2D(tP, u + vec2(0., S.y)).x - texture2D(tG, vU).x) * .25; if (vU.x < S.x || vU.x > 1. - S.x || vU.y > 1. - S.y) p = 0.; gl_FragColor = vec4(p); }`,
  rapat: `void main() { vec2 v = texture2D(tV, vU).xy - vec2(texture2D(tP, vU + vec2(S.x, 0.)).x - texture2D(tP, vU - vec2(S.x, 0.)).x, texture2D(tP, vU + vec2(0., S.y)).x - texture2D(tP, vU - vec2(0., S.y)).x) / (2. * SEL); if (vU.y < S.y) v.y = max(v.y, 0.); gl_FragColor = vec4(v, 0., 1.); }`,
  isi: `void main() {
      vec2 p = vU * UK, u = vU + uGeser - texture2D(tV, vU).xy * uDt / UK; vec4 d = u.x < 0. || u.x > 1. || u.y > 1. ? vec4(0.) : texture2D(tD, u);
      float bakar = d.a * (1. - exp(-${n4(A.padam)} * uDt)); d *= exp(-uDt * vec4(${n4(A.pudar)}, .5, .8, ${n4(A.padam)})); d.r += bakar * .16; d = max(d - uDt * vec4(${n4(A.pudar * .067)}, .06, .05, ${n4(A.padam * .14)}), 0.);   // menipis; yang terbakar menjadi asap
      for (int i = 0; i < uN; i++) d = mix(d, max(d, sC[i]), kapsul(p, i) * (1. - exp(-uDt * 40.)));
      gl_FragColor = d * smoothstep(0., .04, vU.x) * smoothstep(1., .96, vU.x) * smoothstep(1., .86, vU.y); }`,
});
// Arah kamera di sekitar poros tegak (cos, sin). bidang() memutar arah dunia ke ruang gambar: x kanan, y atas, z ke kamera
const ARAH = berdiri => `uniform vec3 uPusat; vec2 hadap() { ${berdiri ? 'vec2 d = cameraPosition.xz - uPusat.xz; return d.yx / max(length(d), .001);' : 'return vec2(1., 0.);'} }`;
const TAMPIL = (A, n, berdiri, skala, alas) => `varying vec2 vU, vL; varying float vX, vZ; varying vec3 vW; uniform sampler2D tD; uniform float uWaktu; uniform vec3 uAsap, uDebu, uUap, uLampuW; uniform vec4 uLampu; ${UDARA}${ARAH(berdiri)}
  const vec2 UK = vec2(${n4(A.L)}, ${n4(A.T)}); float berat(vec2 u) { vec4 d = texture2D(tD, u); return d.r + d.g + d.b; }
  void main() {
    vec2 h2 = hadap(), w = vec2(vX, vU.y * UK.y); mat3 bidang = mat3(h2.x, 0., h2.y, 0., 1., 0., -h2.y, 0., h2.x); vec3 cahaya = bidang * fArah;
    vec2 g = texture2D(tDerau, w * ${n4(A.kerut[0])} + vec2(vL.y, vL.y - uWaktu * ${n4(A.kerut[2])})).rg - .5, u = vU + g * ${n4(A.kerut[1])} / UK; vec4 d = texture2D(tD, u);
    float n = texture2D(tDerau, w * .34 + vec2(vL.y, vL.y - uWaktu * .06)).g - .5, h = texture2D(tDerau, w * .95 + vec2(-vL.y, vL.y - uWaktu * .1)).b - .45, isi = d.r + d.g + d.b, gumpal = 1. + n * 1.3 + h * .6;
    float a = smoothstep(.09, .4, isi * gumpal), panas = d.a * (1. + h * .5 + ${A.lidah ? `${n4(A.lidah)} * (texture2D(tDerau, vec2(w.x * .5 + vL.y * 3., w.y * .2 - uWaktu * .42)).g - .5)` : 'n * 1.1'});
    ${alas ? `a *= smoothstep(${n4(alas * 1.05)}, ${n4(alas * 1.9)}, w.y); panas *= smoothstep(0., ${n4(alas * .3)}, w.y - ${n4(alas * .09)} - max(vZ, 0.) * ${n4(alas * 1.5)});   // di sela kayu hanya ada api, bukan asap; makin ke depan lapisannya, makin tinggi ia mulai menyala, jadi kayunya tidak tertutup` : berdiri ? 'a *= smoothstep(0., .45, w.y + h * .3); panas *= smoothstep(0., .16, w.y + h * .12);   // pangkalnya mendingin, tidak terpotong lurus di bibir wadahnya' : ''}
    ${berdiri ? 'panas *= 1. - .45 * smoothstep(-.2, .3, vZ);   // lidah yang menjilat di depan lebih dingin: jingga, bukan putih. Putih setengah tembus di atas kayu gelap menjadi abu-abu' : ''}
    float api = smoothstep(.2, .34, panas);
    if (a + api < .01) discard;
    vec2 e = vec2(.16, 0.) / UK.x, f = vec2(0., .16) / UK.y; vec3 nr = normalize(vec3(berat(u - e) - berat(u + e) - n * .5, berat(u - f) - berat(u + f) + h * .5, .42)); vec2 m = cahaya.xy / max(length(cahaya.xy), .2); float tutup = 0.;
    for (int i = 1; i <= ${n}; i++) tutup += berat(u + m * (${(1.1 / n).toFixed(3)} * float(i)) / UK);                                                              // menembak ke arah matahari: gumpalan membayangi dirinya sendiri
    float sinar = smoothstep(.3, .78, dot(nr, cahaya) * .5 + .5) * exp(-tutup * ${(2.6 / n).toFixed(3)}), k = mix(sinar, smoothstep(.22, .5, sinar), .5);
    vec3 dl = bidang * (uLampu.xyz - vW) * uLampu.w; float jl = dot(dl, dl); vec3 lampu = uLampuW * (.35 + .65 * max(dot(nr, dl / sqrt(jl + .01)), 0.)) / (1. + jl * .8);   // satu lampu di dekatnya: api di bawah asap, lampion di atas panci
    vec3 c = (uAsap * d.r + uDebu * d.g + uUap * d.b) / max(isi, 1e-4); c *= fTeduh * (1.25 + .5 * nr.y) + fPantul * .3 + fSurya * (.12 + k) + lampu;
    c += fSurya * .5 * pow(max(dot(normalize(vW - cameraPosition), fPiring), 0.), 4.) * (1. - smoothstep(.2, .9, a));                                                // pinggir tipis menyala melawan matahari
    vec3 b = mix(vec3(.75, .06, .005), vec3(1., .3, .03), smoothstep(.22, .45, panas)); b = mix(b, vec3(${A.kuning}), smoothstep(.45, ${n4(A.nyala[0])}, panas)); b = mix(b, vec3(${A.putih}), smoothstep(${n4(A.nyala[1])}, ${n4(A.nyala[2])}, panas));
    c = mix(udara(c, vW), b * ${n4(A.nyala[3])}, api / max(max(a, api), .01)); a = max(a * .92 * vL.x, api); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - .45 * api)); }`;   // api setengah menambah cahaya, setengah menutup

/** Berjalan: tinggi(x) = garis tanah tempat gas berpijak | z = letak lapisannya; 0 = di jalur benda utama. Asap untuk benda di belakang: buat gas kedua dengan z benda itu.
 *  Berdiri: pusat = [x, y, z] kaki sumbernya | skala = besarnya terhadap api unggun: 1 api unggun, .3 panci atau cangkir, 5 kawah. Yang kecil otomatis bergerak lebih gesit, yang besar lebih lamban (kecepatan sebanding akar ukuran, seperti di alam)
 *           alas = tinggi (m) tumpukan kayu atau bibir wadah yang menutupi pangkal apinya, 0 = tidak ada
 *  asap = warna asap. Pilihan BERJALAN dan BERDIRI di atas boleh ditimpa satu per satu, misalnya { pudar: .2 } untuk asap yang bertahan lama. */
export function buatGas(renderer, { K, hemat = false, tinggi = () => 0, z = 0, pusat = null, skala = 1, alas = 0, asap = '#77707e', ...setel }) {
  const berdiri = !!pusat, A = { ...(berdiri ? BERDIRI : BERJALAN), ...setel }, titikPusat = new THREE.Vector3(...(pusat || [0, 0, 0])), uLampu = { value: new THREE.Vector4() }, uLampuW = { value: new THREE.Color(0, 0, 0) }, terangi = (x, y, z, warna, kuat, jarak = skala) => { uLampu.value.set(x, y, z, 1 / jarak); uLampuW.value.set(warna).multiplyScalar(kuat); };
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return { mesh: new THREE.Group(), pusat: titikPusat, terangi, sumber() {}, langkah() {} };   // tanpa tekstur pecahan: jalan terus tanpa gas
  if (!berdiri) skala = 1; const { L, T, sel } = A, NX = Math.round(L / sel), NY = Math.round(T / sel), cepat = 1 / Math.sqrt(skala), rapat = hemat ? 1 : 2, lapis = (hemat ? [A.lapis[0], A.lapis[2]] : A.lapis).map(([a, ...l]) => [a + z, ...l]), rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), dua = (...u) => [rt(...u), rt(...u)];
  const V = dua(NX, NY), D = dua(NX * rapat, NY * rapat), P = dua(NX, NY), G = rt(NX, NY), v4 = () => ({ value: Array.from({ length: MAKS }, () => new THREE.Vector4()) });
  const U = { tV: { value: null }, tD: { value: null }, tP: { value: null }, tG: { value: G.texture }, tDerau: F.tDerau, uWaktu: { value: 0 }, uGeser: { value: new THREE.Vector2() }, uDt: { value: 0 }, uX0: { value: 0 }, uAngin: { value: berdiri ? 0 : K.angin * -1.1 }, uKotak: { value: new THREE.Vector4() }, uKotakV: { value: new THREE.Vector4() }, uN: { value: 0 }, sA: v4(), sB: v4(), sC: v4() };
  const layar = new FullScreenQuad(), bahan = Object.fromEntries(Object.entries(LANGKAH(A)).map(([k, f]) => [k, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: KEPALA(A, NX, NY) + f, depthTest: false, depthWrite: false, blending: THREE.NoBlending })]));
  const hitung = (nama, ke) => { layar.material = bahan[nama]; renderer.setRenderTarget(ke); layar.render(renderer); }, tukar = (p, u) => { p.reverse(); u.value = p[0].texture; };   // p[0] selalu yang terbaru

  // Berjalan: banyak kolom supaya kakinya mengikuti bukit. Berdiri: banyak baris supaya kolomnya bisa melengkung ditiup angin
  const [kol, bar] = berdiri ? [2, 19] : [105, 2], g = new THREE.InstancedBufferGeometry(), titik = [], urut = [], tanah = new THREE.BufferAttribute(new Float32Array(kol * bar), 1).setUsage(THREE.DynamicDrawUsage);
  for (let j = 0; j < bar; j++) for (let i = 0; i < kol; i++) { titik.push(i / (kol - 1), j / (bar - 1), 0); const q = j * kol + i; if (i && j) urut.push(q - kol - 1, q - kol, q - 1, q - 1, q - kol, q); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('tanah', tanah); g.setAttribute('lapis', new THREE.InstancedBufferAttribute(new Float32Array(lapis.flat()), 3)); g.setIndex(urut); g.instanceCount = lapis.length;
  const warna = w => ({ value: new THREE.Color(w) }), mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...F, tD: U.tD, uX0: U.uX0, uWaktu: U.uWaktu, uPusat: { value: titikPusat }, uLampu, uLampuW, uAsap: warna(asap), uDebu: warna(K.debu), uUap: warna('#ffffff') }, side: THREE.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float tanah; attribute vec3 lapis; uniform float uX0, fWaktu, fAngin; varying vec2 vU, vL; varying float vX, vZ; varying vec3 vW; ${ARAH(berdiri)} ${CONDONG(skala)}
      void main() { vU = position.xy; vL = lapis.yz; vZ = lapis.x; float y = position.y * ${n4(T)} - .04;
        ${berdiri ? `vec2 h = hadap(); vX = (position.x - .5) * ${n4(L)}; vW = uPusat + vec3(h.x * vX + h.y * lapis.x, y, h.x * lapis.x - h.y * vX) * ${n4(skala)} + condong(y * ${n4(skala)});` : `vX = uX0 + position.x * ${n4(L)}; vW = vec3(vX, tanah + y, lapis.x);`}
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`, fragmentShader: TAMPIL(A, hemat ? 3 : 5, berdiri, skala, alas / skala) }));
  mesh.frustumCulled = false; mesh.renderOrder = 3; let x0 = berdiri ? 0 : 1e9, antre = [];

  return { mesh, pusat: titikPusat,
    /** Lampu terdekat yang mewarnai asap dan uapnya, misalnya apinya sendiri atau lampion di atas panci. Titik dunia; kuat 1 sampai 3; jarak (m) = di situ cahayanya tinggal setengah: bawaannya untuk api di dalam gas itu sendiri, lampu di luarnya diisi jaraknya ke gas */
    terangi,
    /** Meter dan m/dtk. dari, ke = [x, y] letaknya di bingkai lalu dan sekarang (supaya tidak putus-putus saat kencang), r = jari-jari, v = [vx, vy], dorong 0..1, lalu isinya 0..2.
     *  Berjalan: x, y ruang dunia. Berdiri: dihitung dari `pusat`, x mendatar di bidang gambar (jadi sumbernya sebaiknya bundar), y ke atas */
    sumber({ dari, ke = dari, r = .2, v = [0, 0], dorong = .5, asap = 0, debu = 0, uap = 0, api = 0 }) { if (antre.length < MAKS) antre.push([dari, ke, r, v, dorong, asap, debu, uap, api]); },
    /** Berjalan: x = pusat jendela, kotak = { x, y, a, l, t, vx, vy } badan benda yang menyibak udara (setengah ukuran l, t). Berdiri: cukup langkah(dt) */
    langkah(dt, x = 0, kotak) {
      const baru = berdiri ? 0 : Math.round((x + 2 - L / 2) / sel) * sel, geser = baru - x0; dt = Math.min(dt * cepat, 1 / 30); U.uWaktu.value += dt; if (Math.abs(geser) > 1e-4) { x0 = baru; for (let i = 0; i < kol * bar; i++) tanah.array[i] = tinggi(x0 + (i % kol) / (kol - 1) * L); tanah.needsUpdate = true; }
      const lama = renderer.getRenderTarget(), h = berdiri ? ([a, b]) => [a / skala + L / 2, b / skala] : ([a, b]) => [a - x0, b - tinggi(a)]; U.uX0.value = x0; U.uDt.value = dt; U.uGeser.value.set(Math.abs(geser) > L / 2 ? 9 : geser / L, 0); U.uN.value = antre.length;
      antre.forEach(([a, b, r, v, d, ...isi], i) => { U.sA.value[i].set(...h(a), ...h(b)); U.sB.value[i].set(r / skala, v[0] * cepat, v[1] * cepat, d); U.sC.value[i].set(...isi); }); antre = [];
      if (kotak) { U.uKotak.value.set(...h([kotak.x, kotak.y]), kotak.l, kotak.t); U.uKotakV.value.set(kotak.vx, kotak.vy, kotak.a, .8); } else U.uKotakV.value.w = 0;
      U.tV.value = V[0].texture; U.tD.value = D[0].texture; U.tP.value = P[0].texture; hitung('dorong', V[1]); tukar(V, U.tV); hitung('sebar', G);
      for (let i = 0; i < (hemat ? 8 : 14); i++) { hitung('tekan', P[1]); tukar(P, U.tP); if (!i) U.uGeser.value.set(0, 0); }
      hitung('rapat', V[1]); tukar(V, U.tV); U.uGeser.value.set(Math.abs(geser) > L / 2 ? 9 : geser / L, 0); hitung('isi', D[1]); tukar(D, U.tD); renderer.setRenderTarget(lama);
    } };
}
