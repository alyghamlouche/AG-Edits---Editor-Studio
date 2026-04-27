import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, Settings2, ToggleLeft } from 'lucide-react'

export const Route = createFileRoute('/app/maktub/settings')({
  component: MaktubSettings,
})

const DEFAULTS = [
  { key: 'default_language', label: 'Default caption language', value: 'Lebanese' },
  { key: 'remove_fillers', label: 'Auto-remove filler words', value: 'Enabled' },
  { key: 'segment_max_words', label: 'Max words per segment', value: '8' },
  { key: 'export_format', label: 'Default export format', value: 'SRT' },
]

function MaktubSettings() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <Link
        to="/app/maktub"
        className="inline-flex items-center gap-1.5 text-sm mb-6 transition-opacity hover:opacity-80"
        style={{ color: 'var(--color-fg-muted)', textDecoration: 'none' }}
      >
        <ArrowLeft className="w-4 h-4" />
        Back to projects
      </Link>

      <div className="flex items-center gap-2 mb-6">
        <Settings2 className="w-5 h-5" style={{ color: 'var(--color-secondary)' }} />
        <h1 className="text-2xl font-bold font-display" style={{ color: 'var(--color-fg)' }}>
          Maktub Settings
        </h1>
      </div>

      <div
        className="rounded-xl overflow-hidden"
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        {DEFAULTS.map((setting, i) => (
          <div
            key={setting.key}
            className="flex items-center justify-between px-5 py-4"
            style={{
              borderBottom: i < DEFAULTS.length - 1 ? '1px solid var(--color-border)' : 'none',
            }}
          >
            <div className="flex items-center gap-3">
              <ToggleLeft className="w-4 h-4" style={{ color: 'var(--color-secondary)' }} />
              <span className="text-sm font-medium" style={{ color: 'var(--color-fg)' }}>
                {setting.label}
              </span>
            </div>
            <span
              className="text-sm px-3 py-1 rounded-full"
              style={{
                background: 'var(--color-secondary-subtle)',
                color: 'var(--color-secondary)',
                border: '1px solid var(--color-secondary-glow)',
              }}
            >
              {setting.value}
            </span>
          </div>
        ))}
      </div>

      <p className="text-xs mt-4" style={{ color: 'var(--color-muted)' }}>
        Editable settings UI coming in next release. Defaults shown above.
      </p>
    </div>
  )
}
