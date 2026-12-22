import { useMutation } from '@tanstack/react-query'
import { FileSpreadsheet, FileText, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { errorText } from '@/hooks/data'
import { fetchReport, type ReportFormat } from '@/services/reportService'
import { Button } from './ui/button'

export function ExportButton({ downloads }: { downloads?: Partial<Record<ReportFormat, string>> }) {
  const download = useMutation({
    mutationFn: ({ path, format }: { path: string; format: ReportFormat }) =>
      fetchReport(path, format),
    retry: false,
    gcTime: 0,
    onSuccess: (file, { format }) => {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'printops-relatorio.' + format
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    },
    onError: (error) => toast.error(errorText(error)),
  })
  return (
    <div className="actions">
      {(['xlsx', 'pdf'] as const).map((format) => {
        const path = downloads?.[format]
        const Icon = format === 'pdf' ? FileText : FileSpreadsheet
        return (
          <Button
            key={format}
            variant="outline"
            disabled={!path || download.isPending}
            onClick={() => {
              if (path) download.mutate({ format, path })
            }}
          >
            {download.isPending && download.variables.format === format ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Icon />
            )}
            {format === 'pdf' ? 'PDF' : 'Excel'}
          </Button>
        )
      })}
    </div>
  )
}
