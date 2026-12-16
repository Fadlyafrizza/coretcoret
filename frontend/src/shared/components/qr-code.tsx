import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { LoaderCircle } from 'lucide-react'

interface QrCodeProps {
  value: string
  size?: number
  className?: string
}

export function QrCode({ value, size = 240, className }: QrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void QRCode.toDataURL(value, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#20231f',
        light: '#fffdf7',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [value])

  if (!dataUrl) {
    return (
      <div
        className="grid place-items-center rounded-2xl bg-canvas text-ink"
        style={{ width: size, height: size }}
      >
        <LoaderCircle className="size-6 animate-spin" />
      </div>
    )
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code untuk ${value}`}
      width={size}
      height={size}
      className={className}
      style={{ borderRadius: 16, backgroundColor: '#fffdf7' }}
    />
  )
}
