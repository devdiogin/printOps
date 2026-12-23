import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Ellipsis, Plus, Eye, Pencil, Power } from 'lucide-react'
import { PageHeader, DataTable, SearchInput, Status, Result } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Dropdown, Item, ConfirmDialog, Modal } from '@/components/ui/overlays'
import { FactoryForm, SectorForm, PrinterForm } from '@/components/forms'
import { manufacturers } from '@/types/api'
import { useFactories, useFactorySearch, useSectors, usePrinters, useOperation } from '@/hooks/data'
import { useCatalogFilters, useFilters } from '@/hooks/filters'
import { factoryService } from '@/services/factoryService'
import { sectorService } from '@/services/sectorService'
import { printerService } from '@/services/printerService'
import type { Factory, Sector, Printer, RecordBase, Collection } from '@/types/api'
type CatalogProps<T extends RecordBase> = {
  title: string
  add: string
  description: string
  columns: string[]
  query: { data?: Collection<T>; error: Error | null }
  cells: (item: T) => React.ReactNode[]
  form: React.ComponentType<{ record?: T; close: () => void }>
  related?: (item: T) => RecordBase[] | null | undefined
  filters?: React.ReactNode
  action: string
  service: { setActive: (id: number, active: boolean) => Promise<unknown> }
}
function Catalog<T extends RecordBase>({
  title,
  add,
  description,
  columns,
  query,
  cells,
  form: Form,
  related,
  filters,
  action,
  service,
}: CatalogProps<T>) {
  const [edit, setEdit] = useState<T | 'new'>()
  const [target, setTarget] = useState<T>()
  const { read, clear } = useFilters()
  const factoryFilter = read('by') === 'factory' && read('factory')
  const [selected, setSelected] = useState<T>()
  const linked = selected && related?.(selected)
  const { search } = useLocation()
  const change = useOperation(
    (item: T) => service.setActive(item.id, !item.active),
    'Status atualizado.',
    () => setTarget(undefined),
  )
  function countBadge(item: T, count?: number) {
    if (count === undefined) return <span className="text-muted">—</span>
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="badge count-badge"
        title={action}
        aria-label={action + ' de ' + item.name + ' (' + count + ')'}
        aria-haspopup="dialog"
        onClick={() => setSelected(item)}
      >
        {count}
      </Button>
    )
  }
  return (
    <>
      <PageHeader title={title} description={description}>
        <Button onClick={() => setEdit('new')}>
          <Plus />
          {add}
        </Button>
      </PageHeader>
      <section className="panel">
        <div className="filters">
          {filters ?? <SearchInput />}
          {['q', 'by', 'brand', 'status'].some(read) && (
            <Button variant="ghost" onClick={clear}>
              Limpar filtros
            </Button>
          )}
        </div>
        <Result
          query={query}
          unavailable={
            read('by') === 'brand' && read('brand')
              ? 'O servidor não conseguiu consultar o fabricante selecionado. Tente novamente ou limpe os filtros.'
              : undefined
          }
        >
          {(data) => {
            const rows = Array.isArray(data) ? data : data.content
            return (
              <DataTable
                headers={[...columns, 'Status', 'Ações']}
                page={Array.isArray(data) ? undefined : data}
                empty={
                  read('q') || read('brand') || read('status') || factoryFilter
                    ? 'Nenhum resultado para os filtros.'
                    : 'Nenhum registro cadastrado.'
                }
                rows={rows.map((item) => [
                  ...cells(item),
                  ...(related ? [countBadge(item, related(item)?.length)] : []),
                  <Status active={item.active} female={title !== 'Setores'} />,
                  <Dropdown
                    trigger={
                      <Button variant="ghost" size="icon" title={'Ações de ' + item.name}>
                        <Ellipsis />
                      </Button>
                    }
                  >
                    {!related && (
                      <Item asChild>
                        <Link state={{ search }} to={'/printers/' + item.id}>
                          <Eye />
                          {action}
                        </Link>
                      </Item>
                    )}
                    <Item onSelect={() => setEdit(item)}>
                      <Pencil />
                      Editar
                    </Item>
                    <Item
                      disabled={change.isPending}
                      onSelect={() => (item.active ? setTarget(item) : change.mutate(item))}
                    >
                      <Power />
                      {item.active ? 'Desativar' : 'Ativar'}
                    </Item>
                  </Dropdown>,
                ])}
              />
            )
          }}
        </Result>
        {selected && linked && (
          <Modal close={() => setSelected(undefined)} title={selected.name}>
            <DataTable
              headers={[title === 'Fábricas' ? 'Setor' : 'Impressora', 'Status']}
              rows={linked.map((item) => [
                title === 'Setores' ? (
                  <Link to={'/printers/' + item.id}>{item.name}</Link>
                ) : (
                  item.name
                ),
                <Status active={item.active} female={title === 'Setores'} />,
              ])}
            />
          </Modal>
        )}
      </section>
      {edit && <Form record={edit === 'new' ? undefined : edit} close={() => setEdit(undefined)} />}
      {target && (
        <ConfirmDialog
          title="Desativar"
          danger
          close={() => setTarget(undefined)}
          busy={change.isPending}
          confirm={() => change.mutate(target)}
        >
          Deseja desativar {target.name}?
        </ConfirmDialog>
      )}
    </>
  )
}

export function Factories() {
  return (
    <Catalog<Factory>
      title="Fábricas"
      add="Nova fábrica"
      description="Gerencie as fábricas e consulte os setores vinculados."
      columns={['Nome', 'Setores']}
      query={useFactorySearch()}
      cells={(f) => [f.name]}
      form={FactoryForm}
      related={(f) => f.sectors}
      action="Ver setores"
      service={factoryService}
    />
  )
}
export function Sectors() {
  return (
    <Catalog<Sector>
      title="Setores"
      add="Novo setor"
      description="Gerencie os setores de cada fábrica."
      columns={['Nome', 'Fábrica', 'Impressoras']}
      query={useSectors()}
      filters={<CatalogSearch entity="sectors" />}
      cells={(s) => [s.name, s.factoryName]}
      form={SectorForm}
      related={(s) => s.printers}
      action="Ver impressoras"
      service={sectorService}
    />
  )
}
function FactoryFilter({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const { data, isPending, isError, isFetching, refetch } = useFactories()
  const factories = [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return (
    <>
      <select
        aria-label="Fábrica"
        value={value}
        disabled={!data}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{isPending ? 'Carregando fábricas…' : 'Todas as fábricas'}</option>
        {value && !factories.some((factory) => factory.name === value) && (
          <option value={value}>{value}</option>
        )}
        {factories.map((factory) => (
          <option key={factory.id} value={factory.name}>
            {factory.name}
          </option>
        ))}
      </select>
      {isError && (
        <div className="actions" role="alert">
          <span className="text-danger">Não foi possível carregar as fábricas.</span>
          <Button variant="outline" disabled={isFetching} onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
    </>
  )
}

function CatalogSearch({ entity }: { entity: 'printers' | 'sectors' }) {
  const { mode, status, brand, factory, update } = useCatalogFilters(entity)
  const printers = entity === 'printers'
  return (
    <>
      <select
        aria-label="Pesquisar por"
        value={mode}
        onChange={(e) => update({ by: e.target.value, q: '', status: '', brand: '', factory: '' })}
      >
        <option value="name">Nome</option>
        {printers && <option value="ip">Endereço IP</option>}
        {printers && <option value="brand">Fabricante</option>}
        <option value="factory">Fábrica</option>
        <option value="status">Status</option>
      </select>
      {mode === 'status' ? (
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => update({ status: e.target.value })}
        >
          <option value="">{printers ? 'Todas' : 'Todos'}</option>
          <option value="active">{printers ? 'Ativas' : 'Ativos'}</option>
          <option value="inative">{printers ? 'Inativas' : 'Inativos'}</option>
        </select>
      ) : mode === 'factory' ? (
        <FactoryFilter value={factory} onChange={(name) => update({ factory: name })} />
      ) : mode === 'brand' ? (
        <select
          aria-label="Fabricante"
          value={brand ?? ''}
          onChange={(e) => update({ brand: e.target.value })}
        >
          <option value="">Todos os fabricantes</option>
          {manufacturers.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      ) : (
        <SearchInput
          key={mode}
          placeholder={mode === 'ip' ? 'Pesquisar por IP' : 'Pesquisar por nome'}
        />
      )}
    </>
  )
}
export function Printers() {
  const { search } = useLocation()
  return (
    <Catalog<Printer>
      title="Impressoras"
      add="Nova impressora"
      description="Gerencie os equipamentos cadastrados."
      columns={['Impressora', 'Fabricante', 'Endereço IP', 'Setor', 'Número de série']}
      query={usePrinters()}
      filters={<CatalogSearch entity="printers" />}
      cells={(p) => [
        <Link state={{ search }} to={'/printers/' + p.id}>
          {p.name}
        </Link>,
        p.manufacturer,
        p.ip,
        p.sectorName,
        p.serialNumber,
      ]}
      form={PrinterForm}
      action="Visualizar detalhes"
      service={printerService}
    />
  )
}
