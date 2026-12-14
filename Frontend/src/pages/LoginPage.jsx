import { useState } from 'react'
import { useAppState } from '../context/appState'

const ROLE_CARDS = [
  {
    id: 'applicant',
    title: 'Loan Applicant',
    subtitle: 'Run real-time loan prediction, read SHAP & Groq answers, and challenge rejections.',
    defaultName: 'Alex Morgan',
    defaultEmail: 'applicant@loanwise.ai',
    badge: 'Application & Replies View',
  },
  {
    id: 'reviewer',
    title: 'Fairness Reviewer',
    subtitle: 'Inspect rejected challenges, audit SHAP & fairness checks, and send final replies.',
    defaultName: 'Dr. Samira Patel (Auditor)',
    defaultEmail: 'reviewer@loanwise.ai',
    badge: 'Review Console Only',
  },
]

export default function LoginPage() {
  const { login, register, navigate } = useAppState()
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('applicant')
  const [name, setName] = useState('Alex Morgan')
  const [email, setEmail] = useState('applicant@loanwise.ai')
  const [password, setPassword] = useState('demo1234')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function handleSelectRole(selectedRole) {
    setRole(selectedRole)
    const preset = ROLE_CARDS.find((r) => r.id === selectedRole)
    if (preset && mode === 'login') {
      setName(preset.defaultName)
      setEmail(preset.defaultEmail)
      setPassword('demo1234')
    }
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'register') {
        await register({ role, name, email, password })
      } else {
        await login({ role, email, password })
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 bg-grid-pattern text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            ← Back to Landing Page
          </button>

          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2L3 7v6c0 5.25 3.83 9.74 9 11 5.17-1.26 9-5.75 9-11V7l-9-5z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <span className="text-base font-bold text-white">
              LoanWise <span className="text-emerald-400">AI</span>
            </span>
          </div>
        </div>

        <div className="grid gap-8 rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              FastAPI Role-Based Access
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">
              Sign in to LoanWise AI
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Choose your portal role to authenticate with the FastAPI backend.{' '}
              <strong className="text-white">Applicants</strong> only see the loan analysis form and
              reviewer replies, while <strong className="text-white">Fairness Reviewers</strong>{' '}
              only see the audit &amp; review console.
            </p>

            <div className="mt-6 space-y-3">
              {ROLE_CARDS.map((card) => {
                const selected = role === card.id
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleSelectRole(card.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selected
                        ? card.id === 'applicant'
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-cyan-400 bg-cyan-500/10'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{card.title}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          selected
                            ? card.id === 'applicant'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{card.subtitle}</p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-7 lg:border-l lg:border-slate-800 lg:pl-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {mode === 'login'
                      ? role === 'applicant'
                        ? 'Applicant Portal Sign In'
                        : 'Fairness Reviewer Portal Sign In'
                      : 'Create New Account'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Demo password for seeded accounts: <code className="text-slate-200">demo1234</code>
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      setError('')
                    }}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register')
                      setError('')
                    }}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    Register
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="login-name" className="block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    id="login-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@loanwise.ai"
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg transition disabled:opacity-60 ${
                  role === 'applicant'
                    ? 'bg-emerald-500 shadow-emerald-500/20 hover:bg-emerald-400'
                    : 'bg-cyan-400 shadow-cyan-500/20 hover:bg-cyan-300'
                }`}
              >
                {submitting
                  ? 'Authenticating...'
                  : role === 'applicant'
                    ? 'Continue to Real-Time Analysis →'
                    : 'Continue to Fairness Review Section →'}
              </button>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-400">
                <p className="font-semibold text-slate-200">End-to-End FastAPI Testing</p>
                <p className="mt-1 leading-relaxed">
                  Sign in as <strong className="text-emerald-300">Applicant</strong> (
                  <code>applicant@loanwise.ai</code>) to run the trained{' '}
                  <code>RandomForestClassifier</code> + SHAP + Groq explanation and challenge a
                  rejected loan, then sign in as{' '}
                  <strong className="text-cyan-300">Fairness Reviewer</strong> (
                  <code>reviewer@loanwise.ai</code>) to inspect and reply.
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
