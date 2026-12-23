import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Occurrences from '@/pages/occurrences'
import { api, ApiError } from '@/services/http'
import { occurrenceSchema } from '@/schemas/forms'
import { occurrenceService } from '@/services/occurrenceService'
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { toast } from 'sonner'

const item = {
  id: 7,
  printerName: 'TI',
  occurrenceType: 'PAPER_JAM',
  occurrenceStatus: 'OPEN',
  observation: null,
}
const page = { content: [item], size: 10, number: 0, totalElements: 11, totalPages: 2, last: false }
const params = { page: 0, size: 10, sort: 'id,desc' }
const adapter = api.defaults.adapter
afterEach(() => {
  api.defaults.adapter = adapter
})
function view(path = '/occurrences') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 120000 } },
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={client}>
        <Occurrences />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
it('envia filtros exclusivos para o servidor, pagina e limpa sem paginar a lista por data', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockImplementation(async (url) => ({ data: url.includes('createdAt') ? [item] : page }))
  const user = view('/occurrences?q=TI%20%23&page=2')
  await screen.findByText('Atolamento de papel')
  expect(get).toHaveBeenCalledWith('/occurrence/printer/TI%20%23', {
    params: { ...params, page: 1 },
  })
  const mode = screen.getByLabelText('Pesquisar por')
  await user.selectOptions(mode, 'type')
  await user.selectOptions(screen.getByLabelText('Tipo de ocorrência'), 'PAPER_JAM')
  expect(get).toHaveBeenLastCalledWith('/occurrence/occurrenceType/PAPER_JAM', { params })
  await user.click(await screen.findByTitle('Próxima página'))
  expect(get).toHaveBeenLastCalledWith('/occurrence/occurrenceType/PAPER_JAM', {
    params: { ...params, page: 1 },
  })
  await user.selectOptions(mode, 'status')
  await user.selectOptions(screen.getByLabelText('Status'), 'RESOLVED')
  expect(get).toHaveBeenLastCalledWith('/occurrence/occurrenceStatus/RESOLVED', { params })
  await user.selectOptions(mode, 'date')
  fireEvent.change(screen.getByLabelText('Data de criação'), { target: { value: '2026-12-01' } })
  await waitFor(() => expect(screen.queryByTitle('Próxima página')).toBeNull())
  expect(get).toHaveBeenLastCalledWith('/occurrence/createdAt/2026-12-01', { params: undefined })
  await user.click(screen.getByText('Limpar filtros'))
  expect(await screen.findByTitle('Próxima página')).toBeEnabled()
  expect(screen.getByLabelText('Nome da impressora')).toHaveValue('')
})
it('distingue data sem ocorrências de rota ausente', async () => {
  api.defaults.adapter = async (config) => {
    const data = config.url?.endsWith('01')
      ? { httpStatus: 'NOT_FOUND', message: 'Ocorrência não econtrada' }
      : { status: 404, error: 'Not Found' }
    throw new AxiosError(
      'error',
      '',
      config,
      {},
      { data, status: 404, statusText: '', headers: new AxiosHeaders(), config },
    )
  }
  await expect(occurrenceService.byDate('2026-12-01')).resolves.toEqual([])
  await expect(occurrenceService.byDate('2026-12-02')).rejects.toMatchObject({ status: 404 })
})
it('exibe carregamento e diferencia erro de consulta vazia', async () => {
  vi.spyOn(api, 'get')
    .mockRejectedValueOnce(new ApiError('Erro interno', 500))
    .mockResolvedValue({ data: { ...page, content: [], totalPages: 0 } })
  const user = view('/occurrences?by=type&type=OTHER')
  expect(screen.getByLabelText('Carregando')).toBeVisible()
  expect(await screen.findByRole('alert')).toHaveTextContent(/servidor/)
  await user.click(screen.getByText('Atualizar'))
  expect(await screen.findByText('Nenhuma ocorrência para os filtros selecionados.')).toBeVisible()
})
it('valida os campos aceitos pelo DTO, incluindo observação opcional de até 250 caracteres', () => {
  const input = { printerId: 1, occurrenceType: 'OTHER' }
  expect(occurrenceSchema.parse({ ...input, occurrenceStatus: 'OPEN' })).toEqual(input)
  expect(occurrenceSchema.safeParse({ ...input, observation: 'a'.repeat(250) }).success).toBe(true)
  for (const invalid of [
    { printerId: 0 },
    { occurrenceType: 'INVALID' },
    { observation: 'a'.repeat(251) },
  ])
    expect(occurrenceSchema.safeParse({ ...input, ...invalid }).success).toBe(false)
})
it('busca impressora pelo nome, valida os campos e recarrega a listagem após criar', async () => {
  const printer = { id: 42, name: 'Operação', ip: '10.0.0.42' }
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data:
      url === '/printer'
        ? { content: [printer] }
        : url.startsWith('/printer/name/')
          ? [{ ...printer, id: 51, name: 'Oficina' }]
          : page,
  }))
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValue({ data: { ...item, observation: 'Detalhes' } })
  const user = view()
  await user.click(screen.getByText('Nova ocorrência'))
  await screen.findByText(/Operação/)
  await user.click(screen.getByText('Salvar'))
  expect(await screen.findByText('Selecione o tipo de ocorrência.')).toBeVisible()
  expect(post).not.toHaveBeenCalled()
  await user.type(screen.getByLabelText('Pesquisar impressora'), 'Oficina')
  await screen.findByText(/Oficina/)
  expect(get).toHaveBeenCalledWith('/printer/name/Oficina')
  await user.selectOptions(screen.getByLabelText('Impressora'), '51')
  await user.selectOptions(screen.getByLabelText('Tipo de ocorrência'), 'OTHER')
  await user.type(screen.getByLabelText(/Observação/), 'Detalhes')
  await user.click(screen.getByText('Salvar'))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(post).toHaveBeenCalledExactlyOnceWith('/occurrence', {
    printerId: 51,
    occurrenceType: 'OTHER',
    observation: 'Detalhes',
  })
  expect(get.mock.calls.filter(([url]) => url === '/occurrence')).toHaveLength(2)
})
it('confirma cancelamento e remove a ação depois da atualização do cache', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: page })
    .mockResolvedValue({ data: { ...page, content: [{ ...item, occurrenceStatus: 'CANCELED' }] } })
  const cancel = vi.spyOn(api, 'delete').mockResolvedValue({ status: 204 })
  const user = view()
  await user.click(await screen.findByTitle('Ações da ocorrência 7'))
  await user.click(await screen.findByRole('menuitem', { name: 'Cancelar ocorrência' }))
  const dialog = await screen.findByRole('alertdialog')
  expect(cancel).not.toHaveBeenCalled()
  await user.click(within(dialog).getByRole('button', { name: 'Cancelar ocorrência' }))
  expect(await screen.findByText('Cancelada')).toBeVisible()
  expect(cancel).toHaveBeenCalledExactlyOnceWith('/occurrence/7/cancelled')
  expect(get).toHaveBeenCalledTimes(2)
  expect(screen.queryByTitle('Ações da ocorrência 7')).toBeNull()
})

it('resolve pelo PATCH sem corpo e retorna o DTO atualizado', async () => {
  const resolved = { ...item, occurrenceStatus: 'RESOLVED' }
  const send = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    data: resolved,
  }))
  api.defaults.adapter = send
  await expect(occurrenceService.updateStatus(7)).resolves.toEqual(resolved)
  expect(send).toHaveBeenCalledTimes(1)
  const [request] = send.mock.calls[0]
  expect(request).toMatchObject({ method: 'patch', url: '/occurrence/7/resolved' })
  expect(request.data).toBeUndefined()
})

async function openResolution(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByTitle('Ações da ocorrência 7'))
  await user.click(await screen.findByRole('menuitem', { name: 'Marcar como resolvida' }))
  return screen.findByRole('alertdialog', { name: 'Resolver ocorrência' })
}

it('confirma uma única vez e atualiza a página filtrada de abertas pelo servidor', async () => {
  const filtered = { ...page, number: 1, size: 20, totalElements: 21, last: true }
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: filtered })
    .mockResolvedValue({ data: { ...filtered, content: [], totalElements: 20, totalPages: 1 } })
  const success = vi.spyOn(toast, 'success')
  let finish!: () => void
  const patch = vi.spyOn(api, 'patch').mockImplementation(async () => {
    await new Promise<void>((resolve) => {
      finish = resolve
    })
    return { data: { ...item, occurrenceStatus: 'RESOLVED' } }
  })
  const user = view('/occurrences?by=status&status=OPEN&page=2&size=20')
  const dialog = await openResolution(user)
  expect(dialog).toHaveTextContent(
    'Tem certeza de que deseja marcar esta ocorrência como resolvida?',
  )
  expect(patch).not.toHaveBeenCalled()
  const confirm = within(dialog).getByRole('button', { name: 'Confirmar resolução' })
  await user.click(confirm)
  await waitFor(() => expect(confirm).toBeDisabled())
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeDisabled()
  await user.click(confirm)
  expect(patch).toHaveBeenCalledExactlyOnceWith('/occurrence/7/resolved')
  finish()
  expect(await screen.findByText('Nenhuma ocorrência para os filtros selecionados.')).toBeVisible()
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(success).toHaveBeenCalledWith('Ocorrência resolvida com sucesso.')
  expect(screen.getByLabelText('Status')).toHaveValue('OPEN')
  expect(get).toHaveBeenCalledTimes(2)
  expect(get).toHaveBeenLastCalledWith('/occurrence/occurrenceStatus/OPEN', {
    params: { ...params, page: 1, size: 20 },
  })
})

it('permite desistir e não oferece resolução para ocorrências resolvidas ou canceladas', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      ...page,
      content: [
        item,
        { ...item, id: 8, occurrenceStatus: 'RESOLVED' },
        { ...item, id: 9, occurrenceStatus: 'CANCELED' },
      ],
    },
  })
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} })
  const user = view()
  const dialog = await openResolution(user)
  await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
  expect(patch).not.toHaveBeenCalled()
  expect(screen.getByText('Aberta')).toHaveClass('open-issue')
  expect(screen.getByText('Resolvida')).toHaveClass('success')
  expect(screen.getByText('Cancelada')).toHaveClass('canceled-issue')
  expect(screen.queryByTitle('Ações da ocorrência 9')).toBeNull()
  await user.click(screen.getByTitle('Ações da ocorrência 8'))
  expect(await screen.findByRole('menuitem', { name: 'Cancelar ocorrência' })).toBeVisible()
  expect(screen.queryByRole('menuitem', { name: 'Marcar como resolvida' })).toBeNull()
})

it.each([
  [400, 'Dados inválidos.'],
  [404, 'Ocorrência não encontrada.'],
] as const)(
  'exibe o erro %i ao resolver, preserva a lista e libera a confirmação',
  async (status, message) => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: page })
    const patch = vi.spyOn(api, 'patch').mockRejectedValue(new ApiError(message, status))
    const error = vi.spyOn(toast, 'error')
    const user = view()
    const dialog = await openResolution(user)
    const confirm = within(dialog).getByRole('button', { name: 'Confirmar resolução' })
    await user.click(confirm)
    await waitFor(() => expect(error).toHaveBeenCalledWith(message))
    expect(confirm).toBeEnabled()
    expect(get).toHaveBeenCalledTimes(1)
    expect(patch).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Aberta')).toBeInTheDocument()
  },
)
