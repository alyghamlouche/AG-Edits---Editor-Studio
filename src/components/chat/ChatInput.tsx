import { useState, useRef, type KeyboardEvent } from 'react'
import { Send, Square, Paperclip, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface Props {
  onSend: (content: string, images?: string[]) => void
  onStop: () => void
  streaming: boolean
  placeholder?: string
}

export function ChatInput({ onSend, onStop, streaming, placeholder }: Props) {
  const [text, setText] = useState('')
  const [images, setImages] = useState<string[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleSend() {
    const trimmed = text.trim()
    if (!trimmed && !images.length) return
    if (streaming) return
    onSend(trimmed, images.length ? images : undefined)
    setText('')
    setImages([])
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  function handleTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setText(e.target.value)
    const ta = textareaRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    const imageFiles = files.filter((f) => f.type.startsWith('image/'))
    const base64s = await Promise.all(
      imageFiles.map(
        (f) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(f)
          }),
      ),
    )
    setImages((prev) => [...prev, ...base64s].slice(0, 4))
    e.target.value = ''
  }

  const canSend = (text.trim().length > 0 || images.length > 0) && !streaming

  return (
    <div
      className="flex-shrink-0 px-5 py-4"
      style={{ borderTop: '1px solid var(--color-border)' }}
    >
      {/* Image previews */}
      {images.length > 0 && (
        <div className="flex gap-2 mb-3 flex-wrap">
          {images.map((src, i) => (
            <div key={i} className="relative group">
              <img
                src={src}
                alt=""
                className="w-16 h-16 rounded-lg object-cover"
                style={{ border: '1px solid var(--color-border)' }}
              />
              <button
                onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'var(--color-error)', color: 'white' }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input row */}
      <div
        className="flex items-end gap-2 rounded-2xl px-4 py-3"
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
        onFocus={() => {}}
      >
        {/* Attach */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex-shrink-0 mb-0.5 transition-opacity hover:opacity-80"
          style={{ color: 'var(--color-fg-muted)' }}
          title="Attach image"
        >
          <Paperclip className="w-4 h-4" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? 'Message Co-Pilot… (Shift+Enter for new line)'}
          rows={1}
          className="flex-1 resize-none bg-transparent text-sm leading-relaxed outline-none"
          style={{
            color: 'var(--color-fg)',
            minHeight: '24px',
            maxHeight: '200px',
          }}
          disabled={streaming}
        />

        {/* Send / Stop */}
        <motion.button
          type="button"
          onClick={streaming ? onStop : handleSend}
          disabled={!streaming && !canSend}
          whileTap={{ scale: 0.9 }}
          className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150"
          style={{
            background: streaming
              ? 'oklch(0.65 0.22 25 / 0.15)'
              : canSend
              ? 'var(--color-accent)'
              : 'var(--color-surface-2)',
            color: streaming
              ? 'var(--color-error)'
              : canSend
              ? 'oklch(0.12 0.01 270)'
              : 'var(--color-muted)',
            cursor: streaming || canSend ? 'pointer' : 'not-allowed',
          }}
          title={streaming ? 'Stop' : 'Send'}
        >
          {streaming ? (
            <Square className="w-3.5 h-3.5" fill="currentColor" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </motion.button>
      </div>

      <p className="text-xs text-center mt-2" style={{ color: 'var(--color-muted)' }}>
        AI can make mistakes. Verify important information.
      </p>
    </div>
  )
}
