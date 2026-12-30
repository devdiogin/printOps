import { useId, type ReactNode } from 'react'
import { parseISO } from 'date-fns'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { number } from '@/utils/dates'
import '../dashboard/consumption.css'
import './charts.css'
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const abbreviated = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
type Point = { month: string; value: number | null; partial?: boolean; tip: ReactNode }
export function TrendPlot({
  series,
  name,
  color = 'var(--primary)',
  decimals = false,
}: {
  series: Point[]
  name: string
  color?: string
  decimals?: boolean
}) {
  const id = useId()
  const axis = { axisLine: false, tickLine: false, fontSize: 12, stroke: 'var(--muted)' }
  const crossesYear = series[0].month.slice(0, 4) !== series[series.length - 1].month.slice(0, 4)
  function shortMonth(value: string) {
    const label = abbreviated.format(parseISO(value)).replace('.', '')
    return label[0].toUpperCase() + label.slice(1) + (crossesYear ? '/' + value.slice(2, 4) : '')
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 20, bottom: 4, right: 24, left: 8 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0.015} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
        <XAxis
          {...axis}
          dataKey="month"
          tickFormatter={shortMonth}
          tickMargin={10}
          minTickGap={10}
          interval="preserveStartEnd"
          padding={{ left: 16, right: 16 }}
        />
        <YAxis
          {...axis}
          width="auto"
          tickMargin={8}
          tickFormatter={(v: number) => (Math.abs(v) >= 10000 ? compact.format(v) : number(v))}
          allowDecimals={decimals}
        />
        <Tooltip
          filterNull={false}
          cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 4' }}
          animationDuration={150}
          content={({ active, label }) =>
            active ? (series.find((item) => item.month === label)?.tip ?? null) : null
          }
        />
        <Area
          type="monotone"
          dataKey="value"
          name={name}
          activeDot={{ r: 5 }}
          connectNulls={false}
          stroke={color}
          strokeWidth={2.5}
          fill={'url(#' + id + ')'}
          animationDuration={240}
          dot={({ cx, cy, index }) => {
            const point = series[index]
            if (!point || point.value == null || cx == null || cy == null) return <g key={index} />
            return (
              <g key={index}>
                {point.partial && <circle cx={cx} cy={cy} r={11} fill={color} opacity={0.18} />}
                <circle
                  cx={cx}
                  cy={cy}
                  r={point.partial ? 5 : 3.5}
                  stroke={color}
                  strokeWidth={2}
                  fill={point.partial ? color : 'var(--card)'}
                />
              </g>
            )
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
