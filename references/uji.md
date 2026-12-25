# Memotret, menguji, dan menjaga tetap ringan

Uji yang lulus tidak membuktikan tampilannya benar. **Setiap perubahan tampilan berakhir dengan gambar yang sungguh dilihat.**

## Potret

Jalankan `npm run dev` di latar belakang, lalu di folder panggungnya:

```bash
node alat/potret.mjs keliling 0 --benda lentera --konsep malam   # benda diam dari depan; 90 kanan, 180 belakang
node alat/potret.mjs keliling 40 --naik 35 --jarak 6             # dari atas, lebih dekat
node alat/potret.mjs jalan 4 --konsep gurun                      # digas empat detik: debu, asap, suspensi, rumput rebah
node alat/potret.mjs jalan 6 --jet                               # dengan semburan
node alat/potret.mjs dekat 35                                    # kendaraan dari dekat; 0 samping, 90 depan, -145 serong belakang
node alat/potret.mjs benda lentera 20                            # benda dari kolom `benda` di tepi jalan
node alat/potret.mjs keliling 0 --hp                             # 812 x 375 layar sentuh; --hp-tegak untuk 375 x 812
node alat/potret.mjs ukur --ukuran 1920x1080                     # waktu menggambar, panggilan, segitiga
```

Hasilnya di `potret/`, tiap foto 4 sampai 7 detik. Galat di konsol dicetak dan membuat perintahnya gagal. Semua pilihan lain (`--ke`, `--nama`, `--polos`, `--rapat`, `--benih`, `--port`, `--url`) dijelaskan di baris teratas `alat/potret.mjs`.

**Yang dipotret untuk satu konsep baru:**

| Benda diam (`keliling`) | Benda berjalan (`jalan`) |
|---|---|
| depan | layar awal |
| tiga sisi lain: 90, 180, 270 | digas 4 detik |
| dari atas: `--naik 35` | benda utama dari dekat |
| dari dekat: `--jarak 5` | serong belakang |
| HP | HP |

Yang dilihat di tiap foto: sepuluh pertanyaan di [gaya.md](gaya.md). Foto berdampingan dalam satu lembar: `python alat/lembar.py potret/lembar.jpg 2 potret/a.jpg potret/b.jpg`.

**Keadaan khusus** dipotret dengan resep `js`. `G` = isi panggungnya; nilai `return` dicetak. Kode panjang disimpan dulu di berkas supaya tanda kutipnya tidak bertabrakan:

```bash
node alat/potret.mjs js "$(cat coba.txt)" --benda kosong --konsep malam --nama coba
```

```js
// coba.txt: api kecil di tanah kosong, sesudah lima detik
const { buatApi } = await import('/src/api.js'), a = await buatApi(G.adegan, G.renderer, G.K, { pusat: [1, 0, 0], skala: .4 });
G.renderer.setAnimationLoop(null); for (let i = 0; i < 300; i++) { G.perbarui(1 / 60); a.perbarui(1 / 60, i / 60); }
G.lihat(20, 12, 6); G.renderer.render(G.adegan, G.kamera);
```

- Kedua panggung: `G.maju(detik)`, `G.perbarui(dt)`, `G.adegan kamera renderer THREE K F`. `maju` menjalankan waktu langkah demi langkah, jadi letak dan geraknya sama walau komputernya sedang sibuk. Api, asap, dan butiran tetap acak, jadi dua foto tidak pernah sama persis.
- Keliling: `G.lihat(derajat, naik, jarak)`, `G.lapang kendali nyala cermin lampu`.
- Berjalan: `G.maju(detik, { gas, rem, jet })`, `G.sim mobil medan efek hiasan`.

## Port dan server yang tertinggal

`npm run dev` memakai port 5173 dan berhenti bila sudah terpakai; port lain: `npm run dev -- --port 5180`, lalu `--port 5180` juga pada `potret.mjs`. Sebelum memilih port, lihat dulu siapa yang memakainya. Dua program bisa mendengarkan di nomor yang sama pada alamat berbeda (`127.0.0.1` dan `::1`), dan yang terbuka di browser bisa jadi milik proyek lain.

```powershell
Get-NetTCPConnection -LocalPort 5173 -State Listen | Select-Object LocalAddress, OwningProcess, @{ n = 'Perintah'; e = { (Get-CimInstance Win32_Process -Filter "ProcessId=$($_.OwningProcess)").CommandLine } } | Format-List
```

Di Windows vite sering tetap hidup sesudah terminalnya ditutup. Matikan hanya yang perintahnya menunjuk ke proyek ini: `Stop-Process -Id <nomor>`.

## Uji

`npm test` (beberapa detik, tanpa browser): kendaraan tidak meledak, turun wajar saat diam, akselerasi dan rem masuk akal, bangun sesudah terguling, dan suaranya tidak sunyi atau pecah. `npm run build` harus lulus sebelum dikirim ke siapa pun.

## Laju

- `ukur` menggambar 60 bingkai dan menunggu kartu grafisnya selesai. `tengah` = bingkai biasa, `terlambat` = yang lebih lambat dari 9 di antara 10, dalam milidetik. Di bawah 16 berarti 60 gambar per detik.
- Ukur di komputer yang tidak sedang memanggang Blender. Sebut perangkat yang diukur; yang tidak diukur dikatakan belum diukur.
- Komputer yang sibuk bisa menggandakan angkanya. Ukur panggungmu dan satu konsep contoh bergantian, tiga kali, lalu bandingkan yang terkecil. Jumlah panggilan dan segitiganya tidak terpengaruh.
- Sebagai patokan, keenam konsep contoh di kedua panggung: 65 sampai 140 panggilan dan 0,6 sampai 1,3 juta segitiga di komputer, termasuk bayangan, gas, dan cermin genangan. Jangan jauh melewati itu.
- Bila berat, matikan satu per satu lewat konsol untuk mencari penyebabnya: gasnya (`G.nyala.gas.mesh.visible = false`, di panggung berjalan `G.efek.gas.mesh.visible = false`), lalu `G.renderer.shadowMap.enabled = false`, lalu kecilkan jendelanya. Bila mengecilkan jendela langsung menolong, piksel yang mahal, bukan segitiga.
- Yang paling mahal biasanya kerapatan piksel. Batasi 2 di komputer, 1,5 di HP.

## Memakai hasilnya di proyek lain

Panggung ini alat untuk membentuk dan menilai, bukan kerangka yang harus dipakai. Dari folder panggungnya:

```bash
node alat/ambil.mjs                                                        # daftar modul dan benda yang bisa diambil
node alat/ambil.mjs ../webku/src/studio ../webku/public langit lapang api lentera
```

Folder pertama untuk kode, folder kedua untuk model. Semua yang dibutuhkan modul itu ikut disalin, dan berkas yang sudah ada tidak pernah ditimpa. Lalu di proyeknya (butuh `three` ~0.188.0):

```js
import * as THREE from 'three';
import { KONSEP } from './studio/konsep.js';
import { F, pasangCahaya } from './studio/cahaya.js';
import { pasangLangit } from './studio/langit.js';
import { buatLapang } from './studio/lapang.js';
import { buatApi } from './studio/api.js';
import { buatBenda } from './studio/model.js';

const K = KONSEP.malam; renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true;
const cahaya = pasangCahaya(adegan, K), langit = pasangLangit(adegan, renderer, K, false, { keliling: true }), lapang = buatLapang(adegan, K, { gosong: 1 }), api = await buatApi(adegan, renderer, K);
cahaya.ikuti(0, 0, 0);
const lentera = await buatBenda('lentera'); lentera.position.set(-2.4, 0, -1.6); adegan.add(lentera);

let lama = 0, waktu = 0;
renderer.setAnimationLoop(t => { const dt = Math.min(.05, (t - lama) / 1000); lama = t; waktu += dt;
  F.fWaktu.value = waktu; langit.ikuti(kamera, waktu); lapang.ikuti(kamera); api.perbarui(dt, waktu); renderer.render(adegan, kamera); });
```

- **Tiap bingkai**: `F.fWaktu.value = waktu` (tanpa itu rumput, awan, dan percik diam), `langit.ikuti`, `lapang.ikuti` atau `medan.ikuti`, dan `perbarui` tiap efek.
- **Bidang jauh kamera** paling sedikit 1400: awannya hampir satu kilometer jauhnya.
- **Pemetaan nadanya** harus `NeutralToneMapping`, kalau tidak warnanya bergeser. Kerapatan piksel dibatasi 2.
- **Benda three.js yang sudah ada**: ganti bahannya dengan `film({ color: '#b9713a', vertexColors: false })` dari `cahaya.js`; goresan dan dua nadanya datang dari situ. Untuk model yang teksturnya sudah jadi, bungkus bahannya dengan `sinema(bahan)`: hanya kabut dan cahaya tepi yang ditambahkan. Lampu lama proyeknya dibuang; matahari dan langitnya sudah dari `pasangCahaya`.
- **Benda yang bergerak sendiri** (`peti`): `import { TANAH, buat } from './studio/peti.js'`, lalu `const lapang = buatLapang(adegan, K, TANAH), peti = await buat(adegan, K, { lapang })`, dan `peti.perbarui(dt, waktu)` tiap bingkai.
- **Satu benda saja, tanpa dunianya**: `pasangLangit(...).grup.visible = false`. Langitnya tidak tampak, pantulannya tetap ada di logam.
- **Halaman statis tanpa vite** juga bisa: folder kedua adalah folder halamannya, dan `three` diarahkan lewat peta impor.

```html
<script type="importmap">{ "imports": { "three": "./node_modules/three/build/three.module.js", "three/addons/": "./node_modules/three/examples/jsm/" } }</script>
```

Memotret halaman itu, dari folder panggungnya: `node alat/potret.mjs layar --url "http://localhost:3000/" --tunggu 7`. Alat potret yang sama bekerja pada halaman apa pun, tanpa mengubah kode halamannya.

## Jebakan yang sudah pernah terjadi

| Gejala | Sebab dan obat |
|---|---|
| Vite menunjuk salah tulis di baris 1, padahal baris 1 benar | `node --check src/<berkas>.js` menunjukkan baris sebenarnya |
| Halaman kosong, konsol tidak berkata apa-apa | `// catatan` di tengah satu baris kode menelan sisa barisnya |
| Shader gagal di satu konsep saja | Angka negatif disisipkan sesudah tanda kurang. Bungkus dengan kurung |
| Corak berkotak 2 x 2 piksel | Relief dihitung dari `dFdx` atas corak yang halus. Simpan kemiringannya di tekstur |
| Layar tersendat saat lampu dinyalakan | Lampu disembunyikan, bukan diredupkan ke 0 |
| Foto berbeda tiap kali | Waktu berjalan sendiri. Pakai `G.maju` |
| Model lama masih tampil | `kemas.mjs` belum dijalankan, atau halaman belum dimuat ulang |
| Benda tampak melayang di dekat lampu | Tidak ada bayangan sentuh: `buatSentuh` di `src/butir.js` |
| Gambar terlalu gelap di foto Blender tetapi benar di halaman | Studio foto dan halaman memang berbeda cahayanya. Nilai bentuknya di studio, warnanya di halaman |
| Halaman yang terbuka bukan milik proyek ini | Port-nya dipakai program lain. Lihat bagian port di atas |
