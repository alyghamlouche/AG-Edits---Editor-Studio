import { useRouterState } from '@tanstack/react-router'
import {
  LayoutDashboard,
  MessageSquare,
  Video,
  Sparkles,
  Scissors,
  Image,
  Mic,
  Shield,
} from 'lucide-react'

const ROUTE_META: Record<string, { title: string; icon: React.ElementType; color: string }> = {
  '/app':                { title: 'Dashboard',         icon: LayoutDashboard, color: 'var(--color-accent)' },
  '/app/':               { title: 'Dashboard',         icon: LayoutDashboard, color: 'var(--color-accent)' },
  '/app/chat':           { title: 'Editor Co-Pilot',   icon: MessageSquare,   color: 'var(--color-accent)' },
  '/app/video-feedback': { title: 'Video Feedback',    icon: Video,           color: 'var(--color-info)' },
  '/app/effects':        { title: 'Effects Tutor',     icon: Sparkles,        color: 'var(--color-warning)' },
  '/app/clip-tutorial':  { title: 'Clip-to-Tutorial',  icon: Scissors,        color: 'var(--color-success)' },
  '/app/image-prompts':  { title: 'Image Prompts',     icon: Image,           color: 'oklch(0.75 0.18 300)' },
  '/app/maktub':         { title: 'Maktub.AI',         icon: Mic,             color: 'var(--color-secondary)' },
  '/app/admin':          { title: 'Admin Panel',       icon: Shield,          color: 'var(--color-info)' },
}

function getRouteMeta(pathname: string) {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname]
  if (pathname.startsWith('/app/maktub'))
    return { title: 'Maktub.AI', icon: Mic, color: 'var(--color-secondary)' }
  if (pathname.startsWith('/app/admin'))
    return { title: 'Admin Panel', icon: Shield, color: 'var(--color-info)' }
  return { title: 'AG Edits Studio', icon: LayoutDashboard, color: 'var(--color-accent)' }
}

export function TopBar() {
  const { pathname } = useRouterState({ select: (s) => s.location })
  const meta = getRouteMeta(pathname)

  return (
    <header
      className="h-14 flex items-center px-5 gap-3 flex-shrink-0"
      style={{
        background: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center"
        style={{ background: `${meta.color}18` }}
      >
        <meta.icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
      </div>
      <h1 className="text-sm font-semibold font-display" style={{ color: 'var(--color-fg)' }}>
        {meta.title}
      </h1>
    </header>
  )
}
