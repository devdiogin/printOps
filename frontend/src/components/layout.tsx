import { Suspense, useEffect, useState } from 'react'
import { NavLink, Link, Outlet, matchPath, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Printer,
  ClipboardList,
  CircleAlert,
  ChartNoAxesCombined,
  Building2,
  Layers,
  PanelLeft,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  Clock3,
  Check,
  X,
} from 'lucide-react'
import { Toaster } from 'sonner'
import { Dialog } from 'radix-ui'
import { occurrencesPath } from '@/routes'
import { Button } from './ui/button'
import { Dropdown, Item } from './ui/overlays'
const general = [
  ['/', 'Visão geral', LayoutDashboard],
  ['/printers', 'Impressoras', Printer],
  ['/countings', 'Contagens', ClipboardList],
  [occurrencesPath, 'Ocorrências', CircleAlert],
  ['/reports', 'Relatórios', ChartNoAxesCombined],
] as const
const registrations = [
  ['/factories', 'Fábricas', Building2],
  ['/sectors', 'Setores', Layers],
] as const
const links = [...general, ...registrations]
const themes = [
  ['light', 'Claro', Sun],
  ['dark', 'Escuro', Moon],
  ['system', 'Sistema', Monitor],
] as const
function ThemeToggle() {
  const [mode, setMode] = useState(localStorage.getItem('theme') || 'system')
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    function apply() {
      document.documentElement.classList.toggle(
        'dark',
        mode === 'dark' || (mode === 'system' && system.matches),
      )
    }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [mode])
  return (
    <Dropdown
      trigger={
        <Button variant="ghost" size="icon" title="Alternar tema">
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      }
    >
      {themes.map(([id, label, Icon]) => (
        <Item
          key={id}
          onSelect={() => {
            localStorage.setItem('theme', id)
            setMode(id)
          }}
        >
          <Icon />
          {label}
          {id === mode && <Check className="ml-auto" />}
        </Item>
      ))}
    </Dropdown>
  )
}
function AppSidebar({ close }: { close?: () => void }) {
  return (
    <>
      <div className="brand">
        <img src="/logo.svg" alt="" width="32" />
        <span>PrintOps</span>
        {close && (
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            title="Fechar menu"
            onClick={close}
          >
            <X />
          </Button>
        )}
      </div>
      <nav>
        {Object.entries({ Geral: general, Cadastros: registrations }).map(([title, items]) => (
          <section key={title}>
            <h3>{title}</h3>
            {items.map(([path, label, Icon]) => (
              <NavLink key={path} title={label} to={path} onClick={close}>
                <Icon />
                <span>{label}</span>
              </NavLink>
            ))}
          </section>
        ))}
      </nav>
      <div className="schedule" title="Coleta automática diária às 12h, horário de Brasília">
        <Clock3 />
        <div>
          Coleta automática<small>Diariamente às 12h</small>
        </div>
      </div>
    </>
  )
}
export default function Layout() {
  const [collapsed, setCollapsed] = useState(localStorage.getItem('collapsed') === 'true')
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const current = links.find(([path]) => matchPath(path, pathname))
  const detail = matchPath('/printers/:id', pathname)
  const title = detail ? 'Detalhes da impressora' : (current?.[1] ?? 'Página não encontrada')
  useEffect(() => {
    document.title = title + ' · PrintOps'
    window.scrollTo(0, 0)
  }, [title])
  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      <aside>
        <AppSidebar />
      </aside>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="mobile-nav" aria-describedby={undefined}>
            <Dialog.Title className="sr-only">Navegação</Dialog.Title>
            <AppSidebar close={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="workspace">
        <header>
          <Button
            size="icon"
            variant="ghost"
            title="Alternar menu"
            onClick={() => {
              if (matchMedia('(max-width: 850px)').matches) setOpen(true)
              else {
                localStorage.setItem('collapsed', String(!collapsed))
                setCollapsed(!collapsed)
              }
            }}
          >
            <PanelLeft />
          </Button>
          <div className="crumb">
            {detail ? (
              <Link to="/printers">Impressoras</Link>
            ) : (
              <span>
                {current?.[0] === '/factories' || current?.[0] === '/sectors'
                  ? 'Cadastros'
                  : 'Geral'}
              </span>
            )}
            <ChevronRight />
            <strong>{title}</strong>
          </div>
          <ThemeToggle />
        </header>
        <main>
          <Suspense
            fallback={
              <div className="panel h-64 animate-pulse" role="status" aria-label="Carregando" />
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  )
}
