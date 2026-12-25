# Tokoh

Satu badan berkulit menyatu yang bertulang, bisa berdiri, berjalan, dan duduk mengemudi. Untuk sosok kecil di kejauhan atau di balik kaca cukup buat dari kode seperti benda lain; contohnya grup `sopir` di `model/kendaraan/kotak.py`.

## Gaya

- Kepala sekitar 45% tinggi badan. Kaki dan tangan pendek tebal, telapak besar dengan tiga jari dan jempol.
- Bentuk halus seperti tanah liat, warna datar dua nada, tanpa helai bulu, tanpa kilap. 3D, tetapi tidak tampak seperti boneka plastik.
- Satu watak yang terbaca dari siluet dan mukanya: malas, tengil, panik.
- Baju menempel di badan. Jubah dan kain panjang susah didudukkan.
- Orisinal. Foto atau tokoh kesukaan pengguna hanya menunjukkan jenis dan suasananya.

## Dari ide ke adegan

1. **Konsep.** Dua atau tiga gambar tampak depan (prompt A di [prompt.md](prompt.md)). Pengguna memilih satu.
2. **Lembar putar** dari konsep itu: depan, samping, belakang, tangan kosong (prompt B). Simpan di `model/sumber/<nama>/`.
3. **Potong tampak depannya** menjadi gambar persegi berlatar polos.
4. **Izin kredit.** Meshy berbayar. Sebutkan jumlahnya dan tunggu persetujuan: 15 kredit untuk model bertekstur, 5 untuk rangka (periksa [harga terbaru](https://docs.meshy.ai/en/api/pricing)).
5. **Model lalu rangka** dengan Meshy, lewat situsnya atau server MCP `https://mcp.meshy.ai/mcp`. Pilihan yang cocok:

   | Pilihan | Nilai | Sebab |
   |---|---|---|
   | `ai_model` | `meshy-t2.5` | Jaringnya rapi dan hemat sejak awal. Model besar yang dikecilkan hasilnya jelek |
   | `model_type`, `target_polycount` | `smart-topology`, `15000` | Cukup untuk dilihat dari dekat, ringan di HP |
   | `texture_model` | `meshy-n1` | Warnanya paling datar |
   | `pose_mode` | `t-pose` | Rangka dan pose duduk mengandalkannya |
   | `target_formats` | `["glb"]` | |
   | tinggi saat memberi rangka | `1.9` | |

   Unduh hasil rangkanya saat itu juga ke `model/sumber/<nama>-rig.glb`; tautannya kedaluwarsa.
6. **Rapikan** dengan Blender (sekitar 10 detik) dan lihat fotonya:
   ```bash
   "$BL" -b --factory-startup --python model/tokoh.py -- model/sumber/<nama>-rig.glb model/sumber/<nama>.glb --foto potret/<nama>.png
   ```
   Yang dilakukannya: mengubah tekstur foto menjadi warna rata, membuang kilap dan animasi bawaan, mengecilkan teksturnya. Bila pupil atau corak kecil hilang, naikkan `--warna`.
7. **Pasang:**
   ```bash
   node model/kemas.mjs <nama> model/sumber/<nama>.glb public/tokoh/<nama>.glb
   ```
   **Berdiri atau berjalan**, di mana saja:
   ```js
   import { berdirikan } from './tokoh.js';
   const t = await berdirikan('<nama>', 1); adegan.add(t.akar);
   // tiap bingkai: letaknya diatur sendiri, langkah kakinya mengikuti laju
   x += laju * dt; t.akar.position.set(x, medan.H(x, z), z); t.perbarui(dt, laju);
   ```
   **Mengemudi:** isi `tokoh: '<nama>'` pada kendaraannya di `src/kendaraan.js`. Sopir sederhana hilang sendiri; kendaraannya tidak perlu dipanggang ulang.
8. **Lihat** dari samping, serong depan, dan belakang. Berdiri: telapak menempel di tanah, tangan tidak menembus paha. Mengemudi (`node alat/potret.mjs dekat 0 --jarak 4.5`): tangan di setir, pantat di jok, kepala tidak menembus atap.

## Menyetel duduknya

`src/tokoh.js` menggerakkan tokoh mana pun yang nama tulangnya sama, jadi yang diubah hanya angka:

| Masalah | Yang diubah |
|---|---|
| Terlalu tinggi, rendah, maju, atau besar | `kursi: [x, y, z, skala]` di `src/kendaraan.js` |
| Tenggelam di jok atau melayang | `POSE.pinggul` (`src/tokoh.js`) |
| Paha menembus pintu, lutut terlalu rapat | `POSE.paha`, `POSE.betis` |
| Siku menembus badan | `POSE.siku` = arah siku menekuk |
| Tangan tidak sampai | Setirnya terlalu jauh: majukan `kursi`, atau besarkan skalanya |
| Kendaraan bersetang | isi `stang: [x, y, setengah jarak gagang]` dan `pijak: [x, y, setengah jarak pijakan]`. Badannya membungkuk sendiri sampai tangannya sampai, dan telapaknya datar di pijakan |
| Lengan atau kaki tampak terlalu panjang | Lengan dan kaki pendek boleh melar paling banyak 1,35 kali (`MELAR`) supaya sampai. Kalau terlihat, dekatkan `stang` atau `pijak` ke `kursi`. Patokan motor dengan skala .77: stang .5 di depan dan .57 di atas `kursi`, pijakan .35 di depan |

Letak setir dihitung dari `kursi` dengan rumus yang sama di `src/tokoh.js` dan `model/bangun.py` (`SETIR`). Mengubah `kursi` berarti memanggang ulang kendaraan yang setirnya ikut bergeser.

Rangka dari alat lain boleh dipakai bila nama tulangnya disamakan dulu di Blender. Daftarnya ada di atas `src/tokoh.js`; tulang yang kurang disebutkan di konsol.

## Gerak lain

Lambaian, duduk di bangku, mengangkat barang: tambahkan di `src/tokoh.js` dengan tiga alat yang sudah ada. `bidik(tulang, anak, arah)` mengarahkan satu ruas. `raih(atas, tengah, ujung, titik, kutub)` membuat tangan atau kaki menyentuh satu titik. `putar(tulang, putaran)` untuk badan dan kepala. Haluskan tiap perubahan dengan `pegas` ([gerak.md](gerak.md)).

## Menghidupkan mukanya

Muka hasil pembuat 3D adalah gambar di kulit, jadi tidak bisa berkedip. Bila pengguna menginginkan raut muka:

1. Ratakan mata dan mulut lama di Blender, lalu cat wilayahnya dengan warna kulit di sekitarnya.
2. Buat mata, alis, dan mulut sebagai benda kecil sendiri di three.js, tempelkan ke tulang `Head` (`T.Head.attach(benda)`).
3. Tulis raut sebagai daftar angka (bukaan mata, miring alis, lengkung mulut), lalu bergeraklah halus dari satu raut ke raut lain. Lembar ekspresi (prompt C) menjadi patokannya.

Yang paling terasa hidup, dan murah: berkedip, bernapas, terdorong saat digas, sesekali menoleh ke kamera. Tiga yang terakhir sudah ada.
