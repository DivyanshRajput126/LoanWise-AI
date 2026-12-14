import { NAV_LINKS } from '../data/landingContent'

export default function Footer() {
  return (
    <footer className="bg-slate-950 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 border-b border-slate-800 pb-8 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2.5">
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
            <p className="mt-2.5 max-w-md text-sm text-slate-400">
              Responsible, explainable loan approval prediction—giving clear answers for why every
              application is approved or declined.
            </p>
          </div>

          <nav className="flex flex-wrap gap-5" aria-label="Footer">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-slate-400 transition hover:text-emerald-400"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>LoanWise AI · ML Prediction · SHAP · Groq Explainability · Fairness Auditor</p>
          <p>Interactive Real-Time Prototype · Ready for Python Model &amp; Groq API Integration</p>
        </div>
      </div>
    </footer>
  )
}
