import { it, expect, vi } from 'vitest'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DataTable, Collect, Result } from '@/components/common'
import { PrinterForm, FactoryForm } from '@/components/forms'
import { countingService } from '@/services/countingService'
import { factoryService } from '@/services/factoryService'
import { sectorService } from '@/services/sectorService'
import { ApiError } from '@/services/http'
import { Factories, Printers } from '@/pages/catalog'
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

it('mostra a relação recebida sem calcular o total de setores', async () => {
  vi.spyOn(factoryService, 'all').mockResolvedValue([
    { id: 4, name: 'Sul', active: true, sectors: [{ id: 2, name: 'Expedição', active: true }] },
  ])
  const user = view(<Factories />)
  expect(await screen.findByText('Indisponível')).toBeVisible()
  await user.click(screen.getByTitle('Ações de Sul'))
  await user.click(await screen.findByText('Ver setores'))
  expect(await screen.findByText('Expedição')).toBeVisible()
})
