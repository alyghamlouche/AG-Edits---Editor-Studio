import { createFileRoute } from '@tanstack/react-router'
import { ChatInterface } from '@/components/chat/ChatInterface'

export const Route = createFileRoute('/app/effects')({
  component: EffectsPage,
})

function EffectsPage() {
  return (
    <div className="h-full flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface
        feature="effects_tutor"
        title="Effects Tutor"
        systemHint="Ask about any effect, transition, or technique in Premiere Pro, DaVinci Resolve, After Effects, or CapCut. Get step-by-step tutorials."
        placeholder="e.g. How do I create a smooth velocity ramp in Premiere Pro?"
      />
    </div>
  )
}
