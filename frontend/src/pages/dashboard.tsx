import { Link } from 'react-router-dom'
import { Printer, CircleCheck, ClipboardCheck, Clock3, ArrowRight } from 'lucide-react'
import { useRecentReadings } from '@/hooks/data'
import { Collect, Refresh, PageHeader, Result, DataTable } from '@/components/common'
import { ConsumptionChart, PendingBreakdown } from '@/components/charts'
import { asDate, number, timestamp } from '@/utils/dates'

const indicators = [
  ['Total de impressoras', Printer, 'blue'],
  ['Impressoras ativas', CircleCheck, 'green'],
  ['Com leitura hoje', ClipboardCheck, 'violet'],
  ['Sem leitura hoje', Clock3, 'amber'],
] as const
export default function Dashboard() {
  const recent = useRecentReadings()
  return (
    <>
      <PageHeader
        title="Visão geral"
        description="Acompanhe as impressoras e o consumo de impressões."
      >
        <Refresh />
        <Collect />
      </PageHeader>
      <section className="stats">
        {indicators.map(([label, Icon, tone]) => (
          <div key={label} className="panel stat">
            <div>
              {label}
              <small className="block mt-2">Indisponível</small>
            </div>
            <span className={tone}>
              <Icon />
            </span>
          </div>
        ))}
      </section>
      <section className="panel">
        <div className="panel-title">
          <h2>Últimas leituras</h2>
          <Link className="more" to="/countings?tab=history">
            Ver todas <ArrowRight />
          </Link>
        </div>
        <Result query={recent}>
          {(page) => (
            <DataTable
              headers={['Impressora', 'Referência', 'Contador total', 'Registro']}
              rows={page.content.map((r) => [
                r.printerName,
                asDate(r.referenceDate),
                number(r.totalCounter),
                timestamp(r.collectedAt),
              ])}
            />
          )}
        </Result>
      </section>
      <div className="heading">
        <h2>Consumo</h2>
        <div className="actions">
          <input type="month" disabled aria-label="Mês de referência" />
          <select aria-label="Fábrica" disabled>
            <option>Todas as fábricas</option>
          </select>
        </div>
      </div>
      <div className="analytics">
        <ConsumptionChart />
        <PendingBreakdown />
      </div>
    </>
  )
}
