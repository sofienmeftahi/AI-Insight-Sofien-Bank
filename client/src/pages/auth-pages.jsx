import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { API_BASE_URL } from '../config/constants'
import { useAuth } from '../hooks/use-auth'
import { AuthLayout } from '../components/layouts'
import heroImage from '../assets/hero.png'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { saveSession } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const from = location.state?.from?.pathname ?? '/'

  const onSubmit = async (event) => {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.detail ?? 'Login failed.')
      saveSession(payload)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected failure')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to access your analytics workspace.">
      <div className="mb-5 overflow-hidden rounded-2xl border border-cyan-500/20 bg-slate-950/60">
        <div className="relative h-32">
          <img src={heroImage} alt="Logistics analytics" className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/20 to-cyan-900/30" />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-cyan-200">
            <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-2 py-1">Secure session</span>
            <span className="rounded-full border border-violet-400/40 bg-violet-500/10 px-2 py-1">AI-ready workspace</span>
          </div>
        </div>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm text-slate-300">Email
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" />
        </label>
        <label className="block text-sm text-slate-300">Password
          <input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" />
        </label>
        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-400">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900" />
            Remember this device
          </label>
          <span className="text-cyan-300/90">Forgot password?</span>
        </div>
        {error && <p className="text-sm text-rose-300">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-cyan-500/80 px-4 py-3 font-medium text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="mt-5 text-sm text-slate-400">New account? <Link to="/signup" className="font-medium text-cyan-300 transition hover:text-cyan-200">Create one</Link></p>
    </AuthLayout>
  )
}

export function SignupPage() {
  const navigate = useNavigate()
  const { saveSession } = useAuth()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', jobRole: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (event) => {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.detail ?? 'Sign-up failed.')
      saveSession(payload)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected failure')
    } finally {
      setLoading(false)
    }
  }

  const updateField = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  return (
    <AuthLayout title="Create your account" subtitle="Start with secure access to your AI logistics workspace.">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm text-slate-300">Full Name<input required value={form.fullName} onChange={updateField('fullName')} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" /></label>
        <label className="block text-sm text-slate-300">Email<input required type="email" value={form.email} onChange={updateField('email')} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" /></label>
        <label className="block text-sm text-slate-300">Password<input required type="password" minLength={8} value={form.password} onChange={updateField('password')} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" /></label>
        <label className="block text-sm text-slate-300">Job Role<input required placeholder="Data Analyst, Logistics Manager..." value={form.jobRole} onChange={updateField('jobRole')} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-500/20" /></label>
        {error && <p className="text-sm text-rose-300">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-cyan-500/80 px-4 py-3 font-medium text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Creating account...' : 'Create Account'}</button>
      </form>
      <p className="mt-5 text-sm text-slate-400">Already registered? <Link to="/login" className="font-medium text-cyan-300 transition hover:text-cyan-200">Sign in</Link></p>
    </AuthLayout>
  )
}
