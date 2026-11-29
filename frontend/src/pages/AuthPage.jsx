import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tv2, Sparkles, Zap } from 'lucide-react'
import LoginForm  from '../components/auth/LoginForm'
import SignupForm from '../components/auth/SignupForm'

const TABS = [
  { id: 'login',  label: 'Sign In' },
  { id: 'signup', label: 'Create Account' },
]

const FEATURES = [
  { icon: Zap,      label: 'Instant metadata preview' },
  { icon: Sparkles, label: 'AI summarization (Part 2)' },
  { icon: Tv2,      label: 'Video download (Part 2)' },
]

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('login')
  const navigate = useNavigate()

  const handleSuccess = () => navigate('/')

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-bg)' }}>
      {/* ── Left panel (decorative — hidden on mobile) ──────────── */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #0f0a1a 0%, #1a0a1a 50%, #0a0a14 100%)' }}
      >
        {/* Background blobs */}
        <div className="absolute top-20 left-10 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #7c3aed, transparent)' }} />
        <div className="absolute bottom-20 right-10 w-72 h-72 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #dc2626, transparent)' }} />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #dc2626, #7c3aed)' }}>
            <Tv2 size={20} className="text-white" />
          </div>
          <span className="font-bold text-2xl">
            <span className="gradient-text">Tube</span>
            <span className="text-zinc-100">Brief</span>
          </span>
        </div>

        {/* Hero text */}
        <div className="relative z-10 space-y-6">
          <div>
            <h1 className="text-4xl font-extrabold text-white leading-tight">
              Your YouTube<br />
              <span className="gradient-text">Intelligence Layer</span>
            </h1>
            <p className="mt-4 text-zinc-400 text-lg leading-relaxed">
              Paste any YouTube link and get instant metadata previews, with AI summaries and downloads coming in Part 2.
            </p>
          </div>

          <div className="space-y-3">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(124,58,237,0.2)', border: '1px solid rgba(124,58,237,0.3)' }}>
                  <Icon size={15} className="text-violet-400" />
                </div>
                <span className="text-sm text-zinc-300 font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-xs text-zinc-600 relative z-10">© 2024 TubeBrief · Built with FastAPI + React</p>
      </div>

      {/* ── Right panel (auth form) ─────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 justify-center mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #dc2626, #7c3aed)' }}>
              <Tv2 size={18} className="text-white" />
            </div>
            <span className="font-bold text-xl">
              <span className="gradient-text">Tube</span>
              <span className="text-zinc-100">Brief</span>
            </span>
          </div>

          {/* Card */}
          <div className="glass-card p-8 animate-slide-up">
            {/* Tabs */}
            <div className="flex bg-zinc-800/60 rounded-xl p-1 mb-7">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'text-white shadow-lg'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                  style={activeTab === tab.id ? { background: 'linear-gradient(135deg, #dc2626, #7c3aed)' } : {}}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form heading */}
            <div className="mb-6">
              <h2 className="text-xl font-bold text-zinc-100">
                {activeTab === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {activeTab === 'login'
                  ? 'Sign in to continue to TubeBrief'
                  : 'Join TubeBrief — it\'s free'}
              </p>
            </div>

            {/* Forms */}
            <div className="animate-fade-in" key={activeTab}>
              {activeTab === 'login'
                ? <LoginForm  onSuccess={handleSuccess} />
                : <SignupForm onSuccess={handleSuccess} />}
            </div>

            {/* Switch tab link */}
            <p className="mt-5 text-center text-sm text-zinc-500">
              {activeTab === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={() => setActiveTab(activeTab === 'login' ? 'signup' : 'login')}
                className="font-semibold text-violet-400 hover:text-violet-300 transition-colors"
              >
                {activeTab === 'login' ? 'Sign up free' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
