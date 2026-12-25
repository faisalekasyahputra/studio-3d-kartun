# Si Kotak: pikap mungil bermuka rata, mata bulat, atap krem, bak kayu. Contoh satu kendaraan lengkap; aturannya ada di references/geometri.md.
# Tiap fungsi dijalankan dua kali: hd() benar = versi rapat (sumber detail untuk tekstur), salah = versi ringan yang dipakai di web. Siluetnya harus sama.
BIRU, BIRU2, KREM, JINGGA = '#2f7df6', '#1b4fae', '#fff1cf', '#ff8a1f'
CATKU = (BIRU, BIRU2, KREM, JINGGA)   # utama, utama gelap, kedua, aksen: hanya muka berjenis CAT dengan hex ini yang bisa diganti warnanya di halaman
HITAM, ARANG, BAJA, BAJA2, PUTIH = '#17181d', '#2b2d35', '#b4bac4', '#5d636e', '#f4f1e8'
XB = -.34; YL, RL = YR + .22, WR * 1.1 + .03   # punggung kabin; pusat dan jari-jari rongga roda, cukup untuk ban yang sedang naik
x1 = lambda y: antara([(-.16, 1.80), (.30, 1.90), (.72, 1.90), (1.78, 1.56)], y)   # muka kabin menurut tinggi
wk = lambda y: antara([(-.16, .67), (.30, .74), (.80, .74), (1.78, .64)], y)       # setengah lebar kabin: selalu lebih sempit dari sisi dalam roda
def cincin(y, e=0): return [(x, y, z) for x, z in bulat([(XB - e, -wk(y) - e), (x1(y) + e, -wk(y) - e), (x1(y) + e, wk(y) + e), (XB - e, wk(y) + e)], [max(.03, r + e) for r in (.12, .22, .22, .12)], 4)]
def lengkung(xc, r, a0, a1, n=12): n = kali(n); return [(xc + math.cos(lerp(a0, a1, i / n)) * r, YL + math.sin(lerp(a0, a1, i / n)) * r) for i in range(n + 1)]
MIRING = Vector((.952, .305, 0)); diMuka = lambda y, z, h=0: tuple(Vector((x1(y), y, z)) + MIRING * h)   # arah keluar kaca depan

def bodi(): grup('bodi'); kabin(); wajah(); dalamKabin(); bak(); rangka()

def kabin():
    luar = loft([cincin(y) for y in (-.16, 0, .16, .30, .50, .72, 1.1, 1.62)], BIRU); grup('_')   # grup '_' = benda pemotong, tidak ikut ke hasil
    dalam = loft([cincin(y, -.07) for y in (.10, .30, .72, 1.70)], ARANG, POLOS)
    jd = bulat([(-.59, .84), (.59, .84), (.53, 1.52), (-.53, 1.52)], .13, 4); js = bulat([(.02, .74), (1.60, .74), (1.36, 1.50), (.02, 1.50)], [.10, .15, .18, .12], 4); jb = bulat([(-.48, .88), (.48, .88), (.46, 1.48), (-.46, 1.48)], .13, 4)
    P = [muka(jd, 1.3, 2.4, DARK, KARET, 0), muka(jb, -.7, -.2, DARK, KARET, 0)] + [prisma(js, s * .5, s * 1.1, DARK, KARET, 0) for s in (1, -1)]; grup('bodi'); bolong(luar, dalam, *P, bevel=.014, sudut=50)
    # Atap krem seperti tutup stoples
    loft([[(x, y, z) for x, _, z in cincin(min(y, 1.70), e)] for y, e in ((1.595, .012), (1.605, .034), (1.66, .044), (1.71, .030), (1.755, -.02), (1.785, -.11), (1.80, -.26))], KREM)
    gelang([diMuka(y, z, .004) for z, y in jd], MIRING, .030, RUBBER, KARET, .022); gelang([(XB - .003, y, z) for z, y in jb], (-1, 0, 0), .024, RUBBER, KARET, .016)
    muka(jd, 0, .012, '#ffffff', KACA, 0, akhir='-k', ubah=lambda x, y, z: (x1(y) - .026 + x, y, z))
    a, b = diMuka(.800, .30, .030), diMuka(.90, .10, .034); pipa([a, b, diMuka(1.10, -.30, .034)], .013, DARK, POLOS, n=5, belok=.03, seg=1)   # wiper
    for s in (1, -1):
        gelang([(x, y, s * (wk(y) + .003)) for x, y in js], (0, .1, s), .026, RUBBER, KARET, .020)
        bantal(.20, .05, .05, .20, .60, s * (wk(.6) + .026), KROMA, KROM, r=.024, t=.016)   # gagang pintu
        prisma(lengkung(FX, RL + .055, .62, 3.02) + lengkung(FX, RL, .62, 3.02)[::-1], s * .66, s * 1.29, KREM, bevel=.022, sudut=50)   # sayap roda depan
        pipa([(1.74, .90, s * .70), (1.86, .97, s * .90), (1.86, 1.06, s * .93)], .020, HITAM, POLOS, belok=.05, n=6); bola(.115, (1.87, 1.16, s * .94), KREM, CAT, .55, 1.05, .85, n=14); putar([(.088, 0), (.080, .010), (0, .012)], (1.815, 1.16, s * .94), (-1, 0, 0), KROMA, KROM, n=14, tutup=False)   # spion
        if hd():
            for x in (-.06, 1.44): pipa([(x, .26 if x > 1 else .02, s * (wk(.2) + .001)), (x, .70, s * (wk(.6) + .001))], .007, '#0a1c40', POLOS, belok=0, n=4)   # celah pintu
            pipa([(-.06, .70, s * (wk(.7) + .001)), (1.44, .70, s * (wk(.7) + .001))], .007, '#0a1c40', POLOS, belok=0, n=4)

def lampu(c, r, a=(1, 0, 0), badan=KREM, jb=CAT):   # lampu bulat: rumah, mangkuk, inti menyala
    putar([(r * .60, -r * .6), (r * 1.10, -r * .5), (r * 1.20, r * .02), (r * 1.12, r * .22), (r * .96, r * .26), (r * .90, r * .16)], c, a, badan, jb, n=20, tutup=False)
    putar([(r * .92, r * .18), (r * .74, r * .0), (0, -r * .08)], c, a, KROMA, KROM, n=20, tutup=False, arahkan=False); putar([(r * .74, r * .02), (r * .64, r * .20), (r * .32, r * .32), (0, r * .35)], c, a, '#fff3c4', NYALA, n=16, tutup=False)
def wajah():
    for s in (1, -1): lampu((x1(.44) - .01, .44, s * .43), .185); bantal(.10, .05, .18, x1(.18) + .012, .175, s * .53, JINGGA, POLOS, r=.045, t=.020, rz=-PI / 2)
    muka(bulat([(-.30, .060), (.30, .060), (.38, .235), (-.38, .235)], .07, 4), 1.70, x1(.15) + .022, HITAM, POLOS, bevel=.014)   # mulut gril
    for y in (.110, .185): bantal(.030, .035, .54 if y < .15 else .62, x1(y) + .026, y, 0, KROMA, KROM, r=.014, t=.012, n=1, seg=1, rz=-PI / 2)

def dalamKabin():
    yj = ky + .42 * ks; bantal(.56, .20, 1.10, kx - .04, yj - .10, 0, '#8a4a2c', KULIT, r=.09, t=.07); bantal(.16, .62, 1.10, kx - .36, yj + .26, 0, '#8a4a2c', KULIT, r=.07, t=.07, rz=.12)
    bantal(.34, .20, 1.22, 1.62, .66, 0, ARANG, KULIT, r=.08, t=.07); ax = Vector((-.62, .78, 0)).normalized(); u = Vector((ax.y, -ax.x, 0)); N = 24 if hd() else 14   # dasbor dan kemudi; tangan sopir tepat di SETIR
    gelang([tuple(SETIR + u * math.cos(t) * TANGAN + Vector((0, 0, 1)) * math.sin(t) * TANGAN) for t in (i / N * 2 * PI for i in range(N))], ax, .024, DARK, KULIT, .024); kotak(.02, .035, .32, *SETIR, BAJA, LOGAM, .008, rz=math.atan2(ax.y, ax.x)); silinder(.046, tuple(SETIR), tuple(ax), .05, JINGGA, CAT); pipa([tuple(SETIR), tuple(SETIR - ax * .30), (1.45, .45, 0)], .024, DARK, POLOS, belok=.05, n=6, seg=1)

def bak():
    b0, b1, y = K['geo']['bed']; L = b1 - b0; mx = (b0 + b1) / 2   # lantai bak tepat di y: muatan digambar berdiri di atasnya
    for i in range(5): kotak(L + .04, .06, .27, mx, y - .03, (i - 2) * .284, '#b98350', KAYU, .010)
    for s in (1, -1):
        kotak(L + .10, .10, .06, mx, y - .02, s * .715, BIRU2, CAT, .012); bantal(L + .06, .34, .055, mx, y + .24, s * .712, BIRU, r=.026, t=.022); bantal(L + .10, .060, .10, mx, y + .43, s * .712, KREM, r=.030, t=.026)
        [bantal(.075, .33, .035, x, y + .235, s * .748, BIRU, r=.016, t=.012) for x in (b0 + .10, b1 - .10)]
        prisma(lengkung(RX, RL + .055, .12, 2.52) + lengkung(RX, RL, .12, 2.52)[::-1], s * .66, s * 1.29, KREM, bevel=.022, sudut=50)   # sayap roda belakang
        bantal(.10, .05, .16, -2.09, y + .02, s * .52, '#d81f12', NYALA, r=.04, t=.018, rz=PI / 2)
    bantal(.075, .42, 1.40, -2.03, y + .25, 0, BIRU, r=.034, t=.026); bantal(.11, .060, 1.50, -2.03, y + .48, 0, KREM, r=.030, t=.026); teks('SI KOTAK', .150, hadap(-2.070, y + .25, 0, -1), PUTIH, POLOS, .010)

def rangka():
    for s in (1, -1): kotak(3.80, .12, .09, -.12, -.20, s * .32, ARANG, LOGAM, .012)
    for x in (RX, FX): kotak(.10, .10, .80, x, -.19, 0, ARANG, LOGAM, .010)
    bantal(.46, .20, .30, -.62, -.20, .54, BAJA2, LOGAM, r=.07, t=.06); denah(bulat([(-1.98, -.66), (-2.12, -.66), (-2.12, .66), (-1.98, .66)], [.02, .07, .07, .02], 3), -.21, -.05, KREM, CAT, bevel=.035)

def sopir():   # sopir helm sederhana; hapus grup ini bila sudah punya tokoh sungguhan (references/tokoh.md)
    grup('sopir'); p = lambda x, y, z=0: (kx + x * ks, ky + y * ks, kz + z * ks)
    bola(.31 * ks, p(-.02, .74), JINGGA, CAT, .92, 1.25, 1.05, n=16); bola(.37 * ks, p(.05, 1.42), KREM, CAT, 1.02, .98, 1.0, n=20)   # badan dan helm
    def kaca(b):   # kaca helm membungkus dari pelipis ke pelipis, meruncing di ujungnya
        n = 24 if hd() else 12; W = 1.62 - (b + .02) ** 2 * 3.2; q = lambda a, r: p(.05 + math.cos(a) * r * 1.02 * math.cos(b), 1.42 + math.sin(b) * r * .98, math.sin(a) * r * math.cos(b)); return [q(lerp(-W, W, i / n), .388) for i in range(n + 1)] + [q(lerp(W, -W, i / n), .34) for i in range(n + 1)]
    loft([kaca(lerp(-.40, .36, i / (10 if hd() else 4))) for i in range(11 if hd() else 5)], HITAM, KROM, bevel=.006)
    for s in (1, -1): pipa([p(.02, .98, s * .26), p(.26, .72, s * .42), (SETIR.x - .03, SETIR.y + .01, SETIR.z + s * TANGAN)], .070 * ks, JINGGA, CAT, belok=.10, n=8); bola(.095 * ks, (SETIR.x, SETIR.y + .01, SETIR.z + s * TANGAN), HITAM, KULIT, n=10); pipa([p(.02, .46, s * .15), p(.42, .44, s * .20), p(.52, .10, s * .20)], .095 * ks, BIRU2, KAIN, belok=.14, n=8)

# ---------- Suku yang bisa diganti: angka 0 = bawaan ----------
def bemper0():   # balok krem membulat
    grup('bemper0'); denah(bulat([(1.76, -.76), (2.04, -.76), (2.04, .76), (1.76, .76)], [.02, .14, .14, .02], 4), -.25, -.02, KREM, CAT, bevel=.055, seg=2)
    bantal(.11, .02, .34, 2.044, -.135, 0, PUTIH, POLOS, r=.02, t=.006, rz=-PI / 2); teks('K 1 TA', .060, hadap(2.056, -.135, 0), DARK, POLOS, .004)
def bemper1():   # pipa ganda dan dua lampu sorot
    grup('bemper1')
    for y in (-.22, .0): pipa([(1.74, y, -.70), (2.02, y, -.70), (2.02, y, .70), (1.74, y, .70)], .045, KROMA, KROM, belok=.13, n=10)
    for s in (1, -1): pipa([(2.02, -.22, s * .52), (2.02, .0, s * .52)], .034, KROMA, KROM, n=8); lampu((2.03, -.11, s * .27), .095, badan=HITAM, jb=POLOS)
def roda(nama):   # ban, tutup belakang, tromol; velgnya grup sendiri supaya bisa diganti
    grup(nama); ban(WR, .25, blok=15, dalam=.58); P = [(.435, -.17), (.36, -.10), (0, -.10)]; putar(P, (0, 0, 0), (0, 0, 1), IRON, LOGAM, n=20, tutup=False) if hd() else juring(P, 15, 5, IRON, LOGAM, .5)
def velg(nama, P, col, jenis):   # piringan putar dari profil (jari-jari, z); versi ringan memakai lima juring kembar
    grup(nama); putar(alat.halusKurva(P, 50), (0, 0, 0), (0, 0, 1), col, jenis, n=30, tutup=False) if hd() else juring(P, 30, 5, col, jenis, 1.5)
def dop(r, z): putar([(r * 1.10, z - .14), (r * 1.08, z - .03), (r * .78, z), (0, z + .008)], (0, 0, 0), (0, 0, 1), JINGGA, CAT, n=16, tutup=False)
def velg0():   # mangkuk krem, dop jingga
    velg('velg0', [(.12, .11), (.17, .10), (.24, .115), (.31, .10), (.355, .045), (.385, .06), (.400, .17), (.415, .215), (.440, .222), (.448, .185)], KREM, CAT); dop(.135, .19); [baut((math.cos(a) * .205, math.sin(a) * .205, .112), (0, 0, 1), .017) for a in (i / 5 * 2 * PI for i in range(5))]
def velg1():   # bintang lima krom
    velg('velg1', [(0, -.02), (.20, -.03), (.330, -.01), (.372, .06), (.395, .18), (.415, .215), (.440, .222), (.448, .185)], BAJA2, LOGAM)
    for i in range(5):
        c, s = math.cos(i / 5 * 2 * PI + PI / 2), math.sin(i / 5 * 2 * PI + PI / 2); loft([[(c * r - s * u, s * r + c * u, z) for u, z in ((-w, z1), (w, z1), (w * 1.12, z1 - t), (-w * 1.12, z1 - t))] for r, w, z1, t in ((.06, .070, .175, .10), (.22, .062, .165, .09), (.34, .072, .170, .08), (.408, .100, .185, .07))], KROMA, KROM, bevel=.012)
    dop(.095, .205)

SUSUN = {'bodi': bodi, 'sopir': sopir, 'roda-d': lambda: roda('roda-d'), 'roda-b': lambda: roda('roda-b'), 'bemper0': bemper0, 'bemper1': bemper1, 'velg0': velg0, 'velg1': velg1}
SIMETRI = {'roda-d': 5, 'roda-b': 5, 'velg0': 5, 'velg1': 5}   # bentuk roda berulang tiap 1/5 putaran, jadi teksturnya dipakai lima kali
