'use client'
import Link from 'next/link'
import { AudioUpload } from '@/components/maktub/AudioUpload'
import { ArrowLeft } from 'lucide-react'

export default function MaktubNewPage() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <Link
        href="/app/maktub"
        className="inline-flex items-center gap-1.5 text-sm mb-6 transition-opacity hover:opacity-80"
        style={{ color: 'var(--color-fg-muted)', textDecoration: 'none' }}
      >
        <ArrowLeft className="w-4 h-4" />
        Back to projects
      </Link>
      <div className="mb-6">
        <h1 className="text-2xl font-bold font-display gradient-text-maktub">New Caption Project</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-fg-muted)' }}>
          Upload an audio file to begin transcription with Maktub.AI.
        </p>
      </div>
      <AudioUpload />
    </div>
  )
}
