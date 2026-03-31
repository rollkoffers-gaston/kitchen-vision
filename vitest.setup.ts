import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock next/font/google (not available in test env)
vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter', style: { fontFamily: 'Inter' } }),
}))

// Mock navigator.mediaDevices
Object.defineProperty(global.navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    }),
  },
})

// Mock MediaRecorder
global.MediaRecorder = class MockMediaRecorder {
  state: string = 'inactive'
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  static isTypeSupported = vi.fn(() => true)
  start = vi.fn(() => { this.state = 'recording' })
  stop = vi.fn(() => {
    this.state = 'inactive'
    this.onstop?.()
  })
  addEventListener = vi.fn()
  removeEventListener = vi.fn()
} as unknown as typeof MediaRecorder

// Mock crypto.randomUUID
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => Math.random().toString(36).slice(2),
  },
})
