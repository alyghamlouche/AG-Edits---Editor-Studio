import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Clock, CheckCircle, AlertCircle, Loader2, Trash2, ArrowRight } from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import type { MaktubProject, MaktubProjectStatus } from '@/types'
import { formatRelativeTime, formatDuration } from '@/lib/utils'

const STATUS_CONFIG: Record<MaktubProjectStatus, { label: string; color: string; icon: React.ElementType }> = {
  uploading:  { label: 'Uploading',   color: 'var(--color-info)',      icon: Loader2 },
  processing: { label: 'Transcribing',color: 'var(--color-warning)',   icon: Loader2 },
  ready:      { label: 'Ready',       color: 'var(--color-success)',   icon: CheckCircle },
  error:      { label: 'Error',       color: 'var(--color-error)',     icon: AlertCircle },
}

export function ProjectList() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<MaktubProject[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    fetchProjects()

    // Realtime subscription for status updates
    const supabase = getSupabase()
    const channel = supabase
      .channel('maktub_projects')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'maktub_projects',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setProjects((prev) => [payload.new as MaktubProject, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setProjects((prev) =>
              prev.map((p) => (p.id === payload.new.id ? (payload.new as MaktubProject) : p)),
            )
          } else if (payload.eventType === 'DELETE') {
            setProjects((prev) => prev.filter((p) => p.id !== payload.old.id))
          }
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [user])

  async function fetchProjects() {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('maktub_projects')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })
    setProjects((data as MaktubProject[]) ?? [])
    setLoading(false)
  }

  async function deleteProject(id: string) {
    const supabase = getSupabase()
    await supabase.from('maktub_projects').delete().eq('id', id)
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-20 rounded-xl skeleton" />
        ))}
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div
        className="rounded-2xl p-12 text-center"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--color-secondary-subtle)', border: '1px solid var(--color-secondary-glow)' }}
        >
          <Mic className="w-6 h-6" style={{ color: 'var(--color-secondary)' }} />
        </div>
        <p className="font-semibold font-display text-sm mb-1" style={{ color: 'var(--color-fg)' }}>
          No projects yet
        </p>
        <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
          Upload an audio file to create your first caption project.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {projects.map((project) => {
          const statusCfg = STATUS_CONFIG[project.status]
          const StatusIcon = statusCfg.icon
          return (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="group flex items-center gap-4 rounded-xl px-5 py-4 transition-all duration-150"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-secondary-glow)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)'
              }}
            >
              {/* Icon */}
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${statusCfg.color}15` }}
              >
                <StatusIcon
                  className={`w-5 h-5 ${project.status === 'processing' || project.status === 'uploading' ? 'animate-spin' : ''}`}
                  style={{ color: statusCfg.color }}
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--color-fg)' }}>
                  {project.title}
                </p>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                    {formatRelativeTime(project.created_at)}
                  </span>
                  {project.duration && (
                    <>
                      <span style={{ color: 'var(--color-border)' }}>·</span>
                      <span className="text-xs flex items-center gap-1" style={{ color: 'var(--color-muted)' }}>
                        <Clock className="w-3 h-3" />
                        {formatDuration(project.duration)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Status badge */}
              <span
                className="text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0"
                style={{
                  background: `${statusCfg.color}15`,
                  color: statusCfg.color,
                  border: `1px solid ${statusCfg.color}30`,
                }}
              >
                {statusCfg.label}
              </span>

              {/* Actions */}
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {project.status === 'ready' && (
                  <Link
                    to="/app/maktub/$projectId"
                    params={{ projectId: project.id }}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg"
                    style={{
                      background: 'var(--color-secondary-subtle)',
                      color: 'var(--color-secondary)',
                      border: '1px solid var(--color-secondary-glow)',
                      textDecoration: 'none',
                    }}
                  >
                    Open
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
                <button
                  onClick={() => deleteProject(project.id)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                  style={{ color: 'var(--color-muted)' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'oklch(0.65 0.22 25 / 0.1)'
                    e.currentTarget.style.color = 'var(--color-error)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = 'var(--color-muted)'
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
