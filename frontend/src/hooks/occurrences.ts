import { useQuery } from '@tanstack/react-query'
import { occurrenceService } from '@/services/occurrenceService'
import { printerService } from '@/services/printerService'
import { ApiError } from '@/services/http'
import { occurrenceStatuses, occurrenceTypes, type Collection, type Occurrence } from '@/types/api'
import { validDate } from '@/utils/dates'
import { usePageRequest } from './data'
import { useFilters } from './filters'

export function useOccurrences() {
  const { read } = useFilters()
  const params = usePageRequest('id,desc')
  const by = read('by')
  const mode = by === 'type' || by === 'status' || by === 'date' ? by : 'printer'
  const value = read(mode === 'printer' ? 'q' : mode).trim()
  const query = useQuery<Collection<Occurrence>>({
    queryKey: ['occurrences', mode, value, params],
    queryFn: () => {
      if (!value) return occurrenceService.page(params)
      if (mode === 'printer') return occurrenceService.byPrinter(value, params)
      if (mode === 'date' && validDate(value)) return occurrenceService.byDate(value)
      if (mode === 'type') {
        const type = occurrenceTypes.find((t) => t === value)
        if (type) return occurrenceService.byType(type, params)
      }
      if (mode === 'status') {
        const status = occurrenceStatuses.find((s) => s === value)
        if (status) return occurrenceService.byStatus(status, params)
      }
      throw new ApiError('Filtro inválido. Selecione outro valor ou limpe os filtros.', 400)
    },
  })
  return { query, mode, value }
}

export function usePrinterOptions(search: string) {
  const name = search.trim()
  return useQuery({
    queryKey: ['printers', 'options', name],
    queryFn: async () =>
      name
        ? printerService.byName(name)
        : (await printerService.page({ page: 0, size: 10, sort: 'name,asc' })).content,
  })
}
