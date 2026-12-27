# Checklist Fitur CoretYuk

Daftar fitur yang **sudah ada** di project ini, plus rencana fitur baru yang belum dikerjakan.

`[x]` sudah ada· `[ ]` belum ada / rencana.

---

## 1. Fitur

### Alur Pemain & Room
- [x] Buat room baru (guest, tanpa akun) — `POST /api/rooms`
- [x] Kode room 6 karakter unik yang bisa dibagikan
- [x] Gabung room lewat kode (status room harus `waiting`)
- [x] Nickname unik per room (maks. 50 karakter); user login otomatis memakai nama akun sebagai default saat membuat atau gabung room, dan tetap bisa mengubahnya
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
- [x] Setelah semua pemain mengirim gambar, fase menggambar dipercepat dengan hitung mundur 3 detik; pemain disconnect tetap ditunggu.
- [x] Keyboard shortcuts (Ctrl/Cmd+Z, Ctrl/Cmd+Y, `[`, `]`) hanya aktif saat fokus di kanvas

## 4. Considerations Dev
- Harus ada Dashboard ngga ya (waktu)
- Beban server
- vps cuman bisa dipakai selama 3 bulan, setelah itu ngga bisa dipake lagi (in this economy)
- dev lagi banyak tugas (ragu kalo bisa nyelesaiin sisa fiturnya)
- 1 ip aja yang bisa pakai websitenya (optional sih harusnya, mode samaran / buka di browser beda harusnya ngga masalah)
- performa web saat test 5 player dengan device yang berbeda ternyata ngga sesuai ekspektasi (ngga memuaskan), asumsi: karena vps specnya low (mau gimana lagi)
- ada yang lupa ngga kecatet
 (Ctrl/Cmd+Z, Ctrl/Cmd+Y, `[`, `]`) hanya aktif saat fokus di kanvas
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
- [x] Event: `PlayerJoined`, `PlayerLeft`, `RoundStarted`, `DrawingTimerUpdated`, `JudgingStarted`, `DrawingChanged`, `RatingSubmitted` (cuma jumlah rating), `CommentPosted`, `RoundFinished`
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
- [x] Desain izin kamera & mikrofon saat join/create room (minta izin setelah masuk lobby, bukan sebelum)
- [x] Toggle on/off cam & mic per pemain di lobby dan saat game
- [x] Indikator status cam/mic di player card
- [x] Backend: signalling WebRTC (kandidat: Reverb presence channel + peer signaling, atau SFU bila > 8 pemain)
- [x] Catatan privasi: kamera/mic default mati, tidak direkam, tidak disimpan
- [x] Batas media awal 640×360 / 20 fps, panggilan mati sampai diaktifkan (`WEBRTC_ENABLED=false` default), dan panduan cek TURN/UDP sebelum produksi; P2P tetap dapat berat saat room penuh

### Sound / Audio di Web
- [x] Musik ambient loop CC0 di lobby/game/results, volume awal rendah dan gain menyesuaikan fase tanpa mengulang track
- [x] Cue bunyi mulai saat ronde menggambar dimulai / fase menilai dimulai (`bong_001.ogg`)
- [x] Suara notifikasi komentar baru masuk (singkat, deduplikasi ID komentar, tidak berbunyi untuk komentar sendiri)
- [x] Suara notifikasi pemain join / leave room (hanya di lobby, tidak berbunyi untuk pemain sendiri)
- [x] Suara rating masuk / semua pemain selesai menilai
- [x] Suara countdown timer (tick di 5 detik terakhir) dan bunyi waktu habis
- [x] Suara kemenangan / podium di halaman hasil (fanfare singkat)
- [x] Suara klik tombol / pilih alat menggambar (feedback halus dengan volume awal rendah)
- [x] Suara error / aksi ditolak (termasuk gagal join, rating, komentar, dan upload)
- [x] Suara saat gambar baru muncul di fase menilai (whoosh/pop halus)
- [x] Gain musik latar berbeda per fase: lobby, drawing, judging, dan results

**Catatan implementasi yang perlu dipikirkan:**
- [x] API audio bawaan browser (`HTMLAudioElement`), aset `.ogg` dipreload setelah gesture pertama
- [x] Autoplay browser diblokir sampai ada interaksi user; audio dibuka pada gesture pertama
- [x] Kontrol global: mute, slider volume BGM dan SFX, tersimpan di localStorage `coretyuk-audio`
- [x] Preferensi audio dapat diatur kapan saja; seluruh audio non-esensial bisa dimute dan tidak menambah animasi
- [x] Audio hanya pelengkap; fase, timer, rating, komentar, dan hasil tetap memiliki indikator visual
- [x] Notifikasi realtime tidak spam: ID komentar dideduplikasi, rating mengikuti perubahan jumlah rating, dan SFX beruntun dibatasi
- [x] Sumber/lisensi dicatat di `frontend/public/Audio/SOURCES.md`: Kenney Interface Sounds CC0 dan Calm Loop oleh wipics CC0

### Sign-in / Sign-up
- [x] Pilih metode email + password (tanpa OAuth)
- [x] Gunakan tabel `users` yang sudah tersedia
- [x] Endpoint register, login, logout, current session (`GET /api/auth/me`), verifikasi email, lupa/reset password, dan ubah password
- [x] Hubungkan hanya pemain guest aktif yang tokennya diberikan (`players.user_id` nullable); sesi guest lain tidak digabungkan
- [x] Statistik akun: room yang dibuat oleh pemain yang tertaut, game selesai, skor, gambar, dan riwayat game
- [x] Halaman akun untuk nama profil, avatar, statistik, riwayat, dan kata sandi
- [x] Rate limit, verifikasi email wajib sebelum fitur akun, dan reset password
- [x] Guest tetap bisa buat/gabung/main tanpa akun
- [x] Ingat saya mati secara default dan berlaku maksimal 30 hari bila dipilih

### Select background color profile (anonim)
- [x] Pilihan warna background profil/kartu pemain untuk user anonim (guest)
- [x] Pilihan tersimpan di localStorage `coretyuk-player-session` dan backend per pemain
- [x] Kolom `background_color` di `players`, validasi palet warna aman, dan dikirim lewat resource
- [x] Kontras teks terjaga dengan palet pastel terbatas dan teks gelap
- [x] Warna tampil di player card, avatar, leaderboard, dan komentar

### Img avatar (logged user)
- [x] Upload JPG/PNG/WebP, crop persegi 512×512 di client, dan batasi hasil maksimal 2 MB
- [x] Simpan file di disk `public`, folder `avatars`, dengan path terpisah di `users.avatar_path`
- [x] Avatar default inisial untuk akun tanpa foto dan avatar emoji tetap dipakai guest
- [x] Hapus file avatar lama setelah foto berhasil diganti atau dihapus
- [x] Validasi MIME, ekstensi, dan ukuran 2 MB di backend
- [x] Nama file acak untuk cache-busting; avatar akun ikut tampil di player card, komentar, dan leaderboard

---

## 2. Ide Backend: Room Anonim Expire Setelah 1 Hari

> **Status: Diterapkan dengan retensi aman dan bisa diatur melalui env.**

**Ide:** Room yang dibuat oleh pemain anonim dihapus otomatis setelah 1 hari (beserta pemain, gambar, rating, komentar, dan "akun" guest-nya). Tujuannya membebaskan database & storage.

### Kebijakan aktif: **hapus room guest lama dengan perlindungan untuk game aktif dan data akun.**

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

- [x] Scheduled command `rooms:prune`, dijalankan hourly; finished 7 hari dan waiting tidak aktif 24 jam, bisa diatur lewat env
- [x] Hapus file gambar/avatar room sebelum cascade database, file bersama dipertahankan
- [x] Pesan ramah saat room tidak ditemukan/kedaluwarsa atau sesi invalid
- [x] Jangan prune room berstatus `playing` atau room yang berisi pemain tertaut ke akun

## 3. Kritik & Saran
**( 5 orang ) : Dec 18 2026**
- [x] Font create-room diperbesar dan diseragamkan
- [x] Tema dan timer gambar dipusatkan serta diperbesar
- [x] Pilihan ukuran brush ditambah
- [x] Chat realtime di VPS perlu diuji setelah deploy; dugaan WebSocket belum terkonfirmasi
- [x] Toolbar tools membungkus di layar kecil tanpa overflow horizontal
- [x] Bug auto-submit saat masuk fase menggambar ditangani pemilik project, tidak diubah di task ini
- [x] Bug rematch ditangani pemilik project, tidak diubah di task ini

Panduan deploy Azure + Vercel, env, Nginx, email, scheduler, Reverb/Socket.IO, dan langkah cek TURN/UDP ada di `DEPLOYMENT.md`.

## 4. Considerations Dev
- Harus ada Dashboard ngga ya (waktu)
- Beban server
- vps cuman bisa dipakai selama 3 bulan, setelah itu ngga bisa dipake lagi (in this economy)
- dev lagi banyak tugas (ragu kalo bisa nyelesaiin sisa fiturnya)
- 1 ip aja yang bisa pakai websitenya (optional sih harusnya, mode samaran / buka di browser beda harusnya ngga masalah)
- performa web saat test 5 player dengan device yang berbeda ternyata ngga sesuai ekspektasi (ngga memuaskan), asumsi: karena vps specnya low (mau gimana lagi)
- ada yang lupa ngga kecatet
