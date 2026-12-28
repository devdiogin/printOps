import { useMemo, useState } from 'react'
import type { MonthlyReportResponse } from '@/types/api'
import { aggregateReport, factoryKey, sectorKey, type ChartEntry } from '@/utils/reportAggregations'

const names = new Intl.Collator('pt-BR', { numeric: true })
function byName(a: ChartEntry, b: ChartEntry) {
  return names.compare(a.name, b.name) || names.compare(a.detail ?? '', b.detail ?? '')
}

export function useMonthlyReportCharts(rows: MonthlyReportResponse[]) {
  const [factory, setFactory] = useState('')
  const [sector, setSector] = useState('')
  const all = useMemo(() => aggregateReport(rows), [rows])
  const factories = useMemo(() => [...all.factories].sort(byName), [all])
  const sectors = useMemo(
    () => all.sectors.filter((item) => !factory || item.factory === factory).sort(byName),
    [all, factory],
  )

  const data = useMemo(() => {
    if (!factory && !sector) return all
    return aggregateReport(
      rows.filter(
        (row) =>
          (!factory || factoryKey(row) === factory) && (!sector || sectorKey(row) === sector),
      ),
    )
  }, [all, rows, factory, sector])

  function changeFactory(value: string) {
    setFactory(value)
    setSector('')
  }
  return { data, factories, sectors, factory, sector, changeFactory, setSector }
}
