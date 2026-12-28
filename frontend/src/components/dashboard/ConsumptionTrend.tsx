import { useId } from 'react'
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
import { monthLabel, number } from '@/utils/dates'
import type { DashboardData } from '@/utils/dashboardConsumption'

type Series = DashboardData['series']
const abbreviated = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
function shortMonth(value: string) {
  const name = abbreviated.format(parseISO(value)).replace('.', '')
  return name[0].toUpperCase() + name.slice(1)
}
const messages = {
  empty: 'Sem dados',
  error: 'Falha na consulta',
  invalid: 'Consumo ausente ou negativo',
  loading: 'Carregando',
} as const

function TrendTip({ point }: { point?: Series[number] }) {
  if (!point) return null
  return (
    <div className="chart-tip">
      <strong>
        {monthLabel(point.month)}
        {point.partial && ' · Período parcial'}
      </strong>
      <div>
        {point.status === 'ready'
          ? number(point.consumption) + ' impressões'
          : messages[point.status]}
      </div>
    </div>
  )
}

export function ConsumptionTrend({ series }: { series: Series }) {
  const id = useId()
  const loading = series.some((p) => p.status === 'loading')
  const available = series.some((p) => p.status === 'ready')
  const axis = { axisLine: false, tickLine: false, fontSize: 12, stroke: 'var(--muted)' }
  return (
    <>
      <div className="trend-plot" aria-busy={loading}>
        {loading && !available ? (
          <div
            className="consumption-skeleton animate-pulse"
            role="status"
            aria-label="Carregando evolução"
          />
        ) : !available ? (
          <div className="empty">
            {series.every((p) => p.status === 'empty')
              ? 'Sem dados para este intervalo.'
              : 'Não há valores válidos para exibir neste intervalo.'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 20, bottom: 4, right: 24, left: 8 }}>
              <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.015} />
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
                padding={{ left: 12, right: 6 }}
              />
              <YAxis
                {...axis}
                width="auto"
                tickMargin={8}
                tickFormatter={number}
                allowDecimals={false}
              />
              <Tooltip
                filterNull={false}
                cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 4' }}
                animationDuration={150}
                content={({ active, label }) =>
                  active ? <TrendTip point={series.find((item) => item.month === label)} /> : null
                }
              />
              <Area
                type="monotone"
                dataKey="consumption"
                name="Impressões"
                connectNulls={false}
                stroke="var(--primary)"
                strokeWidth={2.5}
                fill={'url(#' + id + ')'}
                animationDuration={240}
                dot={({ cx, cy, index }) => {
                  const point = series[index]
                  if (!point || point.consumption == null || cx == null || cy == null)
                    return <g key={index} />
                  return (
                    <g key={index}>
                      {point.partial && (
                        <circle cx={cx} cy={cy} r={11} fill="var(--primary)" opacity={0.18} />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={point.partial ? 5 : 3.5}
                        stroke="var(--primary)"
                        strokeWidth={2}
                        fill={point.partial ? 'var(--primary)' : 'var(--card)'}
                      />
                    </g>
                  )
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="trend-notes" aria-live="polite">
        {(['error', 'invalid', 'empty', 'loading'] as const).map((status) => {
          const group = series.filter((item) => item.status === status)
          if (!group.length || (status === 'empty' && group.length === series.length)) return null
          return (
            <p key={status} className={'trend-' + status}>
              <strong>{messages[status]}</strong> ·{' '}
              {group.map((item) => monthLabel(item.month)).join(', ')}
            </p>
          )
        })}
      </div>
      <ul className="sr-only" aria-label="Impressões por mês">
        {series.map((point) => (
          <li key={point.month}>
            {monthLabel(point.month)} ·{' '}
            {point.status === 'ready' ? number(point.consumption) : messages[point.status]}
            {point.partial && ' · Período parcial'}
          </li>
        ))}
      </ul>
    </>
  )
}
