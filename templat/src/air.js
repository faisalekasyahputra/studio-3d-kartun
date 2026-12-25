// Air dangkal di cekungan jalan: tingginya dihitung sungguhan di petak-petak kecil (persamaan air dangkal), didesak roda, lalu beriak dan berbuih. Percikannya terbang menurut gravitasi di kartu grafis.
// Warnanya dari kedalaman (makin dalam makin pekat), pantulannya dari langit yang sama dengan kubah langit.
import * as THREE from 'three';
import { F, UDARA } from './cahaya.js';
import { LANGIT, uLangit } from './langit.js';

const NX = 96, NZ = 40, LX = 12, LZ = 5.6, DX = LX / (NX - 1), DZ = LZ / (NZ - 1), G = 9.81, TETES = 420;
const kubus = 'uniform vec4 uKotak, uUkuran; uniform vec3 uCat;';   // pantulan benda utama: cukup satu kotak miring yang diwarnai

export function buatAir(adegan, medan, K, hemat = false) {
  const n = NX * NZ, [d, u, w, dasar, busa, desak, rata, alirX, alirZ, ubah, atas] = Array.from({ length: 11 }, () => new Float32Array(n));   // d = dalamnya air, rata = dalam saat tenang
  let kolam = null, x0 = 0;
  const g = new THREE.PlaneGeometry(1, 1, NX - 1, NZ - 1), P = g.attributes.position, A = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('isi', A); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  const U = { ...F, uLangit, uDangkal: { value: new THREE.Color(K.air[0]) }, uDalam: { value: new THREE.Color(K.air[1]) }, uKeruh: { value: K.air[2] }, uKotak: { value: new THREE.Vector4() }, uUkuran: { value: new THREE.Vector4(1, 1, 1, 0) }, uCat: { value: new THREE.Color('#888') } };
  const muka = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 isi; varying vec4 vI; varying vec3 vW; void main() { vI = isi; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec4 vI; varying vec3 vW; uniform vec3 uDangkal, uDalam; uniform float uKeruh; ${kubus} ${UDARA}${LANGIT}
      void main() {
        float D = vI.x; if (D < .002) discard; vec2 q = vW.xz; vec3 v = normalize(vW - cameraPosition);
        vec2 r = (texture2D(tDerau, q * .21 + vec2(fWaktu * .021, fWaktu * .013)).rg + texture2D(tDerau, q.yx * .33 - vec2(fWaktu * .017, -fWaktu * .024)).rg - 1.) * .08;                       // riak halus dari angin
        vec3 nr = normalize(vec3(vI.z * 1.3 + r.x, 1., vI.w * 1.3 + r.y)); float pekat = 1. - exp(-D * uKeruh * 2.2 / max(.3, -v.y + .15)), fr = .03 + .97 * pow(1. - max(dot(-v, nr), 0.), 5.);
        vec3 s = reflect(v, nr); s.y = abs(s.y) + .02; vec3 c = mix(uDangkal, uDalam, pekat) * (fTeduh * .8 + fSurya * .62 * (.6 + .4 * dot(nr, fArah))), p = langit(normalize(s));
        vec2 k = vec2(cos(uKotak.w), sin(uKotak.w)); vec3 o = vW - uKotak.xyz, a = vec3(k.x * o.x + k.y * o.y, k.x * o.y - k.y * o.x, o.z), b = vec3(k.x * s.x + k.y * s.y, k.x * s.y - k.y * s.x, s.z), t1 = (-uUkuran.xyz - a) / b, t2 = (uUkuran.xyz - a) / b, lo = min(t1, t2), hi = max(t1, t2); float tn = max(lo.x, max(lo.y, lo.z)), tf = min(hi.x, min(hi.y, hi.z));
        if (uUkuran.w > .5 && tf > max(tn, 0.)) { vec3 h = a + b * tn; p = mix(uCat * (fTeduh + fSurya * .3) * (.55 + .45 * smoothstep(-uUkuran.y, uUkuran.y, h.y)), p, smoothstep(.6, 0., min(tf - max(tn, 0.), .6))); fr = max(fr, .16); }
        c = mix(c, p, fr); c += fSurya * (6. * pow(max(dot(normalize(s), fPiring), 0.), 260.) + 1.6 * pow(max(dot(normalize(s), fArah), 0.), 120.));                                              // kilau matahari
        float m = texture2D(tDerau, q * .55 + vI.zw * .2 + fWaktu * .01).b * .6 + texture2D(tDerau, q * 1.7 - fWaktu * .02).g * .4, tepi = smoothstep(.075, .0, D - .02 * sin(fWaktu * 1.7 + q.x * 2.)), bs = smoothstep(.5, .62, max(vI.y, tepi * .62) * (.55 + m));
        c = mix(c, fTeduh * .75 + fSurya * .85, bs * .9); float al = max(mix(.42, .97, pekat), max(bs, fr * .9)) * smoothstep(.002, .03, D);
        gl_FragColor = vec4(udara(c, vW), al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  muka.frustumCulled = false; muka.renderOrder = 1; muka.visible = false; adegan.add(muka); for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) P.setXYZ(q, 0, 0, (j / (NZ - 1) - .5) * LZ);

  /* ---------- Percikan ---------- */
  const T = new THREE.InstancedBufferGeometry(), a0 = new THREE.InstancedBufferAttribute(new Float32Array(TETES * 4), 4).setUsage(THREE.DynamicDrawUsage), a1 = new THREE.InstancedBufferAttribute(new Float32Array(TETES * 4), 4).setUsage(THREE.DynamicDrawUsage); let berikut = 0;
  T.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); T.setIndex([0, 1, 2, 0, 2, 3]); T.setAttribute('awal', a0); T.setAttribute('gerak', a1); for (let i = 0; i < TETES; i++) a0.setXYZW(i, 0, -99, 0, -99);
  const tetes = new THREE.Mesh(T, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 awal, gerak; uniform float fWaktu; varying vec2 vK; varying vec3 vW; varying float vS;
      void main() { float t = max(fWaktu - awal.w, 0.), k = 1.1, h = (1. - exp(-k * t)) / k; vec3 v = gerak.xyz * exp(-k * t) - vec3(0., 9.81 * h, 0.), p = awal.xyz + gerak.xyz * h - vec3(0., 9.81 * (t - h) / k, 0.); vS = smoothstep(1.5, .9, t) * step(t, 1.5); vK = position.xy;   // hambatan udara + gravitasi, rumus tertutup
        vec4 m = viewMatrix * vec4(p, 1.); vec2 a = (viewMatrix * vec4(v, 0.)).xy; float l = length(a); a = l > .01 ? a / l : vec2(0., 1.); m.xy += (a * position.y * (1. + min(l * .16, 1.8)) + vec2(a.y, -a.x) * position.x) * gerak.w * vS; vW = p; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 vK; varying vec3 vW; varying float vS; uniform vec3 uDangkal; ${UDARA}
      void main() { float r = dot(vK, vK); if (r > 1. || vS < .02) discard; vec3 n = vec3(vK, sqrt(1. - r)); float f = pow(1. - n.z, 2.); vec3 c = uDangkal * (fTeduh * .8 + fSurya * .5) + (fTeduh + fSurya) * (.5 * f + 1.4 * smoothstep(.86, .97, dot(n, normalize(vec3(.4, .7, .6))))); gl_FragColor = vec4(udara(c, vW), smoothstep(1., .75, r) * (.5 + .5 * f + .3)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); tetes.frustumCulled = false; tetes.renderOrder = 2; adegan.add(tetes);
  const percik = (x, y, z, vx, vy, vz, r) => { a0.setXYZW(berikut, x, y, z, F.fWaktu.value); a1.setXYZW(berikut, vx, vy, vz, r); berikut = (berikut + 1) % TETES; a0.needsUpdate = a1.needsUpdate = true; };

  function pindah(k) { kolam = k; x0 = k.x - LX / 2; for (const a of [u, w, busa, desak]) a.fill(0); for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) { const x = x0 + i * DX; dasar[q] = medan.H(x, (j / (NZ - 1) - .5) * LZ); d[q] = rata[q] = Math.max(0, k.muka - dasar[q]); P.setX(q, x); } muka.visible = true; }
  // Air dangkal di petak berselang-seling: kecepatan di sisi petak, dalam di tengahnya. Tanah kering yang lebih tinggi menahan air, jadi ombak bisa naik ke tepi lalu surut lagi
  const alir = (v, a, b, k, s) => { const ta = dasar[a] + d[a], tb = dasar[b] + d[b]; return d[a] < .003 && ta >= tb || d[b] < .003 && tb >= ta ? 0 : (v - k * (tb - ta)) * s; }, bawa = (v, a, b) => v * (v > 0 ? d[a] : d[b]);
  function langkah(dt) {
    const s = Math.exp(-dt * .5), kx = G * dt / DX, kz = G * dt / DZ;
    for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) { u[q] = i < NX - 1 ? alir(u[q], q, q + 1, kx, s) : 0; w[q] = j < NZ - 1 ? alir(w[q], q, q + NX, kz, s) : 0; }
    for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) { const kr = i ? alirX[q - 1] : 0, bl = j ? alirZ[q - NX] : 0; alirX[q] = i < NX - 1 ? bawa(u[q], q, q + 1) : 0; alirZ[q] = j < NZ - 1 ? bawa(w[q], q, q + NX) : 0; ubah[q] = dt * ((kr - alirX[q]) / DX + (bl - alirZ[q]) / DZ); }
    for (let q = 0; q < n; q++) d[q] = Math.min(.9, Math.max(0, d[q] + ubah[q] + (rata[q] - d[q]) * dt * .2));   // pelan-pelan kembali ke isi semula
  }

  return { muka, U, percik, get kolam() { return kolam; },
    /** roda = [{ x, y, z, R, l, vx, w }]: silinder yang menginjak air. gas dipakai untuk uap tipis. Mengembalikan seberapa dalam roda terbenam (0 = kering) */
    perbarui(dt, x, roda, gas) {
      const k = medan.kolam(x) || medan.kolam(x + 9) || medan.kolam(x + 18) || medan.kolam(x - 9); if (k && k !== kolam) pindah(k); if (!kolam) return 0; if (Math.abs(kolam.x - x) > 34) { muka.visible = false; return 0; } muka.visible = true;
      let benam = 0; const m = kolam.muka;
      for (const r of roda) {
        const dalam = m - (r.y - r.R); if (dalam <= 0 || r.x < kolam.kiri - 1 || r.x > kolam.kanan + 1) continue; benam = Math.max(benam, dalam); const laju = Math.abs(r.vx) + Math.abs(r.w * r.R - r.vx) * .6, bnyk = Math.min(hemat ? 3 : 6, laju * dalam * 2.2 * dt * 60 * .5 + Math.random() * .8) | 0;
        for (let i = 0; i < bnyk; i++) { const d = Math.random() < .5 ? -1 : 1, a = Math.random(), s = r.z > 0 ? 1 : -1; percik(r.x + d * r.R * .55 * a, m + .02, r.z + (Math.random() - .5) * r.l, r.vx * (.2 + .5 * a) + d * (.4 + laju * .13 * a), 1 + laju * (.16 + .3 * Math.random()), s * laju * (.05 + .24 * Math.random()) + (Math.random() - .5), .02 + .055 * Math.random() ** 2); }
        if (laju > 5) gas?.sumber({ dari: [r.x - .2, m + .15], r: .3 + laju * .012, v: [r.vx * .35, 1 + laju * .09], dorong: .3, uap: Math.min(.5, dalam * laju * .16) });   // kabut air di belakang roda
      }
      for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) {   // roda yang masuk mendesak air ke samping, yang keluar meninggalkan cekungan
        let b = 0; if (rata[q]) { const px = x0 + i * DX, pz = P.getZ(q); for (const r of roda) { const ax = px - r.x; if (Math.abs(ax) < r.R && Math.abs(pz - r.z) < r.l * .5 + .05) b = Math.max(b, Math.min(rata[q], m - (r.y - Math.sqrt(r.R * r.R - ax * ax)))); } }
        const beda = b - desak[q]; if (beda) { d[q] = Math.max(0, d[q] + beda * .85); busa[q] += Math.abs(beda) * 5; desak[q] = b; } busa[q] = Math.min(1.3, busa[q] * Math.exp(-dt * .9) + Math.min(.2, (u[q] * u[q] + w[q] * w[q]) * dt * 1.4));
      }
      const ulang = Math.min(4, Math.ceil(dt * 120)); for (let i = 0; i < ulang; i++) langkah(dt / ulang);
      const tinggi = q => d[q] > .003 ? dasar[q] + d[q] : -1e9; for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) { let y = tinggi(q); if (y < -1e8) y = Math.max(i ? tinggi(q - 1) : -1e9, i < NX - 1 ? tinggi(q + 1) : -1e9, j ? tinggi(q - NX) : -1e9, j < NZ - 1 ? tinggi(q + NX) : -1e9); if (y < -1e8) y = Math.min(m, dasar[q] - .03); atas[q] = y; }   // petak kering di sebelah air memakai tinggi air tetangganya: garis tepinya halus, bukan bertangga
      for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++, q++) { P.setY(q, atas[q]); A.setXYZW(q, atas[q] - dasar[q], busa[q], i && i < NX - 1 ? (atas[q - 1] - atas[q + 1]) / (2 * DX) : 0, j && j < NZ - 1 ? (atas[q - NX] - atas[q + NX]) / (2 * DZ) : 0); }
      P.needsUpdate = A.needsUpdate = true; return benam;
    } };
}
