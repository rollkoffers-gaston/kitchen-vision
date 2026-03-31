/**
 * Sanitize HTML content before rendering.
 * Uses DOMPurify in the browser; returns the raw string during SSR (static build).
 */
export function sanitizeHTML(html: string): string {
  if (typeof window === 'undefined') {
    // SSR / static build — strip all tags as a safe fallback
    return html.replace(/<[^>]*>/g, '')
  }

  // Dynamic import to avoid SSR issues
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const DOMPurify = require('dompurify')

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'div', 'span', 'h1', 'h2', 'h3', 'h4', 'p',
      'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: ['class', 'style', 'id'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover', 'href', 'src'],
  })
}

/** Check if a string contains HTML tags */
export function containsHTML(content: string): boolean {
  return /<[a-z][\s\S]*>/i.test(content)
}

/** Convert plain text with newlines to simple HTML paragraphs */
export function textToHTML(text: string): string {
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((para) => {
      // Handle markdown-style bold (**text**)
      const withBold = para.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      return `<p>${withBold.replace(/\n/g, '<br/>')}</p>`
    })
    .join('')
}
