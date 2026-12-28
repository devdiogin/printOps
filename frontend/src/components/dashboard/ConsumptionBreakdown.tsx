import { Tooltip } from 'radix-ui'
import { DistributionChart } from '@/components/reports/DistributionChart'
import { number } from '@/utils/dates'
import type { ChartEntry } from '@/utils/reportAggregations'
import type { DashboardData } from '@/utils/dashboardConsumption'

function PrinterRanking({ printers }: { printers: ChartEntry[] }) {
  const max = printers[0]?.consumption
  return (
    <Tooltip.Provider delayDuration={200}>
      <ol aria-label="Top 5 impressoras" className="printer-ranking">
        {printers.map((printer, i) => (
          <li key={i}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <div
                  tabIndex={0}
                  aria-label={[
                    printer.name,
                    printer.detail,
                    number(printer.consumption) + ' páginas',
                  ].join(', ')}
                >
                  <span className="rank">{i + 1}</span>
                  <span className="truncate">{printer.name}</span>
                  <b>{number(printer.consumption)}</b>
                  <div className="rank-track" aria-hidden>
                    <div
                      style={{
                        width:
                          max && printer.consumption != null
                            ? (printer.consumption / max) * 100 + '%'
                            : '0%',
                      }}
                    />
                  </div>
                </div>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content className="chart-tip z-50" sideOffset={4}>
                  <strong>{printer.name}</strong>
                  <small>{printer.detail}</small>
                  <div>{number(printer.consumption)} páginas</div>
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ol>
    </Tooltip.Provider>
  )
}

export function ConsumptionBreakdown({ data }: { data: DashboardData }) {
  const { current, printers, sectors } = data
  const message = {
    loading: <div className="consumption-skeleton animate-pulse" aria-label="Carregando" />,
    empty: 'Sem registros para esta seleção.',
    error: 'Falha ao consultar o mês selecionado.',
    invalid: 'Consumo ausente ou negativo. Verifique o relatório mensal.',
    ready: null,
  }[current.status]
  return (
    <section className="panel breakdown" aria-label="Consumo do mês">
      <div>
        <h2>Top 5 impressoras</h2>
        {message ? (
          <div className="breakdown-state">{message}</div>
        ) : (
          <PrinterRanking printers={printers} />
        )}
      </div>
      <div>
        <h2>Consumo por setor</h2>
        {message ? (
          <div className="breakdown-state">{message}</div>
        ) : (
          <DistributionChart
            compact
            rows={sectors.map((item) =>
              item.key === 'others' ? { ...item, fill: 'var(--muted)' } : item,
            )}
            total={current.consumption}
          />
        )}
      </div>
    </section>
  )
}
