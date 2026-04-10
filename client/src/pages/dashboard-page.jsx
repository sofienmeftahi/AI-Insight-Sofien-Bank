import { Activity } from 'lucide-react'

export function StaticDashboardPage() {
  return (
    <section className="page-fade rounded-3xl border border-cyan-500/20 bg-slate-900/70 p-6 shadow-glow backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-100">Power BI Operations View</h1>
        </div>
        <div className="hidden items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-300 md:flex">
          <Activity size={14} className="text-emerald-400" />
          System status: Online
        </div>
      </div>
      <div className="h-[82vh] overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
        <iframe
          title="Power BI Logistics Dashboard"
          src="https://app.powerbi.com/view?r=eyJrIjoiZGVtby1lbWJlZC1yZXBvcnQiLCJ0IjoiZGVmYXVsdCJ9"
          className="h-full w-full"
          loading="lazy"
          allowFullScreen
        />
      </div>
    </section>
  )
}
