// SATU BARIS = SATU KONSEP. Gayanya (nada cat, tepi menyala, kabut, gerak daun, asap, air) ada di modul lain dan sama untuk semua konsep.
// Yang berubah dari satu konsep ke konsep lain hanya data di sini. Itulah yang membuat dunia baru tetap terasa buatan studio yang sama.
//   langit     [puncak, tengah, kaki langit, sekitar matahari]
//   awan       [sisi terang, sisi teduh, banyaknya 0..1]
//   cahaya     [warna, kuat] matahari | teduh = [warna langit yang mengisi bayangan, kuat] | pantul = warna tanah yang memantul ke bagian bawah benda
//   dari       arah datangnya cahaya | matahari = arah piringan yang terlihat. Keduanya sengaja dipisah: cahaya datang dari samping depan supaya benda terbaca, piringannya di belakang supaya tepi menyala
//   kabut      [warna jauh, warna ke arah matahari, mulai (m), tebal (m)] | angin = kuatnya, 0..1. Daun, asap, dan butiran semuanya tertiup ke kiri (-x)
//   tanah, jalan, tebing = [utama, gelap, terang] | batu = [terang, gelap, penutup atas: lumut, salju, pasir]
//   punggung   bentuk pegunungan (tabel PUNGGUNG di tanah.js): kubah | runcing | meja | atap (deret atap kota), lalu tiga lapis [atas, bawah] dari dekat ke jauh
//   tanam      [resep di tanaman.js, jumlah per 64 m, z dekat, z jauh, tinggi terkecil, tinggi terbesar]. z negatif = di belakang jalan, positif = di depan kamera. Di panggung keliling jarak itu menjadi jarak dari pusat, dan baris z positif dilewati
//   bibir      juntaian di tepi tebing depan: [resep, jumlah per 64 m, panjang terkecil, terbesar]
//   air        [dangkal, dalam, keruh (makin besar makin cepat pekat), seringnya 0..1]
//   benda      model dari model/benda/ di sepanjang jalan: [id, tiap berapa meter, z, putar (derajat), cat [utama, kedua, aksen] atau null untuk warna aslinya, nyala [x, y, z, warna, kuat, jangkauan] bila ia sumber cahaya]
//   udara      butiran melayang: [warna, banyaknya, laju turun m/dtk (di atas 3 menjadi garis hujan), terang (di atas 1 = menyala sendiri)] | debu = warna debu ban | bongkah = warna gumpalan yang terlempar ban | jejak = warna yang menggelapkan tanah di bekas ban
// Boleh kosong:
//   lantai     'ubin' = jalan dan lapangannya paving, bukan tanah | 'pasir' = pasir bergaris riak
//   riak       di bawah air: kuatnya jaring cahaya yang berjalan di semua benda, 0..1 | berkas = banyaknya berkas cahaya yang turun dari permukaan
//   benih      susunan lain untuk tanaman, batu, dan bukitnya (bawaan 5). Dicoba dulu di alamat halaman: ?benih=7
//   garis      menimpa JALAN di jalan.js untuk konsep ini saja, misalnya { gelombang: [[2, .03]] } supaya jalannya lebih datar
//   genang     panggung keliling: genangan di tanah basah, [x, z, setengah panjang, setengah lebar] | sentuh = noda gelap di kaki benda, [warna, kuat 0..1]
//   utama, tata   panggung keliling: benda utamanya ('api' = api unggun, atau id di public/benda), dan benda dari resep yang diletakkan satu per satu, [resep, x, z, putar (derajat), tinggi]
export const KONSEP = {
  padang: {
    nama: 'Padang Semi',
    langit: ['#2176d2', '#74bdf0', '#ffe7c6', '#ffd68c'], awan: ['#fffaf1', '#b2c9ee', .75],
    cahaya: ['#ffe2b2', 3.2], teduh: ['#b4d0ff', 1.15], pantul: '#a3944e', dari: [.55, .62, .5], matahari: [.42, .2, -1],
    kabut: ['#c6e0f5', '#ffe7bb', 42, 175], angin: .75,
    tanah: ['#8bcb3c', '#4b9d35', '#c9de5a'], jalan: ['#dd9155', '#b06238', '#f3b880'], tebing: ['#a65f39', '#cb8250', '#63322a'], batu: ['#c4bcb0', '#7b748c', '#8cbf48'],
    punggung: ['kubah', ['#93d44b', '#3b9850'], ['#86ca78', '#4da177'], ['#9ad2b4', '#70b7a6']],
    tanam: [['rumput', 150, -2.7, -8, .3, .62], ['rumput', 26, 3.9, 7, .4, .7], ['bunga', 34, -2.8, -7, .5, .9], ['bungaJingga', 20, -3, -8, .5, .85], ['semak', 7, -4.2, -9, .8, 1.4], ['semak', 3, 4.6, 8, .7, 1], ['pohon', 6, -9, -22, 3.8, 5.6], ['pohonMekar', 4, -10, -30, 3.8, 5.8], ['pohon', 14, -24, -62, 4.5, 8], ['pohonMekar', 5, -30, -60, 5, 8]],
    bibir: ['juntai', 76, .5, .85], benda: [['lentera', 46, -3.5, -20]],
    air: ['#8fe3e6', '#1f8fa6', 2.6, .9], udara: ['#fff2b0', .5, .12], debu: '#dba878', bongkah: ['#8a4c28', '#b06a3e'], jejak: '#a8765c',
  },
  salju: {
    nama: 'Lembah Salju',
    langit: ['#3f7fd0', '#a9cdf2', '#ffe3dd', '#ffd3b8'], awan: ['#fff6f3', '#b4c4ea', .9],
    cahaya: ['#ffe4cc', 3.35], teduh: ['#b2ccff', 1.4], pantul: '#c9d4f2', dari: [.68, .42, .5], matahari: [-.36, .13, -1],
    kabut: ['#dbe6fa', '#ffe0d2', 26, 120], angin: .45, benih: 1,
    tanah: ['#f7faff', '#c3d5f4', '#ffffff'], jalan: ['#c9d3ea', '#94a6cb', '#e9effb'], tebing: ['#6d7a9e', '#8d9bc0', '#454f74'], batu: ['#9aa6c4', '#5b6588', '#f8fbff'],
    punggung: ['runcing', ['#e6eefd', '#8fa6d2'], ['#dfe8fa', '#a4b7de'], ['#e9eefb', '#bccaea']],
    tanam: [['gundukan', 16, -2.9, -9, .3, .7], ['gundukan', 6, 4, 8, .4, .8], ['rumputBeku', 30, -2.8, -8, .35, .6], ['semakSalju', 6, -4.4, -9, .8, 1.3], ['cemara', 7, -8, -20, 3.6, 6], ['cemara', 20, -22, -62, 5, 9], ['ranting', 3, -7, -16, 2.6, 3.8]],
    bibir: ['juntaiSalju', 70, .8, 1.15], benda: [['lentera', 46, -3.5, -20, ['#c8372f', '#fff2dc', '#ffb52e']]],
    air: ['#bfe9f5', '#4c8fc4', 1.8, .7], udara: ['#ffffff', 1, .9], debu: '#eef3ff', bongkah: ['#ffffff', '#cddcf6'], jejak: '#8fa3cf',
  },
  gurun: {
    nama: 'Gurun Senja',
    langit: ['#5a3a8c', '#e0617a', '#ffb765', '#ffd97a'], awan: ['#ffd3a0', '#a4588e', .55],
    cahaya: ['#ffc084', 3.5], teduh: ['#b48cf0', 1.05], pantul: '#c05a3c', dari: [.74, .38, .42], matahari: [.3, .09, -1],
    kabut: ['#f2a78a', '#ffc48e', 34, 150], angin: .6,
    tanah: ['#f2ab68', '#d67f56', '#ffd497'], jalan: ['#f6bd7c', '#d38a55', '#ffd9a2'], tebing: ['#b8503c', '#dd7a4a', '#7a2f3c'], batu: ['#d98a63', '#8a4558', '#f3ad6a'],
    punggung: ['meja', ['#d9694a', '#8f3f5e'], ['#d77a68', '#a0527e'], ['#e2987e', '#bb7196']],
    tanam: [['rumputKering', 70, -2.7, -9, .3, .6], ['rumputKering', 14, 3.9, 7, .35, .6], ['agave', 12, -3.2, -9, .5, 1], ['agave', 4, 4.4, 8, .5, .9], ['kaktus', 6, -5, -16, 1.8, 3.6], ['kaktus', 9, -18, -55, 3, 5.4], ['bungaJingga', 9, -3, -7, .4, .7]],
    bibir: ['juntaiKering', 34, .5, .8], benda: [['lentera', 46, -3.5, -20, ['#1f8a86', '#ffe2ae', '#ff5a3c']]],
    air: ['#7fdcc6', '#1c7f86', 2.2, .45], udara: ['#ffcf7a', .7, .05], debu: '#f0a56a', bongkah: ['#c96a42', '#e8965c'], jejak: '#b9765e',
  },
  malam: {
    nama: 'Hutan Malam',
    langit: ['#050822', '#101d55', '#284089', '#8db2ff'], awan: ['#6f88cf', '#1b2558', .5],
    cahaya: ['#a9c4ff', 1.55], teduh: ['#4a5fd0', .95], pantul: '#2b4560', dari: [.5, .62, .5], matahari: [-.3, .2, -1],
    kabut: ['#22387c', '#6d92e0', 20, 105], angin: .4,
    tanah: ['#4fa06a', '#2a6a66', '#86c98a'], jalan: ['#9a7f86', '#6a5a78', '#bda59c'], tebing: ['#5f5480', '#7d6f9c', '#383159'], batu: ['#8a8bb0', '#4a4875', '#5fae7a'],
    punggung: ['kubah', ['#3a7a8c', '#1f3c70'], ['#36609c', '#24407e'], ['#3f64ac', '#2f4c92']],
    tanam: [['rumput', 120, -2.7, -8, .3, .6], ['rumput', 22, 3.9, 7, .4, .7], ['jamur', 16, -2.9, -8, .35, .9], ['jamur', 4, 4.2, 7, .4, .7], ['bunga', 14, -2.9, -7, .45, .8], ['semak', 7, -4.2, -9, .8, 1.4], ['pohon', 7, -9, -22, 4, 6], ['pohon', 16, -24, -62, 5, 9]],
    bibir: ['juntai', 76, .5, .85], benda: [['lentera', 23, -3.5, -20, ['#6a3fa8', '#ffe9bf', '#ffb12e'], [1, 1.25, .6, '#ffb155', 34, 15]]],
    air: ['#6fb9e6', '#1d3f8a', 2.2, .8], udara: ['#ffe27a', .35, -.03, 3], debu: '#a99bc4', bongkah: ['#5a4668', '#8a7288'], jejak: '#7d6f94',
  },
  kampung: {
    nama: 'Kampung Hujan',
    langit: ['#0a0c30', '#1c2562', '#4c4a96', '#7f8fe0'], awan: ['#8d94d0', '#252a66', 1],
    cahaya: ['#a9c4ff', 1.5], teduh: ['#5a6fd8', 1.05], pantul: '#4a4060', dari: [-.5, .62, .55], matahari: [-.26, .15, -1],
    kabut: ['#343d82', '#6b76c8', 14, 74], angin: .35, benih: 4,
    tanah: ['#4d7a6a', '#2f5462', '#79a98a'], jalan: ['#7a7094', '#524970', '#9d92ac'], tebing: ['#5f5480', '#7d6f9c', '#383159'], batu: ['#8a8bb0', '#4a4875', '#5f9a7a'],
    punggung: ['atap', ['#453f80', '#2c2b66'], ['#4b4a92', '#363a78'], ['#5455a4', '#40488c']],
    lantai: 'ubin', garis: { gelombang: [[3.2, .031], [1.1, .1], [.12, .37]] }, genang: [[-.6, 1.9, 1.05, .7], [2.3, 1.7, .7, .45], [-2.5, .6, .5, .9], [.5, -2.3, 1.1, .5]],
    tanam: [['rumput', 60, -2.8, -8, .3, .55], ['rumput', 18, 3.9, 7, .35, .6], ['semak', 5, -4.4, -8, .7, 1.1], ['rumah', 3, -10, -13, 4.8, 5.8], ['rumahB', 3, -15, -18, 5, 6.2], ['rumahC', 4, -22, -28, 5.4, 6.8], ['rumah', 4, -34, -44, 6, 8], ['pohon', 3, -9, -20, 4, 5.4], ['pohon', 8, -24, -60, 5, 8]],
    bibir: ['juntai', 60, .45, .75], benda: [['lentera', 23, -3.5, -20, ['#b0384a', '#ffe9bf', '#ffb12e'], [1, 1.35, .75, '#ffa94a', 40, 15]]],
    utama: 'lentera', tata: [['bangku', 2.0, -.9, 20, .52], ['bangkuMerah', 2.5, .1, -15, .52], ['peti', -1.9, -1.5, 24, .62], ['peti', -2.7, -.6, -12, .56]],
    air: ['#6fb9e6', '#1d3f8a', 2.2, .9], udara: ['#cfe0ff', 1.6, 9, 1.3], debu: '#a99bc4', bongkah: ['#5a4668', '#8a7288'], jejak: '#7d6f94',
  },
  laut: {
    nama: 'Dasar Laut',
    langit: ['#e9fdff', '#8fe6f2', '#2fa6cf', '#d9fbff'], awan: ['#ffffff', '#bfe9f5', 0],
    cahaya: ['#fff4d8', 3], teduh: ['#6fcdf0', 1.35], pantul: '#e8d29a', dari: [.42, .9, .5], matahari: [.25, .52, -1],
    kabut: ['#45b9da', '#b4f1f7', 9, 58], angin: .5, benih: 11, lantai: 'pasir', riak: 1, berkas: 9, utama: 'peti-harta',
    tanah: ['#f0d8b8', '#d3bfa6', '#fbeed6'], jalan: ['#f8e1c4', '#e8cba4', '#fff3de'], tebing: ['#b79a72', '#d8bf90', '#7a6a62'], batu: ['#b9b4ac', '#6e7088', '#efdcae'], sentuh: ['#12384a', .6],
    punggung: ['kubah', ['#5fc3c9', '#2c7fae'], ['#57b9d2', '#2f8cba'], ['#5cc0da', '#3a9cc8']],
    tanam: [['anemon', 7, -3, -8, .35, .6], ['karangTanduk', 8, -3.8, -9, .6, 1.1], ['karangBiru', 5, -4, -9, .5, 1], ['karangOtak', 4, -4, -9, .5, 1], ['karangTabung', 5, -4, -9, .6, 1.1], ['karangTanduk', 3, 4.4, 8, .5, .8], ['karangTanduk', 5, -9, -24, 2.4, 3.8], ['karangBiru', 3, -9, -26, 2.2, 3.4], ['karangMeja', 5, -9, -28, 1.8, 3.2], ['kipasLaut', 5, -8, -22, 2, 3.4], ['rumputLaut', 11, -10, -26, 4, 6.5], ['rumputLaut', 30, -24, -52, 6, 9], ['lamun', 80, -2.9, -8, .35, .8], ['lamun', 22, 3.9, 7, .4, .7]],
    tata: [['kipasLaut', -2.75, -2.0, 24, 1.95], ['karangOtak', -2.15, -2.55, 40, .8], ['karangTabung', 2.75, -1.75, 10, 1.25], ['karangTanduk', 3.35, -.75, 70, .95], ['anemon', -2.75, .85, 0, .5], ['lamun', -3.15, .2, 0, .8], ['lamun', -2.5, -.75, 90, .7], ['lamun', 2.3, -2.5, 30, .85], ['karangBiru', 1.35, -3.0, 0, .9]],
    bibir: ['juntai', 76, .5, .85], benda: [],
    air: ['#8fe3e6', '#1f8fa6', 2.6, 0], udara: ['#eafcff', .5, -.03], debu: '#e8d5a4', bongkah: ['#c9b180', '#ead7a6'], jejak: '#c8b080',
  },
};
