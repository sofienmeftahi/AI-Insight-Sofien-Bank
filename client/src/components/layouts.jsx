import { BarChart3, LayoutDashboard, LockKeyhole, Sparkles, Truck, UserCircle2 } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from '../hooks/use-auth'

export function FloatingSidebarLayout() {
  const { session, clearSession } = useAuth()
  const navItems = [
    { to: '/analytics', label: 'Analytics Builder', icon: BarChart3 },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/chat', label: 'AI Assistant', icon: Sparkles },
  ]

  return (
    <main className="min-h-screen bg-[#030712] text-slate-200">
      <div className="sticky top-3 z-40 mb-4">
        <aside className="mx-auto flex max-w-[1700px] items-center justify-between rounded-2xl border border-slate-700/70 bg-slate-900/45 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-cyan-300">
            <div className="rounded-xl bg-cyan-500/10 p-2">
              <Truck size={18} />
            </div>
            <span className="text-sm font-medium text-slate-200">Analytics Portal</span>
          </div>
          <nav className="flex items-center gap-2">
            {navItems.map(({ to, label, icon }) => {
              const IconComponent = icon
              return (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `group relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm transition ${isActive ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'}`}
                title={label}
              >
                <IconComponent size={16} />
                {label}
              </NavLink>
            )})}
          </nav>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-slate-800/80 px-3 py-2 text-cyan-200" title={`${session?.user?.fullName ?? 'User'} (${session?.user?.jobRole ?? 'Analyst'})`}>
              <UserCircle2 size={16} className="inline" />
            </div>
            <button
              type="button"
              onClick={clearSession}
              className="rounded-xl bg-rose-500/15 px-3 py-2 text-rose-300 transition hover:bg-rose-500/25"
              title="Logout"
            >
              <LockKeyhole size={16} />
            </button>
          </div>
        </aside>
      </div>
      <div className="px-4 pb-4">
        <Outlet />
      </div>
    </main>
  )
}

export function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#020617] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,#0f766e22,transparent_42%),radial-gradient(circle_at_bottom_left,#1d4ed822,transparent_40%)]" />
      <section className="relative mx-auto flex min-h-screen max-w-6xl items-center justify-center p-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900/80 shadow-2xl backdrop-blur lg:grid-cols-2">
          <aside className="hidden flex-col justify-between border-r border-slate-800 bg-slate-950/80 p-10 lg:flex">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-cyan-300">
                <Truck size={16} />
                <span className="text-xs uppercase tracking-[0.2em]">Logistics Intelligence Suite</span>
              </div>
              <h1 className="text-3xl font-semibold leading-tight text-slate-50">AI-Powered Logistics Analytics Dashboard</h1>
              <p className="mt-4 text-sm text-slate-400">
                Secure access to operational insights, AI-driven analysis, and executive-ready visuals.
              </p>
              <div className="mt-6 space-y-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-cyan-300">Smart Analysis</p>
                  <p className="mt-1 text-xs text-slate-400">Ask in natural language and get data-backed insights with SQL transparency.</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-violet-300">Executive Visualization</p>
                  <p className="mt-1 text-xs text-slate-400">Transform operational data into clean dashboards, KPIs, and decision-ready charts.</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500">Professional dark-mode interface with secure session control and analytics-first workflow.</p>
          </aside>
          <article className="p-8 sm:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-100">{title}</h2>
              <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
            </div>
            {children}
          </article>
        </div>
      </section>
    </main>
  )
}
