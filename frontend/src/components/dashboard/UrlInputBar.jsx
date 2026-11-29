import { useState, useRef, useCallback } from 'react'
import { Link2, Search, X } from 'lucide-react'
import Button from '../ui/Button'

const YOUTUBE_REGEX = /(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w\-]{11}/

export default function UrlInputBar({ onFetch, loading }) {
  const [url, setUrl]         = useState('')
  const [isValid, setIsValid] = useState(null) // null=untouched, true, false
  const inputRef              = useRef(null)

  const validate = (val) => YOUTUBE_REGEX.test(val.trim())

  const handleChange = (e) => {
    const val = e.target.value
    setUrl(val)
    if (!val) { setIsValid(null); return }
    setIsValid(validate(val))
  }

  const handlePaste = useCallback((e) => {
    // Auto-fetch when user pastes a valid URL
    const pasted = e.clipboardData.getData('text')
    if (validate(pasted)) {
      setUrl(pasted)
      setIsValid(true)
      setTimeout(() => onFetch(pasted), 100) // let state settle
    }
  }, [onFetch])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!url.trim() || !isValid) return
    onFetch(url.trim())
  }

  const clear = () => { setUrl(''); setIsValid(null); inputRef.current?.focus() }

  const borderColor =
    isValid === null ? 'border-zinc-700 focus-within:border-violet-500' :
    isValid           ? 'border-green-500/60' : 'border-red-500/60'

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      {/* Input bar */}
      <div className={`flex items-center gap-0 bg-zinc-900 border ${borderColor} rounded-2xl overflow-hidden transition-all duration-300 shadow-lg focus-within:shadow-violet-500/10`}>
        <div className="pl-4 text-zinc-500 shrink-0">
          <Link2 size={18} />
        </div>

        <input
          ref={inputRef}
          type="url"
          id="youtube-url-input"
          value={url}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="Paste a YouTube URL — youtube.com/watch?v=... or youtu.be/..."
          aria-label="YouTube URL"
          className="flex-1 bg-transparent px-3 py-4 text-zinc-100 placeholder-zinc-600
            text-sm sm:text-base outline-none min-w-0"
          disabled={loading}
          autoComplete="off"
        />

        {url && (
          <button
            type="button"
            onClick={clear}
            className="p-2 mr-1 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800 transition-colors shrink-0"
            aria-label="Clear input"
          >
            <X size={16} />
          </button>
        )}

        <div className="pr-2 shrink-0">
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            disabled={!isValid}
            id="fetch-video-btn"
          >
            <Search size={15} />
            <span className="hidden sm:inline">Fetch Video</span>
            <span className="sm:hidden">Fetch</span>
          </Button>
        </div>
      </div>

      {/* Validation hint */}
      {isValid === false && (
        <p className="mt-2 text-xs text-red-400 text-center animate-fade-in">
          Please enter a valid YouTube URL (watch, shorts, or youtu.be links)
        </p>
      )}
      {isValid === true && !loading && (
        <p className="mt-2 text-xs text-green-400 text-center animate-fade-in">
          ✓ Valid YouTube URL — click Fetch Video or it will auto-load
        </p>
      )}
    </form>
  )
}
