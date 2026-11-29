import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'

let toastQueue = []
let listeners  = []

export function showToast(message, type = 'info', duration = 4000) {
  const id   = Date.now() + Math.random()
  const item = { id, message, type, duration }
  toastQueue = [...toastQueue, item]
  listeners.forEach((fn) => fn([...toastQueue]))
  setTimeout(() => {
    toastQueue = toastQueue.filter((t) => t.id !== id)
    listeners.forEach((fn) => fn([...toastQueue]))
  }, duration)
}

const icons = {
  success: <CheckCircle size={18} className="text-green-400 shrink-0" />,
  error:   <XCircle    size={18} className="text-red-400   shrink-0" />,
  info:    <Info       size={18} className="text-violet-400 shrink-0" />,
}

const borders = {
  success: 'border-green-500/30',
  error:   'border-red-500/30',
  info:    'border-violet-500/30',
}

export default function Toast() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    listeners.push(setToasts)
    return () => { listeners = listeners.filter((fn) => fn !== setToasts) }
  }, [])

  if (!toasts.length) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 glass-card border ${borders[t.type] || borders.info}
            px-4 py-3 shadow-2xl pointer-events-auto animate-slide-in-right`}
        >
          {icons[t.type] || icons.info}
          <p className="text-sm text-zinc-200 leading-snug flex-1">{t.message}</p>
          <button
            onClick={() => {
              toastQueue = toastQueue.filter((x) => x.id !== t.id)
              setToasts([...toastQueue])
            }}
            className="text-zinc-500 hover:text-zinc-300 transition-colors mt-0.5"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
