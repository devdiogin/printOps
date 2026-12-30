import { getDaysInMonth, parseISO, subMonths } from 'date-fns'
import type { MonthlyReportResponse } from '@/types/api'
import { reportMonths } from './dates'
import {
  aggregateReport,
  summarizeConsumption,
  withShares,
  type ChartData,
} from './reportAggregations'

export type MonthResult = {
  data?: MonthlyReportResponse[]
  isError: boolean
  isPending: boolean
}

// Request the selected month first so its indicators do not wait for older months.
export function monthlyIntervals(month: string, length: number) {
  const end = parseISO(month)
  return Array.from({ length }, (_, i) => reportMonths(subMonths(end, i)))
}

export function estimatedAverage(total: number | null, month: string, today: Date) {
  const partial = reportMonths(today).until === month
  const days = partial ? today.getDate() : getDaysInMonth(parseISO(month))
  return { partial, days, average: total == null ? null : total / days }
}

export function monthlyVariation(
  current: number | null,
  previous: number | null,
  partial: boolean,
) {
  if (partial || current == null || current < 0 || previous == null || previous <= 0) return null
  return ((current - previous) / previous) * 100
}

export function sectorDistribution({ sectors, total, negative }: ChartData) {
  const items = sectors.slice(0, 5)
  const remaining = sectors.slice(5)
  if (remaining.length) {
    items.push({
      key: 'others',
      name: 'Outros',
      factory: '',
      detail: undefined,
      consumption: summarizeConsumption(remaining).total,
    })
  }
  return withShares(items, total, negative)
}

export function consumptionSeries(
  intervals: { until: string }[],
  results: MonthResult[],
  factory: string,
  currentMonth: string,
) {
  const filtered = results.map(({ data }) =>
    factory ? data?.filter((row) => row.factoryName === factory) : data,
  )
  const selected = filtered[0]?.length ? aggregateReport(filtered[0]) : null
  const series = results.map(({ isError, isPending }, index) => {
    const month = intervals[index].until
    const point = { month, partial: month === currentMonth, consumption: null }
    if (isError) return { ...point, status: 'error' } as const
    if (isPending) return { ...point, status: 'loading' } as const
    const rows = filtered[index]
    if (!rows?.length) return { ...point, status: 'empty' } as const
    const { negative, total } = index === 0 && selected ? selected : summarizeConsumption(rows)
    if (negative || total == null) return { ...point, status: 'invalid' } as const
    return { ...point, status: 'ready', consumption: total } as const
  })
  const current = series[0]
  const breakdown = current.status === 'ready' ? selected : null
  return {
    current,
    previousMonth: series[1]?.month ?? reportMonths(parseISO(current.month)).of,
    variation: monthlyVariation(
      current.consumption,
      series[1]?.consumption ?? null,
      current.partial,
    ),
    printers: breakdown?.printers.slice(0, 5) ?? [],
    sectors: breakdown ? sectorDistribution(breakdown) : [],
    series: series.reverse(),
  }
}

export type DashboardData = ReturnType<typeof consumptionSeries>
