import { Link, useRouterState } from '@tanstack/react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  MessageSquare,
  Video,
  Sparkles,
  Scissors,
  Image,
  Mic,
  Shield,
  LogOut,
  Film,
  ChevronRight,
  Settings,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  accent?: string
  adminOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/app', icon: LayoutDashboard },
  { label: 'Co-Pilot', href: '/app/chat', icon: MessageSquare },
  { label: 'Video Feedback', href: '/app/video-feedback', icon: Video },
  { label: 'Effects Tutor', href: '/app/effects', icon: Sparkles },
  { label: 'Clip Tutorial', href: '/app/clip-tutorial', icon: Scissors },
  { label: 'Image Prompts', href: '/app/image-prompts', icon: Image },
]

const MAKTUB_ITEMS: NavItem[] = [
  {
    label: 'Projects',
    href: '/app/maktub',
    icon: Mic,
    accent: 'var(--color-secondary)',
  },
  {
    label: 'Settings',
    href: '/app/maktub/settings',
    icon: Settings,
    accent: 'var(--color-secondary)',
  },
]

export function Sidebar() {
  const { pathname } = useRouterState({ select: (s) => s.location })
  const { user, role, signOut } = useAuth()

  function isActive(href: string) {
    if (href === '/app') return pathname === '/app' || pathname === '/app/'
    return pathname.startsWith(href)
  }

  return (
    <aside
      className="flex flex-col h-full w-60 flex-shrink-0"
      style={{
        background: 'var(--color-surface)',
        borderRight: '1px solid var(--color-border)',
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 px-4 py-5"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{
            background: 'var(--color-accent-subtle)',
            border: '1px solid var(--color-accent-glow)',
          }}
        >
          <Film className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
        </div>
        <div>
          <p className="text-sm font-bold font-display leading-tight" style={{ color: 'var(--color-fg)' }}>
            AG Edits
          </p>
          <p className="text-xs leading-tight" style={{ color: 'var(--color-muted)' }}>
            Studio
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* Core nav */}
        <SectionLabel>Workspace</SectionLabel>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={isActive(item.href)}
          />
        ))}

        {/* Maktub section */}
        <div className="pt-4">
          <SectionLabel accent="var(--color-secondary)">Maktub.AI</SectionLabel>
          {MAKTUB_ITEMS.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(item.href)}
              accent={item.accent}
            />
          ))}
        </div>

        {/* Admin */}
        {role === 'admin' && (
          <div className="pt-4">
            <SectionLabel accent="var(--color-info)">Admin</SectionLabel>
            <NavLink
              item={{ label: 'Team Management', href: '/app/admin', icon: Shield }}
              active={isActive('/app/admin')}
              accent="var(--color-info)"
            />
          </div>
        )}
      </nav>

      {/* User footer */}
      <div
        className="px-3 py-3 space-y-1"
        style={{ borderTop: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{
              background: 'var(--color-accent-subtle)',
              color: 'var(--color-accent)',
              border: '1px solid var(--color-accent-glow)',
            }}
          >
            {user?.user_metadata?.full_name?.[0] ?? user?.email?.[0] ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate" style={{ color: 'var(--color-fg)' }}>
              {user?.user_metadata?.full_name ?? user?.email?.split('@')[0]}
            </p>
            <p className="text-xs truncate" style={{ color: 'var(--color-muted)' }}>
              {role ?? 'editor'}
            </p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-150 hover:opacity-80"
          style={{
            color: 'var(--color-fg-muted)',
            background: 'transparent',
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--color-surface-2)'
            e.currentTarget.style.color = 'var(--color-error)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'var(--color-fg-muted)'
          }}
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}

function SectionLabel({
  children,
  accent,
}: {
  children: React.ReactNode
  accent?: string
}) {
  return (
    <p
      className="text-xs font-semibold uppercase tracking-widest px-2 mb-1.5"
      style={{ color: accent ?? 'var(--color-muted)' }}
    >
      {children}
    </p>
  )
}

function NavLink({
  item,
  active,
  accent = 'var(--color-accent)',
}: {
  item: NavItem
  active: boolean
  accent?: string
}) {
  return (
    <Link
      to={item.href}
      className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150"
      style={{
        textDecoration: 'none',
        color: active ? accent : 'var(--color-fg-muted)',
        background: active ? `${accent}12` : 'transparent',
        borderLeft: active ? `2px solid ${accent}` : '2px solid transparent',
      }}
    >
      <item.icon className="w-4 h-4 flex-shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {active && (
        <ChevronRight className="w-3 h-3 opacity-50" />
      )}
    </Link>
  )
}
