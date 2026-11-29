import { useState } from 'react'
import {
  Sparkles, Copy, Check, FileDown, RefreshCw, BookOpen, ListChecks, Clock, Cpu
} from 'lucide-react'
import Button from '../ui/Button'
import { showToast } from '../ui/Toast'

const STYLES = [
  { id: 'concise',     label: 'Concise' },
  { id: 'detailed',    label: 'Detailed' },
  { id: 'bullets',     label: 'Key Bullets' },
  { id: 'study_notes', label: 'Study Notes' },
]

export default function SummaryPanel({
  summary,
  loading,
  activeStyle,
  onSelectStyle,
  onRegenerate,
}) {
  const [copied, setCopied] = useState(false)

  if (!loading && !summary) return null

  const handleCopy = async () => {
    if (!summary?.full_markdown) return
    try {
      await navigator.clipboard.writeText(summary.full_markdown)
      setCopied(true)
      showToast('Summary copied as Markdown', 'success')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast('Failed to copy to clipboard', 'error')
    }
  }

  const handleExportMd = () => {
    if (!summary?.full_markdown) return
    const blob = new Blob([summary.full_markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(summary.title || 'tubebrief-summary').replace(/[\\/*?:"<>|]+/g, '').slice(0, 60)}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast('Downloaded Markdown summary', 'success')
  }

  return (
    <div className="w-full max-w-3xl mx-auto mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/90 shadow-2xl overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, rgba(220,38,38,0.2), rgba(124,58,237,0.25))' }}
          >
            <Sparkles size={16} className="text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-100">AI Video Summary</h3>
            {summary && !loading && (
              <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Cpu size={11} className="text-violet-400" />
                  {summary.provider}
                </span>
                {summary.cached && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px]">
                    Cached
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Style selector pills */}
        <div className="flex flex-wrap gap-1.5">
          {STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              disabled={loading}
              onClick={() => onSelectStyle(st.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                activeStyle === st.id
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700'
              } disabled:opacity-50`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm text-violet-300">
            <RefreshCw size={15} className="animate-spin" />
            <span>Extracting transcript &amp; generating {activeStyle.replace('_', ' ')} summary…</span>
          </div>
          <div className="space-y-2.5">
            <div className="h-4 rounded skeleton w-3/4" />
            <div className="h-4 rounded skeleton w-full" />
            <div className="h-4 rounded skeleton w-5/6" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-3.5 rounded skeleton w-2/3" />
            <div className="h-3.5 rounded skeleton w-4/5" />
            <div className="h-3.5 rounded skeleton w-3/5" />
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6 space-y-6">
          {/* TL;DR */}
          <div className="rounded-xl bg-violet-500/10 border border-violet-500/25 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
              <BookOpen size={13} />
              TL;DR
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">{summary.tldr}</p>
          </div>

          {/* Key Takeaways */}
          {summary.key_points?.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <ListChecks size={14} className="text-red-400" />
                Key Takeaways
              </div>
              <ul className="space-y-2">
                {summary.key_points.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-zinc-300 leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400
                      text-xs flex items-center justify-center shrink-0 mt-0.5 font-medium">
                      {idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Chapters */}
          {summary.chapters?.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Clock size={14} className="text-violet-400" />
                Chapter Breakdown
              </div>
              <div className="space-y-2">
                {summary.chapters.map((ch, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-zinc-950/60 border border-zinc-800/90 p-3.5 flex flex-col sm:flex-row sm:items-start gap-2.5"
                  >
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-500/15
                      border border-violet-500/25 text-violet-300 text-xs font-mono shrink-0 w-fit">
                      {ch.timestamp}
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-zinc-200">{ch.topic}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{ch.summary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={onRegenerate}>
              <RefreshCw size={13} />
              Regenerate
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleCopy}>
                {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy Markdown'}
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportMd}>
                <FileDown size={13} />
                Export .md
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
