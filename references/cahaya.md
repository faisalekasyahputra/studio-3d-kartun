# Cahaya, bahan, dan udara

Semua cahaya ada di `src/cahaya.js`. Benda dari kode, benda dari Blender, dan tokoh memakainya bersama, sehingga semuanya tampak berada di tempat yang sama.

## Susunannya

1. **Satu matahari** hangat dari samping depan. Hanya ia yang membuat bayangan.
2. **Langit** mengisi bagian teduh dengan warnanya sendiri, dan tanah memantul ke bagian bawah benda (`HemisphereLight`).
3. **Piringan matahari yang terlihat** ada di belakang, terpisah dari arah cahayanya. Tidak benar secara ilmu alam, tetapi itulah yang memberi dua hal sekaligus: benda terang dari depan, dan tepinya menyala dari belakang.
4. **Udara.** Kabut menebal menurut jarak, menghangat ke arah matahari, menipis ke atas.
5. **Pantulan.** Langit yang sama dijadikan peta lingkungan, jadi krom dan kaca memantulkan dunianya.
6. **`NeutralToneMapping`.** ACES dan AgX memudarkan warna kartun.

Tidak ada bloom selayar, vignette, atau butiran film. Bila gambarnya baru bagus sesudah diberi efek layar, cahayanya yang belum benar.

**Arah depannya tetap: kamera di +z, melihat ke -z.** Cahaya datang dari sana, piringan matahari di seberangnya. Di panggung berjalan itu selalu benar. Di panggung keliling, foto utama diambil dari sekitar 0 derajat; dari belakang benda memang lebih teduh.

## Dua nada

`film()` mengganti peralihan terang ke gelap yang biasa dengan yang sempit dan sedikit hangat di tengahnya, seperti kulit yang disorot:

```glsl
float t = dot(n, l) * .5 + .5 + goresan * .075;                        // goresan kuas menggeser batas terang
float k = smoothstep(.36, .92, t);                                     // sisi terang rata, sisi teduh rata
return k * mix(vec3(1.12, .9, .74), vec3(1.), smoothstep(.1, .75, k)); // batasnya hangat
```

Tepi menyala: `pow(1 - n·v, 3)`, hanya di sisi yang menghadap piringan matahari. Tanpa syarat arah itu seluruh benda dikelilingi garis putih dan tampak seperti stiker.

## Bahan untuk apa

| Benda | Pakai |
|---|---|
| Tanah dan batu | `bahanTanah(K, ...)` dan `bahanBatu(K)` di `src/tanah.js` |
| Dari kode: tanaman, serpihan, benda sederhana | `film({ ... })` |
| Bentuk three.js biasa (`BoxGeometry` dan sejenisnya) | `film({ color: '#b9713a', vertexColors: false })`. Tanpa `vertexColors: false` ia hitam, karena `film` membaca warna dari titiknya |
| Dari Blender | `buatBenda`, `buatKendaraan` di `src/model.js`; sudah memanggil `sinema()` |
| Bahan three.js mana pun, termasuk GLB dari tempat lain | `sinema(bahan)`: tambah tepi menyala dan kabut |
| Asap, api, percikan, langit | `ShaderMaterial` sendiri; sertakan potongan `UDARA` lalu akhiri dengan `udara(warna, titikDunia)` |

**Permukaan baru** tidak perlu gambar. Tulis coraknya sebagai GLSL yang mengubah `diffuseColor.rgb`; `vO` = titik di dunia, `vNO` = arah permukaannya, `hT` = tinggi relief dalam meter. Contohnya lantai batu:

```js
const paving = film({ kunci: 'paving', relief: 1, gores: .04, vertexColors: false, warna: `
  vec2 q = vO.xz * 2.2; q.x += .5 * mod(floor(q.y), 2.); vec2 s = floor(q), f = fract(q) - .5;
  float d = length(max(abs(f) - .3, 0.)) - .12, batu = smoothstep(.05, -.03, d), acak = fract(sin(dot(s, vec2(12.9, 78.2))) * 43758.5);
  diffuseColor.rgb = mix(vec3(.05, .05, .09), mix(vec3(.23, .22, .33), vec3(.42, .37, .48), acak), batu); hT = batu * (.05 + .02 * acak);` });
```

- Untuk tanah yang diinjak, coraknya ditulis di `bahanTanah` (`src/tanah.js`) supaya kedua panggung memakainya. Paving dan pasir bergaris sudah ada: `lantai: 'ubin'` atau `'pasir'` di konsep. Corak lain mengikuti pola yang sama.
- Pakai posisi dunia, bukan UV. Untuk permukaan yang menghadap ke mana-mana: `tiga(tekstur, vO * skala, vNO)`, tekstur dari tiga arah yang tidak melar di tebing.
- `tDerau` berisi empat derau: R lembut besar, G lembut sedang, B gumpalan bulat, A halus. Campur dua ukuran yang arahnya diputar supaya ulangannya tidak terlihat.
- Beri tiga warna per permukaan: utama, gelap, terang.
- Relief dari `hT` kasar bila coraknya halus, karena dihitung per blok 2 x 2 piksel. Untuk corak halus simpan kemiringannya di tekstur lalu isi `gN` (contoh: dedaunan di `src/tanaman.js`). Lunakkan juga di tempat permukaannya dilihat hampir sejajar, kalau tidak ia menjadi garis yang bergetar (contoh: baris `pasir` di `src/tanah.js`).
- Bahan dengan `kunci` sama memakai program shader yang sama. Beri kunci berbeda bila `warna`-nya berbeda.
- Angka negatif yang disisipkan ke GLSL sesudah tanda kurang menjadi `--` dan menggagalkan shader. Bungkus dengan kurung.

## Menyetel suasana

Semua angka di satu baris `src/konsep.js`. Kerjakan berurutan, potret sesudah tiap langkah:

1. `langit`: empat warna. Kaki langit paling terang, puncaknya paling pekat. Di bawah air terbalik: terang di atas, pekat di kejauhan.
2. `cahaya`: warna dan kuatnya, sampai sisi terang benda utama cerah tetapi tidak putih.
3. `teduh`: warnanya diambil dari puncak langit, dinaikkan sampai bagian gelap masih menampakkan bentuk.
4. `kabut`: warna kaki langit. Mulai di belakang benda utama, tebalnya sampai punggung terjauh hampir menyatu dengan langit.
5. `matahari`: piringannya ditaruh supaya terlihat di foto utama, rendah.

| Suasana | cahaya | teduh | kabut mulai, tebal | arah `dari` |
|---|---|---|---|---|
| Siang cerah | `#ffe2b2` 3.2 | `#b4d0ff` 1.15 | 42, 175 | tinggi (.62) |
| Salju pagi | `#ffe4cc` 3.35 | `#b2ccff` 1.4 | 26, 120 | sedang (.42) |
| Senja | `#ffc084` 3.5 | `#b48cf0` 1.05 | 34, 150 | rendah (.38) |
| Malam | `#a9c4ff` 1.55 | `#4a5fd0` .95 | 20, 105 | tinggi (.62) |
| Malam hujan | `#a9c4ff` 1.5 | `#5a6fd8` 1.05 | 14, 74 | tinggi (.62) |
| Dasar laut | `#fff4d8` 3 | `#6fcdf0` 1.35 | 9, 58 | hampir tegak (.9) |
| Mendung | `#dfe6f5` 1.8 | `#c3d0e8` 1.7 | 18, 90 | tinggi (.7) |

Baris terakhir hanya titik awal: belum dicoba sejauh yang lain.

**Malam** tidak dibuat dengan menggelapkan semuanya. Bulannya cukup terang untuk menunjukkan bentuk, langitnya gelap di puncak dan kebiruan di kaki langit, lalu satu sumber hangat menjadi pusat perhatian. Bintang muncul sendiri di langit yang gelap.

**Bawah air** terbaca dari lima hal, contohnya konsep `laut`: kabut biru yang cepat pekat, langit yang terang di atas dan pekat di kejauhan, jaring cahaya yang berjalan di semua benda (`riak: 1`), berkas cahaya dari permukaan (`berkas: 9`), dan gelembung yang keluar dari sebuah sebab ([efek.md](efek.md)). Mataharinya tetap hangat. Yang biru hanya isi bayangan dan kabutnya, supaya pasir dan karang tidak ikut membiru.

## Lampu di dalam adegan

- `PointLight` di kolom `benda` konsep: `[x, y, z, warna, kuat, jangkauan]`. Patokan lentera: `'#ffb155', 34, 15`. Letakkan **di depan** bendanya ke arah kamera, .6 m untuk lentera sampai 1,3 m untuk benda selebar gerobak. Tepat di dalamnya, yang terang hanya sisi yang tidak terlihat.
- Benda yang dipasang sendiri: `pasangNyala(benda, [x, y, z, warna, kuat, jangkauan])` di `src/butir.js` menempelkan lampu dan pendarnya sekaligus. Pendar saja: `buatPendar(warna, ukuran)`, satu gambar bundar yang menempel ke kamera.
- Api atau bohlamnya sendiri memakai jenis `NYALA` di Blender. Muka ini tidak terkena cahaya dan bayangan.
- Kaca di depan lampu: buram paling banyak .15 dan `depthWrite: false`, kalau tidak pendarnya tertutup.
- **Redupkan ke 0, jangan `visible = false`.** Menyembunyikan lampu mengubah jumlah lampu, dan semua shader disusun ulang: layar tersendat setengah detik.
- Sekitar empat lampu titik sekaligus. Bayangannya mahal (enam gambar tiap lampu), jadi di panggung keliling digambar sekali saja, dan bendanya sendiri tidak ikut supaya tidak menggelapkan sekelilingnya. Di panggung berjalan bayangan hanya dari matahari.

## Bayangan

Satu peta 2048 (HP 1024) yang hanya menutup sekitar 52 x 36 m di sekeliling benda utama dan mengikutinya. Lebih luas berarti lebih kabur.

- Tepinya lembut tanpa bintik: lima cicipan di setiap piksel, lalu delapan lagi hanya di tepi bayangannya. Tambahannya 0 sampai 2 milidetik pada 1920 x 1080. HP memakai bawaan three.js.
- Garis putus-putus di permukaan: naikkan `normalBias` (.045). Benda tampak melayang: turunkan.
- Tanah tidak ikut membuat bayangan, hanya menerima. Tanah yang membayangi dirinya sendiri bergaris di bibir tebing.
- **Bayangan sentuh**: noda gelap yang lembut di kaki setiap benda. Tanpa ini, benda yang diterangi lampu titik tampak melayang. `buatSentuh(adegan, lapang.H, [[x, z, putar, setengah panjang, setengah lebar], ...])`, sedikit lebih lebar dari kakinya. `keliling.js` memasangnya sendiri untuk benda utama dan isi kolom `tata`. Di tempat yang sangat terang nodanya terlalu hitam: ganti warnanya lewat kolom `sentuh`.

## Tanah basah

Basah terbaca dari tiga hal: tanahnya menggelap, genangannya memantul tajam, dan cahaya lampu memanjang ke arah mata. Ketiganya ada di `src/basah.js`. Di panggung keliling cukup mengisi `genang: [[x, z, setengah panjang, setengah lebar], ...]` di konsep. Di tempat lain:

```js
const lapang = buatLapang(adegan, K, { ...tanahBasah(K) }), cermin = buatCermin(adegan, K, { jari: lapang.jari });
cermin.perbarui([lampu]);   // tiap bingkai; empat PointLight pertama mendapat garis cahaya di tanah
```

Hanya untuk tanah rata, karena cerminnya satu bidang. Ia menggambar seluruh adegan sekali lagi, jadi pasang hanya bila tanahnya memang basah. Hujan (`udara` yang turun lebih dari 3 m per detik) memberi riak di genangan dengan sendirinya. Sisakan tanah kering atau lembap di antara genangan; bila semuanya tergenang ia terbaca sebagai danau.

## Tambahan bila konsepnya meminta

- **Berkas cahaya**: kolom `berkas` di konsep, atau `buatBerkas(adegan, K)` dari `src/laut.js`. Dibuat untuk bawah air. Di padang dan hutan malam ia tampak samar; untuk sinar yang menembus pohon atau jendela, perkuat dulu angka `.7` di akhir shadernya dan lihat gambarnya.
- **Udara bergetar** di atas api belum ada di templat: salin gambar layar ke tekstur, gambar ulang daerah di atas api dengan geseran kecil dari `tDerau` yang bergerak ke atas.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Benda gelap walau mataharinya kuat | `dari` menunjuk ke belakang. Komponen z-nya harus positif |
| Benda hitam legam | Bentuk three.js biasa tanpa warna titik. Beri `vertexColors: false` |
| Benda melayang | Belum ada bayangan sentuh |
| Api menjadi putih pucat | Terlalu terang untuk pemetaan nada. Kuat warnanya paling banyak 1,2, jenuhnya yang dinaikkan |
| Debu dan asap terlalu gelap | Isi teduhnya kurang; asap menembuskan cahaya, jadi teduhnya lebih terang daripada benda padat |
| Benda GLB tidak ikut berkabut | Belum dilewatkan `sinema()` |
| Benda dan latar menyatu | Tepi menyalanya mati (piringan matahari di depan?) atau kabut mulai terlalu dekat |
| Benda dari Blender menyatu dengan latar yang terang | Tepi bawaannya (.3) tenggelam. `tambal(bahan, 'tepi', s => { s.uniforms.uTepi.value = 1.1; })` dari `src/cahaya.js`; contohnya di `src/peti.js` |
