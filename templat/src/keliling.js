// Panggung keliling: satu benda diam di tengah tanah lapang, dan kameranya boleh mengitarinya dari segala arah. Untuk api unggun, tokoh, produk, bangunan, atau makanan di dalam satu konsep. Untuk benda yang bergerak, lihat main.js.
//   ?konsep=<baris di konsep.js>   ?benda=api | kosong | <id di public/benda>   ?hemat=1 memaksa versi HP
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { K, adegan, benih, hemat, jalankan, kamera, renderer, tanya, ukurLayar } from './panggung.js';
import { F, pasangCahaya } from './cahaya.js';
import { pasangLangit } from './langit.js';
import { buatLapang } from './lapang.js';
import { buatApi } from './api.js';
import { buatCermin, tanahBasah } from './basah.js';
import { buatButiran, buatSentuh, pasangNyala } from './butir.js';
import { buatBerkas } from './laut.js';
import { buatBenda } from './model.js';
import { bahanTanaman, tumbuhan } from './tanaman.js';
import { letak, tanam } from './tanah.js';

/** Benda utama yang bergerak sendiri: id → modulnya. Modulnya mengekspor buat(adegan, K, { hemat, lapang }), hasilnya { perbarui(dt, waktu) } yang dipanggil tiap bingkai; boleh juga mengekspor TANAH = pilihan untuk buatLapang */
const HIDUP = { 'peti-harta': () => import('./peti.js') };
const UTAMA = tanya.get('benda') || K.utama || 'api', api = UTAMA === 'api', modul = await HIDUP[UTAMA]?.(), TATA = K.tata || (api ? [['kayuDuduk', -2.46, .43, -80, .42], ['kayuDuduk', .65, -2.42, 165, .44], ['kayuDuduk', 2.1, 1.3, 58, .4]] : []);   // tanpa kolom `tata`: tiga batang kayu untuk duduk mengelilingi apinya
const cahaya = pasangCahaya(adegan, K, hemat), langit = pasangLangit(adegan, renderer, K, hemat, { keliling: true }), lapang = buatLapang(adegan, K, { hemat, benih, gosong: +api, terisi: (x, z) => TATA.some(([, a, b, , s]) => Math.hypot(x - a, z - b) < s * 2.2), ...(K.genang && tanahBasah(K)), ...modul?.TANAH });
cahaya.ikuti(0, 0, 0); buatButiran(adegan, K, hemat); if (K.berkas) buatBerkas(adegan, K); const cermin = K.genang && buatCermin(adegan, K, { jari: lapang.jari, hemat });

/* ---------- Benda utama di (0, 0), lalu benda di sekelilingnya ---------- */
const sentuh = [], alas = (B, x, z, putar, s = 1) => sentuh.push([x, z, putar, (B.max.x - B.min.x) * .62 * s, (B.max.z - B.min.z) * .66 * s]);   // noda gelap sedikit lebih lebar dari kakinya
let nyala = null, sumber = null;   // sumber = benda yang mengeluarkan cahayanya
if (api) { nyala = await buatApi(adegan, renderer, K, { hemat }); sumber = nyala.kayu; }
else if (modul) nyala = await modul.buat(adegan, K, { hemat, lapang });
else if (UTAMA !== 'kosong') { const [, , , sudut = 0, cat, lampu] = K.benda.find(b => b[0] === UTAMA) || [], o = sumber = await buatBenda(UTAMA, cat); o.rotation.y = THREE.MathUtils.degToRad(sudut); alas(new THREE.Box3().setFromObject(o.getObjectByName('bodi') || o), 0, 0, 0); if (lampu) pasangNyala(o, lampu); adegan.add(o); }   // warna dan lampunya dibaca dari baris yang sama di kolom `benda`
for (const nama of new Set(TATA.map(t => t[0]))) { const g = tumbuhan(nama, K, true); g.computeBoundingBox(); tanam(adegan, g, bahanTanaman, TATA.filter(t => t[0] === nama).map(([, x, z, putar, s]) => { alas(g.boundingBox, x, z, putar, s); return [letak(x, lapang.H(x, z) - .01, z, 0, THREE.MathUtils.degToRad(putar), 0, s), 1, 1, 1]; })); }
buatSentuh(adegan, lapang.H, sentuh, ...(K.sentuh || [])); const lampu = []; adegan.traverse(o => { if (o.isPointLight) lampu.push(o); });

/* ---------- Kamera: seret untuk mengitari, gulir atau cubit untuk mendekat, panah kiri dan kanan untuk papan tik ---------- */
const PUSAT = new THREE.Vector3(0, 1.15, 0), kendali = new OrbitControls(kamera, renderer.domElement); kendali.target.copy(PUSAT); Object.assign(kendali, { enableDamping: true, dampingFactor: .08, rotateSpeed: .6, enablePan: false, minDistance: 3.6, maxDistance: 14, minPolarAngle: .6, maxPolarAngle: 1.5 });
ukurLayar(() => { kamera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI / 12) * Math.max(1, 1 / kamera.aspect) ** .7)); });   // layar tegak: lensa lebih lebar supaya bendanya tetap utuh
/** derajat = keliling (0 = depan, 90 = kanan), naik = derajat di atas mendatar, jarak (m) */
const lihat = (derajat = 0, naik = 7, jarak = 9.5 * Math.max(1, 1 / kamera.aspect) ** .35) => { kamera.position.setFromSphericalCoords(jarak, Math.PI / 2 - THREE.MathUtils.degToRad(naik), THREE.MathUtils.degToRad(derajat)).add(PUSAT); kendali.update(); }; lihat();
const PUTAR = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }, TEGAK = new THREE.Vector3(0, 1, 0); let putar = 0; addEventListener('keydown', e => { if (PUTAR[e.code] && !(e.target instanceof HTMLAnchorElement)) putar = PUTAR[e.code]; }); for (const t of ['keyup', 'blur']) addEventListener(t, () => { putar = 0; });

let waktu = 0;
function perbarui(dt) {
  F.fWaktu.value = waktu += dt; if (putar) kamera.position.sub(PUSAT).applyAxisAngle(TEGAK, putar * dt * 1.4).add(PUSAT); kendali.update(dt);
  nyala?.perbarui(dt, waktu); cermin?.perbarui(lampu); langit.ikuti(kamera, waktu); lapang.ikuti(kamera);
}
// Bayangan dari lampu titik: enam gambar tiap lampu, terlalu mahal untuk tiap bingkai. Di sini bendanya diam, jadi cukup digambar sekali; sumber cahayanya sendiri tidak ikut, supaya ia tidak menggelapkan sekelilingnya
if (!hemat && lampu.length) {
  for (const l of lampu) { l.castShadow = true; Object.assign(l.shadow, { bias: -.004, normalBias: .03, radius: 3, autoUpdate: false, needsUpdate: true }); l.shadow.mapSize.setScalar(1024); l.shadow.camera.near = .2; }
  const S = []; sumber?.traverse(o => { if (o.isMesh && o.castShadow) S.push(o); }); perbarui(0); for (const o of S) o.castShadow = false; renderer.render(adegan, kamera); for (const o of S) o.castShadow = true;
}
jalankan(perbarui, { lihat, kendali, lapang, nyala, cermin, lampu });
