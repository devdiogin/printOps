import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { EvolutionReportResponse as Row } from '@/types/api'
import { monthlyIntervals } from '@/utils/dashboardConsumption'
import { monthLabel, number } from '@/utils/dates'
import { Empty, Result } from '../common'
import { Button } from '../ui/button'
import { TrendPlot } from './TrendPlot'

export const metrics = { totalCounter: 'Contador total', dailyAverage: 'Média diária informada' }
export type Metric = keyof typeof metrics
export type EvolutionData = { rows: Row[]; until: string; months: number }
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 20 })
export const daily = (value?: number | null) => (value == null ? '—' : decimal.format(value))

export function evolutionSeries({ rows, until, months }: EvolutionData) {
  const lookup = new Map(rows.map((row) => [row.referenceYearMonth, row]))
  return monthlyIntervals(until, months)
    .reverse()
    .map(({ until: month }) => ({
      month,
      totalCounter: lookup.get(month)?.totalCounter ?? null,
      dailyAverage: lookup.get(month)?.dailyAverage ?? null,
    }))
}

export function EvolutionResult({
  query,
  children,
}: {
  query: UseQueryResult<Row[]>
  children: (rows: Row[]) => ReactNode
}) {
  if (query.isError && !query.isFetching)
    return (
      <div className="empty" role="alert">
        Não foi possível consultar a evolução dos contadores.
        <Button variant="outline" onClick={() => void query.refetch()}>
          Tentar novamente
        </Button>
      </div>
    )
  return (
    <Result<Row[]> query={{ data: query.data, error: null }}>
      {(rows) =>
        rows.length ? (
          children(rows)
        ) : (
          <Empty>Nenhuma leitura encontrada para o período selecionado.</Empty>
        )
      }
    </Result>
  )
}

export function EvolutionChart({
  metric = 'totalCounter',
  ...data
}: EvolutionData & { metric?: Metric }) {
  const points = evolutionSeries(data)
  return (
    <>
      <div className="trend-plot">
        <TrendPlot
          name={metrics[metric]}
          decimals={metric === 'dailyAverage'}
          color={metric === 'dailyAverage' ? 'var(--success)' : 'var(--primary)'}
          series={points.map((point) => ({
            month: point.month,
            value: point[metric],
            tip: (
              <div className="chart-tip">
                <strong>{monthLabel(point.month)}</strong>
                {point.totalCounter === null ? (
                  <div>Sem dados</div>
                ) : (
                  <>
                    <div>Contador total · {number(point.totalCounter)}</div>
                    <div>Média diária informada · {daily(point.dailyAverage)}</div>
                  </>
                )}
              </div>
            ),
          }))}
        />
      </div>
      <ul className="sr-only" aria-label={metrics[metric] + ' por mês'}>
        {points.map((p) => (
          <li key={p.month}>
            {monthLabel(p.month)} · {p[metric] === null ? 'Sem dados' : daily(p[metric])}
          </li>
        ))}
      </ul>
    </>
  )
}
