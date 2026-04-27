import { createFileRoute } from '@tanstack/react-router'
import { VideoFeedback } from '@/components/video-feedback/VideoFeedback'

export const Route = createFileRoute('/app/video-feedback')({
  component: VideoFeedbackPage,
})

function VideoFeedbackPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold font-display" style={{ color: 'var(--color-fg)' }}>
          Video Feedback
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-fg-muted)' }}>
          Upload a clip and get scene-by-scene AI critique powered by Gemini Vision.
        </p>
      </div>
      <VideoFeedback />
    </div>
  )
}
