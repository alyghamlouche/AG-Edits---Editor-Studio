import { createFileRoute } from '@tanstack/react-router'
import { ChatInterface } from '@/components/chat/ChatInterface'

export const Route = createFileRoute('/app/clip-tutorial')({
  component: ClipTutorialPage,
})

function ClipTutorialPage() {
  return (
    <div className="h-full flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface
        feature="clip_tutorial"
        title="Clip-to-Tutorial"
        systemHint="Describe a video edit you want to reverse engineer — pacing, cuts, color, motion, sound design — and get a breakdown of how it was made."
        placeholder="e.g. The reels from @creator show fast cuts synced to bass hits with zoom punches — how do I replicate that?"
      />
    </div>
  )
}
