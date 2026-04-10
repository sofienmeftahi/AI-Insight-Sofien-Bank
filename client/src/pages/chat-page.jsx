import { Bot, MessageSquareText, SendHorizontal, Sparkles, UserCircle2 } from 'lucide-react'

import { useAuth } from '../hooks/use-auth'
import { useChatSession } from '../features/chat/hooks/use-chat-session'
import { ChatChartRenderer } from '../features/chat/renderers/chat-chart-renderer'

export function ChatPage() {
  const { session } = useAuth()
  const { question, setQuestion, loading, error, result, chatHistory, chartConfig, handleSend } = useChatSession()

  return (
    <section className="page-fade rounded-3xl border border-cyan-500/20 bg-slate-900/70 p-6 shadow-glow backdrop-blur">
      <header className="mb-6 flex items-center justify-between rounded-2xl border border-cyan-500/20 bg-slate-900/70 px-5 py-4 shadow-glow">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300"><Sparkles size={20} /></div>
          <div>
            <h1 className="text-xl font-semibold tracking-wide text-slate-100">AI Assistant</h1>
            <p className="text-xs text-slate-400">Existing chat logic and backend connectivity preserved</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-300 md:flex">
          <UserCircle2 size={14} className="text-cyan-300" />
          {session?.user?.fullName ?? 'User'} - {session?.user?.jobRole ?? 'Analyst'}
        </div>
      </header>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="flex min-h-[70vh] flex-col rounded-2xl border border-cyan-500/20 bg-slate-900/70 p-4 shadow-glow backdrop-blur">
          <div className="mb-3 flex items-center gap-2 text-cyan-300">
            <MessageSquareText size={16} />
            <h2 className="text-sm font-medium uppercase tracking-[0.2em]">AI Dispatch Chat</h2>
          </div>
          <div className="mb-3 flex-1 space-y-3 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            {chatHistory.map((m, idx) => (
              <div key={`${m.role}-${idx}`} className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
                <p className="mb-1 text-xs uppercase tracking-wide text-cyan-300">{m.role}</p>
                <p className="text-sm text-slate-300">{m.text}</p>
              </div>
            ))}
            {loading && <div className="text-sm text-cyan-200">Running analysis...</div>}
            {error && <div className="text-sm text-rose-200">{error}</div>}
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
            <Bot size={16} className="text-cyan-300" />
            <input
              type="text"
              placeholder="Ask an English question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="w-full bg-transparent text-sm text-slate-200 outline-none placeholder:text-slate-500"
            />
            <button type="button" onClick={handleSend} className="rounded-md bg-cyan-500/20 p-2 text-cyan-300">
              <SendHorizontal size={14} />
            </button>
          </div>
        </section>

        <section className="flex min-h-[70vh] flex-col rounded-2xl border border-cyan-500/20 bg-slate-900/70 p-4 shadow-glow backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-cyan-300">AI Chart Canvas</h2>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
              {result.chartType}
            </span>
          </div>
          <div className="relative h-[44%] rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">Strategic Insight</p>
            <p className="mt-1 text-sm text-slate-300">{result.text}</p>
          </div>
          <div className="relative mt-3 h-[40%] rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <ChatChartRenderer chartType={result.chartType} chartConfig={chartConfig} />
          </div>
          <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">SQL</p>
            <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap text-xs text-slate-400">{result.sql}</pre>
            <p className="mt-2 text-xs text-slate-500">Rows: {(result.data || []).length}</p>
          </div>
        </section>
      </section>
    </section>
  )
}
