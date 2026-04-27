import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Download, Copy, Check } from 'lucide-react'
import { exportCaptions, downloadText } from '@/lib/utils'
import type { Caption, CaptionLanguage, ExportFormat } from '@/types'

interface Props {
  captions: Caption[]
  projectTitle: string
  onClose: () => void
}

const LANG_OPTIONS: { key: CaptionLanguage; label: string }[] = [
  { key: 'lebanese', label: 'Lebanese' },
  { key: 'fusha', label: 'فصحى (Fusha)' },
  { key: 'arabizi', label: 'Arabizi' },
  { key: 'english', label: 'English' },
]

const FORMAT_OPTIONS: { key: ExportFormat; label: string; desc: string }[] = [
  { key: 'srt', label: 'SRT', desc: 'Standard subtitle format' },
  { key: 'vtt', label: 'VTT', desc: 'Web Video Text Tracks' },
  { key: 'txt', label: 'TXT', desc: 'Plain text, one line per segment' },
]

export function ExportPanel({ captions, projectTitle, onClose }: Props) {
  const [lang, setLang] = useState<CaptionLanguage>('lebanese')
  const [format, setFormat] = useState<ExportFormat>('srt')
  const [copied, setCopied] = useState(false)

  const preview = exportCaptions(captions, lang, format)

  function handleDownload() {
    const ext = format
    const filename = `${projectTitle.replace(/[^a-z0-9]/gi, '_')}_${lang}.${ext}`
    downloadText(preview, filename)
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(preview)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'oklch(0 0 0 / 0.6)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        className="w-full max-w-xl rounded-2xl overflow-hidden"
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <h3 className="font-semibold font-display text-sm" style={{ color: 'var(--color-fg)' }}>
            Export Captions
          </h3>
          <button onClick={onClose} style={{ color: 'var(--color-fg-muted)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Language */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--color-fg-muted)' }}>
              Language
            </label>
            <div className="grid grid-cols-4 gap-2">
              {LANG_OPTIONS.map((l) => (
                <button
                  key={l.key}
                  onClick={() => setLang(l.key)}
                  className="py-2 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: lang === l.key ? 'var(--color-secondary)' : 'var(--color-surface-2)',
                    color: lang === l.key ? 'white' : 'var(--color-fg-muted)',
                    border: `1px solid ${lang === l.key ? 'var(--color-secondary)' : 'var(--color-border)'}`,
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--color-fg-muted)' }}>
              Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FORMAT_OPTIONS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFormat(f.key)}
                  className="py-2.5 px-3 rounded-lg text-left transition-all"
                  style={{
                    background: format === f.key ? 'var(--color-secondary-subtle)' : 'var(--color-surface-2)',
                    border: `1px solid ${format === f.key ? 'var(--color-secondary)' : 'var(--color-border)'}`,
                  }}
                >
                  <p
                    className="text-xs font-bold font-mono"
                    style={{ color: format === f.key ? 'var(--color-secondary)' : 'var(--color-fg)' }}
                  >
                    .{f.key.toUpperCase()}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>
                    {f.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--color-fg-muted)' }}>
              Preview
            </label>
            <pre
              className="rounded-xl p-4 text-xs overflow-auto max-h-40 font-mono"
              style={{
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-fg)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {preview.slice(0, 400)}{preview.length > 400 ? '\n…' : ''}
            </pre>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: 'var(--color-surface-2)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-fg)',
              }}
            >
              {copied ? <Check className="w-4 h-4" style={{ color: 'var(--color-success)' }} /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold font-display"
              style={{
                background: 'var(--color-secondary)',
                color: 'white',
                boxShadow: 'var(--shadow-glow-maktub)',
              }}
            >
              <Download className="w-4 h-4" />
              Download .{format.toUpperCase()}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
