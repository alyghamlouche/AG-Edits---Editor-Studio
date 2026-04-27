import { ChatInterface } from '@/components/chat/ChatInterface'

export default function EffectsPage() {
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface feature="effects_tutor" title="Effects Tutor" />
    </div>
  )
}
