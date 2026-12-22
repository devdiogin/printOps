import { it, expect, vi } from 'vitest'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DataTable, Collect, Result } from '@/components/common'
import { PrinterForm, FactoryForm } from '@/components/forms'
import { countingService } from '@/services/countingService'
import { factoryService } from '@/services/factoryService'
import { sectorService } from '@/services/sectorService'
import { api, ApiError } from '@/services/http'
import { Factories, Printers, Sectors } from '@/pages/catalog'
import { printerService } from '@/services/printerService'
function view(element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <MemoryRouter>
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
