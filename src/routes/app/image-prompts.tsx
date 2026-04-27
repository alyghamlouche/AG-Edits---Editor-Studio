import { createFileRoute } from '@tanstack/react-router'
import { ChatInterface } from '@/components/chat/ChatInterface'

export const Route = createFileRoute('/app/image-prompts')({
  component: ImagePromptsPage,
})

function ImagePromptsPage() {
  return (
    <div className="h-full flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      <ChatInterface
        feature="image_prompt"
        title="Image Prompt Generator"
        systemHint="Generate detailed AI image generation prompts. Specify the style, mood, composition, lighting, and subject for use with Midjourney, Flux, or Stable Diffusion."
        placeholder="e.g. A cinematic talking-head setup for a business coach, moody studio lighting, dark background…"
      />
    </div>
  )
}
