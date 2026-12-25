# Alam: tanah, tanaman, langit, air

Semuanya dibuat kode saat halaman dibuka. Tidak ada model dan gambar yang diunduh, jadi dunia baru cukup satu baris data dan beberapa resep.

| Bagian | Berkas |
|---|---|
| Dunia keliling: tanah lapang, lalu hutan atau rumah di sekelilingnya | `src/lapang.js` |
| Dunia berjalan: jalan berbukit, tebing, kolam | `src/medan.js`, garis jalannya di `src/jalan.js` |
| Bahan tanah, paving, pasir, batu, pegunungan, cara menanam | `src/tanah.js` |
| Rumput, bunga, pohon, jamur, kaktus, karang, rumput laut, rumah, peti, bangku | `src/tanaman.js` |
| Kubah langit, matahari, bintang, awan | `src/langit.js` |
| Air mengalir | `src/air.js` |
| Genangan dan tanah basah | `src/basah.js` ([cahaya.md](cahaya.md)) |
| Bawah air: berkas cahaya, gelembung | `src/laut.js` ([cahaya.md](cahaya.md), [efek.md](efek.md)) |
| Warna dan jumlah semuanya | `src/konsep.js` |

## Lima lapis

Kedalaman datang dari susunan, bukan dari kabur lensa.

| Lapis | Panggung berjalan (z) | Panggung keliling (jarak dari pusat) | Sifatnya |
|---|---|---|---|
| 1. Depan | 4 sampai 8 | rumput dan benda di tepi lapangan, 3,5 sampai 8 m | sebagian terpotong tepi layar |
| 2. Panggung | -3 sampai 3 | tanah terinjak, jari-jari 3,4 m | benda utama; paling tajam dan paling bersih |
| 3. Hiasan | -3 sampai -9 | 3,5 sampai 18 m | bunga, semak, benda dari Blender |
| 4. Hutan | -9 sampai -62 | 16 sampai 66 m | pohon atau rumah, makin jauh makin besar dan makin pucat |
| 5. Kejauhan | cincin 125, 185, dan 255 m | sama | tiga punggung berlapis kabut, lalu langit |

Sambungan antara dua permukaan yang dibiarkan telanjang adalah tanda paling cepat bahwa sebuah dunia dibuat komputer. Karena itu bibir tebing ditutup juntaian, dan tepi tanah lapang tidak rata serta ditaburi kerikil.

## Satu baris, dua dunia

Baris yang sama di `src/konsep.js` mengisi kedua panggung. Arti tiap kolomnya tertulis di atas berkas itu.

- `tanam`: `['pohon', 6, -9, -22, 3.8, 5.6]` = resep, jumlah per 64 m, z dekat, z jauh, tinggi terkecil, tinggi terbesar. Di panggung keliling z menjadi jarak dari pusat, baris z positif dilewati, dan yang tinggi digeser lebih jauh supaya kamera tidak pernah masuk ke dalam pohon. Tiap baris punya acakannya sendiri: mengubah satu baris tidak menggeser tanaman di baris lain. Dua baris dengan resep yang sama harus berbeda z dekatnya, kalau tidak keduanya tumbuh di titik yang sama.
- `benih`: susunan yang lain untuk tanaman, batu, dan bukitnya. Ada semak yang menutup benda utama? Coba beberapa angka dulu di alamat halaman (`?benih=7`) atau saat memotret (`--benih 7`), lalu tulis yang paling bagus di konsepnya.
- `lantai`: `'ubin'` = jalan dan lapangannya paving, `'pasir'` = pasir bergaris riak.
- `riak` dan `berkas`: jaring dan berkas cahaya di bawah air.
- `garis`: menimpa bentuk jalan untuk konsep itu saja, misalnya lebih datar.
- `utama`: benda utama di panggung keliling, `'api'` atau id model.
- `tata`: benda yang diletakkan satu per satu di sekeliling benda utama, `['bangku', 2.0, -.9, 20, .52]` = resep, x, z, putar, tinggi.
- `genang`: genangan, untuk tanah basah.
- `sentuh`: warna dan kuatnya noda gelap di kaki benda, misalnya `['#12384a', .6]`.

## Tanah

`H(x, z)` memberi tinggi tanah di titik mana pun: `medan.H` di jalan, `lapang.H` di tanah lapang. Apa pun yang diletakkan di dunia bertanya ke sana: `benda.position.y = lapang.H(x, z)`.

- Di jalan, z = 0 sama persis dengan garis yang dipakai fisika. Dibuat per potongan 64 m, satu potongan per bingkai, dan dibuang di belakang. Karena itu tidak pernah tersendat.
- Titiknya rapat di dekat benda utama dan jarang di kejauhan. Arah permukaannya dihitung dari beda tinggi, bukan dari segitiganya, jadi sambungannya tidak terlihat.
- Warnanya dihitung per piksel dari derau: tiga nada, tepi yang tidak rata, tebing berlapis mendatar, tanah yang menggelap di dekat air dan di bawah pohon.
- Corak baru untuk tanah yang diinjak (papan kayu, pelat besi, lumpur retak) ditulis di `bahanTanah`, `src/tanah.js`, di sebelah paving dan pasir yang sudah ada.
- **Benda yang setengah terkubur** dimiringkan dan dibenamkan di halaman; modelnya sendiri tetap tegak. Tiga hal membuatnya tampak sudah lama di sana: timbunan di sekelilingnya (`gunduk: [[x, z, jari-jari, tinggi], ...]` di `buatLapang`, tinggi negatif = cekungan), tanah yang menggelap di kakinya, dan tanah yang tidak digambar di dalam rongganya (`discard`). Contohnya `TANAH` di `src/peti.js`.

Bentuk jalannya di `src/jalan.js`: `gelombang: [[tinggi, kerapatan], ...]`. Tiga gelombang cukup: bukit besar, gundukan, riak.

## Tanaman

Tiga alat, dan hampir semua yang tumbuh bisa dibuat dari ketiganya. Alat keempat untuk buatan manusia.

| Alat | Untuk |
|---|---|
| `gumpal([[x, y, z, r], ...], [atas, bawah], { detail, benjol, baur, daun, tutup, gepeng })` | tajuk, semak, salju, batu, buah. Bola yang melebur: arah permukaannya dibaurkan di pertemuan dan celahnya digelapkan. `daun: 1` memberi gambar dedaunan, `tutup` = warna yang menempel di atas (salju, pasir) |
| `helai({ x, y, z, a, miring, bengkok, p, l, tebal, bentuk }, [atas, bawah])` | rumput, daun, kelopak. Bertebal, bukan lembaran |
| `pipa([[x, y, z], ...], jari, [atas, bawah], ruas, sisi)` | batang, dahan, kaktus, sulur. `jari` boleh fungsi `(t, sudut)`: rusuk, benjolan, ujung membulat |
| `balok(w, h, d, x, y, z, [atas, bawah], { r, runcing, rx, ry, rz, nyala })` | peti, papan, dinding, atap. x, y, z = titik tengahnya. `nyala` membuatnya bercahaya sendiri, misalnya jendela |

**Resep baru** adalah fungsi di `RESEP` yang mengembalikan daftar bentuk **setinggi 1 m dengan kaki di y = 0, muka ke +z**. Contoh, karang sederhana (sembilan tanaman laut yang lebih lengkap sudah dipakai di konsep `laut`):

```js
karang: () => [gumpal([[0, .06, 0, .2]], ['#ff9d86', '#8a2f68'], { detail: 3 }), ...ring(6, (a, i) => {
  const p = .5 + (i % 3) * .22, m = .16 + (i % 2) * .16;
  return pipa([[Math.cos(a) * .05, 0, Math.sin(a) * .05], [Math.cos(a) * m * .8, p * .5, Math.sin(a) * m * .8], [Math.cos(a) * m * 1.5, p, Math.sin(a) * m * 1.5]],
    t => (.085 - .02 * t) * (1 + .16 * Math.sin(t * 26)) * Math.sqrt(Math.max(.05, 1 - Math.max(0, t - .85) ** 2 / .0226)), ['#ffb09a', '#b23a74'], 22, 10); })],
```

Lalu tanam di baris konsepnya: `['karang', 14, -2.9, -9, .5, 1.3]`.

- `dekat` (parameter kedua resep) salah untuk tanaman yang jauh; beri `detail` lebih rendah di situ. Patokannya, segitiga dekat dan jauh: semak 1.800 dan 700, pohon 6.400 dan 1.900. Tanpa beda: rumput 440, bunga 1.200, rumah 2.100. Di HP semua tanaman di `tanam` memakai yang jauh, jadi bentuk itu pun harus tetap dikenali: lihat dengan `--hp`.
- Yang bergoyang didaftarkan di `LENTUR`: rumput .24, pohon .035. Goyangnya terjadi di shader, jadi ribuan helai tidak membebani prosesor, dan rumput rebah saat ada yang lewat.
- Warna atas terang, warna bawah gelap dan **bergeser nada** (hijau ke biru, jingga ke merah), bukan sekadar lebih hitam.
- Ragam datang dari ukuran, putaran, dan sedikit warna tiap salinan. Satu bentuk cukup untuk satu jenis.
- Kelompokkan. Taburan yang rata terlihat seperti karpet; dua atau tiga ukuran berdekatan terlihat tumbuh.

**Konsep tanpa tanaman** (kota, pabrik, dalam ruangan) memakai kolom yang sama. Resepnya saja yang lain: tiang, pipa, tumpukan peti, papan, rumah.

- Buatan manusia berdiri rapi. Daftarkan resepnya di `BERJAJAR`: ia berjajar dan menghadap jalan atau pusat lapangan, tidak disebar acak.
- `kampung` contohnya: rumah tiga warna, bangku, peti, atap di kejauhan. Resep `rumah` tersusun dari sekitar 20 `balok`.
- Benda yang rumit atau dilihat dari dekat dibuat di Blender dan masuk kolom `benda`.

## Pegunungan

`punggung: ['kubah', [atas, bawah], [atas, bawah], [atas, bawah]]`. Tiga cincin mengelilingi kamera dan berputar pelan menurut jauhnya, jadi yang dekat bergeser lebih cepat. Bentuknya `kubah`, `runcing`, `meja`, atau `atap` (deret atap kota dengan jendela menyala).

Bentuk baru cukup satu isian di `PUNGGUNG`, `src/tanah.js`: `tinggi` tiap lapis, `garis` (satu puncak dilihat dari depan), `naik` (lerengnya dilihat dari samping), dan `warna` (coraknya, GLSL). Isian lainnya boleh kosong dan dijelaskan di atas tabel itu. Mulai dari menyalin yang paling mirip.

Warna tiap lapis mendekati warna kaki langit. Sesudah kabut, lapis ketiga hampir menyatu dengannya.

## Langit dan awan

Kubah gradasi empat warna, piringan matahari, dan pendarnya. Warna langit yang sama dipakai pantulan air dan logam. Bintang muncul sendiri di langit yang gelap.

Awan adalah **volume**, bukan gambar: tiga bentuk dipahat sekali dari gabungan bola ditambah derau sel, dasarnya dibuat rata, lalu sinar yang menembusnya dihitung sekalian dan disimpan. Menggambarnya tinggal membaca, karena itu murah. `awan: [warna terang, warna teduh, banyaknya]`. Kamera yang mengitari benda meminta awan di semua arah: `pasangLangit(adegan, renderer, K, hemat, { keliling: true })`.

## Air

Air dihitung sebagai permukaan yang mengalir (persamaan air dangkal, petak sekitar 13 cm, 120 langkah per detik): roda yang masuk mendesaknya ke samping, ombaknya naik ke tepi lalu surut.

- Letaknya dicari sendiri di cekungan jalan. Seringnya: angka terakhir di kolom `air`.
- Warnanya menurut kedalaman: dangkal, dalam, dan keruh. Busa muncul di tempat airnya bergolak.
- Tepi jalan dinaikkan sedikit supaya airnya tertampung, dan tanah di dekatnya menggelap.
- Petak kering yang lebih tinggi menahan air. Tanpa aturan itu garis tepinya bertangga.

Memakainya untuk benda selain roda: beri `air.perbarui` daftar silinder `{ x, y, z, R, l, vx, w }`. Kaki, perahu, atau bola cukup didekati dengan silinder.

Air ini hanya di panggung berjalan. Untuk benda diam di tanah basah pakai genangan (`src/basah.js`): lebih murah dan memantulkan seluruh adegan.

## Menjaga tetap ringan

- Semua yang berulang digambar sebagai satu `InstancedMesh` per jenis per potongan. Di tanah lapang yang tinggi dibagi enam arah, jadi yang di belakang kamera tidak digambar.
- HP: jumlah tanaman 55%, resolusi awan dan bayangan turun, langkah gas berkurang. Semuanya lewat satu pilihan `hemat`.
- Bila berat, kurangi berurutan: kerapatan piksel, jumlah rumput, jumlah pohon jauh, langkah awan. Jangan mengurangi kelima lapisnya.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Dunia terasa sepi dan datar | Lapis 1 atau 4 kosong. Isi keduanya sebelum menambah detail lain |
| Tanaman berjajar rapi | Rentang ukurannya terlalu sempit, atau jumlahnya terlalu banyak |
| Rumah miring atau menghadap ke mana-mana | Resepnya belum terdaftar di `BERJAJAR` |
| Tanaman menembus benda | Di jalan: bendanya belum ada di kolom `benda`. Di lapangan: `terisi(x, z)` belum menyebut tempat itu |
| Bentuk pipa terlihat dari dalam | Urutan titiknya terbalik. Pakai `pipa` yang ada, jangan membuat selongsong sendiri |
| Garis tegak di pegunungan | Dua ujung cincinnya tidak bertemu. Deraunya harus berulang tepat satu putaran |
| Potongan tanah muncul tiba-tiba | `medan.siapkan(x)` tidak dipanggil tiap bingkai |
| Pegunungan tidak ikut bergeser, ujungnya terlihat | `medan.ikuti(kamera)` atau `lapang.ikuti(kamera)` tidak dipanggil tiap bingkai |
