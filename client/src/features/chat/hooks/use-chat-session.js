import { useMemo, useState } from 'react'

import { API_BASE_URL } from '../../../config/constants'

function buildMessage(role, text) {
  return {
    id: crypto.randomUUID(),
    role,
    text,
    createdAt: new Date().toISOString(),
  }
}

export function useChatSession() {
  const [question, setQuestion] = useState('Total transaction volume by month in 2024')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState({
    text: 'Ask a banking question to begin analysis.',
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
    return { rows: rows.slice(0, 25), xKey, yKey, yKeys }
  }, [result])

  const clearChat = () => {
    setChatHistory([])
    setError('')
  }

  const handleSend = async () => {
    const clean = question.trim()
    if (!clean || loading) return

    const now = Date.now()
    let shouldSend = true
    setChatHistory((prev) => {
      const lastUserMessage = [...prev].reverse().find((entry) => entry.role === 'Operations Lead')
      if (lastUserMessage && lastUserMessage.text.trim().toLowerCase() === clean.toLowerCase()) {
        const lastTime = Date.parse(lastUserMessage.createdAt || '')
        if (!Number.isNaN(lastTime) && now - lastTime < 8000) {
          shouldSend = false
          return prev
        }
      }
      return [...prev, buildMessage('Operations Lead', clean)]
    })
    if (!shouldSend) {
      return
    }
    setLoading(true)
    setError('')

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
      setChatHistory((prev) => [...prev, buildMessage('AI Analyst', payload.text)])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected failure'
      setError(message)
      setChatHistory((prev) => [...prev, buildMessage('AI Analyst', `Request failed: ${message}`)])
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
    clearChat,
  }
}
