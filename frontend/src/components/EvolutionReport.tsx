import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarDays,
  ChartNoAxesCombined,
  FileChartColumn,
  LoaderCircle,
  Printer,
} from 'lucide-react'
import { useEvolutionReport } from '@/hooks/data'
import { monthError, monthLabel, number, reportMonths } from '@/utils/dates'
import { DataTable, Empty, Field, Select } from './common'
import { Modal } from './ui/overlays'
import { Button } from './ui/button'
import {
  EvolutionChart,
  EvolutionResult,
  daily,
  metrics,
  type Metric,
  type EvolutionData,
} from './reports/EvolutionChart'

const periods = [3, 6, 12, 24]
const title = 'Evolução dos contadores'

function EvolutionDetails({ rows, until, months }: EvolutionData) {
  const [open, setOpen] = useState(false)
  const [metric, setMetric] = useState<Metric>('totalCounter')
  const trigger = useRef<HTMLButtonElement>(null)
  const last = rows.find((row) => row.referenceYearMonth === until)
  const count = new Set(rows.map((row) => row.referenceYearMonth)).size
  const cards = [
    [metrics.totalCounter, number(last?.totalCounter), Printer, 'blue'],
    [metrics.dailyAverage, daily(last?.dailyAverage), ChartNoAxesCombined, 'green'],
    ['Competências com dados', count + ' de ' + months, CalendarDays, 'violet'],
  ] as const
  return (
    <>
      <div className="panel-title">
        <h2>
          {title} · {monthLabel(until)}
        </h2>
        <Button
          ref={trigger}
          variant="outline"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <ChartNoAxesCombined />
          Ver gráfico
        </Button>
      </div>
      <section className="stats evolution-stats" aria-label="Indicadores">
        {cards.map(([label, value, Icon, tone]) => (
          <div className="panel stat" key={label}>
            <div>
              {label}
              <b>{value}</b>
            </div>
            <span className={tone}>
              <Icon aria-hidden />
            </span>
          </div>
        ))}
      </section>
      <p className="note">
        Os contadores são acumulados. A média diária informada pela API usa esses valores como base.
      </p>
      <DataTable
        headers={['Competência', metrics.totalCounter, metrics.dailyAverage]}
        rows={rows.map((row) => [
          monthLabel(row.referenceYearMonth),
          number(row.totalCounter),
          daily(row.dailyAverage),
        ])}
      />
      {open && (
        <Modal
          title={title}
          className="evolution-modal"
          description={'Últimos ' + months + ' meses até ' + monthLabel(until)}
          close={() => setOpen(false)}
          returnFocus={trigger}
        >
          <Select
            label="Métrica"
            value={metric}
            onChange={(e) =>
              setMetric(e.target.value === 'dailyAverage' ? 'dailyAverage' : 'totalCounter')
            }
          >
            {Object.entries(metrics).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <EvolutionChart rows={rows} until={until} months={months} metric={metric} />
        </Modal>
      )}
    </>
  )
}

export function EvolutionReport() {
  const [params, setParams] = useSearchParams()
  const current = reportMonths().until
  const until = params.get('until') ?? current
  const months = periods.find((v) => String(v) === params.get('months')) ?? 6
  const error = monthError(until, current)
  const [submitted, setSubmitted] = useState<{ until: string; months: number }>()
  const show = !error && submitted?.until === until && submitted.months === months
  const query = useEvolutionReport(until, months, show)
  function change(values?: { until: string; months: number }) {
    setSubmitted(undefined)
    const next = new URLSearchParams(params)
    if (values) {
      next.set('until', values.until)
      next.set('months', String(values.months))
    } else {
      next.delete('until')
      next.delete('months')
    }
    setParams(next, { replace: true })
  }
  return (
    <section className="panel monthly-report evolution-report">
      <form
        className="filters"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (error || query.isFetching) return
          if (show) void query.refetch()
          else setSubmitted({ until, months })
        }}
      >
        <Field label="Mês de referência" error={error}>
          <input
            required
            type="month"
            value={until}
            max={current}
            aria-invalid={!!error}
            onChange={(e) => change({ until: e.target.value, months })}
          />
        </Field>
        <Select
          label="Período"
          value={months}
          onChange={(e) => change({ until, months: Number(e.target.value) })}
        >
          {periods.map((value) => (
            <option key={value} value={value}>
              Últimos {value} meses
            </option>
          ))}
        </Select>
        <div className="actions">
          <Button type="submit" disabled={!!error || query.isFetching}>
            {query.isFetching ? <LoaderCircle className="animate-spin" /> : <FileChartColumn />}
            Gerar relatório
          </Button>
          <Button type="button" variant="ghost" onClick={() => change()}>
            Limpar filtros
          </Button>
        </div>
      </form>
      {!show ? (
        <Empty>Selecione o mês e o período para gerar o relatório.</Empty>
      ) : (
        <EvolutionResult query={query}>
          {(rows) => <EvolutionDetails rows={rows} until={until} months={months} />}
        </EvolutionResult>
      )}
    </section>
  )
}
