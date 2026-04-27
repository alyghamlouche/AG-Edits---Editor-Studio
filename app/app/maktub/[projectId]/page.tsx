import { CaptionEditor } from '@/components/maktub/CaptionEditor'

export default async function MaktubEditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params
  return <CaptionEditor projectId={projectId} />
}
