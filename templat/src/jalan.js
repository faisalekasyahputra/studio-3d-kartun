// Garis jalan: satu sumber untuk fisika dan gambar, jadi roda selalu tepat menyentuh tanah yang terlihat.
import { acak, campur, landai } from './bantu.js';
export const DX = .5, POTONG = 64;   // jarak antar titik jalan, panjang satu potongan medan (meter)
export const JALAN = { benih: 11, gelombang: [[5.4, .031], [1.9, .1], [.26, .37]], lekat: 1, seret: .018 };   // gelombang [tinggi m, kerapatan rad/m]: bukit besar + gundukan + riak. lekat = cengkeraman, seret = hambatan gelinding

export function buatJalan(R = JALAN) {
  const r = acak(R.benih), fase = R.gelombang.map(() => r() * 6.283), kasar = x => R.gelombang.reduce((y, [t, k], i) => y + t * Math.sin(x * k + fase[i]), 0);
  const bentuk = x => x < 0 ? kasar(0) + landai(16, 46, -x) * 13 : campur(kasar(0), kasar(x), landai(9, 34, x));   // datar di titik awal, bukit penahan di belakangnya
  const tinggi = x => { const i = Math.floor(x / DX), a = bentuk(i * DX); return a + (bentuk((i + 1) * DX) - a) * (x / DX - i); };   // garis patah yang sama dengan rantai tumbukan
  return { R, tinggi, lereng: x => (tinggi(x + .25) - tinggi(x - .25)) / .5 };
}
