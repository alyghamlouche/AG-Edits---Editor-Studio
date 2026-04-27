import { ChatInterface } from '@/components/chat/ChatInterface'

export default function ImagePromptsPage() {
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface feature="image_prompt" title="Image Prompt Generator" />
    </div>
  )
}
