import {
  ChartArea,
  ChartBarStacked,
  ChartColumnIncreasing,
  ChartLine,
  ChartPie,
  Filter,
  Gauge,
  LayoutDashboard,
  Map,
  Table,
  Target,
} from 'lucide-react'

export const chartOptions = [
  { id: 'bar', label: 'Bar', icon: ChartColumnIncreasing },
  { id: 'line', label: 'Line', icon: ChartLine },
  { id: 'area', label: 'Area', icon: ChartArea },
  { id: 'pie', label: 'Pie', icon: ChartPie },
  { id: 'donut', label: 'Donut', icon: ChartPie },
  { id: 'scatter', label: 'Scatter', icon: Target },
  { id: 'radar', label: 'Radar', icon: Gauge },
  { id: 'composed', label: 'Combo', icon: ChartBarStacked },
  { id: 'treemap', label: 'Treemap', icon: LayoutDashboard },
  { id: 'funnel', label: 'Funnel', icon: Filter },
  { id: 'kpi', label: 'KPI', icon: Gauge },
  { id: 'map', label: 'Map', icon: Map },
  { id: 'table', label: 'Table', icon: Table },
]

export const aggregationOptions = ['sum', 'avg', 'min', 'max', 'count']
