import { useEffect, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { format, startOfTomorrow } from 'date-fns'
import { countingService } from '@/services/countingService'
import { occurrenceService } from '@/services/occurrenceService'
import { printerService } from '@/services/printerService'
import type { Page, Pageable } from '@/types/api'

const params: Pageable = { page: 0, size: 1, sort: 'id,asc' }
const totalElements = (page: Page<unknown>) => page.totalElements
const today = () => format(new Date(), 'yyyy-MM-dd')

export function useDashboardIndicators() {
  const [referenceDate, setReferenceDate] = useState(today)
  useEffect(() => {
    let timer: number
    function syncDate() {
      window.clearTimeout(timer)
      setReferenceDate(today())
      timer = window.setTimeout(syncDate, startOfTomorrow().getTime() - Date.now())
    }
    syncDate()
    document.addEventListener('visibilitychange', syncDate)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', syncDate)
    }
  }, [])

  const [total, active, readings, open] = useQueries({
    queries: [
      {
        queryKey: ['dashboard', 'printers', 'total'],
        queryFn: () => printerService.page(params),
        select: totalElements,
      },
      {
        queryKey: ['dashboard', 'printers', 'active'],
        queryFn: () => printerService.byStatus('active', params),
        select: totalElements,
      },
      {
        queryKey: ['dashboard', 'countings', 'today', referenceDate],
        queryFn: () => countingService.page(params, referenceDate),
        select: totalElements,
      },
      {
        queryKey: ['dashboard', 'occurrences', 'open'],
        queryFn: () => occurrenceService.byStatus('OPEN', params),
        select: totalElements,
      },
    ],
  })
  return { total, active, readings, open }
}
