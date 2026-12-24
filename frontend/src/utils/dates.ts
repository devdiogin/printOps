import { format, parseISO, isValid } from 'date-fns'
export const validDate = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) && isValid(parseISO(s)) && s >= '0001-01-01'
export const asDate = (s?: string | null) => (s ? format(parseISO(s), 'dd/MM/yyyy') : '—')
export const timestamp = (s?: string | null) => (s ? asDate(s) + ' ' + s.slice(11, 16) : '—')
export const number = (value?: number | null) =>
  value == null ? '—' : value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
