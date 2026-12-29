import { StrictMode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { format } from 'date-fns'
import Dashboard from '@/pages/dashboard'
import { api } from '@/services/http'
import { countingService } from '@/services/countingService'

vi.mock('@/components/dashboard/DashboardConsumption', () => ({ DashboardConsumption: () => null }))
afterEach(() => {
  vi.useRealTimers()
})

const params = { page: 0, size: 1, sort: 'id,asc' }
const page = (totalElements: number) => ({
  data: { totalElements, content: totalElements ? [{ id: 1 }] : [], size: 1 },
})
function pendingPage() {
  type Response = ReturnType<typeof page>
  let resolve!: (response: Response) => void
  let reject!: (error: Error) => void
  const promise = new Promise<Response>((success, failure) => {
    resolve = success
    reject = failure
  })
  return { promise, resolve, reject }
}
function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 120000 } },
  })
  render(
    <StrictMode>
      <MemoryRouter>
        <QueryClientProvider client={client}>
          <Dashboard />
        </QueryClientProvider>
      </MemoryRouter>
    </StrictMode>,
  )
  return within(screen.getByRole('region', { name: 'Indicadores' }))
}

it('carrega totais em paralelo, formata zero e milhares e isola uma falha', async () => {
  const pending = pendingPage()
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/printer') return page(1234)
    if (url === '/printer/active') throw new Error()
    if (url.startsWith('/counting/')) return pending.promise
    return page(0)
  })
  const cards = mount()
  expect(await cards.findByText('1.234')).toBeVisible()
  expect(cards.getByText('Indisponível')).toBeVisible()
  expect(cards.getByText('0')).toBeVisible()
  expect(cards.getByRole('status')).toBeVisible()
  pending.resolve(page(42))
  expect(await cards.findByText('42')).toBeVisible()
  expect(cards.queryByRole('status')).toBeNull()
  for (const url of [
    '/printer',
    '/printer/active',
    '/counting/referenceDate/' + format(new Date(), 'yyyy-MM-dd'),
    '/occurrence/occurrenceStatus/OPEN',
  ]) {
    expect(get).toHaveBeenCalledWith(url, { params })
  }
  expect(get).toHaveBeenCalledTimes(5)
})

it('preserva o valor ao atualizar, sinaliza falha e revalida uma vez por coleta', async () => {
  const user = userEvent.setup()
  const pending = pendingPage()
  let round = 1
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/counting') return page(0)
    if (url.startsWith('/counting/')) return round === 2 ? pending.promise : page(round * 10)
    return page(round)
  })
  const collect = vi.spyOn(countingService, 'collect').mockResolvedValue()
  const cards = mount()
  expect(await cards.findByText('10')).toBeVisible()
  round = 2
  await user.click(screen.getByRole('button', { name: 'Atualizar' }))
  expect(await cards.findAllByText('2')).toHaveLength(3)
  expect(cards.getByText('10')).toBeVisible()
  pending.reject(new Error())
  expect(await cards.findByTitle(/desatualizado/)).toBeVisible()
  expect(cards.getByText('10')).toBeVisible()
  round = 3
  await user.click(screen.getByRole('button', { name: 'Executar coleta' }))
  await user.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Executar coleta' }),
  )
  await waitFor(() => expect(cards.getByText('30')).toBeVisible())
  expect(cards.queryByTitle(/desatualizado/)).toBeNull()
  expect(collect).toHaveBeenCalledTimes(1)
  expect(get).toHaveBeenCalledTimes(15)
  expect(get.mock.calls.filter(([url]) => url === '/counting')).toHaveLength(3)
})

it('troca apenas a consulta de leituras à meia-noite local', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
  const get = vi.spyOn(api, 'get').mockResolvedValue(page(0))
  mount()
  expect(get).toHaveBeenCalledWith('/counting/referenceDate/2026-12-31', { params })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000)
  })
  expect(get).toHaveBeenCalledWith('/counting/referenceDate/2027-01-01', { params })
  expect(get).toHaveBeenCalledTimes(6)
})
