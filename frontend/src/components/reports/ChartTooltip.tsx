import type { TooltipContentProps } from 'recharts'
import type { ChartEntry } from '@/utils/reportAggregations'
import { number } from '@/utils/dates'

const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 })
const fixedPercent = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
export function shareLabel(value?: number | null, fixed = false) {
  return value == null ? '—' : (fixed ? fixedPercent : percent).format(value)
}

export function ChartTooltip({ active, payload }: TooltipContentProps) {
  const item: ChartEntry | undefined = payload[0]?.payload
  if (!active || !item) return null
  return (
    <div className="chart-tip">
      <strong>{item.name}</strong>
      {item.detail && <small>{item.detail}</small>}
      <div>
        Impressões <b>{number(item.consumption)}</b>
        {item.share != null && ' · ' + shareLabel(item.share)}
      </div>
    </div>
  )
}
