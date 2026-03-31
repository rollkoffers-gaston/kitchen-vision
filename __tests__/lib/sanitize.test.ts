import { describe, it, expect } from 'vitest'
import { containsHTML, textToHTML } from '@/lib/sanitize'

// Note: sanitizeHTML uses DOMPurify which requires the browser DOM.
// The core behavior is tested via containsHTML and textToHTML (pure functions).

describe('containsHTML', () => {
  it('returns true for strings containing HTML tags', () => {
    expect(containsHTML('<p>Hello</p>')).toBe(true)
    expect(containsHTML('<div class="recipe-card">')).toBe(true)
    expect(containsHTML('<strong>bold</strong>')).toBe(true)
  })

  it('returns false for plain text', () => {
    expect(containsHTML('Hello world')).toBe(false)
    expect(containsHTML('No tags here!')).toBe(false)
    expect(containsHTML('')).toBe(false)
  })

  it('returns true for partial HTML', () => {
    expect(containsHTML('Some text <br/> more text')).toBe(true)
  })
})

describe('textToHTML', () => {
  it('wraps paragraphs in <p> tags', () => {
    const result = textToHTML('Hello world')
    expect(result).toContain('<p>')
    expect(result).toContain('Hello world')
    expect(result).toContain('</p>')
  })

  it('splits on double newlines', () => {
    const result = textToHTML('Para one\n\nPara two')
    expect(result).toContain('<p>Para one</p>')
    expect(result).toContain('<p>Para two</p>')
  })

  it('converts single newlines to <br/>', () => {
    const result = textToHTML('Line one\nLine two')
    expect(result).toContain('Line one<br/>Line two')
  })

  it('converts **bold** to <strong>', () => {
    const result = textToHTML('This is **important**.')
    expect(result).toContain('<strong>important</strong>')
  })

  it('handles empty string', () => {
    expect(textToHTML('')).toBe('')
  })
})
