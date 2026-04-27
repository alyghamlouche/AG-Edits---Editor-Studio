import { createFileRoute } from '@tanstack/react-router'
import { CaptionEditor } from '@/components/maktub/CaptionEditor'

export const Route = createFileRoute('/app/maktub/$projectId')({
  component: MaktubEditor,
})

function MaktubEditor() {
  const { projectId } = Route.useParams()
  return <CaptionEditor projectId={projectId} />
}
