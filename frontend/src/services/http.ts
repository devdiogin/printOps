import axios from 'axios'
import type { Pageable, ResponseError } from '@/types/api'
const messages: Record<number, string> = {
  400: 'Dados inválidos.',
  404: 'Registro não encontrado.',
  408: 'Tempo de resposta excedido.',
  409: 'Registro duplicado ou em conflito.',
  500: 'Erro interno do servidor.',
}
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly businessError = false,
  ) {
    super(message)
  }
}
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
})
api.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string' && response.data.trim().startsWith('<'))
      throw new ApiError('Resposta inesperada do servidor.', 502)
    return response
  },
  (error: unknown) => {
    if (!axios.isAxiosError<ResponseError>(error))
      throw new ApiError('Falha ao processar a solicitação.', 0)
    const status = error.response?.status ?? (error.code === 'ECONNABORTED' ? 408 : 0)
    const data = error.response?.data
    const detail = data?.message
    if (
      data?.httpStatus &&
      [400, 404, 408, 409].includes(status) &&
      typeof detail === 'string' &&
      detail.length < 400 &&
      !/exception|stacktrace|\n|java\.|sql/i.test(detail)
    )
      throw new ApiError(detail.replace(/^\[|\]$/g, ''), status, true)
    throw new ApiError(
      messages[status] ??
        (status
          ? 'Não foi possível concluir a solicitação.'
          : 'Não foi possível conectar ao servidor.'),
      status,
    )
  },
)
export const segment = (value: number | string) => encodeURIComponent(value)
export async function list<T>(path: string) {
  try {
    return (await api.get<T[]>(path)).data
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      (path.includes('/name/') ||
        path.includes('/ip/') ||
        error.message.includes('Fábrica não encontrada'))
    )
      return []
    throw error
  }
}
export async function get<T>(path: string, params?: Pageable) {
  return (await api.get<T>(path, { params })).data
}
export const toggle = (path: string, id: number, active: boolean) =>
  active
    ? api.patch(path + '/' + segment(id) + '/active')
    : api.delete(path + '/' + segment(id) + '/deactivate')
