# Geometri: membentuk di Blender, ringan di web

Bentuk ditulis sebagai kode Python, bukan diseret dengan tetikus. Tepinya lurus karena angkanya lurus, satu perubahan cukup satu baris, dan hasilnya bisa diulang siapa pun.

## Cara kerjanya

1. Satu berkas menulis bentuknya: `model/benda/<id>.py` (lampu, gerobak, warung, peti) atau `model/kendaraan/<id>.py`.
2. Kode yang sama dibangun **dua kali**: versi rapat (`hd()` benar, puluhan sampai ratusan ribu segitiga, lengkap dengan baut dan las) dan versi ringan (beberapa ribu).
3. `--panggang` memindahkan detail versi rapat ke tiga tekstur versi ringan: warna, `orm` (celah, kekasaran, logam), dan `normal` (lekuk halus).
4. `kemas.mjs` memadatkannya ke `public/`.
5. `src/model.js` memuatnya, mewarnai catnya, dan memberinya cahaya yang sama dengan dunianya.

Inilah yang membuat benda 4.000 segitiga tampak terbuat dari besi sungguhan.

## Dari gambar ke angka

1. Cari ukuran asli benda itu. Menebak sering salah, terutama ukuran roda, tinggi pegangan, dan jarak kaki.
2. Tulis tiga sampai lima ciri yang membuatnya dikenali. Hanya itu yang harus tepat.
3. Pilih satu bagian yang dilebihkan ([gaya.md](gaya.md)), kalikan 1,3 sampai 1,6.
4. Susun dulu dari balok dan silinder kasar. Potret dengan `--hitam`: siluetnya sudah harus dikenali. Lalu `--liat`: bentuk yang salah tidak bisa bersembunyi di balik warna. Detail dan warna baru dikerjakan sesudah keduanya benar.

Punya gambar konsep? Minta gambar arah depan, samping, dan atas yang tegak lurus (prompt K di [prompt.md](prompt.md)), lalu baca ukurannya dari situ.

## Alat bentuk

Semuanya di `model/alat.py`. Contoh pakainya: `model/benda/lentera.py` (benda, sekitar 50 baris) dan `model/kendaraan/kotak.py` (kendaraan lengkap).

| Alat | Untuk |
|---|---|
| `putar(profil, titik, arah, warna, jenis)` | yang bundar dan berprofil: kaki lampu, topi, mangkuk, velg, botol |
| `pipa(titik, r, ...)` | yang memanjang: tiang, rangka, kabel, lengan. `belok` = jari-jari tikungan, `r2` = ujung meruncing, `seg` di atas 3 untuk lengkung besar |
| `loft(cincin, ...)` | kulit melalui deretan penampang: badan kendaraan, perahu, helm |
| `prisma`, `muka`, `denah` | profil samping, depan, atau atas yang ditarik lurus. Sudutnya dibulatkan dulu dengan `bulat(titik, r)` |
| `bantal(w, h, d, x, y, z, ...)` | kotak gembung: jok, papan, tas, bantal, kotak kemasan |
| `kotak`, `silinder`, `bola` | bagian kecil |
| `gelang(titik, arah, r, ...)` | bingkai tertutup: karet jendela, cincin, bibir pintu |
| `bolong(benda, pemotong...)` | melubangi: jendela, corong, roda. Pemotongnya dibuat di grup `'_'` |
| `pahat(benda, voxel, f, ...)` | gumpalan yang menyatu: tanah liat, roti, batu, tubuh hewan. `f(p, n)` menggeser permukaannya |
| `baut`, `las`, `teks` | detail. Hanya ada di versi rapat, versi ringan mendapatnya dari tekstur |
| `ban`, `juring` | roda dan benda yang berulang melingkar |

**Bahan** dipilih lewat jenis, bukan dengan menebak kilap: `CAT LOGAM KROM KARET KAYU KAYUZ KAIN KULIT BULU POLOS KACA NYALA BARA`. `model/studio.py` mengisi tiap jenis dengan kekasaran, serat, pori, kulit jeruk, goresan di sudut, dan debu di celah.

## Aturan bentuk

- **Ruang.** Meter. x = depan, y = atas, z = ke arah kamera. Benda: alasnya di y = 0, tengahnya di x = z = 0. Kendaraan: titik nol dan ukurannya dari `src/kendaraan.js`.
- **Siluet versi rapat dan ringan sama.** Yang mengubah siluet ada di keduanya; yang hanya mengubah permukaan masuk `if hd():`.
- **Tidak ada tepi tajam.** Beri `bevel`, `r`, atau `t`. Profil `putar` selalu diberi satu atau dua titik tambahan di tepinya.
- **Tidak ada bagian melayang.** Setiap bagian menempel ke sesuatu, dan sambungannya terlihat: gelang, las, baut, engsel.
- **Dua permukaan tidak boleh berhimpit persis.** Beri selisih beberapa milimeter, kalau tidak hasil panggangnya bergaris.
- **Warna yang bisa diganti** ditulis di `CATKU = (utama, utama gelap, kedua, aksen)` dan dipakai pada muka berjenis `CAT`. Di halaman, warnanya diganti tanpa memanggang ulang.
- **Kaca**: jenis `KACA` dengan `akhir='-k'`.
- **Tulisan** atau gambar yang tidak boleh tercermin: `o = bantal(...); o['unik'] = 1`.
- **Orisinal.** Tidak ada merek, logo, atau lambang milik orang lain.

**Anggaran.** Benda 6.000 segitiga dan 1 MB. Kendaraan yang tampil 22.000 segitiga dan 2,5 MB. `kemas.mjs` mencetak keduanya.

## Perintah

`BL` = program Blender yang dicetak `cek.mjs`. Jalankan dari folder proyek.

```bash
BL="/c/Program Files/Blender Foundation/Blender 4.5/blender.exe"
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --hitam --nama -s --foto potret           # siluet saja, sekitar 5 detik
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --liat --nama -t --foto potret            # tanah liat: bentuk tanpa warna
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --foto potret --sudut depan34,samping     # dengan bahannya
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --ringan --nama -r --foto potret          # versi ringan: siluetnya harus sama
"$BL" -b --factory-startup --python model/bangun.py -- <id> --panggang                                         # benda 30 detik, kendaraan 2 sampai 3 menit; di latar belakang
node model/kemas.mjs <id>
```

- Sudut: `depan34 samping depan belakang34 jauh dekat wajah atas kiri`.
- `--panggang --lipat 1 --sampel .15` untuk uji cepat.
- Keluaran Blender panjang; saring dengan `| grep "SEGITIGA\|Error\|MB\|GPU"`.
- Tanpa kartu grafis yang didukung, skrip memakai CPU dan jauh lebih lama.

**Urutan:** siluet, tanah liat, bahan, dan ulangi sampai bentuknya benar; panggang; `kemas`; lihat di dunianya. Mencari kesalahan bentuk sesudah dipanggang membuang waktu.

## Memasangnya

**Benda.** Tambahkan ke kolom `benda` di `src/konsep.js`: `['lentera', 46, -3.5, -20, ['#c8372f', '#fff2dc', '#ffb52e']]` (id, tiap berapa meter, z, putar, cat). Bila ia sumber cahaya, tambahkan `[x, y, z, warna, kuat, jangkauan]`. Di luar panggung ini: `adegan.add(await buatBenda('lentera'))`. Lihat dari dekat: `node alat/potret.mjs benda lentera 20 --url "http://localhost:5173/?konsep=malam"`.

**Kendaraan.** Sebelum membentuknya, isi satu baris di `src/kendaraan.js` (arti kolomnya di atas berkas itu), coba tanpa model dengan `?mobil=<id>` (tampil sebagai kotak dari poligon tumbukan), lalu `node test/fisika.test.mjs <id>`.

| Grup | Wajib | Isi |
|---|---|---|
| `bodi` | ya | badan, jok, kemudi, lampu |
| `roda-d`, `roda-b` | ya | satu roda di titik nol, sumbu z, sisi luar = +z |
| `garpu-d`, `garpu-b` | tidak | naik turun bersama roda tanpa berputar |
| `sopir` | tidak | sopir sederhana, diganti [tokoh](tokoh.md) sungguhan nanti |
| `bemper0..3`, `kit0..3`, `atap0..3`, `knalpot0..3`, `velg0..3` | tidak | suku yang bisa ditukar; 0 = bawaan, dan tidak boleh ada juga di `bodi` |

- Pakai nama ukuran, bukan angka lepas: `FX RX` (x poros), `WR` (jari-jari roda), `TRACK`, `YR` (tinggi poros), `SETIR`, `kx ky kz ks` (telapak dan skala sopir).
- Roda naik turun sekitar 30 cm: sisakan rongga berjari-jari `WR * 1.1 + .03`.
- Bentuk menutup poligon tumbukan dengan selisih paling banyak 12 cm; periksa dengan `--tumbukan`.
- Sopir harus terlihat dari samping: jendela besar, tidak ada tiang di depan mukanya. Coba dengan `--sopir`.
- `--rakit bemper1,velg1` memotret suku tertentu.

## Memahat, bukan merakit

Untuk bentuk yang tidak punya tepi (bantal pasir, roti, awan padat, badan hewan) buat dari beberapa `bola` dan `bantal`, lalu satukan:

```python
# badan, kepala, dan ekor bebek mainan
L = [bola(.42, (0, .36, 0), KUNING, KARET, 1.25, .85, 1), bola(.27, (.3, .88, 0), KUNING, KARET), bola(.2, (-.5, .54, 0), KUNING, KARET, 1.2, .7, .9)]
pahat(L, .02 if hd() else .05, lambda p, n: gelombang(p, 3) * .01, halus=.16, sisa=1800)
```

`pahat` menyatukan kulitnya, melunakkan sambungannya selebar `halus` meter, memberi lekuk kecil, lalu menyusutkan versi ringannya sampai `sisa` segitiga. Itu sebabnya leher menyatu dengan badan, bukan bola yang menancap di bola lain.

Tanaman, batu, dan bukit tidak dibuat di Blender. Lihat [alam.md](alam.md).

## Yang sering salah

| Gejala | Sebab dan obat |
|---|---|
| Bagian bercat kelabu di penampil GLB biasa | Benar begitu: cat dipanggang kelabu netral, warnanya datang dari `COLOR_0`. Muat lewat `src/model.js` |
| Tiang lengkung bersegi di web | Ruasnya kurang: `seg=8` |
| Garis putus-putus di dekat sambungan | Dua permukaan berhimpit. Geser beberapa milimeter |
| Pipa berlubang atau terputus | `belok=0` pada jalur bertikungan. Beri lebih dari 0 |
| Baut melayang | Titiknya di luar permukaan. Hitung dari profil benda di tinggi itu, arahnya tegak lurus permukaan |
| Detail hilang di web | Benda terlalu besar untuk satu tekstur 1024. Tambah `TEKSTUR = 2048` di berkas bendanya, atau pecah menjadi dua benda |
| Bintik atau cincin terang di cat gelap | Batas cat dan logam ada di `smoothstep(.16, .36, ...)` dan `fwidth(jenisB)` di `src/model.js`; jangan dipersempit |
| Tulisan terbalik di satu sisi | `o['unik'] = 1` |
| "menunggu giliran GPU" | Blender lain sedang memanggang. Tunggu, jangan dimatikan |
