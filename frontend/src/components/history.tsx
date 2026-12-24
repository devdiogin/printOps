import { useHistory } from '@/hooks/data'
import { useFilters } from '@/hooks/filters'
import { asDate, number, timestamp, validDate } from '@/utils/dates'
import { DataTable, Field, Result, SearchInput } from './common'
import { Button } from './ui/button'
import type { Reading, PageInfo } from '@/types/api'
export function ReadingTable({
  readings,
  page,
  showPrinter = false,
}: {
  readings: (Reading & { printerName?: string })[]
  page?: PageInfo
  showPrinter?: boolean
}) {
  return (
    <DataTable
      page={page}
      headers={
        showPrinter
          ? [
              'Impressora',
              'Data de referência',
              'Contador total',
              'Monocromático',
              'Colorido',
              'Data da coleta',
            ]
          : ['ID', 'Referência', 'Contador total', 'Mono', 'Cor', 'Registro']
      }
      rows={readings.map((r) => [
        showPrinter ? (r.printerName ?? '—') : r.id,
        asDate(r.referenceDate),
        number(r.totalCounter),
        number(r.monoCounter),
        number(r.colorCounter),
        timestamp(r.collectedAt),
      ])}
    />
  )
}
export function History() {
  const { read, update } = useFilters()
  const date = read('date')
  const printer = read('q').trim()
  const error =
    date && !validDate(date)
      ? 'Informe uma data válida.'
      : printer && !date
        ? 'Selecione a data para consultar uma impressora.'
        : ''
  const query = useHistory(date, printer, !error)
  return (
    <section className="panel">
      <div className="filters">
        <div className="field">
          <span>Impressora</span>
          <SearchInput placeholder="Nome exato da impressora" />
        </div>
        <Field label="Data de referência">
          <input type="date" value={date} onChange={(e) => update({ date: e.target.value })} />
        </Field>
        <Button
          variant="ghost"
          disabled={!date && !read('q')}
          onClick={() => update({ date: '', q: '', tab: '' })}
        >
          Limpar filtros
        </Button>
      </div>
      {error ? (
        <p className="note" role="alert">
          {error}
        </p>
      ) : (
        <Result
          query={query}
          unavailable={
            printer
              ? 'Consulta por impressora e data indisponível no servidor. Remova o nome para consultar por data.'
              : undefined
          }
        >
          {(data) => (
            <ReadingTable
              showPrinter
              readings={Array.isArray(data) ? data : data.content}
              page={Array.isArray(data) ? undefined : data}
            />
          )}
        </Result>
      )}
    </section>
  )
}
