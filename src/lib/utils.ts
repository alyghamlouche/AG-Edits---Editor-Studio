import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Caption, ExportFormat } from '@/types'

// ─── Tailwind class merger ─────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Time formatting ───────────────────────────────────────────────────────────
export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.round((seconds % 1) * 1000)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}

export function formatSRTTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.round((seconds % 1) * 1000)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

// ─── Caption export ────────────────────────────────────────────────────────────
type LanguageKey = 'text_fusha' | 'text_lebanese' | 'text_arabizi' | 'text_english'

const languageKeyMap: Record<string, LanguageKey> = {
  fusha: 'text_fusha',
  lebanese: 'text_lebanese',
  arabizi: 'text_arabizi',
  english: 'text_english',
}

export function exportCaptions(
  captions: Caption[],
  language: string,
  format: ExportFormat,
): string {
  const key = languageKeyMap[language] ?? 'text_english'
  const sorted = [...captions].sort((a, b) => a.start_time - b.start_time)

  if (format === 'srt') {
    return sorted
      .map((c, i) => {
        return [
          String(i + 1),
          `${formatSRTTime(c.start_time)} --> ${formatSRTTime(c.end_time)}`,
          c[key] || '',
          '',
        ].join('\n')
      })
      .join('\n')
  }

  if (format === 'vtt') {
    const header = 'WEBVTT\n\n'
    const body = sorted
      .map((c) => {
        return `${formatTime(c.start_time)} --> ${formatTime(c.end_time)}\n${c[key] || ''}\n`
      })
      .join('\n')
    return header + body
  }

  // txt
  return sorted.map((c) => c[key] || '').join('\n')
}

export function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ─── File helpers ──────────────────────────────────────────────────────────────
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() ?? ''
}

// ─── String helpers ────────────────────────────────────────────────────────────
export function truncate(str: string, maxLen = 60): string {
  return str.length <= maxLen ? str : str.slice(0, maxLen - 3) + '...'
}

export function generateId(): string {
  return crypto.randomUUID()
}

// ─── Video frame extraction ────────────────────────────────────────────────────
export async function extractVideoFrames(
  file: File,
  count = 8,
): Promise<{ timestamp: number; dataUrl: string }[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const frames: { timestamp: number; dataUrl: string }[] = []

    video.src = url
    video.crossOrigin = 'anonymous'
    video.muted = true

    video.addEventListener('loadedmetadata', () => {
      const duration = video.duration
      const interval = duration / (count + 1)
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      let captured = 0

      const captureFrame = (time: number) => {
        video.currentTime = time
      }

      video.addEventListener('seeked', () => {
        if (!ctx) return
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0)
        frames.push({
          timestamp: video.currentTime,
          dataUrl: canvas.toDataURL('image/jpeg', 0.8),
        })
        captured++
        if (captured < count) {
          captureFrame(interval * (captured + 1))
        } else {
          URL.revokeObjectURL(url)
          resolve(frames.sort((a, b) => a.timestamp - b.timestamp))
        }
      })

      captureFrame(interval)
    })

    video.addEventListener('error', () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load video'))
    })
  })
}

// ─── Date helpers ──────────────────────────────────────────────────────────────
export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHr < 24) return `${diffHr}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString()
}
