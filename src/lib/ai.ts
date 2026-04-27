import { getSupabase } from './supabase'
import type { ChatFeature, ChatMessage, StreamChunk } from '@/types'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

// ─── Model constants ───────────────────────────────────────────────────────────
export const AI_MODELS = {
  default: 'google/gemini-2.5-flash',
  vision: 'google/gemini-2.5-pro',
  premium: 'openai/gpt-5',
} as const

export type AIModel = (typeof AI_MODELS)[keyof typeof AI_MODELS]

// ─── Stream AI response ────────────────────────────────────────────────────────
export async function streamAIResponse({
  feature,
  messages,
  model,
  images,
  onDelta,
  onDone,
  onError,
  signal,
}: {
  feature: ChatFeature
  messages: ChatMessage[]
  model?: AIModel
  images?: string[]
  onDelta: (text: string) => void
  onDone: () => void
  onError: (err: string) => void
  signal?: AbortSignal
}): Promise<void> {
  const supabase = getSupabase()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    onError('Not authenticated')
    return
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/ai-assistant`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          feature,
          messages,
          model: model ?? AI_MODELS.default,
          images,
        }),
        signal,
      },
    )

    if (!response.ok) {
      const err = await response.text()
      onError(err || `HTTP ${response.status}`)
      return
    }

    const reader = response.body?.getReader()
    if (!reader) {
      onError('No response stream')
      return
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') {
          onDone()
          return
        }
        try {
          const chunk: StreamChunk = JSON.parse(data)
          if (chunk.type === 'delta' && chunk.content) {
            onDelta(chunk.content)
          } else if (chunk.type === 'error') {
            onError(chunk.error ?? 'Unknown error')
            return
          } else if (chunk.type === 'done') {
            onDone()
            return
          }
        } catch {
          // Non-JSON line, ignore
        }
      }
    }

    onDone()
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    onError((err as Error).message ?? 'Fetch error')
  }
}

// ─── Non-streaming AI call (for Maktub transcription status etc) ───────────────
export async function callAI({
  feature,
  messages,
  model,
  images,
}: {
  feature: ChatFeature
  messages: ChatMessage[]
  model?: AIModel
  images?: string[]
}): Promise<string> {
  const supabase = getSupabase()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) throw new Error('Not authenticated')

  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/ai-assistant`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
        'X-Stream': 'false',
      },
      body: JSON.stringify({
        feature,
        messages,
        model: model ?? AI_MODELS.default,
        images,
        stream: false,
      }),
    },
  )

  if (!response.ok) {
    const err = await response.text()
    throw new Error(err || `HTTP ${response.status}`)
  }

  const json = await response.json()
  return json.content ?? ''
}
