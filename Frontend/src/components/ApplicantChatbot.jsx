import { useState } from 'react'
import { useAppState } from '../context/appState'

const STARTER_QUESTIONS = [
  'Why did I get this decision?',
  'Did personal details like age or gender matter?',
  'What simple changes would improve my chances?',
  'What did the Reviewer say about my application?',
]

export default function ApplicantChatbot({ activeAnalysis, currentInput, isOpen, onToggle }) {
  const { askAssistant } = useAppState()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am your LoanWise AI helper. I only answer questions about your loan prediction, the reasons behind your result, fairness checks, or Reviewer replies—explained in simple everyday language.',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    const userMsg = { role: 'user', content: trimmed }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')
    setError('')
    setSending(true)

    try {
      const res = await askAssistant({
        message: trimmed,
        predictionId: activeAnalysis?.predictionId || null,
        currentInput,
        history: messages.slice(-8),
      })
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, provider: res.provider },
      ])
    } catch (err) {
      setError(err.message || 'Could not reach the Groq chatbot.')
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 flex h-[32rem] w-[22rem] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/70 sm:w-[25rem]">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <h3 className="text-sm font-bold text-white">LoanWise AI Chatbot</h3>
              </div>
              <p className="text-[11px] text-cyan-300">
                Scoped to your loan result &amp; explanation only
              </p>
            </div>
            <button
              type="button"
              onClick={onToggle}
              className="rounded-lg border border-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close AI assistant"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user'
              return (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-emerald-500 font-medium text-slate-950'
                        : 'border border-slate-800 bg-slate-950 text-slate-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {!isUser && msg.provider && (
                      <span className="mt-1.5 block text-[10px] font-semibold text-cyan-400">
                        {msg.provider === 'groq' ? 'Powered by Groq' : 'Context Summary'}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-400">
                  Reviewing your loan context with Groq...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 bg-slate-950/80 px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={sending}
                  className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {error && <p className="mb-1.5 text-[11px] text-rose-400">{error}</p>}

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about your loan decision..."
                className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 px-5 py-3 text-xs font-bold text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:brightness-110"
      >
        <span className="h-2 w-2 rounded-full bg-slate-950" />
        {isOpen ? 'Hide AI Assistant' : 'Ask Groq AI Assistant'}
      </button>
    </div>
  )
}
