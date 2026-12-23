import { useState, useEffect, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Eye, EyeOff } from 'lucide-react'
import {
  printerSchema,
  sectorSchema,
  factorySchema,
  formatMac,
  type PrinterInput,
  type SectorInput,
  type FactoryInput,
} from '@/schemas/forms'
import { manufacturers, type Printer, type Factory, type Sector } from '@/types/api'
import { factoryService } from '@/services/factoryService'
import { sectorService } from '@/services/sectorService'
import { printerService } from '@/services/printerService'
import { useFactories, useOperation, usePrinterSector } from '@/hooks/data'
import { Field, Result } from './common'
import { Button } from './ui/button'
import { Modal } from './ui/overlays'
type FormProps<T> = { record?: T; close: () => void }
export function FormModal({
  title,
  busy,
  close,
  sheet,
  submit,
  children,
  blocked,
}: {
  blocked?: boolean
  title: string
  busy: boolean
  sheet?: boolean
  close: () => void
  submit: React.FormEventHandler<HTMLFormElement>
  children: ReactNode
}) {
  return (
    <Modal title={title} close={close} busy={busy} sheet={sheet}>
      <form className="grid gap-4" onSubmit={submit} noValidate autoComplete="off">
        {children}
        <div className="actions justify-end mt-2">
          <Button type="button" variant="outline" disabled={busy} onClick={close}>
            Cancelar
          </Button>
          <Button disabled={busy || blocked}>
            {busy && <LoaderCircle className="animate-spin" />}Salvar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
export function FactoryForm({ record, close }: FormProps<Factory>) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FactoryInput>({
    resolver: zodResolver(factorySchema),
    defaultValues: { name: record?.name },
  })
  const save = useOperation(
    (data: FactoryInput) => factoryService.save(data, record?.id),
    'Fábrica salva.',
    close,
  )
  return (
    <FormModal
      title={record ? 'Editar fábrica' : 'Nova fábrica'}
      close={close}
      busy={save.isPending}
      submit={handleSubmit((data) => save.mutate(data))}
    >
      <Field label="Nome da fábrica" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
    </FormModal>
  )
}
export function SectorForm({ record, close }: FormProps<Sector>) {
  const factories = useFactories()
  const factory = factories.data?.find((f) => f.sectors?.some((s) => s.id === record?.id))
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SectorInput>({
    resolver: zodResolver(sectorSchema),
    values: { name: record?.name ?? '', factoryId: factory?.id ?? 0 },
    resetOptions: { keepDirtyValues: true },
  })
  const save = useOperation(
    (data: SectorInput) => sectorService.save(data, record?.id),
    'Setor salvo.',
    close,
  )
  return (
    <FormModal
      title={record ? 'Editar setor' : 'Novo setor'}
      close={close}
      busy={save.isPending}
      submit={handleSubmit((data) => save.mutate(data))}
    >
      <Field label="Nome do setor" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
      <Result query={factories}>
        {(items) => (
          <Field label="Fábrica" error={errors.factoryId?.message}>
            <select {...register('factoryId', { valueAsNumber: true })}>
              <option value="">Selecione a fábrica</option>
              {items.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </Result>
    </FormModal>
  )
}
export function PrinterForm({ record, close }: FormProps<Printer>) {
  const factories = useFactories(!record)
  const sectors = usePrinterSector(record)
  // The existing sector is identified by the server-provided membership, never by its name alone.
  const matches = sectors.data?.filter((s) => s.printers?.some((p) => p.id === record?.id))
  const sector = matches?.length === 1 ? matches[0] : undefined
  const [factory, setFactory] = useState('')
  const [show, setShow] = useState(false)
  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<PrinterInput>({
    resolver: zodResolver(printerSchema),
    defaultValues: record && {
      name: record.name,
      serialNumber: record.serialNumber,
      ip: record.ip,
      mac: record.mac,
      manufacturer: record.manufacturer,
      sectorId: sector?.id,
    },
  })
  useEffect(() => {
    if (record) setValue('sectorId', sector?.id ?? 0)
  }, [record, sector?.id, setValue])
  const save = useOperation(
    (data: PrinterInput) => printerService.save(data, record?.id),
    'Impressora salva.',
    close,
  )
  const allowed = factories.data?.find((f) => String(f.id) === factory)?.sectors
  return (
    <FormModal
      title={record ? 'Editar impressora' : 'Nova impressora'}
      sheet
      blocked={!!record && !sector}
      close={close}
      busy={save.isPending}
      submit={handleSubmit((data) => save.mutate(data))}
    >
      <Field label="Nome da impressora" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
      <Field label="Fabricante" error={errors.manufacturer?.message}>
        <select {...register('manufacturer')}>
          <option value="">Selecione o fabricante</option>
          {manufacturers.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Field>
      <Field label="Endereço IP" error={errors.ip?.message}>
        <input {...register('ip')} />
      </Field>
      <Field label="Endereço MAC" error={errors.mac?.message}>
        <input
          placeholder="AA:BB:CC:DD:EE:FF"
          {...register('mac', { onBlur: (e) => setValue('mac', formatMac(e.target.value)) })}
        />
      </Field>
      <Field label="Número de série" error={errors.serialNumber?.message}>
        <input {...register('serialNumber')} />
      </Field>
      <Field label="Comunidade SNMP" error={errors.snmpCommunity?.message}>
        <span className="relative">
          <input
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            className="w-full pr-10"
            {...register('snmpCommunity')}
          />
          <Button
            type="button"
            className="absolute right-0"
            variant="ghost"
            size="icon"
            title={show ? 'Ocultar comunidade' : 'Mostrar comunidade'}
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </Button>
        </span>
        {record && <small>Informe novamente a comunidade SNMP para salvar.</small>}
      </Field>
      {record ? (
        <Result query={sectors}>
          {() => (
            <>
              <Field label="Fábrica">
                <input disabled value={sector?.factoryName ?? 'Indisponível'} />
              </Field>
              <Field label="Setor">
                <select {...register('sectorId', { valueAsNumber: true })} disabled>
                  <option value={sector?.id ?? 0}>{record.sectorName}</option>
                </select>
              </Field>
              <small>
                {sector
                  ? 'A API não permite trocar o setor.'
                  : 'A API não identificou um vínculo único. Edição indisponível.'}
              </small>
            </>
          )}
        </Result>
      ) : (
        <Result query={factories}>
          {(items) => (
            <>
              <Field label="Fábrica">
                <select
                  value={factory}
                  onChange={(e) => {
                    setFactory(e.target.value)
                    setValue('sectorId', 0)
                  }}
                >
                  <option value="">Selecione a fábrica</option>
                  {items.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Setor" error={errors.sectorId?.message}>
                <select {...register('sectorId', { valueAsNumber: true })} disabled={!factory}>
                  <option value="0">Selecione o setor</option>
                  {allowed?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </Result>
      )}
    </FormModal>
  )
}
