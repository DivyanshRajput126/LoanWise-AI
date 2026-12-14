import { useState } from 'react'
import { getAuditStatusMeta } from '../services/loanAnalysisService'

const DECISION_OPTIONS = [
  {
    value: 'override_approve',
    label: 'Override AI → Approve Loan',
    activeClass: 'border-emerald-500 bg-emerald-500/15 text-emerald-300',
  },
  {
    value: 'uphold_decline',
    label: 'Uphold AI Rejection',
    activeClass: 'border-rose-500 bg-rose-500/15 text-rose-300',
  },
  {
    value: 'request_docs',
    label: 'Request Supporting Documents',
    activeClass: 'border-amber-500 bg-amber-500/15 text-amber-300',
  },
]

function formatCurrency(value) {
  const num = Number(value)
  if (Number.isNaN(num)) return '-'
  return `$${num.toLocaleString()}`
}

export default function FairnessAuditorConsole({
  cases,
  selectedCaseId,
  onSelectCase,
  onSubmitAudit,
}) {
  const activeCase = cases.find((c) => c.id === selectedCaseId) || cases[0]
  const [decision, setDecision] = useState('override_approve')
  const [auditorNote, setAuditorNote] = useState('')
  const [noteError, setNoteError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [shapTab, setShapTab] = useState('negative')

  if (!activeCase) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        No challenged applications match this filter.
      </div>
    )
  }

  const statusMeta = getAuditStatusMeta(activeCase.status)
  const { analysis, input } = activeCase
  const positiveShap = analysis.shapFeatures.filter((f) => f.value >= 0)
  const negativeShap = analysis.shapFeatures.filter((f) => f.value < 0)
  const displayedShap = shapTab === 'positive' ? positiveShap : negativeShap

  const detailGroups = [
    {
      title: 'Loan Request & Terms',
      rows: [
        ['Loan Amount Requested', formatCurrency(input.loanAmountRequested)],
        ['Loan Term', `${input.loanTerm} months`],
        ['Loan Purpose', input.loanPurpose || '-'],
        ['Loan Type', input.loanType || '-'],
        ['Interest Rate', `${input.interestRate ?? '-'}%`],
        ['Co-Applicant', input.coApplicant || '-'],
      ],
    },
    {
      title: 'Income, Debt & Banking',
      rows: [
        ['Annual Income', formatCurrency(input.annualIncome)],
        ['Monthly Expenses', formatCurrency(input.monthlyExpenses)],
        ['Credit Score', input.creditScore ?? '-'],
        ['Existing Loans', input.existingLoans ?? '-'],
        ['Total Existing Loan Amt', formatCurrency(input.totalExistingLoanAmount ?? input.outstandingDebt)],
        ['Outstanding Debt', formatCurrency(input.outstandingDebt)],
        ['Loan History', input.loanHistory === 1 ? '1 (Clean)' : '0 (Prior Issues)'],
        ['Bank Account History', `${input.bankAccountHistory ?? '-'} yrs`],
        ['Transaction Frequency', `${input.transactionFrequency ?? '-'}/mo`],
      ],
    },
    {
      title: 'Applicant Profile & Context',
      rows: [
        ['Applicant Email', activeCase.applicantEmail || '-'],
        ['Employment Status', input.employmentStatus || '-'],
        ['Occupation Type', input.occupationType || '-'],
        ['Education', input.education || '-'],
        ['Residential Status', input.residentialStatus || '-'],
        ['City / Town', input.cityTown || '-'],
        ['Age', input.age ?? '-'],
        ['Dependents', input.dependents ?? '-'],
        ['Gender / Marital', `${input.gender || '-'} / ${input.maritalStatus || '-'}`],
      ],
    },
  ]

  async function handleSubmit(e) {
    e.preventDefault()
    if (!auditorNote.trim()) {
      setNoteError('Please provide a transparent justification for the audit record.')
      return
    }
    setNoteError('')
    setSubmitting(true)
    try {
      await onSubmitAudit(activeCase.id, decision, auditorNote.trim())
      setAuditorNote('')
    } catch (err) {
      setNoteError(err.message || 'Failed to record reviewer verdict.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white">Challenged Queue ({cases.length})</h3>
            <span className="text-xs text-slate-400">Human-in-the-Loop</span>
          </div>

          <div className="mt-3 space-y-2.5">
            {cases.map((item) => {
              const meta = getAuditStatusMeta(item.status)
              const selected = item.id === activeCase.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCase(item.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-emerald-500/60 bg-slate-950 shadow-md shadow-emerald-500/5'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {item.id} · {item.applicantName}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-emerald-300">
                    {formatCurrency(item.input?.loanAmountRequested)} · {item.input?.loanPurpose}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-300">{item.challengeReason}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.classes}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      AI: {item.analysis.probability}%
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="space-y-6 lg:col-span-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Fairness Audit Case {activeCase.id}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.classes}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <h3 className="mt-1.5 text-xl font-bold text-white">
                {activeCase.applicantName} — {formatCurrency(input.loanAmountRequested)}{' '}
                {input.loanPurpose} Loan
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Prediction ID: {activeCase.predictionId} · Submitted {activeCase.submittedAt}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-right">
              <span className="block text-[11px] text-slate-400">
                Original AI Verdict ({analysis.modelName || 'Classifier'})
              </span>
              <span
                className={`text-sm font-bold ${
                  analysis.approved ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {analysis.approved ? 'Approved' : 'Rejected'} ({analysis.probability}%)
              </span>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Challenge &amp; Document Review Thread
            </p>
            <div className="mt-2.5 space-y-2.5">
              {(activeCase.messages && activeCase.messages.length > 0
                ? activeCase.messages
                : [
                    {
                      senderRole: 'applicant',
                      senderName: activeCase.applicantName,
                      message: activeCase.challengeReason,
                    },
                    ...(activeCase.auditorNote
                      ? [
                          {
                            senderRole: 'reviewer',
                            senderName: activeCase.reviewedBy || 'Fairness Reviewer',
                            message: activeCase.auditorNote,
                          },
                        ]
                      : []),
                  ]
              ).map((msg, idx) => {
                const isReviewer = msg.senderRole === 'reviewer'
                return (
                  <div
                    key={`${activeCase.id}-thread-${idx}`}
                    className={`rounded-lg border p-3 text-xs ${
                      isReviewer
                        ? 'border-cyan-500/30 bg-cyan-500/10 text-slate-100'
                        : 'border-amber-500/25 bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <span
                      className={`block text-[10px] font-bold uppercase tracking-wider ${
                        isReviewer ? 'text-cyan-300' : 'text-amber-300'
                      }`}
                    >
                      {isReviewer
                        ? `Fairness Reviewer (${msg.senderName})`
                        : `Applicant (${msg.senderName})`}
                    </span>
                    <p className="mt-1 leading-relaxed">{msg.message}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Derived Financial Metrics */}
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Expense-to-Income</span>
              <p className="mt-0.5 text-sm font-bold text-white">
                {analysis.metrics.expenseRatioPct}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Debt-to-Income</span>
              <p className="mt-0.5 text-sm font-bold text-white">
                {analysis.metrics.debtToIncomePct}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Est. Monthly Payment</span>
              <p className="mt-0.5 text-sm font-bold text-white">
                ${analysis.metrics.estimatedMonthlyPayment.toLocaleString()}/mo
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Monthly Surplus</span>
              <p className="mt-0.5 text-sm font-bold text-white">
                ${analysis.metrics.disposableIncome.toLocaleString()}/mo
              </p>
            </div>
          </div>

          {/* Complete Submitted Application Details (All 24 Features) */}
          <div className="mt-6">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Complete Submitted Application Details
            </h4>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {detailGroups.map((group) => (
                <div
                  key={group.title}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <h5 className="border-b border-slate-800 pb-2 text-xs font-bold text-cyan-300">
                    {group.title}
                  </h5>
                  <dl className="mt-2.5 space-y-1.5 text-xs">
                    {group.rows.map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between gap-2">
                        <dt className="text-slate-400">{label}</dt>
                        <dd className="font-medium text-slate-100">{val}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>

          {/* Groq Explanation Shown to Applicant */}
          {analysis.groqExplanation && (
            <div className="mt-5 rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Explanation Shown to Applicant
                </h4>
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                  {analysis.groqExplanation.provider === 'groq'
                    ? 'Live Groq LLM'
                    : 'SHAP Structured Summary'}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-white">
                {analysis.groqExplanation.headline}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                {analysis.groqExplanation.narrative}
              </p>
              {Array.isArray(analysis.groqExplanation.recommendations) &&
                analysis.groqExplanation.recommendations.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-xs text-slate-300">
                    {analysis.groqExplanation.recommendations.map((rec) => (
                      <li key={rec}>• {rec}</li>
                    ))}
                  </ul>
                )}
            </div>
          )}

          {/* SHAP + Fairness Audit Checks */}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  SHAP Features
                </h4>
                <div
                  className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
                  role="tablist"
                  aria-label="Positive and negative SHAP tabs"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shapTab === 'positive'}
                    onClick={() => setShapTab('positive')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      shapTab === 'positive'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-emerald-300'
                    }`}
                  >
                    + Positive ({positiveShap.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shapTab === 'negative'}
                    onClick={() => setShapTab('negative')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      shapTab === 'negative'
                        ? 'bg-rose-500 text-white'
                        : 'text-slate-300 hover:text-rose-300'
                    }`}
                  >
                    − Negative ({negativeShap.length})
                  </button>
                </div>
              </div>
              <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {displayedShap.length === 0 ? (
                  <p className="text-xs text-slate-500">No {shapTab} SHAP features.</p>
                ) : (
                  displayedShap.map((feat) => (
                    <div key={feat.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-slate-300">{feat.label}</span>
                      <span
                        className={`shrink-0 font-mono font-bold ${
                          feat.value >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {feat.value >= 0 ? `+${feat.value}` : feat.value}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Automated Fairness Audit Checks
              </h4>
              <div className="mt-3 space-y-2.5">
                {analysis.fairnessChecks.map((chk) => (
                  <div key={chk.label} className="text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">{chk.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          chk.status === 'Pass' ||
                          chk.status === 'Clear Margin' ||
                          chk.status === 'Low Sensitivity'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {chk.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{chk.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {activeCase.status !== 'pending' && activeCase.auditorNote && (
            <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-emerald-300">
                  Recorded Fairness Reviewer Verdict
                </span>
                {activeCase.reviewedBy && (
                  <span className="text-slate-400">{activeCase.reviewedBy}</span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-slate-200">{activeCase.auditorNote}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-800 pt-5">
            <h4 className="text-sm font-bold text-white">Issue Fairness Reviewer Ruling</h4>
            <p className="mt-1 text-xs text-slate-400">
              Select a human decision and provide an auditable reply that will be returned to the
              applicant.
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {DECISION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDecision(opt.value)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    decision === opt.value
                      ? opt.activeClass
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label htmlFor="auditor-note" className="sr-only">
                Reviewer Justification Note
              </label>
              <textarea
                id="auditor-note"
                rows={3}
                value={auditorNote}
                onChange={(e) => setAuditorNote(e.target.value)}
                placeholder="Write your fairness review findings and reply to the applicant..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              {noteError && <p className="mt-1 text-xs text-rose-400">{noteError}</p>}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Updates applicant status and SQLite audit log immediately.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {submitting ? 'Saving Ruling...' : 'Submit Reviewer Decision'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
