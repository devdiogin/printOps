import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { occurrenceSchema, type OccurrenceInput } from '@/schemas/forms'
import { occurrenceService } from '@/services/occurrenceService'
import { useOperation } from '@/hooks/data'
import { usePrinterOptions } from '@/hooks/occurrences'
import { Field, SearchBox } from './common'
import { FormModal } from './forms'
import { TypeOptions } from './occurrenceOptions'

export function OccurrenceForm({ close }: { close: () => void }) {
  const [search, setSearch] = useState('')
  const printers = usePrinterOptions(search)
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors },
  } = useForm<OccurrenceInput>({
    resolver: zodResolver(occurrenceSchema),
  })
  const save = useOperation(
    async (input: OccurrenceInput) => {
      const created = await occurrenceService.create(input)
      if (input.observation && !created.observation)
        toast.warning('O servidor não retornou a observação enviada.')
    },
    'Ocorrência registrada.',
    close,
  )
  return (
    <FormModal
      title="Nova ocorrência"
      close={close}
      busy={save.isPending}
      blocked={printers.isPending || printers.isError || !printers.data?.length}
      submit={handleSubmit((values) => save.mutate(values))}
    >
      <div className="field">
        <span>Buscar impressora por nome</span>
        <SearchBox
          value={search}
          placeholder="Pesquisar impressora"
          change={(text) => {
            resetField('printerId')
            setSearch(text)
          }}
        />
        {!search.trim() && (
          <small className="text-muted">
            A lista inicial mostra até 10 impressoras. Pesquise para encontrar outras.
          </small>
        )}
      </div>
      <Field label="Impressora" error={errors.printerId?.message}>
        <select
          {...register('printerId', { valueAsNumber: true })}
          disabled={!printers.data?.length}
        >
          <option value="">
            {printers.isPending
              ? 'Carregando…'
              : printers.isError
                ? 'Lista indisponível'
                : printers.data.length
                  ? 'Selecione a impressora'
                  : 'Nenhuma impressora encontrada'}
          </option>
          {printers.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.ip}
            </option>
          ))}
        </select>
      </Field>
      {printers.isError && (
        <p role="alert" className="text-danger text-xs">
          Não foi possível carregar as impressoras.{' '}
          <button type="button" className="underline" onClick={() => printers.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}
      <Field label="Tipo de ocorrência" error={errors.occurrenceType?.message}>
        <select {...register('occurrenceType')}>
          <option value="">Selecione o tipo</option>
          <TypeOptions />
        </select>
      </Field>
      <div className="field">
        <Field label="Observação (opcional)" error={errors.observation?.message}>
          <textarea
            rows={3}
            maxLength={250}
            {...register('observation', {
              setValueAs: (text: string) => text?.trim() || undefined,
            })}
          />
        </Field>
        <small className="text-muted">
          Até 250 caracteres. A API atual pode descartar a observação ao salvar.
        </small>
      </div>
    </FormModal>
  )
}
