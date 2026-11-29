import { useEffect, useState } from 'react'
import { Download, Film, Music, CheckCircle2, AlertCircle } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Spinner from '../ui/Spinner'
import { showToast } from '../ui/Toast'
import client from '../../api/client'

export default function DownloadModal({ isOpen, onClose, videoUrl, videoTitle }) {
  const [formatsData, setFormatsData] = useState(null)
  const [loadingFormats, setLoadingFormats] = useState(false)
  const [selected, setSelected] = useState('720p')
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !videoUrl) return
    let cancelled = false
    setLoadingFormats(true)
    setError('')
    client
      .post('/video/formats', { url: videoUrl })
      .then((res) => {
        if (cancelled) return
        setFormatsData(res.data)
        const firstAvailable = res.data.options?.find((o) => o.available)
        if (firstAvailable) {
          setSelected(res.data.options.some((o) => o.choice === '720p' && o.available) ? '720p' : firstAvailable.choice)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load download formats')
      })
      .finally(() => {
        if (!cancelled) setLoadingFormats(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, videoUrl])

  const handleDownload = async () => {
    if (!videoUrl) return
    setDownloading(true)
    setError('')
    try {
      const res = await client.post(
        '/video/download',
        { url: videoUrl, format_choice: selected },
        { responseType: 'blob', timeout: 180000 }
      )

      // Extract filename from Content-Disposition if available
      const disp = res.headers['content-disposition'] || ''
      const match = disp.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)
      const opt = formatsData?.options?.find((o) => o.choice === selected)
      const fallbackExt = opt?.ext || 'mp4'
      const safeTitle = (videoTitle || 'tubebrief-video').replace(/[\\/*?:"<>|]+/g, '').slice(0, 60)
      const filename = match ? decodeURIComponent(match[1]) : `${safeTitle}.${fallbackExt}`

      const blobUrl = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)

      showToast(`Downloaded ${filename}`, 'success')
      onClose()
    } catch (err) {
      let msg = err.message || 'Download failed'
      // If Axios returned a Blob error payload, try reading JSON detail
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text()
          const parsed = JSON.parse(text)
          if (parsed?.detail) msg = parsed.detail
        } catch {
          // keep fallback msg
        }
      }
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={downloading ? () => {} : onClose} title="Download Video or Audio">
      <div className="space-y-4">
        <p className="text-xs text-zinc-400 line-clamp-1">{videoTitle}</p>

        {loadingFormats ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <Spinner size={24} className="text-violet-400" />
            <p className="text-sm">Checking available resolutions…</p>
          </div>
        ) : formatsData?.options ? (
          <div className="space-y-2">
            {formatsData.options.map((opt) => {
              const isAudio = opt.choice === 'mp3'
              const isSelected = selected === opt.choice
              return (
                <button
                  key={opt.choice}
                  type="button"
                  disabled={!opt.available || downloading}
                  onClick={() => setSelected(opt.choice)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-violet-500/15 border-violet-500/60 text-zinc-100'
                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                      {isAudio ? <Music size={15} className="text-red-400" /> : <Film size={15} className="text-violet-400" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{opt.label}</p>
                      {opt.note && <p className="text-[11px] text-zinc-500 truncate">{opt.note}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {opt.filesize_mb && (
                      <span className="text-xs text-zinc-400 font-mono">~{opt.filesize_mb} MB</span>
                    )}
                    {isSelected && <CheckCircle2 size={16} className="text-violet-400" />}
                  </div>
                </button>
              )
            })}
          </div>
        ) : null}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
            <AlertCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-400">{error}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={downloading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleDownload}
            loading={downloading}
            disabled={loadingFormats || !formatsData}
          >
            <Download size={15} />
            {downloading ? 'Preparing file…' : 'Download Now'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
