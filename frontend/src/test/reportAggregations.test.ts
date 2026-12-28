import { expect, it } from 'vitest'
import { aggregateReport } from '@/utils/reportAggregations'

const printer = {
  factoryName: 'Norte',
  sectorName: 'TI',
  printerName: 'Multifuncional',
  previousReading: 99,
  currentReading: 100,
  consumption: 75,
}

it('agrupa por fábrica e pelo par fábrica/setor sem combinar impressoras homônimas', () => {
  const rows = [
    { ...printer, consumption: 0 },
    { ...printer, factoryName: 'Sul', consumption: 50 },
    printer,
    { ...printer, sectorName: 'RH', consumption: 150 },
    { ...printer, consumption: 25 },
  ]
  const report = aggregateReport(rows)
  expect(report.total).toBe(300)
  expect(report.factories).toMatchObject([
    { name: 'Norte', consumption: 250, share: 250 / 300 },
    { name: 'Sul', consumption: 50, share: 50 / 300 },
  ])
  expect(report.sectors).toMatchObject([
    { name: 'RH', detail: 'Norte', consumption: 150 },
    { name: 'TI', detail: 'Norte', consumption: 100 },
    { name: 'TI', detail: 'Sul', consumption: 50 },
  ])
  expect(report.printers.map((item) => item.consumption)).toEqual([150, 75, 50, 25, 0])
  expect(rows.map((item) => item.consumption)).toEqual([0, 50, 75, 150, 25])
})

it('preserva os zeros e não divide por zero', () => {
  const { total, factories, sectors } = aggregateReport([{ ...printer, consumption: 0 }])
  expect(total).toBe(0)
  expect(factories).toMatchObject([{ consumption: 0, share: null }])
  expect(sectors[0].consumption).toBe(0)
})

it('mantém os valores negativos e suspende a participação mesmo com soma positiva', () => {
  const report = aggregateReport([printer, { ...printer, consumption: -10 }])
  expect(report.negative).toBe(true)
  expect(report.total).toBe(65)
  expect(report.factories[0].share).toBeNull()
  expect(report.printers[1].consumption).toBe(-10)
})

it('não trata consumo ausente como zero em totais, grupos ou participações', () => {
  const report = aggregateReport([
    printer,
    { ...printer, consumption: null },
    { ...printer, factoryName: 'Sul' },
  ])
  expect(report.total).toBeNull()
  expect(report.factories).toMatchObject([
    { name: 'Sul', consumption: 75, share: null },
    { name: 'Norte', consumption: null, share: null },
  ])
  expect(report.sectors[1].consumption).toBeNull()
  expect(report.printers[2].consumption).toBeNull()
})
