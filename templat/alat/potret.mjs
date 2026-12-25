// Memotret halaman sungguhan di Chrome tanpa jendela, dengan profil sementara yang dihapus lagi (Chrome milikmu tidak tersentuh). Jalankan dulu: npm run dev
//   node alat/potret.mjs layar                       layar awal
//   node alat/potret.mjs keliling [derajat]          panggung keliling dari arah itu: 0 depan, 90 kanan, 180 belakang. --naik 7 = derajat di atas mendatar (35 dari atas), --jarak 9.5
//   node alat/potret.mjs jalan [detik]               panggung berjalan: menginjak gas selama itu (bawaan 4 detik), lalu memotret; --jet menyalakan semburan
//   node alat/potret.mjs dekat [derajat]             kendaraan dari dekat: 0 samping, 35 serong depan, 90 depan, 180 sisi seberang, -145 serong belakang. --jarak 4.5 untuk melihat sopirnya
//   node alat/potret.mjs benda <id> [derajat]        benda dari kolom `benda` di tepi jalan, dari dekat; sudutnya sama seperti `dekat`. Satu benda saja di tengah lapangan: keliling --benda <id>
//   node alat/potret.mjs ukur                        waktu menggambar satu bingkai (ms), jumlah panggilan gambar, dan segitiga, termasuk bayangan, cermin, dan gas. Pakai bersama --ukuran 1920x1080
//   node alat/potret.mjs js "<kode>"                 kode bebas di halaman: G = window.__game, T(ms) = tunggu, Q(q) = document.querySelector; nilai `return` dicetak
// Halaman: --konsep malam | --benda api (panggung keliling) | --port 5173 | --url ALAMAT lengkap untuk yang lain. Halaman tanpa window.__game: --tunggu 3 (detik sesudah terbuka), hanya untuk `layar` dan `js`
// Layar: --ukuran 1280x720 | --hp (812x375, sentuh) | --hp-tegak (375x812, sentuh) | --rapat 2 (piksel per titik; bawaan 1, HP 2) | --polos (hanya gambar 3D, tanpa tombol)
// Hasil: --ke FOLDER | --nama NAMA. Kode keluar bukan 0 bila ada galat di konsol. Chrome di tempat lain: isi variabel lingkungan CHROME dengan alamat programnya.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const arg = process.argv.slice(2), ada = k => arg.includes('--' + k), opsi = (k, d) => ada(k) ? arg[arg.indexOf('--' + k) + 1] : d, tidur = ms => new Promise(r => setTimeout(r, ms));
const [resep = 'layar', isi] = arg, sudut = (v, d) => (v === undefined || isNaN(v) ? d : +v) * Math.PI / 180, KE = resolve(opsi('ke', 'potret')), sentuh = ada('hp') || ada('hp-tegak');
const URL_ = opsi('url', `http://localhost:${opsi('port', 5173)}/${resep === 'keliling' || ada('benda') ? 'keliling.html' : ''}?${new URLSearchParams(['konsep', 'benda'].filter(ada).map(k => [k, opsi(k)]))}`);
const [w, h] = opsi('ukuran', ada('hp') ? '812x375' : ada('hp-tegak') ? '375x812' : '1280x720').split('x').map(Number);
const nama = opsi('nama', resep + (ada('hp') ? '-hp' : ada('hp-tegak') ? '-hptegak' : ''));
const RESEP = {
  layar: () => 'await T(1200);',
  keliling: () => `if (!G.lihat) throw Error('ini bukan panggung keliling'); G.maju(4); G.lihat(${+isi || 0}, ${+opsi('naik', 7)}${ada('jarak') ? ', ' + +opsi('jarak') : ''}); G.maju(.1);`,
  jalan: () => `G.maju(${+isi || 4}, { gas: true, jet: ${ada('jet')} }); return { x: Math.round(G.sim.x) + ' m', laju: Math.round(G.sim.laju * 3.6) + ' km/jam' };`,
  dekat: () => `const m=G.mobil.akar.position,a=${sudut(isi, 35)},r=${+opsi('jarak', 7.5)}; G.renderer.setAnimationLoop(null); G.kamera.position.set(m.x+Math.sin(a)*r,m.y+r*.24,Math.cos(a)*r); G.kamera.lookAt(m.x+.1,m.y+.6,0); G.renderer.render(G.adegan,G.kamera); await T(100);`,
  // Bidang dekat kamera dimajukan sampai tepat di depan bendanya: rumput dan semak yang menghalangi terpotong
  benda: () => `const q=G.hiasan.find(q=>q.id===${JSON.stringify(isi)}&&q.i===1); if(!q) throw Error('tidak ada di kolom benda konsep ini'); const B=new G.THREE.Box3().setFromObject(q.o),t=B.getCenter(new G.THREE.Vector3()),a=${sudut(arg[2], 20)},s=B.getSize(new G.THREE.Vector3()).length(),r=s*${+opsi('jarak', 1.9)}; G.renderer.setAnimationLoop(null); G.mobil.akar.visible=false; G.kamera.position.set(t.x+Math.sin(a)*r,t.y+r*.1,t.z+Math.cos(a)*r); G.kamera.lookAt(t); G.kamera.near=Math.max(.1,r-s*.6); G.kamera.updateProjectionMatrix(); G.renderer.render(G.adegan,G.kamera); await T(100);`,
  // readPixels memaksa kartu grafis selesai dulu, jadi waktunya sungguhan; autoReset = false supaya panggilan semua gambar dijumlahkan, bukan hanya yang terakhir
  ukur: () => `const r=G.renderer,gl=r.getContext(),t=[]; G.maju(2); r.info.autoReset=false; for(let i=0;i<60;i++){ r.info.reset(); const a=performance.now(); G.perbarui(1/60); r.render(G.adegan,G.kamera); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); t.push(performance.now()-a); } t.sort((a,b)=>a-b); return { tengah: +t[30].toFixed(1), terlambat: +t[54].toFixed(1), panggilan: r.info.render.calls, segitiga: r.info.render.triangles };`,
  js: () => isi,
};
if (!RESEP[resep]) { console.log('Resep: ' + Object.keys(RESEP).join(' | ')); process.exit(1); }
if (!await fetch(URL_).then(r => r.ok, () => false)) { console.log(`Tidak ada halaman di ${URL_}. Jalankan dulu: npm run dev (alamat lain: --port atau --url)`); process.exit(1); }
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => f && existsSync(f));
if (!exe) { console.log('Chrome tidak ditemukan. Unduh di https://www.google.com/chrome/ atau isi variabel lingkungan CHROME'); process.exit(1); }

mkdirSync(KE, { recursive: true });
const profil = mkdtempSync(join(tmpdir(), 'potret-chrome-')), c = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-component-update', '--disable-background-networking', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const mati = new Promise(r => c.once('exit', r)), alamat = await new Promise(r => c.stderr.on('data', d => { const m = /ws:\/\/\S+/.exec(d); if (m) r(m[0]); })), ws = new WebSocket(alamat); await new Promise(r => ws.onopen = r);
let n = 0, salah = 0, jatuh = 0; const tunda = {}, log = [], k = (method, params = {}, sessionId) => new Promise((r, j) => { tunda[++n] = [r, j]; ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) m.error ? tunda[m.id][1](Error(m.error.message)) : tunda[m.id][0](m.result);
  else if (m.method === 'Runtime.exceptionThrown') { jatuh ||= Date.now(); log.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); }
  else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) log.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600));
};
async function selesai(kode) { k('Browser.close').catch(() => {}); await Promise.race([mati, tidur(4000)]); c.kill(); try { rmSync(profil, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }); } catch { console.log('Profil sementara belum terhapus: ' + profil); } process.exit(kode); }
const batas = setTimeout(() => { console.log('HABIS WAKTU 2 menit', log.join('\n')); selesai(1); }, 120000);
const { browserContextId } = await k('Target.createBrowserContext'), { targetId } = await k('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId: s } = await k('Target.attachToTarget', { targetId, flatten: true });
const js = async x => { const r = await k('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
async function siap() {   // berhenti lebih awal bila vite menampilkan salah tulis atau halamannya jatuh, supaya sebabnya langsung terbaca
  if (ada('tunggu')) return js(`await T(${+opsi('tunggu') * 1000});`);
  for (const t0 = Date.now(); !await js('return !!window.__game'); await tidur(100)) {
    const tulis = await js(`const v = Q('vite-error-overlay')?.shadowRoot; return v ? ['.message', '.file', '.frame'].map(q => v.querySelector(q)?.textContent.trim()).filter(Boolean).join('\\n') : ''`); if (tulis) throw Error(tulis + (/syntax/i.test(tulis) ? '\nBaris tepatnya: node --check <berkas itu>' : ''));
    if (jatuh && Date.now() - jatuh > 1500) throw Error('halaman berhenti sebelum window.__game siap'); if (Date.now() - t0 > 30000) throw Error('window.__game tidak siap dalam 30 detik. Halaman lain? pakai --tunggu 3');
  }
  await js('await T(600);');
}
try {
  await k('Page.enable', {}, s); await k('Runtime.enable', {}, s);
  await k('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: +opsi('rapat', sentuh ? 2 : 1), mobile: sentuh }, s); if (sentuh) await k('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
  await k('Page.addScriptToEvaluateOnNewDocument', { source: 'window.T=ms=>new Promise(r=>setTimeout(r,ms)); window.Q=q=>document.querySelector(q);' }, s);
  for (let coba = 0; ; coba++) try { await k('Page.navigate', { url: URL_ }, s); await siap(); const v = await js(`const G=window.__game; ${RESEP[resep]()}`); if (v !== undefined) console.log(nama, JSON.stringify(v)); break; }
  catch (e) { if (coba > 2 || !/navigated or closed|context was destroyed/.test(e.message)) throw e; await tidur(1500); }   // vite memuat ulang halaman saat berkas baru berubah: ulangi dari awal
  if (ada('polos')) await js(`document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > * { visibility: hidden !important } canvas { visibility: visible !important }' }));`);
  const f = await k('Page.captureScreenshot', { format: 'jpeg', quality: 88 }, s), b = join(KE, nama + '.jpg'); writeFileSync(b, Buffer.from(f.data, 'base64')); console.log(b.replaceAll('\\', '/'));
} catch (e) { salah = 1; console.log('GALAT', e.message); }
clearTimeout(batas); console.log(log.length ? 'KONSOL ' + [...new Set(log)].slice(0, 8).join('\n') : 'konsol bersih'); selesai(salah || +!!log.length);
