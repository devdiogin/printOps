import { useSearchParams } from 'react-router-dom'
import { manufacturers, type CatalogStatus } from '@/types/api'
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const read = (name: string) => params.get(name) ?? ''
  function update(values: Record<string, string>, replace = false) {
    setParams(
      (old) => {
        const next = new URLSearchParams(old)
        next.delete('page')
        for (const [key, value] of Object.entries(values)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace },
    )
  }
  const size = [10, 20, 50].includes(Number(read('size'))) ? Number(read('size')) : 10
  const page = Math.min(2147483647, Math.max(1, Math.floor(Number(read('page')) || 1)))
  return { read, update, page, size, clear: () => setParams({}) }
}

export function useCatalogFilters(entity: 'printers' | 'sectors') {
  const { read, update } = useFilters()
  const by = read('by')
  const mode =
    by === 'status' ||
    by === 'factory' ||
    (entity === 'printers' && (by === 'ip' || by === 'brand'))
      ? by
      : 'name'
  const value = read('status')
  const status: CatalogStatus | '' =
    mode === 'status' && (value === 'active' || value === 'inative') ? value : ''
  const q = mode === 'name' || mode === 'ip' ? read('q').trim() : ''
  const factory = mode === 'factory' ? read('factory') : ''
  const rawBrand = mode === 'brand' ? read('brand').trim().toUpperCase() : ''
  const brand = manufacturers.find((item) => item === rawBrand)
  const invalidBrand = Boolean(rawBrand && !brand)
  return { mode, status, q, factory, brand, invalidBrand, update }
}
