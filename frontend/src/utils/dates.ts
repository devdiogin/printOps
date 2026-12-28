import { format, parseISO, isValid, subMonths } from 'date-fns'
export const validDate = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) && isValid(parseISO(s)) && s >= '0001-01-01'
export const asDate = (s?: string | null) => (s ? format(parseISO(s), 'dd/MM/yyyy') : '—')
export const timestamp = (s?: string | null) => (s ? asDate(s) + ' ' + s.slice(11, 16) : '—')
export const number = (value?: number | null) =>
  value == null ? '—' : value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export function reportMonths(today = new Date()) {
  return { of: format(subMonths(today, 1), 'yyyy-MM'), until: format(today, 'yyyy-MM') }
}

export function monthError(value: string, current: string) {
  if (!value) return 'Informe a competência.'
  if (!validDate(value + '-01')) return 'Competência inválida.'
  if (value > current) return 'Não selecione uma competência futura.'
}

export const monthLabel = (value: string) => format(parseISO(value), 'MM/yyyy')
