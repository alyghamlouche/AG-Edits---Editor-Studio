import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Video, Play, Loader2, AlertTriangle, CheckCircle } from 'lucide-react'
import { extractVideoFrames, formatDuration, formatFileSize } from '@/lib/utils'
import { streamAIResponse, AI_MODELS } from '@/lib/ai'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { generateId } from '@/lib/utils'

interface FeedbackMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  images?: string[]
  isStreaming?: boolean
}

export function VideoFeedback() {
  const [file, setFile] = useState<File | null>(null)
  const [frames, setFrames] = useState<{ timestamp: number; dataUrl: string }[]>([])
  const [extracting, setExtracting] = useState(false)
  const [messages, setMessages] = useState<FeedbackMessage[]>([])
  const [streaming, setStreaming] = useState(false)
  const [context, setContext] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  async function handleFile(f: File) {
    if (!f.type.startsWith('video/')) {
      setError('Please upload a video file (MP4, MOV, WebM, etc.)')
      return
    }
    setError('')
    setFile(f)
    setFrames([])
    setMessages([])
    setExtracting(true)
    try {
      const extracted = await extractVideoFrames(f, 8)
      setFrames(extracted)
    } catch (err) {
      setError('Could not extract frames. Try a different video format.')
    } finally {
      setExtracting(false)
    }
  }

  async function analyzVideo() {
    if (!frames.length || streaming) return
    setStreaming(true)
    setError('')

    const userContent = context.trim()
      ? `Analyze this video edit. Context from editor: ${context}`
      : 'Analyze this video edit scene-by-scene. Provide detailed feedback on pacing, cuts, color, motion, hooks, and retention.'

    const userMsg: FeedbackMessage = {
      id: generateId(),
      role: 'user',
      content: userContent,
      images: frames.map((f) => f.dataUrl),
    }
    const assistantId = generateId()
    const assistantMsg: FeedbackMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    }

    setMessages([userMsg, assistantMsg])

    const ctrl = new AbortController()
    abortRef.current = ctrl
    let fullContent = ''

    await streamAIResponse({
      feature: 'video_feedback',
      messages: [{ role: 'user', content: userContent, images: frames.map((f) => f.dataUrl) }],
      model: AI_MODELS.vision,
      images: frames.map((f) => f.dataUrl),
      signal: ctrl.signal,
      onDelta(text) {
        fullContent += text
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m)),
        )
      },
      onDone() {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m)),
        )
        setStreaming(false)
      },
      onError(err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: `Error: ${err}`, isStreaming: false } : m,
          ),
        )
        setStreaming(false)
        setError(err)
      },
    })
  }

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      {!file && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-200"
          style={{
            borderColor: 'var(--color-border)',
            background: 'var(--color-surface)',
          }}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            e.currentTarget.style.borderColor = 'var(--color-info)'
            e.currentTarget.style.background = 'oklch(0.72 0.18 230 / 0.05)'
          }}
          onDragLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)'
            e.currentTarget.style.background = 'var(--color-surface)'
          }}
          onDrop={(e) => {
            e.preventDefault()
            e.currentTarget.style.borderColor = 'var(--color-border)'
            e.currentTarget.style.background = 'var(--color-surface)'
            const dropped = e.dataTransfer.files[0]
            if (dropped) handleFile(dropped)
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
          />
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'oklch(0.72 0.18 230 / 0.12)' }}
          >
            <Video className="w-7 h-7" style={{ color: 'var(--color-info)' }} />
          </div>
          <p className="font-semibold font-display text-sm mb-1" style={{ color: 'var(--color-fg)' }}>
            Drop your video here
          </p>
          <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
            MP4, MOV, WebM · Frames are extracted client-side
          </p>
          {error && (
            <p className="text-xs mt-3" style={{ color: 'var(--color-error)' }}>
              {error}
            </p>
          )}
        </motion.div>
      )}

      {/* File info + frame extraction */}
      {file && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-5"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'oklch(0.72 0.18 230 / 0.12)' }}
            >
              <Video className="w-5 h-5" style={{ color: 'var(--color-info)' }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--color-fg)' }}>
                {file.name}
              </p>
              <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
                {formatFileSize(file.size)}
              </p>
            </div>
            <button
              onClick={() => {
                setFile(null)
                setFrames([])
                setMessages([])
              }}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{
                color: 'var(--color-fg-muted)',
                background: 'var(--color-surface-2)',
                border: '1px solid var(--color-border)',
              }}
            >
              Change
            </button>
          </div>

          {extracting && (
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-fg-muted)' }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              Extracting frames…
            </div>
          )}

          {frames.length > 0 && !extracting && (
            <>
              <div className="flex items-center gap-2 mb-3 text-xs" style={{ color: 'var(--color-success)' }}>
                <CheckCircle className="w-3.5 h-3.5" />
                {frames.length} frames extracted
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {frames.map((f) => (
                  <div key={f.timestamp} className="flex-shrink-0 relative">
                    <img
                      src={f.dataUrl}
                      alt={`Frame at ${formatDuration(f.timestamp)}`}
                      className="w-24 h-14 rounded-lg object-cover"
                      style={{ border: '1px solid var(--color-border)' }}
                    />
                    <span
                      className="absolute bottom-1 right-1 text-xs px-1 rounded"
                      style={{ background: 'oklch(0 0 0 / 0.6)', color: 'white', fontFamily: 'var(--font-mono)', fontSize: '10px' }}
                    >
                      {formatDuration(f.timestamp)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Context input */}
              <div className="mt-4">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-fg-muted)' }}>
                  Additional context (optional)
                </label>
                <textarea
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="e.g. This is a Reel for a business coach. Focus on hook strength and pacing."
                  rows={2}
                  className="w-full rounded-lg px-3.5 py-2.5 text-sm resize-none"
                  style={{
                    background: 'var(--color-surface-2)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-fg)',
                    outline: 'none',
                  }}
                />
              </div>

              <button
                onClick={analyzVideo}
                disabled={streaming}
                className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold font-display transition-all"
                style={{
                  background: streaming ? 'var(--color-info)' : 'var(--color-info)',
                  opacity: streaming ? 0.7 : 1,
                  color: 'white',
                  cursor: streaming ? 'not-allowed' : 'pointer',
                  boxShadow: streaming ? 'none' : 'oklch(0.72 0.18 230 / 0.3) 0 4px 20px',
                }}
              >
                {streaming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {streaming ? 'Analyzing…' : 'Analyze with Gemini Vision'}
              </button>
            </>
          )}
        </motion.div>
      )}

      {/* Results */}
      <AnimatePresence>
        {messages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} isStreaming={m.isStreaming} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
