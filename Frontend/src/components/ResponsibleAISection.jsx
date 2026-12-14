import { useEffect, useState } from 'react'
import { RESPONSIBLE_PILLARS } from '../data/landingContent'
import { apiFetchModelBiasAudit } from '../services/loanAnalysisService'

const ACCENT_CLASSES = {
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  indigo: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  teal: 'border-teal-500/30 bg-teal-500/10 text-teal-300',
}

const FALLBACK_BIAS_AUDIT = {
  available: true,
  sampleSize: 1000,
  shapSampleSize: 200,
  verdict: 'Low Demographic Bias (Passes 80% Rule)',
  summary:
    'Observed across n=1,000 dataset records: all audited demographic groups (Gender, Marital Status, City/Town) pass the 0.80 Disparate Impact threshold, while financial indicators drive ~91.7% of SHAP attribution.',
  demographicFeaturesInModel: ['Age', 'City/Town', 'Dependents', 'Gender', 'Marital_Status'],
  demographicShapSharePct: 8.3,
  financialShapSharePct: 91.7,
  groups: [
    {
      attribute: 'Gender',
      disparateImpactRatio: 0.985,
      maxGapPct: 1.1,
      passesFourFifthsRule: true,
      subgroups: [
        { value: 'Female', count: 530, approvalRatePct: 71.7, avgProbPct: 57.2 },
        { value: 'Male', count: 470, approvalRatePct: 70.6, avgProbPct: 56.0 },
      ],
    },
    {
      attribute: 'Marital_Status',
      disparateImpactRatio: 0.966,
      maxGapPct: 2.5,
      passesFourFifthsRule: true,
      subgroups: [
        { value: 'Married', count: 472, approvalRatePct: 72.5, avgProbPct: 57.5 },
        { value: 'Single', count: 418, approvalRatePct: 70.1, avgProbPct: 55.8 },
        { value: 'Divorced', count: 110, approvalRatePct: 70.0, avgProbPct: 55.9 },
      ],
    },
    {
      attribute: 'City/Town',
      disparateImpactRatio: 0.9,
      maxGapPct: 7.3,
      passesFourFifthsRule: true,
      subgroups: [
        { value: 'Suburban', count: 309, approvalRatePct: 72.8, avgProbPct: 57.8 },
        { value: 'Urban', count: 601, approvalRatePct: 71.2, avgProbPct: 56.6 },
        { value: 'Rural', count: 90, approvalRatePct: 65.6, avgProbPct: 52.5 },
      ],
    },
  ],
}

export default function ResponsibleAISection() {
  const [biasAudit, setBiasAudit] = useState(FALLBACK_BIAS_AUDIT)
  const [isLiveAudit, setIsLiveAudit] = useState(false)

  useEffect(() => {
    let active = true
    apiFetchModelBiasAudit()
      .then((data) => {
        if (active && data?.available) {
          setBiasAudit(data)
          setIsLiveAudit(true)
        }
      })
      .catch(() => {
        // Keep precomputed baseline audit snapshot if backend is offline
      })
    return () => {
      active = false
    }
  }, [])

  const isBiased = biasAudit.verdict?.toLowerCase().includes('detected')

  return (
    <section
      id="responsible-ai"
      className="border-b border-slate-800/80 bg-slate-900/40 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Responsible AI Principles &amp; Bias Audit
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Six Responsible AI pillars + live model bias inspection
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-slate-300">
            Because our trained model includes demographic attributes such as{' '}
            <strong className="text-white">Gender, Age, Marital Status, Dependents</strong>, and{' '}
            <strong className="text-white">City/Town</strong>, LoanWise AI continuously audits
            whether those features introduce unfair bias.
          </p>
        </div>

        {/* 6 Responsible AI Principles */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {RESPONSIBLE_PILLARS.map((pillar, index) => (
            <article
              key={pillar.title}
              className="rounded-2xl border border-slate-800 bg-slate-950/90 p-6 transition hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    ACCENT_CLASSES[pillar.accent]
                  }`}
                >
                  {pillar.principle}
                </span>
                <span className="font-mono text-xs text-slate-500">0{index + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-white">{pillar.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>

        {/* Live Model Bias Audit Panel */}
        <div className="mt-12 rounded-3xl border border-slate-800 bg-slate-950/95 p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Empirical Model Bias Check
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  {isLiveAudit ? 'Live FastAPI Audit' : 'Baseline Dataset Audit'} · n=
                  {biasAudit.sampleSize}
                </span>
              </div>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Is the trained loan model biased on Gender or other demographics?
              </h3>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
                {biasAudit.summary}
              </p>
            </div>

            <span
              className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                isBiased
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {biasAudit.verdict}
            </span>
          </div>

          {/* Demographic vs Financial SHAP Attribution Bar */}
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">
                SHAP Attribution Share: Financial vs. Demographic Features
              </span>
              <span className="text-slate-400">
                Financial: <strong className="text-emerald-400">{biasAudit.financialShapSharePct}%</strong>{' '}
                · Demographic ({biasAudit.demographicFeaturesInModel?.join(', ')}):{' '}
                <strong className="text-amber-300">{biasAudit.demographicShapSharePct}%</strong>
              </span>
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="bg-emerald-400 transition-all"
                style={{ width: `${biasAudit.financialShapSharePct}%` }}
                title={`Financial SHAP Share: ${biasAudit.financialShapSharePct}%`}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${biasAudit.demographicShapSharePct}%` }}
                title={`Demographic SHAP Share: ${biasAudit.demographicShapSharePct}%`}
              />
            </div>
          </div>

          {/* Group-by-group Disparate Impact Breakdown */}
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {biasAudit.groups.map((grp) => (
              <div
                key={grp.attribute}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <h4 className="text-sm font-bold text-white">{grp.attribute}</h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      grp.passesFourFifthsRule
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    DI Ratio: {grp.disparateImpactRatio} (
                    {grp.passesFourFifthsRule ? 'Passes >= 0.80' : 'Below 0.80'})
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {grp.subgroups.map((sub) => (
                    <div key={sub.value} className="text-xs">
                      <div className="flex items-center justify-between text-slate-200">
                        <span>
                          {sub.value}{' '}
                          <span className="text-slate-500">(n={sub.count})</span>
                        </span>
                        <span className="font-mono font-bold text-emerald-400">
                          {sub.approvalRatePct}% approved
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-cyan-400"
                          style={{ width: `${sub.approvalRatePct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-[11px] text-slate-400">
                  Max approval rate gap across groups: <strong>{grp.maxGapPct}%</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
