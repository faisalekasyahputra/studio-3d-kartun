// Satu-satunya sumber angka kendaraan. Halaman, uji, dan Blender (model/bangun.py) membaca berkas ini, jadi gambar dan tabrakan selalu cocok.
// Ruang badan dalam meter: titik nol = badan saat diam, x ke depan, y ke atas, z ke kamera. Tanah ada di y = droop - R + .13.
//   geo    front, rear = x gardan | R = jari-jari roda | track = z roda | droop = y poros saat per terulur penuh | travel = langkah per | bed = [x belakang, x depan, y lantai] bak
//          depan (boleh kosong) = z roda depan; 0 = satu roda di tengah
//   badan  poligon tumbukan cembung [x, y], tiap poligon paling banyak 8 titik
//   kursi  [x, y, z, skala] telapak kaki sopir | slot = letak muatan di bak | cat = [utama, kedua, aksen], warna yang bisa diganti di halaman
//   tokoh  (boleh kosong) nama berkas di public/tokoh/, menggantikan sopir sederhana. Kendaraan bersetang: stang = [x, y, setengah jarak gagang], pijak = [x, y, setengah jarak pijakan kaki]
//   mesin, cengkeram = pengali; 1 = patokan | corong = [[x, y, z, arah x, arah y, jari-jari]] ujung knalpot (asap) | jet (boleh kosong) = [x, y, z] mulut semburan
const kotak = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const KENDARAAN = {
  kotak: {
    nama: 'Si Kotak', cat: ['#2f7df6', '#fff1cf', '#ff8a1f'],
    geo: { front: 1.2, rear: -1.2, R: .72, track: 1.04, droop: -.5, travel: .3, bed: [-1.98, -.42, .1] },
    massa: 830, I: 930, pusat: [.12, -.2], mesin: 1, cengkeram: 1, corong: [[-2.12, -.12, .5, -1, .12, .07]], jet: [-2.05, .5, 0],
    kursi: [.42, .2, .1, .74], slot: [[-1.6, .27], [-.82, .27]],
    badan: [[[-.34, -.16], [1.86, -.16], [1.94, .5], [1.56, 1.78], [-.34, 1.78]], kotak(-2.08, -.34, -.14, .1), kotak(-2.08, -1.98, .1, .6)],
  },
};
