import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { API_BASE_URL } from '../config/constants'
import { useAuth } from '../hooks/use-auth'
import { AuthLayout } from '../components/layouts'
import heroImage from '../assets/hero.png'
import amenLogo from '../assets/amen-logo.svg'

function readApiError(payload, fallback) {
  const d = payload?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d.length) {
    return d.map((x) => (x && typeof x === 'object' && x.msg ? x.msg : String(x))).join(' ') || fallback
  }
  return fallback
}

async function readJsonBody(response) {
  const text = await response.text()
  if (!text.trim()) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(
      response.ok
        ? 'Unexpected response from server (not JSON).'
        : `Server error (${response.status}).`,
    )
  }
}

const NETWORK_ERROR_HINT =
  'Cannot reach the API. From the backend folder run: python -m uvicorn main:app --reload --port 8040. Then in client run npm run dev and open the localhost URL shown (Vite may use 5173, 5174, or another port if one is busy).'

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
      const payload = await readJsonBody(response)
      if (!response.ok) throw new Error(readApiError(payload, 'Login failed.'))
      saveSession(payload)
      navigate(from, { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected failure'
      if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
        setError(NETWORK_ERROR_HINT)
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to access your Amen Bank analytics workspace.">
      <div className="mb-6 overflow-hidden rounded-[22px] border border-white/10 bg-black/40 shadow-xl">
        <div className="relative h-32">
          <img src={heroImage} alt="" className="h-full w-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-emerald-900/10" />
          <div className="absolute inset-0 grid place-items-center px-4">
            <img
            
              src={amenLogo}
              alt="Amen Bank Tunisia"
              className="h-16 w-auto rounded-2xl"
            />
          </div>
        </div>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm text-slate-400">Email
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        <label className="block text-sm text-slate-400">Password
          <input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-400">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-white/20 bg-white/5 text-emerald-600 focus:ring-emerald-500" />
            Remember this device
          </label>
          <span className="font-semibold text-emerald-400 cursor-pointer hover:text-emerald-300 transition-colors">Forgot password?</span>
        </div>
        {error && <p className="text-sm text-rose-400 font-medium">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-2xl bg-emerald-600 px-4 py-3.5 font-bold text-white shadow-lg shadow-emerald-900/20 transition-all hover:bg-emerald-500 hover:scale-[1.02] active:scale-100 disabled:cursor-not-allowed disabled:opacity-40">
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-400 text-center">New account? <Link to="/signup" className="font-bold text-emerald-400 transition hover:text-emerald-300">Create one</Link></p>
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
      const payload = await readJsonBody(response)
      if (!response.ok) throw new Error(readApiError(payload, 'Sign-up failed.'))
      saveSession(payload)
      navigate('/', { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected failure'
      if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
        setError(NETWORK_ERROR_HINT)
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const updateField = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  return (
    <AuthLayout title="Create your account" subtitle="Start with secure access to your Amen Bank analytics workspace.">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm text-slate-400">Full Name
          <input required value={form.fullName} onChange={updateField('fullName')} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        <label className="block text-sm text-slate-400">Email
          <input required type="email" value={form.email} onChange={updateField('email')} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        <label className="block text-sm text-slate-400">Password
          <input required type="password" minLength={8} value={form.password} onChange={updateField('password')} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        <label className="block text-sm text-slate-400">Job Role
          <input required placeholder="Banking Analyst, Branch Manager..." value={form.jobRole} onChange={updateField('jobRole')} className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none shadow-sm transition focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10" />
        </label>
        {error && <p className="text-sm text-rose-400 font-medium">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-2xl bg-emerald-600 px-4 py-3.5 font-bold text-white shadow-lg shadow-emerald-900/20 transition-all hover:bg-emerald-500 hover:scale-[1.02] active:scale-100 disabled:cursor-not-allowed disabled:opacity-40">
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-400 text-center">Already registered? <Link to="/login" className="font-bold text-emerald-400 transition hover:text-emerald-300">Sign in</Link></p>
    </AuthLayout>
  )
}
