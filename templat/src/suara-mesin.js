// Suara mesin dihitung per sampel, tanpa berkas audio: letupan tiap silinder -> pipa knalpot (gema bolak-balik) -> saringan. Dipakai di utas audio peramban dan di uji (test/suara.test.mjs).
//   kuat    besar letupan tiap silinder; tidak rata = bunyi berdegup. Satu silinder: [1, 0, 0, 0]
//   pipa    panjang pipa knalpot (meter); makin panjang makin berat | terang 0..1 = bukaan saringan | serak 0..1 = desis gas | keras = pengali akhir
export const WATAK = { kotak: { kuat: [1, .78, .92, .7], pipa: 1.5, terang: .32, serak: .3, keras: .9 } };
export function buatMesin(sr, W) {
  const n = Math.max(8, Math.round(sr * 2 * W.pipa / 480)), pipa = new Float32Array(n); let i = 0, fase = 0, silinder = 0, umur = 1, tenaga = 0, a = 0, b = 0, dc = 0, r = 900, g = 0, benih = 1;   // 480 m/s = laju bunyi di gas panas
  const desis = () => { benih = Math.imul(benih, 1664525) + 1013904223 | 0; return benih / 2147483648; };
  return (rpm, gas) => {
    r += (rpm - r) * 60 / sr; g += (gas - g) * 25 / sr; fase += r / 60 * W.kuat.length / 2 / sr;   // empat tak: tiap silinder meletup sekali per dua putaran
    if (fase >= 1) { fase -= 1; silinder = (silinder + 1) % W.kuat.length; umur = 0; tenaga = W.kuat[silinder] * (.35 + .65 * g) * (1 + desis() * .08); }
    umur += 1 / sr; const letup = tenaga * Math.exp(-umur * 260) * Math.sin(Math.min(1, umur * 700) * Math.PI / 2), embus = desis() * W.serak * tenaga * Math.exp(-umur * 90) * .5;
    const balik = pipa[i]; pipa[i] = letup + embus - balik * .62; i = (i + 1) % n;   // ujung pipa terbuka memantulkan gelombang terbalik
    const f = W.terang * (.25 + .75 * g) * .5; a += (balik + letup * .5 - a) * f; b += (a - b) * f * 1.6; dc += (b - dc) * 30 / sr; return Math.tanh((b - dc) * 3.2) * W.keras * (.45 + .55 * g);
  };
}
if (globalThis.registerProcessor) registerProcessor('mesin', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.rpm = 900; this.gas = 0; this.hidup = true; this.mesin = buatMesin(sampleRate, WATAK[o.processorOptions?.id] || WATAK.kotak); this.port.onmessage = e => Object.assign(this, e.data); }
  process(_, [[k]]) { for (let i = 0; i < k.length; i++) k[i] = this.hidup ? this.mesin(this.rpm, this.gas) : 0; return true; }
});
