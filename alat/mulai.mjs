// Membuat proyek baru dari templat/. Folder tujuan harus belum ada atau kosong.
//   node alat/mulai.mjs <folder baru> ["Nama Proyek"]
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [folder, nama = 'Panggung Saya'] = process.argv.slice(2), T = fileURLToPath(new URL('../templat', import.meta.url));
if (!folder) { console.log('node alat/mulai.mjs <folder baru> ["Nama Proyek"]'); process.exit(1); }
const ke = resolve(folder), id = nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'panggung-saya';
if (existsSync(ke) && readdirSync(ke).length) { console.log(`${ke} sudah berisi. Pilih folder lain.`); process.exit(1); }
cpSync(T, ke, { recursive: true, filter: f => !['node_modules', 'dist', 'potret', '__pycache__'].includes(basename(f)) });
const ganti = (f, a, b) => { const p = join(ke, f), t = readFileSync(p, 'utf8'); if (!t.includes(a)) throw Error(`${f}: tidak menemukan ${a}`); writeFileSync(p, t.replaceAll(a, () => b)); }, aman = nama.replace(/[<>&]/g, '');
for (const f of ['index.html', 'keliling.html']) ganti(f, '<title>Panggung Saya</title>', `<title>${aman}</title>`); ganti('package.json', '"panggung-saya"', `"${id}"`); ganti('package-lock.json', '"panggung-saya"', `"${id}"`); ganti('KARTU-GAYA.md', 'Panggung Saya', aman);
console.log(`Jadi: ${ke.replaceAll('\\', '/')}\n\nLanjutkan di folder itu:\n  npm install\n  npm run dev        lalu buka alamat yang dicetaknya\n\nSebelum membuat apa pun, isi KARTU-GAYA.md.`);
