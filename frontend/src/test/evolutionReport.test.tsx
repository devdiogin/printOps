import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { it, expect, vi, afterEach } from 'vitest'
import { Reports } from '@/pages/reports'
import { api, ApiError } from '@/services/http'
import { reportMonths } from '@/utils/dates'
import { evolutionSeries } from '@/components/reports/EvolutionChart'
import { DashboardConsumption } from '@/components/dashboard/DashboardConsumption'

const rows = [
  { referenceYearMonth: '2025-01', totalCounter: 12345, dailyAverage: 12.3456 },
  { referenceYearMonth: '2024-11', totalCounter: 0, dailyAverage: 0 },
]
const until = '2025-01'
const path = '/reports?tab=evolution&until=' + until
function mount(
  url = path,
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 120000 } } }),
) {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(540)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300)
  return render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={client}>
        {url.startsWith('/reports') ? <Reports /> : <DashboardConsumption />}
      </QueryClientProvider>
    </MemoryRouter>,
  )
}
afterEach(() => vi.unstubAllGlobals())
const generate = () => fireEvent.click(screen.getByRole('button', { name: 'Gerar relatório' }))
it('preserva zero e lacunas ao atravessar o ano', () => {
  expect(evolutionSeries({ rows, until, months: 3 })).toEqual([
    { month: '2024-11', totalCounter: 0, dailyAverage: 0 },
    { month: '2024-12', totalCounter: null, dailyAverage: null },
    { month: '2025-01', totalCounter: 12345, dailyAverage: 12.3456 },
  ])
})
it('gera sob demanda, ordena e troca a métrica sem nova consulta', async () => {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: rows })
  mount()
  expect(
    within(screen.getByLabelText('Tipo de relatório')).getAllByRole('option')[1],
  ).toHaveTextContent('Evolução dos contadores')
  expect(get).not.toHaveBeenCalled()
  generate()
  expect(screen.getByRole('button', { name: 'Gerar relatório' })).toBeDisabled()
  const table = within(await screen.findByRole('table'))
  expect(table.getAllByRole('cell').map((el) => el.textContent)).toEqual([
    '11/2024',
    '0',
    '0',
    '01/2025',
    '12.345',
    '12,3456',
  ])
  expect(screen.getByText('2 de 6')).toBeVisible()
  fireEvent.click(screen.getByText('Ver gráfico'))
  const modal = within(await screen.findByRole('dialog'))
  expect(modal.getByLabelText('Contador total por mês')).toHaveTextContent('12/2024 · Sem dados')
  fireEvent.change(modal.getByLabelText('Métrica'), { target: { value: 'dailyAverage' } })
  expect(modal.getByLabelText('Média diária informada por mês')).toHaveTextContent('12,3456')
  fireEvent.click(modal.getByTitle('Fechar'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(get).toHaveBeenCalledExactlyOnceWith('/report/evolution/2025-01/6', { params: undefined })
  fireEvent.change(screen.getByLabelText('Mês de referência'), { target: { value: '2025-02' } })
  expect(screen.queryByRole('table')).toBeNull()
  generate()
  expect(await screen.findAllByText('—')).toHaveLength(2)
  fireEvent.click(screen.getByText('Limpar filtros'))
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.getByLabelText('Mês de referência')).toHaveValue(reportMonths().until)
  expect(screen.getByLabelText('Período')).toHaveValue('6')
  expect(get).toHaveBeenCalledTimes(2)
})
it.each([3, 6, 12, 24])('consulta %i meses e permite tentar novamente', async (months) => {
  const get = vi
    .spyOn(api, 'get')
    .mockRejectedValueOnce(new ApiError('Falha', 500))
    .mockResolvedValue({ data: [] })
  mount()
  fireEvent.change(screen.getByLabelText('Período'), { target: { value: String(months) } })
  expect(get).not.toHaveBeenCalled()
  generate()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível consultar a evolução dos contadores.',
  )
  expect(get).toHaveBeenCalledWith('/report/evolution/2025-01/' + months, { params: undefined })
  fireEvent.click(screen.getByText('Tentar novamente'))
  expect(
    await screen.findByText('Nenhuma leitura encontrada para o período selecionado.'),
  ).toBeVisible()
  expect(get).toHaveBeenCalledTimes(2)
})
it('reutiliza a série global entre telas e só busca evolução ao mudar o intervalo', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockImplementation(async (url) => ({ data: url.includes('/evolution/') ? rows : [] }))
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 120000 } },
  })
  const view = mount('/?month=' + until, client)
  await screen.findByLabelText('Contador total por mês')
  await waitFor(() => expect(client.isFetching()).toBe(0))
  expect(get).toHaveBeenCalledTimes(4)
  fireEvent.change(screen.getByLabelText('Intervalo do gráfico'), { target: { value: '12' } })
  await screen.findByLabelText('Contador total por mês')
  expect(get).toHaveBeenCalledTimes(5)
  view.unmount()
  mount(path, client)
  expect(screen.queryByRole('table')).toBeNull()
  generate()
  expect(await screen.findByRole('table')).toBeVisible()
  expect(get).toHaveBeenCalledTimes(5)
})
