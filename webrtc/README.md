# WebRTC signaling server (CoretYuk)

Server signaling **Socket.IO** untuk kamera & mikrofon room-wide CoretYuk.
Media (audio/video) berjalan P2P via WebRTC; server ini hanya menukar SDP/ICE,
mengelola keanggotaan sesi media, dan memvalidasi token pemain ke backend Laravel.

## Menjalankan

```bash
bun install
cp .env.example .env
bun run dev      # watch mode
bun run start    # production
bun run typecheck
```

Laravel tetap backend API/auth/state (default `http://localhost:8000`), Reverb tetap
dipakai untuk event game. Jalankan keduanya bersamaan.

## Environment

| Variable | Default | Keterangan |
|---|---|---|
| `SIGNALING_PORT` | `4000` | Port server signaling |
| `SIGNALING_HOST` | `0.0.0.0` | Bind host |
| `BACKEND_API_URL` | `http://localhost:8000/api` | Base URL API Laravel untuk verifikasi `GET /rooms/{code}/media-session` |
| `SIGNALING_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origin frontend yang diizinkan (pisahkan dengan koma) |
| `SIGNALING_SSL_CERT` | – | Opsional, path sertifikat TLS untuk `wss` langsung |
| `SIGNALING_SSL_KEY` | – | Opsional, path private key TLS |

Frontend membaca `VITE_SIGNALING_URL` (default `http://localhost:4000`).

## Autentikasi & validasi

- Handshake membawa `auth: { token, roomCode }` (`token` = `X-Player-Token` guest).
- Server memanggil `GET {BACKEND_API_URL}/rooms/{code}/media-session` dengan header
  `X-Player-Token`; identitas (`playerId`, nickname, avatar) diambil dari respons Laravel,
  bukan dari client.
- `playerId`, `roomCode`, dan status `allowed` tidak dipercaya dari payload client.
- `media:join` dan `media:update` memeriksa ulang sesi ke Laravel (termasuk apakah fase
  room saat ini mengizinkan kamera/mic).
- Sinyal hanya diteruskan ke peserta media aktif di room yang sama.
- Hanya peserta media yang boleh mengirim/menerima `media:signal`.

## Event contract

Client → server:

| Event | Payload | Ack |
|---|---|---|
| `media:join` | `{ mic: boolean, cam: boolean }` (minimal satu true) | `{ ok: true, self, peers }` \| `{ ok: false, error }` |
| `media:update` | `{ mic: boolean, cam: boolean }` (minimal satu true; false semua = keluar) | `{ ok: true, participant }` \| `{ ok: false, error }` |
| `media:leave` | – | `{ ok: true }` |
| `media:signal` | `{ toPlayerId, data: { description? , candidate? } }` | `{ ok: true }` \| `{ ok: false, error }` |

Server → client:

| Event | Payload |
|---|---|
| `media:snapshot` | `{ participants: MediaParticipant[] }` saat socket terhubung |
| `media:participant-joined` | `{ participant }` |
| `media:participant-updated` | `{ participant }` |
| `media:participant-left` | `{ playerId }` |
| `media:signal` | `{ from: participant, data }` |
| `media:force-leave` | `{ reason: 'REPLACED' }` bila token yang sama dipakai socket lain |

Error code: `INVALID_PAYLOAD`, `UNAUTHORIZED`, `MEDIA_NOT_ALLOWED`, `INVALID_STATE`,
`PEER_NOT_FOUND`.

## STUN/TURN

Konfigurasi ICE diambil frontend dari backend `GET /api/rooms/{code}/media-session`
(`ice_servers`), diatur via env Laravel:

```env
WEBRTC_STUN_URLS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
WEBRTC_TURN_URLS=turn:turn.example.com:3478?transport=udp,turn:turn.example.com:3478?transport=tcp,turns:turn.example.com:5349?transport=tcp
WEBRTC_TURN_SECRET=ganti-dengan-secret-panjang
WEBRTC_TURN_TTL=3600
```

Jika `WEBRTC_TURN_URLS`/`WEBRTC_TURN_SECRET` kosong, hanya STUN yang dikirim.
Kredensial TURN dibuat sementara (`expiry:playerId` + HMAC-SHA1 base64) — cocok
dengan coturn `use-auth-secret` / `static-auth-secret`.

Contoh konfigurasi coturn di VPS (satu VPS dengan signaling; sesuaikan domain/IP):

```conf
# /etc/turnserver.conf
listening-port=3478
tls-listening-port=5349
fingerprint
lt-cred-mech
use-auth-secret
static-auth-secret=GANTI_DENGAN_SECRET_YANG_SAMA_DENGAN_WEBRTC_TURN_SECRET
realm=coretyuk.example.com
cert=/etc/letsencrypt/live/coretyuk.example.com/fullchain.pem
pkey=/etc/letsencrypt/live/coretyuk.example.com/privkey.pem
min-port=49160
max-port=49200
no-multicast-peers
no-cli
# Batasi relay bila perlu:
# denied-peer-ip=10.0.0.0-10.255.255.255
# denied-peer-ip=192.168.0.0-192.168.255.255
```

Buka port `3478/udp`, `3478/tcp`, `5349/tcp` (TLS), range relay `49160-49200/udp`.
Tanpa domain/cert, lewati baris `cert`/`pkey` dan pakai `turn:IP_VPS:3478`
(wss signaling bisa di-reverse-proxy lewat domain yang sama).

## Catatan operasional

- State sesi media hanya di memori; restart server memutus semua panggilan dan client
  akan membersihkan media lalu reconnect otomatis.
- Satu pemain = satu socket media aktif; koneksi baru dengan token sama menggantikan
  koneksi lama (`media:force-leave`).
- Tidak ada media yang melewati server signaling maupun Laravel (kecuali relay TURN).
