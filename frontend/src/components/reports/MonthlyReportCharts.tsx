import { useRef, useState } from 'react'
import { parseISO } from 'date-fns'
import { Modal } from '@/components/ui/overlays'
import { Building2, ChartColumn, Files, Layers, Printer, TriangleAlert } from 'lucide-react'
import { Select } from '@/components/common'
import { Button } from '@/components/ui/button'
import { useMonthlyReportCharts } from '@/hooks/useMonthlyReportCharts'
import type { MonthlyReportResponse } from '@/types/api'
import type { ChartData } from '@/utils/reportAggregations'
import { number } from '@/utils/dates'
import { ReportBars } from './ReportBars'
import { DistributionChart, chartColor } from './DistributionChart'

function ReportSummaryCards({ data }: { data: ChartData }) {
  const indicators = [
    ['Total de impressões', data.total, Files, 'blue'],
    ['Impressoras', data.printers.length, Printer, 'green'],
    ['Setores', data.sectors.length, Layers, 'violet'],
    ['Fábricas', data.factories.length, Building2, 'amber'],
  ] as const
  return (
    <section className="stats" aria-label="Indicadores" aria-live="polite">
      {indicators.map(([label, value, Icon, tone]) => (
        <div key={label} className="panel stat">
          <div>
            {label}
            <b>{number(value)}</b>
          </div>
          <span className={tone}>
            <Icon aria-hidden />
          </span>
        </div>
      ))}
    </section>
  )
}

function Analysis({ rows }: { rows: MonthlyReportResponse[] }) {
  const { data, factories, sectors, factory, sector, changeFactory, setSector } =
    useMonthlyReportCharts(rows)
  const colors = new Map(factories.map(({ key }, i) => [key, chartColor(i)]))
  const distribution = data.factories.map((item) => ({ ...item, fill: colors.get(item.key) }))
  return (
    <div className="analysis-body">
      <div className="filters">
        <Select
          label="Fábrica"
          value={factory}
          onChange={(event) => changeFactory(event.target.value)}
        >
          <option value="">Todas as fábricas</option>
          {factories.map((item) => (
            <option key={item.key} value={item.key}>
              {item.name}
            </option>
          ))}
        </Select>
        <Select label="Setor" value={sector} onChange={(event) => setSector(event.target.value)}>
          <option value="">Todos os setores</option>
          {sectors.map((item) => (
            <option key={item.key} value={item.key}>
              {item.name}
              {!factory && ' · ' + item.detail}
            </option>
          ))}
        </Select>
        <Button variant="ghost" onClick={() => changeFactory('')} disabled={!factory && !sector}>
          Limpar filtros
        </Button>
      </div>
      {(data.total === null || data.negative) && (
        <div className="analysis-warning" role="alert">
          <TriangleAlert className="shrink-0" />
          <p>
            {data.total === null &&
              'Há consumos ausentes. Os totais incompletos aparecem com um traço. '}
            {data.negative && 'Há consumos negativos. As somas preservam os sinais recebidos. '}
            Os percentuais estão indisponíveis para esta seleção.
          </p>
        </div>
      )}
      <ReportSummaryCards data={data} />
      <div className="analysis-grid">
        <ReportBars dimension="factory" rows={distribution} />
        <section className="panel" aria-label="Participação por fábrica">
          <div className="panel-title">
            <h2>Participação por fábrica</h2>
          </div>
          <DistributionChart rows={distribution} total={data.total} negative={data.negative} />
        </section>
        <ReportBars dimension="sector" rows={data.sectors} />
        <ReportBars dimension="printer" rows={data.printers} />
      </div>
    </div>
  )
}

const longMonth = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
function monthTitle(value: string) {
  const month = longMonth.format(parseISO(value))
  return month[0].toUpperCase() + month.slice(1)
}

export function MonthlyReportCharts({
  rows,
  of,
  until,
}: {
  rows?: MonthlyReportResponse[]
  of: string
  until: string
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Button
        variant="outline"
        ref={trigger}
        disabled={!rows?.length}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ChartColumn /> Ver gráficos
      </Button>
      {open && rows && (
        <Modal
          className="report-analysis"
          title="Análise de consumo"
          description={monthTitle(of) + ' a ' + monthTitle(until)}
          close={() => setOpen(false)}
          returnFocus={trigger}
        >
          <Analysis rows={rows} />
        </Modal>
      )}
    </>
  )
}
