import { useState } from 'react'
import { useAppState } from '../context/appState'
import { SAMPLE_DECISIONS } from '../data/landingContent'

export default function HeroSection() {
  const [activeCase, setActiveCase] = useState('approved')
  const { user, navigate } = useAppState()

  const decision = SAMPLE_DECISIONS[activeCase]
  const isApproved = activeCase === 'approved'

  function handleLaunchPortal() {
    if (!user) {
      navigate('/login')
      return
    }
    navigate(user.role === 'reviewer' ? '/review' : '/analysis')
  }

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-slate-800/80 bg-slate-950 bg-grid-pattern"
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            ML Prediction · SHAP · Groq LLM · Fairness Reviewer
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.2rem] lg:leading-[1.12]">
            Loan predictions with{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent">
              transparent answers
            </span>{' '}
            and human oversight.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            <strong className="font-semibold text-white">LoanWise AI</strong> predicts whether a
            loan application will be <span className="text-emerald-300">approved</span> or{' '}
            <span className="text-rose-300">not approved</span>, explains every factor using{' '}
            <strong className="text-white">SHAP</strong> and{' '}
            <strong className="text-white">Groq AI</strong>, and lets applicants{' '}
            <span className="text-amber-300">challenge rejected decisions</span> for review by a
            human <strong className="text-white">Fairness Reviewer</strong>.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleLaunchPortal}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              {user?.role === 'reviewer'
                ? 'Open Fairness Reviewer Portal'
                : 'Launch Real-Time Analysis'}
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
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            >
              Applicant / Reviewer Login
            </button>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-800/90 pt-8 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Prediction
              </dt>
              <dd className="mt-1 text-sm font-semibold text-white">ML Classifier</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Attribution
              </dt>
              <dd className="mt-1 text-sm font-semibold text-white">SHAP Values</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Explanation
              </dt>
              <dd className="mt-1 text-sm font-semibold text-white">Groq Narrative</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Oversight
              </dt>
              <dd className="mt-1 text-sm font-semibold text-amber-300">Fairness Reviewer</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl shadow-black/50 backdrop-blur sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  SHAP + Groq Explanation Preview
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-200">
                  {decision.applicantProfile}
                </p>
              </div>

              <div
                className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1"
                role="tablist"
                aria-label="Sample loan outcome toggle"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isApproved}
                  onClick={() => setActiveCase('approved')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isApproved
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Approved Case
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isApproved}
                  onClick={() => setActiveCase('declined')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    !isApproved
                      ? 'bg-rose-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Declined Case
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    isApproved
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {isApproved ? (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  )}
                </span>
                <div>
                  <span className="text-xs font-medium text-slate-400">Predicted Outcome</span>
                  <h2
                    className={`text-lg font-bold ${
                      isApproved ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {decision.statusLabel}
                  </h2>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isApproved
                    ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {decision.confidence}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">{decision.summary}</p>

            <div className="mt-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>SHAP Feature Contributions</span>
                <span>SHAP Push</span>
              </div>

              {decision.factors.map((factor) => {
                const positive = factor.direction === 'positive'
                return (
                  <div
                    key={factor.name}
                    className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">{factor.name}</span>
                      <span
                        className={`text-xs font-bold ${
                          positive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {factor.impact}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          positive ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                        style={{ width: factor.width }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{factor.detail}</p>
                  </div>
                )
              })}
            </div>

            <div
              className={`mt-5 flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                isApproved
                  ? 'border-emerald-500/25 bg-emerald-500/5'
                  : 'border-amber-500/25 bg-amber-500/5'
              }`}
            >
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isApproved ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {decision.takeawayTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {decision.takeawayText}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLaunchPortal}
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                Open Portal →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
