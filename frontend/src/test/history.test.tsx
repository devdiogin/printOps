import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import Countings from '@/pages/countings'
import { api, ApiError } from '@/services/http'
import type { Counting, Page } from '@/types/api'

const reading: Counting = {
  id: 9,
  printerName: 'RH',
  referenceDate: '2026-10-15',
  totalCounter: 1200,
  monoCounter: null,
  colorCounter: 0,
  collectedAt: '2026-10-15T13:00:00',
}
const page = (number = 0): Page<Counting> => ({
  content: [reading],
  number,
  size: 20,
  totalElements: 61,
  totalPages: 4,
  last: number === 3,
})
const request = (index: number) => ({ params: { page: index, size: 20, sort: 'collectedAt,desc' } })
const nameInput = () => screen.getByPlaceholderText('Nome exato da impressora')
const dateInput = () => screen.getByLabelText('Data de referência')
function Location() {
  return <output data-testid="url">{useLocation().search}</output>
}
const search = () => new URLSearchParams(screen.getByTestId('url').textContent ?? '')

function view(query: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 120000 } },
  })
  render(
    <MemoryRouter initialEntries={['/countings?size=20&' + query]}>
      <QueryClientProvider client={client}>
        <Countings />
        <Location />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

it('busca por nome após o debounce, navega no servidor e volta à primeira página ao trocar ou limpar o filtro', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: page(2) })
    .mockResolvedValueOnce({ data: page() })
    .mockResolvedValueOnce({ data: page(1) })
    .mockResolvedValue({ data: page() })
  const user = view('page=3')
  await screen.findByText('3 de 4')
  fireEvent.change(nameInput(), { target: { value: '  Produ' } })
  fireEvent.change(nameInput(), { target: { value: '  Produção #1 & RH+  ' } })
  expect(get).toHaveBeenCalledExactlyOnceWith('/counting', request(2))
  await screen.findByText('1 de 4', {}, { timeout: 3000 })
  const path = '/counting/printer/Produ%C3%A7%C3%A3o%20%231%20%26%20RH%2B'
  expect(get).toHaveBeenNthCalledWith(2, path, request(0))
  expect(search().get('q')).toBe('Produção #1 & RH+')
  expect(search().has('page')).toBe(false)
  await user.click(screen.getByTitle('Próxima página'))
  await screen.findByText('2 de 4')
  expect(get).toHaveBeenNthCalledWith(3, path, request(1))
  expect(search().get('page')).toBe('2')
  expect(search().get('q')).toBe('Produção #1 & RH+')
  await user.click(screen.getByText('Limpar filtros'))
  await screen.findByText('1 de 4')
  expect(search().toString()).toBe('size=20')
  expect(nameInput()).toHaveValue('')
  expect(get).toHaveBeenNthCalledWith(4, '/counting', request(0))
  expect(get).toHaveBeenCalledTimes(4)
})

it('remove a data, mantém o nome e troca o objeto individual pela página do histórico', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: reading })
    .mockResolvedValue({ data: page() })
  view('q=%20Rh%20&date=2026-10-15&page=3')
  await screen.findByText('1.200')
  expect(get).toHaveBeenCalledExactlyOnceWith('/counting/printer/Rh/referenceDate/2026-10-15', {
    params: undefined,
  })
  expect(screen.queryByTitle('Próxima página')).toBeNull()
  fireEvent.change(dateInput(), { target: { value: '' } })
  await screen.findByText('1 de 4')
  expect(get).toHaveBeenCalledTimes(2)
  expect(get).toHaveBeenLastCalledWith('/counting/printer/Rh', request(0))
  expect(search().has('date')).toBe(false)
  expect(search().has('page')).toBe(false)
  expect(nameInput()).toHaveValue('Rh')
})

it('remove o nome e mantém somente a data na primeira página', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: reading })
    .mockResolvedValue({ data: page() })
  const user = view('q=RH&date=2026-10-15&page=2')
  await screen.findByText('1.200')
  await user.click(screen.getByTitle('Limpar pesquisa'))
  await screen.findByText('1 de 4', {}, { timeout: 3000 })
  expect(get).toHaveBeenCalledTimes(2)
  expect(get).toHaveBeenLastCalledWith('/counting/referenceDate/2026-10-15', request(0))
  expect(search().toString()).toBe('size=20&date=2026-10-15')
})

it('trata nome só com espaços como ausência de filtro', async () => {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: page() })
  view('q=%20%20%20')
  await screen.findByText('1 de 4')
  expect(get).toHaveBeenCalledExactlyOnceWith('/counting', request(0))
  expect(nameInput()).toHaveValue('')
})

it('bloqueia data inválida mesmo com nome e permite corrigir o filtro', async () => {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: reading })
  view('date=2025-02-29&q=RH')
  expect(screen.getByRole('alert')).toHaveTextContent('Informe uma data válida.')
  expect(get).not.toHaveBeenCalled()
  fireEvent.change(dateInput(), { target: { value: '2025-02-28' } })
  await screen.findByText('1.200')
  expect(get).toHaveBeenCalledExactlyOnceWith('/counting/printer/RH/referenceDate/2025-02-28', {
    params: undefined,
  })
})

it.each(['page', 'business404'])(
  'exibe estado vazio para nome sem registros (%s)',
  async (kind) => {
    const get = vi.spyOn(api, 'get')
    if (kind === 'page')
      get.mockResolvedValue({
        data: { ...page(), content: [], totalElements: 0, totalPages: 0, last: true },
      })
    else get.mockRejectedValue(new ApiError('Contagem não encontrada', 404, true))
    view('q=Inexistente')
    expect(await screen.findByText('Nenhum registro encontrado.')).toBeVisible()
    expect(get).toHaveBeenCalledExactlyOnceWith('/counting/printer/Inexistente', request(0))
    expect(screen.queryByTitle('Próxima página')).toBeNull()
  },
)

it.each([
  [400, 'Dados inválidos.', false, 'Nome da impressora inválido.'],
  [400, 'Confira os caracteres do nome.', true, 'Confira os caracteres do nome.'],
  [404, 'Registro não encontrado.', false, 'Consulta por nome da impressora indisponível'],
  [500, 'Erro interno do servidor.', false, 'Consulta por nome da impressora indisponível'],
  [0, 'Não foi possível conectar ao servidor.', false, 'Não foi possível conectar ao servidor.'],
] as const)(
  'preserva erro %i na pesquisa por nome (%s)',
  async (status, message, business, expected) => {
    const get = vi.spyOn(api, 'get').mockRejectedValue(new ApiError(message, status, business))
    view('q=RH')
    expect(await screen.findByRole('alert')).toHaveTextContent(expected)
    expect(screen.queryByText('Nenhum registro encontrado.')).toBeNull()
    expect(get).toHaveBeenCalledTimes(1)
  },
)

it('usa o nome ainda em digitação ao mudar a data sem consultar uma combinação intermediária', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: page() })
    .mockResolvedValue({ data: reading })
  view('')
  await screen.findByText('1 de 4')
  fireEvent.change(nameInput(), { target: { value: '  RH  ' } })
  fireEvent.change(dateInput(), { target: { value: '2026-10-15' } })
  await screen.findByText('1.200')
  expect(get).toHaveBeenCalledTimes(2)
  expect(get).toHaveBeenLastCalledWith('/counting/printer/RH/referenceDate/2026-10-15', {
    params: undefined,
  })
  expect(search().get('q')).toBe('RH')
  expect(screen.queryByTitle('Próxima página')).toBeNull()
})
