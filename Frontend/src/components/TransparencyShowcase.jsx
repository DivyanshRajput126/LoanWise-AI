const ATTRIBUTE_GROUPS = [
  {
    category: 'Financial Health Indicators Evaluated',
    badge: 'Used for Scoring',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    items: [
      'Annual Income & Monthly Expenses',
      'Credit Score & Repayment History',
      'Existing Loans & Outstanding Debt',
      'Requested Loan Amount, Term & Purpose',
      'Employment Status & Banking Tenure',
    ],
  },
  {
    category: 'Demographic & Context Features Audited for Bias',
    badge: 'Monitored by Fairness Audit',
    badgeClass: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
    items: [
      'Gender, Age & Marital Status are included in the dataset/model',
      'Live Disparate Impact Ratio (80% rule) checks approval parity across groups',
      'SHAP quantifies exact demographic vs. financial feature influence',
      'Any rejected decision can be escalated to a human Fairness Reviewer',
      'Full 24-feature context is surfaced transparently on every review',
    ],
  },
]

export default function TransparencyShowcase() {
  return (
    <section
      id="transparency-preview"
      className="border-b border-slate-800/80 bg-slate-950 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Transparent Answers
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Know exactly why a loan was approved—or why it was not
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            LoanWise AI delivers clear, human-readable explanations for both outcomes, backed by
            observable financial indicators rather than hidden assumptions.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/70 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Example Approval Explanation
              </span>
              <span className="text-xs font-medium text-slate-400">Loan Approved</span>
            </div>

            <h3 className="mt-4 text-xl font-bold text-white">
              “Why was my loan approved?”
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Your credit score of <strong className="text-white">752</strong> and manageable
              debt-to-income ratio indicate consistent repayment reliability. Even with two active
              accounts, your annual income of <strong className="text-white">$81,753</strong> leaves
              sufficient monthly surplus to cover the requested{' '}
              <strong className="text-white">$23,360</strong> loan safely.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <span className="text-slate-400">Top Positive Signal</span>
                <p className="mt-1 font-semibold text-emerald-400">Credit Score (+34%)</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <span className="text-slate-400">Risk Offset</span>
                <p className="mt-1 font-semibold text-slate-200">Low Debt Load (+16%)</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-rose-500/25 bg-slate-900/70 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                Example Decline Explanation
              </span>
              <span className="text-xs font-medium text-slate-400">Not Approved</span>
            </div>

            <h3 className="mt-4 text-xl font-bold text-white">
              “Why was my loan not approved?”
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Your application was declined primarily because a credit score of{' '}
              <strong className="text-white">349</strong> falls below our risk threshold, and
              existing obligations (<strong className="text-white">$29,440</strong>) combined with
              monthly expenses (<strong className="text-white">$4,622</strong>) leave narrow capacity
              for new repayments.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <span className="text-slate-400">Primary Blocker</span>
                <p className="mt-1 font-semibold text-rose-400">Credit Score (-38%)</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <span className="text-slate-400">Actionable Next Step</span>
                <p className="mt-1 font-semibold text-amber-300">Lower Debt / Add Co-Applicant</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {ATTRIBUTE_GROUPS.map((group) => (
            <div
              key={group.category}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white">{group.category}</h3>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${group.badgeClass}`}
                >
                  {group.badge}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                {group.items.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
