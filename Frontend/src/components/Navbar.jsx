import { useState } from 'react'
import { useAppState } from '../context/appState'
import { NAV_LINKS } from '../data/landingContent'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, navigate, logout } = useAppState()

  function handlePortalAction() {
    setMobileOpen(false)
    if (!user) {
      navigate('/login')
      return
    }
    navigate(user.role === 'reviewer' ? '/review' : '/analysis')
  }

  const primaryCtaLabel = !user
    ? 'Real-Time Analysis'
    : user.role === 'reviewer'
      ? 'Open Review Console'
      : 'Open Real-Time Analysis'

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <a href="#top" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <svg
              className="h-5 w-5"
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
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-white">
              LoanWise <span className="text-emerald-400">AI</span>
            </span>
            <span className="text-[11px] font-medium tracking-wide text-slate-400">
              SHAP · Groq · Human-in-the-Loop
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-emerald-400"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              Sign Out ({user.role === 'reviewer' ? 'Reviewer' : 'Applicant'})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              Login
            </button>
          )}

          <button
            type="button"
            onClick={handlePortalAction}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse" />
            {primaryCtaLabel}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-900 hover:text-white md:hidden"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {mobileOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-emerald-400"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={handlePortalAction}
              className="mt-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {primaryCtaLabel}
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  logout()
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-center text-sm font-medium text-slate-200"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  navigate('/login')
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-center text-sm font-medium text-slate-200"
              >
                Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
