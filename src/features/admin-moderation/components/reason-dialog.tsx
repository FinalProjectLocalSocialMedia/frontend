import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { OTHER_REASON_VALUE, TEXT_MAX_LENGTH } from '../lib/constants'

type ReasonDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  label?: string
  placeholder?: string
  confirmText?: string
  cancelText?: string
  requireReason?: boolean
  maxLength?: number
  variant?: 'default' | 'destructive'
  /** Danh sách lý do có sẵn (dropdown). Khi truyền vào, chọn lý do khác mới bắt buộc gõ chi tiết. */
  presetReasons?: readonly string[]
  /** Chú thích nhỏ hiển thị bên dưới ô nhập (vd: gửi thông báo cho người dùng & lưu Audit Log). */
  helperNote?: string
  onSubmit: (reason: string) => Promise<void> | void
}

function ReasonFormInner({
  title,
  description,
  label = 'Lý do / Ghi chú',
  placeholder = 'Nhập nội dung...',
  confirmText = 'Xác nhận',
  cancelText = 'Huỷ',
  requireReason = true,
  maxLength = TEXT_MAX_LENGTH,
  variant = 'default',
  presetReasons,
  helperNote,
  onSubmit,
  onClose,
}: Omit<ReasonDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const [submitting, setSubmitting] = useState(false)
  const hasPresets = Boolean(presetReasons && presetReasons.length > 0)
  const [selectedPreset, setSelectedPreset] = useState<string>(
    hasPresets ? presetReasons![0] : '',
  )
  const isOtherSelected = !hasPresets || selectedPreset === OTHER_REASON_VALUE
  const detailRequired = requireReason && isOtherSelected

  const schema = z.object({
    reason: detailRequired
      ? z.string().trim().min(1, 'Vui lòng nhập lý do').max(maxLength, `Tối đa ${maxLength} ký tự`)
      : z.string().trim().max(maxLength, `Tối đa ${maxLength} ký tự`),
  })

  type FormValues = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  })

  const currentReason = useWatch({ control, name: 'reason' }) || ''
  const currentCount = currentReason.length

  const presetItems = hasPresets
    ? Object.fromEntries(presetReasons!.map((r) => [r, r]))
    : undefined

  const onFormSubmit = async (data: FormValues) => {
    const trimmedDetail = data.reason.trim()
    let finalReason = trimmedDetail
    if (hasPresets && selectedPreset && selectedPreset !== OTHER_REASON_VALUE) {
      finalReason = trimmedDetail ? `${selectedPreset}: ${trimmedDetail}` : selectedPreset
    }
    if (finalReason.length > maxLength) {
      finalReason = finalReason.slice(0, maxLength)
    }

    try {
      setSubmitting(true)
      await onSubmit(finalReason)
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>

      <FieldGroup>
        {hasPresets && presetReasons && (
          <Field>
            <FieldLabel>Lý do vi phạm</FieldLabel>
            <Select
              value={selectedPreset}
              onValueChange={(val) => setSelectedPreset(val ?? presetReasons[0])}
              items={presetItems}
              disabled={submitting}
            >
              <SelectTrigger className="w-full text-xs">
                <SelectValue placeholder="Chọn lý do vi phạm..." />
              </SelectTrigger>
              <SelectContent>
                {presetReasons.map((item) => (
                  <SelectItem key={item} value={item} className="text-xs">
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel>
              {hasPresets
                ? isOtherSelected
                  ? 'Nhập lý do cụ thể (bắt buộc)'
                  : 'Ghi chú / chi tiết bổ sung (tuỳ chọn)'
                : label}
            </FieldLabel>
            <span
              className={`text-xs ${
                currentCount > maxLength
                  ? 'text-destructive font-semibold'
                  : 'text-muted-foreground'
              }`}
            >
              {currentCount}/{maxLength}
            </span>
          </div>
          <Textarea
            {...register('reason')}
            placeholder={
              hasPresets && !isOtherSelected
                ? 'Nhập thêm chi tiết nếu cần (không bắt buộc)...'
                : placeholder
            }
            rows={4}
            disabled={submitting}
            className="resize-none"
          />
          {errors.reason?.message && <FieldError errors={[{ message: errors.reason.message }]} />}
          {helperNote && <p className="text-[11px] text-muted-foreground pt-1">{helperNote}</p>}
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
          {cancelText}
        </Button>
        <Button type="submit" variant={variant} disabled={submitting} className="gap-2">
          {submitting && <Spinner className="size-4" />}
          <span>{confirmText}</span>
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Hộp thoại nhập lý do hoặc ghi chú (cho Khoá tài khoản, Gỡ/Ẩn/Khôi phục nội dung, Cảnh báo,...).
 * Hỗ trợ chọn nhanh từ danh sách lý do có sẵn + "Lý do khác". Reset form sạch mỗi lần mở lại.
 */
export function ReasonDialog({ open, onOpenChange, ...props }: ReasonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && <ReasonFormInner {...props} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}
