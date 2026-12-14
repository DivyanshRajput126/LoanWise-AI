import { useState } from 'react'
import { useAppState } from '../context/appState'
import ApplicantChatbot from '../components/ApplicantChatbot'
import {
  getAuditStatusMeta,
  PRESET_APPLICATIONS,
} from '../services/loanAnalysisService'

function buildPayloadFromForm(formData) {
  return {
    ...formData,
    annualIncome: Number(formData.annualIncome),
    monthlyExpenses: Number(formData.monthlyExpenses),
    creditScore: Number(formData.creditScore),
    loanAmountRequested: Number(formData.loanAmountRequested),
    loanTerm: Number(formData.loanTerm),
    existingLoans: Number(formData.existingLoans),
    outstandingDebt: Number(formData.outstandingDebt),
    totalExistingLoanAmount: Number(formData.totalExistingLoanAmount),
    loanHistory: Number(formData.loanHistory),
    interestRate: Number(formData.interestRate),
    bankAccountHistory: Number(formData.bankAccountHistory),
    transactionFrequency: Number(formData.transactionFrequency),
    age: Number(formData.age),
    dependents: Number(formData.dependents),
  }
}

export default function ApplicantAnalysisPage() {
  const {
    user,
    cases,
    savedPredictions,
    casesLoading,
    logout,
    navigate,
    predictLoan,
    submitFeedback,
    submitChallenge,
    replyToChallenge,
  } = useAppState()

  const [formData, setFormData] = useState(() => ({ ...PRESET_APPLICATIONS.borderline }))
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [predictError, setPredictError] = useState('')

  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeReason, setChallengeReason] = useState('')
  const [challengeError, setChallengeError] = useState('')
  const [challenging, setChallenging] = useState(false)
  const [submittedCaseId, setSubmittedCaseId] = useState(null)
  const [feedbackRating, setFeedbackRating] = useState(null)

  const [replyDrafts, setReplyDrafts] = useState({})
  const [replyErrors, setReplyErrors] = useState({})
  const [replySubmittingId, setReplySubmittingId] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [factorTab, setFactorTab] = useState('positive')

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  function applyPreset(presetKey) {
    const preset = PRESET_APPLICATIONS[presetKey]
    setFormData({ ...preset })
    setSubmittedCaseId(null)
    setChallengeOpen(false)
    setFeedbackRating(null)
    setPredictError('')
  }

  async function handleRunAnalysis(e) {
    e.preventDefault()
    setIsAnalyzing(true)
    setPredictError('')
    setSubmittedCaseId(null)
    setChallengeOpen(false)
    setFeedbackRating(null)

    try {
      const payload = buildPayloadFromForm(formData)
      const result = await predictLoan(payload)
      setAnalysis(result)
      setFactorTab(result.approved ? 'positive' : 'negative')
    } catch (err) {
      setPredictError(err.message || 'Prediction request failed.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleLoadSavedPrediction(saved) {
    if (saved.input) {
      setFormData((prev) => ({ ...prev, ...saved.input }))
    }
    setAnalysis(saved)
    setFactorTab(saved.approved ? 'positive' : 'negative')
    setSubmittedCaseId(saved.challengeId || null)
    setChallengeOpen(false)
    setFeedbackRating(saved.clarityFeedback || null)
    setPredictError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleFeedback(rating) {
    setFeedbackRating(rating)
    if (!analysis?.predictionId) return
    try {
      await submitFeedback(analysis.predictionId, rating)
    } catch {
      // Keep UI responsive if feedback endpoint fails silently
    }
  }

  async function handleSubmitChallenge(e) {
    e.preventDefault()
    if (!analysis || analysis.approved) return
    if (!challengeReason.trim()) {
      setChallengeError('Please write why you want to challenge this rejected decision.')
      return
    }
    setChallengeError('')
    setChallenging(true)

    try {
      const applicantInput = analysis.input || buildPayloadFromForm(formData)
      const created = await submitChallenge({
        predictionId: analysis.predictionId,
        challengeReason: challengeReason.trim(),
        applicantInput,
      })
      setSubmittedCaseId(created.id)
      setChallengeReason('')
      setChallengeOpen(false)
    } catch (err) {
      setChallengeError(err.message || 'Failed to submit challenge.')
    } finally {
      setChallenging(false)
    }
  }

  async function handleReplySubmit(e, caseItem) {
    e.preventDefault()
    if (caseItem.status !== 'request_docs') return

    const draft = (replyDrafts[caseItem.id] || '').trim()
    if (!draft) {
      setReplyErrors((prev) => ({
        ...prev,
        [caseItem.id]: 'Please enter your reply or document details for the Reviewer.',
      }))
      return
    }

    setReplyErrors((prev) => ({ ...prev, [caseItem.id]: '' }))
    setReplySubmittingId(caseItem.id)
    try {
      await replyToChallenge({ caseId: caseItem.id, message: draft })
      setReplyDrafts((prev) => ({ ...prev, [caseItem.id]: '' }))
    } catch (err) {
      setReplyErrors((prev) => ({
        ...prev,
        [caseItem.id]: err.message || 'Failed to send reply.',
      }))
    } finally {
      setReplySubmittingId(null)
    }
  }

  const maxAbsShap = analysis
    ? Math.max(0.01, ...analysis.shapFeatures.map((f) => Math.abs(f.value)))
    : 1

  const alreadyChallengedId =
    submittedCaseId ||
    analysis?.challengeId ||
    cases.find((c) => c.predictionId === analysis?.predictionId)?.id ||
    null

  return (
    <div className="min-h-screen bg-slate-950 pb-20 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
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
                LoanWise <span className="text-emerald-400">AI</span>
              </span>
              <span className="block text-[11px] font-medium text-emerald-300">
                Applicant Portal · FastAPI + SHAP + Groq
              </span>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
              <span className="text-slate-400">Signed in as </span>
              <strong className="text-white">{user?.name}</strong>
              <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                Applicant
              </span>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen((prev) => !prev)}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              AI Chatbot
            </button>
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
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Real-Time Loan Assessment
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Loan Application Form, SHAP Breakdown &amp; Groq Explanation
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Enter any exact values (no rounding or amount limits), save every analysis
              automatically, ask the Groq AI Chatbot questions about your data, and challenge
              rejected loans directly via textbox.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="#saved-analyses"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              Saved Analyses ({savedPredictions.length}) ↓
            </a>
            <a
              href="#reviewer-replies"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              Reviewer Replies ({cases.length}) ↓
            </a>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Application Form */}
          <form
            onSubmit={handleRunAnalysis}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5"
          >
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-bold text-white">Loan Application Details</h2>
              <p className="text-xs text-slate-400">
                Accepts any exact values · Automatically saved on submission
              </p>
            </div>

            <div className="mt-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Load Quick Scenario
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {Object.entries(PRESET_APPLICATIONS).map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="annualIncome" className="block text-xs font-medium text-slate-300">
                  Annual Income ($)
                </label>
                <input
                  id="annualIncome"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={formData.annualIncome}
                  onChange={(e) => updateField('annualIncome', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="monthlyExpenses"
                  className="block text-xs font-medium text-slate-300"
                >
                  Monthly Expenses ($)
                </label>
                <input
                  id="monthlyExpenses"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={formData.monthlyExpenses}
                  onChange={(e) => updateField('monthlyExpenses', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="creditScore" className="block text-xs font-medium text-slate-300">
                    Credit Score (slider or exact number)
                  </label>
                  <input
                    id="creditScoreNumber"
                    type="number"
                    min="0"
                    step="any"
                    required
                    aria-label="Exact Credit Score"
                    value={formData.creditScore}
                    onChange={(e) => updateField('creditScore', e.target.value)}
                    className="w-24 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-right font-mono text-xs font-bold text-emerald-400 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <input
                  id="creditScore"
                  type="range"
                  min="300"
                  max="850"
                  value={Math.min(850, Math.max(300, Number(formData.creditScore) || 300))}
                  onChange={(e) => updateField('creditScore', Number(e.target.value))}
                  className="mt-2 w-full accent-emerald-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>300 (High Risk)</span>
                  <span>640 (Mid)</span>
                  <span>850 (Excellent)</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="loanAmountRequested"
                  className="block text-xs font-medium text-slate-300"
                >
                  Loan Amount ($)
                </label>
                <input
                  id="loanAmountRequested"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={formData.loanAmountRequested}
                  onChange={(e) => updateField('loanAmountRequested', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="loanTerm" className="block text-xs font-medium text-slate-300">
                  Loan Term (Months)
                </label>
                <input
                  id="loanTerm"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={formData.loanTerm}
                  onChange={(e) => updateField('loanTerm', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="outstandingDebt"
                  className="block text-xs font-medium text-slate-300"
                >
                  Outstanding Debt ($)
                </label>
                <input
                  id="outstandingDebt"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={formData.outstandingDebt}
                  onChange={(e) => updateField('outstandingDebt', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="existingLoans"
                  className="block text-xs font-medium text-slate-300"
                >
                  Existing Loans
                </label>
                <input
                  id="existingLoans"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formData.existingLoans}
                  onChange={(e) => updateField('existingLoans', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="loanPurpose" className="block text-xs font-medium text-slate-300">
                  Loan Purpose
                </label>
                <select
                  id="loanPurpose"
                  value={formData.loanPurpose}
                  onChange={(e) => updateField('loanPurpose', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Home">Home</option>
                  <option value="Vehicle">Vehicle</option>
                  <option value="Personal">Personal</option>
                  <option value="Education">Education</option>
                </select>
              </div>

              <div>
                <label htmlFor="loanType" className="block text-xs font-medium text-slate-300">
                  Loan Type
                </label>
                <select
                  id="loanType"
                  value={formData.loanType}
                  onChange={(e) => updateField('loanType', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Secured">Secured</option>
                  <option value="Unsecured">Unsecured</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="employmentStatus"
                  className="block text-xs font-medium text-slate-300"
                >
                  Employment Status
                </label>
                <select
                  id="employmentStatus"
                  value={formData.employmentStatus}
                  onChange={(e) => updateField('employmentStatus', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Employed">Employed</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Unemployed">Unemployed</option>
                </select>
              </div>

              <div>
                <label htmlFor="coApplicant" className="block text-xs font-medium text-slate-300">
                  Co-Applicant
                </label>
                <select
                  id="coApplicant"
                  value={formData.coApplicant}
                  onChange={(e) => updateField('coApplicant', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                {showAdvanced
                  ? '− Hide Additional Model Fields'
                  : '+ Show All 24 Model Fields (Interest Rate, History, Demographics)'}
              </button>

              {showAdvanced && (
                <div className="mt-3 grid gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="interestRate" className="block text-[11px] text-slate-300">
                      Interest Rate (%)
                    </label>
                    <input
                      id="interestRate"
                      type="number"
                      step="any"
                      min="0"
                      value={formData.interestRate}
                      onChange={(e) => updateField('interestRate', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="totalExistingLoanAmount"
                      className="block text-[11px] text-slate-300"
                    >
                      Total Existing Loan Amount ($)
                    </label>
                    <input
                      id="totalExistingLoanAmount"
                      type="number"
                      step="any"
                      min="0"
                      value={formData.totalExistingLoanAmount}
                      onChange={(e) => updateField('totalExistingLoanAmount', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="loanHistory" className="block text-[11px] text-slate-300">
                      Loan History
                    </label>
                    <select
                      id="loanHistory"
                      value={formData.loanHistory}
                      onChange={(e) => updateField('loanHistory', Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={1}>1 (Clean)</option>
                      <option value={0}>0 (Prior Issues)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="transactionFrequency"
                      className="block text-[11px] text-slate-300"
                    >
                      Transaction Frequency (/mo)
                    </label>
                    <input
                      id="transactionFrequency"
                      type="number"
                      step="1"
                      min="0"
                      value={formData.transactionFrequency}
                      onChange={(e) => updateField('transactionFrequency', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="education" className="block text-[11px] text-slate-300">
                      Education
                    </label>
                    <select
                      id="education"
                      value={formData.education}
                      onChange={(e) => updateField('education', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="High School">High School</option>
                      <option value="Graduate">Graduate</option>
                      <option value="Postgraduate">Postgraduate</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="occupationType" className="block text-[11px] text-slate-300">
                      Occupation Type
                    </label>
                    <select
                      id="occupationType"
                      value={formData.occupationType}
                      onChange={(e) => updateField('occupationType', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Salaried">Salaried</option>
                      <option value="Business">Business</option>
                      <option value="Freelancer">Freelancer</option>
                      <option value="Professional">Professional</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="residentialStatus" className="block text-[11px] text-slate-300">
                      Residential Status
                    </label>
                    <select
                      id="residentialStatus"
                      value={formData.residentialStatus}
                      onChange={(e) => updateField('residentialStatus', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Own">Own</option>
                      <option value="Rent">Rent</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cityTown" className="block text-[11px] text-slate-300">
                      City / Town
                    </label>
                    <select
                      id="cityTown"
                      value={formData.cityTown}
                      onChange={(e) => updateField('cityTown', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Urban">Urban</option>
                      <option value="Suburban">Suburban</option>
                      <option value="Rural">Rural</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="age" className="block text-[11px] text-slate-300">
                      Age
                    </label>
                    <input
                      id="age"
                      type="number"
                      step="1"
                      min="0"
                      value={formData.age}
                      onChange={(e) => updateField('age', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="dependents" className="block text-[11px] text-slate-300">
                      Dependents
                    </label>
                    <input
                      id="dependents"
                      type="number"
                      step="1"
                      min="0"
                      value={formData.dependents}
                      onChange={(e) => updateField('dependents', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="gender" className="block text-[11px] text-slate-300">
                      Gender
                    </label>
                    <select
                      id="gender"
                      value={formData.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="maritalStatus" className="block text-[11px] text-slate-300">
                      Marital Status
                    </label>
                    <select
                      id="maritalStatus"
                      value={formData.maritalStatus}
                      onChange={(e) => updateField('maritalStatus', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Divorced">Divorced</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="bankAccountHistory"
                      className="block text-[11px] text-slate-300"
                    >
                      Bank Account History (Years)
                    </label>
                    <input
                      id="bankAccountHistory"
                      type="number"
                      step="any"
                      min="0"
                      value={formData.bankAccountHistory}
                      onChange={(e) => updateField('bankAccountHistory', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {predictError && (
              <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {predictError}
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {isAnalyzing
                ? 'Running FastAPI Model + SHAP + Groq...'
                : 'Analyze Loan & Save Explanation'}
            </button>
          </form>

          {/* Prediction + SHAP + Groq + Challenge */}
          <div className="space-y-6 lg:col-span-7">
            {!analysis ? (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Ready for Real-Time Inference
                </span>
                <h3 className="mt-4 text-xl font-bold text-white">
                  Submit any values to run live ML + SHAP + Groq analysis
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-400">
                  Enter exact values (for example, loan amount{' '}
                  <code className="text-slate-200">934504</code>) or pick a preset and click{' '}
                  <strong className="text-slate-200">Analyze Loan &amp; Save Explanation</strong>.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Prediction Verdict · {analysis.modelName}
                        </span>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Saved · {analysis.predictionId}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3">
                        <h2
                          className={`text-2xl font-extrabold ${
                            analysis.approved ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {analysis.approved ? 'Loan Approved' : 'Loan Rejected'}
                        </h2>
                        {analysis.borderline && (
                          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                            Borderline Case
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-400">Approval Probability</span>
                      <p className="font-mono text-2xl font-extrabold text-white">
                        {analysis.probability}%
                      </p>
                    </div>
                  </div>

                  {alreadyChallengedId && (
                    <div className="mt-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs text-cyan-100">
                      <strong>Challenge {alreadyChallengedId} submitted!</strong> Your complete
                      application data and SHAP breakdown have been sent to a Fairness Reviewer.
                      Track their reply in{' '}
                      <a href="#reviewer-replies" className="font-bold underline">
                        Reviewer Replies
                      </a>
                      .
                    </div>
                  )}
                </div>

                {(() => {
                  const positiveFactors = analysis.shapFeatures.filter((f) => f.value >= 0)
                  const negativeFactors = analysis.shapFeatures.filter((f) => f.value < 0)
                  const activeFactors =
                    factorTab === 'positive' ? positiveFactors : negativeFactors

                  return (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                            Key Reasons Behind Your Result
                          </span>
                          <h3 className="mt-0.5 text-base font-bold text-white">
                            Positive vs. Negative Factors
                          </h3>
                        </div>

                        <div
                          className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1"
                          role="tablist"
                          aria-label="Positive and negative factors tabs"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={factorTab === 'positive'}
                            onClick={() => setFactorTab('positive')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              factorTab === 'positive'
                                ? 'bg-emerald-500 text-slate-950 shadow'
                                : 'text-slate-300 hover:text-emerald-300'
                            }`}
                          >
                            Positive ({positiveFactors.length})
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={factorTab === 'negative'}
                            onClick={() => setFactorTab('negative')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              factorTab === 'negative'
                                ? 'bg-rose-500 text-white shadow'
                                : 'text-slate-300 hover:text-rose-300'
                            }`}
                          >
                            Negative ({negativeFactors.length})
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-xs text-slate-400">
                        {factorTab === 'positive'
                          ? 'These details helped push your application toward approval.'
                          : 'These details made it harder to approve your application.'}
                      </p>

                      <div className="mt-4 max-h-[26rem] space-y-3 overflow-y-auto pr-1">
                        {activeFactors.length === 0 ? (
                          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
                            No {factorTab} factors were identified for this prediction.
                          </div>
                        ) : (
                          activeFactors.map((feat) => {
                            const positive = feat.value >= 0
                            const absVal = Math.abs(feat.value)
                            const strengthLabel =
                              absVal >= 0.12
                                ? 'Strong'
                                : absVal >= 0.04
                                  ? 'Moderate'
                                  : 'Slight'
                            const barWidth = `${Math.max(8, Math.round((absVal / maxAbsShap) * 100))}%`
                            return (
                              <div
                                key={feat.key}
                                className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3"
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-xs font-semibold text-slate-100 sm:text-sm">
                                    {feat.label}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      positive
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : 'bg-rose-500/15 text-rose-300'
                                    }`}
                                  >
                                    {strengthLabel} {positive ? 'Help' : 'Concern'}
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      positive ? 'bg-emerald-400' : 'bg-rose-400'
                                    }`}
                                    style={{ width: barWidth }}
                                  />
                                </div>
                                <p className="mt-1.5 text-xs text-slate-400">{feat.detail}</p>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )
                })()}

                <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-b from-cyan-500/10 to-slate-900/80 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Simple Everyday Explanation
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setChatOpen(true)}
                        className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-400/20"
                      >
                        Ask Chatbot About This
                      </button>
                      <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                        {analysis.groqExplanation.provider === 'groq'
                          ? 'AI Guide (Groq)'
                          : 'Simple Summary'}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-base font-bold text-white">
                    {analysis.groqExplanation.headline}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {analysis.groqExplanation.narrative}
                  </p>

                  <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Recommended Next Steps
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                      {analysis.groqExplanation.recommendations.map((rec) => (
                        <li key={rec} className="flex items-start gap-2">
                          <span className="mt-0.5 text-cyan-400" aria-hidden="true">
                            •
                          </span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs">
                    <span className="text-slate-400">Was this explanation clear?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleFeedback('helpful')}
                        className={`rounded-lg border px-3 py-1 font-medium transition ${
                          feedbackRating === 'helpful'
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        Yes, Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback('unclear')}
                        className={`rounded-lg border px-3 py-1 font-medium transition ${
                          feedbackRating === 'unclear'
                            ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                            : 'border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        Needs Clarity
                      </button>
                    </div>
                  </div>
                </div>

                {analysis.approved ? (
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                        ✓
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-emerald-300">
                          Loan Approved — Final Decision
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">
                          Approved loans are final and cannot be challenged or reverted.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                          Human-in-the-Loop Appeal
                        </span>
                        <h3 className="mt-1 text-base font-bold text-white">
                          Loan rejected? Challenge with your explanation
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          Write why you want to challenge this rejection. All 24 submitted fields,
                          SHAP values, and Groq explanation will be sent to a Fairness Reviewer.
                        </p>
                      </div>

                      {!challengeOpen && !alreadyChallengedId && (
                        <button
                          type="button"
                          onClick={() => setChallengeOpen(true)}
                          className="shrink-0 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                        >
                          Challenge Rejection
                        </button>
                      )}
                    </div>

                    {challengeOpen && (
                      <form
                        onSubmit={handleSubmitChallenge}
                        className="mt-4 space-y-3 border-t border-amber-500/20 pt-4"
                      >
                        <div>
                          <label
                            htmlFor="challengeReason"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Why do you want to challenge this decision?
                          </label>
                          <textarea
                            id="challengeReason"
                            rows={3}
                            value={challengeReason}
                            onChange={(e) => setChallengeReason(e.target.value)}
                            placeholder="Write your reason or missing financial context for the Fairness Reviewer..."
                            className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                          />
                          {challengeError && (
                            <p className="mt-1 text-xs text-rose-400">{challengeError}</p>
                          )}
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setChallengeOpen(false)}
                            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={challenging}
                            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                          >
                            {challenging ? 'Sending...' : 'Send Full Data & Challenge'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Saved Analyses History */}
        <section id="saved-analyses" className="mt-12 border-t border-slate-800 pt-10">
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Saved Submissions
            </span>
            <h2 className="mt-2 text-2xl font-bold text-white">Saved Analyses History</h2>
            <p className="mt-1 text-sm text-slate-400">
              Every prediction you submit is saved in SQLite with all inputs, SHAP values, and Groq
              explanations. Click any entry to reload it above.
            </p>
          </div>

          {casesLoading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
              Loading saved analyses...
            </div>
          ) : savedPredictions.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
              No saved analyses yet. Submit the form above to run and save your first prediction.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {savedPredictions.map((item) => (
                <article
                  key={item.predictionId}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        {item.predictionId}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          item.approved
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {item.approved ? 'Approved' : 'Rejected'} ({item.probability}%)
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-bold text-white">
                      ${Number(item.input?.loanAmountRequested || 0).toLocaleString()} ·{' '}
                      {item.input?.loanPurpose || 'Loan'} ({item.input?.loanTerm || '-'} mo)
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Income: ${Number(item.input?.annualIncome || 0).toLocaleString()} · Credit:{' '}
                      {item.input?.creditScore}
                    </p>
                    {item.challengeId && (
                      <p className="mt-2 text-[11px] font-semibold text-cyan-300">
                        Challenged: {item.challengeId}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLoadSavedPrediction(item)}
                    className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                  >
                    Load Details &amp; Explanation
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Applicant's Challenged Cases & Reviewer Replies */}
        <section id="reviewer-replies" className="mt-12 border-t border-slate-800 pt-10">
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Challenge Status &amp; Reviewer Replies
            </span>
            <h2 className="mt-2 text-2xl font-bold text-white">
              Your Submitted Reviews &amp; Fairness Reviewer Responses
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              You can reply with additional details only if the Reviewer requests more documents.
              Approved or upheld rejection rulings are final.
            </p>
          </div>

          {casesLoading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
              Loading your challenged cases from FastAPI...
            </div>
          ) : cases.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
              You have not challenged any rejected loan decisions yet.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {cases.map((item) => {
                const statusMeta = getAuditStatusMeta(item.status)
                const isFinalDecision =
                  item.status === 'override_approve' || item.status === 'uphold_decline'
                const canReplyDocs = item.status === 'request_docs'

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-xs font-bold text-white">
                          Case {item.id} · $
                          {Number(item.input.loanAmountRequested).toLocaleString()}{' '}
                          {item.input.loanPurpose} Loan
                        </span>
                        <p className="text-[11px] text-slate-400">
                          AI Score: {item.analysis.probability}%
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.classes}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Conversation Thread */}
                    <div className="mt-4 space-y-2.5">
                      {(item.messages && item.messages.length > 0
                        ? item.messages
                        : [
                            {
                              senderRole: 'applicant',
                              senderName: item.applicantName,
                              message: item.challengeReason,
                            },
                            ...(item.auditorNote
                              ? [
                                  {
                                    senderRole: 'reviewer',
                                    senderName: item.reviewedBy || 'Fairness Reviewer',
                                    message: item.auditorNote,
                                  },
                                ]
                              : []),
                          ]
                      ).map((msg, idx) => {
                        const isReviewer = msg.senderRole === 'reviewer'
                        return (
                          <div
                            key={`${item.id}-msg-${idx}`}
                            className={`rounded-xl border p-3 text-xs ${
                              isReviewer
                                ? 'border-cyan-500/25 bg-cyan-500/5 text-slate-200'
                                : 'border-amber-500/20 bg-amber-500/5 text-slate-200'
                            }`}
                          >
                            <span
                              className={`block text-[10px] font-bold uppercase tracking-wider ${
                                isReviewer ? 'text-cyan-300' : 'text-amber-300'
                              }`}
                            >
                              {isReviewer ? `Reviewer (${msg.senderName})` : 'You (Applicant)'}
                            </span>
                            <p className="mt-1 leading-relaxed">{msg.message}</p>
                          </div>
                        )
                      })}
                    </div>

                    {item.status === 'pending' && (
                      <p className="mt-3 text-xs text-slate-400">
                        Awaiting Fairness Reviewer response.
                      </p>
                    )}

                    {canReplyDocs && (
                      <form
                        onSubmit={(e) => handleReplySubmit(e, item)}
                        className="mt-4 space-y-2.5 border-t border-slate-800 pt-4"
                      >
                        <label
                          htmlFor={`reply-${item.id}`}
                          className="block text-xs font-semibold text-cyan-300"
                        >
                          Reviewer requested more documents — send your reply:
                        </label>
                        <textarea
                          id={`reply-${item.id}`}
                          rows={2}
                          value={replyDrafts[item.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Provide supporting document details, updated income proof, or clarification..."
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                        />
                        {replyErrors[item.id] && (
                          <p className="text-xs text-rose-400">{replyErrors[item.id]}</p>
                        )}
                        <button
                          type="submit"
                          disabled={replySubmittingId === item.id}
                          className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
                        >
                          {replySubmittingId === item.id
                            ? 'Sending Reply...'
                            : 'Send Document Reply to Reviewer'}
                        </button>
                      </form>
                    )}

                    {isFinalDecision && (
                      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] font-medium text-slate-400">
                        Decision finalized ({statusMeta.label}) — no further replies or reverts
                        allowed.
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <ApplicantChatbot
        activeAnalysis={analysis}
        currentInput={buildPayloadFromForm(formData)}
        isOpen={chatOpen}
        onToggle={() => setChatOpen((prev) => !prev)}
      />
    </div>
  )
}
