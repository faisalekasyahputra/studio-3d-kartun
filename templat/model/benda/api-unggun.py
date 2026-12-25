# Tumpukan kayu api unggun: tiga kayu rebah bersilang, lima kayu gemuk bersandar seperti kerucut, bara di tengahnya. Batunya dibuat kode (src/api.js). Alasnya di y = 0, meter.
KULITK, KULITK2, TERAS, GOSONG = '#7d5136', '#5a3828', '#e2ae6c', '#26201f'
CATKU = ('#000001', '#000002', '#000003', '#000004')   # tidak ada muka yang bisa diganti warnanya

def batang(a, b, r, benih, gosong):   # kayu gemuk dari a ke b, kulitnya beralur searah batang; gosong = panjang bagian hangus dari ujung b
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; w = d.normalized(); rg = random.Random(benih); geser = rg.random() * 20
    def ubah(p, rr, s):
        t = (p - a).dot(w); o = p - (a + w * t); u = o.normalized() if o.length > 1e-6 else o
        g = gelombang(Vector((math.cos(s) * 1.6 + geser, math.sin(s) * 1.6, t * 1.4)), 1, 2) * r * .20 * min(1, rr / r)   # bengkok dan benjol besar, ada di kedua versi
        if hd() and rr > r * .8: g += (abs(math.sin(s * 5.5 + 2.2 * noise.noise(Vector((t * 3 + geser, s * .8, 1))))) ** .5 - .72) * r * .17 + gelombang(Vector((math.cos(s) * 5, math.sin(s) * 5, t * 3 + geser)), 1.6) * r * .10   # alur kulit kayu
        return p + u * g
    def warna(f):
        c = f.calc_center_median(); p = Vector((c.x, c.z, -c.y)); t = (p - a).dot(w); rr = (p - a - w * t).length; ujung = t < .012 or t > L - .012; n = noise.noise(p * 9 + Vector((geser, 0, 0)))
        if t > L - gosong + n * .13: return GOSONG
        if ujung and rr < r * .80: return TERAS if int(rr / r * (9 if hd() else 1)) % 2 == 0 or not hd() else '#c88c4e'   # lingkaran tahun
        return KULITK2 if t > L - gosong - .10 + n * .16 else KULITK   # hangus bertahap: cokelat, cokelat tua, arang
    m = kali(5, 26); cincin = [0, .18, .36, .54, .70, .80] if hd() else [.80]
    prof = [(r * c, .0) for c in cincin] + [(r * .86, .010), (r * .97, .03)] + [(r * (1 + .05 * math.sin(i / m * PI)), lerp(.05, L - .05, i / m)) for i in range(m + 1)] + [(r * .97, L - .03), (r * .86, L - .010)] + [(r * c, L) for c in reversed(cincin)]
    putar(prof, tuple(a), tuple(w), KULITK, KAIN, n=32 if hd() else 12, warna=warna, ubah=ubah)

def bodi(): grup('bodi'); kayu(); bara()

def kayu():
    for i, (l, r) in enumerate(((.74, .125), (.70, .135), (.76, .120))):   # tiga kayu rebah, ujung dalamnya bertemu di tengah dan gosong
        a = i * 2.094 + .45; q = Vector((math.cos(a), 0, math.sin(a))); batang(tuple(q * (l + .12) + Vector((0, r * .92, 0))), tuple(q * .10 + Vector((0, r * 1.25, 0))), r, i + 3, .30)
    for i, (l, r) in enumerate(((.88, .092), (.94, .100), (.86, .088), (.97, .096), (.90, .092))):   # lima kayu bersandar
        a = i / 5 * 2 * PI + 1.15; q = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-q.z, 0, q.x)); kaki = q * .50 + Vector((0, .06, 0)); arah = (-q * .60 + Vector((0, 1, 0)) + s * .16).normalized(); batang(tuple(kaki), tuple(kaki + arah * l), r, i + 11, .46)

def bara():
    rg = random.Random(4)
    putar([(.0, .075), (.22, .07), (.40, .045), (.55, .015), (.60, -.01)], (0, 0, 0), (0, 1, 0), '#4a4247', KAIN, n=18, tutup=False, ubah=lambda p, r, s: p + Vector((0, gelombang(p * 4, 1) * .03, 0)))   # abu
    for i in range(16):   # bongkah bara di sela kayu
        a, d = i * 2.4, .05 + .30 * math.sqrt((i + .5) / 16); r = .075 + rg.random() * .045; c = ('#e8480c', '#f58a18', '#b8260a')[i % 3]
        bola(r, (math.cos(a) * d, .085 + rg.random() * .07 * (1 - d * 2), math.sin(a) * d), c, NYALA if i % 4 != 3 else KAIN, 1.15, .8, 1, n=7, rz=rg.random() * 2, ry=rg.random() * 3, warna=(lambda f, c=c: c if f.normal.z > -.1 else '#8f1806') if i % 4 != 3 else (lambda f: GOSONG))

SUSUN = {'bodi': bodi}
