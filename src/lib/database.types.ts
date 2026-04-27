// Auto-generate this file by running: supabase gen types typescript --local > src/lib/database.types.ts
// This is a placeholder that satisfies TypeScript.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
        }
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: 'admin' | 'editor'
        }
        Insert: {
          id?: string
          user_id: string
          role: 'admin' | 'editor'
        }
        Update: {
          id?: string
          user_id?: string
          role?: 'admin' | 'editor'
        }
      }
      conversations: {
        Row: {
          id: string
          user_id: string
          feature: string
          title: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          feature: string
          title: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          feature?: string
          title?: string
          created_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          images: string[] | null
          created_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          images?: string[] | null
          created_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          role?: 'user' | 'assistant' | 'system'
          content?: string
          images?: string[] | null
          created_at?: string
        }
      }
      saved_items: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          content: string
          tags: string[]
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          content: string
          tags?: string[]
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          title?: string
          content?: string
          tags?: string[]
          created_at?: string
        }
      }
      activity_log: {
        Row: {
          id: string
          user_id: string
          action: string
          feature: string
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          action: string
          feature: string
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          action?: string
          feature?: string
          metadata?: Json
          created_at?: string
        }
      }
      maktub_projects: {
        Row: {
          id: string
          user_id: string
          title: string
          audio_url: string | null
          duration: number | null
          status: 'uploading' | 'processing' | 'ready' | 'error'
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          audio_url?: string | null
          duration?: number | null
          status?: 'uploading' | 'processing' | 'ready' | 'error'
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          audio_url?: string | null
          duration?: number | null
          status?: 'uploading' | 'processing' | 'ready' | 'error'
          created_at?: string
        }
      }
      maktub_captions: {
        Row: {
          id: string
          project_id: string
          start_time: number
          end_time: number
          text_fusha: string
          text_lebanese: string
          text_arabizi: string
          text_english: string
        }
        Insert: {
          id?: string
          project_id: string
          start_time: number
          end_time: number
          text_fusha: string
          text_lebanese: string
          text_arabizi: string
          text_english: string
        }
        Update: {
          id?: string
          project_id?: string
          start_time?: number
          end_time?: number
          text_fusha?: string
          text_lebanese?: string
          text_arabizi?: string
          text_english?: string
        }
      }
    }
    Functions: {
      has_role: {
        Args: { _user_id: string; _role: string }
        Returns: boolean
      }
    }
  }
}
