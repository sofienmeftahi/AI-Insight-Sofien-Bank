export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8020'
export const COLORS = ['#22d3ee', '#60a5fa', '#34d399', '#f59e0b', '#f472b6', '#a78bfa']
export const SESSION_KEY = 'logistics_auth_session'
export const REPORTS_STORAGE_KEY = 'analytics_saved_reports_v1'
export const METRIC_KEY_PATTERN = /^(sum_|avg_|count_|min_|max_|total_|kpi|metric|profit|sales|revenue)/i
