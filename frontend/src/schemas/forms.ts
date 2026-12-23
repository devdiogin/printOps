import { z } from 'zod'
import { manufacturers, occurrenceTypes } from '@/types/api'
const required = z.string().trim().min(1, 'Campo obrigatório.')
const short = required.max(50, 'Máximo de 50 caracteres.')
const id = z.number('Selecione uma opção.').int().positive('Selecione uma opção.')
export const factorySchema = z.object({ name: required.max(100, 'Máximo de 100 caracteres.') })
export const sectorSchema = factorySchema.extend({ factoryId: id })
export const occurrenceSchema = z.object({
  printerId: id,
  occurrenceType: z.enum(occurrenceTypes, { error: 'Selecione o tipo de ocorrência.' }),
  observation: z.string().max(250, 'Máximo de 250 caracteres.').optional(),
})
export type OccurrenceInput = z.infer<typeof occurrenceSchema>
export const printerSchema = factorySchema.extend({
  ip: z.union([z.ipv4(), z.ipv6()], { error: 'Informe um endereço IPv4 ou IPv6 válido.' }),
  mac: required.regex(/^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i, 'Use o formato AA:BB:CC:DD:EE:FF.'),
  serialNumber: short,
  snmpCommunity: z
    .string()
    .max(50, 'Máximo de 50 caracteres.')
    .refine((s) => s.trim().length > 0, 'Informe a comunidade SNMP.'),
  manufacturer: z.enum(manufacturers, { error: 'Selecione o fabricante.' }),
  sectorId: id,
})
export type FactoryInput = z.infer<typeof factorySchema>
export type SectorInput = z.infer<typeof sectorSchema>
export type PrinterInput = z.infer<typeof printerSchema>
export function formatMac(value: string) {
  return (
    value
      .replace(/[:-]/g, '')
      .toUpperCase()
      .match(/.{1,2}/g)
      ?.join(':') ?? ''
  )
}
