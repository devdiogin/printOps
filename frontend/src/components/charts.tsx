import { ChartColumn, ChartBar, ChartNoAxesCombined, type LucideIcon } from 'lucide-react'

export function Unavailable({
  children,
  icon: Icon = ChartColumn,
}: {
  children: React.ReactNode
  icon?: LucideIcon
}) {
  return (
    <div className="unavailable">
      <Icon aria-hidden />
      <p>{children}</p>
    </div>
  )
}

export function ConsumptionChart({ individual = false }: { individual?: boolean }) {
  return (
    <section className="panel">
      <div className="panel-title">
        <h2>Evolução do consumo</h2>
        <select aria-label="Intervalo do gráfico" className="compact" disabled>
          <option>Últimos 7 dias</option>
          <option>Últimos 30 dias</option>
          <option>Últimos 6 meses</option>
          <option>Últimos 12 meses</option>
        </select>
      </div>
      <div className="summary">
        {['Páginas no mês', 'Média diária', 'Variação mensal'].map((label) => (
          <div key={label}>
            <small>{label}</small>
            <b>—</b>
          </div>
        ))}
      </div>
      <Unavailable icon={ChartNoAxesCombined}>
        {individual
          ? 'Consumo da impressora indisponível.'
          : 'Indicadores e evolução indisponíveis.'}{' '}
        A API ainda não fornece esses resultados.
      </Unavailable>
    </section>
  )
}
export function PendingBreakdown() {
  return (
    <section className="panel">
      <div className="pending-group">
        <h2>Top 5 impressoras</h2>
        <Unavailable icon={ChartBar}>Ranking indisponível na API.</Unavailable>
      </div>
      <div className="pending-group">
        <h2>Consumo por setor</h2>
        <Unavailable>Dados por setor indisponíveis na API.</Unavailable>
      </div>
    </section>
  )
}
