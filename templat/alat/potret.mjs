// Memotret halaman sungguhan di Chrome tanpa jendela, dengan profil terpisah (Chrome milikmu tidak tersentuh). Jalankan dulu: npm run dev
//   node alat/potret.mjs layar                       layar awal
//   node alat/potret.mjs jalan [detik]               menginjak gas selama itu (bawaan 4 detik), lalu memotret; --jet menyalakan semburan
//   node alat/potret.mjs dekat [derajat]             kendaraan dari dekat: 0 samping, 35 serong depan, 90 depan, 180 sisi seberang, -145 serong belakang. --jarak 4.5 untuk melihat sopirnya
//   node alat/potret.mjs benda <id> [derajat]        benda dari kolom `benda` konsep itu, dari dekat; sudutnya sama seperti `dekat`
//   node alat/potret.mjs js "<kode>"                 kode bebas di halaman: G = window.__game, T(ms) = tunggu, Q(q) = document.querySelector; nilai `return` dicetak
// Pilihan: --ukuran 1280x720 | --hp (812x375, sentuh) | --hp-tegak (375x812, sentuh) | --url http://localhost:5173/ | --ke FOLDER | --nama NAMA
// Kode keluar bukan 0 bila ada galat di konsol. Chrome di tempat lain: isi variabel lingkungan CHROME dengan alamat programnya.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const arg = process.argv.slice(2), ada = k => arg.includes('--' + k), opsi = (k, d) => ada(k) ? arg[arg.indexOf('--' + k) + 1] : d;
const [resep = 'layar', isi] = arg, URL_ = opsi('url', 'http://localhost:5173/'), KE = resolve(opsi('ke', 'potret')), sentuh = ada('hp') || ada('hp-tegak');
const [w, h] = opsi('ukuran', ada('hp') ? '812x375' : ada('hp-tegak') ? '375x812' : '1280x720').split('x').map(Number);
const nama = opsi('nama', resep + (ada('hp') ? '-hp' : ada('hp-tegak') ? '-hptegak' : ''));
const RESEP = {
  layar: () => 'await T(1200);',
  jalan: () => `G.maju(${+isi || 4}, { gas: true, jet: ${ada('jet')} }); return { x: Math.round(G.sim.x) + ' m', laju: Math.round(G.sim.laju * 3.6) + ' km/jam' };`,
  dekat: () => `const m=G.mobil.akar.position,a=${(isi === undefined || isNaN(isi) ? 35 : +isi) * Math.PI / 180},r=${+opsi('jarak', 7.5)}; G.renderer.setAnimationLoop(null); G.kamera.position.set(m.x+Math.sin(a)*r,m.y+r*.24,Math.cos(a)*r); G.kamera.lookAt(m.x+.1,m.y+.6,0); G.renderer.render(G.adegan,G.kamera); await T(100);`,
  benda: () => `const q=G.hiasan.find(q=>q.id===${JSON.stringify(isi)}&&q.i===1); if(!q) throw Error('tidak ada di kolom benda konsep ini'); const B=new G.THREE.Box3().setFromObject(q.o),t=B.getCenter(new G.THREE.Vector3()),a=${(+arg[2] || 20) * Math.PI / 180},r=B.getSize(new G.THREE.Vector3()).length()*${+opsi('jarak', 1.9)}; G.renderer.setAnimationLoop(null); G.mobil.akar.visible=false; G.kamera.position.set(t.x+Math.sin(a)*r,t.y+r*.1,t.z+Math.cos(a)*r); G.kamera.lookAt(t); G.renderer.render(G.adegan,G.kamera); await T(100);`,
  js: () => isi,
};
if (!RESEP[resep]) { console.log('Resep: ' + Object.keys(RESEP).join(' | ')); process.exit(1); }
if (!await fetch(URL_).then(r => r.ok, () => false)) { console.log(`Tidak ada halaman di ${URL_}. Jalankan dulu: npm run dev`); process.exit(1); }
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => f && existsSync(f));
if (!exe) { console.log('Chrome tidak ditemukan. Unduh di https://www.google.com/chrome/ atau isi variabel lingkungan CHROME'); process.exit(1); }

mkdirSync(KE, { recursive: true });
const profil = join(tmpdir(), 'potret-chrome-' + nama.replace(/\W/g, '-'));   // dipakai ulang; simpanan halaman tetap kosong karena dibuka di konteks baru
const c = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const alamat = await new Promise(r => c.stderr.on('data', d => { const m = /ws:\/\/\S+/.exec(d); if (m) r(m[0]); })), ws = new WebSocket(alamat); await new Promise(r => ws.onopen = r);
let n = 0, salah = 0; const tunda = {}, log = [], k = (method, params = {}, sessionId) => new Promise((r, j) => { tunda[++n] = [r, j]; ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) m.error ? tunda[m.id][1](Error(m.error.message)) : tunda[m.id][0](m.result);
  else if (m.method === 'Runtime.exceptionThrown') log.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) log.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600));
};
const { browserContextId } = await k('Target.createBrowserContext'), { targetId } = await k('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId: s } = await k('Target.attachToTarget', { targetId, flatten: true });
const js = async x => { const r = await k('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
const batas = setTimeout(() => { console.log('HABIS WAKTU 60 detik', log.join('\n')); c.kill(); process.exit(1); }, 60000);
try {
  await k('Page.enable', {}, s); await k('Runtime.enable', {}, s);
  await k('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: sentuh }, s); if (sentuh) await k('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
  await k('Page.addScriptToEvaluateOnNewDocument', { source: 'window.T=ms=>new Promise(r=>setTimeout(r,ms)); window.Q=q=>document.querySelector(q);' }, s); for (let coba = 0; ; coba++) try {   // vite memuat ulang halaman saat berkas baru berubah: ulangi dari awal
  await k('Page.navigate', { url: URL_ }, s); await js(`const t0=Date.now(); while(!window.__game){ await T(100); if(Date.now()-t0>30000) throw Error('window.__game tidak siap dalam 30 detik'); } await T(600);`);
  const v = await js(`const G=__game; ${RESEP[resep]()}`); if (v !== undefined) console.log(nama, JSON.stringify(v)); break; } catch (e) { if (coba > 2 || !/navigated or closed|context was destroyed/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1500)); }
  const f = await k('Page.captureScreenshot', { format: 'jpeg', quality: 88 }, s), b = join(KE, nama + '.jpg'); writeFileSync(b, Buffer.from(f.data, 'base64')); console.log(b.replaceAll('\\', '/'));
} catch (e) { salah = 1; console.log('GALAT', e.message); }
clearTimeout(batas); console.log(log.length ? 'KONSOL ' + [...new Set(log)].slice(0, 8).join('\n') : 'konsol bersih');
k('Browser.close').catch(() => {}); setTimeout(() => process.exit(salah || +!!log.length), 300);
