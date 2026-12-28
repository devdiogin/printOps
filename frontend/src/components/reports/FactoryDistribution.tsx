import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { ChartData } from '@/utils/reportAggregations'
import { number } from '@/utils/dates'
import { ChartTooltip, shareLabel } from './ChartTooltip'

type Slice = ChartData['factories'][number] & { fill?: string }

export function FactoryDistribution({
  rows,
  total,
  negative,
}: {
  rows: Slice[]
  total: number | null
  negative: boolean
}) {
  const available = rows.some((item) => item.share != null)
  return (
    <section className="panel" aria-label="Participação por fábrica">
      <div className="panel-title">
        <h2>Participação por fábrica</h2>
      </div>
      <div className="factory-distribution">
        {available ? (
          <div className="donut">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="consumption"
                  nameKey="name"
                  stroke="var(--card)"
                  strokeWidth={2}
                  innerRadius="69%"
                  outerRadius="94%"
                  animationBegin={0}
                  animationDuration={240}
                />
                <Tooltip content={ChartTooltip} animationDuration={150} />
              </PieChart>
            </ResponsiveContainer>
            <div aria-hidden="true">
              <b>{number(total)}</b>
              <small>Impressões</small>
            </div>
          </div>
        ) : (
          <p className="note">
            {total === 0 && !negative
              ? 'Sem participação percentual para consumo total igual a zero.'
              : 'Participação indisponível por inconsistência nos consumos.'}
          </p>
        )}
        <ul aria-label="Impressões e participação por fábrica">
          {rows.map((item) => (
            <li key={item.key}>
              <i style={{ background: item.fill }} />
              <span>{item.name}</span>
              <b>{number(item.consumption)}</b>
              <span>{shareLabel(item.share)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
