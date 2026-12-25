# Geometri: membentuk di Blender, ringan di web

Bentuk ditulis sebagai kode Python, bukan diseret dengan tetikus. Tepinya lurus karena angkanya lurus, satu perubahan cukup satu baris, dan hasilnya bisa diulang siapa pun.

## Cara kerjanya

1. Satu berkas menulis bentuknya: `model/benda/<id>.py` (lampu, gerobak, warung, peti) atau `model/kendaraan/<id>.py`.
2. Kode yang sama dibangun **dua kali**: versi rapat (`hd()` benar, puluhan sampai ratusan ribu segitiga, lengkap dengan baut dan las) dan versi ringan (beberapa ribu).
3. `--panggang` memindahkan detail versi rapat ke tiga tekstur versi ringan: warna, `orm` (celah, kekasaran, logam), dan `normal` (lekuk halus).
4. `kemas.mjs` memadatkannya ke `public/`.
5. `src/model.js` memuatnya, mewarnai catnya, dan memberinya cahaya yang sama dengan dunianya.

Inilah yang membuat benda 4.000 segitiga tampak terbuat dari besi sungguhan.

Contoh terkecil yang lengkap, papan nama. Simpan sebagai `model/benda/papan.py`:

```python
CATKU = ('#2f8f86', '#1c5a58', '#ffe3ae', '#f2a03a')   # utama, utama gelap, kedua, aksen
def bodi():
    grup('bodi')
    bantal(1.6, .14, .8, 0, 1.3, 0, '#2f8f86', CAT, r=.12, t=.05, rx=PI / 2, n=5)   # papan menghadap kamera
    bantal(.16, 1.0, .16, 0, .5, 0, '#b0743c', KAYUY, r=.05, t=.04)                 # tiang kayu, seratnya tegak
    teks('BUKA', .34, Matrix.Translation((0, 1.3, .07)), '#ffe3ae')                 # huruf timbul di muka papan
SUSUN = {'bodi': bodi}
```

Hasilnya 238 segitiga dan 0,1 MB. Contoh yang lebih besar: `model/benda/lentera.py`, `api-unggun.py` (kulit kayu dan warna per muka), `peti-harta.py` (tutup berengsel, isi berkilau, lumut, dan penyok), dan `model/kendaraan/kotak.py` (kendaraan lengkap).

## Dari gambar ke angka

1. Cari ukuran asli benda itu. Menebak sering salah, terutama ukuran roda, tinggi pegangan, dan jarak kaki.
2. Tulis tiga sampai lima ciri yang membuatnya dikenali. Hanya itu yang harus tepat.
3. Pilih satu bagian yang dilebihkan ([gaya.md](gaya.md)), kalikan 1,3 sampai 1,8.
4. Susun dulu dari balok dan silinder kasar. Potret dengan `--hitam`: siluetnya sudah harus dikenali. Lalu `--liat`: bentuk yang salah tidak bisa bersembunyi di balik warna. Detail dan warna baru dikerjakan sesudah keduanya benar.

Punya gambar konsep? Minta gambar arah depan, samping, dan atas yang tegak lurus (prompt K di [prompt.md](prompt.md)), lalu baca ukurannya dari situ.

## Ruang dan arah

Satuannya meter, sudutnya radian. **x = kanan, y = atas, z = ke arah kamera.**

- **Benda** berdiri di y = 0, tengahnya di x = z = 0, mukanya menghadap +z. Begitu juga yang nanti miring atau setengah terkubur: itu dikerjakan di halaman ([alam.md](alam.md), "Tanah").
- **Kendaraan** menghadap +x; titik nol dan ukurannya dari `src/kendaraan.js`.
- Nama sudut foto Blender dibuat untuk kendaraan. Untuk benda, mukanya terlihat di `samping`, sisi kanannya di `depan`, dan `depan34` serong.
- Putaran dikerjakan berurutan: `rx`, lalu `rz`, lalu `ry`.

## Alat bentuk

Semuanya di `model/alat.py`. `warna` = `'#rrggbb'`, `jenis` = bahannya. Yang bertanda `=` boleh dilewati.

| Alat | Untuk |
|---|---|
| `kotak(w, h, d, x, y, z, warna, jenis, bevel=.02, rz=0, rx=0, ry=0)` | balok bertepi tumpul |
| `bantal(w, h, d, x, y, z, warna, jenis, r=.08, t=.04, rz=0, rx=0, ry=0)` | kotak gembung: jok, papan, tas, tiang gemuk. `r` = sudut dilihat dari atas, `t` = lengkung tepi atas dan bawahnya |
| `silinder(r, tengah, arah, panjang, warna, jenis)` | poros, tabung, kaki |
| `bola(r, tengah, warna, jenis, sx=1, sy=1, sz=1)` | kenop, buah; `sx sy sz` memipihkannya |
| `putar([(r, t), ...], asal, arah, warna, jenis, n=18)` | yang bundar dan berprofil: kaki lampu, topi, mangkuk, velg, botol. `t` = jarak sepanjang `arah` |
| `pipa([(x, y, z), ...], r, warna, jenis, belok=.12, n=8, seg=3, r2=r)` | yang memanjang: tiang, rangka, kabel, lengan. `belok` = jari-jari tikungan, `r2` = jari-jari ujungnya |
| `loft([cincin, ...], warna, jenis)` | kulit melalui deretan penampang: badan kendaraan, perahu, helm. Tiap cincin punya jumlah titik yang sama |
| `prisma([(x, y), ...], z0, z1, warna, jenis)` | profil samping ditarik sepanjang z |
| `muka([(z, y), ...], x0, x1, warna, jenis)` | profil depan ditarik sepanjang x |
| `denah([(x, z), ...], y0, y1, warna, jenis)` | bentuk dari atas ditarik ke atas |
| `gelang(titik, arah, r, warna, jenis)` | bingkai tertutup: karet jendela, cincin, bibir pintu |
| `bolong(benda, pemotong, bevel=0)` | melubangi: jendela, corong. Pemotongnya dibuat di grup `'_'` |
| `pahat([benda, ...], voxel, f, halus=.12, sisa=0)` | gumpalan yang menyatu: tanah liat, roti, batu, badan hewan. Contohnya di bawah |
| `teks(tulisan, tinggi, m, warna)` | huruf timbul. `m = Matrix.Translation((x, y, z))` menghadap kamera, `hadap(x, y, z)` menghadap +x |
| `baut(titik, arah, r=.018)`, `las(titik, r=.009)` | detail besi |
| `ban`, `juring` | roda dan benda yang berulang melingkar |

- **Papan.** `bantal` rebah: lebarnya x, tebalnya y, dalamnya z. Menghadap kamera: `bantal(lebar, tebal, tinggi, ..., rx=PI / 2)`. Menghadap samping: `bantal(tinggi, tebal, dalam, ..., rz=PI / 2)`.
- **Sudut profil** dibulatkan dulu dengan `bulat(titik, r)` sebelum masuk `prisma`, `muka`, atau `denah`.
- **Lengkung besar yang siluetnya terlihat** diberi lebih banyak ruas: `seg=8` pada `pipa`, `n=5` pada `bantal`.
- **Warna per muka**: `warna=lambda f: ...`. Di dalamnya ruang Blender, jadi tinggi muka = `f.calc_center_median().z`.
- **Huruf** bawaan Blender tipis. Taruh huruf tebal yang boleh dipakai di `model/huruf.ttf`.
- `teks`, `baut`, dan `las` hanya ada di versi rapat; versi ringan mendapatnya dari tekstur.

## Bahan

Dipilih lewat jenis, bukan dengan menebak kilap. `model/studio.py` mengisi tiap jenis dengan kekasaran, serat, pori, goresan di sudut, dan debu di celah.

| Jenis | Untuk |
|---|---|
| `CAT` | permukaan bercat. Tepinya sedikit aus, permukaannya bertekstur kulit jeruk halus. Warna yang tertulis di `CATKU` bisa diganti di halaman tanpa memanggang ulang |
| `POLOS` | tulisan dan gambar di atas cat, plastik rata. **Detail di atas cat harus `POLOS`**: yang berjenis `CAT` ikut berwarna sama dengan papannya |
| `LOGAM`, `KROM` | besi dan baja; yang mengilap seperti cermin. Logam memantulkan dunianya: emas di tempat yang biru tampak kehijauan, jadi geser warnanya ke jingga. Penyok kecil di versi rapat memecah pantulannya; tanpa itu ia terbaca sebagai plastik |
| `KAYU`, `KAYUY`, `KAYUZ` | kayu berserat searah x, tegak, dan searah z. Pilih menurut arah memanjangnya papan itu |
| `KAIN`, `KULIT`, `BULU`, `KARET` | yang menyerap cahaya |
| `KACA` | bening; beri juga `akhir='-k'` |
| `NYALA` | api, bohlam, layar. Tidak terkena cahaya dan bayangan, dan di halaman warnanya dikali dua |

## Bagian yang bergerak

Bagian yang membuka, berputar, atau berayun ditulis di grupnya sendiri: `SUSUN = {'bodi': bodi, 'tutup': tutup}`, dan `tutup()` dimulai dengan `grup('tutup')`. Di halaman ia menjadi benda bernama `tutup`. Pasang porosnya di garis engselnya:

```js
const peti = await buatBenda('peti'), engsel = new THREE.Group(); adegan.add(peti);
engsel.position.set(0, .80, -.50); peti.add(engsel); engsel.attach(peti.getObjectByName('tutup'));   // titik di garis engsel
engsel.rotation.x = -.9 - .15 * Math.sin(waktu * 2);                                                  // tiap bingkai; negatif = membuka ke belakang
```

Bagian dalam yang terlihat saat terbuka harus ikut dibentuk. Geraknya diberi bobot dengan `pegas` ([gerak.md](gerak.md)). Contoh lengkapnya `model/benda/peti-harta.py` dan `src/peti.js`; memotretnya terbuka di studio, 55 derajat: `... -- peti-harta --lihat --buka 55`. Pilihan `--buka` itu ditulis di akhir `tutup()`-nya, tinggal disalin.

## Aturan bentuk

- **Siluet versi rapat dan ringan sama.** Yang mengubah siluet ada di keduanya; yang hanya mengubah permukaan masuk `if hd():`.
- **Tidak ada tepi tajam.** Beri `bevel`, `r`, atau `t`. Profil `putar` selalu diberi satu atau dua titik tambahan di tepinya.
- **Tidak ada bagian melayang.** Setiap bagian menempel ke sesuatu, dan sambungannya terlihat: gelang, las, baut, engsel.
- **Dua permukaan tidak boleh berhimpit persis.** Beri selisih beberapa milimeter, kalau tidak hasil panggangnya bergaris.
- **Lembaran diberi tebal**: kain, atap, daun. Muka yang terbuka tembus pandang dari belakang.
- **Detail menonjol paling banyak 2 cm** dari versi ringannya. Lebih dari itu tidak tertangkap, dan pada kain tipis tampak bergaris. Obatnya `JANGKAU = .05` di berkas bendanya, atau buat detail itu di kedua versi.
- **Bentuk yang kembar di z dan -z memakai tekstur yang sama** (sisi kiri dan kanan kendaraan, papan depan dan belakang), jadi tulisannya terbalik di satu sisi. Tandai papannya: `o = bantal(...); o['unik'] = 1`. Bagian yang ditandai tidak meniru dan tidak ditiru. Tandai juga bila hanya satu sisinya yang tertutup benda lain, supaya gelapnya tidak ikut ke sisi seberang.
- **Orisinal.** Tidak ada merek, logo, atau lambang milik orang lain.

**Anggaran.** Benda 6.000 segitiga dan 1 MB. Kendaraan yang tampil 22.000 segitiga dan 2,5 MB. `kemas.mjs` mencetak keduanya. Angka `SEGITIGA` dari `--lihat --ringan` masih menghitung muka yang tertutup, jadi lebih besar.

## Perintah

`BL` = program Blender yang dicetak `cek.mjs`. Jalankan dari folder proyek.

```bash
BL="/c/Program Files/Blender Foundation/Blender 4.5/blender.exe"
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --hitam --nama -s --foto potret           # siluet saja
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --liat --nama -t --foto potret            # tanah liat: bentuk tanpa warna
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --foto potret --sudut depan34,samping     # dengan bahannya
"$BL" -b --factory-startup --python model/bangun.py -- <id> --lihat --ringan --nama -r --foto potret          # versi ringan: siluetnya harus sama
"$BL" -b --factory-startup --python model/bangun.py -- <id> --panggang                                         # di latar belakang
node model/kemas.mjs <id>
node alat/potret.mjs keliling 20 --benda <id> --konsep malam                                                   # lihat di dunianya
```

- Sudut: `depan34 samping depan belakang34 jauh dekat wajah atas kiri`.
- `--panggang --lipat 1 --sampel .15` untuk uji cepat.
- Keluaran Blender panjang; saring dengan `| grep "SEGITIGA\|Error\|MB\|GPU"`.
- Lamanya di laptop berkartu NVIDIA: foto 3 sampai 10 detik per sudut, memanggang benda 10 sampai 90 detik, kendaraan 1 sampai 3 menit. Lebih lama bila kartunya sedang dipakai program lain, dan jauh lebih lama tanpa kartu grafis.

**Urutan:** siluet, tanah liat, bahan, dan ulangi sampai bentuknya benar; panggang; `kemas`; lihat di dunianya. Mencari kesalahan bentuk sesudah dipanggang membuang waktu.

## Memasangnya

**Benda.** Di panggung keliling cukup `keliling.html?benda=<id>`. Supaya warna dan lampunya ikut konsep, dan supaya ia juga muncul di tepi jalan, tambahkan ke kolom `benda` di `src/konsep.js`: `['lentera', 46, -3.5, -20, ['#c8372f', '#fff2dc', '#ffb52e']]` (id, tiap berapa meter, z, putar, cat). Bila ia sumber cahaya, tambahkan `[x, y, z, warna, kuat, jangkauan]`. Di tempat lain: `adegan.add(await buatBenda('lentera'))`.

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

**Tidak semuanya perlu Blender.** Yang sederhana dan banyak (peti, bangku, pagar, rumah kejauhan) cukup ditulis sebagai resep dari `balok` dan `pipa` di `src/tanaman.js`. Tanaman, batu, dan bukit juga dari kode. Lihat [alam.md](alam.md).

## Memahat, bukan merakit

Untuk bentuk yang tidak punya tepi (bantal pasir, roti, awan padat, badan hewan) buat dari beberapa `bola` dan `bantal`, lalu satukan:

```python
# badan, kepala, dan ekor bebek mainan
L = [bola(.42, (0, .36, 0), KUNING, KARET, 1.25, .85, 1), bola(.27, (.3, .88, 0), KUNING, KARET), bola(.2, (-.5, .54, 0), KUNING, KARET, 1.2, .7, .9)]
pahat(L, .02 if hd() else .05, lambda p, n: gelombang(p, 3) * .01, halus=.16, sisa=1800)
```

`pahat` menyatukan kulitnya, melunakkan sambungannya selebar `halus` meter, memberi lekuk kecil, lalu menyusutkan versi ringannya sampai `sisa` segitiga. Itu sebabnya leher menyatu dengan badan, bukan bola yang menancap di bola lain.

## Yang sering salah

| Gejala | Sebab dan obat |
|---|---|
| Bagian bercat kelabu di penampil GLB biasa | Benar begitu: cat dipanggang kelabu netral, warnanya datang dari `COLOR_0`. Muat lewat `src/model.js` |
| Tulisan tidak tampak di web padahal ada di foto Blender | Jenisnya `CAT`. Ganti `POLOS` |
| Serat kayu melintang di papan yang tegak | `KAYU` dipakai untuk semua arah. Pakai `KAYUY` atau `KAYUZ` |
| Tiang lengkung bersegi, sudut papan patah | Ruasnya kurang: `seg=8`, `n=5` |
| Garis putus-putus di dekat sambungan | Dua permukaan berhimpit. Geser beberapa milimeter |
| Pipa berlubang atau terputus | `belok=0` pada jalur bertikungan. Beri lebih dari 0 |
| Baut melayang | Titiknya di luar permukaan. Hitung dari profil benda di tinggi itu, arahnya tegak lurus permukaan |
| Detail hilang di web | Terlalu menonjol (`JANGKAU`), atau benda terlalu besar untuk satu tekstur 1024: tulis `TEKSTUR = 1536` di berkasnya (2048 sering melewati 1 MB), atau pecah menjadi dua benda |
| Bintik atau cincin terang di cat gelap | Batas cat dan logam ada di `smoothstep(.16, .36, ...)` dan `fwidth(jenisB)` di `src/model.js`; jangan dipersempit |
| Tulisan terbalik di satu sisi | `o['unik'] = 1` pada papannya |
| "menunggu giliran GPU" | Blender lain sedang memanggang. Tunggu, jangan dimatikan |
