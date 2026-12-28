import { ArrowDown, ArrowUp } from 'lucide-react'
import { useDashboardConsumption } from '@/hooks/useDashboardConsumption'
import { monthLabel, number } from '@/utils/dates'
import { ConsumptionTrend } from './ConsumptionTrend'
import { ConsumptionBreakdown } from './ConsumptionBreakdown'
import './consumption.css'

function Variation({ value }: { value: number | null }) {
  if (value === null) return <b>—</b>
  const direction = value > 0 ? 'increase' : value < 0 ? 'decrease' : undefined
  return (
    <b className={direction}>
      {value > 0 && <ArrowUp aria-label="Aumento" />}
      {value < 0 && <ArrowDown aria-label="Redução" />}
      {number(value)}%
    </b>
  )
}

export function DashboardConsumption() {
  const data = useDashboardConsumption()
  const {
    month,
    months,
    currentMonth,
    factory,
    factories,
    current,
    average,
    days,
    variation,
    series,
    update,
  } = data
  const loading = current.status === 'loading'
  return (
    <>
      <div className="heading consumption-heading">
        <div className="actions">
          <h2>Consumo</h2>
          {current.partial && <span className="badge partial">Período parcial</span>}
        </div>
        <div className="actions">
          <input
            type="month"
            aria-label="Mês de referência"
            max={currentMonth}
            value={month}
            onChange={({ target }) => {
              if (target.validity.valid) update({ month: target.value }, true)
            }}
          />
          <select
            aria-label="Fábrica"
            value={factory}
            onChange={({ target }) => update({ factory: target.value }, true)}
          >
            <option value="">Todas as fábricas</option>
            {factories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="analytics consumption">
        <section className="panel trend-panel" aria-label="Evolução do consumo">
          <div className="panel-title">
            <h2>Evolução do consumo</h2>
            <select
              aria-label="Intervalo do gráfico"
              className="compact"
              value={months}
              onChange={({ target }) => update({ months: target.value }, true)}
            >
              {[3, 6, 12].map((value) => (
                <option key={value} value={value}>
                  Últimos {value} meses
                </option>
              ))}
            </select>
          </div>
          <div className="summary" aria-live="polite" aria-busy={loading}>
            <div>
              <small>Páginas no mês</small>
              <b>{number(current.consumption)}</b>
              <small>{monthLabel(month)}</small>
            </div>
            <div>
              <small>Média diária estimada</small>
              <b>{number(average)}</b>
              <small>
                {days} {days === 1 ? 'dia corrido' : 'dias corridos'}
              </small>
            </div>
            <div>
              <small>Variação mensal</small>
              <Variation value={variation} />
              <small>
                {current.partial
                  ? 'Mês em andamento'
                  : 'Em relação a ' + monthLabel(data.previousMonth)}
              </small>
            </div>
          </div>
          <ConsumptionTrend series={series} />
        </section>
        <ConsumptionBreakdown data={data} />
      </div>
    </>
  )
}
