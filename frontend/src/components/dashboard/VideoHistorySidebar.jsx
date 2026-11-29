import { useEffect, useState, useCallback } from 'react'
import { History, Clock, ChevronRight, RefreshCw } from 'lucide-react'
import client from '../../api/client'

function HistoryItem({ item, onClick }) {
  return (
    <button
      onClick={() => onClick(item.youtube_url)}
      className="w-full flex gap-3 p-3 rounded-xl hover:bg-zinc-800/80 transition-all group text-left"
    >
      {/* Thumbnail */}
      <div className="w-16 h-10 rounded-lg overflow-hidden shrink-0 bg-zinc-800">
        {item.thumbnail_url ? (
          <img
            src={item.thumbnail_url}
            alt={item.title}
            className="w-full h-full object-cover"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Clock size={12} className="text-zinc-600" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-zinc-300 line-clamp-2 leading-snug group-hover:text-zinc-100 transition-colors">
          {item.title}
        </p>
        {item.channel_name && (
          <p className="text-xs text-zinc-600 mt-1 truncate">{item.channel_name}</p>
        )}
      </div>

      <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 shrink-0 self-center transition-colors" />
    </button>
  )
}

export default function VideoHistorySidebar({ onSelectUrl }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    try {
      const res = await client.get('/video/history?page=1&limit=15')
      setHistory(res.data.items || [])
    } catch {
      // silently fail — history is non-critical
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  if (history.length === 0 && !loading) return null

  return (
    <div className="w-full lg:w-72 shrink-0">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <History size={14} className="text-zinc-400" />
            <span className="text-sm font-semibold text-zinc-300">Recent Videos</span>
          </div>
          <button
            onClick={fetchHistory}
            className="text-zinc-600 hover:text-zinc-400 transition-colors"
            aria-label="Refresh history"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* List */}
        <div className="p-2 max-h-[480px] overflow-y-auto space-y-0.5">
          {loading && history.length === 0
            ? [1, 2, 3].map((i) => (
              <div key={i} className="p-3 flex gap-3">
                <div className="skeleton w-16 h-10 rounded-lg" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="skeleton h-3 w-full rounded" />
                  <div className="skeleton h-3 w-2/3 rounded" />
                </div>
              </div>
            ))
            : history.map((item) => (
              <HistoryItem key={item.id} item={item} onClick={onSelectUrl} />
            ))
          }
        </div>
      </div>
    </div>
  )
}
