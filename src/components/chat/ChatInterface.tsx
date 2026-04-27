import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { streamAIResponse, AI_MODELS, type AIModel } from '@/lib/ai'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { MessageBubble } from './MessageBubble'
import { ChatInput } from './ChatInput'
import { generateId } from '@/lib/utils'
import type { ChatFeature, ChatMessage, Message } from '@/types'
import { Cpu, ChevronDown } from 'lucide-react'

interface Props {
  feature: ChatFeature
  title: string
  systemHint?: string
  placeholder?: string
}

interface UIMessage extends ChatMessage {
  id: string
  isStreaming?: boolean
}

const MODEL_LABELS: Record<AIModel, string> = {
  'google/gemini-2.5-flash': 'Gemini Flash',
  'google/gemini-2.5-pro': 'Gemini Pro',
  'openai/gpt-5': 'GPT-5',
}

export function ChatInterface({ feature, title, systemHint, placeholder }: Props) {
  const { user } = useAuth()
  const [messages, setMessages] = useState<UIMessage[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const [model, setModel] = useState<AIModel>(AI_MODELS.default)
  const [showModelMenu, setShowModelMenu] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  async function ensureConversation(): Promise<string> {
    if (conversationId) return conversationId
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user!.id,
        feature,
        title: `${title} — ${new Date().toLocaleDateString()}`,
      })
      .select('id')
      .single()
    if (error) throw error
    setConversationId(data.id)
    return data.id
  }

  async function persistMessage(
    convId: string,
    role: 'user' | 'assistant',
    content: string,
    images?: string[],
  ) {
    const supabase = getSupabase()
    await supabase.from('messages').insert({
      conversation_id: convId,
      role,
      content,
      images: images ?? null,
    })
  }

  async function sendMessage(content: string, images?: string[]) {
    if (!content.trim() && !images?.length) return
    if (streaming) return

    const userMsg: UIMessage = {
      id: generateId(),
      role: 'user',
      content,
      images,
    }
    const assistantId = generateId()
    const assistantMsg: UIMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setStreaming(true)

    let fullContent = ''
    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const convId = await ensureConversation()
      await persistMessage(convId, 'user', content, images)

      const history: ChatMessage[] = messages
        .filter((m) => !m.isStreaming)
        .map((m) => ({ role: m.role, content: m.content, images: m.images }))
      history.push({ role: 'user', content, images })

      await streamAIResponse({
        feature,
        messages: history,
        model,
        images,
        signal: ctrl.signal,
        onDelta(text) {
          fullContent += text
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: fullContent } : m,
            ),
          )
        },
        onDone() {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false } : m,
            ),
          )
          persistMessage(convId, 'assistant', fullContent).catch(console.error)
          setStreaming(false)
        },
        onError(err) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Error: ${err}`, isStreaming: false }
                : m,
            ),
          )
          setStreaming(false)
        },
      })
    } catch (err) {
      console.error(err)
      setStreaming(false)
    }
  }

  function stopStreaming() {
    abortRef.current?.abort()
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)),
    )
    setStreaming(false)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Model selector bar */}
      <div
        className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--color-fg-muted)' }} />
        <span className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
          Model:
        </span>
        <div className="relative">
          <button
            onClick={() => setShowModelMenu((v) => !v)}
            className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors"
            style={{
              background: 'var(--color-accent-subtle)',
              color: 'var(--color-accent)',
              border: '1px solid var(--color-accent-glow)',
            }}
          >
            {MODEL_LABELS[model]}
            <ChevronDown className="w-3 h-3" />
          </button>
          <AnimatePresence>
            {showModelMenu && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute top-full left-0 mt-1 rounded-xl overflow-hidden z-50"
                style={{
                  background: 'var(--color-surface-2)',
                  border: '1px solid var(--color-border)',
                  boxShadow: 'var(--shadow-card)',
                  minWidth: '160px',
                }}
              >
                {(Object.entries(AI_MODELS) as [string, AIModel][]).map(([key, value]) => (
                  <button
                    key={key}
                    onClick={() => {
                      setModel(value)
                      setShowModelMenu(false)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors"
                    style={{
                      color: value === model ? 'var(--color-accent)' : 'var(--color-fg)',
                      background: value === model ? 'var(--color-accent-subtle)' : 'transparent',
                    }}
                  >
                    {MODEL_LABELS[value]}
                    {value === model && <span className="ml-auto">✓</span>}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {systemHint && (
          <span className="text-xs ml-2 opacity-60 truncate" style={{ color: 'var(--color-fg-muted)' }}>
            {systemHint}
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center max-w-xs">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
                style={{ background: 'var(--color-accent-subtle)', border: '1px solid var(--color-accent-glow)' }}
              >
                <Cpu className="w-6 h-6" style={{ color: 'var(--color-accent)' }} />
              </div>
              <p className="font-semibold font-display text-sm mb-1" style={{ color: 'var(--color-fg)' }}>
                {title}
              </p>
              <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
                {systemHint ?? 'Your AI co-pilot for video editing. Ask anything.'}
              </p>
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} isStreaming={msg.isStreaming} />
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput
        onSend={sendMessage}
        onStop={stopStreaming}
        streaming={streaming}
        placeholder={placeholder}
      />
    </div>
  )
}
