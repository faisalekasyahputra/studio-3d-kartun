# Gerak dan suara

Benda kartun yang diam sempurna tetap terasa mati, dan benda yang bergerak tanpa bobot terasa melayang. Semua gerak di sini punya sebab dan bobot.

## Tiga lapis gerak

1. **Utama**: yang dilakukan benda itu.
2. **Susulan**: yang ikut terbawa. Badan mengayun sesudah berhenti, kepala tertinggal sedikit, muatan bergeser, tiang bergoyang sesudah dilewati.
3. **Latar**: yang hidup sendiri. Rumput, awan, butiran udara, napas, kedip.

Yang paling sering lupa adalah lapis kedua, padahal paling murah.

## Pegas

`pegas(s, tujuan, dt, kaku, redam)` di `src/bantu.js`, dengan `s = { x: 0, v: 0 }` per bagian. Isi `tujuan` dari kejadian sesungguhnya (percepatan, tikungan, angin), dan sisanya bergerak sendiri.

| Rasa | kaku | redam |
|---|---|---|
| Tiang, papan nama, antena | 90 | 5 |
| Perut, tas, muatan kain | 60 | 6 |
| Kepala dan badan tokoh | 120 | 14 |
| Tombol, jarum, engsel | 260 | 20 |
| Kamera | 40 | 13 |
| Tutup berat di dalam air | 3,4 | 3 |

```js
// papan yang bergoyang saat ada yang lewat
papan.rotation.z = pegas(s, -.012 * laju * Math.exp(-.25 * (x - papanX) ** 2), dt);
// badan yang gepeng sesaat ketika mendarat; isi s.v = -kuat pada saat jatuh
const g = pegas(s, 0, dt, 260, 14); badan.scale.set(1 - g * .5, 1 + g, 1 - g * .5);
```

Gepeng dan memanjang paling banyak 12%, dan isinya tetap: yang memendek ke bawah harus melebar ke samping. Benda besi hampir tidak gepeng, tetapi seluruh badannya mengayun di suspensinya.

Tutup, pintu, dan tuas yang berputar di engselnya dipisahkan sejak di Blender: [geometri.md](geometri.md), "Bagian yang bergerak".

## Fisika kendaraan

`src/fisika.js` memakai planck di bidang x-y, 240 langkah per detik, terpisah dari laju gambar. Angkanya di `src/kendaraan.js`.

- **Rantainya lengkap**: injakan gas, putaran mesin, kopling, gigi, gardan, slip ban, tanah. Karena itu mobil mendongak saat digas dan menungging saat direm tanpa dianimasikan.
- **Suspensi**: pegas sekitar 41.000 sampai 46.000 N/m untuk badan 830 kg, makin keras saat makin tertekan, redaman keluar dua kali redaman masuk.
- **Ban**: cengkeraman terbesar saat slip sekitar 12%, turun menjadi sekitar dua pertiga bila berputar di tempat.
- **Poligon tumbukan** disederhanakan (paling banyak 8 titik per bagian) dan menjadi patokan bentuk Blender.
- Peristiwa untuk efek dan suara: `mendarat`, `bentur`, `balik`, masing-masing dengan kuatnya.
- Dilebihkan sedikit: langkah suspensi 30 cm, roda besar, titik berat rendah supaya jarang terguling.

`npm test` menolak kendaraan yang geraknya tidak masuk akal. Bila sebuah sambungan membuat hasilnya NaN, periksa `frequencyHz` pada sendi roda: tidak boleh 0.

Untuk benda lain (bandul, peti jatuh, pintu) planck yang sama cukup selama geraknya di satu bidang. Yang berputar bebas ke segala arah butuh mesin fisika 3D; tanyakan dulu apakah memang perlu.

## Tokoh

Gerak dasarnya ada di `src/tokoh.js`: badan condong melawan percepatan, tangan menempel di setir, napas, kepala melirik ke kamera sesekali. Condongnya mengejar pelan, `1 - exp(-6 dt)`, bukan menempel. Rinciannya di [tokoh.md](tokoh.md).

## Kamera

Keduanya memakai lensa panjang (30 derajat) dan letak yang rendah: itulah yang membuat benda kecil terasa besar dan rapi.

**Mengitari benda diam** (`src/keliling.js`):

- 9,5 m dari bendanya, 7 derajat di atas mendatar, melihat ke tinggi 1,15 m.
- Boleh didekati sampai 3,6 m dan dijauhi sampai 14 m, tidak pernah turun ke bawah tanah.
- Layar tegak: lensanya dilebarkan, bukan bendanya yang terpotong.
- Diseret dengan jari atau tetikus, gulir atau cubit untuk mendekat, panah untuk berputar. Berhentinya halus.

**Mengikuti benda berjalan** (`src/main.js`):

- Benda di sepertiga kiri, menghadap ke ruang kosong.
- Mundur sedikit saat kencang: 15,5 m + 0,2 x laju.
- Mengejar dengan halus, mendatar lebih cepat daripada tegak, jadi gundukan terasa pada bendanya, bukan pada layarnya.
- Guncangan mendarat paling banyak 30 cm dan hilang dalam setengah detik (`exp(-7 dt)`).
- Tidak pernah masuk ke dalam tanah: tinggi kamera dibatasi `medan.H(x, z) + .6`.

## Angin

Satu angka `angin` per konsep menggerakkan rumput, daun, asap, percik, butiran, dan gelembung sekaligus, semuanya ke kiri (-x). Arahnya sama, itulah yang membuatnya terasa satu udara, jadi efek baru ikut membacanya dari `F.fAngin`. Tiap tanaman mulai dari awalan berbeda, dengan dua ayunan yang lajunya tidak kelipatan.

## Suara dari kode

`src/suara-mesin.js` membuat suara mesin tanpa berkas audio: ledakan tiap silinder, gema pipa knalpot, saringan, lalu sedikit pecah. Pengaturannya satu baris di `WATAK`: jumlah dan kuat tiap silinder, panjang pipa (nada dengungnya), terang, serak, keras.

- Putaran dan bukaan gasnya dari fisika, jadi suara dan gerak selalu cocok.
- Bisa didengar tanpa browser: `node test/suara.test.mjs wav <folder>`, lalu dilihat dengan `python alat/spektrum.py`.
- Pola yang sama untuk bunyi lain: angin = derau lewat saringan yang bergerak pelan, api = derau rendah dengan letikan acak, benturan = dentum pendek yang nadanya turun, tetes = nada sinus yang naik cepat.
- Browser baru mengizinkan suara sesudah pengguna menekan sesuatu. Matikan saat halaman tersembunyi.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Gerak terasa licin seperti di atas es | Tidak ada susulan. Tambah pegas pada bagian yang lentur |
| Semua bergerak bersamaan | Beri jeda: utama dulu, susulan terlambat .05 sampai .15 detik |
| Pegas meledak | `dt` terlalu besar. Batasi `dt` ke .05, atau turunkan `kaku` |
| Rumput bergoyang serempak | Awalan goyangnya harus dari letak tanamannya |
| Suara tidak keluar | `AudioContext` dibuat sebelum ada ketukan pengguna |
