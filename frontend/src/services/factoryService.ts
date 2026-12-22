import type { Factory } from '@/types/api'
import type { FactoryInput } from '@/schemas/forms'
import { api, get, segment, list, toggle } from './http'
const path = '/factory'
export const factoryService = {
  all: () => list<Factory>(path),
  byId: (id: number) => get<Factory>(path + '/' + segment(id)),
  byName: (name: string) => get<Factory>(path + '/name/' + segment(name)),

  save: async (input: FactoryInput, id?: number) =>
    id === undefined
      ? (await api.post<Factory>(path, input)).data
      : (await api.patch<Factory>(path + '/' + segment(id), input)).data,
  setActive: (id: number, active: boolean) => toggle(path, id, active),
}
