import { useAppState } from '../context/appState'
import { PIPELINE_STEPS } from '../data/landingContent'

export default function HowItWorksSection() {
  const { user, navigate } = useAppState()

  function handleOpenAnalysis() {
    if (!user) {
      navigate('/login')
      return
    }
    navigate(user.role === 'reviewer' ? '/review' : '/analysis')
  }

  return (
    <section id="how-it-works" className="border-b border-slate-800/80 bg-slate-900/40 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              End-to-End Architecture
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              ML Prediction + SHAP + Groq + Fairness Reviewer
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Every loan assessment flows through four accountable layers—combining predictive
              accuracy, mathematical interpretability, plain-English explanations, and dedicated
              human fairness governance.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAnalysis}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Open Interactive Portal →
          </button>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => (
            <article
              key={item.step}
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/90 p-6 transition hover:border-emerald-500/40"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-extrabold text-emerald-400/90">
                    {item.step}
                  </span>
                  <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                    {item.tag}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-white transition-colors group-hover:text-emerald-300">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
              <div className="mt-6 h-1 w-12 rounded-full bg-slate-800 transition-all group-hover:w-20 group-hover:bg-emerald-500/70" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
