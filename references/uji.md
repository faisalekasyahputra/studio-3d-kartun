# Memotret, menguji, dan menjaga tetap ringan

Uji yang lulus tidak membuktikan tampilannya benar. **Setiap perubahan tampilan berakhir dengan gambar yang sungguh dilihat.**

## Potret

Jalankan `npm run dev` di latar belakang, lalu:

```bash
node alat/potret.mjs layar                                  # layar awal
node alat/potret.mjs jalan 4                                # empat detik digas: debu, asap, suspensi, rumput rebah
node alat/potret.mjs jalan 6 --jet                          # dengan semburan
node alat/potret.mjs dekat 35                               # kendaraan dari dekat; 0 samping, 90 depan, -145 serong belakang
node alat/potret.mjs benda lentera 20                       # benda dari kolom `benda`
node alat/potret.mjs layar --hp                             # 812 x 375 layar sentuh; --hp-tegak untuk 375 x 812
node alat/potret.mjs jalan 4 --url "http://localhost:5173/?konsep=malam" --nama malam
```

Hasilnya di `potret/`. Konsol yang berisi galat dicetak dan membuat perintahnya gagal.

- `G.maju(detik, { gas, rem, jet })` menjalankan waktu langkah demi langkah, jadi hasil foto sama walau komputernya sedang sibuk.
- Memotret keadaan khusus: `node alat/potret.mjs js "G.maju(2, {}); G.kamera.position.set(9, 4, 13); G.kamera.lookAt(7, 1, -3); G.renderer.render(G.adegan, G.kamera)"`. `G` berisi `sim mobil medan efek hiasan adegan kamera renderer K F THREE`.
- Mencoba efek tanpa mengubah berkas: bungkus `G.efek.gas.langkah`, panggil `sumber` di dalamnya, lalu `G.maju`.
- Membandingkan beberapa foto dalam satu lembar: `python alat/lembar.py potret/lembar.jpg 2 potret/a.jpg potret/b.jpg`.

**Yang dilihat di tiap foto:** sepuluh pertanyaan di [gaya.md](gaya.md). Untuk konsep baru potret paling sedikit lima: layar awal, digas, benda utama dari dekat, belakang, dan HP.

## Uji

`npm test` (beberapa detik, tanpa browser): kendaraan tidak meledak, turun wajar saat diam, akselerasi dan rem masuk akal, bangun sesudah terguling, dan suaranya tidak sunyi atau pecah. `npm run build` harus lulus sebelum dikirim ke siapa pun.

## Laju

- Ukur di komputer yang tidak sedang memanggang Blender, dan sesudah semua shader jadi (lima detik pertama selalu tersendat).
- Sasaran: 60 gambar per detik di laptop biasa, 30 di HP. Sebut perangkat yang diukur; yang tidak diukur dikatakan belum diukur.
- `G.renderer.info.render` memberi jumlah gambar dan segitiga. Empat konsep contoh: 84 sampai 99 panggilan, 0,7 sampai 1,25 juta segitiga termasuk bayangan. Jangan jauh melewati itu.
- Bila berat, matikan satu per satu lewat konsol untuk mencari penyebabnya: `G.efek.gas.mesh.visible = false`, `G.renderer.shadowMap.enabled = false`, atau kecilkan layarnya (bila laju langsung naik, piksel yang mahal, bukan segitiga).
- Yang paling mahal biasanya kerapatan piksel. Batasi 2 di komputer, 1,5 di HP.

## Memakai hasilnya di proyek lain

Panggung ini alat untuk melihat, bukan kerangka yang harus dipakai. Yang dipindahkan:

- Satu benda saja: `public/benda/<id>.glb` dan `src/` berisi `model.js cahaya.js langit.js tekstur.js bantu.js konsep.js kendaraan.js`. Kodenya di bawah.
- Dunianya: tambah `jalan.js`, `medan.js`, `tanaman.js`.
- Efeknya: `gas.js` dan `air.js` berdiri sendiri; `efek.js` contoh menyambungkannya.
- Proyek yang sudah punya cahaya sendiri: pakai `sinema(bahan)` pada bahannya dan isi `F` sekali. Pemetaan nadanya harus `NeutralToneMapping`, kalau tidak warnanya bergeser.

```js
const K = KONSEP.padang, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true;
const adegan = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(30, lebar / tinggi, .1, 1500);
pasangCahaya(adegan, K).ikuti(0, 0); pasangLangit(adegan, renderer, K).grup.visible = false;   // langitnya tidak tampak, pantulannya tetap ada di logam
adegan.add(await buatBenda('lentera'));
```

## Jebakan yang sudah pernah terjadi

| Gejala | Sebab dan obat |
|---|---|
| Halaman kosong, konsol tidak berkata apa-apa | `// catatan` di tengah satu baris kode menelan sisa barisnya |
| Shader gagal di satu konsep saja | Angka negatif disisipkan sesudah tanda kurang. Bungkus dengan kurung |
| Corak berkotak 2 x 2 piksel | Relief dihitung dari `dFdx` atas corak yang halus. Simpan kemiringannya di tekstur |
| Layar tersendat saat lampu dinyalakan | Lampu disembunyikan, bukan diredupkan |
| Foto berbeda tiap kali | Waktu berjalan sendiri. Pakai `G.maju` |
| Model lama masih tampil | `kemas.mjs` belum dijalankan, atau halaman belum dimuat ulang |
| Gambar terlalu gelap di foto Blender tetapi benar di halaman | Studio foto dan halaman memang berbeda cahayanya. Nilai bentuknya di studio, warnanya di halaman |
