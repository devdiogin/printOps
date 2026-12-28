import { ApiError } from '@/services/http'
import type { PageInfo } from '@/types/api'
import { useState, useEffect, useEffectEvent, type ReactNode, type ComponentProps } from 'react'
import { useQueryClient, useIsFetching, useIsMutating } from '@tanstack/react-query'
import {
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
  Radio,
  Inbox,
  TriangleAlert,
  LoaderCircle,
  X,
} from 'lucide-react'
import { Button } from './ui/button'
import { ConfirmDialog } from './ui/overlays'
import { useFilters } from '@/hooks/filters'
import { errorText, useOperation } from '@/hooks/data'
import { countingService } from '@/services/countingService'
import { number } from '@/utils/dates'
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <section className="heading">
      <div>
        <h1>{title}</h1>
        {description && <p className="text-muted mt-1">{description}</p>}
      </div>
      <div className="actions">{children}</div>
    </section>
  )
}
export function Refresh() {
  const client = useQueryClient()
  const fetching = useIsFetching()
  return (
    <Button variant="outline" onClick={() => client.invalidateQueries()} disabled={!!fetching}>
      <RefreshCw className={fetching ? 'animate-spin' : ''} />
      Atualizar
    </Button>
  )
}
export function Collect() {
  const [open, setOpen] = useState(false)
  const busy = useIsMutating() > 0
  const operation = useOperation(countingService.collect, 'Processamento da coleta concluído', () =>
    setOpen(false),
  )
  return (
    <>
      <Button disabled={busy} onClick={() => setOpen(true)}>
        {operation.isPending ? <LoaderCircle className="animate-spin" /> : <Radio />}Executar coleta
      </Button>
      {open && (
        <ConfirmDialog
          title="Executar coleta"
          busy={busy}
          close={() => setOpen(false)}
          confirm={() => operation.mutate(undefined)}
        >
          Uma nova coleta será executada em todas as impressoras ativas. As leituras existentes de
          hoje poderão ser atualizadas.
        </ConfirmDialog>
      )}
    </>
  )
}
export function Empty({ children = 'Nenhum registro encontrado.' }: { children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  )
}
export function Result<T>({
  query,
  children,
  unavailable,
  onRetry,
}: {
  onRetry?: () => void
  unavailable?: string
  query: { error: Error | null; data?: T }
  children: (data: T) => ReactNode
}) {
  if (query.error)
    return (
      <div className="panel empty" role="alert">
        <TriangleAlert />
        {unavailable && query.error instanceof ApiError && query.error.status === 500
          ? unavailable
          : errorText(query.error)}
        {onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            Tentar novamente
          </Button>
        ) : (
          <Refresh />
        )}
      </div>
    )
  if (query.data === undefined)
    return (
      <div className="panel p-6 space-y-5" role="status" aria-label="Carregando">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-6 rounded animate-pulse bg-accent" />
        ))}
      </div>
    )
  return children(query.data)
}
export function Status({ active, female = true }: { active: boolean; female?: boolean }) {
  return (
    <span className={'badge ' + (active ? 'success' : '')}>
      <i />
      {active ? 'Ativ' : 'Inativ'}
      {female ? 'a' : 'o'}
    </span>
  )
}
export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="field">
      <label className="field">
        <span>{label}</span>
        {children}
      </label>
      {error && (
        <small role="alert" className="text-danger">
          {error}
        </small>
      )}
    </div>
  )
}
export function Select({ label, ...props }: ComponentProps<'select'> & { label: string }) {
  return (
    <Field label={label}>
      <select {...props} />
    </Field>
  )
}
export function SearchInput({ placeholder = 'Pesquisar por nome' }: { placeholder?: string }) {
  const { read, update } = useFilters()
  const initial = read('q')
  return <SearchBox value={initial} placeholder={placeholder} change={(q) => update({ q }, true)} />
}

export function SearchBox({
  inputRef,
  value,
  placeholder,
  change,
}: {
  inputRef?: React.Ref<HTMLInputElement>
  value: string
  placeholder: string
  change: (q: string) => void
}) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const commit = useEffectEvent(change)
  useEffect(() => {
    if (value === text) return
    const timer = setTimeout(() => commit(text), 400)
    return () => clearTimeout(timer)
  }, [text, value])
  return (
    <div className="search">
      <Search />
      <input
        ref={inputRef}
        aria-label={placeholder}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {text && (
        <button type="button" title="Limpar pesquisa" onClick={() => setText('')}>
          <X />
        </button>
      )}
    </div>
  )
}
export function Pagination({ info }: { info: PageInfo }) {
  const { update } = useFilters()
  const { totalElements: total, totalPages: pages, number: index, size, last } = info
  const current = index + 1
  return (
    <div className="pagination">
      <span>
        {number(total)} {total === 1 ? 'registro' : 'registros'}
      </span>
      <div className="actions">
        <select
          aria-label="Registros por página"
          value={size}
          onChange={(e) => update({ size: e.target.value })}
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} por página
            </option>
          ))}
        </select>
        <Button
          size="icon"
          variant="outline"
          title="Página anterior"
          disabled={current === 1}
          onClick={() => update({ page: String(current - 1) })}
        >
          <ChevronLeft />
        </Button>
        <span>
          {number(current)} de {number(pages)}
        </span>
        <Button
          size="icon"
          variant="outline"
          title="Próxima página"
          disabled={last}
          onClick={() => update({ page: String(current + 1) })}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
export function DataTable({
  headers,
  rows,
  footer,
  page,
  empty,
}: {
  headers: string[]
  rows: ReactNode[][]
  footer?: ReactNode[]
  page?: PageInfo
  empty?: string
}) {
  return (
    <>
      {rows.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footer && (
              <tfoot>
                <tr>
                  {footer.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      ) : (
        <Empty>{empty}</Empty>
      )}
      {page && page.totalPages > 0 && <Pagination info={page} />}
    </>
  )
}
