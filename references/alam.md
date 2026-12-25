# Alam: tanah, tanaman, langit, air

Semuanya dibuat kode saat halaman dibuka. Tidak ada model dan gambar yang diunduh, jadi dunia baru cukup satu baris data dan beberapa resep.

| Bagian | Berkas |
|---|---|
| Garis jalan yang dipakai fisika dan gambar | `src/jalan.js` |
| Tanah, tebing, batu, kolam, pegunungan | `src/medan.js` |
| Rumput, bunga, pohon, jamur, kaktus | `src/tanaman.js` |
| Kubah langit, matahari, bintang, awan | `src/langit.js` |
| Air | `src/air.js` |
| Warna dan jumlah semuanya | `src/konsep.js` |

## Lima lapis

Kedalaman datang dari susunan, bukan dari kabur lensa.

| Lapis | Letak (z) | Sifatnya |
|---|---|---|
| 1. Depan | 4 sampai 8 m di depan jalan | tanaman, sebagian terpotong tepi layar |
| 2. Panggung | -3 sampai 3 | jalan dan benda utama; paling tajam dan paling bersih |
| 3. Hiasan | -3 sampai -9 | bunga, semak, benda dari Blender |
| 4. Hutan | -9 sampai -62 | pohon, makin jauh makin besar dan makin pucat |
| 5. Kejauhan | cincin 125, 185, dan 255 m | tiga punggung berlapis kabut, lalu langit |

Bibir tebing di depan ditutup juntaian. Sambungan antara dua permukaan yang dibiarkan telanjang adalah tanda paling cepat bahwa sebuah dunia dibuat komputer.

## Tanah

`H(x, z)` di `src/medan.js` memberi tinggi tanah di titik mana pun, dan di z = 0 sama persis dengan jalan yang dipakai fisika. Apa pun yang diletakkan di dunia bertanya ke sana: `benda.position.y = medan.H(x, z)`.

- Dibuat per potongan 64 m, satu potongan per bingkai, dan dibuang di belakang. Karena itu tidak pernah tersendat.
- Titiknya rapat di dekat jalan (setengah meter) dan jarang di kejauhan.
- Arah permukaannya dihitung dari beda tinggi, bukan dari segitiganya, jadi sambungan antar potongan tidak terlihat.
- Warnanya dihitung per piksel dari derau: rumput tiga nada, jalan dengan alur roda, tebing berlapis mendatar, tanah yang menggelap di dekat air.

Bentuk dasarnya di `src/jalan.js`: `gelombang: [[tinggi, kerapatan], ...]`. Tiga gelombang cukup: bukit besar, gundukan, riak.

## Tanaman

Tiga alat, dan hampir semua yang tumbuh bisa dibuat dari ketiganya:

| Alat | Untuk |
|---|---|
| `gumpal(bola, [atas, bawah], { detail, benjol, baur, daun, tutup, gepeng })` | tajuk, semak, salju, batu, buah. Bola yang melebur: arah permukaannya dibaurkan di pertemuan dan celahnya digelapkan. `daun: 1` memberi gambar dedaunan, `tutup` = warna yang menempel di atas (salju, pasir) |
| `helai({ x, y, z, a, miring, bengkok, p, l, tebal, bentuk }, warna)` | rumput, daun, kelopak. Bertebal, bukan lembaran |
| `pipa(titik, jari, warna, ruas, sisi)` | batang, dahan, kaktus, sulur. `jari` boleh fungsi `(t, sudut)`: rusuk, benjolan, ujung membulat |

**Resep baru** adalah fungsi di `RESEP` yang mengembalikan daftar bentuk **setinggi 1 m dengan kaki di y = 0**. Contoh, karang untuk konsep bawah laut:

```js
karang: () => [gumpal([[0, .06, 0, .2]], ['#ff9d86', '#8a2f68'], { detail: 3 }), ...ring(6, (a, i) => {
  const p = .5 + (i % 3) * .22, m = .16 + (i % 2) * .16;
  return pipa([[Math.cos(a) * .05, 0, Math.sin(a) * .05], [Math.cos(a) * m * .8, p * .5, Math.sin(a) * m * .8], [Math.cos(a) * m * 1.5, p, Math.sin(a) * m * 1.5]],
    t => (.085 - .02 * t) * (1 + .16 * Math.sin(t * 26)) * Math.sqrt(Math.max(.05, 1 - Math.max(0, t - .85) ** 2 / .0226)), ['#ffb09a', '#b23a74'], 22, 10); })],
```

Lalu tanam di baris konsepnya: `['karang', 14, -2.9, -9, .5, 1.3]` = resep, jumlah per 64 m, z dekat, z jauh, tinggi terkecil, tinggi terbesar.

- `dekat` (parameter kedua resep) benar untuk tanaman di depan z = -16. Yang jauh cukup `detail: 2`.
- Yang bergoyang didaftarkan di `LENTUR`: rumput .24, pohon .035. Goyangnya terjadi di shader, jadi ribuan helai tidak membebani prosesor, dan rumput rebah saat ada yang lewat.
- Warna atas terang, warna bawah gelap dan **bergeser nada** (hijau ke biru, jingga ke merah), bukan sekadar lebih hitam.
- Ragam datang dari ukuran, putaran, dan sedikit warna tiap salinan. Satu bentuk cukup untuk satu jenis.
- Kelompokkan. Taburan yang rata terlihat seperti karpet; dua atau tiga ukuran berdekatan terlihat tumbuh.

**Konsep tanpa tanaman** (kota, pabrik, dalam ruangan) memakai kolom yang sama. Resepnya saja yang lain: tiang, pipa, tumpukan peti, papan. Benda yang rumit dibuat di Blender dan masuk kolom `benda`.

## Pegunungan

`punggung: ['kubah' | 'runcing' | 'meja', [atas, bawah] x 3]`. Tiga cincin mengelilingi kamera dan berputar pelan menurut jauhnya, jadi yang dekat bergeser lebih cepat. Bentuk baru, misalnya deretan gedung, cukup menambah satu fungsi di `bentuk` dan `naik` di `src/medan.js`.

Warna tiap lapis mendekati warna kaki langit. Sesudah kabut, lapis ketiga hampir menyatu dengannya.

## Langit dan awan

Kubah gradasi empat warna, piringan matahari, dan pendarnya. Warna langit yang sama dipakai pantulan air dan logam.

Awan adalah **volume**, bukan gambar: tiga bentuk dipahat sekali dari gabungan bola ditambah derau sel, dasarnya dibuat rata, lalu sinar yang menembusnya dihitung sekalian dan disimpan. Menggambarnya tinggal membaca, karena itu murah. `awan: [warna terang, warna teduh, banyaknya]`.

## Air

Air dihitung sebagai permukaan yang mengalir (persamaan air dangkal, petak sekitar 13 cm, 120 langkah per detik): roda yang masuk mendesaknya ke samping, ombaknya naik ke tepi lalu surut.

- Letaknya dicari sendiri di cekungan jalan. Seringnya: angka terakhir di kolom `air`.
- Warnanya menurut kedalaman: dangkal, dalam, dan keruh. Busa muncul di tempat airnya bergolak.
- Tepi jalan dinaikkan sedikit supaya airnya tertampung, dan tanah di dekatnya menggelap.
- Petak kering yang lebih tinggi menahan air. Tanpa aturan itu garis tepinya bertangga.

Memakainya untuk benda selain roda: beri `air.perbarui` daftar silinder `{ x, y, z, R, l, vx, w }`. Kaki, perahu, atau bola cukup didekati dengan silinder.

## Menjaga tetap ringan

- Semua yang berulang digambar sebagai satu `InstancedMesh` per jenis per potongan.
- HP: jumlah tanaman 55%, resolusi awan dan bayangan turun, langkah gas berkurang. Semuanya lewat satu pilihan `hemat`.
- Bila berat, kurangi berurutan: kerapatan piksel, jumlah rumput, jumlah pohon jauh, langkah awan. Jangan mengurangi kelima lapisnya.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Dunia terasa sepi dan datar | Lapis 1 atau 4 kosong. Isi keduanya sebelum menambah detail lain |
| Tanaman berjajar rapi | Rentang ukurannya terlalu sempit, atau jumlahnya terlalu banyak |
| Tanaman menembus benda | Bendanya belum ada di kolom `benda`; fungsi `terisi` di `src/medan.js` yang menjaga jaraknya |
| Bentuk pipa terlihat dari dalam | Urutan titiknya terbalik. Pakai `pipa` yang ada, jangan membuat selongsong sendiri |
| Garis tegak di pegunungan | Dua ujung cincinnya tidak bertemu. Deraunya harus berulang tepat satu putaran |
| Potongan tanah muncul tiba-tiba | `medan.siapkan(x)` tidak dipanggil tiap bingkai |
