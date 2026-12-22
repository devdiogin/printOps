import { Select } from './common'
import { manufacturers } from '@/types/api'
export function PendingFilters({
  range = false,
  extended = false,
  inventory = false,
}: {
  range?: boolean
  extended?: boolean
  inventory?: boolean
}) {
  return (
    <fieldset disabled className="filters" aria-label="Filtros indisponíveis">
      {!inventory &&
        (range ? (
          <>
            <label className="field">
              Data inicial
              <input type="date" />
            </label>
            <label className="field">
              Data final
              <input type="date" />
            </label>
          </>
        ) : (
          <label className="field">
            Mês de referência
            <input type="month" />
          </label>
        ))}
      <Select label="Fábrica">
        <option>Todas as fábricas</option>
      </Select>
      <Select label="Setor">
        <option>Todos os setores</option>
      </Select>
      <Select label="Impressora">
        <option>Todas as impressoras</option>
      </Select>
      {extended && (
        <>
          <Select label="Fabricante">
            <option>Todos os fabricantes</option>
            {manufacturers.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
          <Select label="Status">
            <option>Todos os status</option>
            <option>Ativa</option>
            <option>Inativa</option>
          </Select>
        </>
      )}
    </fieldset>
  )
}
