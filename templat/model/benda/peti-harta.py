# Peti harta karun tua: badan pendek gemuk dari papan, tutup kubah kebesaran, pelat kunci kebesaran di mukanya. Alasnya di y = 0, mukanya ke +z, satuannya meter.
# 'tutup' berputar di garis engsel (y = 1.015, z = -.775); 'koin' satu keping di titik nol untuk disebar di pasir. Ditimbun dan dimiringkannya di halaman (src/peti.js), di sini ia berdiri tegak.
PAPAN1, PAPAN2, PAPAN3, DALAM = '#b06a3c', '#96552f', '#c07c49', '#4a2c1e'
KUNING, KUNING2, EMAS, EMAS2 = '#d79a40', '#94602f', '#ffb03c', '#f58f1e'   # lebih jingga daripada di darat: logamnya memantulkan air yang biru, dan kuning kali biru = hijau
TERITIP, LUMUT, PASIR, PATINA = '#d9ccb6', '#7f9c56', '#cfb588', '#69ab98'
CATKU = ('#000001', '#000002', '#000003', '#000004')   # tidak ada muka bercat: semuanya kayu dan logam
JANGKAU = .045; TEKSTUR = 1536
LB, DL, TG = 2.30, 1.44, 1.00                          # lebar (x), dalam (z), tinggi badan
Y0, RZ, RY = TG + .035, DL / 2 + .035, .70             # tutup: alasnya, setengah dalamnya, tinggi kubahnya (kebesaran)
ENGSEL = Vector((0, TG + .015, -DL / 2 - .055))
sempit = lambda x, y, z: (x * (1 - .15 * (1 - y / TG)), y, z * (1 - .15 * (1 - y / TG)))   # badan menyempit ke bawah
def unik(o): o['unik'] = 1; return o
def papan(x0, x1, z0, z1, y0, y1, w, j, ubah=sempit, bevel=.022): return denah([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, w, j, bevel=bevel, ubah=ubah)
def koin1(p, arah, r=.105, w=EMAS, n=8): h = r * .17; putar([(r * .78, -h * .5), (r * .84, -h), (r, -h * .8), (r, h * .8), (r * .84, h), (r * .78, h * .5)], p, arah, w, LOGAM, n=n)
def teritip(p, arah, r): putar([(r * 1.2, -.012), (r * .98, r * .26), (r * .66, r * .62), (r * .52, r * .62), (r * .42, r * .42)], p, arah, TERITIP, KAIN, n=8)   # kawah lebar dan dangkal: lubang yang sempit dan dalam terbaca sebagai tengkorak

def bercak(pusat, letak, n, sebar_, r, W, rg, pipih, j=KAIN, **k):   # gerombol bercak tipis yang tepinya tidak beraturan; letak(u, v) = titik di permukaan
    for i in range(n): u, v = (c + rg.gauss(0, s) for c, s in zip(pusat, sebar_)); bola(rg.uniform(.35, 1) ** 1.3 * r, letak(u, v), W[i % len(W)], j, *pipih, n=6, **(dict(rx=PI / 2 - v) if k else {}))

TEMPA = (KUNING, '#dfa950', '#c18a3c', KUNING, '#cc9340')   # kuningan tempa: penyok dan warnanya tidak rata, jadi pantulannya pecah dan tidak terbaca sebagai plastik
def tempa(rg, n, pusat, letak, sebar_, pipih): [bercak((c + rg.uniform(-s, s) * L for c, s, L in zip(pusat, sebar_, (1, 1))), letak, 1, (0, 0), .055, (TEMPA[i % 5],), rg, pipih, LOGAM) for i in range(n)]

def bodi():
    grup('bodi'); a, b = LB / 2, DL / 2
    papan(-a + .05, a - .05, -b + .05, b - .05, .0, .07, DALAM, KAYU)                                  # alas
    for i, (y0, y1) in enumerate(((.03, .33), (.345, .645), (.66, .985))):                             # tiga baris papan
        w = (PAPAN2, PAPAN1, PAPAN3)[i]
        if i == 1:                                                                                     # papan muka yang retak: potongan kanannya melorot
            unik(papan(-a, .43, b - .085, b, y0, y1, w, KAYU)); unik(papan(.465, a, b - .085, b, y0, y1, PAPAN2, KAYU, lambda x, y, z: sempit(x, y - .05 * (x - .43), z + .03 * (x - .43))))
        else: unik(papan(-a, a, b - .085, b, y0, y1, w, KAYU))
        papan(-a, a, -b, -b + .085, y0, y1, w, KAYU)
        for s in (-1, 1): x = sorted((s * a, s * (a - .085))); papan(*x, -b + .09, b - .09, y0, y1, (PAPAN1, PAPAN3, PAPAN2)[i], KAYUZ)
    for z in (b - .10, -b + .075): papan(-a + .075, a - .075, z, z + .025, .05, TG - .04, DALAM, KAYU, bevel=0)   # lapisan dalam: menutup sela papan
    for x in (a - .10, -a + .075): papan(x, x + .025, -b + .10, b - .10, .05, TG - .04, DALAM, KAYUZ, bevel=0)
    # Bingkai kuningan di bibir, dua sabuk tegak
    for z0, z1 in ((b - .05, b + .035), (-b - .035, -b + .05)): o = papan(-a - .035, a + .035, z0, z1, TG - .10, TG + .01, KUNING, LOGAM); z0 > 0 and unik(o)   # yang di muka tertutup pelat kunci: gelapnya tidak boleh ikut ke belakang
    for x0, x1 in ((a - .05, a + .035), (-a - .035, -a + .05)): papan(x0, x1, -b + .045, b - .045, TG - .098, TG + .008, KUNING, LOGAM)
    for x in (-.68, .68):
        for z0, z1 in ((b - .02, b + .034), (-b - .034, -b + .02)): papan(x - .09, x + .09, z0, z1, .02, TG - .095, KUNING, LOGAM)
        silinder(.052, (x, ENGSEL.y, ENGSEL.z), (1, 0, 0), .30, KUNING2, b=.016)                       # engsel
        for y in (.18, .46, .76): baut(sempit(x, y, b + .036), (0, 0, 1), .034, KUNING2); baut(sempit(x, y, -b - .036), (0, 0, -1), .034, KUNING2)
    for i in range(7): x = lerp(-a + .12, a - .12, i / 6); abs(x) > .5 and baut((x, TG - .045, b + .037), (0, 0, 1), .026, KUNING2)
    # Pelat kunci kebesaran dan lubang kuncinya
    tameng = lambda k: bulat([(x * k, (y - .70) * k + .70) for x, y in ((-.43, 1.0), (-.44, .58), (0, .22), (.44, .58), (.43, 1.0))], [r * k for r in (.05, .17, .20, .17, .05)], 3)
    unik(prisma(tameng(1), b - .02, b + .085, KUNING, LOGAM, bevel=.024))
    if hd(): prisma(tameng(.84), b + .07, b + .094, KUNING2, LOGAM, bevel=.008); prisma(tameng(.76), b + .07, b + .100, KUNING, LOGAM, bevel=.004)
    LK = [(math.cos(t) * .080, .745 + math.sin(t) * .080) for t in (lerp(-.9, PI + .9, i / 12) for i in range(13))] + [(-.088, .535), (.088, .535)]
    prisma(LK, b + .06, b + .104, '#241812', POLOS, bevel=0); gelang([(x * 1.30, (y - .69) * 1.17 + .692, b + .096) for x, y in LK], (0, 0, 1), .021, KUNING2, LOGAM)
    for x, y in ((-.385, .955), (.385, .955), (-.395, .62), (.395, .62)): baut((x, y, b + .086), (0, 0, 1), .032, KUNING2)
    # Pegangan di kedua sisi: pelat, dua telinga, dan cincinnya yang menggantung
    for s in (-1, 1):
        q = a - .035; papan(*sorted((s * q, s * (q + .055))), -.24, .24, .56, .74, KUNING, LOGAM)
        gelang([(s * (q + .10 + .10 * math.sin(t * .5) ** 2 * (1 if math.sin(t) < 0 else .4)), .655 + min(0, math.sin(t)) * .21 + max(0, math.sin(t)) * .02, math.cos(t) * .19) for t in (i / 18 * 2 * PI for i in range(18))], (s, 0, 0), .032, KUNING2, LOGAM)
    harta()
    for p, n, r in (((-a - .01, .50, b - .25), (-1, .1, .2), .06), ((-a + .20, .56, b), (0, .1, 1), .062), ((-a + .29, .49, b), (0, .1, 1), .045), ((-a + .13, .46, b), (-.1, 0, 1), .05), ((-a - .01, .42, b - .36), (-1, .1, .2), .045), ((a - .16, .80, b), (0, .1, 1), .05), ((a - .25, .84, b), (0, .1, 1), .036)): teritip(sempit(*p), n, r)
    if hd():   # lumut tipis di papan, naik dari pasir
        rg = random.Random(23)
        for s in (-1, 1):
            tempa(rg, 90, (0, TG - .045), lambda u, v: (u, v, s * (b + .0335)), (a, .05), (1.1, .8, .10)); tempa(rg, 60, (0, TG - .045), lambda u, v: (s * (a + .0335), v, u), (b, .05), (.10, .8, 1.1)); tempa(rg, 90, (0, 0), lambda u, v: (u, TG + .0085, s * (b - .008) + v), (a, .04), (1.1, .10, .8)); tempa(rg, 60, (0, 0), lambda u, v: (s * (a - .008) + v, TG + .0065, u), (b, .04), (.8, .10, 1.1))
            tempa(rg, 26, (0, .65), lambda u, v: (s * (a + .0185) * (1 - .15 * (1 - v)), v, u), (.22, .08), (.10, .9, 1.1))
            for x in (-.68, .68): tempa(rg, 40, (x, .45), lambda u, v: sempit(u, v, s * (b + .0325)), (.08, .43), (.9, 1.1, .10))
        tempa(rg, 110, (0, .66), lambda u, v: (u, v, b + .0985), (.27, .30), (1, 1, .10))
        rg = random.Random(11)
        for i in range(20): bercak((rg.uniform(-a + .1, a - .1), .30 + rg.random() * .5), lambda u, v, s=1 if i % 3 else -1: sempit(max(-a, min(a, u)), v, s * (b - .003)), 16, (.085, .035), .040, (LUMUT, '#6b8a4c', '#8d9a5a'), rg, (1.3, .9, .15))
        for i in range(12): s = -1 if i % 3 else 1; bercak((rg.uniform(-b + .1, b - .1), .30 + rg.random() * .5), lambda u, v, s=s: sempit(s * (a - .003), v, max(-b, min(b, u))), 14, (.08, .035), .038, (LUMUT, '#6b8a4c'), rg, (.15, .9, 1.3))
        for x in (-.68, .68): bercak((x, .45), lambda u, v: sempit(u, v, b + .033), 26, (.05, .16), .020, (PATINA, '#4f9384'), rg, (1, 1.2, .16))   # patina di kuningan
        bercak((.20, .55), lambda u, v: (u, v, b + .084), 26, (.12, .08), .026, (PATINA, '#4f9384'), rg, (1.2, 1, .14)); bercak((.10, .40), lambda u, v: (u, v, b + .083), 22, (.16, .07), .030, ('#7d4f28', '#8a5a2c'), rg, (1.3, 1, .14)); bercak((-.30, .88), lambda u, v: (u, v, b + .084), 18, (.06, .05), .022, (PATINA, '#4f9384'), rg, (1.2, 1, .14))

def harta():
    pusat, S = Vector((0, .74, 0)), Vector((1.0, .45, .585)); rg = random.Random(7); atas = lambda x, z: math.sqrt(max(0, 1 - (x / S.x) ** 2 - (z / S.z) ** 2)) * S.y + pusat.y
    def kulit(x, z): y = atas(x, z); return Vector((x, y, z)), Vector((x / S.x ** 2, (y - pusat.y) / S.y ** 2, z / S.z ** 2)).normalized()
    bola(1, tuple(pusat), EMAS2, LOGAM, *S, n=20); a, b = LB / 2 - .095, DL / 2 - .095; papan(-a, a, -b, b, .56, .70, EMAS2, LOGAM, bevel=0)   # hamparan koin sampai ke sudut, supaya pasir di bawahnya tidak terlihat
    if hd():
        for i in range(150):
            x, z = rg.uniform(-.98, .98), rg.uniform(-.55, .55)
            if (x / S.x) ** 2 + (z / S.z) ** 2 > .72: koin1((x, .708 + rg.random() * .012, z), (rg.uniform(-.22, .22), 1, rg.uniform(-.22, .22)), .085, (EMAS, EMAS2, '#ffc562')[i % 3], 7)
        for i in range(330): r, t = math.sqrt(rg.random()) * .97, rg.random() * 2 * PI; p, n = kulit(math.cos(t) * r * S.x, math.sin(t) * r * S.z); koin1(tuple(p + n * .004), tuple(n + Vector((rg.uniform(-.4, .4), rg.uniform(-.2, .4), rg.uniform(-.4, .4)))), .085, (EMAS, EMAS2, '#ffc562')[i % 3], 7)
    rg = random.Random(3)
    for i in range(17):   # koin yang menonjol: ada di kedua versi
        r, t = .25 + .62 * ((i * .618) % 1), i * 2.4; p, n = kulit(math.cos(t) * r * S.x, math.sin(t) * r * S.z); koin1(tuple(p + n * .035), tuple(n + Vector((rg.uniform(-.9, .9), .1, rg.uniform(-.6, .9)))), .115, (EMAS, '#ffc562')[i % 2])
    for x, z, r, w in ((-.36, .30, .115, '#ea2a4f'), (.30, .34, .10, '#18b582'), (.62, .12, .11, '#3a78f5'), (-.70, .08, .09, '#18b582'), (.05, .42, .08, '#ea2a4f')):   # permata bersegi enam
        p, n = kulit(x, z); m = Matrix.Translation(p + n * r * .45) @ (n + Vector((.3, 0, .5))).to_track_quat('Y', 'X').to_matrix().to_4x4(); loft([[tuple(m @ Vector((math.cos(j / 6 * 2 * PI) * q * r, t * r, math.sin(j / 6 * 2 * PI) * q * r))) for j in range(6)] for q, t in ((.12, -.85), (1, 0), (1, .16), (.58, .52))], w, KROM, bevel=.008)
    p, n = kulit(-.06, .02); putar([(.12, .0), (.125, .02), (.05, .045), (.03, .09), (.032, .15), (.07, .19), (.135, .27), (.15, .36), (.145, .42), (.125, .42), (.10, .29), (.0, .25)], tuple(p - n * .03), (.34, 1, .30), '#d8bda4', LOGAM, n=14)   # piala perak
    for i in range(11): t = i / 10; p, n = kulit(lerp(.12, .74, t), .10 + .24 * math.sin(t * 5)); bola(.043, tuple(p + n * .035), '#fff0e2', POLOS, n=6)   # untaian mutiara

def tutup():
    grup('tutup'); a = LB / 2; gembung = lambda x: 1 - (x / a) ** 2; XS = [lerp(-a, a, i / (12 if hd() else 4)) for i in range(13 if hd() else 5)]; titik = lambda x, t, h=0: (x, Y0 + math.sin(t) * (RY * (1 + .20 * gembung(x)) + h), math.cos(t) * (RZ * (1 + .025 * gembung(x)) + h)); arah = lambda t: (0, math.sin(t) / RY, math.cos(t) / RZ)
    n = 8; m = 6 if hd() else 2
    for i in range(n):   # bilah kayu sepanjang lengkung
        t0, t1 = PI * i / n + .010, PI * (i + 1) / n - .010; T_ = [lerp(t0, t1, k / m) for k in range(m + 1)]; loft([[titik(x, t) for t in T_] + [titik(x, lerp(t0 - .014, t1 + .014, k / m), -.075) for k in reversed(range(m + 1))] for x in XS], (PAPAN1, PAPAN3, PAPAN2)[i % 3], KAYU, bevel=.02)
    for s in (-1, 1): q = 24 if hd() else 12; loft([[titik(x, PI * k / q, -.06) for k in range(q + 1)] for x in sorted((s * (a - .10), s * (a - .025)))], PAPAN2, KAYUZ, bevel=.02)   # papan ujung
    if hd(): loft([[titik(x, PI * k / 24, -.066) for k in range(25)] + [titik(x, PI * k / 24, -.085) for k in reversed(range(25))] for x in XS], DALAM, KAYU)
    for x in (-.68, .68):   # sabuk melintang di atas kubah
        q = 30 if hd() else 14; loft([[titik(x + u, lerp(-.01, PI + .01, k / q), h) for u, h in ((-.09, -.02), (.09, -.02), (.09, .036), (-.09, .036))] for k in range(q + 1)], KUNING, LOGAM, bevel=.012)
        for k in range(1, 9): t = PI * k / 9; baut(titik(x, t, .036), arah(t), .034, KUNING2)
    z = RZ + .012; unik(kotak(LB + .07, .115, .075, 0, Y0 + .055, z, KUNING, LOGAM, bevel=.022)); kotak(LB + .07, .115, .075, 0, Y0 + .055, -z, KUNING, LOGAM, bevel=.022)
    for s in (-1, 1): kotak(.075, .113, 2 * RZ - .05, s * (a - .002), Y0 + .055, 0, KUNING, LOGAM, bevel=.022)
    for i in range(7): x = lerp(-a + .12, a - .12, i / 6); abs(x) > .2 and baut((x, Y0 + .055, z + .038), (0, 0, 1), .026, KUNING2)
    # Lidah pengunci: memeluk kubah lalu turun menutup atas pelat kunci
    lidah = [(.62, .0), (.46, .0), (.30, .0), (.14, .0)]; P = [titik(0, t, .02) for t in (.72, .52, .32)] + [(0, Y0 + .10, z + .055), (0, Y0 - .02, z + .065), (0, TG - .115, z + .068)]
    loft([[(u * w, y + v * ny, zz + v * nz) for u, v in ((-1, -.028), (1, -.028), (1, .03), (-1, .03))] for (x, y, zz), w, (ny, nz) in zip(P, (.12, .18, .205, .205, .19, .13), ((.62, .78), (.45, .89), (.28, .96), (0, 1), (0, 1), (0, 1)))], KUNING, LOGAM, bevel=.02)
    baut((0, Y0 + .055, z + .085), (0, 0, 1), .05, KUNING2); baut((titik(0, .52, .05)), arah(.52), .036, KUNING2)
    for x, t, r in ((.95, 1.02, .062), (1.02, 1.17, .046), (.88, 1.16, .05), (.98, .86, .04), (.36, 1.85, .055), (.45, 1.98, .042), (.27, 1.98, .04), (-.98, 2.3, .055), (-.90, 2.42, .04)): teritip(titik(x, t), arah(t), r)
    if hd():
        rg = random.Random(29)
        for s in (-1, 1): tempa(rg, 90, (0, Y0 + .055), lambda u, v: (u, v, s * (z + .036)), (a, .05), (1.1, .8, .10)); tempa(rg, 60, (0, Y0 + .055), lambda u, v: (s * (a + .034), v, u), (RZ, .05), (.10, .8, 1.1))
        rg = random.Random(5)
        for i in range(24): bercak((rg.uniform(-a + .1, a - .1), PI / 2 + rg.gauss(0, .5)), lambda u, v: titik(max(-a, min(a, u)), v, -.003), 18, (.10, .06), .046, (PASIR, PASIR, '#bda276') if i % 3 else (LUMUT, '#6b8a4c', '#8d9a5a'), rg, (1.3, .15, 1.0), ikut=1)   # pasir dan lumut mengendap di puncak kubah
        for x in (-.68, .68): bercak((x, 1.5), lambda u, v: titik(u, v, .035), 52, (.05, .6), .024, (PATINA, '#4f9384', '#7d4f28'), rg, (1, .15, 1.2), ikut=1)
    if '--buka' in ARG:   # hanya untuk foto: tutupnya dibuka sekian derajat
        r = math.radians(float(opsi('--buka'))); M = Matrix.Translation(G(*ENGSEL)) @ Matrix.Rotation(-r, 4, 'X') @ Matrix.Translation(-G(*ENGSEL)); [o.data.transform(M) for o in BAGIAN[hd()]['tutup']]

def koin(): grup('koin'); koin1((0, 0, 0), (0, 1, 0), .12, EMAS, 14)

SUSUN = {'bodi': bodi, 'tutup': tutup, 'koin': koin}
