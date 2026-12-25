// Yang sama di kedua panggung: pilihan di alamat halaman, perender, kamera, tombol konsep, ukuran layar, dan putaran gambar.
//   ?konsep=<baris di konsep.js>   ?hemat=1 memaksa versi HP   ?benih=7 mencoba susunan tanaman lain; yang disukai ditulis di kolom `benih`
import * as THREE from 'three';
import { KONSEP } from './konsep.js';
import { F } from './cahaya.js';

export const $ = q => document.querySelector(q), tanya = new URLSearchParams(location.search), pilih = (d, k, bawaan) => Object.hasOwn(d, k) ? k : bawaan;
export const KID = pilih(KONSEP, tanya.get('konsep'), Object.keys(KONSEP)[0]), K = KONSEP[KID], hemat = tanya.has('hemat') || matchMedia('(pointer: coarse)').matches, benih = +(tanya.get('benih') ?? K.benih ?? 5);
export const renderer = new THREE.WebGLRenderer({ canvas: $('#layar'), antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, hemat ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NeutralToneMapping;   // Neutral menjaga warna kartun tetap segar; AgX dan ACES memudarkannya
export const adegan = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(30, 1, .5, 1400);

const daftar = Object.entries(KONSEP); $('#konsep').replaceChildren(...(daftar.length > 1 ? daftar : []).map(([k, v]) => { const a = document.createElement('a'); a.href = '?' + new URLSearchParams({ ...Object.fromEntries(tanya), konsep: k }); a.textContent = v.nama; a.style.setProperty('--w', `linear-gradient(${v.langit[0]}, ${v.langit[2]} 52%, ${v.tanah[0]} 53%, ${v.jalan[0]})`); if (k === KID) a.setAttribute('aria-current', 'page'); return a; }));
const lain = $('#lain'); if (lain) lain.search = '?' + new URLSearchParams({ konsep: KID });   // ke panggung satunya, dengan konsep yang sama

/** atur() dipanggil tiap kali bentuk layar berubah, sebelum proyeksi kamera dihitung ulang */
export function ukurLayar(atur = () => {}) { const f = () => { renderer.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; atur(); kamera.updateProjectionMatrix(); }; addEventListener('resize', f); f(); }

/** Memutar panggung, dan mengisi window.__game yang dipakai alat/potret.mjs (hanya saat `npm run dev`).
 *  maju(detik, tekan) menjalankan waktu langkah demi langkah lalu menggambar sekali: hasil fotonya sama walau komputer sedang sibuk */
export function jalankan(perbarui, { injak = () => {}, ...alat } = {}) {
  let lama = 0; renderer.setAnimationLoop(t => { const dt = Math.min(.05, (t - lama) / 1000); lama = t; perbarui(dt); renderer.render(adegan, kamera); });
  const maju = (d, tekan) => { renderer.setAnimationLoop(null); injak(tekan); for (let i = 0; i < d * 60; i++) perbarui(1 / 60); renderer.render(adegan, kamera); };
  if (import.meta.env.DEV) window.__game = { maju, perbarui, adegan, kamera, renderer, THREE, K, F, ...alat };
}
