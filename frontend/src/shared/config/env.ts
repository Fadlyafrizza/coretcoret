import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().default(import.meta.env.DEV ? 'http://localhost:8000/api' : '/api'),
  VITE_REVERB_APP_KEY: z.string().default(''),
  VITE_REVERB_HOST: z.string().default('localhost'),
  VITE_REVERB_PORT: z.coerce.number().int().positive().default(8080),
  VITE_REVERB_SCHEME: z.enum(['http', 'https']).default('http'),
  VITE_SIGNALING_URL: z.string().url().default('http://localhost:4000'),
})

export const env = envSchema.parse(import.meta.env)
