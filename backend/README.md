# CoretYuk Backend

REST API dan realtime backend Laravel untuk game gambar multiplayer. Guest tetap dapat bermain dengan token `X-Player-Token`; akun memakai session cookie Sanctum dan wajib verifikasi email sebelum mengakses profil, avatar, statistik, serta riwayat. Semua respons resource menggunakan properti `data`, kecuali endpoint auth yang mengembalikan `user` langsung.

## Menjalankan lokal

1. Atur koneksi PostgreSQL di `.env`, lalu jalankan:

   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```

2. Atur queue dan Reverb di `.env`:

   ```dotenv
   QUEUE_CONNECTION=database
   BROADCAST_CONNECTION=reverb
   REVERB_APP_ID=coretyuk-local
   REVERB_APP_KEY=local-key
   REVERB_APP_SECRET=local-secret
   REVERB_HOST=127.0.0.1
   REVERB_PORT=8080
   REVERB_SCHEME=http
   ```

   Samakan kredensial Reverb dengan konfigurasi Echo di frontend. CORS telah mengizinkan `http://localhost:5173` untuk development.

3. Jalankan server API, queue worker, dan Reverb di terminal terpisah:

   ```bash
   php artisan serve
   php artisan queue:work
   php artisan reverb:start
   ```

Gambar disimpan di disk `public` pada `storage/app/public/drawings` dan dilayani melalui symlink `public/storage`.

## Akun

`POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`, dan `GET /api/auth/me` memakai session cookie. Frontend harus meminta `/sanctum/csrf-cookie` sebelum login/register dan menjaga request same-origin melalui Vercel rewrites. Verifikasi email dan reset password dikirim melalui mailer Laravel. Akun tanpa verifikasi hanya dapat memeriksa status dan mengirim ulang email verifikasi.

Akun hanya dapat menautkan satu pemain guest yang masih aktif dengan `X-Player-Token`; nickname room tetap terpisah dari nama akun. Room creator disimpan lewat `rooms.creator_player_id` untuk statistik akun. Foto profil akun ada di `users.avatar_path` dan tidak menimpa emoji guest.

## Identitas pemain

`POST /api/rooms` dan `POST /api/rooms/{code}/join` tidak memerlukan token. Keduanya mengembalikan `data.session_token`; simpan token di frontend dan kirim untuk endpoint lain:

```http
X-Player-Token: <session_token>
```

Token tidak boleh dibagikan atau dikirimkan melalui channel broadcast.

## Endpoint

| Method | Path | Header token | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/rooms` | Tidak | Buat room dan pemain host. Body: `nickname`, opsional `avatar`, `draw_time`, `judge_time`, `total_rounds`. |
| `POST` | `/api/rooms/{code}/join` | Tidak | Gabung room berstatus `waiting`. Body: `nickname`, opsional `avatar`. |
| `GET` | `/api/rooms/{code}` | Ya | Ambil state room, pemain, round/fase aktif, tema, timer, dan jumlah rating gambar aktif. |
| `POST` | `/api/rooms/{code}/start` | Ya | Host memulai game; butuh minimal dua pemain terhubung dan tema tersedia. |
| `POST` | `/api/rooms/{code}/drawings` | Ya | Kirim `multipart/form-data` dengan file `image` (PNG/JPG, maks. 1 MB). Frontend mengirim snapshot canvas saat timer menggambar habis; backend menyimpannya sebagai PNG. |
| `POST` | `/api/drawings/{drawing}/ratings` | Ya | Body JSON: `{"score": 1}` sampai `{"score": 10}`. Satu rating per pemain untuk gambar aktif; pemilik gambar tidak dapat menilai. |
| `POST` | `/api/drawings/{drawing}/comments` | Ya | Body JSON: `{"body":"Komentar"}`; maksimal 200 karakter dan satu komentar per detik per pemain. |
| `POST` | `/api/rooms/{code}/leave` | Ya | Tandai pemain tidak terhubung; host dialihkan ke pemain terhubung lain bila tersedia. |
| `POST` | `/api/rooms/{code}/reconnect` | Ya | Tandai pemain kembali terhubung menggunakan token yang sama. |
| `GET` | `/api/rooms/{code}/results` | Ya | Leaderboard, gambar, nilai rata-rata, dan komentar setelah seluruh round selesai. |

Request yang tidak memiliki token valid mendapat `401`; pemain yang mencoba mengakses room lain mendapat `404`. Request yang bertentangan dengan fase game atau duplikat rating mendapat `409`.

## Contoh request

Buat room:

```bash
curl -X POST http://localhost:8000/api/rooms \
  -H 'Content-Type: application/json' \
  -d '{"nickname":"Ayu","draw_time":60,"judge_time":30,"total_rounds":1}'
```

Gabung room, gunakan kode dari respons create:

```bash
curl -X POST http://localhost:8000/api/rooms/ABC234/join \
  -H 'Content-Type: application/json' \
  -d '{"nickname":"Bima"}'
```

Contoh endpoint terautentikasi token guest:

```bash
curl http://localhost:8000/api/rooms/ABC234 \
  -H 'X-Player-Token: <session_token>'
```

## Realtime

Subscribe Echo ke public channel `room.{code}`. Event yang tersedia: `PlayerJoined`, `PlayerLeft`, `RoundStarted`, `DrawingTimerUpdated`, `JudgingStarted`, `DrawingChanged`, `RatingSubmitted`, `CommentPosted`, dan `RoundFinished`. `RatingSubmitted` hanya mengirim jumlah rating, bukan nilai individual. Channel saat ini public untuk MVP; sebelum produksi, pindahkan ke presence/private channel dengan otorisasi token.

## Tests

```bash
php artisan test --compact
```
