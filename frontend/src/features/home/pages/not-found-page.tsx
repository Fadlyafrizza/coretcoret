import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SiteHeader } from '../../../shared/components/site-header'
import { DoodleStar } from '../../../shared/components/doodles'
import { usePageTitle } from '../../../shared/hooks/use-page-title'

export function NotFoundPage() {
  usePageTitle('Halaman tidak ditemukan — CoretYuk')

  return (
    <div className="min-h-dvh bg-bg">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-20 text-center sm:px-8">
        <DoodleStar className="mb-6 size-24 text-accent" />
        <p className="eyebrow text-accent">404</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-on-bg sm:text-6xl">
          Halaman ini belum digambar.
        </h1>
        <p className="mt-4 max-w-md text-on-bg-muted">
          Mungkin tautannya salah, atau halaman sudah pindah tempat. Kembali ke beranda dulu, yuk.
        </p>
        <Link to="/" className="btn btn-primary btn-lg mt-8">
          Kembali ke beranda
          <ArrowRight className="size-4" />
        </Link>
      </main>
    </div>
  )
}
