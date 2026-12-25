// Fisika kendaraan di bidang tegak (meter, kg, detik, Nm), 240 langkah per detik. Inilah yang membuat geraknya meyakinkan walau bentuknya kartun: per, peredam, ban, dan mesinnya sungguhan.
// Tidak memakai three.js, jadi bisa diuji dengan node.
import { World, Vec2, Chain, Circle, Polygon, WheelJoint } from 'planck';
import { DX, POTONG } from './jalan.js';
import { jepit } from './bantu.js';
import { KENDARAAN } from './kendaraan.js';

export const DT = 1 / 240;
const RPM = 60 / (2 * Math.PI), GIGI = [3.7, 2.3, 1.55, 1.12, .86], MUNDUR = 3.6, GARDAN = 4.7, BATAS = 6800;
const TENAGA = [[0, 55], [800, 78], [1500, 104], [2600, 128], [3600, 136], [4600, 130], [5600, 108], [6400, 70], [BATAS, 0], [1e4, 0]];   // rpm -> Nm
const torsi = rpm => { const i = Math.max(1, TENAGA.findIndex(t => rpm < t[0])), [a, b] = [TENAGA[i - 1], TENAGA[i]]; return a[1] + (b[1] - a[1]) * (rpm - a[0]) / (b[0] - a[0]); };
const gesek = slip => { const s = Math.abs(slip); return s < .12 ? 1 : Math.max(.68, Math.sin(1.55 * Math.atan(9.6 * s))); };   // ban paling lengket saat slip sekitar 12%, melemah saat berputar kosong

export function buatSim(jalan, { id = 'kotak' } = {}) {
  const V = KENDARAAN[id], g = V.geo, skala = g.R / .46, massaRoda = 58 * (g.R / .74) ** 2, M = V.massa / 830, inersiaRoda = 6.4 * skala ** 2;   // roda raksasa: gigi akhir, rem, dan inersia ikut diskalakan
  const dunia = new World({ gravity: { x: 0, y: -9.81 }, allowSleep: false, continuousPhysics: false }), tanah = dunia.createBody(), potongan = new Map(), peristiwa = [], TANAH = 1, BADAN = 2, RODA = 4, y0 = jalan.tinggi(0) + g.R - g.droop - .1;
  const badan = dunia.createBody({ type: 'dynamic', position: { x: 0, y: y0 }, angularDamping: .15 });
  for (const p of V.badan) badan.createFixture({ shape: new Polygon(p.map(q => Vec2(...q))), density: 1, friction: .32, restitution: .12, filterCategoryBits: BADAN, filterMaskBits: TANAH });
  badan.setMassData({ mass: V.massa, center: Vec2(...V.pusat), I: V.I });
  const gardan = [g.front, g.rear].map((x, i) => {
    const roda = dunia.createBody({ type: 'dynamic', position: { x, y: y0 + g.droop + .1 } }), a = { x, roda, tekan: .1, beban: 4500, slip: 0, putar: 0, udara: 0, hantam: 0, w: 0, k: (i ? 46000 : 41000) * M };
    roda.createFixture({ shape: new Circle(g.R), density: 1, friction: 1, filterCategoryBits: RODA, filterMaskBits: TANAH }); roda.setMassData({ mass: massaRoda, center: Vec2(0, 0), I: inersiaRoda }); roda.setUserData(a);
    // frequencyHz harus lebih dari 0: planck memberi NaN bila 0. Per dan peredamnya dihitung sendiri di langkah()
    a.sendi = dunia.createJoint(new WheelJoint({ bodyA: badan, bodyB: roda, localAnchorA: Vec2(x, g.droop + .1), localAnchorB: Vec2(0, 0), localAxisA: Vec2(0, 1), frequencyHz: 1e-3, dampingRatio: 0, enableMotor: true, motorSpeed: 0, maxMotorTorque: 0 })); return a;
  });
  const belakang = gardan[1], lekat = jalan.R.lekat * V.cengkeram;
  dunia.on('pre-solve', k => { const a = k.getFixtureA().getBody().getUserData() || k.getFixtureB().getBody().getUserData(); if (a) k.setFriction(lekat * gesek(a.slip)); });
  dunia.on('post-solve', (k, imp) => { const a = k.getFixtureA().getBody().getUserData() || k.getFixtureB().getBody().getUserData(), j = imp.normalImpulses[0] + (k.getManifold().pointCount > 1 ? imp.normalImpulses[1] : 0); if (a) a.hantam += j; else { sim.sentuh = 3; if (j > 260) peristiwa.push({ jenis: 'bentur', kuat: j }); } });

  function siapkan(x) {   // hanya jalan di sekitar kendaraan yang ada di mesin fisika
    const k0 = Math.floor(x / POTONG);
    for (let k = k0 - 1; k <= k0 + 2; k++) if (!potongan.has(k)) { const t = i => { const q = k * POTONG + i * DX; return Vec2(q, jalan.tinggi(q)); }, n = POTONG / DX, c = new Chain(Array.from({ length: n + 1 }, (_, i) => t(i)), false); c.setPrevVertex(t(-1)); c.setNextVertex(t(n + 1)); potongan.set(k, tanah.createFixture({ shape: c, friction: 1, filterCategoryBits: TANAH })); }
    for (const [k, f] of potongan) if (k < k0 - 2 || k > k0 + 3) { tanah.destroyFixture(f); potongan.delete(k); }
  }
  function taruh(x) {   // berdiri tegak lagi di titik x
    const a = Math.atan(jalan.lereng(x)); siapkan(x); badan.setTransform({ x, y: jalan.tinggi(x) + (g.R - g.droop + .25) / Math.cos(a) }, a); badan.setLinearVelocity({ x: 0, y: 0 }); badan.setAngularVelocity(0); terbalik = 0; sim.gigi = 1;
    for (const q of gardan) { q.roda.setTransform(badan.getWorldPoint({ x: q.x, y: g.droop + .1 }), 0); q.roda.setLinearVelocity({ x: 0, y: 0 }); q.roda.setAngularVelocity(0); }
  }
  // peristiwa: { jenis: 'mendarat', kuat, gardan } | { jenis: 'bentur', kuat } | { jenis: 'balik' }. Yang membacanya mengosongkan daftarnya
  const sim = { V, badan, gardan, peristiwa, siapkan, taruh, langkah, x: 0, laju: 0, rpm: 900, gigi: 1, gas: 0, rem: 0, dorong: 0, udara: 0, sentuh: 0 };   // dorong = gaya tambahan searah badan (N), misalnya semburan jet
  let mesin = 900 / RPM, jeda = 0, sejakOper = 9, terbalik = 0; const oper = d => { sim.gigi += d; jeda = .2; sejakOper = 0; };

  function langkah({ gas = false, rem = false } = {}) {
    const v = badan.getLinearVelocity(), w = badan.getAngularVelocity(), sudut = badan.getAngle(), maju = v.x * Math.cos(sudut) + v.y * Math.sin(sudut); let G = gas ? 1 : 0, B = 0;
    if (rem) { if (maju > .7 && sim.gigi > 0) B = 1; else if (sim.udara < .1) { if (sim.gigi > 0) { sim.gigi = -1; jeda = .15; } G = .75; } else B = 1; }   // rem menjadi mundur saat hampir berhenti
    else if (sim.gigi < 0 && (G ? maju > -.7 : maju > -.2)) { sim.gigi = 1; jeda = .15; } else if (sim.gigi < 0 && G) { B = 1; G = 0; }
    sim.gas += (G - sim.gas) * Math.min(1, DT * 9); sim.rem += (B - sim.rem) * Math.min(1, DT * 14);

    const atas = badan.getWorldVector(Vec2(0, 1));
    for (const a of gardan) {   // per makin keras saat tertekan, peredam beda untuk menekan dan melepas, karet penahan di ujung langkah
      const p = a.roda.getPosition(), l = badan.getLocalPoint(p), vr = a.roda.getLinearVelocity(), vb = badan.getLinearVelocityFromWorldPoint(p), cepat = (vr.x - vb.x) * atas.x + (vr.y - vb.y) * atas.y; a.tekan = l.y - g.droop;
      let f = (a.tekan > 0 ? a.k * a.tekan * (1 + a.tekan * 1.1) : 60000 * a.tekan) + cepat * (cepat > 0 ? 2300 : 4300) * M; const mentok = a.tekan - g.travel * .8; if (mentok > 0) f += Math.max(0, 1.5e6 * mentok + 9000 * cepat);
      badan.applyForce(Vec2(atas.x * f, atas.y * f), badan.getWorldPoint(Vec2(a.x, l.y)), true); a.roda.applyForce(Vec2(-atas.x * f, -atas.y * f), p, true);
      const m = jalan.lereng(p.x), tanahV = (vr.x + vr.y * m) / Math.hypot(1, m); a.w = -a.roda.getAngularVelocity(); a.slip = (a.w * g.R - tanahV) / Math.max(1.2, Math.abs(tanahV), Math.abs(a.w * g.R));
    }
    // Mesin -> kopling -> gigi -> gardan belakang. Torsi baliknya mengangkat hidung kendaraan
    const rasio = (sim.gigi < 0 ? -MUNDUR : GIGI[sim.gigi - 1]) * GARDAN * skala, wg = (belakang.w + w) * rasio, rpm = mesin * RPM; jeda = Math.max(0, jeda - DT); sejakOper += DT;
    let te = torsi(rpm) * V.mesin * sim.gas - (1 - sim.gas) * (9 + rpm * .0042); if (rpm < 900) te += (900 - rpm) * .5;
    const kuat = jeda > 0 ? 0 : wg * RPM > 1150 ? 420 : sim.gas > .05 ? jepit((rpm - 950) / 1100) * 300 : 0, Ie = .17, Iw = inersiaRoda / rasio ** 2, tk = kuat && jepit((mesin - wg) / (DT * (1 / Ie + 1 / Iw)) + te * .8, -kuat, kuat);
    mesin = jepit(mesin + (te - tk) / Ie * DT, 0, 7000 / RPM); sim.rpm = mesin * RPM; const tw = tk * rasio * .9; belakang.roda.applyTorque(-tw, true); badan.applyTorque(tw, true);
    gardan.forEach((a, i) => a.sendi.setMaxMotorTorque(sim.rem * skala * (i ? 1900 : 3100) * M * (.75 + lekat * .3) + jalan.R.seret * a.beban * g.R + 3));
    if (sim.gigi > 0 && !jeda && sejakOper > .55 && kuat) { if (rpm > 3000 + 2300 * sim.gas && sim.gigi < GIGI.length && sim.udara < .05 && Math.abs(belakang.slip) < .35) oper(1); else if (rpm < 1500 + 900 * sim.gas && sim.gigi > 1) oper(-1); }
    if (sim.gigi > 1 && maju < 1.2 && sim.udara < .05) sim.gigi = 1;

    const cepat = Math.hypot(v.x, v.y); badan.applyForceToCenter(Vec2(-v.x * cepat * 1.1 * M + Math.cos(sudut) * sim.dorong, -v.y * cepat * 1.1 * M + Math.sin(sudut) * sim.dorong), true);
    if (sim.udara > .12) badan.applyTorque((((gas ? 1 : 0) - (rem ? 1 : 0)) * 2600 - w * 260) * V.I / 930, true);   // kendali di udara: gas mengangkat hidung, rem menurunkannya
    badan.setAngularDamping(sim.sentuh && atas.y < 0 ? 5 : .15); for (const a of gardan) a.hantam = 0; sim.sentuh = Math.max(0, sim.sentuh - 1); dunia.step(DT, 8, 3);

    let napak = false; for (const a of gardan) { const n = a.hantam / DT; if (a.udara > .15 && n > 0) peristiwa.push({ jenis: 'mendarat', kuat: n, gardan: a }); a.udara = n > 0 ? 0 : a.udara + DT; napak ||= n > 0; a.beban += (n - a.beban) * .12; a.putar += a.w * DT; }
    sim.udara = napak || sim.sentuh ? 0 : sim.udara + DT; const p = badan.getPosition(); sim.x = p.x; sim.laju = maju;
    terbalik = Math.cos(badan.getAngle()) < .25 && sim.sentuh && Math.abs(maju) < 2.5 ? terbalik + DT : 0; if (terbalik > 1.6) { taruh(p.x); peristiwa.push({ jenis: 'balik' }); }
  }
  siapkan(0); return sim;
}
// Sopir otomatis untuk uji dan foto: menginjak gas, melepasnya saat hidung terlalu naik atau terlalu kencang
export const sopirOtomatis = s => { const a = s.badan.getAngle(), p = a + s.badan.getAngularVelocity() * .35; return s.udara > .12 ? { gas: p < -.12, rem: p > .15 } : { gas: a < .95 && s.laju < 12.5, rem: s.laju > 16 }; };
