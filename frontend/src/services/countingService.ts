import type { Counting, Page, Pageable } from '@/types/api'
import { api, get, segment } from './http'
export const countingService = {
  page: (params: Pageable, date?: string) =>
    get<Page<Counting>>(date ? '/counting/referenceDate/' + segment(date) : '/counting', params),
  byPrinterName: (name: string, params: Pageable): Promise<Page<Counting>> =>
    get<Page<Counting>>('/counting/printer/' + segment(name), params),
  byPrinter: (name: string, date: string) =>
    get<Counting>('/counting/printer/' + segment(name) + '/referenceDate/' + segment(date)),
  collect: async () => {
    await api.post('/counting', undefined, { timeout: 300000 })
  },
}
