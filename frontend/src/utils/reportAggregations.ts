import type { MonthlyReportResponse } from '@/types/api'

type Row = MonthlyReportResponse
export type ChartEntry = {
  name: string
  detail?: string
  consumption: number | null
  share?: number | null
}

export const factoryKey = (row: Row) => JSON.stringify(row.factoryName)
export const sectorKey = (row: Row) => JSON.stringify([row.factoryName, row.sectorName])

function byConsumption(a: ChartEntry, b: ChartEntry) {
  if (a.consumption == null) return b.consumption == null ? 0 : 1
  if (b.consumption == null) return -1
  return b.consumption - a.consumption
}

// A missing reading makes the corresponding sum unknown, even if other rows have values.
function add(total: number | null, value: number | null) {
  return total == null || value == null ? null : total + value
}

function group(rows: Row[], dimension: 'factory' | 'sector') {
  const groups = new Map<string, ChartEntry & { key: string; factory: string }>()
  for (const row of rows) {
    const factory = factoryKey(row)
    const key = dimension === 'factory' ? factory : sectorKey(row)
    const factoryName = row.factoryName ?? 'Fábrica não informada'
    const entry = groups.get(key) ?? {
      key,
      factory,
      name: dimension === 'factory' ? factoryName : (row.sectorName ?? 'Setor não informado'),
      detail: dimension === 'sector' ? factoryName : undefined,
      consumption: 0,
    }
    entry.consumption = add(entry.consumption, row.consumption)
    groups.set(key, entry)
  }
  return [...groups.values()].sort(byConsumption)
}

export function summarizeConsumption(rows: Pick<Row, 'consumption'>[]) {
  const total = rows.reduce<number | null>((sum, row) => add(sum, row.consumption), 0)
  const negative = rows.some(({ consumption }) => consumption != null && consumption < 0)
  return { total, negative }
}

export function withShares<T extends ChartEntry>(
  entries: T[],
  total: number | null,
  negative: boolean,
) {
  return entries.map((item) => ({
    ...item,
    share:
      !negative && total != null && total > 0 && item.consumption != null
        ? item.consumption / total
        : null,
  }))
}

export function aggregateReport(rows: Row[]) {
  const { total, negative } = summarizeConsumption(rows)
  const factories = withShares(group(rows, 'factory'), total, negative)
  const sectors = group(rows, 'sector')
  const printers = rows
    .map((row) => ({
      name: row.printerName ?? 'Impressora não informada',
      detail: [
        row.factoryName ?? 'Fábrica não informada',
        row.sectorName ?? 'Setor não informado',
      ].join(' · '),
      consumption: row.consumption ?? null,
    }))
    .sort(byConsumption)

  return { total, negative, factories, sectors, printers }
}

export type ChartData = ReturnType<typeof aggregateReport>
