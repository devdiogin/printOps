import {
  queryOptions,
  useQuery,
  useQueryClient,
  useMutation,
  skipToken,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { printerService } from '@/services/printerService'
import { sectorService } from '@/services/sectorService'
import { factoryService } from '@/services/factoryService'
import { countingService } from '@/services/countingService'
import { getEvolutionReport, getMonthlyReport } from '@/services/reportService'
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
async function factoryResults<T>(request: Promise<T>, resource: 'setores' | 'impressoras') {
  try {
    return await request
  } catch (error) {
    if (error instanceof ApiError && !error.businessError && [404, 500].includes(error.status))
      throw new ApiError(
        `Consulta de ${resource} por fábrica indisponível no servidor. Tente novamente ou limpe os filtros.`,
        error.status,
      )
    throw error
  }
}
export function useSectors() {
  const { q, status, factory } = useCatalogFilters('sectors')
  const params = usePageRequest('id,asc')
  return useQuery<Collection<Sector>>({
    queryKey: ['sectors', { q, status, factory }, params],
    queryFn: () => {
      if (factory) return factoryResults(sectorService.byFactory(factory, params), 'setores')
      if (status) return sectorService.byStatus(status, params)
      return q ? sectorService.byName(q) : sectorService.page(params)
    },
  })
}
export function usePrinters() {
  const { mode, q, brand, invalidBrand, status, factory } = useCatalogFilters('printers')
  const params = usePageRequest('id,asc')
  return useQuery<Collection<Printer>>({
    queryKey: [
      'printers',
      { mode: q ? mode : undefined, q, brand, invalidBrand, status, factory },
      params,
    ],
    queryFn: () => {
      if (factory) return factoryResults(printerService.byFactory(factory, params), 'impressoras')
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
  const params = usePageRequest('collectedAt,desc')
  const individual = !!printer && !!date
  return useQuery<Collection<Counting>>({
    queryKey: individual
      ? ['history', 'printer', printer, date]
      : ['history', 'page', { printer, date }, params],
    enabled,
    queryFn: async () => {
      try {
        if (individual) return [await countingService.byPrinter(printer, date)]
        if (printer) return await countingService.byPrinterName(printer, params)
        return await countingService.page(params, date)
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        if (error.status === 404 && /^Contagem não encontrada[.!]?$/i.test(error.message)) return []
        if (error.businessError || !printer) throw error
        if (error.status === 400) {
          throw new ApiError(
            individual
              ? 'Confira o nome da impressora e a data de referência.'
              : 'Nome da impressora inválido.',
            400,
          )
        }
        if (error.status === 404 || error.status === 500) {
          const filter = individual ? 'impressora e data' : 'nome da impressora'
          throw new ApiError(
            'Consulta por ' +
              filter +
              ' indisponível no servidor. Tente novamente ou altere os filtros.',
            error.status,
          )
        }
        throw error
      }
    },
  })
}
// Share three slots across overlapping dashboard intervals and explicit report requests.
const waiting: (() => void)[] = []
let available = 3
async function loadMonth(of: string, until: string) {
  if (available > 0) available--
  else await new Promise<void>((resolve) => waiting.push(resolve))
  try {
    return await getMonthlyReport(of, until)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else available++
  }
}

export function monthlyReportQuery(of: string, until: string) {
  return queryOptions({
    queryKey: ['reports', 'monthly', of, until],
    queryFn: () => loadMonth(of, until),
    staleTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  })
}

export function useEvolutionReport(until: string, month: number, enabled: boolean) {
  return useQuery({
    queryKey: ['reports', 'evolution', until, month],
    queryFn: () => getEvolutionReport(until, month),
    enabled,
  })
}

export function useMonthlyReport(of: string, until: string) {
  return useQuery({ ...monthlyReportQuery(of, until), enabled: false })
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
