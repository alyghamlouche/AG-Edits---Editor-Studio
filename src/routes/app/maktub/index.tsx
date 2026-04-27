import { createFileRoute, Link } from '@tanstack/react-router'
import { ProjectList } from '@/components/maktub/ProjectList'
import { Plus, Mic } from 'lucide-react'

export const Route = createFileRoute('/app/maktub/')({
  component: MaktubIndex,
})

function MaktubIndex() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Mic className="w-5 h-5" style={{ color: 'var(--color-secondary)' }} />
            <h1
              className="text-2xl font-bold font-display gradient-text-maktub"
            >
              Maktub.AI
            </h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--color-fg-muted)' }}>
            Arabic captioning engine — Lebanese · Fusha · Arabizi · English
          </p>
        </div>
        <Link
          to="/app/maktub/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-display transition-all duration-200"
          style={{
            background: 'var(--color-secondary)',
            color: 'white',
            boxShadow: 'var(--shadow-glow-maktub)',
            textDecoration: 'none',
          }}
        >
          <Plus className="w-4 h-4" />
          New Project
        </Link>
      </div>
      <ProjectList />
    </div>
  )
}
