import { FileClock } from 'lucide-react'
import { useFilters } from '@/hooks/filters'
import { PageHeader, Collect, Refresh, Select } from '@/components/common'
import { Unavailable } from '@/components/charts'
import { PendingFilters } from '@/components/filters'
import { ExportButton } from '@/components/export'
import { History } from '@/components/history'

const tabs = {
  monthly: 'Fechamento mensal',
  custom: 'Período personalizado',
  history: 'Histórico de leituras',
}
const titles = {
  monthly: 'Consumo mensal',
  custom: 'Consumo por período',
  printer: 'Consumo por impressora',
  sector: 'Consumo por setor',
  factory: 'Consumo por fábrica',
  history: 'Histórico de contagens',
  inventory: 'Inventário de impressoras',
}
type Kind = keyof typeof titles

function PendingReport({ kind, reports }: { kind: Kind; reports: boolean }) {
  const headers =
    kind === 'inventory'
      ? ['Impressora', 'Fabricante', 'Endereço IP', 'Setor', 'Número de série', 'Status']
      : kind === 'history'
        ? ['Impressora', 'Referência', 'Contador total', 'Mono', 'Cor', 'Registro']
        : kind === 'factory' || kind === 'sector'
          ? [
              kind === 'sector' ? 'Setor' : 'Fábrica',
              'Impressoras',
              'Válidas',
              'Pendentes',
              'Consumo',
              'Média diária',
            ]
          : [
              'Impressora',
              'Fábrica',
              'Setor',
              'Leitura anterior',
              'Leitura atual',
              'Consumo',
              'Média diária',
              'Situação',
            ]
  return (
    <section className="panel">
      <PendingFilters
        range={kind === 'custom' || kind === 'history'}
        extended={reports}
        inventory={kind === 'inventory'}
      />
      <div className="panel-title">
        <h2>{reports ? 'Prévia · ' + titles[kind] : titles[kind]}</h2>
        <ExportButton />
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
        </table>
      </div>
      <Unavailable icon={FileClock}>
        {reports
          ? 'Prévia e arquivos indisponíveis. A API ainda não fornece relatórios.'
          : kind === 'monthly'
            ? 'Fechamento mensal indisponível. A API ainda não fornece os cálculos do mês.'
            : 'Comparação indisponível. A API ainda não fornece o consumo por período.'}
      </Unavailable>
    </section>
  )
}
export function Reports({ reports = false }: { reports?: boolean }) {
  const { read, update } = useFilters()
  const selection = read('tab')
  const kind = Object.hasOwn(reports ? titles : tabs, selection) ? (selection as Kind) : 'monthly'
  return (
    <>
      <PageHeader
        title={reports ? 'Relatórios' : 'Contagens'}
        description={
          reports
            ? 'Consulte os formatos e tipos de relatório.'
            : 'Consulte as leituras e execute a coleta manual.'
        }
      >
        {!reports && (
          <>
            {kind === 'history' && <Refresh />}
            <Collect />
          </>
        )}
      </PageHeader>
      {reports ? (
        <div className="panel filters">
          <Select
            label="Tipo de relatório"
            value={kind}
            onChange={(e) => update({ tab: e.target.value })}
          >
            {Object.entries(titles).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      ) : (
        <nav className="tabs">
          {Object.entries(tabs).map(([key, label]) => (
            <button
              key={key}
              aria-current={kind === key ? 'page' : undefined}
              onClick={() => update({ tab: key })}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      {!reports && kind === 'history' ? (
        <History />
      ) : (
        <PendingReport reports={reports} kind={kind} />
      )}
    </>
  )
}
