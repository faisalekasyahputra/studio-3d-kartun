// Menyalin modul panggung ini ke proyek lain, beserta semua modul dan model yang dibutuhkannya. Berkas yang sudah ada di sana tidak pernah ditimpa.
//   node alat/ambil.mjs <folder kode> <folder publik> <modul atau benda...>
//   node alat/ambil.mjs ../webku/src/studio ../webku/public langit lapang api lentera
// Cara memasangnya sesudah disalin: references/uji.md, bagian "Memakai hasilnya di proyek lain".
import { cpSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const P = fileURLToPath(new URL('..', import.meta.url)), [kode, publik, ...minta] = process.argv.slice(2), isi = (f, akhir) => readdirSync(join(P, f)).filter(n => n.endsWith(akhir)).map(n => n.slice(0, -akhir.length));
const MODUL = isi('src', '.js').filter(n => !['main', 'keliling', 'panggung'].includes(n)), BENDA = isi('public/benda', '.glb'), salah = minta.filter(n => !MODUL.includes(n) && !BENDA.includes(n));
if (!minta.length || salah.length) { console.log(`${salah.length ? 'Tidak ada: ' + salah.join(' ') : 'node alat/ambil.mjs <folder kode> <folder publik> <modul atau benda...>'}\nModul: ${MODUL.join(' ')}\nBenda: ${BENDA.join(' ')}`); process.exit(1); }

const S = new Map();   // berkas di sini -> tujuannya
function modul(n) { const f = join(P, 'src', n + '.js'); if (S.has(f)) return; S.set(f, join(resolve(kode), n + '.js')); const t = readFileSync(f, 'utf8'); for (const [, m] of t.matchAll(/from '\.\/([\w-]+)\.js'/g)) modul(m); for (const [, b] of t.matchAll(/buatBenda\('([\w-]+)'/g)) benda(b); }
function benda(id) { modul('model'); S.set(join(P, 'public/benda', id + '.glb'), join(resolve(publik), 'benda', id + '.glb')); }
modul('konsep'); for (const n of minta) MODUL.includes(n) ? modul(n) : benda(n);
for (const [dari, ke] of S) { const kabar = !existsSync(ke) ? 'disalin' : readFileSync(ke).equals(readFileSync(dari)) ? 'sudah sama' : 'BEDA, tidak ditimpa'; if (kabar == 'disalin') cpSync(dari, ke); console.log(`${kabar.padEnd(20)}${ke.replaceAll('\\', '/')}`); }
const { three } = JSON.parse(readFileSync(join(P, 'package.json'), 'utf8')).dependencies; console.log(`\nButuh three ${three}: potongan shadernya mengikuti versi itu.`);
