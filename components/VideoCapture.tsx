'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

interface VideoCaptureProps {
  onCapture: (file: File) => void
  onClose: () => void
}

const MAX_RECORDING_SECONDS = 5 * 60 // 5 minutes

function getPreferredMimeType(): string {
  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ]
  for (const type of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type
    }
  }
  return 'video/webm'
}

export function VideoCapture({ onCapture, onClose }: VideoCaptureProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const previewVideoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Start camera preview on mount
  useEffect(() => {
    startCamera()
    return () => {
      stopEverything()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function startCamera() {
    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError('Camera access denied. Please allow camera access and try again.')
        } else if (err.name === 'NotFoundError') {
          setError('No camera found on this device.')
        } else {
          setError(`Camera error: ${err.message}`)
        }
      } else {
        setError('Failed to access camera.')
      }
    }
  }

  function stopEverything() {
    if (timerRef.current) clearInterval(timerRef.current)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  const startRecording = useCallback(() => {
    if (!streamRef.current) return

    const mimeType = getPreferredMimeType()
    chunksRef.current = []

    try {
      const recorder = new MediaRecorder(streamRef.current, { mimeType })
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType })
        setRecordedBlob(blob)
        setIsPreviewing(true)
        setIsRecording(false)

        // Show preview of recorded video
        const url = URL.createObjectURL(blob)
        if (previewVideoRef.current) {
          previewVideoRef.current.src = url
        }
      }

      recorder.start(100) // collect data every 100ms
      setIsRecording(true)
      setElapsedSeconds(0)

      // Timer
      timerRef.current = setInterval(() => {
        setElapsedSeconds((s) => {
          if (s + 1 >= MAX_RECORDING_SECONDS) {
            stopRecording()
          }
          return s + 1
        })
      }, 1000)
    } catch (err) {
      setError(`Recording error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
  }, [])

  function handleConfirm() {
    if (!recordedBlob) return
    const mimeType = recordedBlob.type || 'video/webm'
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm'
    const file = new File([recordedBlob], `kitchen-recording.${ext}`, { type: mimeType })
    stopEverything()
    onCapture(file)
  }

  function handleRetake() {
    setRecordedBlob(null)
    setIsPreviewing(false)
    setElapsedSeconds(0)
    if (previewVideoRef.current) {
      URL.revokeObjectURL(previewVideoRef.current.src)
      previewVideoRef.current.src = ''
    }
    startCamera()
  }

  function handleClose() {
    stopEverything()
    onClose()
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const remaining = MAX_RECORDING_SECONDS - elapsedSeconds
  const isNearLimit = remaining <= 30 && isRecording

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Camera recording"
    >
      {/* Camera / Preview Video */}
      <div className="relative flex-1 overflow-hidden">
        {/* Live camera feed */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${isPreviewing ? 'hidden' : ''}`}
        />

        {/* Recorded video preview */}
        <video
          ref={previewVideoRef}
          controls
          playsInline
          className={`absolute inset-0 w-full h-full object-contain bg-black ${!isPreviewing ? 'hidden' : ''}`}
        />

        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center text-white backdrop-blur-sm"
          aria-label="Close camera"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Recording timer */}
        {isRecording && (
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className={`text-sm font-mono font-semibold ${isNearLimit ? 'text-red-400' : 'text-white'}`}>
              {formatTime(elapsedSeconds)}
            </span>
            {isNearLimit && (
              <span className="text-xs text-red-400">{formatTime(remaining)} left</span>
            )}
          </div>
        )}

        {/* Error display */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-8 bg-black/80">
            <div className="text-center space-y-4">
              <div className="text-4xl">📷</div>
              <p className="text-white text-sm">{error}</p>
              <button
                onClick={handleClose}
                className="px-6 py-2 rounded-full bg-white/20 text-white text-sm hover:bg-white/30 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Preview overlay */}
        {isPreviewing && (
          <div className="absolute top-4 left-4 z-10">
            <span className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-xs text-white font-medium">
              Preview — {formatTime(elapsedSeconds)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="relative z-10 bg-black px-8 py-8 flex items-center justify-center gap-8">
        {!isPreviewing ? (
          <>
            {/* Spacer */}
            <div className="w-12" />

            {/* Record / Stop button */}
            {!isRecording ? (
              <button
                onClick={startRecording}
                disabled={!!error || !streamRef.current}
                className="w-20 h-20 rounded-full border-4 border-white bg-transparent flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
                aria-label="Start recording"
              >
                <span className="w-14 h-14 rounded-full bg-red-500 shadow-lg shadow-red-900/50" />
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="w-20 h-20 rounded-full border-4 border-white bg-transparent flex items-center justify-center active:scale-95 transition-transform"
                aria-label="Stop recording"
              >
                <span className="w-10 h-10 rounded-md bg-white shadow-lg" />
              </button>
            )}

            {/* Flip camera (placeholder) */}
            <div className="w-12" />
          </>
        ) : (
          <>
            {/* Retake */}
            <button
              onClick={handleRetake}
              className="flex flex-col items-center gap-1 text-white opacity-80 hover:opacity-100 transition-opacity"
              aria-label="Retake video"
            >
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <span className="text-xs">Retake</span>
            </button>

            {/* Use video */}
            <button
              onClick={handleConfirm}
              className="flex flex-col items-center gap-1"
              aria-label="Use this recording"
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/50">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="text-xs text-white font-medium">Use Video</span>
            </button>
          </>
        )}
      </div>

      {/* Max duration hint */}
      {!isRecording && !isPreviewing && !error && (
        <p className="absolute bottom-2 left-0 right-0 text-center text-xs text-gray-600 pb-1">
          Max 5 minutes
        </p>
      )}
    </div>
  )
}
