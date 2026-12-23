import { occurrenceTypes, type OccurrenceStatus, type OccurrenceType } from '@/types/api'

export const typeLabels: Record<OccurrenceType, string> = {
  PAPER_JAM: 'Atolamento de papel',
  PAPER_FEED_FAILURE: 'Falha na alimentação de papel',
  PRINT_QUALITY: 'Qualidade de impressão',
  TONER_OR_DRUM_FAULT: 'Falha no toner ou cilindro',
  NETWORK_CONNECTION: 'Conexão de rede',
  HARDWARE_FAILURE: 'Falha de hardware',
  FIRMWARE_ERROR: 'Erro de firmware',
  OTHER: 'Outro',
}
export const statusLabels: Record<OccurrenceStatus, string> = {
  OPEN: 'Aberta',
  RESOLVED: 'Resolvida',
  CANCELED: 'Cancelada',
}

export function TypeOptions() {
  return occurrenceTypes.map((type) => (
    <option key={type} value={type}>
      {typeLabels[type]}
    </option>
  ))
}
