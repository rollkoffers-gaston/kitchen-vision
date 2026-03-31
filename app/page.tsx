'use client'

import { useState, useEffect } from 'react'
import { ChatInterface } from '@/components/ChatInterface'
import { SettingsModal } from '@/components/SettingsModal'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { DEFAULT_MODEL } from '@/lib/gemini'
import type { Settings } from '@/types'

const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  model: DEFAULT_MODEL,
  allergies: '',
  restrictions: '',
}

export default function Home() {
  const [storedSettings, setStoredSettings, isLoaded] = useLocalStorage<Settings>(
    'kitchen-vision-settings',
    DEFAULT_SETTINGS
  )
  const [showSettings, setShowSettings] = useState(false)

  // Show settings modal if no API key on first load
  useEffect(() => {
    if (isLoaded && !storedSettings.apiKey) {
      setShowSettings(true)
    }
  }, [isLoaded, storedSettings.apiKey])

  function handleSaveSettings(newSettings: Settings) {
    setStoredSettings(newSettings)
    setShowSettings(false)
  }

  // Don't render until localStorage is hydrated to avoid flash
  if (!isLoaded) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0a0a0a]">
        <div className="flex flex-col items-center gap-3">
          <div className="text-4xl">🍳</div>
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-[#0a0a0a]">
      <ChatInterface
        settings={storedSettings}
        onOpenSettings={() => setShowSettings(true)}
      />

      {showSettings && (
        <SettingsModal
          settings={storedSettings}
          onSave={handleSaveSettings}
          onClose={() => {
            if (storedSettings.apiKey) setShowSettings(false)
          }}
          isFirstRun={!storedSettings.apiKey}
        />
      )}
    </div>
  )
}
