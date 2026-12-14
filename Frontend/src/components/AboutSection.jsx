export default function AboutSection() {
  return (
    <section id="overview" className="border-b border-slate-800/80 bg-slate-950 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Why LoanWise AI Exists
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Replacing opaque credit rejections with accountable intelligence
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Automated loan screening speeds up financial access, yet conventional black-box models
            leave borrowers guessing why they were rejected and risk amplifying historical bias.
            LoanWise AI is built to make credit predictions both accurate and human-understandable.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-rose-500/20 bg-slate-900/60 p-7">
            <div className="inline-flex items-center gap-2 rounded-lg bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
              Traditional Black-Box Lending AI
            </div>
            <h3 className="mt-4 text-xl font-bold text-white">
              Unexplained verdicts, zero recourse
            </h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-rose-400" aria-hidden="true">✕</span>
                <span>Returns a binary “Approved” or “Rejected” label with no explanation.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-rose-400" aria-hidden="true">✕</span>
                <span>Applicants do not know whether credit score, income, or existing debt drove the outcome.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-rose-400" aria-hidden="true">✕</span>
                <span>Hidden correlations with age, gender, or residential status can introduce unfair bias.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-rose-400" aria-hidden="true">✕</span>
                <span>No clear pathway for human review, feedback, or re-application improvement.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/10 to-slate-900/70 p-7">
            <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              The LoanWise AI Approach
            </div>
            <h3 className="mt-4 text-xl font-bold text-white">
              Clear predictions backed by transparent reasoning
            </h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-emerald-400" aria-hidden="true">✓</span>
                <span>Predicts approval likelihood alongside confidence and primary financial drivers.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-emerald-400" aria-hidden="true">✓</span>
                <span>Computes SHAP feature attributions and translates them into plain-English explanations via Groq.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-emerald-400" aria-hidden="true">✓</span>
                <span>Audits Gender, Age, Marital Status, and Location with live Disparate Impact &amp; SHAP bias checks.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 text-emerald-400" aria-hidden="true">✓</span>
                <span>Lets applicants challenge rejected loans and reply if a Fairness Reviewer requests documents.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
