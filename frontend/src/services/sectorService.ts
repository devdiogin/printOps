import type { CatalogStatus, Sector, Page, Pageable } from '@/types/api'
import type { SectorInput } from '@/schemas/forms'
import { api, get, segment, list, toggle } from './http'
const path = '/sector'
export const sectorService = {
  page: (params: Pageable) => get<Page<Sector>>(path, params),
  byFactory: (factory: string, params: Pageable) =>
    get<Page<Sector>>(path + '/factory/' + segment(factory), params),
  byStatus: (status: CatalogStatus, params: Pageable) =>
    get<Page<Sector>>(path + '/' + status, params),
  byId: (id: number) => get<Sector>(path + '/' + segment(id)),
  byName: (name: string) => list<Sector>(path + '/name/' + segment(name)),

  save: async (input: SectorInput, id?: number) =>
    id === undefined
      ? (await api.post<Sector>(path, input)).data
      : (await api.patch<Sector>(path + '/' + segment(id), input)).data,
  setActive: (id: number, active: boolean) => toggle(path, id, active),
}
