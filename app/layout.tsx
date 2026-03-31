import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Kitchen Vision — AI Recipe Suggestions',
  description: 'Point your camera at your fridge or kitchen and get instant recipe suggestions powered by Gemini AI.',
  keywords: ['recipe', 'AI', 'kitchen', 'cooking', 'Gemini', 'fridge'],
  authors: [{ name: 'Kitchen Vision' }],
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
  },
  openGraph: {
    title: 'Kitchen Vision',
    description: 'AI-powered recipe suggestions from your kitchen',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0a0a0a',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Kitchen Vision" />
      </head>
      <body className={`${inter.className} bg-[#0a0a0a] text-gray-100 antialiased`}>
        <main className="h-[100dvh] overflow-hidden">
          {children}
        </main>
      </body>
    </html>
  )
}
