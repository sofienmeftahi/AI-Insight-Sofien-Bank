// In dev, leave VITE_API_BASE_URL unset to use same-origin URLs so Vite proxies to the backend (avoids CORS / "Failed to fetch"). Set VITE_API_BASE_URL to call the API directly (e.g. a remote server).
const envUrl = import.meta.env.VITE_API_BASE_URL
const trimmed = envUrl != null ? String(envUrl).trim() : ''
export const API_BASE_URL =
  trimmed !== ''
    ? trimmed.replace(/\/$/, '')
    : import.meta.env.DEV
      ? ''
      : 'http://127.0.0.1:8040'
export const COLORS = ['#00843D', '#f59e0b', '#16a34a', '#10b981', '#0ea5e9', '#a3a3a3']
export const SESSION_KEY = 'amen_bank_auth_session'
export const METRIC_KEY_PATTERN = /^(sum_|avg_|count_|min_|max_|total_|kpi|metric|balance|amount|income|target)/i
