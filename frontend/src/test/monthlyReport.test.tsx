import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { Reports } from '@/pages/reports'
import { api, ApiError } from '@/services/http'
import { reportMonths } from '@/utils/dates'

const row = {
  factoryName: 'Matriz',
  sectorName: 'Financeiro',
  printerName: 'HP',
  previousReading: 12000,
  currentReading: 15450,
  consumption: 2468,
}
const initial = 'Selecione as competências para gerar o relatório.'
const empty = 'Nenhuma contagem encontrada para o período informado.'
const path = '/reports?tab=monthly&of=2024-12&until=2025-01'
function Location() {
  return <output data-testid="url">{useLocation().search}</output>
}
function view(url = path) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 120000, retry: false } },
  })
  render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={client}>
        <Reports />
        <Location />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
const charts = () => screen.getByRole('button', { name: 'Ver gráficos' })
const generate = () => screen.getByRole('button', { name: 'Gerar relatório' })
const previous = () => screen.getByLabelText('Competência anterior')
const current = () => screen.getByLabelText('Competência atual')
const search = () => new URLSearchParams(screen.getByTestId('url').textContent ?? '')

it('inicia em dezembro e janeiro na virada do ano e não busca dados ao abrir', () => {
  expect(reportMonths(new Date(2026, 0, 31))).toEqual({ of: '2025-12', until: '2026-01' })
  const get = vi.spyOn(api, 'get')
  view('/reports')
  expect(charts()).toBeDisabled()
  expect(previous()).toHaveValue(reportMonths().of)
  expect(current()).toHaveValue(reportMonths().until)
  expect(screen.getByText(initial)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Excel' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled()
  expect(get).not.toHaveBeenCalled()
})

it.each([
  ['', '2025-01'],
  ['2024-12', ''],
  ['2024-13', '2025-01'],
  ['2024-12', '2024-12'],
  ['2025-02', '2025-01'],
  ['2025-01', '9999-12'],
  ['9999-10', '9999-12'],
])('impede a busca inválida de %s a %s', (of, until) => {
  const get = vi.spyOn(api, 'get')
  view('/reports?of=' + of + '&until=' + until)
  expect(generate()).toBeDisabled()
  expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
  fireEvent.submit(generate().closest('form')!)
  expect(get).not.toHaveBeenCalled()
})

it('exibe os campos da API ordenados, com competências, zero e nulo sem recalcular', async () => {
  const rows = [
    row,
    { ...row, printerName: 'Canon', previousReading: 0, currentReading: null, consumption: 0 },
    { ...row, sectorName: 'Almoxarifado', consumption: null },
    { ...row, factoryName: 'Água' },
  ]
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: rows })
  const user = view()
  expect(previous()).toHaveValue('2024-12')
  expect(current()).toHaveValue('2025-01')
  expect(screen.queryByText(/intervalo entre os fechamentos/)).toBeNull()
  await user.click(generate())
  await screen.findByText('4 impressoras')
  expect(get).toHaveBeenCalledExactlyOnceWith('/report/month/2024-12/2025-01', {
    params: undefined,
  })
  expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
    'Fábrica',
    'Setor',
    'Impressora',
    'Leitura anterior · 12/2024',
    'Leitura atual · 01/2025',
    'Consumo',
  ])
  const values = screen
    .getAllByRole('row')
    .slice(1)
    .map((tr) =>
      within(tr)
        .getAllByRole('cell')
        .map((td) => td.textContent),
    )
  expect(values[0][0]).toBe('Água')
  expect(values[1][1]).toBe('Almoxarifado')
  expect(values[1][5]).toBe('—')
  expect(values[2]).toEqual(['Matriz', 'Financeiro', 'Canon', '0', '—', '0'])
  expect(values[3]).toEqual(['Matriz', 'Financeiro', 'HP', '12.000', '15.450', '2.468'])
  expect(rows[0]).toBe(row)
  expect(screen.queryByTitle('Próxima página')).toBeNull()
})

it('sincroniza filtros, oculta dados antigos e permite repetir a consulta e limpar', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: [row] })
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValue({ data: [{ ...row, consumption: 7 }] })
  const user = view()
  await user.click(generate())
  await screen.findByText('1 impressora')
  fireEvent.change(previous(), { target: { value: '2024-09' } })
  expect(search().get('of')).toBe('2024-09')
  expect(screen.getByText(/intervalo entre os fechamentos de 09\/2024 e 01\/2025/)).toBeVisible()
  expect(screen.queryByRole('table')).toBeNull()
  expect(get).toHaveBeenCalledTimes(1)
  await user.click(generate())
  expect(await screen.findByText(empty)).toBeVisible()
  await user.click(generate())
  expect(await screen.findByRole('cell', { name: '7' })).toBeVisible()
  expect(get).toHaveBeenCalledTimes(3)
  expect(get).toHaveBeenLastCalledWith('/report/month/2024-09/2025-01', { params: undefined })
  await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
  expect(previous()).toHaveValue(reportMonths().of)
  expect(current()).toHaveValue(reportMonths().until)
  expect(search().has('of')).toBe(false)
  expect(screen.getByText(initial)).toBeVisible()
  expect(get).toHaveBeenCalledTimes(3)
})

it('não reaproveita resultado em outra competência ou tipo de relatório', async () => {
  let finish!: () => void
  const get = vi
    .spyOn(api, 'get')
    .mockImplementationOnce(async () => {
      await new Promise<void>((resolve) => {
        finish = resolve
      })
      return { data: [row] }
    })
    .mockResolvedValue({ data: [] })
  const user = view()
  await user.click(generate())
  expect(charts()).toBeDisabled()
  expect(screen.getByLabelText('Carregando')).toBeVisible()
  expect(generate()).toBeDisabled()
  fireEvent.change(current(), { target: { value: '2025-04' } })
  finish()
  await user.click(generate())
  await screen.findByText(empty)
  expect(charts()).toBeDisabled()
  expect(screen.queryByText('2.468')).toBeNull()
  const select = screen.getByLabelText('Tipo de relatório')
  await user.selectOptions(select, 'inventory')
  expect(screen.getByText(/Prévia e arquivos indisponíveis/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Ver gráficos' })).toBeNull()
  expect(screen.queryByLabelText('Competência anterior')).toBeNull()
  await user.selectOptions(select, 'monthly')
  expect(current()).toHaveValue('2025-04')
  expect(screen.getByText(initial)).toBeVisible()
  expect(get).toHaveBeenCalledTimes(2)
})

it('mostra erro real e tenta de novo sob demanda', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockRejectedValueOnce(new ApiError('Erro interno do servidor.', 500))
    .mockResolvedValue({ data: [row] })
  const user = view()
  await user.click(generate())
  expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno do servidor.')
  expect(screen.queryByText(empty)).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await waitFor(() => expect(screen.getByText('1 impressora')).toBeVisible())
  expect(get).toHaveBeenCalledTimes(2)
})

afterEach(() => vi.unstubAllGlobals())

async function openCharts(
  rows: Array<Omit<typeof row, 'consumption'> & { consumption: number | null }>,
) {
  // Provide layout dimensions for the real Recharts SVGs in jsdom.
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(560)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: rows })
  const user = view()
  await user.click(generate())
  await waitFor(() => expect(charts()).toBeEnabled())
  await user.click(charts())
  const modal = within(await screen.findByRole('dialog', { name: 'Análise de consumo' }))
  return { modal, user, get }
}

it('abre, filtra e fecha a análise sem nova consulta ou mudanças na tabela e nas competências', async () => {
  const { modal, user, get } = await openCharts([
    row,
    { ...row, factoryName: 'Filial', consumption: 1000 },
    { ...row, sectorName: 'TI', consumption: 532 },
  ])
  expect(modal.getByText('Dezembro de 2024 a Janeiro de 2025')).toBeVisible()
  const cards = modal.getByLabelText('Indicadores')
  const totals = () => Array.from(cards.querySelectorAll('b'), (entry) => entry.textContent)
  expect(totals()).toEqual(['4.000', '3', '3', '2'])
  expect(modal.getByText('75%')).toBeVisible()
  await waitFor(() => expect(document.querySelectorAll('.recharts-surface')).toHaveLength(4))
  const factory = modal.getByRole('combobox', { name: 'Fábrica' })
  const sector = modal.getByRole('combobox', { name: 'Setor' })
  expect(within(sector).getAllByRole('option')).toHaveLength(4)
  await user.selectOptions(sector, 'Financeiro · Filial')
  expect(totals()).toEqual(['1.000', '1', '1', '1'])
  await user.selectOptions(factory, 'Matriz')
  expect(totals()).toEqual(['3.000', '2', '2', '1'])
  expect(within(sector).getAllByRole('option')).toHaveLength(3)
  await user.selectOptions(sector, 'TI')
  expect(totals()).toEqual(['532', '1', '1', '1'])
  expect(modal.getByText('100%')).toBeVisible()
  await user.click(modal.getByRole('button', { name: 'Limpar filtros' }))
  expect(totals()).toEqual(['4.000', '3', '3', '2'])
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(charts()).toHaveFocus())
  expect(screen.getAllByRole('row')).toHaveLength(4)
  expect(previous()).toHaveValue('2024-12')
  expect(current()).toHaveValue('2025-01')
  await user.click(charts())
  await user.click(screen.getByTitle('Fechar'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(get).toHaveBeenCalledTimes(1)
}, 15000)

it('expande os rankings de setores e impressoras de forma independente', async () => {
  const { modal, user, get } = await openCharts(
    Array.from({ length: 12 }, (_, i) => ({
      ...row,
      sectorName: 'Setor ' + i,
      printerName: 'Impressora ' + i,
      consumption: i,
    })),
  )
  const sectors = within(modal.getByLabelText('Consumo por setor'))
  const printers = within(modal.getByLabelText('Consumo por impressora'))
  await user.click(sectors.getByText('Ver dados em tabela'))
  await user.click(printers.getByText('Ver dados em tabela'))
  expect(printers.getAllByRole('row')).toHaveLength(11)
  expect(printers.getAllByRole('row')[1]).toHaveTextContent('Impressora 11')
  await user.click(sectors.getByRole('button', { name: 'Ver todos' }))
  expect(sectors.getAllByRole('row')).toHaveLength(13)
  expect(printers.getAllByRole('row')).toHaveLength(11)
  await user.click(printers.getByRole('button', { name: 'Ver todas' }))
  expect(printers.getAllByRole('row')).toHaveLength(13)
  await user.click(printers.getByRole('button', { name: 'Mostrar 10' }))
  expect(printers.getAllByRole('row')).toHaveLength(11)
  expect(get).toHaveBeenCalledTimes(1)
}, 10000)

it('sinaliza inconsistências e não exibe percentuais enganosos', async () => {
  const { modal } = await openCharts([
    row,
    { ...row, consumption: null },
    { ...row, consumption: -20 },
  ])
  expect(modal.getByRole('alert')).toHaveTextContent('consumos ausentes')
  expect(modal.getByRole('alert')).toHaveTextContent('consumos negativos')
  expect(modal.queryByText(/%/)).toBeNull()
})

it('exibe zero sem desenhar uma participação inexistente', async () => {
  const { modal } = await openCharts([{ ...row, consumption: 0 }])
  expect(modal.getByText(/consumo total igual a zero/i)).toBeVisible()
  expect(modal.queryByText(/%/)).toBeNull()
  expect(modal.getByLabelText('Indicadores')).toHaveTextContent('Total de impressões0')
})
