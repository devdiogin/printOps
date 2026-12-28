import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { monthlyReportQuery } from './data'
import { useFilters } from './filters'
import { monthError, reportMonths } from '@/utils/dates'
import {
  consumptionSeries,
  estimatedAverage,
  monthlyIntervals,
  type MonthResult,
} from '@/utils/dashboardConsumption'

function combineMonths(results: MonthResult[]) {
  return results.map(({ data, isPending, isError }) => ({ data, isPending, isError }))
}

export function useDashboardConsumption() {
  const { read, update } = useFilters()
  const today = new Date()
  const currentMonth = reportMonths(today).until
  const month = monthError(read('month'), currentMonth) ? currentMonth : read('month')
  const range = Number(read('months'))
  const months = range === 3 || range === 12 ? range : 6
  const factory = read('factory')
  const intervals = useMemo(() => monthlyIntervals(month, months), [month, months])
  const results = useQueries({
    queries: intervals.map(({ of, until }) => monthlyReportQuery(of, until)),
    combine: combineMonths,
  })
  const factories = useMemo(() => {
    const names = new Set<string>()
    if (factory) names.add(factory)
    for (const { data } of results) {
      for (const row of data ?? []) if (row.factoryName) names.add(row.factoryName)
    }
    return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [results, factory])
  const data = useMemo(
    () => consumptionSeries(intervals, results, factory, currentMonth),
    [intervals, results, factory, currentMonth],
  )
  const { days, average } = estimatedAverage(data.current.consumption, month, today)
  return { ...data, month, months, factory, factories, currentMonth, days, average, update }
}
