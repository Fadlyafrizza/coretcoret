import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Download,
  Home,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react'
import { playSound } from '../../../shared/audio/audio.service'
import { useAudioScene } from '../../../shared/audio/use-audio-scene'
import type { ResultDrawing } from '../../../shared/api/types'
import { getApiErrorMessage, getApiErrorStatus } from '../../../shared/api/http'
import { Avatar } from '../../../shared/components/avatar'
import { DoodleSquiggle, DoodleStar, DoodleUnderline } from '../../../shared/components/doodles'
import { EmptyState } from '../../../shared/components/empty-state'
import { Modal } from '../../../shared/components/modal'
import { SiteHeader } from '../../../shared/components/site-header'
import { LoadingScreen } from '../../../shared/components/spinner'
import { usePageTitle } from '../../../shared/hooks/use-page-title'
import { cn } from '../../../shared/lib/cn'
import { formatScore, formatTime } from '../../../shared/lib/format'
import { downloadDrawing } from '../../game/api/game.api'
import { getRoomResults } from '../../rooms/api/rooms.api'
import { RoomCode } from '../../rooms/components/room-code'
import { isSessionMemberOfRoom, usePlayerSession } from '../../session/session.store'
import { LeaderboardCard } from '../../../shared/components/leaderboard-card'
import { PodiumCard } from '../../../shared/components/podium-card'
import { GalleryCard } from '../../../shared/components/gallery-card'

interface DrawingDetail {
  player: string
  drawing: ResultDrawing
}

export function ResultsPage() {
  const { code } = useParams()
  const roomCode = code?.toUpperCase() ?? ''
  const navigate = useNavigate()
  const session = usePlayerSession()
  const isMember = isSessionMemberOfRoom(session, roomCode)
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null)
  const [detail, setDetail] = useState<DrawingDetail | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const fanfarePlayed = useRef(false)

  useAudioScene('results')
  usePageTitle(`Hasil room ${roomCode} — CoretYuk`)

  const resultsQuery = useQuery({
    queryKey: ['room-results', roomCode],
    queryFn: () => getRoomResults(roomCode),
    enabled: isMember && roomCode.length === 6,
    retry: false,
  })

  useEffect(() => {
    if (resultsQuery.data && !fanfarePlayed.current) {
      fanfarePlayed.current = true
      playSound('win')
    }
  }, [resultsQuery.data])

  const leaderboard = resultsQuery.data?.leaderboard

  const allDrawings = useMemo(
    () =>
      (leaderboard ?? []).flatMap((entry) =>
        (entry.drawings ?? []).map((drawing) => ({ player: entry.nickname, drawing })),
      ),
    [leaderboard],
  )

  const topDrawing = useMemo(() => {
    const sorted = [...allDrawings].sort(
      (first, second) =>
        Number.parseFloat(second.drawing.average_score) -
        Number.parseFloat(first.drawing.average_score),
    )

    return sorted[0]
  }, [allDrawings])

  if (!isMember || roomCode.length !== 6) {
    return <ResultsShell><ResultsLocked roomCode={roomCode} /></ResultsShell>
  }

  if (resultsQuery.isPending) {
    return <LoadingScreen label="Menghitung skor…" />
  }

  if (resultsQuery.error) {
    const status = getApiErrorStatus(resultsQuery.error)

    if (status === 409) {
      return (
        <ResultsShell>
          <EmptyState
            title="Game belum selesai"
            description="Hasil baru muncul setelah semua ronde selesai. Kembali ke room untuk melanjutkan permainan."
            action={
              <Link to={`/rooms/${roomCode}`} className="btn btn-primary">
                Kembali ke room
                <ArrowRight className="size-4" />
              </Link>
            }
            backTo="/"
            backLabel="Ke beranda"
          />
        </ResultsShell>
      )
    }

    return (
      <ResultsShell>
        <EmptyState
          title="Hasil tidak bisa dimuat"
          description={getApiErrorMessage(resultsQuery.error)}
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void resultsQuery.refetch()}
            >
              Coba lagi
            </button>
          }
          backTo="/"
          backLabel="Ke beranda"
        />
      </ResultsShell>
    )
  }

  const results = resultsQuery.data

  if (!results) {
    return <LoadingScreen label="Menghitung skor…" />
  }

  const galleryEntries = results.leaderboard.filter(
    (entry) => (entry.drawings?.length ?? 0) > 0,
  )
  const activeGalleryEntry =
    galleryEntries.find((entry) => entry.nickname === selectedPlayer) ?? galleryEntries[0]

  const winner = results.leaderboard[0]
  const myEntry = results.leaderboard.find((entry) => entry.nickname === session.nickname)
  const myRank = myEntry
    ? results.leaderboard.findIndex((entry) => entry.nickname === myEntry.nickname) + 1
    : null

  async function handleDownload() {
    if (!detail || downloading) {
      return
    }

    setDownloading(true)
    setDownloadError(null)

    try {
      const image = await downloadDrawing(detail.drawing.id)
      const imageUrl = URL.createObjectURL(image)
      const link = document.createElement('a')
      link.href = imageUrl
      link.download = `coretyuk-${roomCode.toLowerCase()}-ronde-${detail.drawing.round_number}.png`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1_000)
    } catch {
      playSound('error')
      setDownloadError('Gambar gagal diunduh. Coba lagi.')
    } finally {
      setDownloading(false)
    }
  }

  function handleRematch() {
    if (!results) {
      return
    }

    navigate('/create', {
      state: {
        rematch: {
          maxPlayers: results.max_players,
          rounds: results.total_rounds,
          drawTime: results.draw_time,
          judgeTime: results.judge_time,
        },
      },
    })
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <DoodleStar className="absolute -right-16 top-24 size-72 text-accent/10" />
        <DoodleSquiggle className="absolute bottom-24 left-0 w-64 text-on-bg/10" />
      </div>

      <div className="relative">
        <SiteHeader />

        <main className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
          <section className="animate-fade-up">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="eyebrow text-accent">
                  Hasil akhir · Room <span className="font-mono">{results.room_code}</span>
                </p>
                <h1 className="mt-3 font-display text-[clamp(2.6rem,6vw,4.6rem)] font-extrabold leading-[0.95] tracking-[-0.055em] text-on-bg">
                  {winner ? (
                    <>
                      Juaranya{' '}
                      <span className="relative inline-block text-accent">
                        {winner.nickname}
                        <DoodleUnderline
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute left-0 top-full h-[0.2em] w-full text-accent/70"
                        />
                      </span>
                      !
                    </>
                  ) : (
                    'Permainan selesai!'
                  )}
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-on-bg-muted sm:text-base">
                  {myRank && myEntry
                    ? `Kamu finis di peringkat #${myRank} dengan ${formatScore(myEntry.total_score)} poin. `
                    : 'Semua ronde sudah selesai. '}
                  Lihat papan skor lengkap dan galeri kenangan dari room ini.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="chip border-on-bg/20 text-on-bg-muted">
                    <Users className="size-3.5" />
                    {results.leaderboard.length} pemain
                  </span>
                  <span className="chip border-on-bg/20 text-on-bg-muted">
                    <RotateCcw className="size-3.5" />
                    {results.total_rounds} ronde
                  </span>
                  <span className="chip border-on-bg/20 text-on-bg-muted">
                    <Sparkles className="size-3.5 text-accent" />
                    {allDrawings.length} gambar
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleRematch}>
                  <RotateCcw className="size-4" />
                  Main lagi
                </button>
                <Link
                  to="/"
                  className="btn btn-ghost btn-lg border border-on-bg/25 text-on-bg hover:bg-on-bg/10"
                >
                  <Home className="size-4" />
                  Beranda
                </Link>
              </div>
            </div>

            {results.leaderboard.length > 0 && (
              <div className="mt-10 grid grid-cols-3 items-end gap-2 sm:gap-4 lg:mt-12">
                {results.leaderboard.slice(0, 3).map((entry, index) => (
                  <PodiumCard
                    key={entry.nickname}
                    entry={entry}
                    rank={index + 1}
                    isMe={entry.nickname === session.nickname}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="mt-6 grid items-start g ap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <LeaderboardCard
              leaderboard={results.leaderboard}
              myNickname={session.nickname}
            />

            <aside className="grid gap-4">
              {topDrawing && (
                <button
                  type="button"
                  className="card group overflow-hidden text-left"
                  onClick={() => setDetail(topDrawing)}
                >
                  <div className="relative bg-canvas">
                    <img
                      src={topDrawing.drawing.image_url}
                      alt={`Gambar ${topDrawing.drawing.theme} oleh ${topDrawing.player}`}
                      className="aspect-16/10 w-full object-cover"
                    />
                    <span className="chip absolute left-3 top-3 border-transparent bg-surface/95 text-ink shadow-sm">
                      <Star className="size-3.5 text-accent" />
                      Nilai tertinggi
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 font-display text-lg font-extrabold text-accent-ink shadow-sm">
                      {formatScore(topDrawing.drawing.average_score)}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="eyebrow">Gambar favorit</p>
                    <p className="mt-1 truncate font-display text-lg font-extrabold text-ink">
                      {topDrawing.drawing.theme}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      oleh {topDrawing.player} · Ronde {topDrawing.drawing.round_number}
                    </p>
                  </div>
                </button>
              )}

              <section className="card p-5 sm:p-6">
                <p className="eyebrow">Ringkasan room</p>
                <div className="mt-3">
                  <RoomCode code={results.room_code} size="md" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <RecapTile label="Pemain" value={String(results.leaderboard.length)} />
                  <RecapTile label="Ronde" value={String(results.total_rounds)} />
                  <RecapTile label="Waktu gambar" value={`${results.draw_time} dtk`} />
                  <RecapTile label="Waktu menilai" value={`${results.judge_time} dtk`} />
                </div>
                {/*<p className="mt-4 text-xs leading-relaxed text-muted">
                  Klik “Main lagi” untuk membuat room baru dengan setelan yang sama. Nickname dan
                  avatarmu otomatis terisi.
                </p>*/}
              </section>
            </aside>
          </section>

          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow text-accent">Galeri kenangan</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-on-bg">
                  Semua coretan, satu tempat.
                </h2>
              </div>
            </div>

            {galleryEntries.length === 0 ? (
              <div className="card mt-4 p-8 text-center">
                <Trophy className="mx-auto size-8 text-accent" />
                <p className="mt-2 font-display text-xl font-extrabold">
                  Belum ada gambar yang tersimpan.
                </p>
                <p className="mt-1 text-sm text-muted">
                  Lain kali, coret sesuatu sebelum timer habis, ya.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
                <div className="card p-3">
                  <p className="px-1 pb-2 text-[0.65rem] font-extrabold uppercase tracking-wider text-muted">
                    Pilih pemain
                  </p>
                  <div className="scrollbar-thin flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                    {galleryEntries.map((entry) => {
                      const active = entry.nickname === activeGalleryEntry?.nickname

                      return (
                        <button
                          key={entry.nickname}
                          type="button"
                          onClick={() => setSelectedPlayer(entry.nickname)}
                          className={cn(
                            'flex shrink-0 items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left transition lg:w-full',
                            active
                              ? 'border-accent bg-accent/10 ring-1 ring-accent'
                              : 'border-transparent hover:bg-surface-2',
                          )}
                        >
                          <Avatar name={entry.nickname} emoji={entry.avatar} profileColor={entry.background_color} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-extrabold text-ink">
                              {entry.nickname}
                            </span>
                            <span className="block text-[0.65rem] font-semibold text-muted">
                              {entry.drawings?.length ?? 0} gambar
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {(activeGalleryEntry?.drawings ?? []).map((drawing) => (
                    <GalleryCard
                      key={`${activeGalleryEntry?.nickname}-${drawing.round_number}-${drawing.image_url}`}
                      drawing={drawing}
                      onOpen={() =>
                        setDetail({
                          player: activeGalleryEntry?.nickname ?? winner?.nickname ?? "Pemain",
                          drawing,
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        </main>
      </div>

      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={detail?.drawing.theme}
        description={
          detail
            ? `Ronde ${detail.drawing.round_number} · oleh ${detail.player}`
            : undefined
        }
        className="max-w-3xl"
      >
        {detail && (
          <div className="scrollbar-thin max-h-[70dvh] space-y-4 overflow-y-auto pr-1">
            <div className="rounded-2xl border border-line bg-canvas p-2">
              <img
                src={detail.drawing.image_url}
                alt={`Gambar ${detail.drawing.theme} oleh ${detail.player}`}
                className="w-full rounded-xl object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-accent/15 text-ink">
                <Star className="size-3.5 text-accent" />
                {formatScore(detail.drawing.average_score)} rata-rata
              </span>
              <span className="chip">
                <MessageCircle className="size-3.5 text-accent" />
                {detail.drawing.comments?.length ?? 0} komentar
              </span>
              <button
                type="button"
                className="btn btn-secondary min-h-11"
                onClick={() => void handleDownload()}
                disabled={downloading}
              >
                <Download className="size-4" aria-hidden="true" />
                {downloading ? 'Menyiapkan PNG…' : 'Unduh PNG'}
              </button>
            </div>
            {downloadError && (
              <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
                {downloadError}
              </p>
            )}

            <div>
              <p className="text-sm font-extrabold text-ink">Komentar penonton</p>
              {detail.drawing.comments && detail.drawing.comments.length > 0 ? (
                <ul className="mt-2 space-y-2.5">
                  {detail.drawing.comments.map((comment) => (
                    <li key={comment.id} className="flex items-start gap-2 ">
                      <Avatar
                        name={comment.player_nickname ?? 'Pemain'}
                        emoji={comment.player_avatar}
                        profileColor={comment.player_background_color}
                        size="xs"
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-[0.7rem] font-extrabold text-ink">
                            {comment.player_nickname ?? 'Pemain'}
                          </p>
                          <span className="shrink-0 text-[0.6rem] font-semibold text-muted">
                            {formatTime(comment.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink">
                          {comment.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 rounded-2xl border border-dashed border-line px-4 py-3 text-xs font-semibold text-muted">
                  Tidak ada komentar untuk gambar ini. Entah disimpan, atau penonton terlalu fokus
                  menilai.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function ResultsShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">{children}</main>
    </div>
  )
}

function ResultsLocked({ roomCode }: { roomCode: string }) {
  return (
    <EmptyState
      title="Hasil ini khusus pemain"
      description={`Room ${roomCode || 'ini'} hanya bisa dibuka oleh pemain yang ikut bermain. Minta host membagikan tangkapan layar, atau mulai room barumu sendiri.`}
      action={
        <Link to="/create" className="btn btn-primary">
          Buat room baru
          <ArrowRight className="size-4" />
        </Link>
      }
      backTo="/"
      backLabel="Ke beranda"
    />
  )
}

function RecapTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-3">
      <p className="text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 font-display text-sm font-extrabold text-ink">{value}</p>
    </div>
  )
}
