import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Download,
  Filter,
  Gauge,
  GripVertical,
  Plus,
  Search,
  Share2,
  Type,
  X,
} from 'lucide-react'

import { API_BASE_URL, METRIC_KEY_PATTERN, REPORTS_STORAGE_KEY } from '../config/constants'
import { chartOptions, aggregationOptions } from '../features/analytics-builder/constants'
import { useAnalyticsBootstrap } from '../features/analytics-builder/hooks/use-analytics-bootstrap'
import { BuilderChartRenderer, ReportVisualRenderer } from '../features/analytics-builder/renderers/chart-renderers'
import { isNumericLike, toNumberIfPossible } from '../utils/number'

function AnalyticsBuilderPage() {
  const [availableDimensions, setAvailableDimensions] = useState([])
  const [availableMeasures, setAvailableMeasures] = useState([])
  const [tables, setTables] = useState([])
  const [openTables, setOpenTables] = useState({})
  const [rowsBucket, setRowsBucket] = useState([])
  const [measureBucket, setMeasureBucket] = useState('')
  const [aggregation, setAggregation] = useState('sum')
  const [useTopLimit, setUseTopLimit] = useState(true)
  const [limit, setLimit] = useState(50)
  const [chartType, setChartType] = useState('bar')
  const [resultRows, setResultRows] = useState([])
  const [sqlText, setSqlText] = useState('-- Drag dimensions/measures, then click Run')
  const [loadingFields, setLoadingFields] = useState(false)
  const [runningQuery, setRunningQuery] = useState(false)
  const [error, setError] = useState('')
  const [reportVisuals, setReportVisuals] = useState([])
  const [draggedField, setDraggedField] = useState(null)
  const [dropZone, setDropZone] = useState('')
  const [slicerField, setSlicerField] = useState('')
  const [slicerValue, setSlicerValue] = useState('')
  const [quickSearch, setQuickSearch] = useState('')
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const [draggedVisualId, setDraggedVisualId] = useState('')
  const [reportSlicerField, setReportSlicerField] = useState('')
  const [reportSlicerValue, setReportSlicerValue] = useState('')
  const [reportName, setReportName] = useState('My Report')
  const [savedReports, setSavedReports] = useState([])
  useAnalyticsBootstrap({
    setLoadingFields,
    setError,
    setAvailableDimensions,
    setAvailableMeasures,
    setTables,
    setOpenTables,
    setSavedReports,
  })

  const onDragStart = (event, kind, fieldId) => {
    const payload = JSON.stringify({ kind, fieldId })
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/json', payload)
    event.dataTransfer.setData('text/plain', payload)
    setDraggedField({ kind, fieldId })
  }

  const parseDroppedPayload = (event) => {
    const jsonText = event.dataTransfer.getData('application/json')
    const plainText = event.dataTransfer.getData('text/plain')
    const raw = jsonText || plainText
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }

  const onDropRow = (event) => {
    event.preventDefault()
    const payload = parseDroppedPayload(event) || draggedField
    if (!payload) return
    if (payload.kind !== 'dimension') return
    setRowsBucket((prev) => (prev.includes(payload.fieldId) ? prev : [...prev, payload.fieldId]))
    setDropZone('')
    setDraggedField(null)
  }

  const onDropMeasure = (event) => {
    event.preventDefault()
    const payload = parseDroppedPayload(event) || draggedField
    if (!payload) return
    if (payload.kind !== 'measure') return
    setMeasureBucket(payload.fieldId)
    setDropZone('')
    setDraggedField(null)
  }

  const addFieldByClick = (kind, fieldId) => {
    if (kind === 'dimension') {
      setRowsBucket((prev) => (prev.includes(fieldId) ? prev : [...prev, fieldId]))
      return
    }
    if (kind === 'measure') {
      setMeasureBucket(fieldId)
    }
  }

  const runAnalysis = async () => {
    if (!measureBucket) {
      setError('Add at least one measure in Values. Rows are optional.')
      return
    }
    setRunningQuery(true)
    setError('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/analytics/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: rowsBucket,
          measure: measureBucket,
          aggregation,
          limit: useTopLimit ? limit : null,
        }),
      })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload.detail ?? 'Query failed')
      }
      setResultRows(payload.data ?? [])
      setSqlText(payload.sql ?? '-- no sql')
      if (payload.chartType) {
        setChartType(payload.chartType)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error')
    } finally {
      setRunningQuery(false)
    }
  }

  const addToReport = () => {
    if (!resultRows.length) {
      setError('Run SQL first, then add the visual to report.')
      return
    }
    const visual = {
      id: crypto.randomUUID(),
      chartType,
      rows: resultRows.slice(0, 120),
      sql: sqlText,
      title: `${aggregation.toUpperCase()} ${availableMeasures.find((m) => m.id === measureBucket)?.column ?? 'Metric'}`,
      size: 'md',
    }
    setReportVisuals((prev) => [...prev, visual])
  }

  const moveVisual = (id, direction) => {
    setReportVisuals((prev) => {
      const index = prev.findIndex((v) => v.id === id)
      if (index < 0) return prev
      const target = direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const tmp = next[index]
      next[index] = next[target]
      next[target] = tmp
      return next
    })
  }

  const setVisualSize = (id, size) => {
    setReportVisuals((prev) => prev.map((v) => (v.id === id ? { ...v, size } : v)))
  }

  const updateVisualTitle = (id, title) => {
    setReportVisuals((prev) => prev.map((v) => (v.id === id ? { ...v, title } : v)))
  }

  const handleVisualDrop = (targetId) => {
    if (!draggedVisualId || draggedVisualId === targetId) return
    setReportVisuals((prev) => {
      const from = prev.findIndex((v) => v.id === draggedVisualId)
      const to = prev.findIndex((v) => v.id === targetId)
      if (from < 0 || to < 0) return prev
      const copy = [...prev]
      const [item] = copy.splice(from, 1)
      copy.splice(to, 0, item)
      return copy
    })
    setDraggedVisualId('')
  }

  const persistReports = (nextReports) => {
    setSavedReports(nextReports)
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(nextReports))
  }

  const saveCurrentReport = () => {
    if (!reportVisuals.length) {
      setError('Add at least one visual before saving a report.')
      return
    }
    const cleanName = reportName.trim() || `Report ${new Date().toLocaleString()}`
    const payload = {
      id: crypto.randomUUID(),
      name: cleanName,
      createdAt: new Date().toISOString(),
      visuals: reportVisuals,
      slicerField: reportSlicerField,
      slicerValue: reportSlicerValue,
    }
    const next = [payload, ...savedReports].slice(0, 30)
    persistReports(next)
    setError('')
  }

  const loadSavedReport = (id) => {
    const selected = savedReports.find((r) => r.id === id)
    if (!selected) return
    setReportVisuals(selected.visuals || [])
    setReportSlicerField(selected.slicerField || '')
    setReportSlicerValue(selected.slicerValue || '')
    setReportName(selected.name || 'My Report')
    setError('')
  }

  const deleteSavedReport = (id) => {
    const next = savedReports.filter((r) => r.id !== id)
    persistReports(next)
  }

  const filteredRows = useMemo(() => {
    let rows = [...resultRows]
    if (slicerField && slicerValue) {
      rows = rows.filter((row) => String(row[slicerField]) === slicerValue)
    }
    if (quickSearch.trim()) {
      const q = quickSearch.trim().toLowerCase()
      rows = rows.filter((row) => Object.values(row).some((v) => String(v).toLowerCase().includes(q)))
    }
    return rows
  }, [resultRows, slicerField, slicerValue, quickSearch])

  const slicerOptions = useMemo(() => {
    if (!resultRows.length || !slicerField) return []
    return Array.from(new Set(resultRows.map((row) => String(row[slicerField])))).slice(0, 200)
  }, [resultRows, slicerField])

  return (
    <section className="page-fade relative overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900/60 p-6 shadow-2xl backdrop-blur">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,#1d4ed833,transparent_38%),radial-gradient(circle_at_bottom_left,#7c3aed22,transparent_35%)]" />
      <div className="absolute inset-0 -z-10 opacity-[0.18] [background-image:radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:18px_18px]" />
      <header className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Analytics {'>'} New Report</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-100">Analytics Builder</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800">
            <Share2 size={14} className="mr-2 inline" />
            Share
          </button>
          <button type="button" className="rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-500/20 transition hover:opacity-90">
            <Download size={14} className="mr-2 inline" />
            Export
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <aside className="rounded-2xl bg-slate-900/75 p-4 shadow-xl lg:col-span-3">
          <p className="mb-3 text-xs uppercase tracking-wide text-slate-400">Semantic Model Tables</p>
          {loadingFields && <p className="mb-3 text-xs text-slate-400">Loading fields from Fabric...</p>}
          {error && <p className="mb-3 text-xs text-rose-300">{error}</p>}
          <div className="max-h-[72vh] space-y-2 overflow-auto pr-1">
            {tables.map((tableItem) => {
              const tableName = tableItem.name
              const isOpen = Boolean(openTables[tableName])
              return (
                <div key={tableName} className="rounded-xl border border-slate-800 bg-slate-900/70">
                  <button
                    type="button"
                    onClick={() => setOpenTables((prev) => ({ ...prev, [tableName]: !isOpen }))}
                    className="flex w-full items-center justify-between px-3 py-2 text-left"
                  >
                    <span className="text-sm font-medium text-slate-200">{tableName.split('.').pop()}</span>
                    <span className="text-xs text-slate-500">{isOpen ? 'hide' : 'show'}</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-1 border-t border-slate-800 px-2 py-2">
                      {(tableItem.columns || []).map((col) => {
                        const fieldId = col.id
                        const kind = col.kind
                        if (!kind || !fieldId) return null
                        return (
                          <button
                            key={`${tableName}.${col.column}`}
                            type="button"
                            draggable
                            onDragStart={(event) => onDragStart(event, kind, fieldId)}
                            onMouseDown={() => setDraggedField({ kind, fieldId })}
                            onClick={() => addFieldByClick(kind, fieldId)}
                            className="w-full rounded-lg bg-slate-800/70 px-2 py-1 text-left text-xs text-slate-300 transition hover:bg-slate-700"
                            title="Drag or click to add"
                          >
                            {kind === 'measure' ? <Gauge size={12} className="mr-1 inline text-violet-300" /> : null}
                            {col.column}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </aside>

        <section className="rounded-2xl bg-slate-900/75 p-4 shadow-xl xl:col-span-7">
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <div
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'copy'
              }}
              onDragEnter={() => setDropZone('rows')}
              onDragLeave={() => setDropZone('')}
              onDrop={onDropRow}
              className={`min-h-16 rounded-xl border border-dashed p-2 transition ${dropZone === 'rows' ? 'border-cyan-400 bg-cyan-500/10' : 'border-slate-700 bg-slate-950/60'}`}
            >
              <p className="mb-1 text-[11px] uppercase tracking-wide text-slate-400">Rows (Drop dimensions)</p>
              <div className="flex flex-wrap gap-2">
                {rowsBucket.map((fieldId) => {
                  const field = availableDimensions.find((d) => d.id === fieldId)
                  if (!field) return null
                  return (
                    <span key={fieldId} className="inline-flex items-center gap-1 rounded-lg bg-blue-500/20 px-2 py-1 text-xs text-blue-100">
                      {field.column}
                      <button type="button" onClick={() => setRowsBucket((prev) => prev.filter((v) => v !== fieldId))}>
                        <X size={12} />
                      </button>
                    </span>
                  )
                })}
                {!rowsBucket.length && <span className="text-xs text-slate-500">Drag dimensions here</span>}
              </div>
            </div>
            <div
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'copy'
              }}
              onDragEnter={() => setDropZone('values')}
              onDragLeave={() => setDropZone('')}
              onDrop={onDropMeasure}
              className={`min-h-16 rounded-xl border border-dashed p-2 transition ${dropZone === 'values' ? 'border-violet-400 bg-violet-500/10' : 'border-slate-700 bg-slate-950/60'}`}
            >
              <p className="mb-1 text-[11px] uppercase tracking-wide text-slate-400">Values (Drop one measure)</p>
              <div className="flex flex-wrap gap-2">
                {measureBucket ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 px-2 py-1 text-xs text-violet-100">
                    {availableMeasures.find((m) => m.id === measureBucket)?.column ?? measureBucket}
                    <button type="button" onClick={() => setMeasureBucket('')}>
                      <X size={12} />
                    </button>
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Drag measure here</span>
                )}
              </div>
            </div>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <select value={aggregation} onChange={(event) => setAggregation(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200">
              {aggregationOptions.map((a) => <option key={a} value={a}>{a.toUpperCase()}</option>)}
            </select>
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={useTopLimit}
                onChange={(event) => setUseTopLimit(event.target.checked)}
              />
              Use TOP
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={limit}
              onChange={(event) => setLimit(Number(event.target.value || 50))}
              disabled={!useTopLimit}
              className="w-28 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={runAnalysis}
              disabled={runningQuery}
              className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-500/20 transition hover:opacity-90 disabled:opacity-60"
            >
              <Plus size={14} className="mr-1 inline" />
              {runningQuery ? 'Running...' : 'Run SQL'}
            </button>
            <button
              type="button"
              onClick={addToReport}
              className="rounded-lg border border-slate-700 bg-slate-950/70 px-4 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
            >
              Add to Report
            </button>
            <button
              type="button"
              onClick={() => setShowFilterPanel((prev) => !prev)}
              className={`rounded-lg border px-4 py-2 text-sm transition ${showFilterPanel ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200' : 'border-slate-700 bg-slate-950/70 text-slate-200 hover:bg-slate-800'}`}
            >
              <Filter size={14} className="mr-1 inline" />
              Filters
            </button>
            <div className="ml-auto flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-1">
              <Search size={14} className="text-slate-400" />
              <input
                value={quickSearch}
                onChange={(event) => setQuickSearch(event.target.value)}
                placeholder="Search in result..."
                className="w-40 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
              />
            </div>
          </div>
          {showFilterPanel && (
            <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <select
                value={slicerField}
                onChange={(event) => {
                  setSlicerField(event.target.value)
                  setSlicerValue('')
                }}
                className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200"
              >
                <option value="">Filter field (optional)</option>
                {(Object.keys(resultRows[0] || {})).map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <select
                value={slicerValue}
                onChange={(event) => setSlicerValue(event.target.value)}
                disabled={!slicerField}
                className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 disabled:opacity-60"
              >
                <option value="">Filter value (optional)</option>
                {slicerOptions.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          )}
          <div className="h-[500px] rounded-2xl bg-slate-950/70 p-3">
            <BuilderChartRenderer
              resultRows={resultRows}
              filteredRows={filteredRows}
              chartType={chartType}
              isNumericLike={isNumericLike}
              metricKeyPattern={METRIC_KEY_PATTERN}
              toNumberIfPossible={toNumberIfPossible}
            />
          </div>
          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs uppercase tracking-wide text-cyan-300">Generated SQL</p>
            <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap text-xs text-slate-400">{sqlText}</pre>
          </div>
          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <p className="text-xs uppercase tracking-wide text-cyan-300">Report Canvas</p>
              <div className="ml-auto grid grid-cols-1 gap-2 md:grid-cols-3">
                <select
                  value={reportSlicerField}
                  onChange={(event) => {
                    setReportSlicerField(event.target.value)
                    setReportSlicerValue('')
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200"
                >
                  <option value="">Global slicer field</option>
                  {Array.from(new Set(reportVisuals.flatMap((v) => Object.keys(v.rows?.[0] || {}))))
                    .map((field) => <option key={field} value={field}>{field}</option>)}
                </select>
                <select
                  value={reportSlicerValue}
                  onChange={(event) => setReportSlicerValue(event.target.value)}
                  disabled={!reportSlicerField}
                  className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 disabled:opacity-60"
                >
                  <option value="">Global slicer value</option>
                  {Array.from(new Set(
                    reportVisuals.flatMap((v) => (v.rows || []).map((row) => String(row?.[reportSlicerField] ?? '')))
                  )).filter(Boolean).map((val) => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setReportSlicerField('')
                    setReportSlicerValue('')
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                >
                  Clear slicer
                </button>
              </div>
            </div>
            <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-3">
              <input
                value={reportName}
                onChange={(event) => setReportName(event.target.value)}
                placeholder="Report name..."
                className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 outline-none"
              />
              <button
                type="button"
                onClick={saveCurrentReport}
                className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-3 py-2 text-xs font-medium text-white shadow-lg shadow-violet-500/20"
              >
                Save Report
              </button>
              <select
                onChange={(event) => event.target.value && loadSavedReport(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200"
                value=""
              >
                <option value="">Load saved report...</option>
                {savedReports.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            {!!savedReports.length && (
              <div className="mb-3 rounded-xl border border-slate-800 bg-slate-950/50 p-2">
                <p className="mb-2 text-[11px] uppercase tracking-wide text-slate-400">Saved Reports</p>
                <div className="space-y-1">
                  {savedReports.slice(0, 5).map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-md bg-slate-900/70 px-2 py-1">
                      <button type="button" onClick={() => loadSavedReport(r.id)} className="text-xs text-cyan-300 hover:text-cyan-200">
                        {r.name}
                      </button>
                      <button type="button" onClick={() => deleteSavedReport(r.id)} className="text-xs text-rose-300 hover:text-rose-200">
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {!reportVisuals.length ? (
              <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-700 text-sm text-slate-500">
                Build and add visuals. They will stack here like report tiles.
              </div>
            ) : (
              <div className="flex flex-wrap items-start gap-3">
                {reportVisuals.map((visual) => (
                  <article
                    key={visual.id}
                    draggable
                    onDragStart={() => setDraggedVisualId(visual.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => handleVisualDrop(visual.id)}
                    className="shrink-0 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                    style={{
                      width: visual.size === 'sm' ? '340px' : visual.size === 'lg' ? '780px' : '520px',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex w-full items-center gap-2">
                        <GripVertical size={13} className="cursor-grab text-slate-500" title="Drag to reorder" />
                        <Type size={13} className="text-slate-500" />
                        <input
                          value={visual.title}
                          onChange={(event) => updateVisualTitle(visual.id, event.target.value)}
                          className="w-full rounded-md border border-slate-700 bg-slate-950/70 px-2 py-1 text-sm text-slate-200 outline-none"
                        />
                      </div>
                      <div className="ml-2 flex items-center gap-1">
                        <button type="button" onClick={() => moveVisual(visual.id, 'up')} className="rounded-md bg-slate-800/80 p-1 text-slate-300"><ArrowUp size={12} /></button>
                        <button type="button" onClick={() => moveVisual(visual.id, 'down')} className="rounded-md bg-slate-800/80 p-1 text-slate-300"><ArrowDown size={12} /></button>
                        <button type="button" onClick={() => setVisualSize(visual.id, 'sm')} className={`rounded-md px-2 py-1 text-[10px] ${visual.size === 'sm' ? 'bg-cyan-500/30 text-cyan-100' : 'bg-slate-800/80 text-slate-300'}`}>S</button>
                        <button type="button" onClick={() => setVisualSize(visual.id, 'md')} className={`rounded-md px-2 py-1 text-[10px] ${visual.size === 'md' ? 'bg-cyan-500/30 text-cyan-100' : 'bg-slate-800/80 text-slate-300'}`}>M</button>
                        <button type="button" onClick={() => setVisualSize(visual.id, 'lg')} className={`rounded-md px-2 py-1 text-[10px] ${visual.size === 'lg' ? 'bg-cyan-500/30 text-cyan-100' : 'bg-slate-800/80 text-slate-300'}`}>L</button>
                        <button
                          type="button"
                          onClick={() => setReportVisuals((prev) => prev.filter((v) => v.id !== visual.id))}
                          className="rounded-md bg-rose-500/15 p-1 text-rose-300"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500">Drag the bottom-right corner to resize freely.</div>
                    <div
                      className="mt-1 resize overflow-auto rounded-lg border border-dashed border-slate-700 bg-slate-950/30 p-1"
                      style={{ minWidth: '300px', minHeight: '220px', width: '100%', height: '340px', maxWidth: '100%' }}
                    >
                      <div className="h-full w-full">
                        <ReportVisualRenderer
                          visual={visual}
                          reportSlicerField={reportSlicerField}
                          reportSlicerValue={reportSlicerValue}
                          isNumericLike={isNumericLike}
                          metricKeyPattern={METRIC_KEY_PATTERN}
                          toNumberIfPossible={toNumberIfPossible}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="rounded-2xl bg-slate-900/75 p-4 shadow-xl xl:col-span-2">
          <p className="mb-3 text-xs uppercase tracking-wide text-slate-400">Visualizations</p>
          <div className="grid grid-cols-2 gap-2">
            {chartOptions.map((option) => {
              const Icon = option.icon
              return (
              <button
                key={option.id}
                type="button"
                onClick={() => setChartType(option.id)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm transition ${chartType === option.id ? 'bg-gradient-to-r from-blue-500/70 to-violet-500/70 text-white' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}
              >
                <Icon size={14} />
                {option.label}
              </button>
            )})}
          </div>
        </aside>
      </div>
    </section>
  )
}

export { AnalyticsBuilderPage }
