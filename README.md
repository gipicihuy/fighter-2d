# Fighter 2D

Game fighting 2D sederhana (HTML5 canvas, tanpa dependensi) dari sprite sheet.
Karakter: **Karakter 1**, **Patrick**, **CEO SAWIT**, **HASHIM MA'JUJ**, dan **RAJA MADURA** (lihat bagian di bawah), (ULT & skill = lempar sawit, ada suara; skill melempar 3 sawit sekaligus di tiga ketinggian (atas, tengah, bawah; tiap sawit 75% damage), dan proyektil hanya bertabrakan kalau tingginya sejajar; damage keluar x1.35, damage masuk x0.72, dari Patrick cuma x0.12 dan dari Karakter 1 cuma x0.08 (geli doang); sawit ULT homing: ngejar target, tidak bisa dihindari/diblok, menembus proyektil kecil (proyektil lawan yang ketabrak pecah berkeping-keping, lengkap dengan serpihan dan suara pecah), bikin lawan sisa sekitar 5 HP kalau kena damage penuh; kalau musuh lebih dari satu, ULT menyebar ke SEMUA musuh dan tiap musuh kena damage berbeda, kira-kira 55% sampai 100%, tetap sakit; ada efek aura emas yang menyebar: gelombang di lantai, sinar, dan pilar api di tiap musuh yang kena). **Dodge otomatis**: karakter OP kadang menghindar sendiri dari pukulan/tendangan/proyektil lawan, lengkap dengan aura, afterimage, banner `DODGE!`, dan suara hindaran. CEO SAWIT peluangnya ±55% (cooldown 0,75 detik), RAJA MADURA dan YANG BRO RASAKAN ±40% (cooldown 1 detik). ULT/beam tidak bisa di-dodge. Gerakan semua karakter dihaluskan (render interpolasi, akselerasi jalan, tempo animasi serang sedikit diperlambat). CEO SAWIT juga lebih cepat (jalan +30%) dan punya **Dash** (Shift/Q atau ketuk 2x arah): meluncur jauh (±140 px, bisa juga di udara 1x per lompat), kebal sesaat di awal, bisa menembus musuh, bisa dipakai kabur dari stun (tanpa arah = mundur), dan bisa disambung langsung ke serangan. Anti-stunlock: stun sawit setengahnya, setelah pulih dari stun ada armor sebentar (tetap kena damage tapi tidak ke-stun), bangun dari knockdown lebih cepat, dan combo baru memaksa knockdown di hit ke-6. Jumlah musuh bisa dipilih 1 sampai 4 di menu (atau `?n=3`): semua musuh nyerang bareng dengan damage normal masing-masing. Arena sangat lebar (2400 px) dengan kamera mengikuti pemain dan zoom otomatis (makin jauh musuh, makin zoom-out), ada minimap kecil di atas, dan CEO SAWIT tetap bertubuh paling besar (sekitar 27% lebih tinggi dari Patrick) sebagai ciri khasnya; panah merah di tepi layar menunjukkan musuh di luar layar. Default: kamu Karakter 1 lawan bot Patrick. Best of 3 ronde.

## RAJA MADURA (karakter baru, pendekar celurit & sarung sakti - OP di bawah CEO SAWIT)
Pendekar legendaris berkacamata, berpeci tinggi hitam (peci selalu terpasang dan tidak pernah dilepas di setiap jurus maupun pose menang), berbaju hitam, dan bersarung merah batik khas Madura. Menguasai jurus celurit ganda (*dual celurit*) serta sarung sakti yang bisa difungsikan sebagai cambuk penjerat.

Stat tier OP (tepat di bawah CEO SAWIT): damage keluar x1.32, damage masuk x0.74 (dari Patrick cuma x0.14, dari Karakter 1 cuma x0.10), kecepatan +28%, dash sangat lincah (cooldown 22 tick), stun hanya 0.4x, armor pulih 50 tick, serta kebal saat menebas celurit berat.

| Tombol | Jurus |
|---|---|
| **J** | **Tebasan Celurit Cepat**: sabetan celurit ringan beruntun |
| **K** | **Sabetan Celurit Ganda**: tebasan ganda dengan lintasan busur merah-putih |
| **L** | **Sabetan Badai Api**: tebasan berat melompat dengan armor, menghantam tanah menghasilkan ledakan api tajam |
| **U** (20 energi) | **Cambuk Sarung Sakti**: menyentak sarung ke depan, menjerat dan menarik musuh mendekat (*pull & stun*) |
| **I** (50 energi) | **ULTI: ULTI CAROK (ANTI MELESET)**: layar freeze dengan banner `ULTI CAROK!` dan seruan *"Carok!"*, sarung sakti melesat ke seantero arena (jangkauan 2400 px, anti meleset, menembus blokir & dodge) yang menjerat dan melilit musuh di mana pun berada (*stun*), menarik musuh dari jauh secara kilat ke depan badan (*global pull*), lalu membabat musuh dengan kombo celurit brutal beruntun (suara tebasan tajam, hitstop bergetar, percikan api merah-emas) dan diakhiri finisher hantaman tanah dahsyat yang mementalkan musuh (*knockdown*)! |

Sprite: `characters/madura/` (`atlas.json` + `spritesheet_transparent.png`).

## HASHIM MA'JUJ (karakter baru, sepadan CEO SAWIT)
Petarung combo yang sudah **diseimbangkan** (sebelumnya terlalu overpower): damage keluar x1.15, damage masuk x0.85 (dari Patrick x0.3, dari Karakter 1 x0.25), jalan +15%, punya **Dash** (Shift/Q atau ketuk 2x arah, cooldown lebih lama dari karakter lain), double jump, anti-stunlock seperti CEO SAWIT, dan tubuh besar (skala 1.2).

**Perubahan balance:** (1) **U dan L punya cooldown** (U 1,5 detik, L 2,5 detik). (2) Damage dari pohon/badak cuma mengisi energi Hashim 0,5x per damage (normal 1,5x), jadi combo tidak bisa jadi loop energi gratis. (3) Damage skill, corner carry, dan wall bounce diturunkan; bonus combo Sawit + Badak x1.25 (dulu x1.6). (4) Pohon sawit **hilang sendiri** (skill 7 detik, ULT 5 detik), maksimal 2 per pemilik, dan ULT sawit raksasa CEO SAWIT menghancurkan pohon yang dilewatinya. (5) **Kulit Badak** cooldown 8 detik, peluang beruntung 10%, damage parry 25%. (6) Peringatan retakan tanah lebih lama (sawit eruption ±0,45 detik), dan **ULT Hashim bisa dihindari dengan Dash** (momen kebal di awal dash).

| Tombol | Jurus |
|---|---|
| J / K | Pukul / tendang normal (ada efek slash biru) |
| **U** (20 energi) | **ATM Sawit / Sawit Eruption** (Special A): retakan tanah + energi hijau sebagai peringatan, lalu pohon kelapa sawit raksasa menyembul tepat di bawah musuh (di depanmu kalau tidak ada musuh) dan melontarkannya ke udara (juggle). Bisa diblok / dihindari dengan menjauh. Cooldown 1,5 detik. |
| **L** (20 energi) | **Badak Jawa Rampage** (Special B): badak menyeruduk cepat. **Corner Carry**: lawan yang kena ditusuk & diseret sampai ujung arena (kamera ikut badak, screen shake terus-menerus). **Wall Bounce**: menabrak dinding, lawan terpental kembali ke tengah arena. Bisa diblok (badak mental) atau dilompati. Cooldown 2,5 detik. |
| **Sawit + Badak Combo** | tekan **U** lalu **L** selagi lawan masih melayang: badak jadi anti-udara, damage x1.25, muncul teks `SAWIT + BADAK COMBO!`. |
| **I** (50 energi) | **ULT: JAWA BEAST RAMPAGE COMBO**: layar freeze, sawit raksasa meletus di bawah musuh (tidak bisa diblok/di-dodge, tapi bisa dihindari dengan Dash), lalu badak raksasa menghantam musuh yang masih melayang, menyeret sampai ujung arena, dan wall bounce dengan ledakan emas (dome, sinar, jamur api, pilar, debu). Total damage besar tapi tidak lagi menghabiskan hampir seluruh HP (kira-kira separuh HP kalau kena penuh), dan bisa membunuh musuh yang HP-nya sudah rendah; kena musuh dalam state apa pun kecuali lagi kebal di awal dash. |

Efek: hitstop tiap kena, screen shake (naik saat badak menyeruduk, maksimal saat wall bounce), hit spark putih-oranye, debu & pecahan tanah, energi hijau keemasan, retakan tanah, glare layar. Karakter lain yang lawan Hashim juga bisa kena Corner Carry / Wall Bounce, termasuk saat Hashim jadi bot.
Sprite: `characters/hashim/` (atlas + sheet transparan; 89 frame, termasuk pohon sawit 8 frame, badak 5 frame, dan pose menang). Logika jurus di `index.html`: `CHARDEF.hashim`, `G.castSummon`, `G.treeTick`, `G.rhinoTick`, `G.wallBounce`.

## Sistem tempo: counter-hit, guard meter, tangkap, combo scaling, burst
- **COUNTER / PUNISH:** kena pukul saat sedang mengayun = `COUNTER!` (damage x1.25, stun x1.45, knockback x1.3, hitstop lebih lama). Kena saat jeda serangan yang meleset (atau tangkapan yang meleset) = `PUNISH!` (damage x1.4). ULT, serangan tembus-blok, dan karakter yang sedang armor tidak kena aturan ini.
- **GUARD METER:** tiap blok menguras guard meter (garis kecil kuning di bawah bar energi; makin besar damage serangan yang diblok, makin banyak terkuras). Habis = `GUARD BREAK!` (stun 52 tick, hitstop, efek cincin merah), lalu meter diisi ulang ke 40. Meter pulih sendiri kalau tidak diserang (lebih cepat saat tidak sedang blok).
- **TANGKAP (THROW):** tekan **G**, atau **Punch + Kick bersamaan**. Menembus blok, jangkauan dekat, kena musuh yang sedang berdiri/jalan/blok (di tanah): damage 13 + `THROW!`, musuh terbanting. Kalau meleset ada jeda panjang yang bisa di-PUNISH. Kalah dari serangan lawan yang lebih dulu keluar. Bot juga bisa nangkap penjaga blok.
- **COMBO SCALING:** damage tiap hit dalam satu combo turun 12% per hit (minimum 40%), dan muncul `N HITS` mulai hit ke-3. Combo otomatis berakhir dengan knockdown di batas `comboKd` tiap karakter.
- **BURST (combo breaker):** saat kena combo (minimal 2 hit) dan energi >= 30, tekan **ULT (I)**: ledakan cahaya biru mendorong semua lawan di dekatmu, kamu bangun lagi dengan armor singkat. Cooldown 2,5 detik. Bot kadang melakukannya juga.

## Tangkisan sawit Raja Madura
Raja Madura bisa menangkis **lemparan sawit kecil CEO SAWIT (skill dasar, 3 jalur)** pakai **serangan dasar (punch / kick / heavy)**: kalau sawit masuk jangkauan pukulan saat ayunan aktif, sawitnya pecah berterbangan (efek sawit melayang + serpihan + cincin emas), muncul teks `NANGKIS SAWIT!`, Madura tidak kena damage dan dapat +10 energi. Jangkauan tangkisan mengikuti jangkauan serangan (tendangan lebih jauh), jadi timing dan jarak tetap menentukan. ULT sawit raksasa tidak bisa ditangkis dengan serangan dasar (tetap lewat Cambuk Sarung / parry). Bot Madura juga kadang menangkis dengan punch/kick (peluang ikut level kesulitan).

## Mode pasukan (1 vs banyak)
Biar karakter OP (CEO SAWIT, Raja Madura, Hashim) bisa "solo" banyak musuh lemah tapi tetap menegangkan. Aktif otomatis kalau satu pemain dihadapi 3 musuh atau lebih:
- **Token serangan:** bot yang mengeroyok satu target dibatasi: hanya 3 yang boleh menyerang sekaligus (4 di level hard), bergiliran tiap sekitar 1 detik. Sisanya mengitari di jarak aman dan menunggu. Tidak ada lagi 8-10 bot memukul serentak.
- **Cleave:** punch/kick/heavy (dan serangan melee lain) juga mengenai hingga 4 musuh lain di dalam jangkauan ayunan, dengan damage 65%. Berlaku untuk siapa pun yang dikeroyok 3+ musuh.
- **Hyper armor:** karakter OP (atk >= 1.2) yang dikeroyok tidak terguncang oleh pukulan kecil (damage <= 10, bukan knockdown) saat berdiri, jalan, lompat, atau sedang menyerang. Dia tetap kena damage, tapi tidak bisa di-stunlock. Serangan besar, knockdown, dan ULT tetap menjatuhkannya.
- **Pengurang damage kerumunan:** makin banyak yang mengeroyok, damage per pukulan ke karakter OP makin kecil (minimum 35%).
- **ULT dibatasi:** musuh yang mengeroyok tidak bisa spam ULT bergantian, maksimal 1 ULT per target tiap 8 detik.
Hasil uji simulasi (pemain dikendalikan bot level hard, 6 percobaan, lawan 10 musuh): CEO SAWIT menang 6/6 vs Patrick dan 6/6 vs Karakter 1 (sebelumnya 3/6 dan 2/6), Raja Madura menang 6/6 vs Patrick (sebelumnya 1/6). Duel 1 lawan 1 tidak berubah.

**Catatan ULI CAROK Madura:** pukulan pertama sarung tidak lagi bisa langsung membunuh/melempar target yang HP-nya sudah rendah. Target tetap ditarik dulu, lalu sabetan celurit yang menghabisinya, jadi sabetan tidak pernah mengenai tempat kosong.

## Jalankan
```
python serve.py        # lalu buka http://localhost:3000
```
Termux: `pkg install python`, `python serve.py`, buka `http://localhost:3000` di browser HP.
Langsung main tanpa menu: `http://localhost:3000/?auto=1&l=hard` (level: easy / normal / hard).

## Kontrol
| Aksi | Keyboard | HP (tombol ikon) |
|---|---|---|
| Jalan | A / D atau ← → | stick kiri geser kiri/kanan |
| Lompat | W / ↑ / Spasi | ikon panah ganda |
| Blok | S / ↓ | stick tarik ke bawah |
| Pukul | J (atau Z) | ikon kepalan (terbesar, di bawah jempol) |
| Tendang | K (atau X) | ikon sepatu |
| Pukulan berat (knockdown) | L (atau C) | ikon ledakan ungu |
| Dash (khusus CEO SAWIT) | Shift / Q, atau ketuk 2x arah | ikon panah ganda biru (muncul kalau pakai CEO SAWIT) |
| **Skill / proyektil (20 energi)** | U (atau V) | ikon api (ring = isi energi) |
| **ULT (50 energi)** | I (atau B) | ikon petir merah (menyala kalau siap) |
| **Tangkap (Throw)** | G / J+K | - |
| **Medkit (Heal)** | H | ikon `+` hijau |

Tombol lain: **F** fullscreen (atau tombol ⛶), **M** mute (atau tombol 🔊), **F3** overlay debug (hitbox/hurtbox, frame data, guard meter, recoverable HP). Suara di-generate lewat WebAudio, tanpa file.

**ULT** (50 energi, garis putih di bar energi): layar freeze + gelap, kebal selama startup, beam jangkauan jauh tapi **rendah dan aktif sebentar**, jadi bisa dihindari dengan **lompat** (waktunya pas sebelum beam keluar) atau diblok. Ada garis peringatan di lantai selama startup. Arah ult dikunci saat dipencet (tidak ikut berputar mengikuti musuh); selama startup karakter hanya maju kalau musuh masih ada di depannya. Kalau musuh lompat melewati dan pindah ke belakang, ult meleset. Kalau kena, musuh terkunci kena 6x beam lalu knockdown (total ~38 damage). Kalau diblok cuma chip ~10 damage. Bisa di-cancel dari pukulan yang sudah kena.

Energi naik cepat tiap kena / kasih pukulan, ngisi sendiri pelan-pelan, dan tiap ronde mulai dengan 25. Karakter **menghadap sesuai arah stick** (stick kiri = hadap kiri, kanan = hadap kanan, termasuk di udara). Lompat sambil menahan arah selalu lompat jauh penuh, jadi gampang melewati musuh, dan arah masih bisa diatur saat di udara. Di HP: **stick analog** di kiri (geser pelan = jalan pelan, geser jauh = cepat, tarik ke bawah = blok) dan tombol **LOMPAT** di kanan.
Blok mengurangi damage jadi 20% (chip, tidak bisa membunuh).
Kombo makin lemah, dan hit ke-4 selalu knockdown.

## File
- `index.html` : game
- `preview.html` : preview animasi sprite (versi lama)
- `characters.json`, `atlas.json`, `characters/patrick/` : atlas & sprite sheet
- `serve.py` : server statis port 3000

## Nambah karakter
Tambah folder `characters/<id>/` (atlas.json + png) dan satu baris di `characters.json`.
Karakter baru otomatis dapat punch/kick dasar; untuk heavy/skill/ult tambahkan entri di `CHARDEF` (di `index.html`).

## Efek K.O. (cinematic)
Muncul hanya saat ada karakter yang benar-benar kalah (HP habis; bukan time-up). Semua Canvas 2D, tanpa video/GIF/sprite eksternal:
- Flash putih 0-150ms, huruf **K.O.** 3D (extrude, bevel, outline berlapis, inner shadow, gloss, retakan, glow 3 lapis) membesar dengan impact 150-400ms, overshoot 400-700ms, ledakan serpihan + shockwave + distorsi 700-1500ms, fase tahan 1,5-4 detik, lalu meredup halus 4-5 detik.
- Radial burst, garis impact, vignette merah (arena tetap terlihat), screen shake kuat hanya di awal, kilatan energi di sekitar huruf, partikel dari pool (tanpa alokasi per frame).
- Teks kemenangan/kekalahan emas/merah dengan slide-up + scale-in.
- Audio `ko.wav` tidak diubah; ronde berikutnya mulai setelah audio selesai.

### Font K.O.
Font: **`road-rage.otf`** (taruh di root repo, sejajar `index.html`). `@font-face` memakai file lokal dulu, CDN `https://cdn.zass.in/X6Kjo95583.otf` hanya cadangan. Game menunggu font siap (maks 3 detik) sebelum Canvas menggambar K.O.; kalau tidak ada sama sekali, otomatis fallback ke Impact/Arial Black. Cek console: `[K.O.] font RoadRage dimuat`.
Unduh: `curl -L -o road-rage.otf https://cdn.zass.in/X6Kjo95583.otf`


HASHIM MA'JUJ rival CEO SAWIT, sudah di-balance: damage keluar x1.15, masuk x0.85, speed +15%. Punya **Kulit Badak**: saat kena ULT CEO SAWIT, **PARRY** (blok tepat sebelum kena, jendela sekitar 0,2 detik sejak mulai blok; menahan blok lama tidak berguna) = selamat dengan damage 25% tanpa terkunci/knockdown. Tanpa parry masih ada peluang 10% beruntung (damage 40%). Cooldown ±8 detik, jadi tidak kebal. **Pohon sawit** Hashim (skill & ULT): sawit kecil CEO SAWIT pecah kena pohon; ULT sawit raksasa menembus pohon dengan efek pohon pecah berkeping dan pohonnya ikut hancur.

Badak Hashim (skill, combo, dan ULT) **bisa dihindari dengan melompat**: kalau kamu sudah di udara (ketinggian ≥ 40 px) saat badak lewat, badak lewat di bawah dan tidak kena. Pengecualian: musuh yang sedang melayang karena sawit tetap kena (itu inti combo). Pohon sawit Hashim **tidak permanen lagi**: hilang sendiri setelah beberapa detik (skill ±7 detik, ULT ±5 detik), maksimal 2 pohon per pemilik, dan hancur kalau dilewati ULT sawit raksasa.

Bot Hashim kadang **nangkis dengan serudukan badak** (counter) saat lawan menyerang dekat atau melempar sawit kecil: peluang ngikutin level kesulitan, butuh 20 energi, dan ikut kena cooldown L (2,5 detik) seperti pemain. Badak juga memecahkan proyektil kecil lawan yang ditabraknya (ULT sawit raksasa tetap tembus).

Sprite semua karakter punya versi HD 2x (`spritesheet_hd.webp`, dipakai otomatis; kalau gagal dimuat, game jatuh balik ke sheet asli). Posisi tangan per frame disimpan di atlas (`hand`) supaya sarung RAJA MADURA keluar dari tangan.

ULTI CAROK RAJA MADURA: sarung meluncur dari tangan seperti ular (berkelok, mengejar musuh terdekat berapa pun jaraknya, dijamin kena), membelit, menarik musuh dengan mulus (makin jauh makin lama), lalu celurit menyabet beruntun. Gerakannya sengaja diperlambat biar enak dilihat.

Cambuk Sarung RAJA MADURA bisa menangkis ULT CEO SAWIT kalau timingnya pas (jendela parry dilebarkan: mulai 4-20 frame, jangkauan 70-160 px, toleransi tinggi lebih besar buat sawit raksasa homing; sarung berkelok mengikuti arah terbang sawit lalu menghancurkannya, +15 energi, +30 kalau yang ditangkis ULT sawit raksasa). Sarung dan ULT juga melengkung realistis saat Madura sedang melompat.

AI bot sadar jangkauan ULT: karakter dengan ULT yang bisa mengejar dari jauh (sawit homing, sarung ular Madura) langsung ULT dari jarak jauh (zoning), tidak lagi lari dulu sampai dekat. ULT jarak dekat (Patrick, Karakter 1) tetap dipakai saat dekat.

## ULT clash (redesain realistis & beda tiap karakter) & tangkisan sarung
- Dua ULT beradu = **overpower**: keduanya kena damage dan terpental, dengan **damage falloff**: tepat di titik benturan damage maksimum (40), makin jauh makin kecil (min 20%), HP tidak turun di bawah 1 (tidak KO ganda).
- **Efek visual realistis di titik kontak (radius 120–220 px)**: bukan ledakan nuklir generik, melainkan dibentuk oleh tanda tangan (SIG) material & jurus masing-masing karakter:
  - **Karakter 1**: plasma merah-putih panas, percikan linear searah beam, scorch mark memanjang di lantai.
  - **Patrick**: plasma biru-cyan, riak energi, butiran cahaya melayang, kilat listrik tipis.
  - **CEO SAWIT**: buah sawit raksasa pecah (serpihan kulit coklat-merah & daging oranye), tetesan minyak melengkung jatuh, asap gelap berminyak.
  - **Hashim Ma'juj**: retakan tanah, serpihan batu & tanah beterbangan, pecahan kayu pohon patah, debu tebal, getaran rendah.
  - **Raja Madura**: sarung sobek jadi helai kain melayang pelan, percikan logam celurit, kilatan tebasan tipis tajam.
  - **Yang Bro Rasakan**: distorsi gravitasi, partikel tersedot ke lubang hitam, cincin lensa gelap-ungu, lalu lontaran materi ke luar saat kolaps.
- **Mode benturan (MODE)**: `beam×beam` (beam struggle dengan bola energi bergetar & semburan percikan vertikal), `beam×proj` (beam menembus dan memecah proyektil), `snake×X` (sarung menjerat lalu sobek), `blackhole×X` (lubang hitam menyedot lalu melontarkan materi lawan), `summon×X` (objek summon hancur), dan `caster×caster` (gelombang tekanan lokal dorong).
- **Sistem Power Tier (Clash v2 — "Epic Moment" & Dynamic Shake)**:
  Batas kaku lama dicabut dan diganti sistem Power Tier yang menskalakan dampak benturan berdasarkan bobot jurus dan kedekatan kontak ($k = \max(fr_A, fr_B)$):

  | Metrik | Tier B | Tier A | Tier S (Overpower / Berat) |
  |---|---|---|---|
  | **Kriteria** | Benturan jauh / jarak > 160 | `beam×beam`, `snake` Madura | `summon` Hashim, `sawit_big` CEO Sawit, `blackhole` Bro, mirror clash, kontak dekat ($fr \ge 0.85$) |
  | **Puncak getar (`shake`)** | 34 (±10 px) | 50 (±15 px) | 70 (±21 px) |
  | **Hitstop** | 7 tick | 10 tick | 14 tick |
  | **Flash putih** | alpha 0.45 / 3 tick | alpha 0.6 / 4 tick | alpha 0.8 / 5 tick |
  | **Slow-mo ramp** | 0.35× / 0.30 dtk | 0.28× / 0.45 dtk | 0.22× / 0.60 dtk |
  | **Hentakan kamera (zoom)** | +0.05 | +0.09 | +0.15 |
  | **Ekor getar (rumble)** | 0.5 dtk | 0.8 dtk | 1.2 dtk |
  | **Roll kamera** | ±0.6° | ±1.0° | ±1.4° |

- **Sistem Getar Terarah, Ekor Rumble & Roll Kamera (`cshake`)**:
  - **Getar Terarah**: Dominan pada sumbu benturan (70% sumbu X searah garis antar-karakter, 30% sumbu Y) menggunakan noise berbasis multi-sinus mulus, bukan `Math.random()` per-frame.
  - **Karakter getar per jenis ULT**:
    - Berat (Hashim, CEO Sawit): ±12 Hz, amplitudo besar, ekor panjang, hentakan zoom kuat.
    - Tajam (Raja Madura): ±30 Hz, sentakan cepat dan tajam.
    - Energi (Karakter 1, Patrick): ±40 Hz getar listrik konsisten.
    - Gravitasi (Bro): ±8 Hz, sedikit zoom-out saat menyedot lalu hentakan keras saat lubang hitam kolaps.
  - **Roll Kamera**: Rotasi dinamis di sekitar pusat layar ($W/2, H/2$) yang meluruh bersama amplitudo getar tanpa mempengaruhi HUD.
  - **Ekor Rumble**: Getaran berlanjut pada 15–25% amplitudo puncak selama durasi rumble, memberi bobot sisa (aftermath).
- **Struktur Momen Sinematik**:
  1. *Antisipasi (-300 ms)*: Pada jarak 70–160 px sebelum benturan, terjadi zoom masuk tipis (+0.03), audio swell naik, dan kilatan cahaya konvergen ke titik temu.
  2. *Impact Frame (0–50 ms)*: Kontras tinggi 2–3 tick dengan inti putih-panas radial ($r \le 90$) dan kegelapan di sekelilingnya (alpha 0.35) mempertegas siluet kedua petarung, langsung disusul hitstop.
  3. *Slow-Mo Ramp & Ghost Trail*: Skala waktu naik mulus (ease-out) kembali ke 1.0, disertai 2–3 bayangan transparan (afterimage ghost) petarung saat terlempar dan percikan gesekan debu di kaki.
  4. *Pencahayaan Arena & Aberasi Kromatik*: Cahaya radial additive ($r \approx 260$) menerangi arena selama benturan, ditambah 2 cincin kromatik merah-biru ringan dan speed lines radial ke arah luar.
- **Rework Black Hole (Yang Bro Rasakan) — 5 Fase Berjalan & Menyedot**:
  1. *Charge*: orb singularitas gelap-emas terbentuk di tangan Bro.
  2. *Travel*: lubang hitam melaju menuju target (`speed: 9`, maks 55 tick), menyedot lawan dalam radius 110 px secara bertahap (dibatasi $\le 7.5$ px/frame dengan efek *stretch/tilt* gravitasi) sekaligus membelokkan proyektil ULT lawan di sekitarnya.
  3. *Capture*: menangkap dan mengorbitkan lawan langsung di lokasi korban (tidak lagi men-teleport lawan ke depan Bro).
  4. *Crush*: tarikan beruntun menekan target ke pusat singularitas.
  5. *Implosion & Supernova*: kolaps 6 frame lalu meledak supernova di lokasi korban.
- **ULT Interception (Tabrakan ULT Berjeda — CEO Sawit, Raja Madura, Yang Bro Rasakan)**:
  - Entitas ULT aktif (`fruit` Sawit `pow:100`, `snake` Madura `pow:85`, `hole` Bro `pow:110`) dapat saling menyergap di tengah arena saat dikeluarkan berjeda:
  - *Rezim 1 (Serentak / Dekat)*: selisih waktu luncur $\le 10$ tick atau $fr \ge 0.5$ memicu clash sinematik penuh (`resolveClash`).
  - *Rezim 2 (Interception Tengah Arena)*: $fr < 0.5$ memicu adu kekuatan `pow` (`resolveInterception`, banner `ULTI BENTROK!`); selisih $\le 10\%$ menghancurkan keduanya, sedangkan yang lebih kuat melaju terus. Kedua petarung terkena *falloff* ringan + dorongan tekanan tanpa *knockdown*.
  - *Rezim 3 (Terlambat / Terlalu Dekat $\le 45$ px)*: tidak mengunci interception; langsung menjadi hit normal.

- **Perintah Uji `tools/clash_preview.js` per Skenario**:
  ```bash
  # Tier S: Hashim Ma'juj vs CEO Sawit
  P=hashim B=sawit OUT=/tmp/clash_tier_s.png node tools/clash_preview.js

  # Tier A: Karakter 1 vs Patrick (Beam Clash)
  P=default B=patrick OUT=/tmp/clash_tier_a.png node tools/clash_preview.js

  # Tier B: Sawit vs Madura (Benturan Jarak Jauh)
  P=sawit B=madura AX=60 BX=340 OUT=/tmp/clash_tier_b.png node tools/clash_preview.js

  # Overpower Bro: Gravitasi Black Hole vs Sawit
  P=bro B=sawit OUT=/tmp/clash_bro.png node tools/clash_preview.js

  # Uji layar HP (Mobile Viewport)
  VW=390 VH=844 P=hashim B=sawit OUT=/tmp/clash_mobile.png node tools/clash_preview.js
  ```
- **CEO SAWIT bisa menangkis Cambuk Sarung Madura** dengan serangan dasar (punch/kick/heavy, diayun saat dicambuk) atau skill dasar. Berhasil = sarung batal, Madura terguncang, Sawit +15 energi. Bot Sawit juga kadang menangkis.
- **ULT CAROK (ular sarung) jauh lebih susah ditangkis**: terlalu cepat & lentur buat ditinju, jadi punch/kick/heavy TIDAK bisa memotongnya. Cuma skill (sawit kecil) yang kena kepala ular, itu pun peluang 35% dan ada cooldown 7 detik. Bot Sawit ikut aturan yang sama.

**Visual sarung (revisi):** sarung Madura (Cambuk & ULT Carok) sekarang digambar sebagai pita kain kotak-kotak yang doff dan terpuntir (merah bata, garis gelap, benang emas redup), bukan tabung neon bercahaya. Glow additive, highlight pink, dan bintik berkilau dihapus; puff glow merah saat ULT mengunci musuh juga dibuang, dan kilau celurit diredupkan.

Tulisan K.O. dan teks kemenangan sekarang naik dan mengecil ke atas layar setelah benturan, supaya tidak menutupi karakter yang sedang taunting.

Taunting menang RAJA MADURA: setelah menang dia muter balik (memutar badan 180 derajat sambil loncat kecil, menunjukkan punggungnya (frame tampak belakang asli) ke lawan yang kalah, lalu muter lagi menghadap korban).

Putar balik taunting Madura sekarang satu putaran penuh 360 derajat (depan, sisi tipis, punggung, sisi tipis, depan lagi) sambil loncat, dan melambat saat punggungnya menghadap.

Taunting menang Madura sekarang muter kayak gasing: 5 putaran cepat di tempat (mulai pelan, ngebut, lalu melambat) dengan afterimage, loncat melayang, debu di lantai, dan suara whoosh berulang, lalu berhenti menghadap korban.

CEO SAWIT sekarang bisa menangkis ULT ular Madura dengan serangan dasar (pukul/tendang yang kena kepala sarung saat frame aktif) maupun skill sawit; jendela menangkis cambuk dilonggarkan. Sarung yang tertangkis mleyot lemas ke arah acak lalu jatuh ke lantai.

## UI & Menu Sistem (Arcade Noir Upgrade)

Pembaruan antarmuka dan pengalaman pengguna (UI/UX) mengusung tema **Arcade Noir** modern dengan sudut potong geometri diagonal (`clip-path`), tipografi RoadRage, palet neon redup, dan transisi *slash wipe* dinamis.

### 1. Alur Layar (Screen Flow)
- **Loading Screen**: Memantau progress pemuatan aset nyata (persentase berbasis byte dan langkah pemuatan: data karakter, spritesheet atlas, font K.O., dan efek procedural). Dilengkapi tip kontrol petarung.
- **Press Start**: Mengaktifkan Web Audio API melalui interaksi pengguna pertama kali, memutar musik latar menu prosedural.
- **Main Menu**: Pilihan menu miring bertingkat (PLAY, TRAINING, ARCADE/STORY disabled, VERSUS, SETTINGS, CREDITS), didampingi panggung hero dengan animasi sprite idle karakter yang berganti dinamis tiap 6 detik, aura cahaya warna tema, dan tombol cepat suara & layar penuh.
- **Mode Select**: 4 kartu mode (Single Player duel 1v1, Versus 1v1 bebas, 1 vs Banyak dengan stepper jumlah musuh & tim, serta Training). Pengaturan tingkat kesulitan bot (Mudah, Normal, Susah).
- **Character Select**: Grid potret runtime (di-render otomatis dari frame sprite idle), preview besar animasi karakter langsung, normalisasi statistik (Power, Speed, Defense, Difficulty) dari data engine riil `CHARDEF`, tab demo animasi Skill (U) & Ultimate (I), serta pemilihan slot P1 dan CPU.
- **Stage Select**: Tiga variasi palet arena (Metropolis Dusk / Senja bawaan asli, Cyber Night / Malam neon, dan Crimson Dawn / Fajar merah) dengan kanvas pratinjau skyline gedung.
- **Versus Screen**: Animasi masuk sinematik kedua petarung dari sisi kiri dan kanan, logo "VS" RoadRage berkilau emas, dan transisi mulus ke laga.
- **In-Game HUD**: Tampilan status di atas arena laga berbasis DOM/CSS responsif: health bar bergradien dengan ghost decay kerusakan, energy bar bersegmen jurus (20 EN) & ULT (50 EN), guard meter, timer laga berdenyut merah saat kritis, indikator ronde menang (pips), counter combo dinamis di sisi penyerang, serta panel sisa musuh mode 1 vs Banyak.
- **Pause Menu**: Pembekuan total engine (AI, fisika, timer, efek visual, dan suspend audio). Menyediakan tombol Lanjutkan (Resume dengan countdown 3-2-1), Ulangi Ronde (Restart bersih), Info Karakter (daftar jurus), Pengaturan, dan Kembali ke Menu Utama.
- **Result Screen**: Banner VICTORY / DEFEAT dramatis, animasi selebrasi kemenangan sprite pemenang, metrik laga lengkap (Damage Diberikan, Damage Diterima, Max Combo, Durasi Waktu, ULT Terpakai, Musuh K.O.), tombol Main Lagi (Rematch), Ganti Karakter, dan Menu Utama.

### 2. Kontrol & Navigasi
- **Keyboard**:
  - `A` / `D`: Gerak Kiri / Kanan
  - `W` / `S`: Melompat / Menangkis & Jongkok
  - `J` / `K`: Pukulan Ringan / Tendangan
  - `L`: Pukulan Berat
  - `U`: Skill Khusus (20 Energi)
  - `I`: Jurus Pamungkas ULT (50 Energi)
  - `O`: Burst Tangkisan Darurat (Lepas Combo)
  - `Esc` / `P`: Jeda Pertandingan (Pause) / Kembali ke menu sebelumnya
  - `F`: Layar Penuh (Toggle Fullscreen)
  - `M`: Senyapkan Suara (Mute Audio)
- **Touchscreen & Mobile**: Stick analog di kiri bawah dan tombol aksi sentuh di kanan bawah dengan ukuran, opasitas, dan mode kidal yang dapat disesuaikan di Pengaturan.

### 3. Pengaturan (Settings)
Tersimpan otomatis di `localStorage` (`fighter2d.settings.v1`):
- Slider Master Volume, Music Volume, dan SFX Volume (terhubung ke GainNode Web Audio).
- Pengaturan Kualitas Grafis (Auto, Tinggi, Sedang, Rendah).
- Pengaturan Goncangan Layar (Screen Shake) 0–100%.
- Penyesuaian Kontrol Sentuh (Touch Size, Opacity, Mode Kidal, Haptic Vibrate).

### 4. Arsitektur File UI
- `ui/ui.css`: Design token, komponen Arcade Noir, transisi wipe, dan DOM HUD.
- `ui/charmeta.js`: Metadata karakter non-gameplay (tier, deskripsi, jurus, dan formula normalisasi stat).
- `ui/ui.js`: Screen manager, alur laga, audio bus prosedural, HUD feed, dan modal menu.

Balance Yang Bro Rasakan: bot Bro sekarang memakai ULT Black Hole dari jarak jauh seperti Madura/Sawit, atk dinaikkan (1.38) dan damage yang diterima dari Madura/Sawit dikurangi, sedangkan Madura menerima damage Bro lebih besar. Hasil simulasi bot vs bot (level normal): Bro menang sekitar 45% lawan Sawit dan 46% lawan Madura, jadi tidak lagi mudah dikalahkan tapi tetap bisa dimenangkan.

## Combat Overhaul (Damage Number, Realisme Pertarungan, Sistem Heal)

Semua parameter tuning berada di objek konfigurasi `COMBAT` di `index.html`, dan fitur dapat diatur lewat menu **Pengaturan** (`ui/ui.js`):

### 1. Damage Number (`DmgFx`)
- **Deteksi berbasis delta**: membandingkan `f.hp` dengan `f.lastHp` tiap tick sehingga setiap sumber damage aktual (pukulan, tendangan, heavy, throw, chip blok, ULT, clash, interception, summon, dot) tercatat akurat tanpa angka palsu saat HP terkena *clamp*.
- **Gaya visual per jenis** (ukuran besar ala arcade/Free Fire, outline tebal): Normal (`22px` putih), Heavy/Knockdown (`27px` kuning), Counter (`32px` oranye), Punish (`32px` merah-oranye), Throw (`26px` ungu muda), Chip blok `(N)` (`18px` biru pucat miring), ULT (`40px` emas besar), Clash (`28px` putih-merah), Heal `+N` (`24px` hijau), Dodge (`24px` `MISS` abu muda).
- **Total combo**: menampilkan `N HITS  XX DMG` di atas target selama combo berlangsung hingga ±1 detik setelah selesai.
- **Performa**: menggunakan *object pool* tetap (maks 64 slot, nol alokasi per frame), *camera culling*, kompensasi zoom, dan tampil per-hit (`aggregateWindow: 0`).
- Opsi menu: **Angka Damage** (`Mati / Sederhana / Lengkap`).

### 2. Realisme & Game Feel Pertarungan
- **Hitstop & Shake proporsional**: durasi hitstop mengikuti bobot serangan (ringan 3, sedang 5, berat 8, counter +2 tick) dengan `Math.max` agar tidak menimpa hitstop clash/ULT; goncangan layar berskala sesuai bobot serangan dan slider **Goncangan Layar**.
- **Reaksi kena pukul**: flash putih singkat (2 tick), *squash & stretch* (6 tick), rotasi hurt prosedural, knockback dengan gesekan halus (`knockFriction: 0.86`), *pushblock* (penyerang & bertahan terdorong saat blok), micro-zoom pada counter/heavy, serta debu mendarat.
- **Hit spark & audio berlapis**: bentuk spark berbeda untuk punch, kick, heavy, tebasan tajam (Madura), dan blok; variasi pitch ±5% pada WebAudio tanpa menambah file aset.
- **Mekanik pertarungan**:
  - **Frame Data (`MoveData`)**: startup/active/recovery/stun per jurus dan perhitungan *frame advantage* (`lastFrameAdv`).
  - **Input Buffer**: 6 tick untuk serangan, lompat, dan dash.
  - **Cancel System**: chain `punch → kick/heavy`, `kick → heavy`, special cancel ke `skill` (U), dan dash cancel (karakter ber-dash) setelah serangan mengenai/diblok.
  - **Juggle Limit & Gravity Scaling**: batas 4 hit di udara dengan gravitasi meningkat per hit.
  - **Wakeup & Tech Roll**: invulnerability singkat saat bangun (`8 tick`) dan **Tech Roll** (`TECH ROLL!`) bila menekan arah/bawah sesaat sebelum menyentuh tanah.
  - **Throw Tech**: menekan `G` / `J+K` dalam jendela 8 tick saat ditangkap akan menolak lemparan (`TECH!`).

### 3. Sistem Heal (`HealSys`)
- **Recoverable Health**: 40% damage non-ULT/clash/throw menjadi segmen *white life* (kuning pucat di belakang bar HP). Jika tidak terkena hit selama 1,5 detik (`90 tick`), pulih bertahap (`0.18/tick`). Kena hit lagi menghanguskan 35% sisa segmen.
- **Medkit (`H`)**: 3 charge per ronde (tanpa biaya energi), cast 1,3 detik dengan *cast bar* di atas kepala → **+30 HP instan + 12 HP regen** selama 3 detik (`1,15×` untuk Karakter 1 & Patrick). Cooldown 6 detik, tidak bisa dipakai saat HP ≥ 90% (`HP PENUH`), dan terputus bila kena hit (refund jika terputus di < 40% cast). Anti-stall: energi dari damage diterima berkurang 50% selama regen aktif, efisiensi turun 50% jika timer < 15 detik & HP lawan < 20%.
- **Heal on KO & Item Pemulih (Mode Pasukan)**: membunuh musuh memberi **+6 HP** instan dan peluang drop kelapa muda (**+15 HP**, maks 3 aktif, durasi 10 detik).
- **Heal Tim**: saat `tim ≥ 2`, Medkit juga memulihkan ally terdekat dalam radius 200 px (efisiensi 70%).
- Opsi menu: **Sistem Heal** (`Mati / Recoverable / Penuh`) dan **Item Pemulih** (`Mati / Hidup`).

### 4. Health Bar di Atas Kepala (`HpBarFx`) & HUD Atas
- **Tinggi dinamis (`opaqueTop` & `headTopY`)**: saat sprite dimuat, tiap frame dihitung batas piksel kepala (`opaqueTop[frameName]`) sekali saja tanpa biaya per frame. `Fighter.headTopY()` + smoothing `headH` memastikan bar selalu berada di atas kepala asli pada semua pose dan karakter besar (termasuk CEO SAWIT & Hashim), tanpa menimpa tubuh atau garis mini di bawah bar.
- **Susunan bar di atas kepala**: penanda `▼` pemain utama → nama kecil (maks 10 huruf) → bar HP dengan warna hijau/kuning/merah, *ghost damage*, segmen recoverable bergaris miring, pembagi tiap 25 HP, dan angka `HP/100` di dalam bar. Saat cast Medkit, bar hijau `MEDKIT` tampil di atas bar HP.
- **LOD mode pasukan (> 4 petarung)**: bar penuh + angka hanya untuk pemain utama, target terdekat, petarung yang baru kena hit (±2 detik), dan HP < 30%; sisanya bar mini tanpa angka.
- **HUD atas (Canvas & DOM)**:
  - **Lencana MEDKIT**: ikon palang medis hijau + 3 pip + status (`SIAP`, `COOLDOWN Xd`, `HP PENUH`, `HABIS`, `MENGOBATI…`), dengan keycap `H` hanya di desktop (disembunyikan di layar sentuh).
  - **Bar ENERGI berzona**: 3 zona warna (abu-biru < 20, biru 20–49 `SKILL SIAP`, emas ≥ 50 `ULT SIAP!`) dengan penanda ikon di 20 & 50; guard meter tampil hanya saat < 100 atau sedang blok.
  - **Zona aman tombol sistem**: padding kanan HUD menyediakan ruang khusus untuk tombol jeda/sistem sehingga nama panjang (`YANG BRO RASAKAN`) dan angka HP musuh tidak pernah tertimpa, dengan simetri cermin P1/P2 dan dukungan `prefers-reduced-motion`.
- Opsi menu: **Health Bar di Atas Karakter** (`Mati / Ringkas / Semua`) dan **Angka HP & Energi** (`Mati / Hidup`).

### 5. Overlay Debug (`F3`) & Pengujian
- Tekan **F3** (atau aktifkan di Pengaturan) untuk menampilkan hurtbox (hijau), hitbox aktif (merah), state, frame saat ini, frame data, frame advantage, combo scaling, guard meter, recoverable HP, charge/cooldown/progres Medkit, slot pool `DmgFx`, dan jumlah bar LOD (`full+mini`).
- Tes headless:
  - `node tools/ui_tests/combat_tests.js` (9 unit/regresi tes).
  - `node tools/ui_tests/sim_bench.js` (simulasi bot-vs-bot hard/normal, diagnosis Medkit, & benchmark 10 vs 10).
  - `node tools/ui_tests/determinism.js` & `node tools/ui_tests/fps_bench.js`.

Balance ULT (Sawit, Madura, Bro): damage ULT sekarang dikunci dengan batas pengali (`mulCap`) supaya buff atk/def tidak membuat ULT melonjak. Hasil ukur ke target diam: semua ULT antar Sawit, Madura, dan Bro menyisakan sekitar 50-53 HP dari 100. Simulasi bot vs bot (level normal): Bro menang sekitar 49% lawan Sawit dan 40% lawan Madura, Sawit menang sekitar 42% lawan Madura.
