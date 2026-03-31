import {
  GoogleGenerativeAI,
  type GenerativeModel,
  type ChatSession,
  type GenerationConfig,
} from '@google/generative-ai'
import { buildSystemPrompt } from './prompts'
import type { Settings } from '@/types'

export const DEFAULT_MODEL = 'gemini-2.0-flash'

const GENERATION_CONFIG: GenerationConfig = {
  temperature: 0.7,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 8192,
}

export function createGeminiModel(settings: Settings): GenerativeModel {
  const genAI = new GoogleGenerativeAI(settings.apiKey)
  return genAI.getGenerativeModel({
    model: settings.model || DEFAULT_MODEL,
    systemInstruction: buildSystemPrompt(settings.allergies, settings.restrictions),
    generationConfig: GENERATION_CONFIG,
  })
}

export function startChat(model: GenerativeModel): ChatSession {
  return model.startChat()
}

/** Upload a file using the Gemini Files API resumable protocol (browser-compatible) */
export async function uploadFileToGemini(
  file: File | Blob,
  mimeType: string,
  displayName: string,
  apiKey: string,
  onProgress?: (progress: number) => void
): Promise<{ uri: string; name: string }> {
  const fileSize = file.size

  // Step 1: Initiate the resumable upload session
  const initResponse = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=resumable&key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(fileSize),
        'X-Goog-Upload-Header-Content-Type': mimeType,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: { display_name: displayName },
      }),
    }
  )

  if (!initResponse.ok) {
    const text = await initResponse.text()
    throw new Error(`Failed to initiate upload: ${initResponse.status} ${text}`)
  }

  const uploadUrl = initResponse.headers.get('x-goog-upload-url')
  if (!uploadUrl) {
    throw new Error('No upload URL returned from Gemini Files API')
  }

  // Step 2: Upload the file data using XHR for progress tracking
  const uri = await new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress?.(e.loaded / e.total)
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText)
          resolve(result.file?.uri ?? result.uri)
        } catch {
          reject(new Error('Failed to parse upload response'))
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.responseText}`))
      }
    }

    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.ontimeout = () => reject(new Error('Upload timed out'))

    xhr.open('PUT', uploadUrl)
    xhr.setRequestHeader('X-Goog-Upload-Command', 'upload, finalize')
    xhr.setRequestHeader('X-Goog-Upload-Offset', '0')
    xhr.setRequestHeader('Content-Type', mimeType)
    xhr.timeout = 5 * 60 * 1000 // 5 minutes
    xhr.send(file)
  })

  return { uri, name: displayName }
}

/** Convert a File/Blob to base64 string for inline image data */
export async function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Strip the data URL prefix (e.g. "data:image/jpeg;base64,")
      const base64 = result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/** Determine if we should use Files API (large files/videos) or inline data (small images) */
export function shouldUseFilesAPI(file: File | Blob, mimeType: string): boolean {
  const isVideo = mimeType.startsWith('video/')
  const isLarge = file.size > 5 * 1024 * 1024 // > 5MB
  return isVideo || isLarge
}
