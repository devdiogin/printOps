import { FileClock } from 'lucide-react'
import { useFilters } from '@/hooks/filters'
import { PageHeader, Select } from '@/components/common'
import { Unavailable } from '@/components/charts'
import { PendingFilters } from '@/components/filters'
import { EvolutionReport } from '@/components/EvolutionReport'
import { MonthlyReport } from '@/components/monthlyReport'
import { ExportButton } from '@/components/export'

const titles = {
  monthly: 'Consumo mensal',
  evolution: 'Evolução dos contadores',
  custom: 'Consumo por período',
  printer: 'Consumo por impressora',
  sector: 'Consumo por setor',
  factory: 'Consumo por fábrica',
  history: 'Histórico de contagens',
  inventory: 'Inventário de impressoras',
}
type Kind = keyof typeof titles

function PendingReport({ kind }: { kind: Exclude<Kind, 'monthly' | 'evolution'> }) {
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
        extended
        inventory={kind === 'inventory'}
      />
      <div className="panel-title">
        <h2>Prévia · {titles[kind]}</h2>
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
        Prévia e arquivos indisponíveis. A API ainda não fornece relatórios.
      </Unavailable>
    </section>
  )
}
export function Reports() {
  const { read, update } = useFilters()
  const selection = read('tab')
  const kind = Object.hasOwn(titles, selection) ? (selection as Kind) : 'monthly'
  return (
    <>
      <PageHeader title="Relatórios" description="Consulte os formatos e tipos de relatório." />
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
      {kind === 'monthly' ? (
        <MonthlyReport />
      ) : kind === 'evolution' ? (
        <EvolutionReport />
      ) : (
        <PendingReport kind={kind} />
      )}
    </>
  )
}
