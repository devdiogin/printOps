import { Link } from 'react-router-dom'
import {
  Printer,
  CircleCheck,
  ClipboardCheck,
  CircleAlert,
  ArrowRight,
  TriangleAlert,
} from 'lucide-react'
import { useDashboardIndicators } from '@/hooks/useDashboardIndicators'
import { useRecentReadings } from '@/hooks/data'
import { Collect, Refresh, PageHeader, Result, DataTable } from '@/components/common'
import { DashboardConsumption } from '@/components/dashboard/DashboardConsumption'
import { asDate, number, timestamp } from '@/utils/dates'

export default function Dashboard() {
  const recent = useRecentReadings()
  const { total, active, readings, open } = useDashboardIndicators()
  const indicators = [
    ['Total de impressoras', total, Printer, 'blue'],
    ['Impressoras ativas', active, CircleCheck, 'green'],
    ['Com leitura hoje', readings, ClipboardCheck, 'violet'],
    ['Ocorrências abertas', open, CircleAlert, 'amber'],
  ] as const
  return (
    <>
      <PageHeader
        title="Visão geral"
        description="Acompanhe as impressoras e o consumo de impressões."
      >
        <Refresh />
        <Collect />
      </PageHeader>
      <section className="stats dashboard-stats" aria-label="Indicadores" aria-live="polite">
        {indicators.map(([label, query, Icon, tone]) => (
          <div key={label} className="panel stat">
            <div>
              {label}
              <b aria-busy={query.isPending}>
                {query.isPending ? (
                  <i className="animate-pulse" aria-label="Carregando" role="status" />
                ) : query.data === undefined ? (
                  <small>Indisponível</small>
                ) : (
                  <>
                    {number(query.data)}
                    {query.isRefetchError && (
                      <small title="O valor pode estar desatualizado">
                        <TriangleAlert
                          aria-label="O valor pode estar desatualizado"
                          className="amber"
                        />
                      </small>
                    )}
                  </>
                )}
              </b>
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
          <Link className="more" to="/countings">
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
      <DashboardConsumption />
    </>
  )
}
