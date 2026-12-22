export const manufacturers = ['CANON', 'SAMSUNG', 'HP', 'EPSON', 'BROTHER', 'RICOH'] as const
export interface RecordBase {
  id: number
  name: string
  active: boolean
}
export interface Factory extends RecordBase {
  sectors?: RecordBase[] | null
}
export interface Sector extends RecordBase {
  factoryName: string
  printers?: PrinterSummary[] | null
}
export interface PrinterSummary extends RecordBase {
  ip: string
  serialNumber: string
  manufacturer: (typeof manufacturers)[number]
  sector: RecordBase
}
export interface Printer extends Omit<PrinterSummary, 'sector'> {
  mac: string
  sectorName: string
  countings: Reading[] | null
}
export interface Reading {
  id: number
  referenceDate: string
  totalCounter: number | null
  monoCounter: number | null
  colorCounter: number | null
  collectedAt: string
}
export interface Counting extends Reading {
  printerName: string
}
export interface Page<T> {
  content: T[]
  number: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}
export interface Pageable {
  page: number
  size: number
  sort: string
}
export interface ResponseError {
  time: string
  httpStatus: string
  message: unknown
}
export type PageInfo = Omit<Page<unknown>, 'content'>
export type Collection<T> = T[] | Page<T>
export type CatalogStatus = 'active' | 'inative'
