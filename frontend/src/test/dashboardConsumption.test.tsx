import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { DashboardConsumption } from '@/components/dashboard/DashboardConsumption'
import { Collect, Refresh } from '@/components/common'
import { monthlyReportQuery } from '@/hooks/data'
import { factoryService } from '@/services/factoryService'
import { countingService } from '@/services/countingService'
import { api, ApiError } from '@/services/http'
import { reportMonths } from '@/utils/dates'
import {
  consumptionSeries,
  estimatedAverage,
  monthlyIntervals,
  monthlyVariation,
} from '@/utils/dashboardConsumption'

const row = {
  factoryName: 'Matriz',
  sectorName: 'TI',
  printerName: 'HP',
  previousReading: 7,
  currentReading: 7,
  consumption: 100,
}
const period = '?month=2024-01&months=3'
afterEach(() => vi.unstubAllGlobals())

it('consulta os pares consecutivos de janeiro a novembro atravessando o ano', () => {
  expect(monthlyIntervals('2024-01', 3)).toEqual([
    { of: '2023-12', until: '2024-01' },
    { of: '2023-11', until: '2023-12' },
    { of: '2023-10', until: '2023-11' },
  ])
})

it('estima a média por dias corridos, incluindo hoje e o dia extra de ano bissexto', () => {
  const today = new Date(2024, 2, 12)
  expect(estimatedAverage(290, '2024-02', today)).toEqual({ days: 29, partial: false, average: 10 })
  expect(estimatedAverage(280, '2023-02', today).days).toBe(28)
  expect(estimatedAverage(60, '2024-03', today)).toEqual({ days: 12, partial: true, average: 5 })
  expect(estimatedAverage(0, '2024-03', today).average).toBe(0)
  expect(estimatedAverage(null, '2024-03', today).average).toBeNull()
})

it('compara somente duas competências encerradas com valores válidos e base positiva', () => {
  expect(monthlyVariation(125, 100, false)).toBe(25)
  expect(monthlyVariation(0, 100, false)).toBe(-100)
  expect(monthlyVariation(100, 100, false)).toBe(0)
  expect(monthlyVariation(100, 0, false)).toBeNull()
  expect(monthlyVariation(100, 50, true)).toBeNull()
  expect(monthlyVariation(100, null, false)).toBeNull()
  expect(monthlyVariation(null, 100, false)).toBeNull()
  expect(monthlyVariation(-1, 50, false)).toBeNull()
})

it('mantém impressoras homônimas, separa setores por fábrica e reúne os demais em Outros', () => {
  const rows = [1, 2, 3, 4, 5, 6, 7].map((consumption) => ({
    ...row,
    consumption,
    factoryName: 'F' + consumption,
  }))
  const result = {
    isPending: false,
    isError: false,
    data: [...rows, { ...row, consumption: 1, factoryName: 'F7' }],
  }
  const info = consumptionSeries(
    monthlyIntervals('2024-01', 3),
    [result, result, result],
    '',
    '2024-01',
  )
  expect(info.current.consumption).toBe(29)
  expect(info.printers.map((p) => p.consumption)).toEqual([7, 6, 5, 4, 3])
  expect(info.sectors.map((s) => s.consumption)).toEqual([8, 6, 5, 4, 3, 3])
  expect(info.sectors[0]).toMatchObject({ name: 'TI', detail: 'F7', share: 8 / 29 })
  expect(info.sectors[5]).toMatchObject({ name: 'Outros', share: 3 / 29 })
  expect(info.variation).toBeNull()
})

it('deixa lacunas em consumos inconsistentes e não confunde zero com ausência', () => {
  const results = [null, 0, -1].map((consumption) => ({
    data: [{ ...row, consumption }],
    isPending: false,
    isError: false,
  }))
  const info = consumptionSeries(monthlyIntervals('2024-01', 3), results, '', '2024-03')
  expect(info.series.map((p) => p.consumption)).toEqual([null, 0, null])
  expect(info.series.map((p) => p.status)).toEqual(['invalid', 'ready', 'invalid'])
  expect(info.printers).toEqual([])
  expect(info.sectors).toEqual([])
})

function mount(
  url = period,
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 120000 } } }),
) {
  vi.spyOn(factoryService, 'all').mockResolvedValue([{ id: 1, name: 'Matriz', active: true }])
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(560)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
  const view = render(
    <MemoryRouter initialEntries={['/' + url]}>
      <QueryClientProvider client={client}>
        <Refresh />
        <Collect />
        <DashboardConsumption />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return { client, ...view }
}
const metrics = () =>
  Array.from(document.querySelectorAll('.summary b'), (node) => node.textContent)
const complete = async (client: QueryClient) =>
  waitFor(() => expect(client.isFetching()).toBe(0), { timeout: 5000 })

it('reaproveita o cache dos relatórios e busca só os meses restantes ao selecionar uma fábrica', async () => {
  const get = vi.spyOn(api, 'get').mockImplementation(async (path) => ({
    data: path.includes('/evolution/')
      ? [{ referenceYearMonth: '2024-01', totalCounter: 444, dailyAverage: 12 }]
      : [
          row,
          {
            ...row,
            factoryName: 'Filial',
            printerName: 'Canon',
            consumption: path.endsWith('2024-01') ? 31 : 62,
          },
        ],
  }))
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 120000 } } })
  await client.fetchQuery(monthlyReportQuery('2023-12', '2024-01'))
  const view = mount(period, client)
  await complete(client)
  expect(get).toHaveBeenCalledTimes(3)
  expect(metrics()[0]).toBe('131')
  expect(screen.getByLabelText('Contador total por mês')).toHaveTextContent('01/2024 · 444')
  expect(get).toHaveBeenCalledWith('/report/evolution/2024-01/3', { params: undefined })
  const factory = screen.getByLabelText('Fábrica')
  fireEvent.change(factory, { target: { value: 'Filial' } })
  await complete(client)
  expect(metrics()).toEqual(['31', '1', '-50%'])
  expect(screen.getByLabelText('Impressões por mês')).toHaveTextContent('12/2023 · 62')
  expect(screen.getByLabelText('Top 5 impressoras')).toHaveTextContent('Canon')
  expect(screen.getByLabelText('Top 5 impressoras')).not.toHaveTextContent('HP')
  expect(screen.getByLabelText('Impressões e participação por setor')).toHaveTextContent('100%')
  expect(get).toHaveBeenCalledTimes(4)
  fireEvent.change(screen.getByLabelText('Mês de referência'), { target: { value: '2024-02' } })
  await complete(client)
  expect(get).toHaveBeenCalledTimes(5)
  expect(get).toHaveBeenLastCalledWith('/report/month/2024-01/2024-02', { params: undefined })
  expect(metrics()[2]).toBe('100%')
  fireEvent.change(screen.getByLabelText('Mês de referência'), { target: { value: '9999-01' } })
  expect(get).toHaveBeenCalledTimes(5)
  view.unmount()
  mount(period, client)
  await complete(client)
  expect(get).toHaveBeenCalledTimes(5)
}, 10000)

it('mantém o mês válido no gráfico e distingue o 404 de contagem ausente de uma falha do servidor', async () => {
  const get = vi.spyOn(api, 'get').mockImplementation(async (path) => {
    if (path.endsWith('2023-12')) throw new ApiError('Contagem não encontrada', 404, true)
    if (path.endsWith('2023-11')) throw new ApiError('Erro interno', 500)
    return { data: [{ ...row, consumption: 0 }] }
  })
  const { client } = mount(period + '&factory=Matriz')
  await complete(client)
  expect(metrics()).toEqual(['0', '0', '—'])
  const months = within(screen.getByLabelText('Impressões por mês')).getAllByRole('listitem')
  expect(months[0]).toHaveTextContent('11/2023 · Falha na consulta')
  expect(months[1]).toHaveTextContent('12/2023 · Sem dados')
  expect(months[2]).toHaveTextContent('01/2024 · 0')
  expect(document.querySelector('.recharts-area')).toBeTruthy()
  expect(screen.getByText(/consumo total igual a zero/)).toBeVisible()
  expect(get).toHaveBeenCalledTimes(3)
})

it('inicia no mês parcial e limita a três consultas simultâneas mesmo em doze meses', async () => {
  let running = 0,
    peak = 0
  const get = vi.spyOn(api, 'get').mockImplementation(async () => {
    peak = Math.max(peak, ++running)
    await new Promise((resolve) => setTimeout(resolve, 10))
    running--
    return { data: [] }
  })
  const { client } = mount('?factory=Matriz')
  const interval = screen.getByLabelText('Intervalo do gráfico')
  expect(interval).toHaveValue('6')
  expect(screen.getByLabelText('Mês de referência')).toHaveValue(reportMonths().until)
  expect(screen.getByText('Período parcial')).toBeVisible()
  await complete(client)
  fireEvent.change(interval, { target: { value: '12' } })
  await complete(client)
  expect(peak).toBe(3)
  expect(get).toHaveBeenCalledTimes(12)
  expect(screen.getByText('Sem dados para este intervalo.')).toBeVisible()
  expect(metrics()).toEqual(['—', '—', '—'])
})

it('atualiza cada competência uma vez após Atualizar e após a coleta confirmada', async () => {
  const user = userEvent.setup()
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
  const collect = vi.spyOn(countingService, 'collect').mockResolvedValue()
  const { client } = mount()
  await complete(client)
  await user.click(screen.getByRole('button', { name: 'Atualizar' }))
  await complete(client)
  expect(get).toHaveBeenCalledTimes(6)
  await user.click(screen.getByRole('button', { name: 'Executar coleta' }))
  await user.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Executar coleta' }),
  )
  await waitFor(() => expect(collect).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(get).toHaveBeenCalledTimes(9))
})

it('alinha setores homônimos, páginas e participação em colunas com cabeçalhos', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: [row, { ...row, factoryName: 'Filial', consumption: 300 }],
  })
  const { client } = mount()
  await complete(client)
  const legend = within(screen.getByRole('table', { name: 'Impressões e participação por setor' }))
  expect(legend.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'Setor',
    'Páginas',
    '% do total',
  ])
  expect(legend.getByRole('rowheader', { name: 'TI Filial' })).toBeVisible()
  expect(legend.getByRole('rowheader', { name: 'TI Matriz' })).toBeVisible()
  expect(legend.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
    '300',
    '75,00%',
    '100',
    '25,00%',
  ])
})
