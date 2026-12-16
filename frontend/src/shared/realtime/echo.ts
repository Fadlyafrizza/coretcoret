import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { env } from '../config/env'

let echoClient: Echo<'reverb'> | null = null

export function getEchoClient(): Echo<'reverb'> {
  if (!env.VITE_REVERB_APP_KEY) {
    throw new Error('VITE_REVERB_APP_KEY belum dikonfigurasi.')
  }

  if (echoClient === null) {
    window.Pusher = Pusher
    echoClient = new Echo({
      broadcaster: 'reverb',
      key: env.VITE_REVERB_APP_KEY,
      wsHost: env.VITE_REVERB_HOST,
      wsPort: env.VITE_REVERB_PORT,
      wssPort: env.VITE_REVERB_PORT,
      forceTLS: env.VITE_REVERB_SCHEME === 'https',
      enabledTransports: ['ws', 'wss'],
    })
  }

  return echoClient
}

export function disconnectEchoClient(): void {
  echoClient?.disconnect()
  echoClient = null
}
