import { Routes, Route, Link } from 'react-router-dom'
import Layout from './components/layout'
import { occurrencesPath } from './routes'
import { lazy } from 'react'
const Dashboard = lazy(() => import('./pages/dashboard'))
const Occurrences = lazy(() => import('./pages/occurrences'))
const Detail = lazy(() => import('./pages/detail').then((m) => ({ default: m.Detail })))
const Countings = lazy(() => import('./pages/countings'))
const Reports = lazy(() => import('./pages/reports').then((m) => ({ default: m.Reports })))
function catalog(page: 'Factories' | 'Sectors' | 'Printers') {
  return lazy(() => import('./pages/catalog').then((m) => ({ default: m[page] })))
}
const Factories = catalog('Factories'),
  Sectors = catalog('Sectors'),
  Printers = catalog('Printers')
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="printers" element={<Printers />} />
        <Route path="printers/:id" element={<Detail />} />
        <Route path={occurrencesPath} element={<Occurrences />} />
        <Route path="sectors" element={<Sectors />} />
        <Route path="factories" element={<Factories />} />
        <Route path="countings" element={<Countings />} />
        <Route path="reports" element={<Reports />} />
        <Route
          path="*"
          element={
            <>
              <h1>Página não encontrada</h1>
              <Link className="more" to="/">
                Voltar à visão geral
              </Link>
            </>
          }
        />
      </Route>
    </Routes>
  )
}
