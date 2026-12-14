import { useState } from 'react'
import { useAppState } from '../context/appState'
import FairnessAuditorConsole from '../components/FairnessAuditorConsole'

export default function ReviewerDashboardPage() {
  const { user, cases, casesLoading, casesError, logout, navigate, submitAudit } = useAppState()
  const [filter, setFilter] = useState('all')
  const [selectedCaseId, setSelectedCaseId] = useState(null)

  const pendingCount = cases.filter((c) => c.status === 'pending').length
  const overriddenCount = cases.filter((c) => c.status === 'override_approve').length
  const reviewedCount = cases.filter((c) => c.status !== 'pending').length

  const filteredCases = cases.filter((c) => {
    if (filter === 'pending') return c.status === 'pending'
    if (filter === 'reviewed') return c.status !== 'pending'
    return true
  })

  async function handleAuditSubmit(caseId, decision, note) {
    await submitAudit({ caseId, decision, note })
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950">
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
            <div>
              <span className="text-base font-bold text-white">
                LoanWise <span className="text-cyan-400">AI</span>
              </span>
              <span className="block text-[11px] font-medium text-cyan-300">
                Fairness Reviewer Console
              </span>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
              <span className="text-slate-400">Signed in as </span>
              <strong className="text-white">{user?.name}</strong>
              <span className="ml-2 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                Reviewer
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Landing Page
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 lg:flex-row lg:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Human-in-the-Loop Governance
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Fairness Auditor Review Section
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Inspect challenged rejected loan applications, verify SHAP feature attributions and
              fairness safeguards, and issue your final reply back to the applicant.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
            {[
              { id: 'all', label: `All (${cases.length})` },
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'reviewed', label: `Reviewed (${reviewedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <span className="text-xs text-slate-400">Total Challenged Cases</span>
            <p className="mt-1 text-2xl font-extrabold text-white">{cases.length}</p>
          </div>
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
            <span className="text-xs text-amber-300">Pending Audit</span>
            <p className="mt-1 text-2xl font-extrabold text-amber-300">{pendingCount}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <span className="text-xs text-emerald-300">Overridden to Approved</span>
            <p className="mt-1 text-2xl font-extrabold text-emerald-300">{overriddenCount}</p>
          </div>
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-4">
            <span className="text-xs text-cyan-300">Total Reviewed</span>
            <p className="mt-1 text-2xl font-extrabold text-cyan-300">{reviewedCount}</p>
          </div>
        </div>

        {casesError && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
            {casesError}
          </div>
        )}

        {casesLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Loading challenged cases from FastAPI...
          </div>
        ) : (
          <FairnessAuditorConsole
            cases={filteredCases}
            selectedCaseId={selectedCaseId}
            onSelectCase={setSelectedCaseId}
            onSubmitAudit={handleAuditSubmit}
          />
        )}
      </main>
    </div>
  )
}
