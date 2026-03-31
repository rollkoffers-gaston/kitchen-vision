'use client'

import type { UploadProgress as UploadProgressType } from '@/types'

interface UploadProgressProps {
  progress: UploadProgressType
  fileName?: string
}

export function UploadProgress({ progress, fileName }: UploadProgressProps) {
  if (progress.state === 'idle' || progress.state === 'done') return null

  const label =
    progress.state === 'error'
      ? 'Upload failed'
      : progress.state === 'processing'
      ? 'Processing...'
      : `Uploading${fileName ? ` ${fileName}` : ''}... ${progress.percent}%`

  return (
    <div className="px-4 py-2 bg-[#1c1c1e] border-t border-white/5" role="status" aria-label={label}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-400 truncate max-w-[70%]">{label}</span>
        {progress.state === 'uploading' && (
          <span className="text-xs text-blue-400 font-medium">{progress.percent}%</span>
        )}
      </div>
      <div className="h-1 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            progress.state === 'error'
              ? 'bg-red-500'
              : progress.state === 'processing'
              ? 'bg-yellow-500 animate-pulse w-full'
              : 'bg-gradient-to-r from-blue-500 to-purple-500'
          }`}
          style={
            progress.state !== 'processing'
              ? { width: `${progress.percent}%` }
              : undefined
          }
        />
      </div>
    </div>
  )
}
