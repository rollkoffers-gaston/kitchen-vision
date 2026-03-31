'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { ChatMessage } from './ChatMessage'
import { VideoCapture } from './VideoCapture'
import { FileUploadButton } from './FileUploadButton'
import { UploadProgress } from './UploadProgress'
import { useGeminiChat } from '@/hooks/useGeminiChat'
import { useGeminiFiles } from '@/hooks/useGeminiFiles'
import type { Settings, UploadedFile } from '@/types'

interface ChatInterfaceProps {
  settings: Settings
  onOpenSettings: () => void
}

export function ChatInterface({ settings, onOpenSettings }: ChatInterfaceProps) {
  const [showCamera, setShowCamera] = useState(false)
  const [inputText, setInputText] = useState('')
  const [pendingFile, setPendingFile] = useState<UploadedFile | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const { messages, isLoading, error, sendMessage, clearChat } = useGeminiChat(settings)
  const { uploadFile, progress, resetProgress } = useGeminiFiles(settings.apiKey)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [inputText])

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (isUploading || !settings.apiKey) return
      setIsUploading(true)

      try {
        const uploaded = await uploadFile(file)
        setPendingFile(uploaded)
      } catch (err) {
        console.error('File upload failed:', err)
      } finally {
        setIsUploading(false)
        setTimeout(resetProgress, 1500)
      }
    },
    [uploadFile, resetProgress, isUploading, settings.apiKey]
  )

  const handleSend = useCallback(async () => {
    const text = inputText.trim()
    if ((!text && !pendingFile) || isLoading || isUploading) return

    const file = pendingFile
    const messageText = text || (file ? 'What can I make with this?' : '')

    setInputText('')
    setPendingFile(null)
    resetProgress()

    await sendMessage(messageText, file ?? undefined)
  }, [inputText, pendingFile, isLoading, isUploading, sendMessage, resetProgress])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleCameraCapture = useCallback(
    async (file: File) => {
      setShowCamera(false)
      await handleFileSelected(file)
    },
    [handleFileSelected]
  )

  const removePendingFile = useCallback(() => {
    if (pendingFile?.previewUrl) {
      URL.revokeObjectURL(pendingFile.previewUrl)
    }
    setPendingFile(null)
    resetProgress()
  }, [pendingFile, resetProgress])

  const canSend = (inputText.trim().length > 0 || pendingFile !== null) && !isLoading && !isUploading
  const hasApiKey = !!settings.apiKey

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="text-2xl" aria-hidden="true">🍳</div>
          <div>
            <h1 className="text-base font-semibold text-white leading-tight">Kitchen Vision</h1>
            <p className="text-xs text-gray-500 leading-none">Powered by Gemini</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 1 && (
            <button
              onClick={clearChat}
              className="p-2 rounded-full hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors"
              aria-label="Clear chat"
              title="Clear chat"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-full hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors"
            aria-label="Open settings"
            title="Settings"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </header>

      {/* No API key banner */}
      {!hasApiKey && (
        <div className="mx-4 mt-3 px-4 py-3 rounded-xl bg-yellow-900/30 border border-yellow-700/40 text-yellow-300 text-sm flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>
            <button onClick={onOpenSettings} className="underline font-medium">Add your Gemini API key</button> to start analyzing your kitchen.
          </span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mx-4 mt-3 px-4 py-3 rounded-xl bg-red-900/30 border border-red-700/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Messages area */}
      <div
        className="flex-1 overflow-y-auto py-4 space-y-4 scroll-smooth"
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
      >
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom area */}
      <div ref={inputAreaRef} className="shrink-0 border-t border-white/10 bg-[#0a0a0a]">
        {/* Upload progress */}
        <UploadProgress progress={progress} fileName={pendingFile?.name} />

        {/* Pending file preview */}
        {pendingFile && (
          <div className="px-4 pt-3 flex items-center gap-2">
            <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2 max-w-[70%]">
              {pendingFile.mimeType.startsWith('image/') && pendingFile.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pendingFile.previewUrl}
                  alt={pendingFile.name}
                  className="w-8 h-8 rounded-lg object-cover"
                />
              ) : pendingFile.mimeType.startsWith('video/') ? (
                <div className="w-8 h-8 rounded-lg bg-blue-900/50 flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              )}
              <span className="text-xs text-gray-300 truncate">{pendingFile.name}</span>
            </div>
            <button
              onClick={removePendingFile}
              className="p-1 rounded-full hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors"
              aria-label="Remove attached file"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Input row */}
        <div className="px-4 py-3 flex items-end gap-3">
          {/* Camera button */}
          <button
            onClick={() => setShowCamera(true)}
            disabled={!hasApiKey || isUploading || isLoading}
            className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 flex items-center justify-center text-white shadow-lg shadow-blue-900/30 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all duration-150"
            aria-label="Record video"
            title="Record video"
            data-testid="camera-button"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </button>

          {/* File upload */}
          <FileUploadButton
            onFileSelect={handleFileSelected}
            disabled={!hasApiKey || isUploading || isLoading}
          />

          {/* Text input */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={pendingFile ? 'Add a message... (or just send)' : 'Ask about recipes, modifications...'}
              rows={1}
              disabled={!hasApiKey || isLoading}
              className="w-full bg-[#1c1c1e] text-white placeholder-gray-500 rounded-2xl px-4 py-2.5 text-sm resize-none border border-white/10 focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/30 disabled:opacity-50 transition-colors max-h-[120px] overflow-y-auto leading-relaxed"
              aria-label="Message input"
              data-testid="message-input"
            />
          </div>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={!canSend}
            className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 flex items-center justify-center text-white shadow-lg shadow-blue-900/30 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all duration-150"
            aria-label="Send message"
            data-testid="send-button"
          >
            {isLoading ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4 translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>

        {/* Safe area spacer for iOS */}
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>

      {/* Fullscreen camera */}
      {showCamera && (
        <VideoCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  )
}
