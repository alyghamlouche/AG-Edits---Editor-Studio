import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2, AlertCircle, RefreshCw, Languages, Download, Copy,
  Trash2, ChevronRight, Clock, FileText
} from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import type { Caption, CaptionLanguage, MaktubProject } from '@/types'
import { exportCaptions, downloadText, formatTime, formatDuration } from '@/lib/utils'
import { ExportPanel } from './ExportPanel'

interface Props {
  projectId: string
}

const LANG_OPTIONS: { key: CaptionLanguage; label: string; dir: 'rtl' | 'ltr' }[] = [
  { key: 'lebanese', label: 'Lebanese', dir: 'rtl' },
  { key: 'fusha',    label: 'فصحى',     dir: 'rtl' },
  { key: 'arabizi',  label: 'Arabizi',  dir: 'ltr' },
  { key: 'english',  label: 'English',  dir: 'ltr' },
]

const LANG_DB_MAP: Record<CaptionLanguage, keyof Caption> = {
  fusha:    'text_fusha',
  lebanese: 'text_lebanese',
  arabizi:  'text_arabizi',
  english:  'text_english',
}

export function CaptionEditor({ projectId }: Props) {
  const [project, setProject] = useState<MaktubProject | null>(null)
  const [captions, setCaptions] = useState<Caption[]>([])
  const [loading, setLoading] = useState(true)
  const [activeLang, setActiveLang] = useState<CaptionLanguage>('lebanese')
  const [activeCaption, setActiveCaption] = useState<string | null>(null)
  const [showExport, setShowExport] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const [pollInterval, setPollInterval] = useState<number | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = getSupabase()
    const [{ data: proj }, { data: caps }] = await Promise.all([
      supabase.from('maktub_projects').select('*').eq('id', projectId).single(),
      supabase.from('maktub_captions').select('*').eq('project_id', projectId).order('start_time'),
    ])
    setProject(proj as MaktubProject)
    setCaptions((caps as Caption[]) ?? [])
    setLoading(false)
    return proj as MaktubProject
  }, [projectId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Poll while processing
  useEffect(() => {
    if (!project) return
    if (project.status === 'processing' || project.status === 'uploading') {
      const id = window.setInterval(async () => {
        const proj = await fetchData()
        if (proj?.status === 'ready' || proj?.status === 'error') {
          window.clearInterval(id)
        }
      }, 3000)
      setPollInterval(id)
      return () => window.clearInterval(id)
    }
  }, [project?.status, fetchData])

  // Realtime subscription
  useEffect(() => {
    const supabase = getSupabase()
    const channel = supabase
      .channel(`maktub_project_${projectId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'maktub_projects', filter: `id=eq.${projectId}` }, (payload) => {
        setProject(payload.new as MaktubProject)
        if (payload.new.status === 'ready') fetchData()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [projectId, fetchData])

  async function updateCaption(id: string, lang: CaptionLanguage, value: string) {
    const dbKey = LANG_DB_MAP[lang]
    setCaptions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [dbKey]: value } : c)),
    )
    setSaving(id)
    const supabase = getSupabase()
    await supabase
      .from('maktub_captions')
      .update({ [dbKey]: value })
      .eq('id', id)
    setSaving(null)
  }

  async function removeFillers(id: string) {
    const FILLERS = /\b(يعني|هيك|آ|ع|يلا|اه|مم|uh|um|like|you know|so)\b/gi
    const cap = captions.find((c) => c.id === id)
    if (!cap) return
    const dbKey = LANG_DB_MAP[activeLang]
    const cleaned = (cap[dbKey] as string).replace(FILLERS, '').replace(/\s+/g, ' ').trim()
    await updateCaption(id, activeLang, cleaned)
  }

  async function deleteCaption(id: string) {
    const supabase = getSupabase()
    await supabase.from('maktub_captions').delete().eq('id', id)
    setCaptions((prev) => prev.filter((c) => c.id !== id))
  }

  function copyAll() {
    const text = captions
      .sort((a, b) => a.start_time - b.start_time)
      .map((c) => c[LANG_DB_MAP[activeLang]] as string)
      .join('\n')
    navigator.clipboard.writeText(text)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--color-secondary)' }} />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-8 text-center" style={{ color: 'var(--color-error)' }}>
        Project not found.
      </div>
    )
  }

  // Processing state
  if (project.status === 'processing' || project.status === 'uploading') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
          style={{ background: 'var(--color-secondary-subtle)', border: '1px solid var(--color-secondary-glow)' }}
        >
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-secondary)' }} />
        </div>
        <h2 className="text-xl font-bold font-display mb-2 gradient-text-maktub">Transcribing…</h2>
        <p className="text-sm" style={{ color: 'var(--color-fg-muted)' }}>
          Maktub.AI is processing your audio. This page will update automatically.
        </p>
        <div className="mt-6 h-1.5 rounded-full overflow-hidden mx-auto max-w-xs" style={{ background: 'var(--color-border)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'var(--color-secondary)' }}
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </div>
    )
  }

  if (project.status === 'error') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12 text-center">
        <AlertCircle className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--color-error)' }} />
        <p className="font-semibold" style={{ color: 'var(--color-fg)' }}>Transcription failed</p>
        <p className="text-sm mt-1" style={{ color: 'var(--color-fg-muted)' }}>Please try uploading again.</p>
        <button onClick={fetchData} className="mt-4 flex items-center gap-2 mx-auto text-sm px-4 py-2 rounded-lg"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-fg)' }}>
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    )
  }

  const langConfig = LANG_OPTIONS.find((l) => l.key === activeLang)!

  return (
    <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 56px)' }}>
      {/* Toolbar */}
      <div
        className="flex items-center gap-3 px-5 py-3 flex-shrink-0 flex-wrap gap-y-2"
        style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold font-display truncate" style={{ color: 'var(--color-fg)' }}>
            {project.title}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
            {captions.length} segments{project.duration ? ` · ${formatDuration(project.duration)}` : ''}
          </p>
        </div>

        {/* Language switcher */}
        <div className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
          {LANG_OPTIONS.map((l) => (
            <button
              key={l.key}
              onClick={() => setActiveLang(l.key)}
              className="px-3 py-1.5 rounded-md text-xs font-medium transition-all"
              style={{
                background: activeLang === l.key ? 'var(--color-secondary)' : 'transparent',
                color: activeLang === l.key ? 'white' : 'var(--color-fg-muted)',
              }}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button onClick={copyAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
            style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-fg-muted)' }}>
            <Copy className="w-3.5 h-3.5" /> Copy all
          </button>
          <button onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: 'var(--color-secondary)', color: 'white' }}>
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Caption timeline */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
        {captions.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--color-muted)' }}>
            No captions found.
          </div>
        ) : (
          captions.map((cap) => {
            const text = cap[LANG_DB_MAP[activeLang]] as string
            const isActive = activeCaption === cap.id
            return (
              <motion.div
                key={cap.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="caption-block group rounded-xl p-4 cursor-pointer transition-all"
                style={{
                  background: isActive ? 'var(--color-accent-subtle)' : 'var(--color-surface)',
                  border: `1px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
                }}
                onClick={() => setActiveCaption(isActive ? null : cap.id)}
              >
                <div className="flex items-start gap-3">
                  {/* Timestamp */}
                  <div className="flex-shrink-0 pt-0.5">
                    <span
                      className="text-xs font-mono px-2 py-1 rounded-md"
                      style={{ background: 'var(--color-surface-2)', color: 'var(--color-fg-muted)' }}
                    >
                      {formatTime(cap.start_time).slice(0, 8)}
                    </span>
                  </div>

                  {/* Editable text */}
                  <div className="flex-1 min-w-0" dir={langConfig.dir}>
                    {isActive ? (
                      <textarea
                        value={text}
                        onChange={(e) => updateCaption(cap.id, activeLang, e.target.value)}
                        rows={2}
                        className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none"
                        style={{
                          color: 'var(--color-fg)',
                          fontFamily: activeLang === 'arabizi' || activeLang === 'english' ? 'var(--font-sans)' : 'inherit',
                        }}
                        onClick={(e) => e.stopPropagation()}
                        autoFocus
                      />
                    ) : (
                      <p
                        className="text-sm leading-relaxed"
                        style={{
                          color: text ? 'var(--color-fg)' : 'var(--color-muted)',
                          fontStyle: text ? 'normal' : 'italic',
                        }}
                      >
                        {text || '(empty)'}
                      </p>
                    )}
                  </div>

                  {/* Duration badge */}
                  <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                      {((cap.end_time - cap.start_time) * 1000).toFixed(0)}ms
                    </span>
                  </div>
                </div>

                {/* Expanded actions */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 mt-3 pt-3"
                      style={{ borderTop: '1px solid var(--color-border)' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => removeFillers(cap.id)}
                        className="text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                        style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-fg-muted)' }}
                      >
                        <FileText className="w-3 h-3" /> Remove fillers
                      </button>
                      <span className="text-xs flex items-center gap-1" style={{ color: 'var(--color-muted)' }}>
                        <Clock className="w-3 h-3" />
                        {formatTime(cap.start_time)} → {formatTime(cap.end_time)}
                      </span>
                      <div className="ml-auto flex gap-2">
                        {saving === cap.id && (
                          <span className="text-xs" style={{ color: 'var(--color-secondary)' }}>Saving…</span>
                        )}
                        <button
                          onClick={() => deleteCaption(cap.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center"
                          style={{ color: 'var(--color-muted)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-error)'; e.currentTarget.style.background = 'oklch(0.65 0.22 25 / 0.1)' }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--color-muted)'; e.currentTarget.style.background = 'transparent' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })
        )}
      </div>

      {/* Export panel */}
      <AnimatePresence>
        {showExport && (
          <ExportPanel
            captions={captions}
            projectTitle={project.title}
            onClose={() => setShowExport(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
