# Deploy CoretYuk di Azure + Vercel

Konfigurasi ini mempertahankan frontend gratis di Vercel, sedangkan Laravel, PostgreSQL, Reverb, dan Socket.IO berjalan di VPS Azure. Browser memanggil API dan file `/storage/*` lewat Vercel rewrites, jadi auth berbasis session cookie tetap same-origin. Reverb dan Socket.IO terhubung langsung ke host Azure lewat TLS.

> Jangan pernah commit `.env`, password Gmail, app password, `APP_KEY`, Reverb secret, TURN secret, atau private key TLS.

## 1. Vercel

Di pengaturan project Vercel:

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install` (atau perintah package manager yang digunakan project)
- Pastikan `frontend/vercel.json` ikut di deploy. File itu mem-proxy `/api/*`, `/sanctum/*`, dan `/storage/*` ke `https://loka.eastasia.cloudapp.azure.com`.

Tambahkan environment variables untuk Production (dan Preview bila perlu):

```dotenv
VITE_API_BASE_URL=/api
VITE_REVERB_APP_KEY=<nilai REVERB_APP_KEY yang sama dengan Laravel>
VITE_REVERB_HOST=loka.eastasia.cloudapp.azure.com
VITE_REVERB_PORT=443
VITE_REVERB_SCHEME=https
VITE_SIGNALING_URL=https://loka.eastasia.cloudapp.azure.com
```

Jangan set `VITE_API_BASE_URL` ke `http://localhost:8000/api` di Vercel. Setelah push perubahan, lakukan redeploy di Vercel. Deploy frontend yang sekarang masih menggunakan commit lama, jadi rewrite dan UI akun belum aktif di website sampai redeploy berhasil.

## 2. Nilai `.env` Laravel di VPS

Isi `backend/.env` di VPS, bukan di repo. Contoh ini memakai Compose yang ada di `backend/compose.yaml`:

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://loka.eastasia.cloudapp.azure.com
FRONTEND_URL=https://coretyuk.vercel.app
APP_KEY=<buat satu kali, simpan stabil>

DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=coretcoret
DB_USERNAME=coretcoret
DB_PASSWORD=<password database acak yang panjang>

QUEUE_CONNECTION=database
CACHE_STORE=database
SESSION_DRIVER=database
SESSION_DOMAIN=
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
SANCTUM_STATEFUL_DOMAINS=coretyuk.vercel.app,localhost:5173,127.0.0.1:5173
CORS_ALLOWED_ORIGINS=https://coretyuk.vercel.app

BROADCAST_CONNECTION=reverb
REVERB_APP_ID=<id acak>
REVERB_APP_KEY=<key acak>
REVERB_APP_SECRET=<secret acak>
REVERB_HOST=reverb
REVERB_PORT=8080
REVERB_SCHEME=http
REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080
REVERB_PUBLISH_PORT=8080
APP_PORT=8000

SIGNALING_PUBLISH_PORT=4000
SIGNALING_CORS_ORIGINS=https://coretyuk.vercel.app
WEBRTC_ENABLED=false
WEBRTC_STUN_URLS=stun:stun.l.google.com:19302
WEBRTC_TURN_URLS=
WEBRTC_TURN_SECRET=
WEBRTC_TURN_TTL=3600

ROOM_PRUNE_FINISHED_RETENTION_DAYS=7
ROOM_PRUNE_WAITING_INACTIVITY_HOURS=24
```

Buat `APP_KEY` sekali menggunakan `php artisan key:generate --show` di image/project yang sama, lalu salin hasilnya ke `.env`. Jangan membuat ulang key saat deploy berikutnya. Reverb values harus dibuat sendiri dan disamakan antara Laravel dan Vercel. Port aplikasi, Reverb, dan signaling hanya bind ke `127.0.0.1` pada host; jangan buka port 8000, 8080, atau 4000 di NSG.

Untuk domain preview Vercel, tambahkan hostname preview yang benar ke `SANCTUM_STATEFUL_DOMAINS` dan origin yang sesuai ke `CORS_ALLOWED_ORIGINS`/`SIGNALING_CORS_ORIGINS`. Hindari mengizinkan origin `*` untuk cookie auth.

### Email Gmail gratis

Untuk akun Gmail khusus CoretYuk:

1. Aktifkan 2-Step Verification.
2. Buat App Password untuk mailer. App Password bukan password login Gmail.
3. Isi hanya di `backend/.env`:

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=<alamat Gmail khusus CoretYuk>
MAIL_PASSWORD=<Google App Password>
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=<alamat Gmail khusus CoretYuk>
MAIL_FROM_NAME="CoretYuk"
```

Jangan tempel App Password di chat, commit, atau Vercel. Batas kirim Gmail bisa berubah, jadi pantau log mail dan lakukan uji verifikasi/reset sebelum mengumumkan fitur akun.

## 3. Deploy container dan migrasi

Di VPS, setelah clone/pull repo:

```bash
cd /path/ke/coretcoret/backend
cp .env.example .env  # hanya deploy pertama; jangan jalankan jika .env sudah ada
nano .env

docker compose config
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 app queue scheduler reverb signaling
```

`app` menjalankan storage link dan migrasi saat pertama start melalui entrypoint. Verifikasi migrasi dan seed tema:

```bash
docker compose exec app php artisan migrate:status
docker compose exec app php artisan db:seed --force
docker compose exec app php artisan optimize:clear
docker compose exec app php artisan optimize
```

Seed tema aman dijalankan ulang jika seeder tetap idempotent. Gambar dan foto profil tersimpan di named volume `storage_public`; database ada di `postgres_data`. Buat backup keduanya sebelum update besar. Jangan hapus volume ketika menjalankan `docker compose down`.

Service `scheduler` menjalankan `schedule:work`, sehingga `rooms:prune` dipanggil tiap jam. Prune menghapus room `finished` setelah 7 hari, room `waiting` tanpa aktivitas setelah 24 jam, file drawing terkait, dan tidak pernah menghapus room `playing` atau room yang punya pemain tertaut ke akun.

## 4. Nginx dan TLS

Pastikan DNS host `loka.eastasia.cloudapp.azure.com` mengarah ke public IP VM. Di Azure NSG buka TCP 80 dan 443. SSH sebaiknya dibatasi ke IP admin.

Jika belum ada sertifikat:

1. Pasang Nginx dan Certbot: `sudo apt update && sudo apt install nginx certbot python3-certbot-nginx`.
2. Buat sementara virtual host HTTP untuk `loka.eastasia.cloudapp.azure.com`, lalu jalankan `sudo certbot --nginx -d loka.eastasia.cloudapp.azure.com`.
3. Salin `backend/docker/vps-nginx.conf.example` ke sites-enabled setelah certificate tersedia.
4. Jalankan `sudo nginx -t && sudo systemctl reload nginx`.
5. Verifikasi renew otomatis dengan `sudo certbot renew --dry-run`.

Konfigurasi contoh mem-proxy `/app/*` ke Reverb port 8080, `/socket.io/*` ke signaling port 4000, dan path API/storage ke Laravel port 8000. Vercel mem-proxy API, Sanctum CSRF cookie, serta file storage. Reverb/Socket.IO tetap memakai WSS langsung ke host Azure.

## 5. TURN dan cara mengecek UDP di Azure

Panggilan WebRTC default mati (`WEBRTC_ENABLED=false`) sampai TURN dan koneksi nyata diuji. Kamera/mikrofon tetap mati sampai pemain mengaktifkannya. Video dibatasi ke target 640×360 dan sekitar 20 fps; maksimal pemain tetap 8, tetapi P2P membuat upload bandwidth bertambah seiring banyak peer.

Di Azure Portal:

1. Buka VM → **Networking** → **Network settings** → inbound security rules.
2. Pastikan rule TCP 80/443 ada. Jangan tambah rule TURN sebelum memutuskan port Coturn yang dipakai.
3. Setelah Coturn terpasang, tambahkan inbound rule UDP 3478 dan UDP relay range yang sama dengan `min-port`/`max-port` pada Coturn. Jika mengaktifkan fallback TCP/TLS, buka TCP 3478/5349 juga. Batasi source address bila kebutuhan pengujian memungkinkan.
4. Di VM, cek service dan socket:

```bash
sudo systemctl status coturn
sudo ss -lunp | grep -E '3478|49160|49200'
sudo ss -ltnp | grep -E '3478|5349'
sudo ufw status verbose
```

5. Untuk cek rule Azure, gunakan **Network Watcher → IP flow verify** dengan VM, arah inbound, protocol UDP, port lokal 3478, dan IP client sebagai remote address. Ini mengecek rule NSG, bukan membuktikan relay end-to-end.
6. Uji dari dua perangkat di jaringan berbeda, aktifkan panggilan, lalu lihat `chrome://webrtc-internals`. Pastikan ada ICE candidate bertipe `relay` dan koneksi benar-benar tersambung. `nc -uvz` saja bukan bukti UDP/TURN berfungsi, karena UDP tidak punya handshake seperti TCP.
7. Saat pengujian berlangsung, `sudo tcpdump -ni any udp port 3478` dapat membantu melihat paket masuk/keluar.

Jika TURN belum bisa dipakai, biarkan `WEBRTC_ENABLED=false`. UI akan menampilkan alasan bahwa panggilan belum diaktifkan. Jangan buka port UDP relay secara tebakan. Jika TURN siap, set `WEBRTC_ENABLED=true`, `WEBRTC_TURN_URLS` ke alamat Coturn yang benar, dan samakan `WEBRTC_TURN_SECRET` dengan `static-auth-secret` Coturn. Restart app:

```bash
docker compose up -d --force-recreate app queue scheduler
```

Jangan pasang TURN secret di frontend. Laravel membuat kredensial TURN sementara per pemain.

## 6. Pemeriksaan operasi VPS

Untuk VM 2 vCPU / 4 GiB, mulai dengan sedikit pemain dan pantau sebelum tes 5–8 perangkat:

```bash
free -h
df -h
nproc
docker stats

docker compose ps
docker compose logs --tail=150 app queue scheduler reverb signaling
sudo journalctl -u nginx --since '30 minutes ago'
```

Cek konektivitas API dari VM: `curl -fsS https://loka.eastasia.cloudapp.azure.com/up`. Cek rewrites/cookie dari browser di Vercel: DevTools → Network, pastikan `GET /sanctum/csrf-cookie` dan `/api/auth/me` tidak error, login memberi session cookie `HttpOnly` dan `Secure`, lalu refresh `/account` tetap login. Uji create/join/game, Reverb realtime, upload drawing/avatar, verifikasi email, reset password, dan room pruning di staging/room uji sebelum ramai-ramai.

Deploy Vercel dan akses VPS produksi tidak diuji dari workspace ini. Lakukan browser smoke test setelah kamu deploy keduanya.
