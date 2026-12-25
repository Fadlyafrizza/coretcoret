import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage, getApiErrorStatus } from '../../shared/api/http'
import { SiteHeader } from '../../shared/components/site-header'
import { usePageTitle } from '../../shared/hooks/use-page-title'
import { usePlayerSession } from '../session/session.store'
import {
  deleteAccountAvatar,
  getAccount,
  getAccountHistory,
  getAccountStats,
  linkActiveGuest,
  loginAccount,
  logoutAccount,
  registerAccount,
  requestPasswordReset,
  requestVerificationEmail,
  resetPassword,
  updateAccountProfile,
  updatePassword,
  uploadAccountAvatar,
} from './account.api'
import type { AccountHistoryEntry, AccountStats, AccountUser } from './account.api'
import { ArrowBigUpDashIcon } from 'lucide-react'

type AuthView = 'login' | 'register' | 'forgot' | 'reset'

function cropAvatar(file: File): Promise<File> {
  return createImageBitmap(file).then((image) => {
    const edge = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const context = canvas.getContext('2d')

    if (!context) {
      image.close()
      throw new Error('Gambar tidak dapat diproses di browser ini.')
    }

    context.drawImage(
      image,
      (image.width - edge) / 2,
      (image.height - edge) / 2,
      edge,
      edge,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    image.close()

    return new Promise<File>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Gambar gagal diproses.'))
          return
        }
        resolve(new File([blob], 'avatar.webp', { type: 'image/webp' }))
      }, 'image/webp', 0.88)
    })
  })
}

export function AccountPage() {
  usePageTitle('Akun | CoretYuk')

  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const resetToken = params.get('token') ?? ''
  const resetEmail = params.get('email') ?? ''
  const isResetPath = location.pathname === '/reset-password'
  const [view, setView] = useState<AuthView>(isResetPath ? 'reset' : 'login')
  const [user, setUser] = useState<AccountUser | null>(null)
  const [stats, setStats] = useState<AccountStats | null>(null)
  const [history, setHistory] = useState<AccountHistoryEntry[]>([])
  const [loading, setLoading] = useState(!isResetPath)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(params.has('verified') ? 'Email berhasil diverifikasi. Fitur akun sudah terbuka.' : '')
  const [remember, setRemember] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [guestLinked, setGuestLinked] = useState(false)
  const [form, setForm] = useState({ name: '', email: resetEmail, password: '', password_confirmation: '' })
  const session = usePlayerSession()

  useEffect(() => {
    if (isResetPath) return

    let alive = true
    getAccount()
      .then((account) => {
        if (alive) {
          setUser(account)
          setProfileName(account.name)
        }
      })
      .catch((reason: unknown) => {
        if (alive && getApiErrorStatus(reason) !== 401) setError(getApiErrorMessage(reason))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [isResetPath])

  useEffect(() => {
    if (!user?.email_verified) return

    let alive = true
    Promise.all([getAccountStats(), getAccountHistory()])
      .then(([accountStats, accountHistory]) => {
        if (alive) {
          setStats(accountStats)
          setHistory(accountHistory)
        }
      })
      .catch((reason: unknown) => {
        if (alive) setError(getApiErrorMessage(reason))
      })

    return () => {
      alive = false
    }
  }, [user?.email_verified])

  function updateForm(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function changeView(nextView: AuthView) {
    setError('')
    setNotice('')
    setView(nextView)
    if (nextView === 'reset') navigate(`/reset-password${location.search}`, { replace: true })
    else navigate('/account', { replace: true })
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (view === 'login') {
        const result = await loginAccount({ email: form.email, password: form.password, remember })
        const account = result.user
        setUser(account)
        setProfileName(account.name)
        setGuestLinked(result.guest_player_linked)
        setNotice(account.email_verified ? 'Kamu berhasil masuk.' : 'Akun perlu diverifikasi sebelum fitur akun digunakan.')
      } else if (view === 'register') {
        const account = await registerAccount({
          name: form.name,
          email: form.email,
          password: form.password,
          password_confirmation: form.password_confirmation,
        })
        setUser(account)
        setProfileName(account.name)
        setNotice('Akun dibuat. Buka email untuk memverifikasi akun sebelum memakai fitur akun.')
      } else if (view === 'forgot') {
        await requestPasswordReset(form.email)
        setNotice('Jika email terdaftar, tautan pengaturan ulang kata sandi akan dikirim.')
      } else {
        if (!resetToken) throw new Error('Tautan pengaturan ulang tidak lengkap.')
        await resetPassword({
          email: form.email,
          token: resetToken,
          password: form.password,
          password_confirmation: form.password_confirmation,
        })
        setView('login')
        navigate('/account', { replace: true })
        setNotice('Kata sandi diperbarui. Silakan masuk dengan kata sandi baru.')
      }
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setBusy(true)
    setError('')
    try {
      await logoutAccount()
      setUser(null)
      setStats(null)
      setHistory([])
      setNotice('Kamu sudah keluar dari akun.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const account = await updateAccountProfile(profileName)
      setUser(account)
      setNotice('Nama akun diperbarui.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleAvatarChange(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Pilih gambar berukuran maksimal 8 MB sebelum diproses.')
      const croppedFile = await cropAvatar(file)
      if (croppedFile.size > 2 * 1024 * 1024) throw new Error('Hasil crop lebih dari 2 MB. Pilih gambar yang lebih kecil.')
      setUser(await uploadAccountAvatar(croppedFile))
      setNotice('Foto profil diperbarui.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleAvatarDelete() {
    setBusy(true)
    setError('')
    try {
      await deleteAccountAvatar()
      setUser((current) => current ? { ...current, avatar_url: null } : current)
      setNotice('Foto profil dihapus.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleVerificationResend() {
    setBusy(true)
    setError('')
    try {
      await requestVerificationEmail()
      setNotice('Email verifikasi dikirim. Periksa inbox dan folder spam.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handleLinkGuest() {
    setBusy(true)
    setError('')
    try {
      await linkActiveGuest()
      setGuestLinked(true)
      setNotice('Sesi pemain aktif ditautkan ke akun ini.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function handlePasswordSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await updatePassword({
        current_password: String(formData.get('current_password') ?? ''),
        password: String(formData.get('new_password') ?? ''),
        password_confirmation: String(formData.get('password_confirmation') ?? ''),
      })
      event.currentTarget.reset()
      setNotice('Kata sandi berhasil diperbarui.')
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh bg-bg">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-5 pb-16 pt-5 sm:px-8">
        <div className="mb-7 max-w-2xl">
          <p className="eyebrow">Profil pemain</p>
          <div className='flex items-end justify-between'>
            <h1 className="mt-2 font-display text-5xl font-extrabold leading-tight text-on-bg">Akun CoretYuk</h1>
            <div className="flex items-center group mr-12">
              <ArrowBigUpDashIcon className="mr-1 -rotate-90 group-hover:text-on-bg text-on-bg-muted transition-colors" />
              <Link
                to="/"
                className="hidden text-lg font-semibold text-on-bg-muted transition hover:text-on-bg sm:inline"
              >
                Beranda
              </Link>
            </div>
          </div>
        </div>

        {notice && <p role="status" className="mb-4 rounded-xl border border-success/40 bg-surface px-4 py-3 text-sm font-semibold text-ink">{notice}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-danger/40 bg-surface px-4 py-3 text-sm font-semibold text-danger">{error}</p>}

        {loading ? (
          <section className="card p-6" aria-live="polite"><p className="text-sm font-semibold text-ink">Memuat akun...</p></section>
        ) : user ? (
          <div className="space-y-5">
            {!user.email_verified ? (
              <section className="card max-w-2xl p-6 sm:p-8">
                <h2 className="font-display text-3xl font-bold text-ink">Verifikasi email</h2>
                <p className="mt-2 text-sm leading-6 text-muted">Kami mengirim tautan verifikasi ke <strong className="text-ink">{user.email}</strong>. Statistik dan pengaturan akun baru tersedia setelah verifikasi.</p>
                <button type="button" className="btn btn-primary mt-5 min-h-11" onClick={handleVerificationResend} disabled={busy}>Kirim ulang email verifikasi</button>
                <button type="button" className="btn btn-secondary ml-2 mt-5 min-h-11" onClick={async () => { setBusy(true); setError(''); try { const account = await getAccount(); setUser(account); setNotice(account.email_verified ? 'Email berhasil diverifikasi.' : 'Email belum terverifikasi. Periksa inbox atau folder spam.') } catch (reason) { setError(getApiErrorMessage(reason)) } finally { setBusy(false) } }} disabled={busy}>Saya sudah verifikasi</button>
                <button type="button" className="btn btn-secondary ml-2 mt-5 min-h-11" onClick={handleLogout} disabled={busy}>Keluar</button>
              </section>
            ) : (
              <>
                <section className="card p-5 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-5">
                    <div className="flex min-w-0 items-center gap-4">
                      {user.avatar_url ? <img src={user.avatar_url} alt={`Foto profil ${user.name}`} width="80" height="80" className="size-20 rounded-full border border-line object-cover" /> : <span aria-hidden="true" className="grid size-20 shrink-0 place-items-center rounded-full border border-line bg-accent text-2xl font-extrabold text-accent-ink">{user.name.slice(0, 1).toUpperCase()}</span>}
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-3xl font-bold text-ink">{user.name}</h2>
                        <p className="break-all text-sm text-muted">{user.email}</p>
                      </div>
                    </div>
                    <button type="button" className="btn btn-secondary min-h-11" onClick={handleLogout} disabled={busy}>Keluar</button>
                  </div>

                  <div className="mt-6 grid gap-6 border-t border-line pt-5 md:grid-cols-[1fr_1fr]">
                    <form onSubmit={handleProfileSave} className="space-y-3">
                      <h3 className="font-display text-2xl font-bold text-ink">Profil</h3>
                      <label htmlFor="account-name" className="block text-sm font-bold text-ink">Nama akun</label>
                      <input id="account-name" className="field min-h-11" maxLength={100} value={profileName} onChange={(event) => setProfileName(event.target.value)} required />
                      <button type="submit" className="btn btn-primary min-h-11" disabled={busy}>Simpan nama</button>
                    </form>
                    <div className="space-y-3">
                      <h3 className="font-display text-2xl font-bold text-ink">Foto profil</h3>
                      <p className="text-sm leading-5 text-muted">JPG, PNG, atau WebP. Foto dipotong persegi di perangkatmu dan dikirim maksimal 2 MB.</p>
                      <label htmlFor="account-avatar" className="btn btn-secondary min-h-11">Pilih foto</label>
                      <input id="account-avatar" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { void handleAvatarChange(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
                      {user.avatar_url && <button type="button" className="btn btn-secondary min-h-11" onClick={handleAvatarDelete} disabled={busy}>Hapus foto</button>}
                    </div>
                  </div>

                  {session.playerToken && !guestLinked && <div className="mt-6 border-t border-line pt-5">
                    <h3 className="font-display text-2xl font-bold text-ink">Sesi guest yang sedang aktif</h3>
                    <p className="mt-1 text-sm text-muted">Tautkan pemain dari room aktif ke akun ini. Sesi guest lama tidak digabungkan.</p>
                    <button type="button" className="btn btn-secondary mt-3 min-h-11" onClick={handleLinkGuest} disabled={busy}>Tautkan sesi aktif</button>
                  </div>}
                  {guestLinked && <p className="mt-5 text-sm font-semibold text-success">Sesi pemain aktif sudah ditautkan.</p>}
                </section>

                <section className="card p-5 sm:p-7">
                  <h2 className="font-display text-3xl font-bold text-ink">Ringkasan permainan</h2>
                  {stats ? <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                      ['Room dibuat', stats.rooms_created],
                      ['Game selesai', stats.games_played],
                      ['Juara', stats.games_won],
                      ['Skor terkumpul', stats.total_score],
                      ['Gambar dikirim', stats.drawings_submitted],
                    ].map(([label, value]) => <div key={label} className="rounded-xl border border-line bg-surface-2 p-3"><dt className="text-xs font-semibold text-muted">{label}</dt><dd className="mt-1 font-display text-3xl font-bold text-ink">{value}</dd></div>)}
                  </dl> : <p className="mt-3 text-sm text-muted">Memuat ringkasan permainan...</p>}
                </section>

                <section className="card p-5 sm:p-7">
                  <h2 className="font-display text-3xl font-bold text-ink">Riwayat game</h2>
                  {history.length ? <div className="mt-4 divide-y divide-line">{history.map((game) => <div key={game.room_code} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div><p className="font-bold text-ink">Room {game.room_code} · posisi {game.place}</p><p className="mt-1 text-muted">{game.played_at ? new Date(game.played_at).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : 'Waktu tidak tersedia'} · {game.rounds_played} ronde</p></div>
                    <p className="font-display text-2xl font-bold text-ink">{game.score.toFixed(2)} poin</p>
                  </div>)}</div> : <p className="mt-3 text-sm text-muted">Belum ada game selesai yang tertaut ke akun ini.</p>}
                </section>

                <PasswordChangeForm busy={busy} onSubmit={handlePasswordSave} />
              </>
            )}
          </div>
        ) : (
          <section className="card max-w-xl p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap gap-2" aria-label="Jenis akun">
              <button type="button" className={`btn min-h-11 ${view === 'login' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => changeView('login')}>Masuk</button>
              <button type="button" className={`btn min-h-11 ${view === 'register' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => changeView('register')}>Daftar</button>
            </div>
            <h2 className="font-display text-3xl font-bold text-ink">{view === 'register' ? 'Buat akun' : view === 'forgot' ? 'Lupa kata sandi' : view === 'reset' ? 'Atur ulang kata sandi' : 'Masuk ke akun'}</h2>
            <form className="mt-5 space-y-4" onSubmit={handleAuthSubmit}>
              {view === 'register' && <Field id="register-name" label="Nama akun" value={form.name} onChange={(value) => updateForm('name', value)} maxLength={100} />}
              <Field id="account-email" label="Email" type="email" value={form.email} onChange={(value) => updateForm('email', value)} autoComplete="email" />
              {(view === 'login' || view === 'register' || view === 'reset') && <Field id="account-password" label={view === 'reset' ? 'Kata sandi baru' : 'Kata sandi'} type="password" value={form.password} onChange={(value) => updateForm('password', value)} autoComplete={view === 'login' ? 'current-password' : 'new-password'} minLength={8} />}
              {(view === 'register' || view === 'reset') && <Field id="account-password-confirmation" label="Ulangi kata sandi" type="password" value={form.password_confirmation} onChange={(value) => updateForm('password_confirmation', value)} autoComplete="new-password" minLength={8} />}
              {view === 'login' && <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-ink"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-4 accent-accent" />Ingat saya di perangkat ini selama maksimal 30 hari</label>}
              {view === 'login' && <p className="text-xs leading-5 text-muted">Tidak aktif secara default. Jangan pilih di perangkat bersama.</p>}
              {view === 'reset' && !resetToken && <div><p className="text-sm font-semibold text-danger">Tautan reset tidak lengkap. Minta tautan baru.</p><button type="button" className="mt-2 min-h-11 text-sm font-bold text-ink underline underline-offset-4" onClick={() => changeView('forgot')}>Minta tautan reset baru</button></div>}
              <button type="submit" className="btn btn-primary min-h-12 w-full" disabled={busy || (view === 'reset' && !resetToken)}>{busy ? 'Memproses...' : view === 'register' ? 'Buat akun' : view === 'forgot' ? 'Kirim tautan reset' : view === 'reset' ? 'Simpan kata sandi baru' : 'Masuk'}</button>
            </form>
            {view === 'login' && <button type="button" className="mt-4 min-h-11 text-sm font-bold text-ink underline underline-offset-4" onClick={() => changeView('forgot')}>Lupa kata sandi?</button>}
            {view === 'forgot' && <button type="button" className="mt-4 min-h-11 text-sm font-bold text-ink underline underline-offset-4" onClick={() => changeView('login')}>Kembali ke masuk</button>}
            <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Tetap ingin bermain tanpa akun? <Link to="/create" className="font-bold text-ink underline underline-offset-4">Buat room sebagai guest</Link></p>
          </section>
        )}
      </main>
    </div>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  maxLength,
  minLength,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  autoComplete?: string
  maxLength?: number
  minLength?: number
}) {
  return <div><label htmlFor={id} className="mb-1.5 block text-sm font-bold text-ink">{label}</label><input id={id} className="field min-h-11" type={type} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} maxLength={maxLength} minLength={minLength} required /></div>
}

function PasswordChangeForm({ busy, onSubmit }: { busy: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <section className="card p-5 sm:p-7">
    <h2 className="font-display text-3xl font-bold text-ink">Ubah kata sandi</h2>
    <form className="mt-4 grid gap-4 md:grid-cols-3" onSubmit={onSubmit}>
      <div><label htmlFor="current-password" className="mb-1.5 block text-sm font-bold text-ink">Kata sandi saat ini</label><input id="current-password" name="current_password" className="field min-h-11" type="password" autoComplete="current-password" required /></div>
      <div><label htmlFor="new-password" className="mb-1.5 block text-sm font-bold text-ink">Kata sandi baru</label><input id="new-password" name="new_password" className="field min-h-11" type="password" autoComplete="new-password" minLength={8} required /></div>
      <div><label htmlFor="password-confirmation" className="mb-1.5 block text-sm font-bold text-ink">Ulangi kata sandi baru</label><input id="password-confirmation" name="password_confirmation" className="field min-h-11" type="password" autoComplete="new-password" minLength={8} required /></div>
      <div className="md:col-span-3"><button type="submit" className="btn btn-secondary min-h-11" disabled={busy}>Perbarui kata sandi</button></div>
    </form>
  </section>
}
