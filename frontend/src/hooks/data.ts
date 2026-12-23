import { useQuery, useQueryClient, useMutation, skipToken } from '@tanstack/react-query'
import { toast } from 'sonner'
import { printerService } from '@/services/printerService'
import { sectorService } from '@/services/sectorService'
import { factoryService } from '@/services/factoryService'
import { countingService } from '@/services/countingService'
import { ApiError } from '@/services/http'
import { useCatalogFilters, useFilters } from './filters'
import type { Collection, Printer, Sector, Counting } from '@/types/api'

export function useFactories(enabled = true) {
  return useQuery({ queryKey: ['factories'], queryFn: factoryService.all, enabled })
}
export function useFactorySearch() {
  const name = useFilters().read('q').trim()
  return useQuery({
    queryKey: name ? ['factory', 'name', name] : ['factories'],
    queryFn: async () => {
      if (!name) return factoryService.all()
      try {
        return [await factoryService.byName(name)]
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return []
        throw error
      }
    },
  })
}
export function usePageRequest(sort: string) {
  const { page, size } = useFilters()
  return { page: page - 1, size, sort }
}
export function useSectors() {
  const { mode, q, status } = useCatalogFilters('sectors')
  const params = usePageRequest('id,asc')
  return useQuery<Collection<Sector>>({
    queryKey: ['sectors', mode, q, status, params],
    queryFn: () => {
      if (status) return sectorService.byStatus(status, params)
      return q ? sectorService.byName(q) : sectorService.page(params)
    },
  })
}
export function usePrinters() {
  const { mode, q, brand, invalidBrand, status } = useCatalogFilters('printers')
  const params = usePageRequest('id,asc')
  return useQuery<Collection<Printer>>({
    queryKey: ['printers', mode, q, brand, invalidBrand, status, params],
    queryFn: () => {
      if (status) return printerService.byStatus(status, params)
      if (invalidBrand)
        throw new ApiError('Fabricante inválido. Selecione um fabricante da lista.', 400)
      if (brand) return printerService.byManufacturer(brand, params)
      if (q) return mode === 'ip' ? printerService.byIp(q) : printerService.byName(q)
      return printerService.page(params)
    },
  })
}
export function usePrinter(id: number) {
  const enabled = Number.isSafeInteger(id) && id > 0
  const query = useQuery({
    queryKey: ['printer', id],
    queryFn: () => printerService.byId(id),
    enabled,
  })
  return {
    data: query.data,
    error: enabled ? query.error : new ApiError('Impressora inválida.', 400),
  }
}
export function usePrinterSector(record?: Printer) {
  return useQuery({
    queryKey: ['sector', 'name', record?.sectorName],
    queryFn: record ? () => sectorService.byName(record.sectorName) : skipToken,
  })
}
export function useRecentReadings() {
  return useQuery({
    queryKey: ['history', 'recent'],
    queryFn: () => countingService.page({ page: 0, size: 5, sort: 'collectedAt,desc' }),
  })
}
export function useHistory(date: string, printer: string, enabled: boolean) {
  const params = usePageRequest('referenceDate,desc')
  return useQuery<Collection<Counting>>({
    queryKey: ['history', params, date, printer],
    enabled,
    queryFn: async () => {
      if (!printer) return countingService.page(params, date)
      try {
        return [await countingService.byPrinter(printer, date)]
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return []
        throw error
      }
    },
  })
}
export const errorText = (error: Error) =>
  error instanceof ApiError ? error.message : 'Não foi possível processar os dados.'
export function useOperation<T>(
  operation: (value: T) => Promise<unknown>,
  message: string,
  done?: () => void,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: operation,
    retry: false,
    gcTime: 0,
    onError: (e) => toast.error(errorText(e)),
    onSuccess: async () => {
      await client.invalidateQueries()
      toast.success(message)
      done?.()
    },
  })
}
