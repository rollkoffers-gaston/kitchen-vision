import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ChatMessage } from '@/components/ChatMessage'
import type { Message } from '@/types'

function makeMessage(overrides: Partial<Message>): Message {
  return {
    id: 'test-id',
    role: 'user',
    content: 'Hello',
    timestamp: new Date('2024-01-01T12:00:00'),
    ...overrides,
  }
}

describe('ChatMessage', () => {
  describe('user messages', () => {
    it('renders user message text', () => {
      render(<ChatMessage message={makeMessage({ role: 'user', content: 'What can I cook?' })} />)
      expect(screen.getByText('What can I cook?')).toBeInTheDocument()
    })

    it('has correct aria label for user message', () => {
      render(<ChatMessage message={makeMessage({ role: 'user' })} />)
      expect(screen.getByRole('article', { name: 'Your message' })).toBeInTheDocument()
    })

    it('renders user message in a bubble on the right', () => {
      const { container } = render(
        <ChatMessage message={makeMessage({ role: 'user', content: 'Test' })} />
      )
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper.className).toContain('justify-end')
    })
  })

  describe('assistant messages', () => {
    it('renders assistant message text', () => {
      render(
        <ChatMessage
          message={makeMessage({
            role: 'assistant',
            content: 'Here are some recipe suggestions.',
          })}
        />
      )
      expect(screen.getByText(/Here are some recipe suggestions/)).toBeInTheDocument()
    })

    it('has correct aria label for assistant message', () => {
      render(<ChatMessage message={makeMessage({ role: 'assistant' })} />)
      expect(screen.getByRole('article', { name: 'Kitchen Vision response' })).toBeInTheDocument()
    })

    it('shows streaming cursor while isStreaming=true', () => {
      const { container } = render(
        <ChatMessage
          message={makeMessage({
            role: 'assistant',
            content: 'Loading...',
            isStreaming: true,
          })}
        />
      )
      // The streaming cursor is an aria-hidden span
      const cursor = container.querySelector('[aria-hidden="true"]')
      expect(cursor).toBeTruthy()
    })

    it('shows "Thinking..." label when streaming', () => {
      render(
        <ChatMessage
          message={makeMessage({
            role: 'assistant',
            content: 'Partial response',
            isStreaming: true,
          })}
        />
      )
      expect(screen.getByText('Thinking...')).toBeInTheDocument()
    })

    it('renders recipe card HTML safely', () => {
      const html = `<div class="recipe-card"><div class="recipe-card-title">Pasta</div></div>`
      render(
        <ChatMessage
          message={makeMessage({
            role: 'assistant',
            content: html,
          })}
        />
      )
      expect(screen.getByText('Pasta')).toBeInTheDocument()
    })

    it('does not render script tags from AI content', () => {
      const malicious = `<p>Safe content</p><script>window.hacked = true</script>`
      const { container } = render(
        <ChatMessage
          message={makeMessage({
            role: 'assistant',
            content: malicious,
          })}
        />
      )
      const scripts = container.querySelectorAll('script')
      expect(scripts).toHaveLength(0)
      // @ts-expect-error checking for XSS
      expect(window.hacked).toBeUndefined()
    })
  })

  describe('file attachments', () => {
    it('renders video attachment with controls', () => {
      render(
        <ChatMessage
          message={makeMessage({
            role: 'user',
            content: '',
            file: {
              name: 'kitchen.webm',
              mimeType: 'video/webm',
              previewUrl: 'blob:test',
              size: 1024,
            },
          })}
        />
      )
      const video = document.querySelector('video')
      expect(video).not.toBeNull()
    })
  })

  describe('timestamp', () => {
    it('displays a formatted timestamp', () => {
      const date = new Date('2024-06-15T14:30:00')
      render(<ChatMessage message={makeMessage({ timestamp: date })} />)
      // Time format varies by locale but should contain some digits
      const timeEl = screen.getByText(/\d{1,2}:\d{2}/)
      expect(timeEl).toBeInTheDocument()
    })
  })
})
