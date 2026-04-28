import { useEffect, useState } from 'react'
import { Bot, Building2, MessageSquareText, Mic, MicOff, SendHorizontal, ShieldCheck, Trash2, UserCircle2 } from 'lucide-react'

import { useAuth } from '../hooks/use-auth'
import { useChatSession } from '../features/chat/hooks/use-chat-session'
import { ChatChartRenderer } from '../features/chat/renderers/chat-chart-renderer'

export function ChatPage() {
  const { session } = useAuth()
  const { question, setQuestion, loading, error, result, chatHistory, chartConfig, handleSend, clearChat } = useChatSession()
  const [expandedMessages, setExpandedMessages] = useState({})
  const [isListening, setIsListening] = useState(false)
  const [recognition, setRecognition] = useState(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      const recog = new SpeechRecognition()
      recog.continuous = false
      recog.interimResults = false
      recog.lang = 'en-US'

      recog.onstart = () => setIsListening(true)
      recog.onend = () => setIsListening(false)
      recog.onresult = (event) => {
        const transcript = event.results[0][0].transcript
        setQuestion(transcript)
      }

      setRecognition(recog)
    }
  }, [setQuestion])

  const toggleListening = () => {
    if (!recognition) {
      alert('Speech recognition is not supported in your browser.')
      return
    }
    if (isListening) {
      recognition.stop()
    } else {
      recognition.start()
    }
  }

  const quickPrompts = [
    'Total transaction volume by month',
    'Approval rate by credit type',
    'Top 10 agencies by total credits amount',
    'Compare total balance by zone',
  ]

  return (
    <section className="page-fade">
      <header className="amen-glass-pro mb-6 flex flex-col justify-between gap-4 px-6 py-5 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-400 shadow-glow">
            <Building2 size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">AI Assistant</h1>
            <p className="text-xs text-slate-400">Strategic Banking Intelligence Powered by Fabric</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 shadow-sm">
            <ShieldCheck size={14} className="text-emerald-400" />
            Banking-grade Security
          </div>
          <div className="hidden items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 shadow-sm md:flex">
            <UserCircle2 size={14} className="text-emerald-400" />
            {session?.user?.fullName ?? 'User'}
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="amen-glass-pro flex min-h-[75vh] flex-col p-6">
          <div className="mb-4 flex items-center justify-between gap-2 text-emerald-400">
            <div className="flex items-center gap-2">
              <MessageSquareText size={18} />
              <h2 className="text-sm font-bold uppercase tracking-[0.2em]">Analytical Chat</h2>
            </div>
            <button
              type="button"
              onClick={clearChat}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 shadow-sm transition hover:bg-white/10"
            >
              <Trash2 size={12} />
              Reset
            </button>
          </div>
          
          <div className="mb-4 flex-1 space-y-4 overflow-y-auto rounded-[20px] border border-white/5 bg-black/20 p-4 scrollbar-thin scrollbar-thumb-white/10">
            {!chatHistory.length && (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                <Bot size={32} className="mx-auto mb-3 opacity-20" />
                Ask a business question about transactions, credit portfolio, or agency performance.
              </div>
            )}
            {chatHistory.map((m, idx) => {
              const isUser = m.role === 'Operations Lead'
              const isExpanded = Boolean(expandedMessages[m.id])
              const longText = (m.text || '').length > 240
              const visibleText = longText && !isExpanded ? `${m.text.slice(0, 240)}...` : m.text
              return (
                <div key={m.id ?? `${m.role}-${idx}`} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-[20px] border p-4 shadow-sm ${isUser ? 'border-emerald-500/20 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}>
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <p className={`text-[10px] font-bold uppercase tracking-widest ${isUser ? 'text-emerald-400' : 'text-slate-400'}`}>{m.role}</p>
                      <p className="text-[10px] text-slate-500 font-medium">{m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">{visibleText}</p>
                    {longText && (
                      <button
                        type="button"
                        onClick={() => setExpandedMessages((prev) => ({ ...prev, [m.id]: !isExpanded }))}
                        className="mt-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
                      >
                        {isExpanded ? 'Show less' : 'Show more'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            {loading && (
              <div className="flex items-center gap-3 text-sm font-semibold text-emerald-400">
                <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400"></div>
                <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:0.2s]"></div>
                <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:0.4s]"></div>
                <span className="ml-1">Synthesizing Insight...</span>
              </div>
            )}
            {error && <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-medium text-rose-400">{error}</div>}
          </div>

          <div className="mb-3 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setQuestion(prompt)}
                className="rounded-full border border-white/5 bg-white/5 px-4 py-1.5 text-[11px] font-medium text-slate-400 shadow-sm transition hover:border-emerald-500/30 hover:bg-emerald-500/5 hover:text-emerald-400"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-lg focus-within:border-emerald-500/40 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all">
            <Bot size={18} className="text-emerald-400" />
            <input
              type="text"
              placeholder="Ask a banking question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              disabled={loading}
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
            <div className="flex items-center gap-2 border-l border-white/10 pl-3">
              <button
                type="button"
                onClick={toggleListening}
                title={isListening ? 'Stop listening' : 'Start voice input'}
                className={`rounded-xl p-2.5 transition-all ${
                  isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={loading || !question.trim()}
                className="rounded-xl bg-emerald-600 p-2.5 text-white shadow-lg shadow-emerald-900/20 transition-all hover:bg-emerald-500 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-20 disabled:scale-100"
              >
                <SendHorizontal size={18} />
              </button>
            </div>
          </div>
        </section>

        <section className="amen-glass-pro flex min-h-[75vh] flex-col p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-400">Visualization Canvas</h2>
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-5 py-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400 shadow-sm">
              {result.chartType || 'Analytical View'}
            </span>
          </div>
          
          <div className="flex flex-1 flex-col gap-5 overflow-hidden">
            <div className="relative rounded-[24px] border border-white/10 bg-white/5 p-6 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Key Intelligence</p>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-200 font-medium">{result.text || 'Awaiting analytical query...'}</p>
            </div>

            <div className="relative flex-1 min-h-[350px] rounded-[24px] border border-white/5 bg-black/30 shadow-inner overflow-hidden flex flex-col">
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Data Visualization</p>
              </div>
              <div className="flex-1 w-full h-full min-h-0 p-4">
                <ChatChartRenderer chartType={result.chartType} chartConfig={chartConfig} />
              </div>
            </div>

            <div className="rounded-[24px] border border-white/10 bg-black/20 p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Generated Query</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Result Set: {(result.data || []).length} Rows</p>
              </div>
              <pre className="max-h-28 overflow-auto whitespace-pre-wrap text-[11px] font-mono text-slate-400 leading-relaxed bg-black/40 p-3 rounded-xl border border-white/5 scrollbar-thin scrollbar-thumb-white/10">
                {result.sql || '-- SQL will appear here'}
              </pre>
            </div>
          </div>
        </section>
      </section>
    </section>
  )
}
