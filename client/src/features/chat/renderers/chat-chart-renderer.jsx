import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  XAxis,
  YAxis,
} from 'recharts'

import { COLORS } from '../../../config/constants'

function formatValue(value) {
  if (typeof value === 'number') {
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  }
  return String(value)
}

export function ChatChartRenderer({ chartType, chartConfig }) {
  const { rows, xKey, yKey, yKeys } = chartConfig
  if (!rows.length) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-700 text-sm text-slate-400">
        No chartable rows yet
      </div>
    )
  }

  if (chartType === 'kpi') {
    const kpiValue = rows[0]?.[yKey]
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-lg border border-cyan-500/20 bg-slate-950/70">
        <p className="mb-2 text-xs uppercase tracking-wider text-cyan-300">{yKey}</p>
        <p className="text-4xl font-semibold text-cyan-200">
          {typeof kpiValue === 'number' ? kpiValue.toLocaleString() : String(kpiValue)}
        </p>
      </div>
    )
  }

  if (chartType === 'table') {
    const cols = Object.keys(rows[0] ?? {})
    return (
      <div className="h-full overflow-auto rounded-lg border border-slate-800 bg-slate-950/70">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="sticky top-0 bg-slate-900">
            <tr>{cols.map((c) => <th key={c} className="px-3 py-2">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, 30).map((row, idx) => (
              <tr key={idx} className="border-t border-slate-800">
                {cols.map((c) => <td key={c} className="px-3 py-2">{String(row[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      {(() => {
        const hasNumericY = rows.some((row) => typeof row?.[yKey] === 'number')
        if (!hasNumericY && chartType !== 'table') {
          return (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Selected chart needs at least one numeric measure.
            </div>
          )
        }
        switch (chartType) {
          case 'line':
            return (
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Legend />
                <Line type="monotone" dataKey={yKey} stroke="#22d3ee" strokeWidth={2} dot={false} />
              </LineChart>
            )
          case 'bar':
            return (
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Legend />
                <Bar dataKey={yKey} fill="#60a5fa" />
              </BarChart>
            )
          case 'pie':
            return (
              <PieChart>
                <Tooltip formatter={(value) => formatValue(value)} />
                <Legend />
                <Pie data={rows.slice(0, 12)} dataKey={yKey} nameKey={xKey} outerRadius={110} label>
                  {rows.slice(0, 12).map((_, idx) => (
                    <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            )
          case 'area':
            return (
              <AreaChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Legend />
                <Area type="monotone" dataKey={yKey} stroke="#34d399" fill="#34d39966" />
              </AreaChart>
            )
          case 'scatter':
            return (
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} name={xKey} stroke="#94a3b8" />
                <YAxis dataKey={yKey} name={yKey} stroke="#94a3b8" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(value) => formatValue(value)} />
                <Scatter data={rows} fill="#f59e0b" />
              </ScatterChart>
            )
          case 'radar':
            return (
              <RadarChart data={rows.slice(0, 8)}>
                <PolarGrid />
                <PolarAngleAxis dataKey={xKey} />
                <PolarRadiusAxis />
                <Radar dataKey={yKey} stroke="#a78bfa" fill="#a78bfa66" fillOpacity={0.7} />
                <Legend />
              </RadarChart>
            )
          default:
            return (
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatValue(value)} />
                <Bar dataKey={yKeys[0] ?? yKey} fill="#22d3ee" />
              </BarChart>
            )
        }
      })()}
    </ResponsiveContainer>
  )
}
