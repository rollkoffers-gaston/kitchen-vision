'use client'

import { useState, useCallback } from 'react'
import {
  uploadFileToGemini,
  fileToBase64,
  shouldUseFilesAPI,
} from '@/lib/gemini'
import type { UploadedFile, UploadProgress } from '@/types'

export function useGeminiFiles(apiKey: string) {
  const [progress, setProgress] = useState<UploadProgress>({
    loaded: 0,
    total: 0,
    percent: 0,
    state: 'idle',
  })

  const uploadFile = useCallback(
    async (file: File): Promise<UploadedFile> => {
      const mimeType = file.type || 'application/octet-stream'
      const previewUrl = URL.createObjectURL(file)

      setProgress({ loaded: 0, total: file.size, percent: 0, state: 'uploading' })

      try {
        if (shouldUseFilesAPI(file, mimeType)) {
          // Video or large file: use Gemini Files API
          const { uri } = await uploadFileToGemini(
            file,
            mimeType,
            file.name,
            apiKey,
            (ratio) => {
              setProgress({
                loaded: Math.round(ratio * file.size),
                total: file.size,
                percent: Math.round(ratio * 100),
                state: 'uploading',
              })
            }
          )

          setProgress({ loaded: file.size, total: file.size, percent: 100, state: 'done' })

          return {
            name: file.name,
            mimeType,
            uri,
            previewUrl,
            size: file.size,
          }
        } else {
          // Small image: use inline base64 data
          setProgress({ loaded: 0, total: file.size, percent: 50, state: 'uploading' })
          const inlineData = await fileToBase64(file)
          setProgress({ loaded: file.size, total: file.size, percent: 100, state: 'done' })

          return {
            name: file.name,
            mimeType,
            inlineData,
            previewUrl,
            size: file.size,
          }
        }
      } catch (error) {
        setProgress((prev) => ({ ...prev, state: 'error' }))
        throw error
      }
    },
    [apiKey]
  )

  const resetProgress = useCallback(() => {
    setProgress({ loaded: 0, total: 0, percent: 0, state: 'idle' })
  }, [])

  return { uploadFile, progress, resetProgress }
}
