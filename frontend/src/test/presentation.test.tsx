import { it, expect, vi, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Countings from '@/pages/countings'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Reports } from '@/pages/reports'
import Dashboard from '@/pages/dashboard'
import { Detail } from '@/pages/detail'
import { Routes, Route } from 'react-router-dom'
import { api, ApiError } from '@/services/http'
import * as reports from '@/services/reportService'
import { countingService } from '@/services/countingService'
import { printerService } from '@/services/printerService'
import { printerSchema, formatMac, factorySchema, sectorSchema } from '@/schemas/forms'

const original = api.defaults.adapter
afterEach(() => {
  api.defaults.adapter = original
})
function view(page: React.ReactNode, path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {page}
      </QueryClientProvider>
    </MemoryRouter>,
  )
}
it.each(['custom', 'sector', 'factory', 'printer', 'inventory', 'history'])(
  'relatório %s não solicita ou gera arquivos',
  (tab) => {
    const send = vi.fn()
    api.defaults.adapter = send
    view(<Reports />, '/reports?tab=' + tab)
    expect(screen.queryByRole('button', { name: 'Executar coleta' })).toBeNull()
    expect(screen.getByText(/Prévia e arquivos indisponíveis/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Excel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled()
    expect(send).not.toHaveBeenCalled()
  },
)
const reading = {
  id: 1,
  printerName: 'TI',
  totalCounter: 12345,
  monoCounter: null,
  colorCounter: null,
  referenceDate: '2026-11-01',
  collectedAt: '2026-11-01T12:34:00',
}
const response = {
  number: 0,
  totalElements: 300,
  totalPages: 30,
  size: 10,
  last: false,
  content: [reading],
}
it('usa somente a primeira página ordenada pelo servidor para últimas leituras', async () => {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: response })
  vi.spyOn(reports, 'getMonthlyReport').mockResolvedValue([])
  vi.spyOn(reports, 'getEvolutionReport').mockResolvedValue([])
  get.mockImplementation(async (url) => ({ data: url === '/factory' ? [] : response }))
  view(<Dashboard />)
  expect(await screen.findByText('12.345')).toBeVisible()
  expect(get.mock.calls.filter(([url]) => url === '/counting')).toEqual([
    ['/counting', { params: { page: 0, size: 5, sort: 'collectedAt,desc' } }],
  ])
  expect(within(screen.getByRole('table')).queryByText('300')).toBeNull()
  expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/countings')
})
it('consulta histórico por data e renderiza valores nulos como traços', async () => {
  const get = vi.spyOn(countingService, 'page').mockResolvedValue(response)
  view(<Countings />, '/countings?date=2026-11-01')
  await screen.findByText('01/11/2026 12:34')
  expect(get).toHaveBeenCalledExactlyOnceWith(
    { page: 0, size: 10, sort: 'collectedAt,desc' },
    '2026-11-01',
  )
  expect(screen.getAllByText('—')).toHaveLength(2)
})
it.each(['', '?tab=monthly', '?tab=custom', '?tab=history'])(
  'abre a listagem sem abas em /countings%s',
  async (search) => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: response })
    view(<Countings />, '/countings' + search)
    await screen.findByText('12.345')
    expect(get).toHaveBeenCalledExactlyOnceWith('/counting', {
      params: { page: 0, size: 10, sort: 'collectedAt,desc' },
    })
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Impressora',
      'Data de referência',
      'Contador total',
      'Monocromático',
      'Colorido',
      'Data da coleta',
    ])
    expect(
      screen.queryByText(/Fechamento mensal|Período personalizado|Histórico de leituras/),
    ).toBeNull()
    expect(screen.queryByText('Excel')).toBeNull()
  },
)
it('consulta o nome com paginação e passa ao objeto único ao informar a data', async () => {
  const user = userEvent.setup()
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: { ...response, number: 2, size: 20 } })
    .mockResolvedValueOnce({ data: { ...reading, totalCounter: 0, monoCounter: 0 } })
    .mockResolvedValue({ data: response })
  view(<Countings />, '/countings?q=TI%20%23&page=3&size=20')
  await screen.findByText('3 de 30')
  expect(get).toHaveBeenCalledExactlyOnceWith('/counting/printer/TI%20%23', {
    params: { page: 2, size: 20, sort: 'collectedAt,desc' },
  })
  fireEvent.change(screen.getByLabelText('Data de referência'), { target: { value: '2026-11-01' } })
  await screen.findByText('01/11/2026 12:34')
  expect(get).toHaveBeenCalledTimes(2)
  expect(get).toHaveBeenLastCalledWith('/counting/printer/TI%20%23/referenceDate/2026-11-01', {
    params: undefined,
  })
  expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
    'TI',
    '01/11/2026',
    '0',
    '0',
    '—',
    '01/11/2026 12:34',
  ])
  expect(screen.queryByTitle('Próxima página')).toBeNull()
  await user.click(screen.getByText('Limpar filtros'))
  await screen.findByText('12.345')
  expect(get).toHaveBeenLastCalledWith('/counting', {
    params: { page: 0, size: 20, sort: 'collectedAt,desc' },
  })
  expect(screen.getByLabelText('Data de referência')).toHaveValue('')
  expect(screen.getByLabelText('Nome exato da impressora')).toHaveValue('')
})
it.each([404, 500])('diferencia a resposta %i da busca individual', async (status) => {
  vi.spyOn(countingService, 'byPrinter').mockRejectedValue(
    status === 404
      ? new ApiError('Contagem não encontrada', status, true)
      : new ApiError('Erro', status),
  )
  view(<Countings />, '/countings?date=2026-11-01&q=TI')
  if (status === 404) expect(await screen.findByText('Nenhum registro encontrado.')).toBeVisible()
  else
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Consulta por impressora e data indisponível',
    )
})
it('mantém data e página ao atualizar e após confirmar a coleta', async () => {
  const user = userEvent.setup()
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { ...response, number: 1 } })
  const collect = vi.spyOn(countingService, 'collect').mockResolvedValue()
  view(<Countings />, '/countings?date=2026-11-01&page=2')
  await screen.findByText('2 de 30')
  await user.click(screen.getByRole('button', { name: 'Atualizar' }))
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  await user.click(screen.getByRole('button', { name: 'Executar coleta' }))
  const dialog = await screen.findByRole('alertdialog')
  expect(collect).not.toHaveBeenCalled()
  await user.click(within(dialog).getByRole('button', { name: 'Executar coleta' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(collect).toHaveBeenCalledTimes(1)
  expect(get).toHaveBeenCalledTimes(3)
  for (const call of get.mock.calls)
    expect(call).toEqual([
      '/counting/referenceDate/2026-11-01',
      { params: { page: 1, size: 10, sort: 'collectedAt,desc' } },
    ])
  await user.click(screen.getByTitle('Próxima página'))
  expect(get).toHaveBeenLastCalledWith('/counting/referenceDate/2026-11-01', {
    params: { page: 2, size: 10, sort: 'collectedAt,desc' },
  })
})
const printer = {
  id: 1,
  name: 'TI',
  ip: '10.0.0.1',
  manufacturer: 'HP',
  mac: 'AA:BB:CC:DD:EE:FF',
  serialNumber: '123',
  active: true,
  sectorName: 'Operação',
  factoryName: 'Sul',
} as const
function viewDetail() {
  view(
    <Routes>
      <Route path="/printers/:id" element={<Detail />} />
    </Routes>,
    '/printers/1',
  )
}
it('exibe fábrica e contador zero da leitura mais recente, preservando a ordem e a precisão do DTO', async () => {
  const send = vi.fn()
  api.defaults.adapter = send
  const get = vi.spyOn(printerService, 'byId').mockResolvedValue({
    ...printer,
    countings: [
      reading,
      { ...reading, id: 2, collectedAt: '2026-11-03T07:08:01.123456', totalCounter: 0 },
      {
        ...reading,
        id: 3,
        collectedAt: '2026-11-03T07:08:01.123455',
        referenceDate: '2026-12-01',
        totalCounter: 13579,
      },
    ],
  })
  viewDetail()
  await screen.findByText('13.579')
  expect(get).toHaveBeenCalledExactlyOnceWith(1)
  expect(send).not.toHaveBeenCalled()
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('12.345')
  expect(screen.getByText('Fábrica').nextElementSibling).toHaveTextContent('Sul')
  expect(screen.getByText('Último contador').nextElementSibling).toHaveTextContent(/^0$/)
  expect(screen.getByText('Última leitura').nextElementSibling).toHaveTextContent(
    '03/11/2026 07:08',
  )
})
it.each([{ countings: null }, { countings: undefined }, { countings: [] }])(
  'indica ausência de leitura para $countings',
  async ({ countings }) => {
    vi.spyOn(printerService, 'byId').mockResolvedValue({ ...printer, countings })
    viewDetail()
    expect(await screen.findAllByText('Sem leitura')).toHaveLength(2)
  },
)
it('não substitui um contador nulo pelo de outra leitura', async () => {
  vi.spyOn(printerService, 'byId').mockResolvedValue({
    ...printer,
    countings: [{ ...reading, collectedAt: '2026-12-12T09:35:00', totalCounter: null }, reading],
  })
  viewDetail()
  expect((await screen.findByText('Último contador')).nextElementSibling).toHaveTextContent('—')
  expect(screen.getByText('Última leitura').nextElementSibling).toHaveTextContent(
    '12/12/2026 09:35',
  )
})
it('valida o formato dos campos enviados à API', () => {
  expect(factorySchema.safeParse({ name: ' ' }).success).toBe(false)
  expect(factorySchema.safeParse({ name: 'a'.repeat(101) }).success).toBe(false)
  expect(sectorSchema.safeParse({ name: 'A', factoryId: 0 }).success).toBe(false)
  const data = {
    name: 'TI',
    ip: '10.0.0.1',
    manufacturer: 'HP',
    mac: 'AA:BB:CC:DD:EE:FF',
    serialNumber: '123',
    sectorId: 1,
    snmpCommunity: 'teste',
    active: true,
  }
  expect(printerSchema.parse(data)).not.toHaveProperty('active')
  expect(formatMac('aabbcc112233')).toBe('AA:BB:CC:11:22:33')
  for (const field of [
    { mac: 'xx' },
    { ip: '256.0.0.1' },
    { snmpCommunity: ' ' },
    { manufacturer: 'invalid' },
  ])
    expect(printerSchema.safeParse({ ...data, ...field }).success).toBe(false)
})
