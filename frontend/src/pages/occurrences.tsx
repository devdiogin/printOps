import { useState } from 'react'
import { Ban, CircleCheck, Ellipsis, Plus } from 'lucide-react'
import { DataTable, PageHeader, Result, SearchInput } from '@/components/common'
import { OccurrenceForm } from '@/components/occurrenceForm'
import { statusLabels, typeLabels, TypeOptions } from '@/components/occurrenceOptions'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dropdown, Item } from '@/components/ui/overlays'
import { useFilters } from '@/hooks/filters'
import { useOccurrences } from '@/hooks/occurrences'
import { useOperation } from '@/hooks/data'
import { occurrenceService } from '@/services/occurrenceService'
import { occurrenceStatuses, type Occurrence, type OccurrenceStatus } from '@/types/api'

const statusStyles: Record<OccurrenceStatus, string> = {
  OPEN: 'open-issue',
  RESOLVED: 'success',
  CANCELED: 'canceled-issue',
}

type PendingAction = { action: 'resolve' | 'cancel'; item: Occurrence }

function OccurrenceConfirmation({ target, close }: { target: PendingAction; close: () => void }) {
  const { item, action } = target
  const resolving = action === 'resolve'
  const operation = useOperation(
    (id: number) => (resolving ? occurrenceService.updateStatus(id) : occurrenceService.cancel(id)),
    resolving ? 'Ocorrência resolvida com sucesso.' : 'Ocorrência cancelada.',
    close,
  )
  return (
    <ConfirmDialog
      title={resolving ? 'Resolver ocorrência' : 'Cancelar ocorrência'}
      confirmLabel={resolving ? 'Confirmar resolução' : undefined}
      confirmClassName={resolving ? 'bg-green-700 hover:bg-green-800' : undefined}
      danger={!resolving}
      close={close}
      busy={operation.isPending}
      confirm={() => operation.mutate(item.id)}
    >
      {resolving
        ? 'Tem certeza de que deseja marcar esta ocorrência como resolvida?'
        : `Deseja cancelar a ocorrência #${item.id} de ${item.printerName} (${typeLabels[item.occurrenceType]})?`}
    </ConfirmDialog>
  )
}

function OccurrenceFilters({
  mode,
  value,
}: Pick<ReturnType<typeof useOccurrences>, 'mode' | 'value'>) {
  const { read, update, clear } = useFilters()
  return (
    <div className="filters">
      <select
        aria-label="Pesquisar por"
        value={mode}
        onChange={(e) => update({ by: e.target.value, q: '', type: '', status: '', date: '' })}
      >
        <option value="printer">Impressora</option>
        <option value="type">Tipo de ocorrência</option>
        <option value="status">Status</option>
        <option value="date">Data de criação</option>
      </select>
      {mode === 'printer' && <SearchInput placeholder="Nome da impressora" />}
      {mode === 'date' && (
        <input
          aria-label="Data de criação"
          type="date"
          value={value}
          onChange={(e) => update({ date: e.target.value })}
        />
      )}
      {mode === 'type' && (
        <select
          aria-label="Tipo de ocorrência"
          value={value}
          onChange={(e) => update({ type: e.target.value })}
        >
          <option value="">Todos os tipos</option>
          <TypeOptions />
        </select>
      )}
      {mode === 'status' && (
        <select
          aria-label="Status"
          value={value}
          onChange={(e) => update({ status: e.target.value })}
        >
          <option value="">Todas</option>
          {occurrenceStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      )}
      {(read('by') || value) && (
        <Button variant="ghost" onClick={clear}>
          Limpar filtros
        </Button>
      )}
    </div>
  )
}

export default function Occurrences() {
  const { query, mode, value } = useOccurrences()
  const [creating, setCreating] = useState(false)
  const [target, setTarget] = useState<PendingAction>()
  return (
    <>
      <PageHeader title="Ocorrências" description="Registre e acompanhe problemas nas impressoras.">
        <Button onClick={() => setCreating(true)}>
          <Plus />
          Nova ocorrência
        </Button>
      </PageHeader>
      <section className="panel">
        <OccurrenceFilters mode={mode} value={value} />
        <Result
          query={query}
          unavailable={
            value
              ? 'O servidor não conseguiu consultar esse filtro. Tente novamente ou limpe os filtros.'
              : undefined
          }
        >
          {(data) => {
            const items = Array.isArray(data) ? data : data.content
            return (
              <DataTable
                headers={[
                  'ID',
                  'Impressora',
                  'Tipo de ocorrência',
                  'Status',
                  'Observação',
                  'Ações',
                ]}
                page={Array.isArray(data) ? undefined : data}
                empty={
                  value
                    ? 'Nenhuma ocorrência para os filtros selecionados.'
                    : 'Nenhuma ocorrência registrada.'
                }
                rows={items.map((item) => [
                  item.id,
                  item.printerName,
                  typeLabels[item.occurrenceType],
                  <span className={'badge ' + statusStyles[item.occurrenceStatus]}>
                    <i />
                    {statusLabels[item.occurrenceStatus]}
                  </span>,
                  <div className="min-w-36 max-w-80 whitespace-pre-wrap wrap-anywhere">
                    {item.observation || '—'}
                  </div>,
                  item.occurrenceStatus === 'CANCELED' ? (
                    '—'
                  ) : (
                    <Dropdown
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          title={'Ações da ocorrência ' + item.id}
                        >
                          <Ellipsis />
                        </Button>
                      }
                    >
                      {item.occurrenceStatus === 'OPEN' && (
                        <Item
                          className="text-green-700 dark:text-green-400"
                          onSelect={() => setTarget({ action: 'resolve', item })}
                        >
                          <CircleCheck />
                          Marcar como resolvida
                        </Item>
                      )}
                      <Item onSelect={() => setTarget({ action: 'cancel', item })}>
                        <Ban />
                        Cancelar ocorrência
                      </Item>
                    </Dropdown>
                  ),
                ])}
              />
            )
          }}
        </Result>
      </section>
      {creating && <OccurrenceForm close={() => setCreating(false)} />}
      {target && <OccurrenceConfirmation target={target} close={() => setTarget(undefined)} />}
    </>
  )
}
