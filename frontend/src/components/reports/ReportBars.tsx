import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable } from '@/components/common'
import { Button } from '@/components/ui/button'
import { number } from '@/utils/dates'
import type { ChartEntry } from '@/utils/reportAggregations'
import { ChartTooltip } from './ChartTooltip'

const labels = { factory: 'Fábrica', sector: 'Setor', printer: 'Impressora' }
type Dimension = keyof typeof labels
const axis = { axisLine: false, tickLine: false, fontSize: 11, stroke: 'var(--muted)' }
const top = 10

function FactoryBars({ rows }: { rows: ChartEntry[] }) {
  const width = Math.max(64, ...rows.map((row) => number(row.consumption).length * 8 + 10))
  return (
    <div className="scroll">
      <ResponsiveContainer width="100%" minWidth={width + rows.length * 128} height={240}>
        <BarChart data={rows} margin={{ top: 24, right: 12 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
          <XAxis
            {...axis}
            dataKey="name"
            height={46}
            interval={0}
            tick={({ x, y, index }) => (
              <foreignObject x={Number(x) - 63} y={y} width={126} height={42}>
                <div className="axis-label text-center">{rows[index].name}</div>
              </foreignObject>
            )}
          />
          <YAxis {...axis} tickFormatter={number} width={width} allowDecimals={false} />
          <Tooltip content={ChartTooltip} cursor={{ fill: 'var(--bg)' }} animationDuration={150} />
          <Bar dataKey="consumption" maxBarSize={74} radius={[5, 5, 0, 0]} animationDuration={220}>
            <LabelList
              dataKey="consumption"
              position="top"
              fill="var(--fg)"
              fontSize={12}
              formatter={(value) => number(typeof value === 'number' ? value : null)}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function RankedBars({ rows, sectors }: { rows: ChartEntry[]; sectors: boolean }) {
  const [width, setWidth] = useState(480)
  const labelWidth = Math.min(228, Math.round(width * 0.44))
  const valueWidth = Math.max(58, ...rows.map((item) => number(item.consumption).length * 8 + 10))
  return (
    <div className="scroll ranked-bars">
      <ResponsiveContainer width="100%" height={rows.length * 48 + 8} onResize={setWidth}>
        <BarChart layout="vertical" data={rows} margin={{ right: valueWidth, top: 4, bottom: 4 }}>
          <XAxis type="number" hide />
          <YAxis
            {...axis}
            type="category"
            dataKey="name"
            width={labelWidth}
            interval={0}
            tick={({ y, index }) => {
              const item = rows[index]
              return (
                <g>
                  <foreignObject x={0} y={Number(y) - 23} width={labelWidth - 10} height={46}>
                    <div className="rank-label">
                      <div className="axis-label">{item.name}</div>
                      {sectors && <small>{item.detail}</small>}
                    </div>
                  </foreignObject>
                  <text
                    x={width - 2}
                    y={y}
                    dominantBaseline="central"
                    textAnchor="end"
                    fill="var(--fg)"
                    fontSize={12}
                  >
                    {number(item.consumption)}
                  </text>
                </g>
              )
            }}
          />
          <Tooltip content={ChartTooltip} cursor={{ fill: 'var(--bg)' }} animationDuration={150} />
          <Bar
            dataKey="consumption"
            fill="var(--primary)"
            radius={[0, 4, 4, 0]}
            maxBarSize={16}
            animationDuration={220}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ReportBars({ dimension, rows }: { dimension: Dimension; rows: ChartEntry[] }) {
  const [expanded, setExpanded] = useState(false)
  const factory = dimension === 'factory'
  const sectors = dimension === 'sector'
  const title = 'Consumo por ' + labels[dimension].toLowerCase()
  const visible = !factory && !expanded ? rows.slice(0, top) : rows
  return (
    <section className="panel" aria-label={title}>
      <div className="panel-title">
        <h2>{title}</h2>
        {!factory && rows.length > top && (
          <Button
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Mostrar 10' : sectors ? 'Ver todos' : 'Ver todas'}
          </Button>
        )}
      </div>
      <div className="report-bars">
        {factory ? <FactoryBars rows={rows} /> : <RankedBars rows={visible} sectors={sectors} />}
      </div>
      <details>
        <summary>Ver dados em tabela</summary>
        <DataTable
          headers={[
            labels[dimension],
            ...(!factory ? [sectors ? 'Fábrica' : 'Fábrica · Setor'] : []),
            'Impressões',
          ]}
          rows={visible.map((item) => [
            item.name,
            ...(!factory ? [item.detail] : []),
            number(item.consumption),
          ])}
        />
      </details>
    </section>
  )
}
