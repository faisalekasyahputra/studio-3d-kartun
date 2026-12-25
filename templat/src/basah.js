// Tanah basah: genangan yang memantulkan dunia di atasnya, dan tanah lembap yang menggelap dan memanjangkan cahaya lampu. Hanya untuk tanah RATA (lapang.js), karena cerminnya satu bidang mendatar.
// Pantulan yang tajam hanya ada di genangan. Di tanah yang sekadar lembap ia kabur dan memanjang ke arah mata: itulah yang membuat lampu malam menjadi garis panjang di jalan basah.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { F, UDARA } from './cahaya.js';
import { UBIN } from './tanah.js';

const n = v => v.toFixed(3);
// genang(p): 0 = lembap saja, 1 = tergenang. Tanah (menggelap) dan cermin (memantul) memakai angka yang sama, jadi tepinya selalu cocok
const GENANG = K => `float genang(vec2 p) { float r = texture2D(tDerau, p * vec2(.05, .11)).r * .6 + texture2D(tDerau, p * .23).g * .4, e = 9.; ${K.genang.map(([x, z, a, b]) => `e = min(e, length((p - vec2(${n(x)}, ${n(z)})) / vec2(${n(a)}, ${n(b)})));`).join(' ')} return smoothstep(0., .1, max(r - .68, (1. - e) * .34 + (r - .5) * .4)); }`;
/** Isi untuk buatLapang(adegan, K, { ...tanahBasah(K) }): tanah terinjak menggelap, dan reliefnya hilang di bawah genangan */
export const tanahBasah = K => ({ pars: GENANG(K), basah: '{ float dl = 1. - g, t = genang(p.xz) * dl; k *= mix(.88, mix(.66, .44, t), dl); hT *= 1. - t; }' });

// Tetes hujan: tiap petak mendapat satu cincin pada waktunya sendiri; tiga susunan petak saling silang supaya tidak terlihat berbaris
const RIAK = `vec2 riak(vec2 p) { vec2 m = vec2(0.); for (int i = 0; i < 3; i++) { p = mat2(.8, .6, -.6, .8) * p + 3.7; vec2 q = p * 1.7, s = floor(q); float a = fract(sin(dot(s, vec2(12.9, 78.2))) * 43758.5), t = fWaktu * (.75 + .5 * a) + a * 9., k = floor(t); t -= k;
  vec2 c = fract(sin(vec2(dot(s + k, vec2(39.3, 11.7)), dot(s - k, vec2(73.1, 52.4)))) * 43758.5) * .5 + .25, e = fract(q) - c; float r = length(e) + 1e-4, f = r - t * .4; m += e / r * sin(f * 60.) * exp(-f * f * 420.) * (1. - t) * (1. - t); } return m; }`;

/** Cermin mendatar setinggi y, selebar tanah terinjak. Ia menggambar seluruh adegan sekali lagi, jadi pakai hanya bila tanahnya memang basah; resolusinya di bawah layar karena pantulannya toh dikaburkan.
 *  Panggil perbarui(lampu) tiap bingkai dengan daftar PointLight di dekatnya; empat yang pertama mendapat garis cahaya di tanah */
export function buatCermin(adegan, K, { y = 0, jari = 3.4, hemat = false } = {}) {
  const ubin = K.lantai === 'ubin', hujan = K.udara[2] > 3, luas = hemat ? 1.5e5 : 5.2e5, a = innerWidth / innerHeight, empat = f => ({ value: Array.from({ length: 4 }, f) });
  const m = new Reflector(new THREE.CircleGeometry(jari + 1.2, 48), { textureWidth: Math.round(Math.sqrt(luas * a)), textureHeight: Math.round(Math.sqrt(luas / a)), multisample: hemat ? 0 : 4, shader: { name: 'basah', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main() { vU = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: `varying vec4 vU; varying vec3 vW; uniform sampler2D tDiffuse; uniform vec3 uLampu[4], uLampuW[4]; ${UDARA}${ubin ? UBIN : ''}${GENANG(K)}${hujan ? RIAK : ''}
      void main() {
        vec3 v = vW - cameraPosition; float d = length(v); v /= d; vec2 p = vW.xz; float dalam = smoothstep(.5, -.4, length(p) - ${n(jari)} - (texture2D(tDerau, p * .11).g - .5) * 1.2); if (dalam < .01) discard;
        float g = genang(p), acak = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 b = ${ubin ? 'ubin(p)' : 'vec3(1., .5, texture2D(tDerau, p * .6).g)'}; float miring = b.z - .5;
        vec2 h = normalize(v.xz), e = (texture2D(tDerau, p * .7 + fWaktu * .02).rg - .5) * mix(.05, .012, g) ${hujan ? '+ riak(p) * g * .035' : ''}; e.x += miring * .03 * (1. - g);          // tiap batu sedikit miring, jadi pantulannya patah-patah
        vec2 u = vU.xy / vU.w + e * vec2(1., 1.6) * smoothstep(40., 6., d); float L = mix(.2, .008, g); vec3 c = vec3(0.); float w = 0.;
        for (int i = 0; i < 9; i++) { float t = (float(i) + acak) / 9. - .5, k = 1. - abs(t) * 1.4; c += min(textureLod(tDiffuse, u + vec2((acak - .5) * .012 * (1. - g), t * L), 2.4 * (1. - g)).rgb, vec3(1.6)) * k; w += k; } c /= w;   // kabur tegak: makin lembap saja makin panjang
        float fr = .06 + .94 * pow(1. - max(-v.y, 0.), 4.), a = clamp(fr * mix(.7 * b.x + .1, 1.25, g) + g * .12, 0., .92);
        // garis lampu: sempit mendatar, panjang ke arah mata, dan patah di tiap batu karena miringnya berbeda
        float lain = fract(miring * 57.3) - .5; h += vec2(-h.y, h.x) * miring * .07 + e * .6; vec3 kilau = vec3(0.);
        for (int i = 0; i < 4; i++) { vec3 l = uLampu[i] - vW; float j = length(l), ax = (h.x * l.z - h.y * l.x) / (.1 + .06 * length(l.xz)), ay = -v.y - l.y / j + lain * .22; kilau += uLampuW[i] * exp(-ax * ax - ay * ay * 3.2) / (1. + j * j * .025); }
        float kk = min(1., max(kilau.r, kilau.g)) * mix(b.x, .2, g); c = mix(c, kilau, kk * .75); a = max(a, kk * .8);
        gl_FragColor = vec4(c, a * dalam);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } });
  const t = m.getRenderTarget().texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;   // yang kabur dibaca dari gambar yang sudah dikecilkan: halus tanpa bintik
  Object.assign(m.material.uniforms, F, { uLampu: empat(() => new THREE.Vector3(0, 1, 0)), uLampuW: empat(() => new THREE.Color(0, 0, 0)) }); m.material.transparent = true; m.material.depthWrite = false; m.renderOrder = .6; m.rotation.x = -Math.PI / 2; m.position.y = y + .012; adegan.add(m);
  return { mesh: m, perbarui(lampu) { lampu.slice(0, 4).forEach((l, i) => { l.getWorldPosition(m.material.uniforms.uLampu.value[i]); m.material.uniforms.uLampuW.value[i].copy(l.color).multiplyScalar(l.intensity * .09); }); } };
}
