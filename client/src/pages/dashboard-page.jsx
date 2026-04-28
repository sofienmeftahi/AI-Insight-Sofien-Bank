import { Activity } from 'lucide-react'

export function StaticDashboardPage() {
  const embedUrl = (import.meta.env.VITE_POWERBI_EMBED_URL || '').trim()
  const src = embedUrl || 'https://app.powerbi.com/view?r=eyJrIjoiZGVtby1lbWJlZC1yZXBvcnQiLCJ0IjoiZGVmYXVsdCJ9'
  return (
    <section className="page-fade">
      <div className="amen-glass-pro overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Strategic Overview</p>
            <h1 className="mt-1 text-xl font-semibold text-white">Amen Bank Power BI</h1>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 shadow-sm">
            <Activity size={14} className="text-emerald-400" />
            Live Analytics
          </div>
        </div>
        <div className="h-[78vh] bg-black/20">
          <iframe
            title="Amen Bank Power BI Dashboard"
            src={src}
            className="h-full w-full opacity-90 transition-opacity hover:opacity-100"
            loading="lazy"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  )
}
