# Checklist Fitur CoretYuk

Daftar fitur yang **sudah ada** di project ini, plus rencana fitur baru yang belum dikerjakan.

`[x]` sudah ada· `[ ]` belum ada / rencana.

---

## 1. Fitur

### Alur Pemain & Room
- [x] Buat room baru (guest, tanpa akun) — `POST /api/rooms`
- [x] Kode room 6 karakter unik yang bisa dibagikan
- [x] Gabung room lewat kode (status room harus `waiting`)
- [x] Nickname unik per room (maks. 50 karakter)
- [x] Avatar emoji/teks pilihan (maks. 255 karakter)
- [x] Identitas guest via token `X-Player-Token` (UUID, disimpan di localStorage `coretyuk-player-session`)
- [x] Host room & transfer host otomatis saat host keluar
- [x] Reconnect dengan token yang sama (`POST /api/rooms/{code}/reconnect`)
- [x] Leave room (`POST /api/rooms/{code}/leave`)
- [x] Room state lengkap: pemain, fase aktif, tema, timer, jumlah rating gambar aktif
- [x] Maksimal 8 pemain per room (bisa diatur saat create)
- [x] QR code untuk berbagi link room
- [x] Salin kode / link room
- [x] Lobby menampilkan daftar pemain + status koneksi

### Konfigurasi Game (Create Room)
- [x] Preset mode: Cepat (2 ronde · 60/30 dtk) dan Santai (3 ronde · 120/45 dtk)
- [x] Atur jumlah pemain
- [x] Atur jumlah ronde (1–10)
- [x] Atur waktu menggambar (custom, detik)
- [x] Atur waktu menilai (detik)
- [x] Rematch / main lagi dengan konfigurasi sebelumnya

### Gameplay
- [x] Host memulai game (min. 2 pemain terhubung + tema tersedia)
- [x] Fase menggambar dengan tema acak yang belum dipakai di room
- [x] Modal persiapan "Mulai dalam" sebelum kanvas aktif
- [x] Kanvas gambar (1280×960 internal, rasio 4:3)
- [x] Tool: pencil/brush, eraser, fill bucket, pilihan ukuran stroke
- [x] Undo / redo / clear kanvas
- [x] Color picker dengan mode Colorful, input HEX, dan recent colors (maks. 6, persist di localStorage `coretyuk-drawing`)
- [x] Eraser mengecat warna background (bukan transparan)
- [x] Fill region flood-fill + deteksi kanvas penuh
- [x] Hint "Seluruh kanvas terisi. Ctrl+Z untuk membatalkan."
- [x] Keyboard shortcuts (Ctrl/Cmd+Z, Ctrl/Cmd+Y, `[`, `]`) hanya aktif saat fokus di kanvas
- [x] Preview stroke di toolbar
- [x] Snapshot kanvas otomatis dikirim saat timer menggambar habis (PNG, maks. 1 MB)
- [x] Upload gambar juga menerima JPG dan dikonversi ke PNG di backend
- [x] Fase menilai per gambar:
  - [x] Gambar pemilik tidak bisa dinilai sendiri
  - [x] Rating skala 1–10, satu rating per pemain per gambar
  - [x] Komentar per gambar (maks. 200 karakter, 1 komentar/detik per pemain)
  - [x] Timer penilaian per gambar (`review_ends_at` di-reset tiap gambar)
  - [x] Lanjut otomatis saat semua pemain eligible sudah menilai, atau saat timer habis
- [x] Skor pemain & leaderboard (rata-rata rating)
- [x] Multi-round: tema baru tiap ronde sampai `total_rounds`
- [x] Halaman hasil akhir: podium, leaderboard, galeri gambar + rata-rata + komentar
- [x] Download gambar (`GET /api/drawings/{id}/download`)
- [x] Timer ring & timer bar di header, terlihat di semua ukuran layar
- [x] State timer urgent (merah) saat waktu hampir habis
- [x] Label fase di header game

### Realtime (Laravel Reverb + Echo)
- [x] Channel publik `room.{code}`
- [x] Event: `PlayerJoined`, `PlayerLeft`, `RoundStarted`, `JudgingStarted`, `DrawingChanged`, `RatingSubmitted` (cuma jumlah rating), `CommentPosted`, `RoundFinished`
- [x] Sinkronisasi state room di frontend via `use-room-realtime`

### Backend & Data
- [x] Laravel REST API dengan JSON Resource (payload di properti `data`)
- [x] Middleware `EnsurePlayer` (401 token invalid, 404 beda room, 409 konflik fase/duplikat)
- [x] Validasi: nickname ≤ 50, avatar ≤ 255, `judge_time` 1–255, `draw_time` 60–1000, `total_rounds` ≤ 10, `max_players` ≤ 8
- [x] Rate limit komentar (`player-comments`)
- [x] Tabel: `rooms`, `players`, `themes`, `rounds`, `drawings`, `ratings`, `comments` (+ tabel default Laravel `users`, `cache`, `jobs`)
- [x] Queue job: `EndDrawingPhaseJob`, `AdvanceJudgingJob`
- [x] Seeder tema (`ThemeSeeder`)
- [x] Gambar disimpan di disk `public` (`storage/app/public/drawings`) via storage link

### UI/UX & Aksesibilitas
- [x] 3 tema: Hijau Kertas (`green`), Kertas Klasik (`classic`), Malam (`night`), localStorage `coretyuk-theme`
- [x] Responsif mobile & desktop (grid anti-overflow, palette horizontal di mobile, modal color picker)
- [x] Halaman 404
- [x] Modal & komponen aksesibel (label, aria, focus)
- [x] `prefers-reduced-motion`
- [x] Kontras warna di ketiga tema
- [x] Halaman title dinamis (`use-page-title`)
- [x] Empty state, error notice, spinner, doodle dekoratif
---

### On cam & on mic saat masuk room
- [ ] Desain izin kamera & mikrofon saat join/create room (minta izin setelah masuk lobby, bukan sebelum)
- [ ] Toggle on/off cam & mic per pemain di lobby dan saat game
- [ ] Indikator status cam/mic di player card
- [ ] Backend: signalling WebRTC (kandidat: Reverb presence channel + peer signaling, atau SFU bila > 8 pemain)
- [ ] Fallback jelas kalau izin ditolak / browser tidak mendukung
- [ ] Catatan privasi: kamera/mic default mati, tidak direkam, tidak disimpan
- [ ] Pertimbangkan bandwidth & beban server (WebRTC P2P cocok untuk ≤ 8 pemain, tapi upload gambar + video bisa berat di koneksi lemah)

### Sound / Audio di Web
- [ ] Background music / ambient web (loop lembut di lobby & saat game, volume rendah, tombol mute)
- [ ] Suara peluit mulai (whistle) saat ronde menggambar dimulai / saat fase menilai dimulai
- [ ] Suara notifikasi komentar baru masuk (singkat, tidak mengganggu, tidak dobel saat realtime reconnect)
- [ ] Suara notifikasi pemain join / leave room (opsional, hanya di lobby)
- [ ] Suara rating masuk / semua pemain selesai menilai
- [ ] Suara countdown timer (tick di 5 detik terakhir) dan bunyi "waktu habis" (buzzer/horn)
- [ ] Suara kemenangan / podium di halaman hasil (fanfare singkat)
- [ ] Suara klik tombol / pilih alat menggambar (UI feedback halus, sangat pelan)
- [ ] Suara error / aksi ditolak (mis. join room penuh, nickname duplikat, gagal upload)
- [ ] Suara saat gambar baru muncul di fase menilai (whoosh/pop halus)
- [ ] Suara latar berbeda per fase (opsional): lobby lebih tenang, drawing lebih energik, judging lebih fokus

**Catatan implementasi yang perlu dipikirkan:**
- [ ] Web Audio API atau library ringan (Howler.js jadi pertimbangan); file audio kecil (`.mp3`/`.ogg`/`.webm`), preload,
- [ ] Autoplay browser diblokir sampai ada interaksi user — mulai audio setelah klik pertama (mis. tombol buat/gabung room)
- [ ] Sediakan kontrol global: tombol mute/sound on-off, slider volume BGM vs SFX, persist di localStorage (mis. `coretyuk-audio`)
- [ ] respect `prefers-reduced-motion` / preferensi user: default SFX boleh on setelah interaksi, tapi sediakan mute yang jelas 
- [ ] Jangan pakai audio untuk informasi penting saja (tetap ada indikator visual, aksesibilitas)
- [ ] Pastikan suara komentar/rating tidak spam saat banyak event realtime beruntun (debounce/queue)
- [ ] Musik & SFX harus bebas lisensi / dibuat sendiri, catat sumbernya

### Sign-in / Sign-up
- [ ] Pilih metode: email+password atau OAuth (Google)
- [ ] Tabel `users` udah ada tapi belum dipake
- [ ] Endpoint register, login, logout, refresh/session
- [ ] Hubungkan `players.user_id` (nullable) ke user login; pemain guest tetap jalan
- [ ] Simpan statistik user: room yang dibuat, skor total, riwayat game
- [ ] Halaman profil & pengaturan akun
- [ ] Rate limit & verifikasi email
- [ ] Pertahankan alur guest yang sekarang (jangan wajib login untuk main)

### Select background color profile (anonim)
- [ ] Pilihan warna background profil/kartu pemain untuk user anonim (guest)
- [ ] Disimpan di localStorage (mis. `coretyuk-player-session`) atau ikut `avatar`/field baru di tabel `players`
- [ ] Kalau disimpan di backend, tambah kolom `background_color` di `players` (validasi hex) + kirim di resource
- [ ] Pastikan kontras teks di atas warna pilihan (batasi palet aman atau cek kontras)
- [ ] Tampilkan warna di player card, avatar, leaderboard, dan komentar

### Img avatar (logged user)
- [ ] Upload gambar avatar (JPG/PNG/WebP, resize & crop di client, maks. mis. 1–2 MB)
- [ ] Simpan file di storage (disk `public`, folder `avatars`) + path di kolom `players.avatar` atau kolom baru `avatar_url`
- [ ] Avatar default (inisial / emoji) untuk guest dan user tanpa upload
- [ ] Hapus file lama saat ganti avatar
- [ ] Validasi tipe file & ukuran di backend
- [ ] Cache-busting URL atau versi file

---

## 2. Ide Backend: Room Anonim Expire Setelah 1 Hari

> **Status: BELUM diterapkan — masih perlu pertimbangan.**

**Ide:** Room yang dibuat oleh pemain anonim dihapus otomatis setelah 1 hari (beserta pemain, gambar, rating, komentar, dan "akun" guest-nya). Tujuannya membebaskan database & storage.

### Rekomendasi: **Terapkan, tapi dengan syarat — jangan hapus mentah-mentah semua room setelah 1 hari.**

Alasan yang masuk akal:

**Kelebihan**
- Data game kasual memang tidak punya nilai jangka panjang; menyimpan selamanya hanya menumpuk baris `rooms/players/drawings/ratings/comments` dan file PNG di storage.
- Room guest tidak bisa diakses lagi setelah sesi selesai (token ada di localStorage; kalau user ganti device/browser, room sudah tidak bisa dibuka), jadi menyimpannya lama hampir tidak berguna.
- Biaya storage gambar (PNG per pemain per ronde) adalah bagian yang paling cepat membengkak.
- Implementasi relatif sederhana: scheduled command (`rooms:prune`) + hapus file gambar/avatar terkait, jalan via scheduler/queue.

**Kelemahan / risiko**
- **Room yang masih aktif ikut terhapus** kalau cuma pake patokan `created_at > 1 hari` — orang bisa main lama atau pause lalu  room hilang di tengah game. Solusi: hapus room yang statusnya `finished` (atau `waiting` yang sudah tidak ada aktivitas, mis. > 24 jam), dan jangan hapus room `playing`.
- **Link hasil / share link jadi mati** setelah 1 hari — kalau user bookmark `/rooms/{code}/results`, hasilnya hilang. Ini oke buat guest; kalau mau, hasil bisa dipertahankan lebih lama (mis. 7 hari) daripada room aktif.
- **Reconnect/sesi hilang** — token guest sudah tidak berlaku; wajar, tapi perlu ditangani di frontend (tampilkan pesan "Room sudah kedaluwarsa" jangan error mentah).
- **Tidak ada "akun" guest yang benar-benar perlu dihapus terpisah** — identitas guest hanya baris `players` yang ikut terhapus lewat cascade dari `rooms`. Jadi "beserta akunnya" otomatis beres selama foreign key `cascadeOnDelete` dipakai dan file di storage ikut dibersihkan (DB cascade tidak menghapus file!).
- **Kalau nanti ada sign-in/sign-up**, jangan campur aturan ini dengan akun user login: hapus hanya room milik guest, jangan hapus `users` atau room milik user terdaftar.
- **Storage orphan**: gambar/avatar yang gagal tersimpan atau sudah dihapus dari DB bisa tertinggal di disk kalau cleanup hanya mengandalkan cascade DB. Perlu job yang menghapus file berdasarkan path sebelum/bersamaan dengan hapus baris, plus opsi sapu file yatim.

**Alternatif yang lebih aman (disarankan minimal ini dulu)**
- Prune khusus room `finished` yang `updated_at`-nya > 24 jam (atau 3–7 hari), room `waiting` tanpa aktivitas > 24 jam, dan **tidak pernah** room `playing`.
- Hapus file gambar di storage saat prune, bukan cuma baris DB.
- Buat masa simpan bisa dikonfigurasi lewat `.env` (mis. `ROOM_RETENTION_HOURS=24`), jalankan scheduler tiap jam.
- Untuk room yang dibuat user login nanti, kecualikan dari aturan ini atau beri retensi lebih panjang.

- [ ] Scheduled command prune room guest (konfigurabel via env)
- [ ] Hapus file gambar/avatar terkait saat prune
- [ ] Pesan ramah di frontend untuk room/sesi yang sudah kedaluwarsa
- [ ] Kecualikan room milik user login (setelah sign-in/sign-up ada)

## 3. Kritik & Saran
**( 5 orang ) : Dec 18 2026**
 - font di pembuatan rooms terlalu kecil dan ngga konsisten
 - tampilkan tema dan waktu ngegambarnya di tengah tengah dan aga besarin
 - size brushnya lebih banyak
 - chat realtime (kayanya kesalahan websocket divpsnya, masih asumsi si, test local aman)
 - section tools jangan ada overflow / scroll-bar
 - ada bug gambar langsung terkirim saat player masuk ke sesi menggambar
 - ada bug di main laginya (kurang jelas bugnya apaan, udah cross check tapi masih belum nemu dimana bugnya)

## 4. Considerations Dev
- Harus ada Dashboard ngga ya (waktu)
- Beban server
- vps cuman bisa dipakai selama 3 bulan, setelah itu ngga bisa dipake lagi (in this economy)
- dev lagi banyak tugas (ragu kalo bisa nyelesaiin sisa fiturnya)
- 1 ip aja yang bisa pakai websitenya (optional sih harusnya, mode samaran / buka di browser beda harusnya ngga masalah)
- performa web saat test 5 player dengan device yang berbeda ternyata ngga sesuai ekspektasi (ngga memuaskan), asumsi: karena vps specnya low (mau gimana lagi)
- ada yang lupa ngga kecatet
