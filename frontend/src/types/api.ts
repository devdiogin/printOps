export const manufacturers = ['CANON', 'SAMSUNG', 'HP', 'EPSON', 'BROTHER', 'RICOH'] as const
export type Manufacturer = (typeof manufacturers)[number]
export const occurrenceTypes = [
  'PAPER_JAM',
  'PAPER_FEED_FAILURE',
  'PRINT_QUALITY',
  'TONER_OR_DRUM_FAULT',
  'NETWORK_CONNECTION',
  'HARDWARE_FAILURE',
  'FIRMWARE_ERROR',
  'OTHER',
] as const
export const occurrenceStatuses = ['OPEN', 'RESOLVED', 'CANCELED'] as const
export type OccurrenceType = (typeof occurrenceTypes)[number]
export type OccurrenceStatus = (typeof occurrenceStatuses)[number]
export interface OccurrenceSummary {
  id: number
  occurrenceType: OccurrenceType
  occurrenceStatus: OccurrenceStatus
  observation: string | null
}
export interface Occurrence extends OccurrenceSummary {
  printerName: string
}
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
  manufacturer: Manufacturer
  sector: RecordBase
}
export interface Printer extends Omit<PrinterSummary, 'sector'> {
  mac: string
  sectorName: string
  factoryName?: string | null
  countings?: Reading[] | null
  occurrences?: OccurrenceSummary[] | null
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
export interface EvolutionReportResponse {
  totalCounter: number
  referenceYearMonth: string
  dailyAverage: number
}
export interface MonthlyReportResponse {
  factoryName: string | null
  sectorName: string | null
  printerName: string | null
  previousReading: number | null
  currentReading: number | null
  consumption: number | null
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
