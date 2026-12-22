import type { LucideIcon } from 'lucide-react'
import { Construction } from 'lucide-react'
import { EmptyState } from './empty-state'
import { PageHeader } from './page-header'

type ComingSoonProps = {
  title: string
  description?: string
  icon?: LucideIcon
  notice?: string
}

export function ComingSoon({
  title,
  description,
  icon = Construction,
  notice = 'Chức năng đang được phát triển.',
}: ComingSoonProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState icon={icon} title="Tính năng đang được phát triển" description={notice} />
    </div>
  )
}
