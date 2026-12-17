export interface ApiEnvelope<T> {
  data: T
}

export type RoomStatus = 'waiting' | 'playing' | 'finished'
export type RoundPhase = 'drawing' | 'judging' | 'finished'

export interface Player {
  id: number
  nickname: string
  avatar: string | null
  total_score: string
  is_host: boolean
  is_connected: boolean
  joined_at: string
}

export interface Theme {
  id: number
  title: string
  category: string | null
}

export interface CurrentDrawing {
  id: number
  image_url: string
  owner_player_id: number
  owner_nickname: string | null
  review_order: number | null
  ratings_count: number
}

export interface RoundState {
  id: number
  round_number: number
  phase: RoundPhase
  theme: Theme | null
  drawing_starts_at: string | null
  drawing_ends_at: string | null
  judging_ends_at: string | null
  drawings_count: number
  current_drawing: CurrentDrawing | null
}

export interface Room {
  id: number
  code: string
  status: RoomStatus
  max_players: number
  total_rounds: number
  draw_time: number
  judge_time: number
  current_round: number
  players?: Player[]
  round?: RoundState | null
}

export interface PlayerSession {
  room: Room
  player: Player
  session_token: string
}

export interface Drawing {
  id: number
  image_url: string
  created_at: string
}

export interface Rating {
  id: number
  drawing_id: number
  score: number
  created_at: string
}

export interface Comment {
  id: number
  body: string
  player_nickname?: string
  player_avatar?: string | null
  created_at: string
}

export interface LiveCommentEvent {
  comment_id: number
  drawing_id: number
  nickname: string
  avatar: string | null
  body: string
  created_at: string
}

export interface ResultDrawing {
  id: number
  round_number: number
  theme: string
  image_url: string
  average_score: string
  comments?: Comment[]
}

export interface LeaderboardEntry {
  nickname: string
  avatar?: string | null
  total_score: string
  drawings?: ResultDrawing[]
}

export interface RoomResults {
  room_code: string
  max_players: number
  total_rounds: number
  draw_time: number
  judge_time: number
  leaderboard: LeaderboardEntry[]
}

export interface ApiErrorResponse {
  message?: string
  errors?: Record<string, string[]>
}
