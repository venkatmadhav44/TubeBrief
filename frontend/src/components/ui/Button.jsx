import Spinner from './Spinner'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed'

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  const variants = {
    primary:   'text-white shadow-lg hover:scale-[1.02] active:scale-[0.98]',
    secondary: 'bg-zinc-800 text-zinc-200 border border-zinc-700 hover:bg-zinc-700 hover:border-zinc-600',
    ghost:     'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800',
    danger:    'bg-red-600/20 text-red-400 border border-red-600/30 hover:bg-red-600/30',
  }

  const primaryStyle =
    variant === 'primary'
      ? { background: 'linear-gradient(135deg, #dc2626 0%, #7c3aed 100%)', boxShadow: '0 4px 24px rgba(124,58,237,0.25)' }
      : {}

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
      style={primaryStyle}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : children}
    </button>
  )
}
