import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { ChartEntry } from '@/utils/reportAggregations'
import { number } from '@/utils/dates'
import { ChartTooltip, shareLabel } from './ChartTooltip'

import './charts.css'

const palette = ['var(--primary)', '#0d9488', '#8b5cf6', '#d97706', '#0891b2', '#db597c']
export function chartColor(index: number) {
  return palette[index] ?? 'hsl(' + ((index * 137.5) % 360) + ' 60% 53%)'
}

type Slice = ChartEntry & { key: string; fill?: string }

function SectorLegend({ slices }: { slices: Slice[] }) {
  return (
    <table className="sector-legend" aria-label="Impressões e participação por setor">
      <thead>
        <tr>
          <th scope="col">Setor</th>
          <th scope="col">Páginas</th>
          <th scope="col">% do total</th>
        </tr>
      </thead>
      <tbody>
        {slices.map((item) => (
          <tr key={item.key}>
            <th scope="row" aria-label={[item.name, item.detail].filter(Boolean).join(' ')}>
              <div>
                <i aria-hidden style={{ background: item.fill }} />
                <span>
                  {item.name}
                  {item.detail &&
                    slices.some((other) => other.key !== item.key && other.name === item.name) && (
                      <small className="block">{item.detail}</small>
                    )}
                </span>
              </div>
            </th>
            <td>{number(item.consumption)}</td>
            <td>{shareLabel(item.share, slices.length > 1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function DistributionChart({
  rows,
  total,
  negative = false,
  compact = false,
}: {
  rows: Slice[]
  total: number | null
  negative?: boolean
  compact?: boolean
}) {
  const slices = rows.map((item, index) => ({ ...item, fill: item.fill ?? chartColor(index) }))
  const available = rows.some((item) => item.share != null)
  return (
    <div className="consumption-distribution">
      {available ? (
        <div className="donut">
          <ResponsiveContainer width="100%" height={compact ? 154 : 210}>
            <PieChart>
              <Pie
                data={slices}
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
      {compact ? (
        <SectorLegend slices={slices} />
      ) : (
        <ul aria-label="Impressões e participação por fábrica">
          {slices.map((item) => (
            <li key={item.key}>
              <i style={{ background: item.fill }} />
              <span>{item.name}</span>
              <b>{number(item.consumption)}</b>
              <span>{shareLabel(item.share)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
