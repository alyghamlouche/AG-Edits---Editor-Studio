// ─── Auth & Roles ──────────────────────────────────────────────────────────────
export type UserRole = 'admin' | 'editor'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface UserRoleRow {
  id: string
  user_id: string
  role: UserRole
}

// ─── Chat ──────────────────────────────────────────────────────────────────────
export type ChatFeature =
  | 'chat'
  | 'video_feedback'
  | 'effects_tutor'
  | 'clip_tutorial'
  | 'image_prompt'
  | 'maktub_transcribe'
  | 'maktub_update_captions'

export type MessageRole = 'user' | 'assistant' | 'system'

export interface Conversation {
  id: string
  user_id: string
  feature: ChatFeature
  title: string
  created_at: string
}

export interface Message {
  id: string
  conversation_id: string
  role: MessageRole
  content: string
  images?: string[] | null
  created_at: string
}

export interface ChatMessage {
  role: MessageRole
  content: string
  images?: string[]
}

// ─── Saved Items ───────────────────────────────────────────────────────────────
export type SavedItemType = 'script' | 'prompt' | 'feedback' | 'caption' | 'note'

export interface SavedItem {
  id: string
  user_id: string
  type: SavedItemType
  title: string
  content: string
  tags: string[]
  created_at: string
}

// ─── Activity ─────────────────────────────────────────────────────────────────
export interface ActivityLog {
  id: string
  user_id: string
  action: string
  feature: ChatFeature | string
  metadata: Record<string, unknown>
  created_at: string
}

// ─── Maktub ───────────────────────────────────────────────────────────────────
export type MaktubProjectStatus = 'uploading' | 'processing' | 'ready' | 'error'

export interface MaktubProject {
  id: string
  user_id: string
  title: string
  audio_url: string | null
  duration: number | null
  status: MaktubProjectStatus
  created_at: string
}

export interface Caption {
  id: string
  project_id: string
  start_time: number
  end_time: number
  text_fusha: string
  text_lebanese: string
  text_arabizi: string
  text_english: string
}

export type CaptionLanguage = 'fusha' | 'lebanese' | 'arabizi' | 'english'

export type ExportFormat = 'srt' | 'vtt' | 'txt'

// ─── AI Streaming ─────────────────────────────────────────────────────────────
export interface StreamChunk {
  type: 'delta' | 'done' | 'error'
  content?: string
  error?: string
}

// ─── Video Feedback ───────────────────────────────────────────────────────────
export interface VideoFrame {
  timestamp: number
  dataUrl: string
}

export interface VideoFeedbackRequest {
  frames: VideoFrame[]
  context?: string
}
