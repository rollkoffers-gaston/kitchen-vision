'use client'

import { useState, useEffect } from 'react'
import { DEFAULT_MODEL } from '@/lib/gemini'
import type { Settings } from '@/types'

interface SettingsModalProps {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose?: () => void
  isFirstRun?: boolean
}

export function SettingsModal({ settings, onSave, onClose, isFirstRun = false }: SettingsModalProps) {
  const [form, setForm] = useState<Settings>(settings)
  const [showKey, setShowKey] = useState(false)
  const [errors, setErrors] = useState<Partial<Settings>>({})

  useEffect(() => {
    setForm(settings)
  }, [settings])

  function validate(): boolean {
    const newErrors: Partial<Settings> = {}
    if (!form.apiKey.trim()) {
      newErrors.apiKey = 'API key is required'
    } else if (!form.apiKey.trim().startsWith('AI') && form.apiKey.trim().length < 20) {
      newErrors.apiKey = 'This doesn\'t look like a valid Gemini API key'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    onSave({
      apiKey: form.apiKey.trim(),
      model: form.model.trim() || DEFAULT_MODEL,
      allergies: form.allergies.trim(),
      restrictions: form.restrictions.trim(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (!isFirstRun && e.target === e.currentTarget) onClose?.()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full sm:max-w-md bg-[#1c1c1e] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-white/10 animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/10">
          <div>
            <h2 id="settings-title" className="text-xl font-semibold text-white">
              {isFirstRun ? '👋 Welcome to Kitchen Vision' : '⚙️ Settings'}
            </h2>
            {isFirstRun && (
              <p className="mt-1 text-sm text-gray-400">
                Enter your Gemini API key to get started.
              </p>
            )}
          </div>
          {!isFirstRun && onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              aria-label="Close settings"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          {/* API Key */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Gemini API Key <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={form.apiKey}
                onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
                placeholder="AIza..."
                className={`w-full bg-[#2c2c2e] text-white placeholder-gray-500 rounded-xl px-4 py-3 pr-12 text-sm border focus:outline-none focus:ring-2 transition-colors ${
                  errors.apiKey
                    ? 'border-red-500 focus:ring-red-500/50'
                    : 'border-white/10 focus:ring-blue-500/50 focus:border-blue-500/50'
                }`}
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            {errors.apiKey && (
              <p className="mt-1 text-xs text-red-400">{errors.apiKey}</p>
            )}
            <p className="mt-1.5 text-xs text-gray-500">
              Get your free API key at{' '}
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline"
              >
                aistudio.google.com
              </a>
              . Stored locally in your browser only.
            </p>
          </div>

          {/* Model */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Model
            </label>
            <input
              type="text"
              value={form.model}
              onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
              placeholder={DEFAULT_MODEL}
              className="w-full bg-[#2c2c2e] text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-colors"
              spellCheck={false}
            />
            <p className="mt-1 text-xs text-gray-500">
              Default: {DEFAULT_MODEL}. Must support video/image analysis.
            </p>
          </div>

          {/* Allergies */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              🚫 Allergies / Intolerances
            </label>
            <input
              type="text"
              value={form.allergies}
              onChange={(e) => setForm((f) => ({ ...f, allergies: e.target.value }))}
              placeholder="e.g. peanuts, shellfish, gluten, lactose"
              className="w-full bg-[#2c2c2e] text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-colors"
            />
          </div>

          {/* Dietary Restrictions */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              🥗 Dietary Restrictions
            </label>
            <input
              type="text"
              value={form.restrictions}
              onChange={(e) => setForm((f) => ({ ...f, restrictions: e.target.value }))}
              placeholder="e.g. vegetarian, vegan, keto, halal, kosher"
              className="w-full bg-[#2c2c2e] text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-colors"
            />
            <p className="mt-1 text-xs text-gray-500">
              These are automatically included in every recipe request.
            </p>
          </div>

          {/* Save */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 active:scale-[0.98] transition-all duration-150 shadow-lg shadow-blue-900/30"
          >
            {isFirstRun ? 'Get Started' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  )
}
