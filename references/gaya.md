# Gaya: nyata bahannya, kartun bentuknya

Satu kalimat yang dipegang di semua konsep: **bentuknya dilebihkan, bahannya jujur, geraknya menuruti gaya fisika.**

Kebanyakan hasil gagal karena salah menaruh dua kata itu. Bentuk nyata dengan warna kartun tampak seperti mainan murah. Bentuk kartun tanpa bahan nyata tampak seperti plastik. Pembagiannya tetap:

| | Yang nyata | Yang kartun |
|---|---|---|
| Bentuk | cara merakitnya: tebal pelat, baut, engsel, las, sambungan yang masuk akal | ukurannya: gemuk, tepi membulat, satu bagian kebesaran |
| Bahan | logam memantul, karet kusam, kayu berserat, kaca bening, kain berserabut | cat rata dua nada yang cerah, goresan kuas tipis sekali |
| Cahaya | satu sumber, bayangan jatuh, langit mengisi bayangan, logam memantulkan langit | peralihan terang ke gelap sempit, tepi menyala |
| Alam | bervolume, digoyang angin, memudar menurut jarak | bentuk halus seperti tanah liat, warna segar |
| Efek | asap, api, air, debu dihitung geraknya | tepinya ditajamkan, warnanya dua nada |
| Gerak | massa, pegas, redaman, slip | sedikit dilebihkan, lalu ada gerak susulan |

## Angka gaya

**Proporsi**

- Satu bagian sengaja kebesaran, 1,3 sampai 1,6 kali ukuran asli: roda, lampu, kepala, atap, gagang. Satu saja per benda, dua paling banyak.
- Badan lebih pendek dan lebih gemuk dari aslinya, 0,75 sampai 0,85 kali panjangnya.
- Tokoh: kepala sekitar 45% tinggi badan, kaki dan tangan pendek tebal.
- Tidak ada tepi setajam pisau. Tepi pelat membulat 2 sampai 5% dari ukuran bagiannya.
- Siluetnya harus terbaca bila dihitamkan seluruhnya. Tidak terbaca berarti bentuknya yang diperbaiki, bukan warnanya.

**Benda punya watak.** Kendaraan punya wajah: lampu = mata, gril = mulut. Benda lain punya sikap: tiang yang sedikit bersandar, kepala yang menunduk, perut yang menggembung.

**Warna**

- Tiga sampai empat warna per benda: utama, utama gelap, kedua yang terang (krem lebih baik daripada putih), satu aksen kecil.
- Cat rata. Goresan kuas mengubah terang warna hanya 5 sampai 9%. Lebih dari itu tampak kotor.
- Bayangan tidak pernah hitam atau abu-abu, tetapi bernada warna langitnya.
- Kotor hanya di tempat yang masuk akal: debu naik dari bawah, mengendap di celah, cat terkelupas tipis di sudut.

**Cahaya.** Satu cahaya hangat dari samping depan, isi bayangan sejuk, tepi menyala ke arah matahari yang terlihat di belakang. Udaranya kelihatan: kabut hangat, butiran melayang. Rinciannya di [cahaya.md](cahaya.md).

**Dunia.** Lima lapis dari depan ke belakang. Semua benda berbentuk 3D sungguhan; awan, matahari, dan pohon dari gambar datar langsung ketahuan begitu kamera bergerak.

## Kartu gaya

Isi `KARTU-GAYA.md` di folder proyek **sebelum** membuat bentuk pertama. Bila pengguna sudah menyebut konsepnya, isi sendiri semuanya, tunjukkan dalam beberapa baris, lalu mulai; tanyakan hanya yang benar-benar tidak bisa ditebak.

Contoh terisi untuk "pasar malam sehabis hujan":

```
Tempat dan waktu: gang pasar malam, baru saja hujan
Tiga kata: hangat, lembap, ramai
Benda utama: gerobak mi
Cahaya datang dari: lampion di atas gerobak (kunci), langit biru sesudah hujan (isi)
Langit: #050822 #101d55 #284089 #8db2ff
Lapis: 1 payung gelap basah | 2 jalan becek dan gerobak | 3 lapak lain, tiang lampion | 4 atap rumah berkabut | 5 langit, awan sisa hujan
Kebesaran: panci. Kekecilan: roda gerobak. Sikap: gerobak sedikit doyong ke arah pembeli
Bagian besi yang bekerja: engsel tutup panci, jari-jari roda, rantai gantungan lampion
Efek: uap dari panci (saat tutup terbuka), genangan beriak (saat roda lewat), asap tungku (selalu)
Hidup sendiri: lampion berayun, uap naik, tetes dari ujung payung
```

## Membawa gaya ke konsep lain

Gaya disimpan di modul, konsep disimpan di data. Yang berubah saat pindah konsep hanya ini:

| Berubah | Tempatnya |
|---|---|
| Warna langit, cahaya, kabut, tanah, air | satu baris di `src/konsep.js` |
| Tanaman, atau yang menggantikan tanaman (karang, jamur, papan reklame) | resep di `src/tanaman.js`, benda di `model/benda/` |
| Bentuk kejauhan: kubah, runcing, meja, atau gedung | kolom `punggung`, atau bentuk baru di `src/medan.js` |
| Benda utama | `model/benda/<id>.py` atau `model/kendaraan/<id>.py` |
| Efek apa keluar dari mana | `perbarui()` di `src/efek.js` |

Yang **tidak** berubah: dua nada cat, sapuan kuas, tepi menyala, kabut hangat menurut jarak, cara melebihkan bentuk, cara memanggang bahan, cara asap dan air dihitung, dan cara daun bergoyang. Itulah tanda tangannya. Bila sebuah konsep terasa butuh mengubah salah satunya, tunjukkan gambarnya dan tanyakan dulu.

Empat contoh sudah ada di templat (`?konsep=padang`, `salju`, `gurun`, `malam`). Buka keempatnya berdampingan: tempatnya berbeda jauh, pembuatnya terasa sama.

## Memeriksa dengan mata

Potret, lalu jawab satu per satu. Satu jawaban "tidak" berarti diperbaiki dulu.

1. Dikecilkan sampai 200 piksel, benda utamanya langsung terlihat?
2. Ada satu bagian yang jelas kebesaran?
3. Bisa menunjuk dari mana cahayanya datang?
4. Bayangannya berwarna, bukan abu-abu?
5. Logam, karet, dan kayu bisa dibedakan tanpa melihat bentuknya?
6. Ada tepi menyala yang memisahkan benda dari latarnya?
7. Kelima lapis ada, dan yang jauh lebih pucat dari yang dekat?
8. Setiap efek jelas keluar dari sesuatu?
9. Ada yang bergerak walau tidak disentuh?
10. Diletakkan di sebelah gambar konsep lain, terasa dari tangan yang sama?

## Tanda melenceng

| Tampak | Sebabnya | Obatnya |
|---|---|---|
| Mainan plastik | semua bahan sama kilapnya | bedakan kekasaran per bahan, panggang celah dan debu |
| Kendaraan atau benda "biasa saja" | proporsinya masih asli | tentukan satu bagian yang kebesaran, naikkan sampai terasa lucu |
| Coretan krayon di mana-mana | goresan di atas 10% | turunkan `gores`, biarkan catnya rata |
| Tempelan | ada gambar datar di dunia 3D | ganti dengan bentuk dari kode |
| Gambar pudar, warna mati | pemetaan nada ACES atau AgX | `NeutralToneMapping` |
| Kerikil poligon | bayangan per muka (`flatShading`) | normal halus, tepi membulat |
| Efek seperti stiker | partikel bergambar asap | gas yang dihitung ([efek.md](efek.md)) |
| Boneka foto | bulu, pori, dan kilap kulit di tokoh | warna rata, kulit menyatu ([tokoh.md](tokoh.md)) |
| Ungu neon dan cahaya di semua tempat | cahaya tanpa sumber | hapus, kembali ke satu sumber |
