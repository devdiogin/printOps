import type { EvolutionReportResponse, MonthlyReportResponse } from '@/types/api'
import { api, ApiError, get, segment } from './http'

export async function getEvolutionReport(
  until: string,
  month: number,
): Promise<EvolutionReportResponse[]> {
  const rows = await get<EvolutionReportResponse[]>(
    '/report/evolution/' + segment(until) + '/' + segment(month),
  )
  if (!Array.isArray(rows)) throw new ApiError('Resposta inesperada do servidor.', 502)
  return [...rows].sort((a, b) => a.referenceYearMonth.localeCompare(b.referenceYearMonth))
}

export async function getMonthlyReport(
  of: string,
  until: string,
): Promise<MonthlyReportResponse[]> {
  try {
    const rows = await get<MonthlyReportResponse[] | null | ''>(
      '/report/month/' + segment(of) + '/' + segment(until),
    )
    if (rows == null || rows === '') return []
    if (!Array.isArray(rows)) throw new ApiError('Resposta inesperada do servidor.', 502)
    return rows
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      error.businessError &&
      /^Contagem não encontrada[.!]?$/i.test(error.message)
    )
      return []
    throw error
  }
}

const mimeTypes = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}
export type ReportFormat = keyof typeof mimeTypes

// Only the API integration supplies a relative download path.
export async function fetchReport(path: string, format: ReportFormat) {
  if (!/^\/(?!\/)/.test(path) || path.includes('\\'))
    throw new ApiError('Endereço de relatório inválido.', 400)
  const { data } = await api.get<Blob>(path, {
    responseType: 'blob',
    headers: { Accept: mimeTypes[format] },
  })
  if (!(data instanceof Blob) || !data.size || data.type.split(';')[0] !== mimeTypes[format])
    throw new ApiError('O servidor não retornou o arquivo solicitado.', 502)
  return data
}
