import { createFileRoute } from '@tanstack/react-router'
import { ChatInterface } from '@/components/chat/ChatInterface'

export const Route = createFileRoute('/app/chat')({
  component: ChatPage,
})

function ChatPage() {
  return (
    <div className="h-full flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface feature="chat" title="Editor Co-Pilot" />
    </div>
  )
}
