import { TrendPlot } from '../reports/TrendPlot'
import { monthLabel, number } from '@/utils/dates'
import type { DashboardData } from '@/utils/dashboardConsumption'

type Series = DashboardData['series']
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
  const loading = series.some((p) => p.status === 'loading')
  const available = series.some((p) => p.status === 'ready')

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
          <TrendPlot
            name="Impressões"
            series={series.map((point) => ({
              ...point,
              value: point.consumption,
              tip: <TrendTip point={point} />,
            }))}
          />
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
