import { createFileRoute, Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  MessageSquare,
  Video,
  Sparkles,
  Scissors,
  Image,
  Mic,
  BarChart3,
  ArrowRight,
  Zap,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { formatRelativeTime } from '@/lib/utils'

export const Route = createFileRoute('/app/')({
  component: Dashboard,
})

const QUICK_ACTIONS = [
  {
    label: 'Start AI Chat',
    description: 'Co-pilot for editing tasks',
    icon: MessageSquare,
    href: '/app/chat',
    color: 'var(--color-accent)',
    glow: 'var(--color-accent-glow)',
  },
  {
    label: 'Video Feedback',
    description: 'Scene-by-scene critique',
    icon: Video,
    href: '/app/video-feedback',
    color: 'var(--color-info)',
    glow: 'oklch(0.72 0.18 230 / 0.15)',
  },
  {
    label: 'Maktub.AI',
    description: 'Arabic caption engine',
    icon: Mic,
    href: '/app/maktub',
    color: 'var(--color-secondary)',
    glow: 'var(--color-secondary-glow)',
  },
  {
    label: 'Effects Tutor',
    description: 'Software-specific tutorials',
    icon: Sparkles,
    href: '/app/effects',
    color: 'var(--color-warning)',
    glow: 'oklch(0.82 0.18 85 / 0.15)',
  },
  {
    label: 'Clip Tutorial',
    description: 'Reverse engineer any edit',
    icon: Scissors,
    href: '/app/clip-tutorial',
    color: 'var(--color-success)',
    glow: 'oklch(0.78 0.17 155 / 0.15)',
  },
  {
    label: 'Image Prompts',
    description: 'Generate AI image prompts',
    icon: Image,
    href: '/app/image-prompts',
    color: 'oklch(0.75 0.18 300)',
    glow: 'oklch(0.75 0.18 300 / 0.15)',
  },
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
}

function Dashboard() {
  const { user } = useAuth()
  const now = new Date().toISOString()
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const firstName = user?.user_metadata?.full_name?.split(' ')[0] ?? 'Editor'

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--color-fg-muted)' }}>
          {greeting},
        </p>
        <h1
          className="text-3xl font-bold font-display"
          style={{ color: 'var(--color-fg)' }}
        >
          {firstName} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
          {formatRelativeTime(now)} · AG Edits Studio
        </p>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-3 gap-4"
      >
        {[
          { label: 'Features', value: '6', icon: Zap, color: 'var(--color-accent)' },
          { label: 'Maktub Projects', value: '—', icon: Mic, color: 'var(--color-secondary)' },
          { label: 'Saved Items', value: '—', icon: BarChart3, color: 'var(--color-info)' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl p-4 flex items-center gap-3"
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: `${stat.color}15` }}
            >
              <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
            </div>
            <div>
              <p className="text-xl font-bold font-display" style={{ color: 'var(--color-fg)' }}>
                {stat.value}
              </p>
              <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Quick Actions */}
      <div>
        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-4"
          style={{ color: 'var(--color-fg-muted)' }}
        >
          Quick Actions
        </h2>
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {QUICK_ACTIONS.map((action) => (
            <motion.div key={action.href} variants={item}>
              <Link
                to={action.href}
                className="group block rounded-xl p-5 transition-all duration-200 hover:scale-[1.02]"
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = action.color
                  el.style.boxShadow = `0 0 20px ${action.glow}`
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = 'var(--color-border)'
                  el.style.boxShadow = 'none'
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: `${action.color}18` }}
                  >
                    <action.icon className="w-5 h-5" style={{ color: action.color }} />
                  </div>
                  <ArrowRight
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-1 group-hover:translate-x-0 duration-200"
                    style={{ color: action.color }}
                  />
                </div>
                <p className="font-semibold font-display text-sm mb-0.5" style={{ color: 'var(--color-fg)' }}>
                  {action.label}
                </p>
                <p className="text-xs" style={{ color: 'var(--color-fg-muted)' }}>
                  {action.description}
                </p>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
