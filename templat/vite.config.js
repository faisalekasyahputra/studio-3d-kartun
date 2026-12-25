export default {
  base: './',   // alamat relatif: hasil bangun bisa ditaruh di folder mana pun
  server: { port: 5173, strictPort: true },   // port sudah dipakai program lain = berhenti dan mengatakannya, bukan diam-diam pindah lalu yang terfoto halaman orang lain. Port lain: npm run dev -- --port 5180
  build: { rolldownOptions: { input: ['index.html', 'keliling.html'] } },   // dua panggung; halaman baru ditambahkan di sini
};
