import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useLocalStorage } from '@/hooks/useLocalStorage'

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('returns the initial value when localStorage is empty', async () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'default'))
    // Wait for the effect to run
    await act(async () => {})
    expect(result.current[0]).toBe('default')
  })

  it('returns true for isLoaded after mount', async () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'default'))
    await act(async () => {})
    expect(result.current[2]).toBe(true)
  })

  it('reads an existing value from localStorage', async () => {
    localStorage.setItem('existing-key', JSON.stringify('stored-value'))
    const { result } = renderHook(() => useLocalStorage('existing-key', 'default'))
    await act(async () => {})
    expect(result.current[0]).toBe('stored-value')
  })

  it('writes a new value to localStorage', async () => {
    const { result } = renderHook(() => useLocalStorage<string>('write-key', ''))
    await act(async () => {})

    act(() => {
      result.current[1]('new-value')
    })

    expect(result.current[0]).toBe('new-value')
    expect(JSON.parse(localStorage.getItem('write-key') ?? '')).toBe('new-value')
  })

  it('supports updater function', async () => {
    localStorage.setItem('counter-key', JSON.stringify(5))
    const { result } = renderHook(() => useLocalStorage('counter-key', 0))
    await act(async () => {})

    act(() => {
      result.current[1]((prev) => (prev as number) + 1)
    })

    expect(result.current[0]).toBe(6)
    expect(JSON.parse(localStorage.getItem('counter-key') ?? '')).toBe(6)
  })

  it('stores objects correctly', async () => {
    const { result } = renderHook(() =>
      useLocalStorage('obj-key', { apiKey: '', model: 'default' })
    )
    await act(async () => {})

    act(() => {
      result.current[1]({ apiKey: 'test-key-123', model: 'gemini-2.0-flash' })
    })

    const stored = JSON.parse(localStorage.getItem('obj-key') ?? '{}')
    expect(stored.apiKey).toBe('test-key-123')
    expect(stored.model).toBe('gemini-2.0-flash')
  })

  it('handles corrupt localStorage data gracefully', async () => {
    localStorage.setItem('bad-key', 'not-valid-json{{{')
    const { result } = renderHook(() => useLocalStorage('bad-key', 'fallback'))
    await act(async () => {})
    // Should fall back to initial value without throwing
    expect(result.current[0]).toBe('fallback')
    expect(result.current[2]).toBe(true) // still loaded
  })
})
