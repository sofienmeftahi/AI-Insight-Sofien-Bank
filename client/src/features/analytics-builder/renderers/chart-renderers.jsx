import { Filter, Layers3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Funnel,
  FunnelChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts'

function formatValue(value) {
  if (typeof value === 'number') {
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  }
  return String(value)
}

export function BuilderChartRenderer({ resultRows, filteredRows, chartType, isNumericLike, metricKeyPattern, toNumberIfPossible }) {
  if (!resultRows.length) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl bg-slate-900/60 text-center text-slate-400">
        <div>
          <Layers3 className="mx-auto mb-3 text-slate-500" size={28} />
          <p className="text-sm">No rows returned by SQL. Try another field/aggregation.</p>
        </div>
      </div>
    )
  }
  if (!filteredRows.length) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl bg-slate-900/60 text-center text-slate-400">
        <div>
          <Filter className="mx-auto mb-3 text-slate-500" size={28} />
          <p className="text-sm">All rows are filtered out. Adjust filter/search.</p>
        </div>
      </div>
    )
  }
  const rows = filteredRows
  const first = rows[0]
  const keys = Object.keys(first)
  const yKeys = keys.filter((k) => rows.some((row) => isNumericLike(row[k])))
  const metricKeys = yKeys.filter((k) => metricKeyPattern.test(k))
  const yKey = metricKeys[0] ?? yKeys[0] ?? keys[0]
  const xKey = keys.find((k) => k !== yKey && !isNumericLike(first[k])) ?? keys.find((k) => k !== yKey) ?? keys[0]
  const chartRows = rows.map((row) => ({ ...row, [yKey]: toNumberIfPossible(row[yKey]) }))
  const hasNumericY = rows.some((row) => isNumericLike(row?.[yKey]))

  if (!hasNumericY && chartType !== 'table') {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl bg-slate-900/60 text-center text-slate-400">
        <p className="text-sm">This chart type requires at least one numeric measure.</p>
      </div>
    )
  }

  if (chartType === 'kpi') {
    const value = rows[0]?.[yKey]
    return (
      <div className="flex h-full items-center justify-center rounded-2xl border border-violet-500/20 bg-slate-950/80">
        <div className="text-center">
          <p className="text-xs uppercase tracking-wide text-violet-300">{yKey}</p>
          <p className="mt-2 text-5xl font-semibold text-violet-100">
            {typeof value === 'number' ? value.toLocaleString() : String(value)}
          </p>
        </div>
      </div>
    )
  }

  if (chartType === 'table') {
    return (
      <div className="h-full overflow-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="sticky top-0 bg-slate-900">
            <tr>{Object.keys(rows[0] || {}).map((c) => <th key={c} className="px-2 py-1">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, 80).map((row, idx) => (
              <tr key={idx} className="border-t border-slate-800">
                {Object.keys(row).map((c) => <td key={c} className="px-2 py-1">{String(row[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="h-full transition-opacity duration-300 ease-out">
      <ResponsiveContainer width="100%" height="100%">
        {chartType === 'line' ? (
          <LineChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip formatter={(value) => formatValue(value)} />
            <Line dataKey={yKey} stroke="#6366f1" strokeWidth={3} />
          </LineChart>
        ) : chartType === 'area' ? (
          <AreaChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip formatter={(value) => formatValue(value)} />
            <Area dataKey={yKey} stroke="#3b82f6" fill="#3b82f655" />
          </AreaChart>
        ) : chartType === 'pie' ? (
          <PieChart>
            <Tooltip formatter={(value) => formatValue(value)} />
            <Pie data={rows.slice(0, 24)} dataKey={yKey} nameKey={xKey} outerRadius={120}>
              {rows.slice(0, 24).map((_, idx) => (
                <Cell key={idx} fill={['#3b82f6', '#6366f1', '#8b5cf6', '#22d3ee'][idx % 4]} />
              ))}
            </Pie>
          </PieChart>
        ) : chartType === 'donut' ? (
          <PieChart>
            <Tooltip />
            <Pie data={rows.slice(0, 24)} dataKey={yKey} nameKey={xKey} innerRadius={55} outerRadius={110}>
              {rows.slice(0, 24).map((_, idx) => (
                <Cell key={idx} fill={['#3b82f6', '#6366f1', '#8b5cf6', '#22d3ee'][idx % 4]} />
              ))}
            </Pie>
          </PieChart>
        ) : chartType === 'scatter' ? (
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} name={xKey} stroke="#94a3b8" />
            <YAxis dataKey={yKey} name={yKey} stroke="#94a3b8" />
            <Tooltip formatter={(value) => formatValue(value)} />
            <Scatter data={chartRows} fill="#6366f1" />
          </ScatterChart>
        ) : chartType === 'radar' ? (
          <RadarChart data={chartRows.slice(0, 12)}>
            <PolarGrid />
            <PolarAngleAxis dataKey={xKey} />
            <PolarRadiusAxis />
            <Radar dataKey={yKey} stroke="#8b5cf6" fill="#8b5cf655" />
          </RadarChart>
        ) : chartType === 'composed' ? (
          <ComposedChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip formatter={(value) => formatValue(value)} />
            <Legend />
            <Bar dataKey={yKey} fill="#4f46e5" />
            <Line dataKey={yKey} stroke="#22d3ee" />
          </ComposedChart>
        ) : chartType === 'treemap' ? (
          <Treemap data={rows.slice(0, 40).map((r) => ({ name: String(r[xKey]), size: Number(r[yKey]) || 0 }))} dataKey="size" aspectRatio={4 / 3} stroke="#0f172a" fill="#6366f1" />
        ) : chartType === 'funnel' ? (
          <FunnelChart>
            <Tooltip formatter={(value) => formatValue(value)} />
            <Funnel dataKey="value" data={rows.slice(0, 12).map((r) => ({ name: String(r[xKey]), value: Number(r[yKey]) || 0 }))} isAnimationActive />
          </FunnelChart>
        ) : chartType === 'map' ? (
          (() => {
            const latKey = keys.find((k) => k.toLowerCase().includes('lat'))
            const lonKey = keys.find((k) => k.toLowerCase().includes('lon') || k.toLowerCase().includes('lng'))
            if (!latKey || !lonKey) {
              return <div className="flex h-full items-center justify-center text-sm text-slate-400">Map needs latitude/longitude columns in result.</div>
            }
            return (
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={lonKey} name={lonKey} stroke="#94a3b8" />
                <YAxis dataKey={latKey} name={latKey} stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Scatter data={rows} fill="#22d3ee" />
              </ScatterChart>
            )
          })()
        ) : (
          <BarChart data={chartRows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip formatter={(value) => formatValue(value)} />
            <Bar dataKey={yKey} fill="#4f46e5" radius={[8, 8, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

export function ReportVisualRenderer({ visual, reportSlicerField, reportSlicerValue, isNumericLike, metricKeyPattern, toNumberIfPossible }) {
  const filteredVisualRows = (reportSlicerField && reportSlicerValue)
    ? visual.rows.filter((row) => String(row?.[reportSlicerField] ?? '') === reportSlicerValue)
    : visual.rows
  if (!filteredVisualRows.length) {
    return <div className="flex h-full items-center justify-center text-xs text-slate-500">No rows for selected slicer.</div>
  }
  const first = filteredVisualRows[0]
  const keys = Object.keys(first)
  const yKeys = keys.filter((k) => filteredVisualRows.some((row) => isNumericLike(row[k])))
  const metricKeys = yKeys.filter((k) => metricKeyPattern.test(k))
  const yKey = metricKeys[0] ?? yKeys[0] ?? keys[0]
  const nonMetricKeys = keys.filter((k) => k !== yKey)
  const xKey = nonMetricKeys.find((k) => !isNumericLike(first[k])) ?? nonMetricKeys[0] ?? keys[0]
  const chartRows = filteredVisualRows.map((row) => ({ ...row, [yKey]: toNumberIfPossible(row[yKey]) }))
  const hasNumericY = filteredVisualRows.some((row) => isNumericLike(row?.[yKey]))
  if (!hasNumericY && visual.chartType !== 'table') {
    return <div className="flex h-full items-center justify-center text-xs text-slate-500">Selected visual needs numeric measure.</div>
  }

  if (visual.chartType === 'kpi') {
    const value = filteredVisualRows[0]?.[yKey]
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-violet-500/20 bg-slate-950/70">
        <div className="text-center">
          <p className="text-xs uppercase tracking-wide text-violet-300">{yKey}</p>
          <p className="mt-2 text-3xl font-semibold text-violet-100">{typeof value === 'number' ? value.toLocaleString() : String(value)}</p>
        </div>
      </div>
    )
  }
  if (visual.chartType === 'table') {
    return (
      <div className="h-full overflow-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="sticky top-0 bg-slate-900"><tr>{Object.keys(filteredVisualRows[0] || {}).map((c) => <th key={c} className="px-2 py-1">{c}</th>)}</tr></thead>
          <tbody>{filteredVisualRows.slice(0, 40).map((row, idx) => <tr key={idx} className="border-t border-slate-800">{Object.keys(row).map((c) => <td key={c} className="px-2 py-1">{String(row[c])}</td>)}</tr>)}</tbody>
        </table>
      </div>
    )
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      {visual.chartType === 'line' ? (
        <LineChart data={chartRows}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey={xKey} stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" />
          <Tooltip formatter={(value) => formatValue(value)} />
          <Line dataKey={yKey} stroke="#6366f1" strokeWidth={2} />
        </LineChart>
      ) : visual.chartType === 'area' ? (
        <AreaChart data={chartRows}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey={xKey} stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" />
          <Tooltip formatter={(value) => formatValue(value)} />
          <Area dataKey={yKey} stroke="#3b82f6" fill="#3b82f655" />
        </AreaChart>
      ) : visual.chartType === 'pie' ? (
        <PieChart>
          <Tooltip formatter={(value) => formatValue(value)} />
          <Pie data={chartRows.slice(0, 12)} dataKey={yKey} nameKey={xKey} outerRadius={90}>
            {chartRows.slice(0, 12).map((_, idx) => (
              <Cell key={idx} fill={['#3b82f6', '#6366f1', '#8b5cf6', '#22d3ee'][idx % 4]} />
            ))}
          </Pie>
        </PieChart>
      ) : visual.chartType === 'donut' ? (
        <PieChart>
          <Tooltip formatter={(value) => formatValue(value)} />
          <Pie data={chartRows.slice(0, 12)} dataKey={yKey} nameKey={xKey} innerRadius={40} outerRadius={90}>
            {chartRows.slice(0, 12).map((_, idx) => (
              <Cell key={idx} fill={['#3b82f6', '#6366f1', '#8b5cf6', '#22d3ee'][idx % 4]} />
            ))}
          </Pie>
        </PieChart>
      ) : visual.chartType === 'scatter' ? (
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey={xKey} stroke="#94a3b8" />
          <YAxis dataKey={yKey} stroke="#94a3b8" />
          <Tooltip formatter={(value) => formatValue(value)} />
          <Scatter data={chartRows} fill="#6366f1" />
        </ScatterChart>
      ) : visual.chartType === 'radar' ? (
        <RadarChart data={filteredVisualRows.slice(0, 10)}>
          <PolarGrid />
          <PolarAngleAxis dataKey={xKey} />
          <PolarRadiusAxis />
          <Radar dataKey={yKey} stroke="#8b5cf6" fill="#8b5cf655" />
        </RadarChart>
      ) : visual.chartType === 'composed' ? (
        <ComposedChart data={chartRows}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey={xKey} stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" />
          <Tooltip formatter={(value) => formatValue(value)} />
          <Bar dataKey={yKey} fill="#4f46e5" />
          <Line dataKey={yKey} stroke="#22d3ee" />
        </ComposedChart>
      ) : visual.chartType === 'treemap' ? (
        <Treemap
          data={filteredVisualRows.slice(0, 30).map((r) => ({ name: String(r[xKey]), size: Number(r[yKey]) || 0 }))}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="#0f172a"
          fill="#6366f1"
        />
      ) : visual.chartType === 'funnel' ? (
        <FunnelChart>
          <Tooltip formatter={(value) => formatValue(value)} />
          <Funnel
            dataKey="value"
            data={filteredVisualRows.slice(0, 10).map((r) => ({ name: String(r[xKey]), value: Number(r[yKey]) || 0 }))}
          />
        </FunnelChart>
      ) : visual.chartType === 'map' ? (
        (() => {
          const latKey = keys.find((k) => k.toLowerCase().includes('lat'))
          const lonKey = keys.find((k) => k.toLowerCase().includes('lon') || k.toLowerCase().includes('lng'))
          if (!latKey || !lonKey) {
            return (
              <BarChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Bar dataKey={yKey} fill="#22d3ee" />
              </BarChart>
            )
          }
          return (
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey={lonKey} stroke="#94a3b8" />
              <YAxis dataKey={latKey} stroke="#94a3b8" />
              <Tooltip formatter={(value) => formatValue(value)} />
              <Scatter data={chartRows} fill="#22d3ee" />
            </ScatterChart>
          )
        })()
      ) : (
        <BarChart data={chartRows}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey={xKey} stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" />
          <Tooltip formatter={(value) => formatValue(value)} />
          <Bar dataKey={yKey} fill="#4f46e5" radius={[8, 8, 0, 0]} />
        </BarChart>
      )}
    </ResponsiveContainer>
  )
}
