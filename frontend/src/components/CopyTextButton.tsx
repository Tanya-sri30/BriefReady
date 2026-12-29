import { useEffect, useRef, useState } from 'react'
import { copyTextToClipboard } from '../services/clipboard'

type CopyTextButtonProps = {
  id: string
  label: string
  text: string
}

type CopyFeedback =
  | { status: 'success'; message: 'Copied!' }
  | { status: 'failure'; message: string; manualText: string }
  | null

export function CopyTextButton({ id, label, text }: CopyTextButtonProps) {
  const [feedback, setFeedback] = useState<CopyFeedback>(null)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requestNumber = useRef(0)
  const manualCopyRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => () => {
    requestNumber.current += 1
    if (feedbackTimer.current !== null) {
      clearTimeout(feedbackTimer.current)
    }
  }, [])

  async function handleCopy() {
    requestNumber.current += 1
    const currentRequest = requestNumber.current
    if (feedbackTimer.current !== null) {
      clearTimeout(feedbackTimer.current)
      feedbackTimer.current = null
    }

    setFeedback(null)
    const copied = await copyTextToClipboard(text)
    if (currentRequest !== requestNumber.current) {
      return
    }

    if (copied) {
      setFeedback({ status: 'success', message: 'Copied!' })
      feedbackTimer.current = setTimeout(() => {
        setFeedback(null)
        feedbackTimer.current = null
      }, 2500)
      return
    }

    setFeedback({
      status: 'failure',
      message: 'Automatic copy failed. The text is selected below for manual copying.',
      manualText: text,
    })
    requestAnimationFrame(() => {
      if (currentRequest === requestNumber.current) {
        manualCopyRef.current?.focus()
        manualCopyRef.current?.select()
      }
    })
  }

  return (
    <div className="min-w-0">
      <button
        className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:w-auto"
        onClick={handleCopy}
        type="button"
      >
        {label}
      </button>

      <p
        aria-atomic="true"
        aria-live="polite"
        className={`mt-2 min-h-5 text-xs ${
          feedback?.status === 'failure' ? 'text-rose-700' : 'text-emerald-700'
        }`}
        role="status"
      >
        {feedback?.message ?? ''}
      </p>

      {feedback?.status === 'failure' && (
        <div className="mt-2 min-w-0">
          <label
            className="mb-1 block text-xs font-medium text-slate-700"
            htmlFor={`${id}-manual-copy`}
          >
            Copy manually ({label.toLowerCase().replace(/^copy\s+/, '')})
          </label>
          <textarea
            className="min-h-24 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            id={`${id}-manual-copy`}
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            ref={manualCopyRef}
            value={feedback.manualText}
          />
          <p className="mt-1 text-xs leading-5 text-slate-600">
            Press Ctrl+C (or Command+C on Mac) to copy the selected text.
          </p>
        </div>
      )}
    </div>
  )
}
