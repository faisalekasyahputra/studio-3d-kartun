// Memeriksa alat yang dibutuhkan skill ini dan menyebut tautan unduh yang belum ada. Tidak memasang apa pun.
//   node alat/cek.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const jalan = (c, ...a) => { const r = spawnSync(c, a, { encoding: 'utf8', timeout: 30000, windowsHide: true }); return r.status === 0 ? (r.stdout + r.stderr).trim() : ''; };
const versi = t => /\d+(\.\d+)+/.exec(t)?.[0] || '', pertama = L => L.find(f => f && existsSync(f));
const BF = 'C:/Program Files/Blender Foundation', blender = [process.env.BLENDER, ...(existsSync(BF) ? readdirSync(BF).filter(d => /^Blender/.test(d)).sort((a, b) => /4\.5/.test(b) - /4\.5/.test(a)).map(d => `${BF}/${d}/blender.exe`) : []), '/Applications/Blender.app/Contents/MacOS/Blender', 'blender'].filter(Boolean).find(f => jalan(f, '--version'));
const python = [['python'], ['python3'], ['py', '-3']].find(([c, ...a]) => jalan(c, ...a, '--version').startsWith('Python 3')), pustaka = python && ['numpy', 'PIL', 'scipy'].filter(m => !jalan(python[0], ...python.slice(1), '-c', `import ${m}; print(1)`));
const chrome = pertama([process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']);
const vN = process.versions.node, vB = blender ? versi(jalan(blender, '--version')) : '', vG = versi(jalan('git', '--version')), vP = python ? versi(jalan(...python, '--version')) : '';

const L = [   // [ada?, nama, guna, tautan atau catatan]
  [+vN.split('.')[0] >= 22, `Node.js ${vN}`, 'menjalankan panggung dan mengemas model (wajib)', 'butuh versi 22 ke atas: https://nodejs.org/en/download'],
  [!!vG, `Git ${vG}`, 'menyimpan riwayat proyek', 'https://git-scm.com/downloads'],
  [!!chrome, 'Chrome atau Edge', 'memotret panggung untuk diperiksa', 'https://www.google.com/chrome/'],
  [!!blender, `Blender ${vB}`, 'membentuk dan memanggang model 3D', 'https://www.blender.org/releases/4-5/ (pilih 4.5 LTS)'],
  [!!python && !pustaka.length, `Python ${vP}`, 'mengolah ikon, tekstur, dan gambar suara', python ? `pustaka belum ada: ${python.join(' ')} -m pip install numpy pillow scipy` : 'https://www.python.org/downloads/ lalu: python -m pip install numpy pillow scipy'],
];
for (const [ada, nama, guna, cari] of L) console.log(`${ada ? 'ADA  ' : 'BELUM'}  ${nama.trim().padEnd(20)} ${guna}${ada ? '' : '\n         -> ' + cari}`);
if (blender) console.log(`\nBlender: ${blender}${vB.startsWith('4.5') ? '' : '\nSkrip model hanya pernah diuji dengan Blender 4.5 LTS; versi lain mungkin berbeda.'}`);
console.log('\nBoleh tidak ada: pembuat gambar AI yang menerima gambar acuan (ikon, konsep) dan akun Meshy (tokoh 3D, berbayar).');
process.exit(L[0][0] ? 0 : 1);
