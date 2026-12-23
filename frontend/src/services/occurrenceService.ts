import type { OccurrenceInput } from '@/schemas/forms'
import type { Occurrence, OccurrenceStatus, OccurrenceType, Page, Pageable } from '@/types/api'
import { api, ApiError, get, segment } from './http'

const path = '/occurrence'
export const occurrenceService = {
  page: (params: Pageable) => get<Page<Occurrence>>(path, params),
  byPrinter: (name: string, params: Pageable) =>
    get<Page<Occurrence>>(path + '/printer/' + segment(name), params),
  byType: (type: OccurrenceType, params: Pageable) =>
    get<Page<Occurrence>>(path + '/occurrenceType/' + segment(type), params),
  byStatus: (status: OccurrenceStatus, params: Pageable) =>
    get<Page<Occurrence>>(path + '/occurrenceStatus/' + segment(status), params),
  async byDate(date: string) {
    try {
      return await get<Occurrence[]>(path + '/createdAt/' + segment(date))
    } catch (error) {
      if (error instanceof ApiError && error.status === 404 && error.businessError) return []
      throw error
    }
  },
  create: async (input: OccurrenceInput) => (await api.post<Occurrence>(path, input)).data,
  updateStatus: async (id: number) =>
    (await api.patch<Occurrence>(path + '/' + segment(id) + '/resolved')).data,
  cancel: (id: number) => api.delete(path + '/' + segment(id) + '/cancelled'),
}
