import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseISO } from 'date-fns'
import { FileChartColumn, Info, LoaderCircle } from 'lucide-react'
import { useMonthlyReport } from '@/hooks/data'
import type { MonthlyReportResponse } from '@/types/api'
import { monthError, monthLabel, number, reportMonths } from '@/utils/dates'
import { DataTable, Empty, Field, Result } from './common'
import { ExportButton } from './export'
import { Button } from './ui/button'
import { MonthlyReportCharts } from './reports/MonthlyReportCharts'

const names = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
function compareRows(a: MonthlyReportResponse, b: MonthlyReportResponse) {
  return (
    names.compare(a.factoryName ?? '', b.factoryName ?? '') ||
    names.compare(a.sectorName ?? '', b.sectorName ?? '') ||
    names.compare(a.printerName ?? '', b.printerName ?? '')
  )
}

function MonthlyTable({
  rows,
  of,
  until,
}: {
  rows: MonthlyReportResponse[]
  of: string
  until: string
}) {
  return (
    <DataTable
      headers={[
        'Fábrica',
        'Setor',
        'Impressora',
        'Leitura anterior · ' + monthLabel(of),
        'Leitura atual · ' + monthLabel(until),
        'Consumo',
      ]}
      empty="Nenhuma contagem encontrada para o período informado."
      rows={[...rows]
        .sort(compareRows)
        .map((row) => [
          row.factoryName ?? '—',
          row.sectorName ?? '—',
          row.printerName ?? '—',
          number(row.previousReading),
          number(row.currentReading),
          number(row.consumption),
        ])}
    />
  )
}

export function MonthlyReport() {
  const [params, setParams] = useSearchParams()
  const defaults = reportMonths()
  const of = params.get('of') ?? defaults.of
  const until = params.get('until') ?? defaults.until
  const ofError = monthError(of, defaults.until)
  const untilError =
    monthError(until, defaults.until) ??
    (!ofError && until <= of ? 'A competência atual deve ser posterior à anterior.' : undefined)
  const valid = !ofError && !untilError
  const [submitted, setSubmitted] = useState<{ of: string; until: string }>()
  const report = useMonthlyReport(of, until)
  const show = valid && submitted?.of === of && submitted.until === until
  const count = show && !report.isFetching && !report.isError ? report.data?.length : undefined

  function changeMonths(value?: { of: string; until: string }) {
    setSubmitted(undefined)
    const next = new URLSearchParams(params)
    if (value) {
      next.set('of', value.of)
      next.set('until', value.until)
    } else {
      next.delete('of')
      next.delete('until')
    }
    setParams(next, { replace: true })
  }

  function generate() {
    if (!valid || report.isFetching) return
    setSubmitted({ of, until })
    void report.refetch()
  }

  return (
    <section className="panel monthly-report">
      <form
        className="filters"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          generate()
        }}
      >
        <Field label="Competência anterior" error={ofError}>
          <input
            type="month"
            required
            max={defaults.until}
            value={of}
            aria-invalid={!!ofError}
            onChange={(event) => changeMonths({ of: event.target.value, until })}
          />
        </Field>
        <Field label="Competência atual" error={untilError}>
          <input
            type="month"
            required
            max={defaults.until}
            value={until}
            aria-invalid={!!untilError}
            onChange={(event) => changeMonths({ of, until: event.target.value })}
          />
        </Field>
        <div className="actions">
          <Button type="submit" disabled={!valid || report.isFetching}>
            {report.isFetching ? <LoaderCircle className="animate-spin" /> : <FileChartColumn />}
            Gerar relatório
          </Button>
          <Button type="button" variant="ghost" onClick={() => changeMonths()}>
            Limpar filtros
          </Button>
        </div>
      </form>
      {valid && reportMonths(parseISO(until)).of !== of && (
        <p className="note flex items-center gap-2">
          <Info className="shrink-0" />O consumo representa o intervalo entre os fechamentos de{' '}
          {monthLabel(of)} e {monthLabel(until)}.
        </p>
      )}
      <div className="panel-title">
        <div className="actions">
          <h2>Consumo mensal</h2>
          {count !== undefined && (
            <span className="badge">
              {number(count)} {count === 1 ? 'impressora' : 'impressoras'}
            </span>
          )}
        </div>
        <div className="actions">
          <MonthlyReportCharts rows={count ? report.data : undefined} of={of} until={until} />
          <ExportButton />
        </div>
      </div>
      {!show ? (
        <Empty>Selecione as competências para gerar o relatório.</Empty>
      ) : (
        <Result<MonthlyReportResponse[]>
          query={report.isFetching ? { error: null } : report}
          onRetry={generate}
        >
          {(rows) => <MonthlyTable rows={rows} of={of} until={until} />}
        </Result>
      )}
    </section>
  )
}
