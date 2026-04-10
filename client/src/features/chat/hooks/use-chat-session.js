import { useMemo, useState } from 'react'

import { API_BASE_URL } from '../../../config/constants'

export function useChatSession() {
  const [question, setQuestion] = useState('Show profit margin by region over time')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState({
    text: 'Ask a supply chain question to begin analysis.',
    data: [],
    chartType: 'table',
    sql: '-- pending query',
  })
  const [chatHistory, setChatHistory] = useState([])

  const chartConfig = useMemo(() => {
    const rows = result?.data ?? []
    if (!rows.length) return { rows: [], xKey: '', yKey: '', yKeys: [] }
    const first = rows[0]
    const keys = Object.keys(first)
    const yKeys = keys.filter((k) => typeof first[k] === 'number')
    const xKey = keys.find((k) => !yKeys.includes(k)) ?? keys[0]
    const yKey = yKeys[0] ?? keys[0]
    return { rows: rows.slice(0, 80), xKey, yKey, yKeys }
  }, [result])

  const handleSend = async () => {
    const clean = question.trim()
    if (!clean || loading) return

    setLoading(true)
    setError('')
    setChatHistory((prev) => [...prev, { role: 'Operations Lead', text: clean }])

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean }),
      })
      if (!response.ok) {
        throw new Error(`Backend responded with ${response.status}`)
      }
      const payload = await response.json()
      setResult(payload)
      setChatHistory((prev) => [...prev, { role: 'AI Analyst', text: payload.text }])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected failure'
      setError(message)
      setChatHistory((prev) => [...prev, { role: 'AI Analyst', text: `Request failed: ${message}` }])
    } finally {
      setLoading(false)
    }
  }

  return {
    question,
    setQuestion,
    loading,
    error,
    result,
    chatHistory,
    chartConfig,
    handleSend,
  }
}
