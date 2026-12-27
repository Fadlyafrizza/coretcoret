# CoretYuk

Game gambar multiplayer realtime di browser. Player bisa bikin room dan main sebagai guest tanpa akun. Akun bisa dipakai untuk fitur profil dan riwayat.

## Demo

https://coretyuk.vercel.app/

Untuk main, buat room lalu bagikan kode atau link ke player lain. Minimal ada 2 player terhubung agar host bisa memulai game.

## Struktur project

```text
frontend/   React + Vite
backend/    Laravel API, PostgreSQL, queue, dan Reverb
webrtc/     Socket.IO signaling untuk kamera dan mikrofon
FEATURES.md checklist fitur
```

Laporan sesi 2 dan screenshot ada di `docs/ReportSesi2.docx`. `FEATURES.md` adalah checklist pengembangan, bukan petunjuk setup. Detail deployment production ada di `DEPLOYMENT.md`.

## Menjalankan secara lokal

Project memakai PHP 8.3+, Composer, Bun, dan database PostgreSQL. Atur database di `backend/.env` sebelum menjalankan migration.

1. Siapkan backend:

   ```bash
   cd backend
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan storage:link
   ```

   Jalankan API, queue worker, dan Reverb di terminal terpisah:

   ```bash
   php artisan serve
   php artisan queue:work
   php artisan reverb:start
   ```

2. Siapkan frontend di terminal baru:

   ```bash
   cd frontend
   bun install
   cp .env.example .env.local
   bun run dev
   ```

   Buka `http://localhost:5173`. API lokal default-nya `http://localhost:8000/api`. Samakan konfigurasi Reverb frontend dengan backend.

3. Untuk mencoba kamera dan mikrofon, jalankan signaling server juga. Petunjuk dan konfigurasi ada di `webrtc/README.md`. Untuk setup lebih rinci, lihat `backend/README.md`, `frontend/README.md`, dan `webrtc/README.md`.

Queue worker perlu berjalan agar timer dan perpindahan fase game diproses. Fitur kamera dan mikrofon mati secara default di backend (`WEBRTC_ENABLED=false`). Untuk mengujinya, fitur perlu diaktifkan dan server signaling serta konfigurasi ICE/TURN harus tersedia. Browser perlu diberi izin kamera atau mikrofon setelah pemain masuk lobby. Audio mulai setelah interaksi pertama dengan halaman karena aturan autoplay browser.

untuk demo yang lebih jelas dan lengkap kunjungi https://coretyuk.vercel.app
