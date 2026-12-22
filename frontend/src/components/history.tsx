import { useHistory } from '@/hooks/data'
import { useFilters } from '@/hooks/filters'
import { asDate, number, timestamp, validDate } from '@/utils/dates'
import { DataTable, Field, Result, SearchInput } from './common'
import { Button } from './ui/button'
import type { Reading, PageInfo } from '@/types/api'
export function ReadingTable({
  readings,
  page,
}: {
  readings: (Reading & { printerName?: string })[]
  page?: PageInfo
}) {
  const general = !!page || readings[0]?.printerName !== undefined
  return (
    <DataTable
      page={page}
      headers={[
        'ID',
        ...(general ? ['Impressora'] : []),
        'Referência',
        'Contador total',
        'Mono',
        'Cor',
        'Registro',
      ]}
      rows={readings.map((r) => [
        r.id,
        ...(general ? [r.printerName] : []),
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
        <Field label="Data de referência">
          <input type="date" value={date} onChange={(e) => update({ date: e.target.value })} />
        </Field>
        <SearchInput placeholder="Nome exato da impressora" />
        {(date || printer) && (
          <Button variant="ghost" onClick={() => update({ date: '', q: '' })}>
            Limpar filtros
          </Button>
        )}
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
          {(data) =>
            Array.isArray(data) ? (
              <ReadingTable readings={data} />
            ) : (
              <ReadingTable readings={data.content} page={data} />
            )
          }
        </Result>
      )}
    </section>
  )
}
