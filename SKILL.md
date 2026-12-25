---
name: studio-3d-kartun
description: Use when membuat benda, kendaraan, tokoh, alam, cahaya, atau efek 3D yang bahannya nyata tetapi bentuknya kartun, dengan Blender dan three.js, untuk web, game, video, atau adegan apa pun (stylized 3D, cartoon 3D, props, environment, smoke, campfire, steam, rain, water, dust, clouds, terrain). Juga saat pengguna berkata "buat 3D kartun", "3D seperti studio game", "realistis tapi tetap kartun", "jangan terlalu realistis", "buat alamnya", "buat efek asap", "tambahkan api unggun", "model Blender untuk web", "konsep baru dengan gaya yang sama", atau saat hasil 3D tampak plastik, datar, generik, kaku, atau seperti tempelan gambar.
---

# Studio 3D kartun

**Bentuknya dilebihkan, bahannya jujur, geraknya menuruti gaya fisika.**

Skill ini membawa satu gaya dan cara membuatnya: bentuk dari kode Blender, alam dan cahaya dari shader, asap dan air yang sungguh dihitung. Temanya bebas. Pasar malam, bawah laut, pabrik permen, atau stasiun luar angkasa harus tampak dibuat oleh tangan yang sama.

`SKILL` di bawah berarti folder tempat berkas ini berada.

## Mulai

```bash
node SKILL/alat/cek.mjs                                    # alat yang sudah dan belum ada, beserta tautan unduhnya
node SKILL/alat/mulai.mjs <folder baru> "Nama Proyek"      # menyalin panggung: enam konsep contoh, satu kendaraan, tiga benda, semua efek
cd <folder baru> && npm install && npm run dev             # npm run dev dijalankan di latar belakang
```

Alat yang belum ada: sebutkan ke pengguna beserta tautannya, dan pasang hanya bila mereka mengizinkan. Node.js cukup untuk alam, cahaya, dan efek; Blender dan Python untuk membuat benda baru.

**Pilih panggungnya.** Keduanya membaca konsep yang sama dari `src/konsep.js`:

| Benda utamanya | Panggung | Kameranya |
|---|---|---|
| Diam: api unggun, tokoh, produk, makanan, bangunan | `keliling.html?benda=<id>` | mengitari dari segala arah |
| Berjalan: kendaraan | `index.html` | dari samping, mengikuti |

**Cukup satu tempat?** Tulis baris konsepnya, lalu hapus baris contoh yang tidak dipakai di `src/konsep.js`; tombol pemilihnya hilang sendiri. Panggung yang tidak dipakai boleh ikut dihapus: halamannya, tautan `#lain` di halaman satunya, dan namanya di `vite.config.js`.

**Proyeknya sudah ada?** Tetap buat panggung di folder terpisah untuk membentuk dan menilai. Sesudah jadi, `alat/ambil.mjs` menyalin modul dan modelnya ke proyek itu tanpa menimpa apa pun: [uji.md](references/uji.md), "Memakai hasilnya di proyek lain".

**Sudah ada `KARTU-GAYA.md`?** Baca itu dulu; keputusan yang tercatat tidak ditanyakan lagi. Kartunya milik proyek, jadi disimpan di folder utama proyek pengguna, bukan di panggung yang nanti dibuang.

## Urutan kerja

Tiap langkah berakhir dengan **potret yang sungguh dilihat dan ditunjukkan ke pengguna**. Jangan maju sebelum "selesai bila" terpenuhi: kesalahan siluet yang lolos ke langkah 4 berarti mengulang tiga langkah.

| Langkah | Kerjakan | Selesai bila | Panduan |
|---|---|---|---|
| 1. Kartu gaya | Isi `KARTU-GAYA.md`: tempat, tiga kata, sumber cahaya, lima lapis, yang dilebihkan, efek dan sebabnya | Setiap barisnya terisi | [gaya.md](references/gaya.md) |
| 2. Suasana | Satu baris baru di `src/konsep.js`: langit, cahaya, kabut, tanah | Tempat dan waktunya ditebak benar dari satu potret kosong: `node alat/potret.mjs keliling 0 --benda kosong --konsep <nama>` | [cahaya.md](references/cahaya.md) |
| 3. Bentuk | Benda utama dari kode Blender, difoto di studio, belum dipanggang | Siluetnya dikenali dalam hitam, satu bagian jelas kebesaran | [geometri.md](references/geometri.md) |
| 4. Bahan | Panggang, padatkan, lihat di dunianya | Logam, karet, kayu, kain terbedakan | [geometri.md](references/geometri.md) |
| 5. Alam | Tanaman atau penggantinya, batu, kejauhan, air | Kelima lapisnya terisi | [alam.md](references/alam.md) |
| 6. Efek | Asap, api, debu, air, serpihan, masing-masing dari sebabnya | Setiap efek bisa ditunjuk sumbernya | [efek.md](references/efek.md) |
| 7. Gerak | Bobot, gerak susulan, yang hidup sendiri; bunyinya bila diminta | Ada yang bergerak walau tidak disentuh | [gerak.md](references/gerak.md) |
| 8. Periksa | Sepuluh pertanyaan mata, uji, laju, HP | Semua "ya", konsol bersih | [uji.md](references/uji.md) |

Tokoh dikerjakan sejajar dengan langkah 3: [tokoh.md](references/tokoh.md). Gambar konsep, ikon, dan tekstur bila perlu: [gambar.md](references/gambar.md), dengan kalimat siap pakai di [prompt.md](references/prompt.md).

Hanya diminta satu bagian (satu benda, satu efek)? Kerjakan langkah 1, langkah itu, dan langkah 8. Baca panduan yang dibutuhkan saja.

## Dibuat dengan apa

| Bagian | Alat | Sumber | Hasil |
|---|---|---|---|
| Benda, kendaraan | Blender lewat kode Python; detail versi rapat dipanggang ke versi ringan | `model/benda/`, `model/kendaraan/` | `public/**/*.glb`, benda sekitar 0,2 MB |
| Tokoh | generator gambar, Meshy (berbayar), Blender | `model/sumber/` | `public/tokoh/*.glb` |
| Tanah, tanaman, batu, gunung, langit, awan | kode saja | `src/lapang.js`, `medan.js`, `tanah.js`, `tanaman.js`, `langit.js` | digambar langsung |
| Cahaya dan bahan | shader di atas bahan three.js | `src/cahaya.js` | dipakai semuanya |
| Asap, debu, uap, api | simulasi gas di kartu grafis | `src/gas.js`; api unggun lengkap di `api.js` | digambar langsung |
| Air, percikan, tanah basah | simulasi air dangkal; genangan bercermin | `src/air.js`, `basah.js` | digambar langsung |
| Hujan, serbuk, pendar, bayangan sentuh, serpihan | kode saja | `src/butir.js` | digambar langsung |
| Bawah air: jaring cahaya, berkas, gelembung | shader dan kode | `src/cahaya.js`, `laut.js` | digambar langsung |
| Gerak | planck, 240 langkah per detik, dan pegas | `src/fisika.js`, `bantu.js` | |
| Suara | sintesis per sampel, tanpa berkas audio | `src/suara-mesin.js` | |
| Potret | Chrome tanpa jendela | `alat/potret.mjs` | `potret/*.jpg` |

Yang berubah antar konsep adalah data dan bentuk. `src/cahaya.js`, `src/gas.js`, dan `model/panggang.py` adalah tanda tangannya: setel lewat pilihannya, jangan ditulis ulang. Pilihan baru boleh ditambahkan asal nilai bawaannya tidak mengubah yang sudah ada.

## Aturan tetap

- **Pengguna yang menentukan selera.** Tunjukkan gambar sejak langkah 2, catat pilihannya di `KARTU-GAYA.md`, dan jangan menanyakannya dua kali.
- **3D sungguhan.** Awan, matahari, pohon, dan asap dari gambar datar ketahuan begitu kamera bergerak. Gambar hanya untuk konsep, ikon, dan tekstur.
- **Orisinal.** Foto dari pengguna menunjukkan jenis dan suasana, bukan untuk disalin. Tanpa merek, logo, atau tokoh milik orang lain.
- **Tanya dulu** sebelum memakai kredit berbayar, memasang program, menerbitkan ke internet, atau menghapus yang tidak Anda buat.
- **Satu Blender memanggang dalam satu waktu.** `bangun.py` mengantre sendiri; jangan mematikan yang sedang berjalan.
- **Kunci dan kata sandi** diisi pengguna sendiri, tidak dicetak dan tidak disimpan di proyek.
- **Laporkan apa adanya**: apa yang masih meleset dari kartu gaya, dan apa yang belum diuji.
