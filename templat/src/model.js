// Memuat hasil panggangan Blender (dibuat model/bangun.py, dipadatkan model/kemas.mjs) dan memasang bahannya. Benda diam cukup memakai buatBenda(); kendaraan dirakit di mobil.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sinema } from './cahaya.js';

// GLB dari panggangan TIDAK bisa dipakai apa adanya: warna titiknya (COLOR_0) adalah topeng cat, bukan warna.
//   topeng merah = cat utama, hijau = cat kedua, biru = aksen; 1,1,1 = lampu; 1,1,0 = bara. Cat dipanggang kelabu netral .8 supaya bisa diwarnai di sini.
//   saluran biru tekstur orm: 0 = cat, .5 = bahan biasa, 1 = logam. Perbatasannya digelapkan tipis (fwidth): nilai tengahnya terbaca sebagai bahan terang, jadi baut di atas cat akan bercincin putih
function bahanPanggang(m, cat) {
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 8;   // tulisan dan garis tetap utuh saat bendanya kecil atau miring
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
export const ASAL = import.meta.env?.BASE_URL ?? './';   // folder public. Tanpa vite: relatif terhadap halamannya
const kaca = new THREE.MeshStandardMaterial({ color: '#cfeaf2', transparent: true, opacity: .15, roughness: .05, metalness: .1, depthWrite: false });
/** Isi public/<folder>/<id>.glb sebagai { nama kelompok: mesh }, atau null bila berkasnya belum ada. cat = [utama, kedua, aksen] (THREE.Color); kosong = warna aslinya */
export async function muatPanggang(id, cat, folder = 'benda') {
  const alamat = `${ASAL}${folder}/${id}.glb`, r = await fetch(alamat, { method: 'HEAD' }); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) return null;   // server vite menjawab index.html untuk berkas yang tidak ada
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(alamat), grup = {}, bahan = new Map();
  cat ||= (scene.userData.cat || ['#fff', '#fff', '#fff']).map(c => new THREE.Color(c)); scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry; if (g.attributes.color) { g.setAttribute('topeng', g.attributes.color); g.deleteAttribute('color'); if (!bahan.has(o.material)) bahan.set(o.material, bahanPanggang(o.material, cat)); } else o.material = kaca; o.castShadow = o.receiveShadow = o.material !== kaca; grup[o.name] = o; });
  return grup;
}
/** Benda diam atau hiasan dari model/benda/<id>.py. cat = [utama, kedua, aksen] mengganti warna muka yang dicat; kosongkan untuk warna aslinya */
export async function buatBenda(id, cat) { const S = await muatPanggang(id, cat?.map(c => new THREE.Color(c))); if (!S) throw Error(`public/benda/${id}.glb belum ada`); const g = new THREE.Group(); g.add(...Object.values(S)); return g; }
