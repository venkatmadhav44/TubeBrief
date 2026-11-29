import { useState, useCallback } from 'react'
import { Link2 } from 'lucide-react'
import Navbar               from '../components/dashboard/Navbar'
import UrlInputBar          from '../components/dashboard/UrlInputBar'
import VideoPreviewCard     from '../components/dashboard/VideoPreviewCard'
import SummaryPanel         from '../components/dashboard/SummaryPanel'
import SkeletonLoader       from '../components/dashboard/SkeletonLoader'
import VideoHistorySidebar  from '../components/dashboard/VideoHistorySidebar'
import { showToast }        from '../components/ui/Toast'
import client               from '../api/client'

export default function DashboardPage() {
  const [video,        setVideo]        = useState(null)
  const [currentUrl,   setCurrentUrl]   = useState('')
  const [loading,      setLoading]      = useState(false)
  const [summary,      setSummary]      = useState(null)
  const [summarizing,  setSummarizing]  = useState(false)
  const [summaryStyle, setSummaryStyle] = useState('concise')
  const [historyKey,   setHistoryKey]   = useState(0) // bump to re-fetch sidebar

  const fetchVideo = useCallback(async (url) => {
    setLoading(true)
    setVideo(null)
    setSummary(null)
    setCurrentUrl(url)
    try {
      const res = await client.post('/video/preview', { url })
      setVideo(res.data)
      setHistoryKey((k) => k + 1) // refresh sidebar
    } catch (err) {
      showToast(err.message || 'Failed to fetch video', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSummarize = useCallback(
    async (styleOverride = summaryStyle, forceRefresh = false) => {
      if (!video) return
      const targetUrl = currentUrl || `https://www.youtube.com/watch?v=${video.video_id}`
      setSummaryStyle(styleOverride)
      setSummarizing(true)
      try {
        const res = await client.post(
          '/video/summarize',
          { url: targetUrl, style: styleOverride, force_refresh: forceRefresh },
          { timeout: 60000 }
        )
        setSummary(res.data)
        showToast(res.data.cached ? 'Loaded saved summary' : 'AI summary generated!', 'success')
      } catch (err) {
        showToast(err.message || 'Failed to summarize video', 'error')
      } finally {
        setSummarizing(false)
      }
    },
    [video, currentUrl, summaryStyle]
  )

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">

        {/* ── Hero section ─────────────────────────────────────── */}
        <div className="text-center mb-10 animate-fade-in">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest
            text-violet-400 bg-violet-500/10 border border-violet-500/25 px-3 py-1.5 rounded-full mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse-soft" />
            TubeBrief AI Studio
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-100 leading-tight">
            Drop any YouTube link,<br />
            <span className="gradient-text">get instant insights</span>
          </h1>
          <p className="mt-3 text-zinc-500 text-base max-w-xl mx-auto">
            Paste a YouTube URL below to preview the video, generate a structured AI summary,
            or download it in HD.
          </p>
        </div>

        {/* ── URL Input ────────────────────────────────────────── */}
        <div className="mb-10">
          <UrlInputBar onFetch={fetchVideo} loading={loading} />
        </div>

        {/* ── Main content area ────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* Video / skeleton / empty state */}
          <div className="flex-1 min-w-0">
            {loading && <SkeletonLoader />}

            {!loading && video && (
              <>
                <VideoPreviewCard
                  video={video}
                  videoUrl={currentUrl}
                  onSummarize={() => handleSummarize(summaryStyle, false)}
                  summarizing={summarizing}
                />
                <SummaryPanel
                  summary={summary}
                  loading={summarizing}
                  activeStyle={summaryStyle}
                  onSelectStyle={(style) => handleSummarize(style, false)}
                  onRegenerate={() => handleSummarize(summaryStyle, true)}
                />
              </>
            )}

            {!loading && !video && (
              <div className="w-full max-w-3xl mx-auto">
                <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40
                  flex flex-col items-center justify-center py-20 px-6 gap-4 animate-fade-in">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, rgba(220,38,38,0.15), rgba(124,58,237,0.15))',
                             border: '1px solid rgba(124,58,237,0.2)' }}>
                    <Link2 size={22} className="text-zinc-500" />
                  </div>
                  <div className="text-center">
                    <p className="text-zinc-400 font-medium">No video loaded yet</p>
                    <p className="text-zinc-600 text-sm mt-1">Paste a YouTube URL above to get started</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                    {[
                      'youtube.com/watch?v=...',
                      'youtu.be/...',
                      'youtube.com/shorts/...',
                    ].map((ex) => (
                      <span key={ex} className="text-xs text-zinc-600 bg-zinc-800 px-2.5 py-1 rounded-full font-mono">
                        {ex}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* History sidebar */}
          <VideoHistorySidebar
            key={historyKey}
            onSelectUrl={fetchVideo}
          />
        </div>
      </main>
    </div>
  )
}
