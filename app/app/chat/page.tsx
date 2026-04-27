import { ChatInterface } from '@/components/chat/ChatInterface'

export default function ChatPage() {
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface feature="chat" title="Editor Co-Pilot" />
    </div>
  )
}
