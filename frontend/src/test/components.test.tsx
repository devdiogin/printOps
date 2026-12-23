import { it, expect, vi } from 'vitest'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { DataTable, Collect, Result } from '@/components/common'
import { PrinterForm, FactoryForm } from '@/components/forms'
import { countingService } from '@/services/countingService'
import { factoryService } from '@/services/factoryService'
import { sectorService } from '@/services/sectorService'
import { api, ApiError } from '@/services/http'
import { Factories, Printers, Sectors } from '@/pages/catalog'
import { printerService } from '@/services/printerService'
import type { Pageable } from '@/types/api'
function view(element: React.ReactNode, path = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 120000 } },
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={client}>{element}</QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
it('confirma coleta, bloqueia duplicação e não repete ao expirar', async () => {
  let reject!: () => void
  const collect = vi.spyOn(countingService, 'collect').mockImplementation(
    () =>
      new Promise((_, fail) => {
        reject = () => fail(new ApiError('Tempo excedido.', 408))
      }),
  )
  const user = view(<Collect />)
  await user.click(screen.getByText('Executar coleta'))
  expect(collect).not.toHaveBeenCalled()
  expect(screen.getByText(/leituras existentes/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Executar coleta' }))
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Executar coleta' })).toBeDisabled(),
  )
  reject()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Executar coleta' })).toBeEnabled())
  expect(collect).toHaveBeenCalledTimes(1)
})
it('apresenta toda lista simples, sem paginação local', () => {
  view(<DataTable headers={['Nome']} rows={Array.from({ length: 11 }, (_, i) => ['Item ' + i])} />)
  expect(screen.getByText('Item 10')).toBeInTheDocument()
  expect(screen.queryByTitle('Próxima página')).toBeNull()
})
it('distingue vazio e falha', () => {
  view(
    <>
      <DataTable headers={['Nome']} rows={[]} />
      <Result query={{ error: new ApiError('Falha de rede', 0) }}>{() => null}</Result>
    </>,
  )
  expect(screen.getByText('Nenhum registro encontrado.')).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('Falha de rede')
})
it('valida e salva fábrica com nome normalizado', async () => {
  const save = vi
    .spyOn(factoryService, 'save')
    .mockResolvedValue({ name: 'Sul', active: true, id: 1, sectors: [] })
  const user = view(<FactoryForm close={vi.fn()} />)
  await user.click(screen.getByText('Salvar'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Campo obrigatório.')
  await user.type(screen.getByLabelText('Nome da fábrica'), ' Sul ')
  await user.click(screen.getByText('Salvar'))
  await waitFor(() => expect(save).toHaveBeenCalledWith({ name: 'Sul' }, undefined))
})
const printer = {
  id: 1,
  name: 'P',
  ip: '10.0.0.1',
  active: true,
  mac: '11:22:33:44:55:66',
  serialNumber: '123',
  sectorName: 'TI',
  countings: [],
  manufacturer: 'HP',
} as const
const page = {
  content: [{ ...printer, countings: [] }],
  size: 10,
  number: 0,
  totalPages: 3,
  totalElements: 23,
  last: false,
}
function CurrentSearch() {
  return <output data-testid="search">{useLocation().search}</output>
}
const searchParams = () => new URLSearchParams(screen.getByTestId('search').textContent ?? '')

it.each([
  { Screen: Sectors, path: '/sector', labels: ['Todos', 'Ativos', 'Inativos'] },
  { Screen: Printers, path: '/printer', labels: ['Todas', 'Ativas', 'Inativas'] },
])(
  '$path usa o status e a página da URL, separa o cache e limpa os filtros',
  async ({ Screen, path, labels }) => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url, config) => {
      const { page: index, size } = config?.params as Pageable
      if (url.endsWith('/inative')) {
        return { data: { ...page, content: [], size, totalElements: 0, totalPages: 0, last: true } }
      }
      return { data: { ...page, size, number: index, last: index === 2, totalElements: 43 } }
    })
    const user = view(
      <>
        <Screen />
        <CurrentSearch />
      </>,
      path + 's?by=status&status=active&page=2&size=20',
    )
    await screen.findByText('2 de 3')
    const mode = screen.getByLabelText('Pesquisar por')
    const status = screen.getByRole('combobox', { name: 'Status' })
    expect(mode).toHaveValue('status')
    expect(status).toHaveValue('active')
    expect(
      within(status)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(labels)
    const request = (page: number, size = 20) => ({ params: { page, size, sort: 'id,asc' } })
    expect(get).toHaveBeenLastCalledWith(path + '/active', request(1))
    await user.click(screen.getByTitle('Próxima página'))
    await screen.findByText('3 de 3')
    expect(get).toHaveBeenLastCalledWith(path + '/active', request(2))
    expect(searchParams().get('status')).toBe('active')
    expect(searchParams().get('page')).toBe('3')
    await user.selectOptions(status, 'inative')
    await screen.findByText('Nenhum resultado para os filtros.')
    expect(get).toHaveBeenLastCalledWith(path + '/inative', request(0))
    expect(searchParams().get('status')).toBe('inative')
    expect(searchParams().has('page')).toBe(false)
    await user.selectOptions(status, 'active')
    await screen.findByText('1 de 3')
    expect(get).toHaveBeenLastCalledWith(path + '/active', request(0))
    await user.selectOptions(status, '')
    await screen.findByText('1 de 3')
    expect(get).toHaveBeenLastCalledWith(path, request(0))
    expect(searchParams().has('status')).toBe(false)
    await user.selectOptions(status, 'inative')
    expect(await screen.findByText('Nenhum resultado para os filtros.')).toBeVisible()
    expect(get).toHaveBeenCalledTimes(5)
    await user.click(screen.getByText('Limpar filtros'))
    await screen.findByText('1 de 3')
    expect(mode).toHaveValue('name')
    expect(searchParams().toString()).toBe('')
    expect(get).toHaveBeenLastCalledWith(path, request(0, 10))
  },
)
it.each([
  { Screen: Sectors, path: '/sector' },
  { Screen: Printers, path: '/printer' },
])(
  '$path alterna entre pesquisas por nome e status sem reaproveitar parâmetros',
  async ({ Screen, path }) => {
    const get = vi
      .spyOn(api, 'get')
      .mockImplementation(async (url) => ({ data: url.includes('/name/') ? [] : page }))
    const user = view(
      <>
        <Screen />
        <CurrentSearch />
      </>,
      path + 's?q=TI',
    )
    await screen.findByText('Nenhum resultado para os filtros.')
    expect(get).toHaveBeenCalledWith(path + '/name/TI')
    const mode = screen.getByLabelText('Pesquisar por')
    await user.selectOptions(mode, 'status')
    expect(searchParams().has('q')).toBe(false)
    await user.selectOptions(screen.getByLabelText('Status'), 'active')
    expect(searchParams().get('by')).toBe('status')
    expect(searchParams().get('status')).toBe('active')
    await user.selectOptions(mode, 'name')
    expect(searchParams().has('status')).toBe(false)
    expect(screen.getByRole('textbox')).toHaveValue('')
  },
)
it('solicita uma página por navegação e exibe total do Spring', async () => {
  const request = vi
    .spyOn(printerService, 'page')
    .mockResolvedValueOnce(page)
    .mockResolvedValueOnce({ ...page, number: 1, content: [] })
  const user = view(<Printers />)
  await screen.findByText('23 registros')
  expect(request).toHaveBeenCalledTimes(1)
  expect(request).toHaveBeenCalledWith({ page: 0, size: 10, sort: 'id,asc' })
  await user.click(screen.getByTitle('Próxima página'))
  await screen.findByText('2 de 3')
  expect(request).toHaveBeenLastCalledWith({ page: 1, size: 10, sort: 'id,asc' })
  expect(request).toHaveBeenCalledTimes(2)
})
it('remove o fabricante ao mudar para status e preserva a busca por fabricante', async () => {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: page })
  const user = view(
    <>
      <Printers />
      <CurrentSearch />
    </>,
    '/printers?by=brand&brand=HP',
  )
  await screen.findByText('23 registros')
  expect(get).toHaveBeenCalledWith('/printer/manufacturer/HP', {
    params: { page: 0, size: 10, sort: 'id,asc' },
  })
  await user.selectOptions(screen.getByLabelText('Pesquisar por'), 'status')
  expect(searchParams().has('brand')).toBe(false)
  expect(screen.getByLabelText('Status')).toHaveValue('')
  await user.selectOptions(screen.getByLabelText('Status'), 'inative')
  await user.selectOptions(screen.getByLabelText('Pesquisar por'), 'brand')
  expect(screen.getByLabelText('Fabricante')).toHaveValue('')
  expect(searchParams().has('status')).toBe(false)
})
it('delega a pesquisa de IP à API', async () => {
  vi.spyOn(printerService, 'page').mockResolvedValue({ ...page, content: [] })
  const search = vi.spyOn(printerService, 'byIp').mockResolvedValue(page.content)
  const user = view(<Printers />)
  await user.selectOptions(screen.getByLabelText('Pesquisar por'), 'ip')
  await user.type(screen.getByRole('textbox'), '10.0.0.1')
  await screen.findByText('P', {}, { timeout: 3000 })
  expect(search).toHaveBeenCalledWith('10.0.0.1')
  expect(screen.queryByTitle('Próxima página')).toBeNull()
})
it('mascara e exige comunidade na edição e bloqueia setor', async () => {
  const summary = { id: 1, name: 'TI', active: true }
  const sector = { ...summary, factoryName: 'F', printers: [{ ...printer, sector: summary }] }
  vi.spyOn(sectorService, 'byName').mockResolvedValue([{ ...sector, id: 2, printers: [] }, sector])
  const save = vi.spyOn(printerService, 'save').mockRejectedValue(new ApiError('Conflito', 409))
  const user = view(
    <PrinterForm
      record={{
        id: 1,
        name: 'P',
        ip: '10.0.0.1',
        mac: '11:22:33:44:55:66',
        serialNumber: '123',
        manufacturer: 'HP',
        sectorName: 'TI',
        countings: [],
        active: true,
      }}
      close={vi.fn()}
    />,
  )
  expect(await screen.findByRole('combobox', { name: /Setor/ })).toBeDisabled()
  const input = screen.getByLabelText(/Comunidade SNMP/)
  expect(input).toHaveAttribute('type', 'password')
  expect(input).toHaveValue('')
  await user.click(screen.getByText('Salvar'))
  expect(save).not.toHaveBeenCalled()
  await user.type(input, 'teste')
  await user.click(screen.getByText('Salvar'))
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ sectorId: 1, snmpCommunity: 'teste' }),
      1,
    ),
  )
})

it.each(['Fábricas', 'Setores'])(
  '%s abre os vínculos do badge sem novas consultas',
  async (title) => {
    const factories = title === 'Fábricas'
    const field = factories ? 'sectors' : 'printers'
    const action = factories ? 'Ver setores' : 'Ver impressoras'
    const row = { id: 1, name: 'Sul', active: true, factoryName: 'Matriz' }
    const content = [
      {
        ...row,
        [field]: [
          { id: 5, name: 'A', active: true },
          { id: 6, name: 'B', active: false },
        ],
      },
      { ...row, id: 2, name: 'Norte', active: false, [field]: [] },
      { ...row, id: 3, name: 'Leste', [field]: null },
      { ...row, id: 4, name: 'Oeste' },
    ]
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: factories ? content : { ...page, content, totalElements: 4, totalPages: 1, last: true },
    })
    const user = view(factories ? <Factories /> : <Sectors />)
    const badge = await screen.findByRole('button', { name: action + ' de Sul (2)' })
    expect(badge).toHaveTextContent('2')
    expect(screen.getAllByText('—')).toHaveLength(2)
    await user.click(badge)
    const modal = within(screen.getByRole('dialog', { name: 'Sul' }))
    expect(modal.getByText('A')).toBeVisible()
    expect(modal.getByText('B')).toBeVisible()
    await user.keyboard('{Escape}')
    const zero = screen.getByRole('button', { name: action + ' de Norte (0)' })
    expect(zero).toHaveTextContent('0')
    await user.click(zero)
    expect(screen.getByRole('dialog')).toHaveTextContent('Nenhum registro encontrado.')
    await user.keyboard('{Escape}')
    expect(get).toHaveBeenCalledTimes(1)
    for (const [name, status] of [
      ['Sul', 'Desativar'],
      ['Norte', 'Ativar'],
    ]) {
      await user.click(screen.getByTitle('Ações de ' + name))
      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
        'Editar',
        status,
      ])
      await user.keyboard('{Escape}')
    }
  },
)

it('normaliza fabricante da URL, mantém a paginação e diferencia falha de página vazia', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: page })
    .mockResolvedValueOnce({ data: { ...page, number: 1 } })
    .mockResolvedValueOnce({ data: { ...page, content: [], totalPages: 0 } })
    .mockRejectedValueOnce(new ApiError('Erro interno', 500))
  const user = view(
    <>
      <Printers />
      <CurrentSearch />
    </>,
    '/printers?by=brand&brand=hp',
  )
  await user.click(await screen.findByTitle('Próxima página'))
  await screen.findByText('2 de 3')
  expect(get).toHaveBeenLastCalledWith('/printer/manufacturer/HP', {
    params: { page: 1, size: 10, sort: 'id,asc' },
  })
  await user.selectOptions(screen.getByLabelText('Fabricante'), 'RICOH')
  await screen.findByText('Nenhum resultado para os filtros.')
  expect(searchParams().has('page')).toBe(false)
  expect(get).toHaveBeenLastCalledWith('/printer/manufacturer/RICOH', {
    params: { page: 0, size: 10, sort: 'id,asc' },
  })
  await user.selectOptions(screen.getByLabelText('Fabricante'), 'CANON')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'O servidor não conseguiu consultar o fabricante',
  )
  expect(screen.queryByText('Nenhum resultado para os filtros.')).toBeNull()
})
it('não envia fabricante desconhecido da URL para a API', async () => {
  const get = vi.spyOn(api, 'get')
  view(<Printers />, '/printers?by=brand&brand=unknown')
  expect(await screen.findByRole('alert')).toHaveTextContent('Fabricante inválido')
  expect(get).not.toHaveBeenCalled()
})

const factoryName = 'Água & Aço + #2'
const factoryPath = '/sector/factory/%C3%81gua%20%26%20A%C3%A7o%20%2B%20%232'
const factories = [
  { id: 1, name: 'Sul', active: true },
  { id: 2, name: factoryName, active: true },
]
function viewSectors(path: string) {
  return view(
    <>
      <Sectors />
      <CurrentSearch />
    </>,
    path,
  )
}

it('carrega fábricas sob demanda em ordem alfabética e reutiliza a página de todos os setores', async () => {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data:
      url === '/factory'
        ? factories
        : url === factoryPath
          ? { ...page, content: [], totalPages: 0 }
          : page,
  }))
  const user = viewSectors('/sectors')
  await screen.findByText('1 de 3')
  const mode = screen.getByLabelText('Pesquisar por')
  expect(
    within(mode)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Nome', 'Fábrica', 'Status'])
  expect(get).toHaveBeenCalledExactlyOnceWith('/sector', {
    params: { page: 0, size: 10, sort: 'id,asc' },
  })
  await user.selectOptions(mode, 'factory')
  await screen.findByRole('option', { name: factoryName })
  const select = screen.getByLabelText('Fábrica')
  expect(
    within(select)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Todas as fábricas', factoryName, 'Sul'])
  expect(select).toHaveValue('')
  expect(factories[0].name).toBe('Sul')
  await user.selectOptions(select, factoryName)
  expect(await screen.findByText('Nenhum resultado para os filtros.')).toBeVisible()
  expect(get).toHaveBeenLastCalledWith(factoryPath, {
    params: { page: 0, size: 10, sort: 'id,asc' },
  })
  expect(searchParams().get('factory')).toBe(factoryName)
  await user.selectOptions(select, '')
  await screen.findByText('1 de 3')
  expect(searchParams().has('factory')).toBe(false)
  expect(get.mock.calls.map(([url]) => url)).toEqual(['/sector', '/factory', factoryPath])
  await user.selectOptions(select, 'Sul')
  await user.click(screen.getByText('Limpar filtros'))
  expect(searchParams().toString()).toBe('')
  expect(mode).toHaveValue('name')
})

it('restaura a fábrica da URL, pagina no servidor e remove a seleção ao trocar de modo', async () => {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url, config) => {
    if (url === '/factory') return { data: factories }
    const { page: index, size } = config?.params as Pageable
    return {
      data: {
        ...page,
        number: index,
        size,
        content: [
          {
            id: 1,
            name: 'Expedição',
            active: true,
            factoryName: url === factoryPath ? factoryName : 'Sul',
          },
        ],
      },
    }
  })
  const user = viewSectors(
    '/sectors?by=factory&factory=' + encodeURIComponent(factoryName) + '&page=2&size=20',
  )
  await screen.findByText('2 de 3')
  const select = screen.getByLabelText('Fábrica')
  expect(select).toHaveValue(factoryName)
  expect(get).toHaveBeenCalledWith(factoryPath, { params: { page: 1, size: 20, sort: 'id,asc' } })
  await user.click(screen.getByTitle('Próxima página'))
  await screen.findByText('3 de 3')
  expect(get).toHaveBeenLastCalledWith(factoryPath, {
    params: { page: 2, size: 20, sort: 'id,asc' },
  })
  expect(searchParams().get('factory')).toBe(factoryName)
  await user.selectOptions(select, 'Sul')
  await screen.findByText('1 de 3')
  expect(searchParams().has('page')).toBe(false)
  expect(get).toHaveBeenLastCalledWith('/sector/factory/Sul', {
    params: { page: 0, size: 20, sort: 'id,asc' },
  })
  await user.selectOptions(select, factoryName)
  await screen.findByRole('cell', { name: factoryName })
  expect(get).toHaveBeenLastCalledWith(factoryPath, {
    params: { page: 0, size: 20, sort: 'id,asc' },
  })
  const mode = screen.getByLabelText('Pesquisar por')
  await user.selectOptions(mode, 'status')
  expect(searchParams().has('factory')).toBe(false)
  await user.selectOptions(screen.getByLabelText('Status'), 'active')
  await user.selectOptions(mode, 'factory')
  expect(searchParams().has('status')).toBe(false)
  expect(screen.getByLabelText('Fábrica')).toHaveValue('')
  expect(get.mock.calls.filter(([url]) => url === '/factory')).toHaveLength(1)
})

it('mostra carregamento, falha e nova tentativa sem repetir a consulta de setores', async () => {
  let fail!: (error: Error) => void
  const all = vi
    .spyOn(factoryService, 'all')
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = reject
        }),
    )
    .mockResolvedValue(factories)
  const sectors = vi.spyOn(sectorService, 'page').mockResolvedValue({ ...page, content: [] })
  const user = viewSectors('/sectors?by=factory')
  expect(screen.getByLabelText('Fábrica')).toBeDisabled()
  expect(screen.getByText('Carregando fábricas…')).toBeInTheDocument()
  fail(new ApiError('Erro interno', 500))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível carregar as fábricas.',
  )
  await user.click(screen.getByText('Tentar novamente'))
  await screen.findByRole('option', { name: 'Sul' })
  expect(screen.getByLabelText('Fábrica')).toBeEnabled()
  expect(all).toHaveBeenCalledTimes(2)
  expect(sectors).toHaveBeenCalledTimes(1)
})

it('restaura e pagina Impressoras por fábrica, limpa a seleção e preserva o filtro por fabricante', async () => {
  const path = '/printer/factory/%C3%81gua%20%26%20A%C3%A7o%20%2B%20%232'
  const get = vi.spyOn(api, 'get').mockImplementation(async (url, config) => {
    if (url === '/factory') return { data: factories }
    const { page: index, size } = config?.params as Pageable
    return { data: { ...page, number: index, size } }
  })
  const user = view(
    <>
      <Printers />
      <CurrentSearch />
    </>,
    '/printers?by=factory&factory=' + encodeURIComponent(factoryName) + '&size=20&page=2',
  )
  await screen.findByText('2 de 3')
  const mode = screen.getByLabelText('Pesquisar por')
  const select = screen.getByLabelText('Fábrica')
  expect(mode).toHaveValue('factory')
  expect(select).toHaveValue(factoryName)
  const request = (page: number) => ({ params: { page, size: 20, sort: 'id,asc' } })
  expect(get).toHaveBeenCalledWith(path, request(1))
  await user.click(screen.getByTitle('Próxima página'))
  await screen.findByText('3 de 3')
  expect(get).toHaveBeenLastCalledWith(path, request(2))
  expect(searchParams().get('factory')).toBe(factoryName)
  await user.selectOptions(select, 'Sul')
  await screen.findByText('1 de 3')
  expect(get).toHaveBeenLastCalledWith('/printer/factory/Sul', request(0))
  expect(searchParams().has('page')).toBe(false)
  await user.selectOptions(select, '')
  expect(get).toHaveBeenLastCalledWith('/printer', request(0))
  expect(searchParams().has('factory')).toBe(false)
  await user.selectOptions(select, 'Sul')
  await user.selectOptions(mode, 'brand')
  expect(searchParams().has('factory')).toBe(false)
  await user.selectOptions(screen.getByLabelText('Fabricante'), 'HP')
  expect(get).toHaveBeenLastCalledWith('/printer/manufacturer/HP', request(0))
  await user.selectOptions(mode, 'factory')
  expect(searchParams().has('brand')).toBe(false)
  expect(screen.getByLabelText('Fábrica')).toHaveValue('')
  expect(get.mock.calls.filter(([url]) => url === '/factory')).toHaveLength(1)
  await user.click(screen.getByText('Limpar filtros'))
  expect(searchParams().toString()).toBe('')
  expect(mode).toHaveValue('name')
})

it.each([404, 500])(
  'diferencia HTTP %i da consulta por fábrica de uma página sem resultados',
  async (status) => {
    vi.spyOn(factoryService, 'all').mockResolvedValue(factories)
    vi.spyOn(sectorService, 'byFactory').mockRejectedValue(new ApiError('Falha', status))
    viewSectors('/sectors?by=factory&factory=Sul')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Consulta de setores por fábrica indisponível',
    )
    expect(screen.queryByText('Nenhum resultado para os filtros.')).toBeNull()
  },
)
