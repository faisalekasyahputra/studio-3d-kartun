# Efek: asap, api, debu, air, serpihan

Tiga aturan:

1. **Setiap efek keluar dari sesuatu**, dan besarnya dibaca dari kejadian yang sama dengan geraknya: slip ban, kuatnya jatuh, dalamnya roda di air, besarnya nyala. Efek yang selalu sama besar terasa tempelan.
2. **Geraknya dihitung, tampilannya kartun.** Asap sungguh mengalir dan menggulung, tetapi tepinya ditajamkan dan warnanya dua nada.
3. **Satu kejadian = beberapa lapis, satu angka.** Jatuh: hempasan debu ke dua sisi, serpihan yang memantul, layar terguncang, bunyi, lalu badan mengayun. Api: lidah, asap, percik, pendar, lampu. Semua lapisnya membaca satu angka `kuat` yang sama, jadi besar kecilnya selalu bersamaan.

## Mana memakai apa

| Efek | Caranya | Berkas |
|---|---|---|
| Asap, debu, uap, api | satu simulasi gas di kartu grafis | `buatGas` di `src/gas.js` |
| Api unggun lengkap | kayu, batu, lidah api, asap, percik, pendar, lampu | `buatApi` di `src/api.js` |
| Percik bara yang naik dari api | butiran yang berputar naik lalu padam | `buatPercik` di `src/api.js` |
| Percikan, air mancur | butir air dengan gravitasi dan hambatan udara | `air.percik` di `src/air.js` |
| Hujan, salju, serbuk sari, kunang-kunang | butiran di sekitar kamera | kolom `udara` di `src/konsep.js` |
| Riak hujan di genangan | ikut sendiri bila tanahnya basah dan sedang hujan | `src/basah.js` |
| Gelembung di dalam air | bola yang naik, berkelok, dan gepeng menurut besarnya | `buatGelembung` di `src/laut.js` |
| Berkas cahaya dari permukaan air | bidang yang memudar di tepinya dan selalu menghadap kamera | kolom `berkas` di `src/konsep.js` |
| Serpihan tanah, batu, salju | bentuk 3D yang memantul lalu mengecil | `buatGumpalan` di `src/butir.js` |
| Jejak ban, bekas gosong | menggelapkan tanah di bawahnya | jejak di `src/efek.js`; gosong lewat `gosong` di `buatLapang` |
| Semburan jet | inti bercahaya, api dari gas, lampu | `src/efek.js` |

Tempat menyambungkannya: `src/keliling.js` untuk benda diam, `perbarui()` di `src/efek.js` untuk benda berjalan. Efek baru = menambah sumber di sana.

**Benda utama yang bergerak sendiri** (peti yang mendengkur, mesin, jam) mendapat modulnya sendiri, didaftarkan di `HIDUP` di `src/keliling.js`. Contohnya `src/peti.js`. Satu angka, `isi`, adalah udara yang terperangkap di dalamnya: makin penuh tutupnya bergetar, lalu terangkat dan melepaskan gelembung, lalu turun lagi. Getaran, bukaan, dan jumlah gelembungnya semua dibaca dari situ.

## Gas, dua cara memasangnya

| | Berjalan | Berdiri |
|---|---|---|
| Untuk | kendaraan yang dilihat dari samping | api unggun, cerobong, panci, ledakan: benar dari segala arah |
| Bidangnya | 26 x 9,75 m sejajar jalan, mengikuti benda utama | 13 x 9,75 m di satu tempat, selalu berputar menghadap kamera |
| Memasang | `buatGas(renderer, { K, tinggi: x => medan.H(x, 0) })` | `buatGas(renderer, { K, pusat: [x, y, z], skala: 1 })` |
| Tiap bingkai | `gas.langkah(dt, xBenda)` | `gas.langkah(dt)` |
| `dari`, `ke`, `v` | meter, ruang dunia | meter, dihitung dari `pusat`: x ke samping, y ke atas |

Tambahkan `gas.mesh` ke adegan, lalu panggil `sumber` **tiap bingkai** selama sumbernya menyala, dan `langkah` sesudahnya:

```js
gas.sumber({ dari: [x0, y0], ke: [x1, y1], r: .3, v: [vx, vy], dorong: .5, asap: .5, debu: 0, uap: 0, api: 0 });
```

- `dari`, `ke`: sumbernya garis, bukan titik. Untuk benda yang bergerak isi letak di bingkai lalu dan sekarang; tanpa itu asapnya putus-putus saat kencang.
- `v`: kecepatan semburan. `dorong` 0 sampai 1: seberapa keras ia memaksa udara. Kecil = mengepul malas, besar = menyembur.
- Isinya: `asap` naik pelan, `debu` jatuh, `uap` naik dan cepat hilang, `api` naik paling cepat lalu berubah menjadi asap. Yang masuk akal 0,1 sampai 1,3.
- Paling banyak 24 sumber sekaligus. Di luar bidangnya tidak ada gas.
- `skala` (cara berdiri): besarnya bidang dan kerutannya, panci .3, api unggun 1. Angka di `sumber` tetap meter sungguhan, jadi resep yang dikecilkan dikalikan sendiri: ukurannya kali `skala`, kecepatannya kali akar `skala`. Contohnya di `src/api.js`.
- `alas` (cara berdiri): tinggi di bawah mana hanya ada api, bukan asap. Untuk api di atas kayu. Makin ke depan lapisannya, makin tinggi apinya mulai menyala, jadi pangkal kayunya tetap terlihat.
- `gas.terangi(x, y, z, warna, kuat, jarak)`: satu lampu yang mewarnai asapnya, di ruang dunia. Asap tidak membaca `PointLight`, jadi asap malam di dekat lampion butuh baris ini.

**Resep yang sudah dicoba.** Berdiri:

| Efek | Sumber |
|---|---|
| Api unggun | `await buatApi(adegan, renderer, K)`, lalu `api.perbarui(dt, waktu)` tiap bingkai. Lidahnya sekitar 1,5 m; `{ pusat, skala }` untuk tempat dan ukuran lain |
| Uap panci | `skala: .3`, `pusat` di permukaan airnya, sedikit di bawah bibir panci: `{ dari: [-.08, .04], ke: [.08, .04], r: .16, v: [0, 1.1], dorong: .35, uap: .5 }`, dan lampu terdekat `gas.terangi(x, y, z, '#ffb155', 1.6, 1.4)` |
| Kawah, kebakaran besar | `skala: 5`, bibir kawahnya 3 m di atas `pusat`: `{ dari: [-1.8, 3], ke: [1.8, 3], r: 1.5, v: [0, 3.6], dorong: .6, api: 1, asap: .7 }`. Asapnya melebar sampai belasan meter, jadi beri jarak pandang 30 m atau lebih |

Berjalan, `y` = tinggi tanah di titik itu:

| Efek | Sumber |
|---|---|
| Cerobong | `{ dari: [x, y + 2.4], r: .3, v: [.4, 2.2], dorong: .5, asap: .75 }` |
| Debu ban | kuat = min(1, slip x .13 + laju x .02); `r: .24 + .28 * kuat, debu: .3 + .95 * kuat`, semburan melawan arah putar roda |
| Jatuh | dua sumber ke kiri dan kanan dari titik sentuh, `v: [±(2.2 + 3.5k), 1.1 + k], dorong: .9, debu: .5 + .8k`, satu bingkai saja |
| Knalpot | sedikit saat diam (`asap: .1`), mengepul sesaat ketika gas baru diinjak (+.75 yang hilang dalam .4 detik) |
| Asap untuk benda di belakang jalan | bidang kedua: `buatGas(renderer, { tinggi: x => medan.H(x, -5), K, z: -5 })` |

**Ledakan**, sepersepuluh detik saja, lalu biarkan simulasinya bekerja. Contoh ini berdiri, jadi benar dari segala arah:

```js
const gas = buatGas(renderer, { K, pusat: [0, 0, 0], asap: '#8d8590' }), tanah = buatGumpalan(adegan, lapang, K); adegan.add(gas.mesh);
let umur = 0;
function perbaruiLedakan(dt) { umur += dt;
  if (umur < .1) {
    for (let i = 0; i < 7; i++) { const s = i / 6 * Math.PI, c = Math.cos(s), d = Math.sin(s); gas.sumber({ dari: [0, .3], ke: [c * .7, .3 + d * .7], r: .42, v: [c * 9, d * 8 + 1], dorong: .9, api: 1.7, asap: .5, debu: .4 }); }
    for (let i = 0; i < 6; i++) tanah.lempar(0, .3, sebar(-.6, .6), sebar(-5, 5), sebar(4, 9), sebar(-2, 3), sebar(.05, .16));
  }
  gas.langkah(dt); tanah.perbarui(dt); }
```

Bola api, lalu asap yang menggulung, lalu serpihan berjatuhan. Tambah lampu yang padam dalam .2 detik dan guncangan kamera.

## Api besar dan kecil

Pola `src/api.js` berlaku untuk tungku, obor, lilin, dan kebakaran:

1. **Bahan bakarnya terlihat**: kayu, arang, sumbu. Baranya berjenis `NYALA` di Blender.
2. **Lidah** `api: kuat` menyembur ke atas dari sela bahan bakar; **asap** dimulai dari ujung lidahnya, bukan dari kakinya.
3. `kuat` = 1 + napas pelan + kedip cepat, dari `derau(waktu)`. Angka itu dipakai lidah, percik, lampu, dan pendar.
4. **Lampu** `PointLight` jingga setinggi lidahnya, letaknya bergetar sedikit supaya cahaya di sekelilingnya terasa hidup.
5. **Tanahnya ikut**: batu berjelaga di sisi dalam, tanah gosong (`gosong: 1` di `buatLapang`).

Api yang lebih kecil: `buatApi(adegan, renderer, K, { pusat, skala: .4 })`, dan kayu, batu, percik, serta lampunya ikut mengecil (dicoba sampai .25). Terlalu putih = `api` di atas 1,3 atau sumbernya bertumpuk. Percik jangan dibuat dari kolom `udara`: itu mengisi seluruh udara, bukan keluar dari api.

**Api di depan benda gelap** harus penuh dan makin jingga, jangan kuning setengah tembus: kuning yang menggelap menjadi cokelat muda, dan kayunya tampak seperti kaca. Karena itu `pekat` tiap lapisan di `gas.js` hanya berlaku untuk asap, debu, dan uap, dan lapisan depannya lebih dingin. Api yang tipis tetap berwarna api; jangan dicampur dengan warna asap yang tidak ada di situ.

**Tampilan gas** ditentukan tiga hal di `TAMPIL` (`src/gas.js`): `smoothstep(.09, .4, isi)` = tajamnya tepi, `mix(sinar, smoothstep(.22, .5, sinar), .5)` = kuatnya dua nada, dan `tutup` = gumpalan yang membayangi dirinya sendiri ke arah matahari. Yang ketiga yang membuatnya bervolume. Yang boleh diubah tanpa menyentuh shader dikirim lewat pilihan `buatGas`: `lapis padam pudar kerut lidah nyala kuning putih` (artinya di atas berkas itu). Bila butuh yang belum ada, tambahkan sebagai pilihan yang nilai bawaannya tidak mengubah apa pun; jangan menulis simulasi baru.

## Air dan butir

`air.percik(x, y, z, vx, vy, vz, r)`: satu butir, hidup 1,5 detik, memanjang menurut kecepatannya. Paling banyak 420 butir hidup bersamaan.

| Efek | Tiap bingkai |
|---|---|
| Air mancur | 4 butir, `vy` 6 sampai 7, menyebar .5 sampai 1.2, `r` .015 sampai .05 |
| Roda masuk air | sudah ada; jumlahnya dari dalamnya roda dan lajunya |

`const g = buatGelembung(adegan, K)`, lalu `g.lepas(x, y, z, r)` satu per satu dan `g.perbarui(dt)` tiap bingkai: gelembung berjari-jari 1,2 sampai 8 cm. Yang besar naik lebih cepat, dan semuanya hilang di ketinggian 7,6 m. Lepaskan dari celah, mulut, atau retakan, bukan merata dari dasar.

`buatGumpalan(adegan, medan, K, jumlah)` lalu `lempar(x, y, z, vx, vy, vz, r)`: serpihan berjari-jari 3 sampai 16 cm. Memantul 36%, mengecil di setengah detik terakhir. Warnanya `bongkah` di konsep. `medan` boleh apa saja yang punya `H(x, z)`.

`udara: [warna, banyaknya, laju turun, terang]`, laju dalam meter per detik:

| Isi udara | Kolomnya |
|---|---|
| Serbuk sari | `['#fff2b0', .5, .12]` |
| Salju | `['#ffffff', 1, .9]` |
| Kunang-kunang | `['#ffe27a', .35, -.03, 3]`: laju negatif = naik, terang di atas 1 = menyala sendiri |
| Hujan | `['#cfe0ff', 1.6, 9, 1.3]`: laju di atas 3 digambar sebagai garis |

## Semburan jet

Empat lapis, dan itulah pola untuk semua efek besar:

1. **Inti**: bidang yang selalu menghadap kamera, biru keputihan di mulutnya, simpul terang yang berulang.
2. **Lidah api** dari gas: `api: 1.15`, lalu ekor `api: .62, asap: .2`.
3. **Lampu** jingga yang bergetar, diredupkan ke 0 saat mati.
4. **Akibatnya**: benda terdorong, kamera mundur, debu di bawahnya terusir, suaranya keras di awal lalu menetap.

## Biaya dan jalan mundur

- Gas: 14 putaran tekanan dan 4 lapis di komputer, 8 dan 2 di HP. Itu bagian termahal. Kurangi lapisnya dulu.
- Tanpa tekstur pecahan (HP lama), `buatGas` mengembalikan gas kosong: semuanya tetap jalan tanpa asap.
- `prefers-reduced-motion` mengurangi debu, serpihan, dan getaran api. Guncangan kamera juga sebaiknya ikut.
- Urutan gambar (`renderOrder`): bayangan sentuh .4, jejak .5, cermin genangan .6, muka kolam 1, percikan air 2, gas 3, berkas cahaya 3.5, butiran dan percik bara 4, gelembung 4.2, inti semburan 5. Efek tembus pandang yang baru dipasang di antaranya.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Api atau asap hanya benar dari depan, dari samping setipis kertas | Gasnya dipasang cara berjalan. Isi `pusat` |
| Asap putus-putus saat kencang | `dari` dan `ke` sama. Simpan letak bingkai lalu |
| Api atau uap terpotong garis mendatar | Sumbernya terlalu dekat tanah. Naikkan sedikit di atas `pusat`; di bawahnya taruh kayu, tungku, atau panci |
| Asap gelap padahal ada lampu di dekatnya | `gas.terangi` belum dipanggil |
| Uap menutupi pancinya | `skala` terlalu besar atau `uap` di atas .6 |
| Kayu di dalam api tampak seperti kaca kecokelatan | Apinya setengah tembus. Tipiskan lewat suhunya, bukan lewat tembusnya; lihat "Api di depan benda gelap" |
| Asap menempel seperti gambar | `tutup` atau dua nadanya dihilangkan, atau jumlah lapisnya satu |
| Semburan langsung hilang | `dorong` terlalu kecil, atau dipanggil satu bingkai saja |
| Efek baru tidak tampak sama sekali | Muka segitiganya membelakangi kamera. Coba `side: DoubleSide`; bila muncul, balik urutan titiknya |
| Jejak mendahului rodanya | Ujung pita harus ditulis tepat di titik sentuh tiap bingkai, bukan menunggu ruas berikutnya |
