# Gambar: konsep, ikon, tekstur

Pakai alat pembuat gambar apa pun yang tersedia, asalkan **menerima gambar acuan**. Tanpa acuan, tiap gambar bergaya sendiri dan hasilnya tampak seperti tempelan. Bila tidak ada, sebutkan ke pengguna; semua yang ada di templat dibuat tanpa gambar, jadi pekerjaannya tetap jalan.

Prompt siap pakai: [prompt.md](prompt.md). Ganti isinya, pertahankan kalimat gayanya.

## Aturan

- Satu gambar 1 sampai 3 menit. Kirim beberapa bersamaan, jangan mengulang sebelum yang pertama selesai.
- Sebut di prompt gambar mana acuan bentuk dan mana acuan gaya.
- **Lihat tiap hasil sebelum dipakai:** jumlah bendanya benar, tidak ada tulisan yang muncul sendiri, tidak ada merek, latarnya sungguh polos.
- Simpan gambar mentah di `model/sumber/` beserta promptnya. Prompt itulah yang membuat gambar berikutnya tetap satu keluarga.
- **Gambar datar tidak dipakai sebagai benda di dunia 3D.** Awan, matahari, dan pohon dari gambar tampak aneh begitu kamera bergerak. Buat bentuknya dari kode.

| Butuh | Acuan | Prompt | Lanjutannya |
|---|---|---|---|
| Tokoh | tidak ada, atau tokoh sebelumnya | A | lembar putar, [tokoh.md](tokoh.md) |
| Lembar putar | konsep terpilih | B | Meshy |
| Raut muka, pose baru | konsep terpilih | C, D | patokan animasi, gambar promosi |
| Ikon pertama, selembar | tidak ada | E | potong tiap ikon, lalu `alat/ikon.py` |
| Satu ikon tambahan | lembar ikon pertama | F | `alat/ikon.py` |
| Tekstur | tahap 1 untuk tahap 2 | G lalu H | `alat/tekstur.py bahan` |
| Goresan krayon atau kuas | tidak ada | I | `alat/tekstur.py goresan` |
| Konsep benda atau kendaraan | foto dari pengguna | J | K: enam arah, acuan menulis kode Blender ([geometri.md](geometri.md)) |
| Konsep tempat baru | potret halaman | L | warna dan benda untuk `src/konsep.js` ([alam.md](alam.md)) |
| Selembar hiasan untuk satu konsep | potret halaman | M | acuan bentuk di `model/benda/` |

## Ikon

1. Buat gambarnya: satu benda, **latar putih polos**, garis tepi hitam tebal, siluet padat. Harus terbaca pada 48 piksel. Benda nyata yang jelas, bukan kilau, bintang, atau bola generik.
2. Lihat petak yang kosong: `python alat/ikon.py lihat`, hasilnya `potret/ikon.png`.
3. Masukkan, beberapa sekaligus dalam satu perintah:
   ```bash
   python alat/ikon.py tambah model/sumber/ikon/koin.png 0 model/sumber/ikon/mesin.png 1
   ```
   Alat ini membuang latar putih, memotong, dan menaruhnya di `src/ikon.webp` (8 kolom, petak 256 px).
4. Tampilkan. `--k` = kolom, `--b` = baris, dihitung dari 0. Angka terakhir di `calc` kedua adalah jumlah baris dikurangi 1; bila atlasnya baru satu baris, tulis `1`:
   ```css
   .ikon { display: inline-block; width: 2em; aspect-ratio: 1; vertical-align: middle;
     background: url(/src/ikon.webp) calc(var(--k) * 100% / 7) calc(var(--b, 0) * 100% / 1) / 800% auto; }
   ```
   ```html
   <button type="button" aria-label="Beli mesin, 120 koin"><i class="ikon" style="--k:1"></i> 120</button>
   ```

## Tekstur

Meminta langsung "kartun tetapi bertekstur" menghasilkan gambar yang terlalu ramai. Dua tahap:

1. **Versi datar** (prompt G): bentuk besar, tiga nada warna, hampir tanpa goresan.
2. **Digambar ulang dengan volume** (prompt H, hasil tahap 1 sebagai acuan): bentuk dan warna tetap, ditambah cahaya dan bayangan lembut.
3. ```bash
   python alat/tekstur.py bahan model/sumber/tekstur/batu.png public/tekstur/batu.webp
   ```
   Lihat `batu-ulang.jpg` di sebelahnya: ulangan 2 x 2, sambungannya tidak boleh terlihat. Hapus berkas itu sebelum rilis.

Tekstur tidak ditempel memakai UV di tanah yang dibuat dari kode; pakai posisi dunia di shader, dari tiga arah (triplanar), supaya tidak melar di tebing.
