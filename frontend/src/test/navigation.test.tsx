import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '@/App'
import { countingService } from '@/services/countingService'
import { occurrenceService } from '@/services/occurrenceService'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal('scrollTo', vi.fn())
  vi.spyOn(occurrenceService, 'page').mockResolvedValue({
    content: [],
    number: 0,
    size: 10,
    totalPages: 0,
    totalElements: 0,
    last: true,
  })
})
afterEach(() => vi.unstubAllGlobals())

function openApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={new QueryClient()}>
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

async function expectOccurrences() {
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Ocorrências' }, { timeout: 15000 }),
  ).toBeVisible()
  expect(within(screen.getByRole('banner')).getByText('Ocorrências')).toBeVisible()
  expect(document.title).toBe('Ocorrências · PrintOps')
  expect(screen.getByRole('link', { name: 'Ocorrências' })).toHaveAttribute('aria-current', 'page')
  expect(screen.queryByText('Página não encontrada')).toBeNull()
}

it(
  'navega pela sidebar até Ocorrências e preserva o fallback de páginas inexistentes',
  { timeout: 25000 },
  async () => {
    const user = userEvent.setup()
    openApp('/rota-inexistente')
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
    const link = screen.getByRole('link', { name: 'Ocorrências' })
    expect(link).toHaveAttribute('href', '/occurrences')
    await user.click(link)
    await expectOccurrences()
  },
)

it.each(['/occurrences', '/occurrences/', '/occurrences/?page=2'])(
  'abre %s diretamente com o título e a opção ativa',
  { timeout: 25000 },
  async (path) => {
    openApp(path)
    await expectOccurrences()
  },
)

it('abre Contagens pela sidebar com a lista operacional', { timeout: 25000 }, async () => {
  const user = userEvent.setup()
  const page = vi.spyOn(countingService, 'page').mockResolvedValue({
    content: [],
    number: 0,
    size: 10,
    totalPages: 0,
    totalElements: 0,
    last: true,
  })
  openApp('/rota-inexistente')
  await user.click(screen.getByRole('link', { name: 'Contagens' }))
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Contagens' }, { timeout: 15000 }),
  ).toBeVisible()
  expect(screen.getByRole('link', { name: 'Contagens' })).toHaveAttribute('aria-current', 'page')
  expect(await screen.findByText('Nenhum registro encontrado.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Executar coleta' })).toBeVisible()
  expect(page).toHaveBeenCalledTimes(1)
})
