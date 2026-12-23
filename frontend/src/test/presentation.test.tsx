import { it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Reports } from '@/pages/reports'
import Dashboard from '@/pages/dashboard'
import { Detail } from '@/pages/detail'
import { Routes, Route } from 'react-router-dom'
import { api } from '@/services/http'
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
it.each(['monthly', 'custom', 'sector', 'factory', 'printer', 'inventory', 'history'])(
  'relatório %s não solicita ou gera arquivos',
  (tab) => {
    const send = vi.fn()
    api.defaults.adapter = send
    view(<Reports reports />, '/reports?tab=' + tab)
    expect(screen.getByText(/Prévia e arquivos indisponíveis/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Excel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled()
    expect(send).not.toHaveBeenCalled()
  },
)
it.each(['monthly', 'custom'])('não carrega o inventário para %s', (tab) => {
  const send = vi.fn()
  api.defaults.adapter = send
  view(<Reports />, '/countings?tab=' + tab)
  expect(screen.getByText(/indisponível/)).toBeInTheDocument()
  expect(send).not.toHaveBeenCalled()
})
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
  const send = vi.fn()
  api.defaults.adapter = send
  const get = vi.spyOn(countingService, 'page').mockResolvedValue(response)
  view(<Dashboard />)
  expect(await screen.findByText('12.345')).toBeVisible()
  expect(get).toHaveBeenCalledExactlyOnceWith({ page: 0, size: 5, sort: 'collectedAt,desc' })
  expect(send).not.toHaveBeenCalled()
  expect(screen.queryByText('300')).toBeNull()
})
it('consulta histórico por data e renderiza valores nulos como traços', async () => {
  const get = vi.spyOn(countingService, 'page').mockResolvedValue(response)
  view(<Reports />, '/countings?tab=history&date=2026-11-01')
  await screen.findByText('01/11/2026 12:34')
  expect(get).toHaveBeenCalledExactlyOnceWith(
    { page: 0, size: 10, sort: 'referenceDate,desc' },
    '2026-11-01',
  )
  expect(screen.getAllByText('—')).toHaveLength(2)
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
