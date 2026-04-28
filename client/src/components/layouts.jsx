import { BrainCircuit, Building2, CreditCard, LayoutDashboard, LockKeyhole, ShieldCheck, UserCircle2 } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from '../hooks/use-auth'

export function FloatingSidebarLayout() {
  const { session, clearSession } = useAuth()
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/chat', label: 'AI Assistant', icon: CreditCard },
    { to: '/ml-predictor', label: 'AI Predictor', icon: BrainCircuit },
  ]

  return (
    <main className="relative min-h-screen text-slate-100 overflow-hidden">
      <div className="trae-bg">
        <div className="trae-grid"></div>
        <div className="trae-particles"></div>
        <div className="trae-beams">
          <div className="trae-beam left-[5%] [animation-delay:-1s]"></div>
          <div className="trae-beam left-[15%] [animation-delay:-4s]"></div>
          <div className="trae-beam left-[25%] [animation-delay:-2s]"></div>
          <div className="trae-beam left-[40%] [animation-delay:-6s]"></div>
          <div className="trae-beam left-[55%] [animation-delay:-3s]"></div>
          <div className="trae-beam left-[70%] [animation-delay:-5s]"></div>
          <div className="trae-beam left-[85%] [animation-delay:-2s]"></div>
          <div className="trae-beam left-[95%] [animation-delay:-4s]"></div>
        </div>
        <div className="trae-sphere w-64 h-64 top-1/4 -left-32 opacity-20"></div>
        <div className="trae-sphere w-96 h-96 bottom-1/4 -right-48 opacity-10" style={{ animationDelay: '-5s' }}></div>
      </div>

      <header className="sticky top-0 z-40 border-b border-white/5 bg-black/20 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-400 shadow-glow">
              <Building2 size={18} />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">Amen Bank Tunisia</span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                  Banking Analytics
                </span>
              </div>
              <p className="text-xs text-slate-400">Premium dashboard for transactions, credit, and agency performance</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map(({ to, label, icon }) => {
              const IconComponent = icon
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => (
                    `group inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-lg'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`
                  )}
                  title={label}
                >
                  <IconComponent size={16} />
                  {label}
                </NavLink>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-2xl border border-white/5 bg-white/5 px-3 py-2 text-xs text-slate-300 shadow-sm md:flex">
              <ShieldCheck size={14} className="text-emerald-400" />
              Secure session
            </div>
            <div
              className="rounded-2xl border border-white/5 bg-white/5 px-3 py-2 text-slate-300 shadow-sm"
              title={`${session?.user?.fullName ?? 'User'} (${session?.user?.jobRole ?? 'Analyst'})`}
            >
              <UserCircle2 size={16} className="inline" />
            </div>
            <button
              type="button"
              onClick={clearSession}
              className="rounded-2xl border border-white/5 bg-white/5 px-3 py-2 text-slate-300 shadow-sm transition hover:bg-white/10"
              title="Logout"
            >
              <LockKeyhole size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-4 py-6 relative z-10">
        <Outlet />
      </div>
    </main>
  )
}

export function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="relative min-h-screen overflow-hidden text-slate-100">
      <div className="trae-bg">
        <div className="trae-grid"></div>
        <div className="trae-particles"></div>
        <div className="trae-beams">
          <div className="trae-beam left-[10%] [animation-delay:-2s]"></div>
          <div className="trae-beam left-[30%] [animation-delay:-5s]"></div>
          <div className="trae-beam left-[50%] [animation-delay:-1s]"></div>
          <div className="trae-beam left-[70%] [animation-delay:-4s]"></div>
          <div className="trae-beam left-[90%] [animation-delay:-3s]"></div>
        </div>
        <div className="trae-sphere w-64 h-64 top-1/4 -left-32 opacity-20"></div>
        <div className="trae-sphere w-96 h-96 bottom-1/4 -right-48 opacity-10" style={{ animationDelay: '-5s' }}></div>
      </div>
      
      <section className="relative mx-auto flex min-h-screen max-w-6xl items-center justify-center p-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/10 bg-black/40 shadow-2xl backdrop-blur-2xl lg:grid-cols-2">
          <aside className="hidden flex-col justify-between border-r border-white/5 bg-white/5 p-10 lg:flex">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-emerald-400">
                <Building2 size={16} />
                <span className="text-xs font-semibold uppercase tracking-[0.2em]">Amen Bank Intelligence Suite</span>
              </div>
              <h1 className="text-3xl font-semibold leading-tight text-white">AI-Powered Banking Analytics</h1>
              <p className="mt-4 text-sm text-slate-400">
                Strategic insight across transactions, credit portfolio quality, and agency performance—grounded in your local data.
              </p>
              <div className="mt-6 space-y-3">
                <div className="amen-glass-pro px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">Smart Analysis</p>
                  <p className="mt-1 text-xs text-slate-400">Ask in natural language and get SQL-backed answers with clean charts.</p>
                </div>
                <div className="amen-glass-pro px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">Executive Visualization</p>
                  <p className="mt-1 text-xs text-slate-400">Premium KPI cards and dashboards designed for decision-making.</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500">Secure session control. Banking-grade UI. Built for analysts.</p>
          </aside>
          <article className="p-8 sm:p-10 bg-black/20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold tracking-tight text-white">{title}</h2>
              <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
            </div>
            {children}
          </article>
        </div>
      </section>
    </main>
  )
}
