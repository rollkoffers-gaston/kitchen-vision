'use client'

import { useMemo } from 'react'
import { sanitizeHTML, containsHTML, textToHTML } from '@/lib/sanitize'
import type { Message } from '@/types'

interface ChatMessageProps {
  message: Message
}

function FileAttachment({ file }: { file: NonNullable<Message['file']> }) {
  const isVideo = file.mimeType.startsWith('video/')
  const isImage = file.mimeType.startsWith('image/')

  return (
    <div className="mt-2 rounded-xl overflow-hidden border border-white/10 max-w-xs">
      {isImage && file.previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={file.previewUrl}
          alt={file.name}
          className="w-full max-h-48 object-cover"
        />
      )}
      {isVideo && file.previewUrl && (
        <video
          src={file.previewUrl}
          controls
          className="w-full max-h-48"
          playsInline
        />
      )}
      {!isImage && !isVideo && (
        <div className="flex items-center gap-2 px-3 py-2 bg-white/5">
          <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
          </svg>
          <span className="text-xs text-gray-300 truncate">{file.name}</span>
        </div>
      )}
    </div>
  )
}

function StreamingCursor() {
  return (
    <span
      className="inline-block w-0.5 h-4 bg-blue-400 ml-0.5 animate-pulse align-middle"
      aria-hidden="true"
    />
  )
}

function AssistantContent({ content, isStreaming }: { content: string; isStreaming?: boolean }) {
  const html = useMemo(() => {
    if (!content) return ''
    const hasHTML = containsHTML(content)
    const sanitized = sanitizeHTML(hasHTML ? content : textToHTML(content))
    return sanitized
  }, [content])

  if (!content && isStreaming) {
    return (
      <div className="text-gray-300">
        <StreamingCursor />
      </div>
    )
  }

  return (
    <div
      className="ai-content text-gray-100 leading-relaxed"
      // Safe: sanitized by DOMPurify before use
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end px-4 animate-slide-up" role="article" aria-label="Your message">
        <div className="max-w-[80%] sm:max-w-[70%]">
          {message.file && <FileAttachment file={message.file} />}
          {message.content && (
            <div className="mt-1 px-4 py-3 rounded-2xl rounded-tr-sm bg-gradient-to-br from-blue-600 to-purple-700 text-white text-sm leading-relaxed shadow-lg">
              {message.content}
            </div>
          )}
          <p className="mt-1 text-right text-xs text-gray-600">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    )
  }

  // Assistant message
  return (
    <div className="flex items-start gap-3 px-4 animate-slide-up" role="article" aria-label="Kitchen Vision response">
      {/* Avatar */}
      <div className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-base shadow-md mt-1" aria-hidden="true">
        🍳
      </div>

      <div className="min-w-0 flex-1 max-w-[calc(100%-44px)]">
        <div className={`text-sm ${message.error ? 'text-red-400' : ''}`}>
          <AssistantContent content={message.content} isStreaming={message.isStreaming} />
          {message.isStreaming && message.content && <StreamingCursor />}
        </div>
        <p className="mt-1 text-xs text-gray-600">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {message.isStreaming && (
            <span className="ml-2 text-blue-500">Thinking...</span>
          )}
        </p>
      </div>
    </div>
  )
}
