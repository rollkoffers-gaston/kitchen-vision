export interface Settings {
  apiKey: string
  model: string
  allergies: string
  restrictions: string
}

export interface UploadedFile {
  name: string
  mimeType: string
  /** Gemini Files API URI (for videos uploaded via resumable protocol) */
  uri?: string
  /** Base64 inline data (for images sent directly) */
  inlineData?: string
  /** Local preview URL for display */
  previewUrl?: string
  size: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  file?: UploadedFile
  timestamp: Date
  isStreaming?: boolean
  error?: boolean
}

export interface UploadProgress {
  loaded: number
  total: number
  percent: number
  state: 'idle' | 'uploading' | 'processing' | 'done' | 'error'
}
