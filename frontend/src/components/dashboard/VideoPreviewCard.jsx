import { useState } from 'react'
import {
  Play, Image, Clock, Eye, Tv2, Sparkles, Download, ExternalLink
} from 'lucide-react'
import Button from '../ui/Button'
import DownloadModal from './DownloadModal'

function formatViews(n) {
  if (!n) return 'N/A'
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B views`
  if (n >= 1_000_000)     return `${(n / 1_000_000).toFixed(1)}M views`
  if (n >= 1_000)         return `${(n / 1_000).toFixed(1)}K views`
  return `${n} views`
}

export default function VideoPreviewCard({ video, videoUrl, onSummarize, summarizing = false }) {
  const [showEmbed, setShowEmbed]       = useState(false)
  const [showDownload, setShowDownload] = useState(false)

  if (!video) return null

  const resolvedUrl = videoUrl || `https://www.youtube.com/watch?v=${video.video_id}`

  return (
    <>
      <div className="w-full max-w-3xl mx-auto rounded-2xl overflow-hidden border border-zinc-800
        bg-zinc-900 shadow-2xl animate-slide-up">

        {/* ── Media area ──────────────────────────────────────────── */}
        <div className="relative group" style={{ aspectRatio: '16/9' }}>
          {showEmbed ? (
            <iframe
              className="yt-iframe"
              src={`${video.embed_url}?autoplay=1&rel=0&modestbranding=1`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ width: '100%', height: '100%', border: 'none' }}
            />
          ) : (
            <>
              <img
                src={video.thumbnail_url}
                alt={video.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = `https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`
                }}
              />
              {/* Overlay */}
              <div className="absolute inset-0 flex items-center justify-center
                bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300">
                <button
                  onClick={() => setShowEmbed(true)}
                  className="w-16 h-16 rounded-full flex items-center justify-center
                    text-white hover:scale-110 active:scale-95 transition-transform shadow-2xl"
                  style={{ background: 'linear-gradient(135deg, #dc2626, #7c3aed)' }}
                  aria-label="Play video"
                >
                  <Play size={24} fill="white" />
                </button>
              </div>
            </>
          )}

          {/* Toggle button */}
          <button
            onClick={() => setShowEmbed((p) => !p)}
            className="absolute top-3 right-3 flex items-center gap-1.5 text-xs font-medium
              bg-black/60 text-zinc-200 px-2.5 py-1.5 rounded-lg backdrop-blur-sm
              hover:bg-black/80 transition-all border border-white/10"
          >
            {showEmbed ? <Image size={12} /> : <Play size={12} />}
            {showEmbed ? 'Thumbnail' : 'Play'}
          </button>
        </div>

        {/* ── Content ─────────────────────────────────────────────── */}
        <div className="p-5 space-y-4">
          {/* Title */}
          <h2 className="text-lg font-bold text-zinc-100 leading-snug line-clamp-2">
            {video.title}
          </h2>

          {/* Meta chips */}
          <div className="flex flex-wrap gap-2">
            {video.duration_formatted && (
              <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full
                bg-violet-500/15 text-violet-300 border border-violet-500/25">
                <Clock size={11} />
                {video.duration_formatted}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full
              bg-zinc-800 text-zinc-400 border border-zinc-700">
              <Eye size={11} />
              {formatViews(video.view_count)}
            </span>
            <a
              href={`https://www.youtube.com/watch?v=${video.video_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full
                bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25 transition-colors"
            >
              <ExternalLink size={11} />
              YouTube
            </a>
          </div>

          {/* Channel */}
          {video.channel_name && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0
                bg-zinc-800 border border-zinc-700">
                <Tv2 size={13} className="text-zinc-400" />
              </div>
              <span className="text-sm text-zinc-400 font-medium">{video.channel_name}</span>
            </div>
          )}

          {/* Description snippet */}
          {video.description_snippet && (
            <p className="text-sm text-zinc-500 leading-relaxed line-clamp-3 border-l-2 border-zinc-700 pl-3">
              {video.description_snippet}
            </p>
          )}

          {/* Divider */}
          <div className="border-t border-zinc-800" />

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              id="summarize-btn"
              variant="primary"
              size="lg"
              className="flex-1"
              loading={summarizing}
              onClick={() => onSummarize?.()}
            >
              <Sparkles size={16} />
              {summarizing ? 'Summarizing…' : 'Submit & Summarize'}
            </Button>
            <Button
              id="download-btn"
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => setShowDownload(true)}
            >
              <Download size={16} />
              Download Video
            </Button>
          </div>
        </div>
      </div>

      {/* ── Part 2: Download Modal ─────────────────────────────────── */}
      <DownloadModal
        isOpen={showDownload}
        onClose={() => setShowDownload(false)}
        videoUrl={resolvedUrl}
        videoTitle={video.title}
      />
    </>
  )
}
