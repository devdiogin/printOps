import { fetchReport, getMonthlyReport } from '@/services/reportService'
import { afterEach, expect, it, vi } from 'vitest'
import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { api } from '@/services/http'
import { printerService } from '@/services/printerService'
import { countingService } from '@/services/countingService'
const adapter = api.defaults.adapter
afterEach(() => {
  api.defaults.adapter = adapter
})
function respond(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return { data, status, statusText: '', headers: new AxiosHeaders(), config }
}
it('envia POST sem corpo e uma única vez', async () => {
  const send = vi.fn(async (config: InternalAxiosRequestConfig) => respond(config, 200, ''))
  api.defaults.adapter = send
  await countingService.collect()
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0][0]).toMatchObject({ method: 'post', url: '/counting', data: undefined })
})
it('codifica o caminho e diferencia 404 de erro interno', async () => {
  api.defaults.adapter = async (config) => {
    const status = config.url?.endsWith('A%20%23') ? 404 : 500
    throw new AxiosError(
      'error',
      '',
      config,
      {},
      respond(config, status, { message: 'java.lang.Exception', httpStatus: 'ERROR' }),
    )
  }
  await expect(printerService.byName('A #')).resolves.toEqual([])
  await expect(printerService.byName('B')).rejects.toThrow('Erro interno do servidor.')
})
it('prioriza mensagem de conflito', async () => {
  api.defaults.adapter = async (config) => {
    throw new AxiosError(
      'error',
      '',
      config,
      {},
      respond(config, 409, { message: 'Setor duplicado', httpStatus: 'CONFLICT' }),
    )
  }
  await expect(printerService.byId(1)).rejects.toThrow('Setor duplicado')
})

it.each([
  ['pdf', 'application/pdf'],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
] as const)('repassa o Blob de %s sem alterar seu conteúdo', async (format, type) => {
  const blob = new Blob(['conteúdo de teste'], { type })
  const send = vi.fn(async (config: InternalAxiosRequestConfig) => respond(config, 200, blob))
  api.defaults.adapter = send
  await expect(fetchReport('/fixture', format)).resolves.toBe(blob)
  expect(send.mock.calls[0][0]).toMatchObject({ method: 'get', responseType: 'blob' })
})
it('rejeita resposta que não é o relatório solicitado', async () => {
  api.defaults.adapter = async (config) =>
    respond(config, 200, new Blob(['erro'], { type: 'text/html' }))
  await expect(fetchReport('/fixture', 'pdf')).rejects.toThrow('arquivo solicitado')
})
it('não envia requisições para outros domínios', async () => {
  const send = vi.fn()
  api.defaults.adapter = send
  await expect(fetchReport('//example.invalid', 'pdf')).rejects.toThrow('inválido')
  expect(send).not.toHaveBeenCalled()
})

it('consulta os dois YearMonth na URL, sem paginação', async () => {
  const send = vi.fn(async (config: InternalAxiosRequestConfig) => respond(config, 200, []))
  api.defaults.adapter = send
  await expect(getMonthlyReport('2025-12', '2026-01')).resolves.toEqual([])
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0][0]).toMatchObject({
    method: 'get',
    url: '/report/month/2025-12/2026-01',
  })
  expect(send.mock.calls[0][0].params).toBeUndefined()
})

it('trata somente o 404 de contagem ausente como relatório vazio', async () => {
  api.defaults.adapter = async (config) => {
    const data = config.url?.endsWith('01')
      ? { httpStatus: '404 NOT_FOUND', message: 'Contagem não encontrada' }
      : { status: 404, error: 'Not Found' }
    throw new AxiosError('error', '', config, {}, respond(config, 404, data))
  }
  await expect(getMonthlyReport('2025-12', '2026-01')).resolves.toEqual([])
  await expect(getMonthlyReport('2025-12', '2026-02')).rejects.toMatchObject({ status: 404 })
})
