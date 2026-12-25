# Efek: asap, api, debu, air, serpihan

Tiga aturan:

1. **Setiap efek keluar dari sesuatu**, dan besarnya dibaca dari kejadian yang sama dengan geraknya: slip ban, kuatnya jatuh, dalamnya roda di air, injakan gas. Efek yang selalu sama besar terasa tempelan.
2. **Geraknya dihitung, tampilannya kartun.** Asap sungguh mengalir dan menggulung, tetapi tepinya ditajamkan dan warnanya dua nada.
3. **Satu kejadian = beberapa lapis.** Jatuh: hempasan debu ke dua sisi, serpihan yang memantul, layar terguncang, bunyi, lalu badan mengayun. Masing-masing kecil.

## Mana memakai apa

| Efek | Caranya | Berkas |
|---|---|---|
| Asap, debu, uap, api | satu simulasi gas di kartu grafis | `src/gas.js` |
| Percikan, air mancur, hujan ringan | butir air dengan gravitasi dan hambatan udara | `air.percik` di `src/air.js` |
| Serpihan tanah, batu, salju | bentuk 3D yang memantul lalu mengecil | `tanah.lempar` di `src/efek.js` |
| Jejak ban, tapak, bekas gosong | pita yang menggelapkan tanah di bawahnya | `buatJejak` |
| Serbuk sari, salju turun, bara, kunang-kunang | butiran melayang di sekitar kamera | kolom `udara` di `src/konsep.js` |
| Semburan jet | inti bercahaya + api dari gas + lampu | `buatJet` |

Semuanya disambungkan di `perbarui()` di `src/efek.js`. Efek baru = menambah sumber di sana.

## Gas

Panggil **tiap bingkai** selama sumbernya menyala. Meter, ruang dunia:

```js
gas.sumber({ dari: [x0, y0], ke: [x1, y1], r: .3, v: [vx, vy], dorong: .5, asap: .5, debu: 0, uap: 0, api: 0 });
```

- `dari`, `ke`: sumbernya garis, bukan titik. Untuk benda yang bergerak isi letak di bingkai lalu dan sekarang; tanpa itu asapnya putus-putus saat kencang.
- `v`: kecepatan semburan. `dorong` 0 sampai 1: seberapa keras ia memaksa udara. Kecil = mengepul malas, besar = menyembur.
- Isinya: `asap` naik pelan, `debu` jatuh, `uap` naik dan cepat hilang, `api` naik paling cepat lalu berubah menjadi asap. Yang masuk akal 0,1 sampai 1,3.
- Paling banyak 24 sumber sekaligus. Jendelanya 26 x 9,75 m mengikuti benda utama; di luar itu tidak ada gas.
- Lapisannya di jalur benda utama. Asap untuk benda di belakang: `buatGas(renderer, { tinggi: x => medan.H(x, -5), K, z: -5 })`, tambahkan `mesh`-nya ke adegan, lalu panggil `sumber` dan `langkah(dt, x)` tiap bingkai.

**Resep yang sudah dicoba** (`y` = tinggi tanah di titik itu):

| Efek | Sumber |
|---|---|
| Uap panci, napas dingin | `{ dari: [x, y + 1.1], r: .18, v: [.2, 1.8], dorong: .5, uap: .8 }` |
| Cerobong | `{ dari: [x, y + 2.4], r: .3, v: [.4, 2.2], dorong: .5, asap: .75 }` |
| Api unggun | `{ dari: [x - .3, y + .5], ke: [x + .3, y + .5], r: .42, v: [.5, 3.6], dorong: .45, api: 1.25 }` dan di atasnya `{ dari: [x, y + 2.3], r: .4, v: [0, 2], dorong: .12, asap: .4 }`. Tambah lampu jingga yang kuatnya bergetar |
| Debu ban | kuat = min(1, slip x .13 + laju x .02); `r: .24 + .28 * kuat, debu: .3 + .95 * kuat`, semburan melawan arah putar roda |
| Jatuh | dua sumber ke kiri dan kanan dari titik sentuh, `v: [±(2.2 + 3.5k), 1.1 + k], dorong: .9, debu: .5 + .8k`, satu bingkai saja |
| Knalpot | sedikit saat diam (`asap: .1`), mengepul sesaat ketika gas baru diinjak (+.75 yang hilang dalam .4 detik) |

**Ledakan**, sepersepuluh detik saja, lalu biarkan simulasinya bekerja:

```js
if (umur < .1) {
  for (let i = 0; i < 7; i++) { const s = i / 6 * Math.PI, c = Math.cos(s), d = Math.sin(s); gas.sumber({ dari: [x, y], ke: [x + c * .7, y + d * .7], r: .42, v: [c * 9, d * 8 + 1], dorong: .9, api: 1.7, asap: .5, debu: .4 }); }
  for (let i = 0; i < 6; i++) tanah.lempar(x, y, sebar(-.6, .6), sebar(-5, 5), sebar(4, 9), sebar(-2, 3), sebar(.05, .16));
}
```

Bola api, lalu asap yang menggulung, lalu serpihan berjatuhan. Tambah lampu yang padam dalam .2 detik dan guncangan kamera.

**Tampilannya** ditentukan tiga hal di `TAMPIL` (`src/gas.js`): `smoothstep(.09, .4, isi)` = tajamnya tepi, `mix(sinar, smoothstep(.22, .5, sinar), .5)` = kuatnya dua nada, dan `tutup` = gumpalan yang membayangi dirinya sendiri ke arah matahari. Yang ketiga yang membuatnya bervolume; jangan dibuang untuk menghemat.

## Air dan butir

`air.percik(x, y, z, vx, vy, vz, r)`: satu butir, hidup 1,5 detik, memanjang menurut kecepatannya. Paling banyak 420 butir hidup bersamaan.

| Efek | Tiap bingkai |
|---|---|
| Air mancur | 4 butir, `vy` 6 sampai 7, menyebar .5 sampai 1.2, `r` .015 sampai .05 |
| Hujan ringan | 4 butir di `y + 9`, `v: (-1.2, -9, 0)`, `r` .008 sampai .02, acak di sekitar kamera. Tambah gemercik: 1 butir kecil `vy: 1.5` di tanah |
| Roda masuk air | sudah ada; jumlahnya dari dalamnya roda dan lajunya |

`tanah.lempar(x, y, z, vx, vy, vz, r)`: serpihan berjari-jari 3 sampai 16 cm. Memantul 36%, mengecil di setengah detik terakhir. Warnanya `bongkah` di konsep.

`udara: [warna, banyaknya, laju turun, terang]`: serbuk sari `['#fff2b0', .5, .12]`, salju `['#ffffff', 1, .9]`, kunang-kunang `['#ffe27a', .35, -.03, 3]`. Laju negatif = naik, jadi bara api `['#ff9a3a', .4, -.6, 3]`. Terang di atas 1 = menyala sendiri.

## Semburan jet

Empat lapis, dan itulah pola untuk semua efek besar:

1. **Inti**: bidang yang selalu menghadap kamera, biru keputihan di mulutnya, simpul terang yang berulang.
2. **Lidah api** dari gas: `api: 1.15`, lalu ekor `api: .62, asap: .2`.
3. **Lampu** jingga yang bergetar, diredupkan ke 0 saat mati.
4. **Akibatnya**: benda terdorong, kamera mundur, debu di bawahnya terusir, suaranya keras di awal lalu menetap.

## Biaya dan jalan mundur

- Gas: 14 putaran tekanan dan 4 lapis di komputer, 8 dan 2 di HP. Itu bagian termahal. Kurangi lapisnya dulu.
- Tanpa tekstur pecahan (HP lama), `buatGas` mengembalikan gas kosong: semuanya tetap jalan tanpa asap.
- `prefers-reduced-motion` mengurangi debu dan serpihan menjadi setengah. Guncangan kamera juga sebaiknya ikut.
- Urutan gambar: jejak .5, percikan 2, gas 3, butiran 4, inti semburan 5.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Asap putus-putus saat kencang | `dari` dan `ke` sama. Simpan letak bingkai lalu |
| Api terpotong garis mendatar di tanah | Sumbernya terlalu dekat tanah. Naikkan setengah meter; di bawahnya taruh kayu atau tungku |
| Asap menempel seperti gambar | `tutup` atau dua nadanya dihilangkan, atau jumlah lapisnya satu |
| Semburan langsung hilang | `dorong` terlalu kecil, atau dipanggil satu bingkai saja |
| Efek baru tidak tampak sama sekali | Muka segitiganya membelakangi kamera. Coba `side: DoubleSide`; bila muncul, balik urutan titiknya |
| Jejak mendahului rodanya | Ujung pita harus ditulis tepat di titik sentuh tiap bingkai, bukan menunggu ruas berikutnya |
