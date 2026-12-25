# Lentera gendut: contoh satu benda bebas. Alasnya di y = 0, tengahnya di x = z = 0, ukurannya meter. Aturannya ada di references/geometri.md.
# Tiap fungsi dijalankan dua kali: hd() benar = versi rapat (sumber detail untuk tekstur), salah = versi ringan yang dipakai di web. Siluetnya harus sama.
UTAMA, UTAMA2, KEDUA, AKSEN = '#24698c', '#153f57', '#ffe9bf', '#ff7a2f'
CATKU = (UTAMA, UTAMA2, KEDUA, AKSEN)   # utama, utama gelap, kedua, aksen: hanya muka berjenis CAT dengan hex ini yang bisa diganti warnanya di halaman
BAJA, ARANG = '#8b919c', '#2c2e36'
CX, CY, S = .90, 1.44, 1.32   # tengah rumah lampu yang menggantung, dan besarnya: kepala sengaja kebesaran untuk tiangnya
PUTAR = lambda P, col, jenis=CAT, **k: putar([(r * S, CY + t * S) for r, t in P], (CX, 0, 0), (0, 1, 0), col, jenis, **k)   # profil (jari-jari, tinggi) diputar pada sumbu rumah lampu
keliling = lambda n, r, t, a0=0: [(CX + math.cos(a) * r * S, CY + t * S, math.sin(a) * r * S) for a in (a0 + i / n * 2 * PI for i in range(n))]
perut = lambda t: .30 + .115 * math.cos(t * 2.6)   # jari-jari kaca menurut tinggi t = -.42 .. .20

def bodi(): grup('bodi'); tiang(); rumah()

def tiang():
    # Kaki dua undakan, tiga kali lebih lebar dari tiangnya supaya terasa berat
    putar([(.44, .0), (.52, .03), (.52, .15), (.46, .21), (.37, .24), (.35, .30), (.34, .37), (.28, .44), (.0, .45)], (0, 0, 0), (0, 1, 0), UTAMA2, CAT, n=24)
    putar([(.535, .04), (.568, .065), (.568, .115), (.535, .14)], (0, 0, 0), (0, 1, 0), KEDUA, CAT, n=24, tutup=False)
    # Tiang gemuk, sedikit bersandar, melengkung seperti leher angsa dan menipis ke ujung
    pipa([(0, .34, 0), (-.10, 1.45, 0), (-.03, 2.74, 0), (CX, 2.74, 0), (CX, 2.46, 0)], .175, UTAMA, CAT, belok=.55, n=14, seg=8, r2=.100)
    for x, y, r in ((-.015, .53, .232), (-.075, 1.30, .212)):   # gelang krem dan bautnya
        putar([(r - .055, -.085), (r, -.062), (r + .014, 0), (r, .062), (r - .055, .085)], (x, y, 0), (0, 1, 0), KEDUA, CAT, n=18, tutup=False)
        for a in (PI / 4 + i * PI / 2 for i in range(4)): baut((x + math.cos(a) * (r + .010), y, math.sin(a) * (r + .010)), (math.cos(a), 0, math.sin(a)), .026, BAJA)
    # Penopang besi dan las di kedua ujungnya
    pipa([(-.02, 1.86, 0), (.16, 2.22, 0), (.56, 2.68, 0)], .045, BAJA, LOGAM, belok=.22, n=8)
    for x, y in ((.02, 1.89), (.55, 2.655)): las([(x + math.cos(a) * .058, y + math.sin(a) * .032, math.sin(a) * .058) for a in (i / 14 * 2 * PI for i in range(15))], .014)

def rumah():
    gelang([(CX + math.cos(a) * .095, 2.375 + math.sin(a) * .095, 0) for a in (i / 16 * 2 * PI for i in range(16))], (0, 0, 1), .032, BAJA, LOGAM)   # cincin gantung
    # Topi jamur: tepinya tebal dan membulat, bukan kerucut tajam
    PUTAR([(.0, .66), (.085, .65), (.115, .58), (.17, .54), (.34, .45), (.49, .33), (.535, .24), (.52, .185), (.46, .175), (.34, .20)], UTAMA, n=24, tutup=False)
    PUTAR([(.500, .175), (.548, .195), (.566, .235), (.548, .275), (.510, .290)], KEDUA, n=24, tutup=False)
    # Kaca berperut, api gendut di dalamnya, dan sangkar besi
    PUTAR([(perut(t), t) for t in (lerp(-.42, .20, i / 8) for i in range(9))], '#ffffff', KACA, n=20, tutup=False, akhir='-k')
    PUTAR(alat.halusKurva([(.0, -.40), (.13, -.36), (.205, -.24), (.205, -.13), (.145, .0), (.06, .10), (.0, .16)], 14), '#ffb52e', NYALA, n=14, warna=lambda f: '#ffd95e' if f.calc_center_median().z < CY - .16 * S else '#ffab2a' if f.calc_center_median().z < CY + .02 * S else '#ff7f1c')   # api: kuning di perut, jingga di ujung
    for i in range(6):
        a = i / 6 * 2 * PI + PI / 6; pipa([(CX + math.cos(a) * (perut(t) + .018) * S, CY + t * S, math.sin(a) * (perut(t) + .018) * S) for t in (-.43, -.26, -.10, .06, .21)], .036, ARANG, LOGAM, belok=.12, n=6)
    gelang(keliling(24, perut(-.10) + .022, -.10), (0, 1, 0), .030, ARANG, LOGAM)
    # Mangkuk bawah, bibir krem, kenop aksen
    PUTAR([(.0, -.66), (.10, -.655), (.24, -.60), (.335, -.51), (.355, -.435), (.33, -.405), (.0, -.40)], UTAMA, n=20)
    PUTAR([(.345, -.475), (.378, -.46), (.385, -.435), (.370, -.41), (.335, -.40)], KEDUA, n=20, tutup=False)
    for p, q in zip(keliling(8, .452, .36), keliling(8, .515, .44)): baut(p, Vector(q) - Vector(p), .028, BAJA)   # paku keling di topi, tegak lurus permukaannya
    bola(.115, (CX, CY - .73 * S, 0), AKSEN, CAT, 1, 1.05, 1, n=12)

SUSUN = {'bodi': bodi}
