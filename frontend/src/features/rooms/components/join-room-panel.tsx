import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Dices, Sparkles } from 'lucide-react'
import { SiteHeader } from '../../../shared/components/site-header'
import { Avatar } from '../../../shared/components/avatar'
import { AvatarPicker } from '../../../shared/components/avatar-picker'
import { PlayerBackgroundPicker } from '../../../shared/components/player-background-picker'
import { playerBackgrounds } from '../../../shared/lib/player-backgrounds'
import { DoodleDots, DoodleStar } from '../../../shared/components/doodles'
import { ErrorNotice } from '../../../shared/components/error-notice'
import { RoomCode } from './room-code'
import { usePageTitle } from '../../../shared/hooks/use-page-title'
import { getApiErrorMessage } from '../../../shared/api/http'
import { randomAvatar, randomNickname } from '../../../shared/lib/avatar'
import { joinRoom } from '../api/rooms.api'
import { rememberPlayerSession } from '../../session/session.service'
import { usePlayerSession } from '../../session/session.store'
import { playSound } from '../../../shared/audio/audio.service'
import { getAccount } from '../../account/account.api'

interface JoinRoomPanelProps {
  code: string
}

export function JoinRoomPanel({ code }: JoinRoomPanelProps) {
  usePageTitle(`Gabung room ${code} — CoretYuk`)

  const queryClient = useQueryClient()
  const session = usePlayerSession()
  const [nickname, setNickname] = useState(session.nickname ?? '')
  const nicknameEdited = useRef(false)
  const [avatar, setAvatar] = useState(session.avatar ?? randomAvatar())
  const backgroundColor = session.backgroundColor
  const setBackgroundColor = usePlayerSession((state) => state.setBackgroundColor)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAccount()
      .then((account) => {
        if (active && !nicknameEdited.current) setNickname(account.name.slice(0, 50))
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [])

  const joinMutation = useMutation({
    mutationFn: () =>
      joinRoom(code, {
        nickname: nickname.trim(),
        avatar,
        background_color: backgroundColor,
      }),
    onSuccess: (playerSession) => {
      rememberPlayerSession(playerSession)
      void queryClient.invalidateQueries({ queryKey: ['room', code] })
    },
    onError: () => playSound('error'),
  })

  const codeIsValid = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(code)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!nickname.trim()) {
      setFormError('Isi nickname dulu, ya.')
      return
    }

    setFormError(null)
    joinMutation.mutate()
  }

  function randomizeProfile() {
    nicknameEdited.current = true
    setNickname(randomNickname())
    setAvatar(randomAvatar())
    setBackgroundColor(playerBackgrounds[Math.floor(Math.random() * playerBackgrounds.length)].value)
    setFormError(null)
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <DoodleStar className="absolute -right-12 top-24 size-64 text-accent/15" />
        <DoodleDots className="absolute -left-6 bottom-16 size-28 text-on-bg/15" />
      </div>

      <div className="relative">
        <SiteHeader />

        <main className="mx-auto flex w-full max-w-6xl flex-col items-center px-5 pb-16 pt-6 sm:px-8">
          <div className="mb-7 text-center">
            <p className="eyebrow text-accent">Kamu diundang</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.05em] text-on-bg sm:text-6xl">
              Gabung ke room
            </h1>
            <div className="mt-5 flex justify-center">
              <RoomCode code={code || '------'} size="lg" />
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="card w-full max-w-2xl animate-fade-up p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted">
                  Nickname akan dilihat player lain.
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={randomizeProfile}>
                <Dices className="size-3.5" />
                Acak profil
              </button>
            </div>

            <label htmlFor="join-nickname" className="mt-6 block text-sm font-bold text-ink">
              Nickname
            </label>
            <input
              id="join-nickname"
              value={nickname}
              onChange={(event) => {
                nicknameEdited.current = true
                setNickname(event.target.value.slice(0, 50))
                setFormError(null)
              }}
              className="field mt-2"
              placeholder="Misalnya: Kucing Ngantuk"
              maxLength={50}
              autoComplete="nickname"
            />

            <p className="mt-5 text-sm font-bold text-ink">Pilih avatar</p>
            <div className="mt-2">
              <AvatarPicker value={avatar} onChange={setAvatar} />
            </div>

            <p className="mt-5 text-sm font-bold text-ink">Warna kartu profil</p>
            <div className="mt-3">
              <PlayerBackgroundPicker value={backgroundColor} onChange={setBackgroundColor} />
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
              <Avatar name={nickname.trim() || 'Kamu'} emoji={avatar} profileColor={backgroundColor} size="lg" />
              <div className="min-w-0">

                <p className="truncate font-display text-lg font-extrabold">
                  {nickname.trim() || 'Nama kamu'}
                </p>
              </div>
              <Sparkles className="ml-auto size-5 shrink-0 text-accent" />
            </div>

            {!codeIsValid && (
              <p className="mt-4 text-sm font-medium text-danger">
                Kode room harus 6 karakter. Periksa lagi tautan undangannya.
              </p>
            )}

            {(formError || joinMutation.error) && (
              <div className="mt-4">
                <ErrorNotice message={formError ?? getApiErrorMessage(joinMutation.error)} />
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="submit"
                className="btn btn-primary btn-lg flex-1"
                disabled={joinMutation.isPending || !codeIsValid}
              >
                {joinMutation.isPending ? 'Gabung…' : 'Gabung room'}
                <ArrowRight className="size-4" />
              </button>
              <Link to="/" className="btn btn-secondary btn-lg">
                <ArrowLeft className="size-4" />
                Beranda
              </Link>
            </div>
          </form>

        </main>
      </div>
    </div>
  )
}
