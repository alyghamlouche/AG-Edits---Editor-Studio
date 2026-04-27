import { ChatInterface } from '@/components/chat/ChatInterface'

export default function ClipTutorialPage() {
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface feature="clip_tutorial" title="Clip-to-Tutorial" />
    </div>
  )
}
