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

function shortLabel(label) {
  const text = String(label ?? '')
  return text.length > 15 ? `${text.slice(0, 15)}...` : text
}

const AXIS_STYLE = {
  fontSize: '12px',
  fontWeight: 500,
  fill: '#64748b',
}

const LEGEND_STYLE = {
  fontSize: '13px',
  fontWeight: 600,
  paddingTop: '10px',
}

export function ChatChartRenderer({ chartType, chartConfig }) {
  const { rows, xKey, yKey, yKeys } = chartConfig
  if (!rows.length) {
    return (
      <div className="flex h-full items-center justify-center rounded-[20px] border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-400">
        No chartable rows yet
      </div>
    )
  }

  if (chartType === 'kpi') {
    const kpiValue = rows[0]?.[yKey]
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-[24px] border border-[#00843D]/10 bg-white shadow-sm">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-[#00843D]">{yKey.replace(/_/g, ' ')}</p>
        <p className="text-5xl font-bold tracking-tight text-slate-900">
          {typeof kpiValue === 'number' ? kpiValue.toLocaleString() : String(kpiValue)}
        </p>
      </div>
    )
  }

  if (chartType === 'table') {
    const cols = Object.keys(rows[0] ?? {})
    return (
      <div className="h-full overflow-auto rounded-[24px] border border-black/5 bg-white shadow-sm">
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-md">
            <tr>
              {cols.map((c) => (
                <th key={c} className="px-5 py-4 font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                  {c.replace(/_/g, ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, 50).map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                {cols.map((c) => (
                  <td key={c} className="px-5 py-3.5 whitespace-nowrap">
                    {formatValue(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="h-full w-full p-2">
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
                <LineChart data={rows} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey={xKey}
                    {...AXIS_STYLE}
                    tick={{ dy: 10 }}
                    tickFormatter={shortLabel}
                    interval="preserveStartEnd"
                  />
                  <YAxis {...AXIS_STYLE} tickFormatter={formatValue} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [formatValue(value), yKey]}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Line
                    type="monotone"
                    dataKey={yKey}
                    stroke="#00843D"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#00843D', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              )
            case 'bar':
              return (
                <BarChart data={rows.slice(0, 15)} margin={{ top: 10, right: 30, left: 10, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey={xKey}
                    {...AXIS_STYLE}
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                    tickFormatter={shortLabel}
                  />
                  <YAxis {...AXIS_STYLE} tickFormatter={formatValue} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [formatValue(value), yKey]}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Bar dataKey={yKey} fill="#00843D" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              )
            case 'pie':
              return (
                <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [formatValue(value), yKey]}
                  />
                  <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={LEGEND_STYLE} />
                  <Pie
                    data={rows.slice(0, 10)}
                    dataKey={yKey}
                    nameKey={xKey}
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    label={({ name, percent }) => `${shortLabel(name)} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {rows.slice(0, 10).map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              )
            case 'area':
              return (
                <AreaChart data={rows} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey={xKey} {...AXIS_STYLE} tick={{ dy: 10 }} tickFormatter={shortLabel} />
                  <YAxis {...AXIS_STYLE} tickFormatter={formatValue} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [formatValue(value), yKey]}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Area
                    type="monotone"
                    dataKey={yKey}
                    stroke="#00843D"
                    strokeWidth={3}
                    fill="url(#colorAmen)"
                    fillOpacity={0.15}
                  />
                  <defs>
                    <linearGradient id="colorAmen" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00843D" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00843D" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                </AreaChart>
              )
            case 'scatter':
              return (
                <ScatterChart margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey={xKey} name={xKey} {...AXIS_STYLE} tickFormatter={formatValue} />
                  <YAxis dataKey={yKey} name={yKey} {...AXIS_STYLE} tickFormatter={formatValue} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Scatter name={yKey} data={rows} fill="#00843D" />
                </ScatterChart>
              )
            case 'radar':
              return (
                <RadarChart data={rows.slice(0, 8)} margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey={xKey} {...AXIS_STYLE} />
                  <PolarRadiusAxis {...AXIS_STYLE} />
                  <Radar
                    name={yKey}
                    dataKey={yKey}
                    stroke="#00843D"
                    fill="#00843D"
                    fillOpacity={0.2}
                    strokeWidth={3}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                </RadarChart>
              )
            default:
              return (
                <BarChart data={rows.slice(0, 15)} margin={{ top: 10, right: 30, left: 10, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey={xKey} {...AXIS_STYLE} angle={-25} textAnchor="end" interval={0} tickFormatter={shortLabel} />
                  <YAxis {...AXIS_STYLE} tickFormatter={formatValue} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value) => [formatValue(value), yKey]}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Bar dataKey={yKeys[0] ?? yKey} fill="#00843D" radius={[6, 6, 0, 0]} />
                </BarChart>
              )
          }
        })()}
      </ResponsiveContainer>
    </div>
  )
}
