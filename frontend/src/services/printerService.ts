import type { CatalogStatus, Manufacturer, Printer, Page, Pageable } from '@/types/api'
import type { PrinterInput } from '@/schemas/forms'
import { api, get, segment, list, toggle } from './http'
const path = '/printer'
export const printerService = {
  page: (params: Pageable) => get<Page<Printer>>(path, params),
  byStatus: (status: CatalogStatus, params: Pageable) =>
    get<Page<Printer>>(path + '/' + status, params),
  byId: (id: number) => get<Printer>(path + '/' + segment(id)),
  byName: (name: string) => list<Printer>(path + '/name/' + segment(name)),
  byIp: (ip: string) => list<Printer>(path + '/ip/' + segment(ip)),
  byFactory: (factoryName: string, params: Pageable) =>
    get<Page<Printer>>(path + '/factory/' + segment(factoryName), params),
  byManufacturer: (manufacturer: Manufacturer, params: Pageable) =>
    get<Page<Printer>>(path + '/manufacturer/' + segment(manufacturer), params),
  save: async (input: PrinterInput, id?: number) =>
    id === undefined
      ? (await api.post<Printer>(path, input)).data
      : (await api.put<Printer>(path + '/' + segment(id), input)).data,
  setActive: (id: number, active: boolean) => toggle(path, id, active),
}
