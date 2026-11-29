export default function SkeletonLoader() {
  return (
    <div className="w-full max-w-3xl mx-auto rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900 animate-fade-in">
      {/* Thumbnail skeleton */}
      <div className="skeleton w-full" style={{ aspectRatio: '16/9' }} />

      <div className="p-5 space-y-4">
        {/* Title */}
        <div className="space-y-2">
          <div className="skeleton h-5 w-3/4 rounded" />
          <div className="skeleton h-5 w-1/2 rounded" />
        </div>

        {/* Meta chips */}
        <div className="flex gap-2 flex-wrap">
          <div className="skeleton h-6 w-24 rounded-full" />
          <div className="skeleton h-6 w-16 rounded-full" />
          <div className="skeleton h-6 w-20 rounded-full" />
        </div>

        {/* Channel */}
        <div className="flex items-center gap-2">
          <div className="skeleton w-8 h-8 rounded-full" />
          <div className="skeleton h-4 w-32 rounded" />
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-2">
          <div className="skeleton h-10 flex-1 rounded-xl" />
          <div className="skeleton h-10 flex-1 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
