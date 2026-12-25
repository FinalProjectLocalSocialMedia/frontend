import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MODERATION_PRESET_REASONS } from '../lib/constants'

export type EvidenceTypeOption = 'NONE' | 'POST' | 'COMMENT'

const PRESET_ITEMS = Object.fromEntries(MODERATION_PRESET_REASONS.map((r) => [r, r]))

const EVIDENCE_TYPE_ITEMS: Record<EvidenceTypeOption, string> = {
  NONE: 'Không đính kèm',
  POST: 'Bài viết (POST)',
  COMMENT: 'Bình luận (COMMENT)',
}

interface SanctionReasonAndEvidenceFieldsProps {
  selectedPreset: string
  onPresetChange: (val: string) => void
  evidenceType: EvidenceTypeOption
  onEvidenceTypeChange: (val: EvidenceTypeOption) => void
  evidenceId: string
  onEvidenceIdChange: (val: string) => void
  evidenceError?: string
  disabled?: boolean
}

export function SanctionReasonPresetSelect({
  selectedPreset,
  onPresetChange,
  disabled,
}: Pick<SanctionReasonAndEvidenceFieldsProps, 'selectedPreset' | 'onPresetChange' | 'disabled'>) {
  return (
    <Field>
      <FieldLabel>Lý do vi phạm</FieldLabel>
      <Select
        value={selectedPreset}
        onValueChange={(val) => onPresetChange(val ?? MODERATION_PRESET_REASONS[0])}
        items={PRESET_ITEMS}
        disabled={disabled}
      >
        <SelectTrigger className="w-full text-xs">
          <SelectValue placeholder="Chọn lý do vi phạm..." />
        </SelectTrigger>
        <SelectContent>
          {MODERATION_PRESET_REASONS.map((item) => (
            <SelectItem key={item} value={item} className="text-xs">
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function SanctionEvidenceFields({
  evidenceType,
  onEvidenceTypeChange,
  evidenceId,
  onEvidenceIdChange,
  evidenceError,
  disabled,
}: Pick<
  SanctionReasonAndEvidenceFieldsProps,
  | 'evidenceType'
  | 'onEvidenceTypeChange'
  | 'evidenceId'
  | 'onEvidenceIdChange'
  | 'evidenceError'
  | 'disabled'
>) {
  return (
    <div className="space-y-2.5 rounded-lg border bg-muted/20 p-3">
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-foreground">
          Đính kèm nội dung làm bằng chứng (tuỳ chọn)
        </p>
        <p className="text-[11px] text-muted-foreground">
          Gắn ID bài viết hoặc bình luận vi phạm để lưu vào Audit Log và gửi kèm trong thông báo.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Select
          value={evidenceType}
          onValueChange={(val) => onEvidenceTypeChange((val ?? 'NONE') as EvidenceTypeOption)}
          items={EVIDENCE_TYPE_ITEMS}
          disabled={disabled}
        >
          <SelectTrigger className="w-full h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE" className="text-xs">Không đính kèm</SelectItem>
            <SelectItem value="POST" className="text-xs">Bài viết (POST)</SelectItem>
            <SelectItem value="COMMENT" className="text-xs">Bình luận (COMMENT)</SelectItem>
          </SelectContent>
        </Select>

        {evidenceType !== 'NONE' && (
          <div className="sm:col-span-2">
            <Input
              value={evidenceId}
              onChange={(e) => onEvidenceIdChange(e.target.value)}
              placeholder={
                evidenceType === 'POST' ? 'Nhập UUID bài viết...' : 'Nhập UUID bình luận...'
              }
              className="h-8 text-xs font-mono"
              disabled={disabled}
            />
          </div>
        )}
      </div>

      {evidenceError && <FieldError>{evidenceError}</FieldError>}
    </div>
  )
}
