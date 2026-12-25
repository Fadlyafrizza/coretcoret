import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Copy,
  DoorOpen,
  Link2,
  LogOut,
  PencilLine,
  Play,
  QrCode as QrCodeIcon,
  Repeat2,
  Sparkles,
  Star,
  Users,
  Video,
} from 'lucide-react'
import { SiteHeader } from '../../../shared/components/site-header'
import { DoodleSquiggle, DoodleStar } from '../../../shared/components/doodles'
import { ErrorNotice } from '../../../shared/components/error-notice'
import { Modal } from '../../../shared/components/modal'
import { QrCode } from '../../../shared/components/qr-code'
import type { Room } from '../../../shared/api/types'
import { getApiErrorMessage } from '../../../shared/api/http'
import { cn } from '../../../shared/lib/cn'
import { usePageTitle } from '../../../shared/hooks/use-page-title'
import { leaveRoom, startRoom, updateRoomSettings } from '../api/rooms.api'
import { forgetPlayerRoom } from '../../session/session.service'
import { RoomCode } from './room-code'
import { PlayerBackgroundPicker } from '../../../shared/components/player-background-picker'
import { updatePlayerProfile } from '../api/rooms.api'
import { usePlayerSession } from '../../session/session.store'
import { playSound } from '../../../shared/audio/audio.service'
import { PlayerCard } from './player-card'
import { StatTile } from './stat-tile'

interface LobbyPanelProps {
  room: Room
  playerId: number
}

export function LobbyPanel({ room, playerId }: LobbyPanelProps) {
  usePageTitle(`Lobby ${room.code} — CoretYuk`)

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const players = room.players ?? []
  const me = players.find((player) => player.id === playerId)
  const setSessionBackgroundColor = usePlayerSession((state) => state.setBackgroundColor)
  const isHost = Boolean(me?.is_host)
  const connectedPlayers = players.filter((player) => player.is_connected)
  const canStart = isHost && connectedPlayers.length >= 2
  const [copied, setCopied] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current)
      }
    }
  }, [])

  const shareUrl = `${window.location.origin}/rooms/${room.code}`

  const startMutation = useMutation({
    mutationFn: () => startRoom(room.code),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['room', room.code] })
      navigate(`/rooms/${room.code}/game`)
    },
    onError: () => playSound('error'),
  })

  const profileMutation = useMutation({
    mutationFn: (backgroundColor: string) => updatePlayerProfile(room.code, backgroundColor),
    onSuccess: (updatedRoom, backgroundColor) => {
      queryClient.setQueryData(['room', room.code], updatedRoom)
      setSessionBackgroundColor(backgroundColor)
    },
    onError: () => playSound('error'),
  })

  const settingsMutation = useMutation({
    mutationFn: (allow: boolean) => updateRoomSettings(room.code, allow),
    onSuccess: (updatedRoom) => {
      queryClient.setQueryData(['room', room.code], updatedRoom)
    },
    onError: () => playSound('error'),
  })

  const leaveMutation = useMutation({
    mutationFn: () => leaveRoom(room.code),
    onSuccess: () => {
      forgetPlayerRoom()
      navigate('/')
    },
    onError: () => playSound('error'),
  })

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)

      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current)
      }

      copyTimer.current = window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const openSlots = Math.min(Math.max(0, room.max_players - players.length), 3)
  const hiddenSlots = Math.max(0, room.max_players - players.length - openSlots)

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <DoodleStar className="absolute -right-12 top-32 size-64 text-accent/10" />
        <DoodleSquiggle className="absolute bottom-20 left-1/4 w-52 text-on-bg/10" />
      </div>

      <div className="relative">
        <SiteHeader
          right={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setLeaveOpen(true)}
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          }
        />

        <main className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-accent">Room menunggu</p>
              <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tighter text-on-bg sm:text-5xl">
                Ajak temanmu,
                <br />
                lalu mulai.
              </h1>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-on-bg/20 bg-on-bg/5 px-4 py-2 text-sm font-bold text-on-bg">
              <span className="size-2 animate-pulse-soft rounded-full bg-success" />
              {connectedPlayers.length}/{room.max_players} pemain terhubung
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <section className="card relative overflow-hidden p-6 sm:p-8">
              <span className="tape -top-2 left-10 -rotate-6" />
              <p className="eyebrow">Kode room</p>
              <div className="mt-3">
                <RoomCode code={room.code} size="lg" />
              </div>

              <div className="mt-6 rounded-2xl border border-line bg-surface-2 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-wider text-muted">
                  <Link2 className="size-3.5" />
                  Link undangan
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-surface px-3 py-3 text-xs font-semibold text-ink">
                    {shareUrl}
                  </code>
                  <button
                    type="button"
                    className={cn('btn btn-sm shrink-0', copied ? 'btn-primary' : 'btn-secondary')}
                    onClick={() => void copyShareLink()}
                  >
                    <Copy className="size-3.5" />
                    {copied ? 'Tersalin!' : 'Salin link'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary mt-4 w-full"
                onClick={() => setQrOpen(true)}
              >
                <QrCodeIcon className="size-4" />
                Tampilkan QR code
              </button>

              <div className="mt-6 grid grid-cols-2 gap-2">
                <StatTile
                  icon={<Users className="size-4" />}
                  label="Pemain"
                  value={`${room.max_players} maks.`}
                />
                <StatTile
                  icon={<Repeat2 className="size-4" />}
                  label="Ronde"
                  value={String(room.total_rounds)}
                />
                <StatTile
                  icon={<PencilLine className="size-4" />}
                  label="Menggambar"
                  value={`${room.draw_time} dtk`}
                />
                <StatTile
                  icon={<Star className="size-4" />}
                  label="Menilai"
                  value={`${room.judge_time} dtk`}
                />
              </div>
            </section>

            <section className="card flex flex-col p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Pemain</p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight">
                    Kursi yang terisi
                  </h2>
                </div>
                <span className="chip">
                  <Users className="size-3.5" />
                  {players.length}/{room.max_players}
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-4">
                <p className="mb-3 text-sm font-bold text-ink">Warna kartu profilmu</p>
                <PlayerBackgroundPicker
                  value={me?.background_color ?? '#F4D35E'}
                  onChange={(color) => profileMutation.mutate(color)}
                  disabled={profileMutation.isPending}
                />
                {profileMutation.error && (
                  <p role="alert" className="mt-2 text-xs font-semibold text-danger">
                    Warna belum tersimpan. Coba pilih lagi.
                  </p>
                )}
              </div>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {players.map((player) => (
                  <PlayerCard key={player.id} player={player} isMe={player.id === playerId} />
                ))}
                {Array.from({ length: openSlots }).map((_, index) => (
                  <div
                    key={`empty-${index}`}
                    className="flex min-h-17 items-center gap-3 rounded-2xl border border-dashed border-line px-3 text-sm font-semibold text-muted"
                  >
                    <span className="grid size-9 place-items-center rounded-full border border-dashed border-line">
                      +
                    </span>
                    Menunggu teman…
                  </div>
                ))}
              </div>

              {hiddenSlots > 0 && (
                <p className="mt-3 text-xs font-medium text-muted">
                  +{hiddenSlots} kursi kosong lainnya
                </p>
              )}

              <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      <Video className="size-4 shrink-0 text-accent" />
                      Kamera & mic saat menggambar
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {room.allow_call_during_drawing
                        ? 'Diizinkan: kamera & mic tetap bisa dipakai saat fase menggambar.'
                        : 'Dibatasi: kamera & mic otomatis mati saat menggambar, lalu aktif lagi saat menilai.'}
                    </p>
                  </div>
                  {isHost ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={room.allow_call_during_drawing}
                      aria-label="Izinkan kamera & mic saat fase menggambar"
                      className={cn(
                        'relative h-7 w-12 shrink-0 rounded-full border transition-colors',
                        room.allow_call_during_drawing
                          ? 'border-accent bg-accent'
                          : 'border-line bg-surface',
                      )}
                      disabled={settingsMutation.isPending}
                      onClick={() =>
                        settingsMutation.mutate(!room.allow_call_during_drawing)
                      }
                    >
                      <span
                        className={cn(
                          'absolute left-0.5 top-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform',
                          room.allow_call_during_drawing && 'translate-x-5',
                        )}
                      />
                    </button>
                  ) : (
                    <span className="chip shrink-0">
                      {room.allow_call_during_drawing ? 'Diizinkan' : 'Dibatasi'}
                    </span>
                  )}
                </div>
                {settingsMutation.error && (
                  <div className="mt-2">
                    <ErrorNotice message={getApiErrorMessage(settingsMutation.error)} />
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6">
                {isHost ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-lg w-full"
                      onClick={() => startMutation.mutate()}
                      disabled={!canStart || startMutation.isPending}
                    >
                      <Play className="size-4 fill-current" />
                      {startMutation.isPending ? 'Memulai…' : 'Mulai game'}
                    </button>
                    <p className="mt-2 text-center text-xs font-medium text-muted">
                      {connectedPlayers.length < 2
                        ? 'Butuh minimal 2 pemain terhubung untuk mulai.'
                        : 'Game langsung dimulai untuk semua pemain.'}
                    </p>
                  </>
                ) : (
                  <div className="rounded-2xl border border-line bg-surface-2 px-4 py-3 text-center">
                    <p className="flex items-center justify-center gap-2 text-sm font-bold text-ink">
                      <Sparkles className="size-4 text-accent" />
                      Menunggu host memulai
                      <span className="animate-pulse-soft">…</span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Siapkan pensil imajinermu. Ini bakal seru.
                    </p>
                  </div>
                )}

                {(startMutation.error || leaveMutation.error) && (
                  <div className="mt-3">
                    <ErrorNotice
                      message={getApiErrorMessage(startMutation.error ?? leaveMutation.error)}
                    />
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Scan untuk gabung"
        description="Arahkan kamera HP ke QR code ini. Kamu juga bisa menyalin link di bawah."
      >
        <div className="flex justify-center rounded-3xl bg-surface-2 p-4">
          <QrCode value={shareUrl} size={250} />
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-ink">
            {shareUrl}
          </code>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyShareLink()}>
            <Copy className="size-3.5" />
            {copied ? 'Tersalin!' : 'Salin'}
          </button>
        </div>
      </Modal>

      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Keluar dari room?"
        description="Kamu akan keluar dari room ini. Kalau game belum mulai, host bisa tetap menunggu pemain lain."
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={() => setLeaveOpen(false)}>
            Tetap di sini
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => leaveMutation.mutate()}
            disabled={leaveMutation.isPending}
          >
            <DoorOpen className="size-4" />
            {leaveMutation.isPending ? 'Keluar…' : 'Ya, keluar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
