// Api unggun lengkap: kayu dan bara dari Blender, lingkaran batu, lidah api dan asap dari gas.js, percik bara, pendar, dan lampu.
// Semuanya membaca satu angka yang sama, `kuat`, jadi besar kecilnya selalu bersamaan. Pola ini berlaku untuk api apa pun: satu sebab, banyak akibat.
import * as THREE from 'three';
import { acak, derau } from './bantu.js';
import { buatPendar } from './butir.js';
import { F } from './cahaya.js';
import { CONDONG, buatGas } from './gas.js';
import { buatBenda } from './model.js';
import { BATU, bahanBatu, letak, tanam } from './tanah.js';

const JINGGA = '#ff9a3c';
/** Percik bara: naik berputar dari pusatnya, ikut condong bersama asap, lalu padam. Letaknya dihitung dari waktu, jadi tidak ada keadaan yang disimpan. mulai, naik = tinggi awal dan jauh naiknya (m) */
export function buatPercik(jumlah, uKuat, { skala = 1, mulai = .6, naik = 3.6 } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: jumlah * 3 }, () => Math.random()), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...F, uKuat, uLayar: { value: 720 } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uKuat, uLayar, fWaktu, fAngin; varying float vT, vK; ${CONDONG(skala)}
      void main() { float laju = .2 + .22 * position.y, daur = fWaktu * laju + position.x, t = fract(daur); vec3 s = fract(position + floor(daur) * vec3(.618, .382, .786)); vT = t; vK = step(s.z, .35 + .5 * uKuat);
        float y = ${mulai.toFixed(2)} + (1.2 + ${naik.toFixed(2)} * s.y) * pow(t, .8), a = s.x * 40. + t * (3. + 5. * s.z), l = .1 + .2 * s.x + 1.1 * t * s.y; vec3 w = (modelMatrix * vec4(vec3(cos(a) * l, y, sin(a) * l) * ${skala.toFixed(3)}, 1.)).xyz + condong(y * ${skala.toFixed(3)}); vec4 v = viewMatrix * vec4(w, 1.);
        gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, (.022 + .032 * s.z) * ${skala.toFixed(3)} * (1. - .6 * t) * projectionMatrix[1][1] * uLayar * .5 / -v.z); }`,
    fragmentShader: `varying float vT, vK; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .42, .07), vec3(.95, .1, .012), smoothstep(.05, .7, vT)), vK * smoothstep(1., .35, r) * smoothstep(1., .72, vT));
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 4; m.onBeforeRender = p => { m.material.uniforms.uLayar.value = (p.getRenderTarget() || p.domElement).height; }; return m;
}

/** pusat = kaki api di dunia | skala: 1 = api unggun setinggi lutut dengan lidah api sekitar 1,5 m. Panggil perbarui(dt, waktu) tiap bingkai */
export async function buatApi(adegan, renderer, K, { hemat = false, pusat = [0, 0, 0], skala = 1 } = {}) {
  const [x, y, z] = pusat, akar = new THREE.Group(), uKuat = { value: 1 }, r = acak(3), getar = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1, gas = buatGas(renderer, { K, hemat, pusat, skala, alas: .9 * skala, asap: '#b9afbb' }), pendar = buatPendar(JINGGA, 4.4 * skala), lampu = new THREE.PointLight(JINGGA, 1, 16 * skala, 2), kayu = await buatBenda('api-unggun');
  akar.position.set(x, y, z); kayu.scale.setScalar(skala); pendar.position.y = skala; akar.add(kayu, buatPercik(hemat ? 28 : 64, uKuat, { skala }), pendar, lampu); adegan.add(akar, gas.mesh);
  tanam(akar, BATU, bahanBatu(K, { kunci: 'api', tutup: 0, akhir: `diffuseColor.rgb *= mix(vec3(.34, .3, .33), vec3(1.), smoothstep(.72, 1.08, length(vO.xz - vec2(${x.toFixed(2)}, ${z.toFixed(2)})) / ${skala.toFixed(3)} + (b.g - .5) * .3));` }),   // sisi dalamnya berjelaga
    Array.from({ length: 11 }, (_, i) => { const a = (i + r() * .25) / 11 * Math.PI * 2, d = (1.03 + r() * .06) * skala, s = (.3 + r() * .07) * skala, w = .9 + r() * .2; return [letak(Math.cos(a) * d, .03 * skala, Math.sin(a) * d, (r() - .5) * .5, r() * 6.28, (r() - .5) * .5, s, s * .95, s), w, w, w]; }));
  return { akar, kayu, gas, lampu, kuat: uKuat, perbarui(dt, waktu) {
    const k = uKuat.value = 1 + ((derau(waktu * 1.7, 1, 3) - .5) * .5 + (derau(waktu * 8, 4, 8) - .5) * .4) * getar, m = skala, v = Math.sqrt(skala);   // bernapas pelan + berkedip cepat
    gas.sumber({ dari: [-.24 * m, .42 * m], ke: [.24 * m, .42 * m], r: .3 * m, v: [0, (3.5 + .8 * k) * v], dorong: .45, api: k }); gas.sumber({ dari: [0, 1.75 * m], r: .32 * m, v: [0, 2 * v], dorong: .12, asap: .55 });
    gas.terangi(x, y + 1.1 * m, z, '#ff7426', 1.7 * k); gas.langkah(dt); lampu.intensity = 36 * k * m * m; lampu.position.set((derau(waktu * 3, 7, 5) - .5) * .3 * getar * m, 1.3 * m, 0); pendar.material.opacity = .24 * k;
  } };
}
