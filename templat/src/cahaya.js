// Gaya cahaya untuk SEMUA benda, supaya apa pun yang dibuat tampak satu film: dua nada cat yang lembut, sapuan kuas tipis, tepi menyala ke arah matahari, dan udara hangat yang menebal menurut jarak.
// F = angka bersama. Konsep hanya mengganti isinya lewat pasangCahaya(); bahan yang sudah jadi ikut berubah.
import * as THREE from 'three';
import { TEKSTUR, buatRiak } from './tekstur.js';

const warna = () => ({ value: new THREE.Color() }), arah = () => ({ value: new THREE.Vector3(0, 1, 0) });
export const F = { fArah: arah(), fPiring: arah(), fSurya: warna(), fTeduh: warna(), fPantul: warna(), fKabut: warna(), fKabutM: warna(), fJarak: { value: new THREE.Vector2(40, 160) }, fWaktu: { value: 0 }, fAngin: { value: .7 }, fLewat: { value: new THREE.Vector3(1e6, 0, 0) }, fRiak: { value: 0 }, tRiak: { value: null }, ...Object.fromEntries(Object.entries(TEKSTUR).map(([k, value]) => [k, { value }])) };   // fLewat = x, z, laju benda yang lewat (menyibak rumput)

// Potongan shader yang dipakai semua modul: udara() memberi kabut pada warna c di titik dunia w
export const UDARA = `
uniform vec3 fArah, fPiring, fSurya, fTeduh, fPantul, fKabut, fKabutM; uniform vec2 fJarak; uniform float fWaktu; uniform sampler2D tGores, tDerau, tDaun;
vec3 udara(vec3 c, vec3 w) {
  vec3 v = w - cameraPosition; float d = length(v), h = 1. - exp(-pow(max(0., d - fJarak.x) / fJarak.y, 1.3)); v /= d;
  h *= 1. - .45 * smoothstep(3., 46., v.y * d);                                              // menipis ke atas: puncak bukit muncul dari kabut
  return mix(c, mix(fKabut, fKabutM, .75 * pow(max(dot(v, fPiring), 0.), 7.)), h);           // menghangat ke arah matahari
}`;
const TIGA_ARAH = `
vec3 tiga(sampler2D t, vec3 p, vec3 n) { vec3 b = pow(abs(n), vec3(5.)); b /= b.x + b.y + b.z; return texture2D(t, p.zy).rgb * b.x + texture2D(t, p.xz).rgb * b.y + texture2D(t, p.xy).rgb * b.z; }`;   // tekstur dari tiga arah memakai posisi dunia: tidak melar di tebing dan tidak perlu UV

// Jaring cahaya di bawah air (kolom `riak` di konsep; tanpa kolom itu shadernya sama seperti sebelumnya). Yang diubah hanya sinar mataharinya, jadi tempat yang terbayang tetap teduh dan muka yang membelakangi matahari tidak ikut bergaris
const RIAK = () => F.fRiak.value ? `
uniform float fRiak; uniform sampler2D tRiak;
float riak(vec3 w) { vec2 q = (w.xz - fArah.xz / max(fArah.y, .3) * w.y) * .27; float t = fWaktu * .026; return min(texture2D(tRiak, q + vec2(t, .6 * t)).r, texture2D(tRiak, mat2(.8, .6, -.6, .8) * q * 1.27 - vec2(.7 * t, -t)).r); }` : '';
const SINAR = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n\t\tdirectLight.color *= mix(1., .68 + 2.3 * riak(vO), fRiak * smoothstep(40., 9., length(vViewPosition)));'), riakkan = f => F.fRiak.value ? f.replace('#include <lights_fragment_begin>', () => SINAR) : f;

// Menambah potongan shader ke bahan apa pun tanpa menghapus potongan sebelumnya
export function tambal(m, kunci, ubah) {
  const dulu = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { dulu.call(m, s, r); ubah(s); }; m.customProgramCacheKey = () => k + '|' + kunci; return m;
}
const sisip = (t, tanda, isi, sesudah = true) => t.replace(tanda, () => sesudah ? tanda + '\n' + isi : isi + '\n' + tanda);
const TITIK_DUNIA = `{ vec4 w = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
  #endif
  vO = (modelMatrix * w).xyz; vNO = inverseTransformDirection(transformedNormal, viewMatrix); }`;
const TEPI = `{ vec3 vv = normalize(vViewPosition), nd = inverseTransformDirection(normal, viewMatrix), kd = normalize(vO - cameraPosition);
  float tp = pow(1. - max(dot(normal, vv), 0.), 3.) * smoothstep(-.1, .8, dot(nd, fPiring) + .3), tb = pow(max(dot(kd, fPiring), 0.), 3.);
  gl_FragColor.rgb += fSurya * (tp * uTepi * (.16 + diffuseColor.rgb) + tb * uTembus * diffuseColor.rgb * .3); gl_FragColor.rgb = udara(gl_FragColor.rgb, vO); }`;

/** Bahan utama. Pilihan:
 *  kunci   nama unik bila `warna` atau `pars` diisi (bahan dengan kunci sama memakai program yang sama)
 *  warna   GLSL yang mengubah diffuseColor.rgb. Tersedia: vO (titik dunia), vNO (arah permukaan dunia), gG (goresan -1..1), tiga(), tDerau, tDaun. Untuk relief isi hT (tinggi, meter) atau gN (kemiringan dunia, lebih halus)
 *  gores   kuat sapuan kuas | tepi = kuat cahaya tepi | tembus = daun menyala saat dilihat ke arah matahari | relief = pengali hT
 *  goyang  true = titik digoyang angin menurut atribut `lentur` (x = seberapa jauh, y = 1 bila dedaunan; terbaca di `warna` sebagai vDaun) */
export function film({ kunci = '', warna = '', pars = '', gores = .075, tepi = .5, tembus = 0, relief = 0, goyang = false, u = {}, ...bahan } = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, ...bahan }), U = { ...F, uTepi: { value: tepi }, uTembus: { value: tembus }, uGores: { value: gores }, ...u };
  return tambal(m, `film${kunci}${goyang ? 'g' : ''}${relief ? 'r' : ''}`, s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = sisip(sisip(s.vertexShader, '#include <common>', `varying vec3 vO, vNO; ${goyang ? 'attribute vec2 lentur; varying float vDaun; uniform float fWaktu, fAngin; uniform vec3 fLewat;' : ''}`), '#include <project_vertex>', TITIK_DUNIA);
    if (goyang) s.vertexShader = sisip(s.vertexShader, '#include <begin_vertex>', `vDaun = lentur.y; { mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = mm * instanceMatrix;
      #endif
      vec3 a = mm[3].xyz; float f = a.x * .45 + a.z * .7, d = a.x - fLewat.x;                                       // tiap tanaman bergoyang dengan awalan beda
      vec3 g = vec3(-fAngin * (.4 + .6 * sin(fWaktu * 1.6 + f) + .28 * sin(fWaktu * 4.3 + f * 2.1 + position.y * 2.)), 0., .3 * fAngin * sin(fWaktu * 1.2 + f + position.x));
      g.x += clamp(fLewat.z * .12, -1.5, 1.5) * exp(-d * d * .1 - (a.z - fLewat.y) * (a.z - fLewat.y) * .035);       // rebah saat ada yang lewat
      transformed += transpose(mat3(mm)) * g * lentur.x / length(mm[1].xyz); }`);
    let t = sisip(s.fragmentShader, '#include <common>', `varying vec3 vO, vNO; uniform float uTepi, uTembus, uGores; ${goyang ? 'varying float vDaun;' : ''} float gG = 0., hT = 0.; vec3 gN = vec3(0.);${UDARA}${RIAK()}${TIGA_ARAH}\n${pars}`);
    // dua nada yang lembut: sisi terang rata, peralihannya sempit dan hangat, sisi teduh diisi warna langit
    t = t.replace('#include <gradientmap_pars_fragment>', `vec3 getGradientIrradiance(vec3 n, vec3 l) { float t = dot(n, l) * .5 + .5 + gG * uGores, k = smoothstep(.36, .92, t); return k * mix(vec3(1.12, .9, .74), vec3(1.), smoothstep(.1, .75, k)); }`);
    t = sisip(t, '#include <color_fragment>', `gG = (texture2D(tGores, mat2(.82, .57, -.57, .82) * (abs(vNO.y) > max(abs(vNO.x), abs(vNO.z)) ? vO.xz : abs(vNO.x) > abs(vNO.z) ? vO.zy : vO.xy) * .3).r - .5) * 4.; { ${warna} } diffuseColor.rgb *= 1. + gG * uGores;`);
    if (relief) t = sisip(t, '#include <normal_fragment_maps>', `{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1), hh = hT * float(${relief.toFixed(2)}); vec3 g = sign(dt) * (dFdx(hh) * r1 + dFdy(hh) * r2); normal = normalize(abs(dt) * normal - g); normal = normalize(normal - mat3(viewMatrix) * (gN - vNO * dot(gN, vNO))); }`);
    s.fragmentShader = riakkan(sisip(t, '#include <opaque_fragment>', TEPI));
  });
}
// Bayangan lembut three.js mengambil 5 contoh yang diputar acak di tiap piksel, jadi tepinya berbintik. Di sini 5 contoh terluar dulu; hanya di tepi bayangan (hasilnya tidak bulat) ditambah 8 lagi. HP tetap memakai cara bawaan
const CONTOH = 'shadow += textureLod(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 13, phi) * radius, shadowCoord.z), 0.);';
const halus = t => t.replace(/shadow = \(\s*texture\( shadowMap[^;]*;/, `shadow = 0.; for (int i = 12; i > 7; i --) ${CONTOH}\n\t\t\t\tif (shadow > .01 && shadow < 4.99) { for (int i = 7; i >= 0; i --) ${CONTOH} shadow /= 13.; } else shadow *= .2;`);

/** Bahan three.js biasa (hasil panggangan Blender, tokoh) ikut memakai cahaya tepi dan kabut yang sama. */
export function sinema(m, { tepi = .3 } = {}) {
  if (m.userData.sinema) return m; m.userData.sinema = true;
  return tambal(m, 'sinema', s => {
    Object.assign(s.uniforms, F, { uTepi: { value: tepi }, uTembus: { value: 0 } });
    s.vertexShader = sisip(sisip(s.vertexShader, '#include <common>', 'varying vec3 vO, vNO;'), '#include <project_vertex>', TITIK_DUNIA);
    s.fragmentShader = riakkan(sisip(sisip(s.fragmentShader, '#include <common>', `varying vec3 vO, vNO; uniform float uTepi, uTembus;${UDARA}${RIAK()}`), '#include <opaque_fragment>', TEPI));
  });
}

export function pasangCahaya(adegan, K, hemat = false) {
  if (!hemat) THREE.ShaderChunk.shadowmap_pars_fragment = halus(THREE.ShaderChunk.shadowmap_pars_fragment);
  const V = ([x, y, z]) => new THREE.Vector3(x, y, z).normalize(); F.fArah.value.copy(V(K.dari)); F.fPiring.value.copy(V(K.matahari)); F.fAngin.value = K.angin;
  F.fSurya.value.set(K.cahaya[0]).multiplyScalar(K.cahaya[1] / Math.PI); F.fTeduh.value.set(K.teduh[0]).multiplyScalar(K.teduh[1] / Math.PI); F.fPantul.value.set(K.pantul); F.fKabut.value.set(K.kabut[0]); F.fKabutM.value.set(K.kabut[1]); F.fJarak.value.set(K.kabut[2], K.kabut[3]); if (K.riak) { F.fRiak.value = K.riak; F.tRiak.value ||= buatRiak(); }
  const surya = new THREE.DirectionalLight(...K.cahaya), isi = new THREE.HemisphereLight(K.teduh[0], K.pantul, K.teduh[1]), L = hemat ? 17 : 26, T = hemat ? 13 : 18;
  surya.castShadow = true; surya.shadow.mapSize.setScalar(hemat ? 1024 : 2048); Object.assign(surya.shadow.camera, { left: -L, right: L, top: T, bottom: -T, near: 1, far: 110 }); surya.shadow.normalBias = .045; surya.shadow.bias = -.0004; surya.shadow.radius = 2.4; adegan.add(surya, surya.target, isi);
  return { surya, isi, ikuti(x, y, z = -3) { surya.target.position.set(x, y, z); surya.position.copy(surya.target.position).addScaledVector(F.fArah.value, 55); } };   // bayangan tajam hanya di sekitar benda utama
}
