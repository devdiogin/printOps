import { api, ApiError } from './http'

const mimeTypes = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}
export type ReportFormat = keyof typeof mimeTypes

// Only the API integration supplies a relative download path. No report routes exist yet.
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
