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
| Dari kode: tanah, batu, tanaman, serpihan, benda sederhana | `film({ ... })` |
| Dari Blender | `buatBenda`, `buatKendaraan` di `src/model.js`; sudah memanggil `sinema()` |
| Bahan three.js mana pun, termasuk GLB dari tempat lain | `sinema(bahan)`: tambah tepi menyala dan kabut |
| Asap, api, percikan, langit | `ShaderMaterial` sendiri; sertakan potongan `UDARA` lalu akhiri dengan `udara(warna, titikDunia)` |

**Permukaan baru** tidak perlu gambar. Tulis coraknya sebagai GLSL yang mengubah `diffuseColor.rgb`; `vO` = titik di dunia, `vNO` = arah permukaannya, `hT` = tinggi relief dalam meter:

```js
const paving = film({ kunci: 'paving', relief: 1, gores: .04, vertexColors: false, warna: `
  vec2 q = vO.xz * 2.2; q.x += .5 * mod(floor(q.y), 2.); vec2 s = floor(q), f = fract(q) - .5;
  float d = length(max(abs(f) - .3, 0.)) - .12, batu = smoothstep(.05, -.03, d), acak = fract(sin(dot(s, vec2(12.9, 78.2))) * 43758.5);
  diffuseColor.rgb = mix(vec3(.05, .05, .09), mix(vec3(.23, .22, .33), vec3(.42, .37, .48), acak), batu); hT = batu * (.05 + .02 * acak);` });
```

- Pakai posisi dunia, bukan UV. Untuk permukaan yang menghadap ke mana-mana: `tiga(tekstur, vO * skala, vNO)`, tekstur dari tiga arah yang tidak melar di tebing.
- `tDerau` berisi empat derau: R lembut besar, G lembut sedang, B gumpalan bulat, A halus. Campur dua ukuran yang arahnya diputar supaya ulangannya tidak terlihat.
- Beri tiga warna per permukaan: utama, gelap, terang.
- Relief dari `hT` kasar bila coraknya halus, karena dihitung per blok 2 x 2 piksel. Untuk corak halus simpan kemiringannya di tekstur lalu isi `gN` (contoh: dedaunan di `src/tanaman.js`).
- Bahan dengan `kunci` sama memakai program shader yang sama. Beri kunci berbeda bila `warna`-nya berbeda.
- Angka negatif yang disisipkan ke GLSL sesudah tanda kurang menjadi `--` dan menggagalkan shader. Bungkus dengan kurung.

## Menyetel suasana

Semua angka di satu baris `src/konsep.js`. Kerjakan berurutan, potret sesudah tiap langkah:

1. `langit`: empat warna. Kaki langit paling terang, puncaknya paling pekat.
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
| Mendung | `#dfe6f5` 1.8 | `#c3d0e8` 1.7 | 18, 90 | tinggi (.7) |
| Bawah laut | `#bfeaff` 2.2 | `#2f8fc0` 1.3 | 8, 45 | hampir tegak (.9) |

Dua baris terakhir titik awal yang belum dicoba sejauh empat yang pertama.

**Malam** tidak dibuat dengan menggelapkan semuanya. Bulannya cukup terang untuk menunjukkan bentuk, langitnya gelap di puncak dan kebiruan di kaki langit, lalu satu sumber hangat menjadi pusat perhatian. Bintang muncul sendiri di langit yang gelap.

## Lampu di dalam adegan

- `PointLight` di kolom `benda` konsep: `[x, y, z, warna, kuat, jangkauan]`. Patokan lentera: `'#ffb155', 34, 15`. Letakkan **setengah meter di depan** bendanya ke arah kamera; tepat di dalamnya, yang terang hanya sisi yang tidak terlihat.
- Api atau bohlamnya sendiri memakai jenis `NYALA` di Blender. Muka ini tidak terkena cahaya dan bayangan, warnanya dipancarkan apa adanya.
- Pendar: satu gambar bundar yang menempel ke kamera (`Sprite`, menambah cahaya). `src/main.js` membuatnya untuk setiap benda yang menyala.
- Kaca di depan lampu: buram paling banyak .15 dan `depthWrite: false`, kalau tidak pendarnya tertutup.
- **Redupkan ke 0, jangan `visible = false`.** Menyembunyikan lampu mengubah jumlah lampu, dan semua shader disusun ulang: layar tersendat setengah detik.
- Sekitar empat lampu titik sekaligus, tanpa bayangan. Bayangan hanya dari matahari.

## Bayangan

Satu peta 2048 (HP 1024) yang hanya menutup sekitar 52 x 36 m di sekeliling benda utama dan mengikutinya. Lebih luas berarti lebih kabur.

- Garis putus-putus di permukaan: naikkan `normalBias` (.045). Benda tampak melayang: turunkan.
- Tanah tidak ikut membuat bayangan, hanya menerima. Tanah yang membayangi dirinya sendiri bergaris di bibir tebing.

## Tambahan bila konsepnya meminta

Belum ada di templat:

- **Berkas cahaya** di hutan atau jendela: tiga sampai enam bidang miring yang memudar di tepinya, menambah cahaya, searah `fArah`. Tipis saja, 5 sampai 8%.
- **Udara bergetar** di atas api: salin gambar layar ke tekstur, gambar ulang daerah di atas api dengan geseran kecil dari `tDerau` yang bergerak ke atas.

## Yang sering salah

| Gejala | Obat |
|---|---|
| Benda gelap walau mataharinya kuat | `dari` menunjuk ke belakang. Komponen z-nya harus positif |
| Api menjadi putih pucat | Terlalu terang untuk pemetaan nada. Kuat warnanya paling banyak 1,2, jenuhnya yang dinaikkan |
| Debu dan asap terlalu gelap | Isi teduhnya kurang; asap menembuskan cahaya, jadi teduhnya lebih terang daripada benda padat |
| Benda GLB tidak ikut berkabut | Belum dilewatkan `sinema()` |
| Benda dan latar menyatu | Tepi menyalanya mati (piringan matahari di depan?) atau kabut mulai terlalu dekat |
