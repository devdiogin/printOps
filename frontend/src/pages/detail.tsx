import { useParams, Link, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { usePrinter } from '@/hooks/data'
import { ConsumptionChart } from '@/components/charts'
import { PageHeader, Status, Result, Refresh } from '@/components/common'
import { ReadingTable } from '@/components/history'
import { number, timestamp } from '@/utils/dates'
import type { Reading } from '@/types/api'

function latestReading(readings?: Reading[] | null) {
  // LocalDateTime em ISO sem fuso preserva a ordem inclusive nas frações de segundo.
  return readings?.reduce<Reading | undefined>(
    (latest, item) => (!latest || item.collectedAt > latest.collectedAt ? item : latest),
    undefined,
  )
}
export function Detail() {
  const { id } = useParams()
  const { state } = useLocation()
  const query = usePrinter(Number(id))
  const latest = latestReading(query.data?.countings)
  return (
    <Result query={query}>
      {(p) => (
        <>
          <Link className="more" to={{ pathname: '/printers', search: state?.search }}>
            <ArrowLeft />
            Impressoras
          </Link>
          <PageHeader title={p.name}>
            <Status active={p.active} />
            <Refresh />
          </PageHeader>
          <dl className="panel details">
            {Object.entries({
              Fabricante: p.manufacturer,
              'Endereço IP': p.ip,
              'Endereço MAC': p.mac,
              'Número de série': p.serialNumber,
              Setor: p.sectorName,
              Fábrica: p.factoryName || '—',
              'Último contador': latest ? number(latest.totalCounter) : 'Sem leitura',
              'Última leitura': latest ? timestamp(latest.collectedAt) : 'Sem leitura',
            }).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <section className="panel">
            <div className="panel-title">
              <h2>Histórico de leituras</h2>
            </div>
            {p.countings ? (
              <ReadingTable readings={p.countings} />
            ) : (
              <p className="note">Histórico indisponível.</p>
            )}
          </section>
          <ConsumptionChart individual />
        </>
      )}
    </Result>
  )
}
