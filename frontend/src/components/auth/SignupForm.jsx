import { useState } from 'react'
import { User, Mail, Lock, Eye, EyeOff, UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'

function PasswordStrength({ password }) {
  if (!password) return null
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500']
  const labels = ['Weak', 'Fair', 'Good', 'Strong']
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i < score ? colors[score - 1] : 'bg-zinc-700'
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-zinc-500">
        Password strength: <span className={`font-medium ${score < 2 ? 'text-red-400' : score < 3 ? 'text-yellow-400' : 'text-green-400'}`}>{labels[score - 1] || 'Too short'}</span>
      </p>
    </div>
  )
}

function SignupField({ id, label, type = 'text', icon: Icon, value, onChange, error, placeholder, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-300">{label}</label>
      <div className="relative">
        <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full bg-zinc-900 border rounded-xl pl-10 pr-4 py-2.5
            text-zinc-100 placeholder-zinc-600 text-sm
            focus:ring-1 focus:ring-violet-500/50 transition-all outline-none
            ${error ? 'border-red-500/70 focus:border-red-500' : 'border-zinc-700 focus:border-violet-500'}`}
        />
        {children}
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}

export default function SignupForm({ onSuccess }) {
  const { signup } = useAuth()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const [apiError, setApiError] = useState('')

  const set = (key) => (e) => {
    setForm((p) => ({ ...p, [key]: e.target.value }))
    setErrors((p) => ({ ...p, [key]: '' }))
    setApiError('')
  }

  const validate = () => {
    const errs = {}
    if (!form.full_name.trim()) errs.full_name = 'Full name is required'
    if (!form.email.trim()) errs.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email'
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    setApiError('')
    try {
      await signup(form.full_name.trim(), form.email.trim(), form.password)
      onSuccess?.()
    } catch (err) {
      setApiError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <SignupField
        id="signup-name"
        label="Full name"
        icon={User}
        value={form.full_name}
        onChange={set('full_name')}
        error={errors.full_name}
        placeholder="Jane Doe"
      />
      <SignupField
        id="signup-email"
        label="Email address"
        icon={Mail}
        type="email"
        value={form.email}
        onChange={set('email')}
        error={errors.email}
        placeholder="you@example.com"
      />

      {/* Password with strength meter */}
      <div className="space-y-1.5">
        <label htmlFor="signup-password" className="block text-sm font-medium text-zinc-300">Password</label>
        <div className="relative">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <input
            id="signup-password"
            type={showPw ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.password}
            onChange={set('password')}
            placeholder="Min. 8 characters"
            className={`w-full bg-zinc-900 border rounded-xl pl-10 pr-11 py-2.5
              text-zinc-100 placeholder-zinc-600 text-sm
              focus:ring-1 focus:ring-violet-500/50 transition-all outline-none
              ${errors.password ? 'border-red-500/70' : 'border-zinc-700 focus:border-violet-500'}`}
          />
          <button
            type="button"
            onClick={() => setShowPw((p) => !p)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            aria-label={showPw ? 'Hide password' : 'Show password'}
          >
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
        <PasswordStrength password={form.password} />
      </div>

      {/* Confirm password */}
      <div className="space-y-1.5">
        <label htmlFor="signup-confirm" className="block text-sm font-medium text-zinc-300">Confirm password</label>
        <div className="relative">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={set('confirm')}
            placeholder="Repeat your password"
            className={`w-full bg-zinc-900 border rounded-xl pl-10 pr-4 py-2.5
              text-zinc-100 placeholder-zinc-600 text-sm
              focus:ring-1 focus:ring-violet-500/50 transition-all outline-none
              ${errors.confirm ? 'border-red-500/70' : 'border-zinc-700 focus:border-violet-500'}`}
          />
        </div>
        {errors.confirm && <p className="text-xs text-red-400">{errors.confirm}</p>}
      </div>

      {/* API Error */}
      {apiError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2.5">
          <p className="text-sm text-red-400">{apiError}</p>
        </div>
      )}

      <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full mt-2">
        <UserPlus size={16} />
        Create Account
      </Button>
    </form>
  )
}
