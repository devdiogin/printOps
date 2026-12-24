import { Collect, PageHeader, Refresh } from '@/components/common'
import { History } from '@/components/history'

export default function Countings() {
  return (
    <>
      <PageHeader
        title="Contagens"
        description="Acompanhe as leituras e os contadores das impressoras cadastradas."
      >
        <Refresh />
        <Collect />
      </PageHeader>
      <History />
    </>
  )
}
