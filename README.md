# Studio 3D Kartun

Skill untuk agen AI agar bisa membuat 3D seperti studio game: **bentuknya kartun, bahannya nyata, geraknya menuruti gaya fisika**.

Benda dibentuk dan dipanggang di Blender, lalu hidup di web bersama alam, cahaya, asap, api, dan air yang sungguh dihitung. Temanya bebas, gayanya tetap.

![Enam konsep contoh: truk di padang semi, lembah salju, gurun senja, hutan malam, dan kampung hujan; lalu peti harta karun di dasar laut](gambar/konsep.jpg)

## Pasang

**1. Unduh alatnya.** Yang sudah ada tidak perlu dipasang lagi.

| Alat | Untuk | Unduh |
|---|---|---|
| Node.js 22 ke atas | menjalankan semuanya (wajib) | [nodejs.org](https://nodejs.org/en/download) |
| Git | mengunduh skill ini | [git-scm.com](https://git-scm.com/downloads) |
| Chrome atau Edge | memotret hasil untuk diperiksa | [google.com/chrome](https://www.google.com/chrome/) |
| Blender 4.5 LTS | membentuk dan memanggang benda baru | [blender.org](https://www.blender.org/releases/4-5/) |
| Python 3.10 ke atas | ikon, tekstur, gambar suara | [python.org](https://www.python.org/downloads/), lalu `python -m pip install numpy pillow scipy` |

Hanya untuk tokoh dan gambar konsep: akun [Meshy](https://www.meshy.ai/) (berbayar) dan pembuat gambar AI yang menerima gambar acuan.

**2. Salin ini ke agen AI-mu** (Claude Code, Codex, atau agen lain yang mengenal `SKILL.md`):

```text
Pasang skill dari https://github.com/faisalekasyahputra/studio-3d-kartun ke folder skill agent-mu (Claude Code: ~/.claude/skills/studio-3d-kartun, Codex: ~/.codex/skills/studio-3d-kartun). Jangan menimpa folder yang sudah ada. Sesudah itu jalankan "node alat/cek.mjs" di folder skill itu, lalu beri tahu aku alat apa yang belum ada beserta tautan unduhnya. Jangan memasang alat apa pun tanpa izinku.
```

Atau pasang sendiri (untuk Codex, ganti `.claude` dengan `.codex`):

```bash
git clone https://github.com/faisalekasyahputra/studio-3d-kartun "$HOME/.claude/skills/studio-3d-kartun"
```

## Pakai

Buka sesi baru, lalu tulis apa yang ingin dibuat. Contohnya:

```text
Pakai skill studio-3d-kartun. Buat pasar malam sehabis hujan: gerobak mi jadi benda utamanya, uap mengepul dari pancinya, jalanannya basah.
```

```text
Pakai skill studio-3d-kartun. Tambahkan api unggun dan asapnya ke adegan three.js di folder ini, dan buat adegannya bergaya sama dengan skill itu.
```

Agennya mengisi kartu gaya dulu, lalu menunjukkan gambar di setiap langkah supaya kamu bisa mengoreksi sejak awal.

Dua kalimat itu sudah dicoba pada agen yang baru pertama kali membuka skill ini, tanpa koreksi di tengah jalan dan tanpa layanan berbayar. Atas: adegan awalnya, lalu sesudah agennya selesai. Bawah: pasar malam yang dimulai dari nol. Dasar laut di gambar paling atas juga berawal dari percobaan seperti itu, lalu dirapikan dan dimasukkan ke contoh.

![Adegan three.js polos menjadi perkemahan senja dengan api unggun; pasar malam sehabis hujan dengan gerobak mi](gambar/hasil.jpg)

## Coba contohnya

```bash
node "$HOME/.claude/skills/studio-3d-kartun/alat/mulai.mjs" panggung-ku "Panggung Ku"
cd panggung-ku
npm install
npm run dev
```

Buka alamat yang dicetaknya. Tombol di atas mengganti konsep, tombol di kanan atas berpindah panggung.

| Panggung | Kendalinya |
|---|---|
| Berkendara | panah kanan gas, panah kiri rem, spasi jet; di HP memakai pedal di layar |
| Keliling | seret untuk mengitari, gulir atau cubit untuk mendekat, panah untuk berputar |

## Cara membentuknya

Siluet, tanah liat, bahan, lalu dunianya. Bentuk ditulis sebagai kode, jadi bisa diulang dan diubah tanpa menggambar ulang.

![Truk dan lentera: siluet hitam, tanah liat, bahan jadi, lalu di dunianya](gambar/proses.jpg)

## Efeknya

Asap, api, dan debu dihitung sebagai gas di kartu grafis. Air dihitung sebagai air. Semuanya keluar dari sebabnya: kayu yang terbakar, ban yang selip, roda yang masuk kolam, benda yang jatuh.

![Api unggun, ledakan, asap dan serpihannya, genangan sehabis hujan, cipratan kolam, semburan jet](gambar/efek.jpg)

## Isinya

| Panduan | Isi |
|---|---|
| [SKILL.md](SKILL.md) | urutan kerja delapan langkah |
| [gaya.md](references/gaya.md) | gayanya, dan cara membawanya ke tema lain |
| [geometri.md](references/geometri.md) | membentuk di Blender, memanggang detail ke model ringan |
| [cahaya.md](references/cahaya.md), [alam.md](references/alam.md) | langit, sinar, kabut, tanah, tanaman, batu, kejauhan |
| [efek.md](references/efek.md), [gerak.md](references/gerak.md) | asap, api, air, serpihan, bobot, pegas, suara |
| [tokoh.md](references/tokoh.md), [gambar.md](references/gambar.md), [prompt.md](references/prompt.md) | tokoh, gambar konsep, ikon, dan kalimat siap pakainya |
| [uji.md](references/uji.md) | memotret dan memeriksa hasil, laju, HP, dan memindahkannya ke proyek lain |
| [templat/](templat) | dua panggung yang bisa langsung dijalankan: enam konsep, truk, lentera, api unggun, peti harta karun, semua efek |

## Sudah dan belum dicoba

Sudah: Windows 11, Chrome, Blender 4.5.3, kartu grafis NVIDIA dan Intel. Di Linux: pemasangan, uji, dan bangunannya. Belum: memotret dan Blender di Linux, macOS, browser selain Chrome, dan HP sungguhan (ukuran layarnya sudah, lajunya belum).
