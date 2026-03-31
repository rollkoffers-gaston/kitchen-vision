'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { createGeminiModel, startChat } from '@/lib/gemini'
import { INITIAL_ASSISTANT_MESSAGE } from '@/lib/prompts'
import type { Message, Settings, UploadedFile } from '@/types'
import type { ChatSession, Part } from '@google/generative-ai'

function generateId(): string {
  return typeof crypto !== 'undefined'
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content: INITIAL_ASSISTANT_MESSAGE,
  timestamp: new Date(),
}

export function useGeminiChat(settings: Settings) {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chatRef = useRef<ChatSession | null>(null)

  // Reinitialize chat when API key or model changes
  useEffect(() => {
    if (!settings.apiKey) {
      chatRef.current = null
      return
    }

    try {
      const model = createGeminiModel(settings)
      chatRef.current = startChat(model)
      setError(null)
    } catch (err) {
      console.error('Failed to initialize Gemini chat:', err)
      setError('Failed to initialize AI. Check your API key.')
    }
  }, [settings.apiKey, settings.model, settings.allergies, settings.restrictions])

  const sendMessage = useCallback(
    async (text: string, file?: UploadedFile) => {
      if (!chatRef.current) {
        setError('No API key configured. Please add your Gemini API key in settings.')
        return
      }

      if (isLoading) return

      setError(null)

      // Build Gemini Parts array
      const parts: Part[] = []

      if (file) {
        if (file.uri) {
          // Video or large file uploaded via Files API
          parts.push({
            fileData: {
              mimeType: file.mimeType,
              fileUri: file.uri,
            },
          })
        } else if (file.inlineData) {
          // Small image as inline base64
          parts.push({
            inlineData: {
              mimeType: file.mimeType,
              data: file.inlineData,
            },
          })
        }
      }

      if (text.trim()) {
        parts.push({ text: text.trim() })
      }

      if (parts.length === 0) return

      // Add user message to display
      const userMessage: Message = {
        id: generateId(),
        role: 'user',
        content: text.trim(),
        file,
        timestamp: new Date(),
      }

      // Prepare streaming assistant placeholder
      const assistantId = generateId()
      const assistantPlaceholder: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        isStreaming: true,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMessage, assistantPlaceholder])
      setIsLoading(true)

      try {
        const result = await chatRef.current.sendMessageStream(parts)

        let fullContent = ''

        for await (const chunk of result.stream) {
          const chunkText = chunk.text()
          fullContent += chunkText

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: fullContent } : m
            )
          )
        }

        // Finalize streaming message
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, isStreaming: false } : m
          )
        )
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'An unexpected error occurred'

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: `Sorry, something went wrong: ${errorMessage}`,
                  isStreaming: false,
                  error: true,
                }
              : m
          )
        )

        setError(errorMessage)
      } finally {
        setIsLoading(false)
      }
    },
    [isLoading]
  )

  const clearChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE])
    setError(null)
    setIsLoading(false)

    // Reinitialize chat session to clear Gemini history
    if (settings.apiKey) {
      try {
        const model = createGeminiModel(settings)
        chatRef.current = startChat(model)
      } catch {
        chatRef.current = null
      }
    }
  }, [settings])

  return { messages, isLoading, error, sendMessage, clearChat }
}
