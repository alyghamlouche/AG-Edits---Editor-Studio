import { motion } from 'framer-motion'
import { Bot, User, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import type { ChatMessage } from '@/types'
import { cn } from '@/lib/utils'

interface UIMessage extends ChatMessage {
  id: string
  isStreaming?: boolean
}

interface Props {
  message: UIMessage
  isStreaming?: boolean
}

export function MessageBubble({ message, isStreaming }: Props) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)

  async function copyContent() {
    await navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn('flex gap-3', isUser && 'flex-row-reverse')}
    >
      {/* Avatar */}
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{
          background: isUser ? 'var(--color-surface-2)' : 'var(--color-accent-subtle)',
          border: isUser
            ? '1px solid var(--color-border)'
            : '1px solid var(--color-accent-glow)',
        }}
      >
        {isUser ? (
          <User className="w-3.5 h-3.5" style={{ color: 'var(--color-fg-muted)' }} />
        ) : (
          <Bot className="w-3.5 h-3.5" style={{ color: 'var(--color-accent)' }} />
        )}
      </div>

      {/* Content */}
      <div className={cn('group flex flex-col gap-1', isUser ? 'items-end' : 'items-start', 'max-w-[75%]')}>
        {/* Images */}
        {message.images && message.images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.images.map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`Attachment ${i + 1}`}
                className="rounded-lg max-h-40 object-cover"
                style={{ border: '1px solid var(--color-border)' }}
              />
            ))}
          </div>
        )}

        {/* Text */}
        {message.content && (
          <div
            className={cn(
              'rounded-2xl px-4 py-3 text-sm leading-relaxed',
              isUser ? 'rounded-tr-sm' : 'rounded-tl-sm',
              isStreaming && !isUser && 'streaming-cursor',
            )}
            style={{
              background: isUser ? 'var(--color-surface-2)' : 'var(--color-surface)',
              border: `1px solid ${isUser ? 'var(--color-border)' : 'var(--color-border)'}`,
              color: 'var(--color-fg)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            <FormattedContent content={message.content} />
            {isStreaming && message.content === '' && (
              <span className="inline-block w-2 h-4 rounded-sm animate-pulse" style={{ background: 'var(--color-accent)' }} />
            )}
          </div>
        )}

        {/* Copy button */}
        {!isUser && !isStreaming && message.content && (
          <button
            onClick={copyContent}
            className="opacity-0 group-hover:opacity-100 flex items-center gap-1 text-xs px-2 py-1 rounded transition-all duration-150"
            style={{ color: 'var(--color-fg-muted)' }}
          >
            {copied ? (
              <Check className="w-3 h-3" style={{ color: 'var(--color-accent)' }} />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </motion.div>
  )
}

// Minimal markdown-style formatter (bold, code, line breaks)
function FormattedContent({ content }: { content: string }) {
  if (!content) return null

  // Split by code blocks first
  const parts = content.split(/(```[\s\S]*?```)/g)

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('```')) {
          const lines = part.slice(3, -3).split('\n')
          const lang = lines[0]?.trim() ?? ''
          const code = lines.slice(1).join('\n')
          return (
            <pre
              key={i}
              className="rounded-lg p-3 mt-2 mb-2 overflow-x-auto text-xs font-mono"
              style={{
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-accent)',
              }}
            >
              {lang && (
                <span className="block text-xs mb-2" style={{ color: 'var(--color-muted)' }}>
                  {lang}
                </span>
              )}
              {code}
            </pre>
          )
        }

        // Inline formatting
        const inlineParts = part.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
        return (
          <span key={i}>
            {inlineParts.map((chunk, j) => {
              if (chunk.startsWith('`') && chunk.endsWith('`')) {
                return (
                  <code
                    key={j}
                    className="rounded px-1 py-0.5 text-xs font-mono"
                    style={{ background: 'var(--color-bg)', color: 'var(--color-accent)' }}
                  >
                    {chunk.slice(1, -1)}
                  </code>
                )
              }
              if (chunk.startsWith('**') && chunk.endsWith('**')) {
                return (
                  <strong key={j} style={{ color: 'var(--color-fg)', fontWeight: 600 }}>
                    {chunk.slice(2, -2)}
                  </strong>
                )
              }
              return <span key={j}>{chunk}</span>
            })}
          </span>
        )
      })}
    </>
  )
}
