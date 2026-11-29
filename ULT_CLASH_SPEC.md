# SPEC: Redesain Efek ULT CLASH — realistis, keren, beda tiap karakter

> Dokumen ini untuk AI coding agent (Antigravity). Baca semuanya sebelum mengubah kode.
> Game: `index.html` (satu file, Canvas 2D murni, tanpa library / aset gambar baru). Repo: `gipicihuy/fighter-2d`.
> Semua teks/komentar di game berbahasa Indonesia. Balas/commit dalam bahasa Indonesia.

---

## 1. Masalah sekarang

Setiap kali dua ULT bentrok, `clashFx()` memainkan **efek yang sama persis untuk semua pasangan karakter**:
kubah (`dome`), awan jamur (`mushroom`), 11 pilar energi, ring selebar arena (radius ±520 px), retakan tanah, 5+ ledakan susulan,
shake 70, hitstop 12, slow-mo, flash. Hasilnya seperti **ledakan nuklir untuk semua kombinasi**, padahal ULT tiap karakter itu beda jenisnya
(beam, sawit raksasa, sarung ular, black hole, summon badak/pohon). Efeknya tidak masuk akal secara fisik dan tidak membedakan karakter.

**Tujuan:** efek clash yang **realistis dan keren**, **lokal di titik benturan**, **dibentuk oleh siapa yang bentrok** (material, warna, perilaku ULT masing-masing),
dengan skala yang masuk akal. "Nuklir" hanya boleh muncul sebagai kasus langka (lihat §6.4), bukan default.

---

## 2. Prinsip "realistis" (ikuti ini, jangan dilanggar)

1. **Efek lahir dari titik kontak**, bukan dari seluruh layar. Titik kontak (`pt`) sudah dihitung oleh `ultClash()`. Semua efek berpusat di sana.
2. **Energi dan ukuran proporsional.** Ledakan hanya sebesar energi ULT yang bertemu. Radius efek utama **120–220 px** (koordinat logis, `W=400`), bukan 520.
3. **Anatomi ledakan nyata, berurutan** (lihat tabel waktu §6.1): kilat kontak kecil → inti plasma/energi → cincin kejut **tipis** → percikan & serpihan **balistik** (kena gravitasi + drag) → asap/debu mengembang lalu naik → afterglow/bekas hangus yang memudar 1–2 detik.
4. **Material menentukan serpihan.** Sawit pecah jadi daging buah + minyak + kulit; kain sarung sobek jadi serat; tanah/batu untuk badak; plasma untuk beam; materi tersedot untuk black hole. Jangan pakai serpihan generik emas untuk semuanya.
5. **Arah itu penting.** Dorongan, semburan, dan serpihan dominan mengarah menjauhi titik kontak sepanjang sumbu antara dua karakter (dan ke atas), bukan simetris 360° rata.
6. **Shake & flash itu bumbu, bukan inti.** Shake maksimal **18–28**, flash putih ≤ **0.35 alpha, ≤ 5 tick**. Jangan membutakan layar.
7. **Variasi intensitas.** Cahaya berkedip/berdenyut, partikel beda ukuran/kecepatan/umur/opacity. Tidak ada elemen statis yang kaku.
8. **Layering jelas** (belakang → depan): bekas hangus di lantai → asap/debu → cahaya additive (glow/rays) → inti energi → cincin kejut → percikan/serpihan → flash.

---

## 3. Peta kode (nomor baris perkiraan, bisa bergeser — cari nama fungsinya)

| Apa | Di mana |
|---|---|
| Definisi karakter & move (`CHARDEF`) | `index.html` ~baris 119–205 (`default`, `sawit`, `patrick`, `hashim`, `madura`, `bro`) |
| Deteksi clash | `ultClash()` ~1544 (objek ULT vs objek, objek vs caster, caster vs caster) |
| Daftar objek ULT yang bisa bentrok | `ultObjs(f)` ~1538 (proyektil `um.proj` + kepala ular `f.snake`) |
| Apakah sedang casting ULT | `ultCasting(f)` ~1537 |
| Penyelesaian damage & knockdown | `resolveClash(a,b,pt)` ~1559 → **jangan ubah rumus damage** (lihat §7) |
| **Efek visual clash (yang harus didesain ulang)** | `clashFx(x,y,a,b)` ~1570 |
| Tangkisan sarung oleh Sawit | `sarungDeflect()` ~1461 (bukan clash, jangan disamakan) |
| Sistem efek | array `this.fx`; dihapus lewat `this.fx.filter(e=>e.t<e.max)`; digambar di loop `e.k===...` pada `draw()` |
| Slow-mo | `this.clashSlow` + `koTimeScale()` |
| Suara | `SND.play('nama')` — daftar: `swing jump hit heavy block fire charge beam sawitfire sawitthrow sawitboom haki shatter dash sense carok slash whip ulthit down ko round fight treecrack treeboom rhinoroar stampede wallbounce win` |
| Konstanta | `CLASH_DMG`, `CLASH_R`, `ULTC`, `GROUND=207`, `W=400`, `WW=2400` (lebar dunia), `S`/`SCAP` (skala kanvas), `perfWatch()` (kualitas adaptif) |

### 3.1 API efek `this.fx.push({...})`

Koordinat: `x` = posisi dunia, `y` = **tinggi dari tanah** (bukan y layar). `t` mulai 0 (nilai negatif = delay), `max` = durasi (tick @60fps), progres `pg=t/max`.
Jenis yang sudah ada dan parameter pentingnya:

- `ring`: `r0,r1,c,c2,fl,lw,lw2` — cincin kejut. · `rays`: `n,r0,r1,c` — sinar radial. · `glow`: `r0,r1,c` — cahaya.
- `shards`: `ps:[{vx,vy,r,vr,s,c}]` — serpihan segitiga balistik. · `puff`: `r0,r1,dx,rise` — debu/asap.
- `dome`, `pillar`, `crack`, `mushroom` — efek besar (sekarang dipakai berlebihan; pakai selektif).
- `bolts`: `bs:[{p:Float32Array,n,w}]` — petir. · `sawits`: `ps` — buah sawit melayang (butuh `A`,`img` karakter). · `cloths`: `ps` — helai kain sarung.
- `slash`, `whip`, `banner` — milik skill/ult karakter, tidak untuk clash.

Variabel feedback global: `this.shake`, `this.flash`, `this.stop` (hitstop tick), `this.glare/glareMax/glareA`, `this.clashSlow`.

---

## 4. Katalog ULT & "tanda tangan clash" tiap karakter

| Karakter (`id`) | Jenis ULT | Bentuk di game | Tanda tangan clash (apa yang HARUS terlihat) |
|---|---|---|---|
| Karakter 1 (`default`) | **Beam** merah (hitbox instan, `beam:true`, drain 6 hit) | sinar merah-putih lurus | Plasma merah→putih panas, percikan linear sepanjang beam, bola energi di titik kontak, bekas hangus lurus di lantai |
| Patrick (`patrick`) | **Beam** biru (kamehameha) | sinar biru-cyan | Plasma biru-cyan, riak energi, butiran cahaya kecil mengambang, kilat listrik tipis, embun/uap energi |
| CEO Sawit (`sawit`) | **Proyektil** sawit raksasa homing (`sawit_big`, `blast:420`) | buah besar melaju | Buah **pecah**: serpihan kulit coklat-merah, daging oranye, **percikan minyak** (tetes arc jatuh), asap gelap berminyak. Bukan bola api |
| Hashim Ma'juj (`hashim`) | **Summon**: pohon sawit meletus + badak menyerbu (`summon:'combo'`) | objek summon, BUKAN `ultObjs` | Tanah **retak & terangkat**, batu/tanah beterbangan, debu kuning-coklat tebal, kayu pohon patah, getar rendah (rhino). **Catatan:** summon belum terdaftar di `ultObjs()`; perlu diperluas bila mau clash dengan summon |
| Raja Madura (`madura`) | **Ular sarung** terbang (`snake:true`, `sarung:true`, `pierce:true`), serangan celurit | pita kain merah merayap & menjerat | Kain **robek** jadi helai/serat melayang pelan, **percikan logam** (celurit), kilatan tipis tajam, debu ringan. Sunyi tapi tajam |
| Yang Bro Rasakan (`bro`) | **Black hole** gravitasi (`blackhole:true`, tarik/drain) | lubang hitam menyedot | **Distorsi gravitasi**: partikel & benda lain **tertarik masuk**, cincin lensa gelap-ungu, hole **menyusut** lalu **melontarkan** materi ke luar (implosi → ledakan terarah). Warna ungu gelap + tepi putih-biru |

---

## 5. Pola benturan berdasarkan JENIS pasangan (bukan 21 efek tulisan tangan)

Jangan menulis 21 efek terpisah. Susun dari tiga lapis: **`SIG[a]` + `SIG[b]` + `MODE[tipe pasangan]`** lalu skala dengan `fr` (kedekatan, sudah ada: `f.clashFr`).

- **MODE `beam×beam`** (default/patrick vs default/patrick atau mirror): **beam struggle**. Titik kontak berupa bola energi yang **bergetar dan sedikit bergeser** ke arah pihak yang lebih lemah (pakai jarak/energi), dua sinar menyempit di titik kontak, percikan menyembur ke samping, lalu **ledak terarah** saat selesai. Boleh ada fase tahan singkat (0.5–0.8 dtk) sebelum `resolveClash` memberi damage — sinkronkan supaya damage tetap diberikan di akhir dan hasilnya sama.
- **MODE `beam×proyektil`** (beam vs sawit): beam **memecah** sawit dari depan; serpihan sawit terbang searah beam dan sebagian terbelokkan; beam menyebar/bercabang di titik tumbuk.
- **MODE `snake×X`** (sarung vs apa pun): sarung **menjerat lalu robek** (kain terurai, helai melayang), lawannya meninggalkan jejak sesuai SIG-nya di titik robekan.
- **MODE `blackhole×X`**: hole **menyedot** proyektil/beam lawan (partikel lawan melengkung masuk), lensa distorsi, lalu **kolaps** dan **melontarkan** materi + SIG lawan ke satu arah (bukan bola simetris).
- **MODE `summon×X`** (hashim): benda summon **hancur** (kayu patah, tanah, debu), gelombang kejut rendah menyapu lantai; tidak ada kilat energi bila lawannya bukan energi.
- **MODE `caster×caster`** (dua-duanya masih casting, jarak dekat): benturan jarak dekat → **gelombang tekanan lokal** yang mendorong keduanya, ledakan lebih kecil daripada proyektil bertemu di udara.
- **Pasangan mirror** (karakter yang sama saling ULT): kedua sisi punya SIG yang sama → buat efek **simetris yang rapi**, tapi tetap dengan variasi acak kecil.

---

## 6. Spesifikasi efek

### 6.1 Linimasa baku (ms dari momen kontak; 1 tick ≈ 16.7 ms)

| Waktu | Elemen |
|---|---|
| 0–80 | Kilat kontak kecil terang (r ≤ 40 px) + hitstop 5–8 tick |
| 40–200 | Inti plasma/energi (warna SIG), mengembang cepat lalu mengecil |
| 60–500 | Cincin kejut **tipis** (lw 2–4) + distorsi ringan di sekitarnya |
| 80–900 | Percikan & serpihan balistik (gravitasi + drag), material sesuai SIG |
| 200–1400 | Asap/debu mengembang & naik, warna sesuai SIG |
| 100–1800 | Afterglow + bekas hangus/retak **kecil** di lantai (hanya di titik jatuh), fade 1–2 dtk |

Total efek utama ≈ **0.9–1.6 detik**. Bukan 3 detik.

### 6.2 Batas angka (default; jangan lebihi tanpa alasan)

- Radius efek utama: **120–220 px** (boleh ke 280 untuk `beam×beam` struggle yang menang telak).
- `this.shake` ≤ **28**, `this.flash` ≤ **4** tick, `this.stop` ≤ **8**, slow-mo opsional ≤ **0.35 dtk** di 0.35×.
- Partikel: pakai **pool** (array tipe tetap), total ≤ **160** aktif; **jangan membuat object baru tiap frame**.
- Ledakan susulan: maksimal **1–2** kecil, bukan 3 besar.

### 6.3 Per-SIG: warna & perilaku (acuan awal, boleh disetel)

- `default`: `#ff3b2a → #fff2d6`, percikan streak panjang, scorch memanjang searah beam.
- `patrick`: `#35c6ff → #e8fbff`, butiran cahaya mengambang, kilat listrik tipis.
- `sawit`: `#7a2e12 / #d9531e / #ffb347` (kulit/daging/minyak), tetesan arc, asap `#2a1a14`.
- `hashim`: `#6b4a2a / #c9a05a` (tanah/debu), retakan, batu kecil berputar.
- `madura`: `#a9302a / #3d0c0c` (kain), serat tipis, percikan logam `#e6e6f0`.
- `bro`: `#5b2a86 / #14061f` + tepi `#cfd8ff`, garis hisap melengkung, partikel tersedot.

### 6.4 Kasus "dahsyat" (satu-satunya tempat efek besar boleh dipakai)

Hanya jika **dua ULT bertemu sangat tepat di tengah** (`fr` kedua karakter ≥ 0.85) **dan** kedua pihak sama-sama energi besar: boleh pakai satu `dome` **kecil-sedang** (r ≤ 200), cincin tanah, dan satu `mushroom` **kecil** (tinggi ≤ 130). Tetap lokal. Sisanya tidak boleh.

---

## 7. Aturan gameplay (JANGAN DIUBAH)

- Rumus damage clash tetap: `CLASH_DMG` × falloff jarak (`CLASH_R`), HP **tidak turun di bawah 1**, knockdown & knockback dari `resolveClash` tetap.
- Tidak ada teks "ULT CLASH" di layar.
- Jangan sentuh: audio `ko.wav` & sistem pemutarannya, K.O. cinematic, sistem HP/ronde, moveset & ULT karakter, sprite.
- Signature `clashFx(x,y,a,b)` dan pemanggilnya boleh dipertahankan. Tambahkan **dispatcher** (`clashFx` → memilih SIG/MODE), efek lama dijadikan **fallback** untuk pasangan yang belum punya SIG.
- `sarungDeflect()` (Sawit menangkis sarung dengan basic attack/skill) bukan clash ULT; jangan ubah perilakunya.

---

## 8. Rencana implementasi yang disarankan

1. Tambah tabel `CLASH_SIG = {default:{...},patrick:{...},sawit:{...},hashim:{...},madura:{...},bro:{...}}` berisi palet, jenis partikel, fungsi `emit(x,y,dir,fr)`.
2. Tambah `clashMode(a,b)` → string mode dari `a.def.moves.ult` (`beam`, `proj`, `snake`, `blackhole`, `summon`).
3. Ubah `clashFx` menjadi dispatcher: `base(x,y)` (kilat+inti+cincin tipis) → `SIG[a].emit` → `SIG[b].emit` → `MODE[mode](x,y,a,b,fr)`.
4. Tambah jenis `fx` baru secukupnya (mis. `spark` streak, `smoke`, `scorch` di lantai, `lens` cincin distorsi gelap, `knot` bola energi struggle). **Jangan** meniru distorsi dengan menyalin seluruh kanvas tiap frame (`drawImage(cv,...)`) — mahal di HP. Pakai sprite/gradient yang di-cache.
5. Tambahkan cue suara kecil bila perlu (sintesis di `SND.play`), hindari memakai `sawitboom` untuk semua.
6. Kalau mau mendukung clash dengan summon Hashim: perluas `ultObjs()` agar mengembalikan posisi badak/pohon.
7. Perbarui `README.md` bagian "ULT clash".

---

## 9. Cara test (hemat, tanpa browser)

Ada alat render di `tools/clash_preview.js` (butuh `npm i canvas`):

```
P=sawit B=madura AT=6,16,34,60 OUT=/tmp/clash.png node tools/clash_preview.js
```

- Ia memuat `index.html` di VM Node dengan jam palsu, memanggil `resolveClash` langsung, merender frame di tick yang diminta, dan menyimpan montase PNG.
- Test minimal: **tiap jenis MODE sekali** + **satu pasangan mirror** + **satu pasangan yang melibatkan `bro`** (6 render). Jangan render 21 pasangan penuh kecuali perlu.
- Wajib: `node --check` pada script hasil ekstrak, dan pastikan tidak ada `fx` yang bocor (`G.fx.length` kembali 0 setelah efek selesai).
- Cek ukuran kecil (HP): jalankan dengan `VW=390 VH=844` (S=1) — efek harus tetap terbaca dan ringan.

---

## 10. Checklist penerimaan

- [ ] Tidak ada lagi kubah/jamur/11 pilar untuk clash biasa; efek **berpusat di titik kontak** dan radius ≤ ~220 px.
- [ ] Setiap karakter punya SIG yang **berbeda dan langsung dikenali** (warna + material + perilaku).
- [ ] Minimal 5 MODE di §5 berfungsi dan terlihat berbeda satu sama lain.
- [ ] Shake ≤ 28, flash ≤ 4 tick, hitstop ≤ 8; layar tidak memutih.
- [ ] Partikel dari pool, tanpa alokasi per frame; FPS tidak turun di HP (`perfWatch` tidak memicu penurunan kualitas hanya karena clash).
- [ ] Damage, knockdown, HP floor, K.O., audio `ko.wav` **tidak berubah**.
- [ ] Tidak ada teks "ULT CLASH".
- [ ] `README.md` diperbarui; commit kecil-kecil per fitur dengan pesan Indonesia yang jelas.
