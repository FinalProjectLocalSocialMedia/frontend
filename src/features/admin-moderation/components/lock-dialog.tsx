import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Lock } from 'lucide-react'
import { z } from 'zod'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { MODERATION_PRESET_REASONS, OTHER_REASON_VALUE } from '../lib/constants'
import { initialsOf } from '../lib/labels'
import type { EvidenceAttachment, UserRef } from '../lib/types'
import {
  type EvidenceTypeOption,
  SanctionEvidenceFields,
  SanctionReasonPresetSelect,
} from './sanction-evidence-fields'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type LockDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: UserRef | null
  onSubmit: (reason: string, evidence?: EvidenceAttachment) => Promise<void> | void
}

export function LockDialog({ open, onOpenChange, user, onSubmit }: LockDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<string>(MODERATION_PRESET_REASONS[0])
  const [evidenceType, setEvidenceType] = useState<EvidenceTypeOption>('NONE')
  const [evidenceId, setEvidenceId] = useState('')
  const [evidenceError, setEvidenceError] = useState<string | undefined>()

  const isOther = selectedPreset === OTHER_REASON_VALUE

  const lockSchema = z.object({
    reason: isOther
      ? z
          .string()
          .trim()
          .min(1, 'Vui lòng nhập lý do khoá tài khoản')
          .max(1000, 'Lý do khoá tối đa 1000 ký tự')
      : z.string().trim().max(1000, 'Chi tiết bổ sung tối đa 1000 ký tự'),
  })

  type LockFormValues = z.infer<typeof lockSchema>

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<LockFormValues>({
    resolver: zodResolver(lockSchema),
    defaultValues: { reason: '' },
  })

  const currentReason = useWatch({ control, name: 'reason' }) || ''

  const resetAll = () => {
    reset()
    setSelectedPreset(MODERATION_PRESET_REASONS[0])
    setEvidenceType('NONE')
    setEvidenceId('')
    setEvidenceError(undefined)
  }

  const handleFormSubmit = async (data: LockFormValues) => {
    setEvidenceError(undefined)
    let evidence: EvidenceAttachment | undefined
    if (evidenceType !== 'NONE') {
      const trimmedId = evidenceId.trim()
      if (!UUID_REGEX.test(trimmedId)) {
        setEvidenceError('Vui lòng nhập đúng định dạng UUID của bài viết/bình luận.')
        return
      }
      evidence = { evidenceType, evidenceId: trimmedId }
    }

    const detail = data.reason.trim()
    let finalReason = isOther ? detail : detail ? `${selectedPreset}: ${detail}` : selectedPreset
    if (finalReason.length > 1000) {
      finalReason = finalReason.slice(0, 1000)
    }

    try {
      setSubmitting(true)
      await onSubmit(finalReason, evidence)
      resetAll()
      onOpenChange(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) resetAll()
    onOpenChange(nextOpen)
  }

  if (!user) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive">
              <Lock className="size-5 shrink-0" />
              <DialogTitle>Khoá tài khoản người dùng</DialogTitle>
            </div>
            <DialogDescription>
              Tài khoản sẽ bị đình chỉ hoạt động ngay lập tức. Lý do sẽ được gửi thông báo đến người
              dùng và ghi vào nhật ký Audit.
            </DialogDescription>
          </DialogHeader>

          {/* Thông tin đối tượng bị khoá */}
          <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
            <Avatar size="default">
              {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.displayName} />}
              <AvatarFallback>{initialsOf(user.displayName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-foreground truncate">
                {user.displayName}
              </div>
              <div className="text-xs text-muted-foreground font-mono">ID: {user.id}</div>
            </div>
          </div>

          {/* Cảnh báo tính chất khoá không thời hạn (D8) */}
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex gap-2">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-semibold">Lưu ý quan trọng:</strong> Biện pháp khoá tài khoản
              áp dụng <strong>cho đến khi được mở lại</strong> (không có thời hạn tự động hết hiệu
              lực).
            </div>
          </div>

          <FieldGroup>
            <SanctionReasonPresetSelect
              selectedPreset={selectedPreset}
              onPresetChange={setSelectedPreset}
              disabled={submitting}
            />

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="lock-reason">
                  {isOther
                    ? 'Lý do khoá tài khoản (bắt buộc)'
                    : 'Ghi chú / chi tiết bổ sung (tuỳ chọn)'}
                </FieldLabel>
                <span className="text-[11px] text-muted-foreground">
                  {currentReason.length}/1000
                </span>
              </div>
              <Textarea
                id="lock-reason"
                rows={3}
                placeholder={
                  isOther
                    ? 'Nhập lý do khoá tài khoản...'
                    : 'Nhập thêm chi tiết nếu cần (không bắt buộc)...'
                }
                maxLength={1000}
                {...register('reason')}
                disabled={submitting}
              />
              {errors.reason && <FieldError>{errors.reason.message}</FieldError>}
            </Field>

            <SanctionEvidenceFields
              evidenceType={evidenceType}
              onEvidenceTypeChange={(val) => {
                setEvidenceType(val)
                setEvidenceError(undefined)
              }}
              evidenceId={evidenceId}
              onEvidenceIdChange={(val) => {
                setEvidenceId(val)
                setEvidenceError(undefined)
              }}
              evidenceError={evidenceError}
              disabled={submitting}
            />
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Huỷ
            </Button>
            <Button type="submit" variant="destructive" disabled={submitting}>
              {submitting && <Spinner className="size-4 mr-2" />}
              Xác nhận khoá tài khoản
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
