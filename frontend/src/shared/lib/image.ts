const canvasBackground = '#fffdf7'
const maxUploadBytes = 980_000

function renderBlob(canvas: HTMLCanvasElement, scale: number): Promise<Blob> {
  const output = document.createElement('canvas')
  output.width = Math.max(1, Math.round(canvas.width * scale))
  output.height = Math.max(1, Math.round(canvas.height * scale))

  const context = output.getContext('2d')

  if (!context) {
    return Promise.reject(new Error('Kanvas tidak dapat diproses.'))
  }

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.fillStyle = canvasBackground
  context.fillRect(0, 0, output.width, output.height)
  context.drawImage(canvas, 0, 0, output.width, output.height)

  return new Promise((resolve, reject) => {
    output.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Gambar gagal dibuat.'))
      }
    }, 'image/png')
  })
}

export async function canvasToUploadFile(canvas: HTMLCanvasElement): Promise<File> {
  let blob = await renderBlob(canvas, 1)

  for (const scale of [0.8, 0.65, 0.5]) {
    if (blob.size <= maxUploadBytes) {
      break
    }

    blob = await renderBlob(canvas, scale)
  }

  if (blob.size > maxUploadBytes) {
    throw new Error('Gambarmu terlalu besar. Coba hapus beberapa coretan.')
  }

  return new File([blob], 'coretan.png', { type: 'image/png' })
}
