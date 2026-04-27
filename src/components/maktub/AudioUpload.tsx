import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Upload, Mic, Loader2, CheckCircle, AlertTriangle } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { formatFileSize } from '@/lib/utils'

export function AudioUpload() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(f: File) {
    if (!f.type.startsWith('audio/')) {
      setError('Please upload an audio file (.mp3 or .wav)')
      return
    }
    if (f.size > 100 * 1024 * 1024) {
      setError('File must be under 100 MB')
      return
    }
    setError('')
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  async function handleUpload() {
    if (!file || !user) return
    setUploading(true)
    setProgress(0)
    setError('')

    const supabase = getSupabase()

    try {
      // 1. Create project record
      const { data: project, error: projErr } = await supabase
        .from('maktub_projects')
        .insert({
          user_id: user.id,
          title: title || file.name,
          status: 'uploading',
        })
        .select('id')
        .single()

      if (projErr || !project) throw new Error(projErr?.message ?? 'Failed to create project')
      setProgress(20)

      // 2. Upload audio to Supabase Storage
      const ext = file.name.split('.').pop()
      const path = `${user.id}/${project.id}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('maktub-audio')
        .upload(path, file, { upsert: true })

      if (uploadErr) throw new Error(uploadErr.message)
      setProgress(60)

      // 3. Get public URL
      const { data: urlData } = supabase.storage
        .from('maktub-audio')
        .getPublicUrl(path)
      const audioUrl = urlData.publicUrl

      // 4. Update project with audio_url + trigger transcription
      await supabase
        .from('maktub_projects')
        .update({ audio_url: audioUrl, status: 'processing' })
        .eq('id', project.id)

      setProgress(80)

      // 5. Invoke edge function to start async transcription
      const { data: session } = await supabase.auth.getSession()
      await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify({
            feature: 'maktub_transcribe',
            project_id: project.id,
            audio_url: audioUrl,
          }),
        },
      )

      setProgress(100)

      // Navigate to project (will show processing state)
      setTimeout(() => navigate({ to: '/app/maktub/$projectId', params: { projectId: project.id } }), 500)
    } catch (err) {
      setError((err as Error).message)
      setUploading(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Drop zone */}
      {!file ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-200"
          style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            e.currentTarget.style.borderColor = 'var(--color-secondary)'
            e.currentTarget.style.background = 'var(--color-secondary-subtle)'
          }}
          onDragLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)'
            e.currentTarget.style.background = 'var(--color-surface)'
          }}
          onDrop={(e) => {
            e.preventDefault()
            e.currentTarget.style.borderColor = 'var(--color-border)'
            e.currentTarget.style.background = 'var(--color-surface)'
            const f = e.dataTransfer.files[0]
            if (f) handleFileSelect(f)
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFileSelect(f)
            }}
          />
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--color-secondary-subtle)', border: '1px solid var(--color-secondary-glow)' }}
          >
            <Mic className="w-7 h-7" style={{ color: 'var(--color-secondary)' }} />
          </div>
          <p className="font-semibold font-display text-sm mb-1" style={{ color: 'var(--color-fg)' }}>
            Drop audio here
          </p>
          <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
            MP3, WAV · Max 100 MB
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-5 flex items-center gap-4"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-secondary-glow)' }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--color-secondary-subtle)' }}
          >
            <Mic className="w-5 h-5" style={{ color: 'var(--color-secondary)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--color-fg)' }}>{file.name}</p>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>{formatFileSize(file.size)}</p>
          </div>
          <button
            onClick={() => { setFile(null); setTitle('') }}
            className="text-xs px-3 py-1.5 rounded-lg"
            style={{ color: 'var(--color-fg-muted)', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}
          >
            Change
          </button>
        </motion.div>
      )}

      {/* Title */}
      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-fg-muted)' }}>
          Project title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Podcast Episode 12 — Growth Hacks"
          className="w-full rounded-xl px-4 py-3 text-sm"
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-fg)',
            outline: 'none',
          }}
          onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-secondary)' }}
          onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)' }}
        />
      </div>

      {/* Progress bar */}
      {uploading && (
        <div>
          <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--color-fg-muted)' }}>
            <span>{progress < 60 ? 'Uploading…' : progress < 80 ? 'Processing…' : 'Starting transcription…'}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'var(--color-secondary)' }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-sm rounded-xl px-4 py-3"
          style={{ background: 'oklch(0.65 0.22 25 / 0.1)', color: 'var(--color-error)', border: '1px solid oklch(0.65 0.22 25 / 0.3)' }}>
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold font-display transition-all"
        style={{
          background: !file || uploading ? 'var(--color-secondary-dim)' : 'var(--color-secondary)',
          color: 'white',
          cursor: !file || uploading ? 'not-allowed' : 'pointer',
          boxShadow: !file || uploading ? 'none' : 'var(--shadow-glow-maktub)',
          opacity: !file ? 0.5 : 1,
        }}
      >
        {uploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Upload className="w-4 h-4" />
        )}
        {uploading ? 'Uploading…' : 'Upload & Transcribe'}
      </button>
    </div>
  )
}
