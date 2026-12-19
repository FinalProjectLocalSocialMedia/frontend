import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle } from 'lucide-react'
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

type WarnDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: UserRef | null
  onSubmit: (message: string, evidence?: EvidenceAttachment) => Promise<void> | void
}

export function WarnDialog({ open, onOpenChange, user, onSubmit }: WarnDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<string>(MODERATION_PRESET_REASONS[0])
  const [evidenceType, setEvidenceType] = useState<EvidenceTypeOption>('NONE')
  const [evidenceId, setEvidenceId] = useState('')
  const [evidenceError, setEvidenceError] = useState<string | undefined>()

  const isOther = selectedPreset === OTHER_REASON_VALUE

  const warnSchema = z.object({
    message: isOther
      ? z
          .string()
          .trim()
          .min(1, 'Vui lòng nhập nội dung cảnh báo')
          .max(255, 'Nội dung cảnh báo tối đa 255 ký tự')
      : z.string().trim().max(255, 'Chi tiết bổ sung tối đa 255 ký tự'),
  })

  type WarnFormValues = z.infer<typeof warnSchema>

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<WarnFormValues>({
    resolver: zodResolver(warnSchema),
    defaultValues: { message: '' },
  })

  const currentMessage = useWatch({ control, name: 'message' }) || ''

  const resetAll = () => {
    reset()
    setSelectedPreset(MODERATION_PRESET_REASONS[0])
    setEvidenceType('NONE')
    setEvidenceId('')
    setEvidenceError(undefined)
  }

  const handleFormSubmit = async (data: WarnFormValues) => {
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

    const detail = data.message.trim()
    let finalMessage = isOther ? detail : detail ? `${selectedPreset}: ${detail}` : selectedPreset
    if (finalMessage.length > 255) {
      finalMessage = finalMessage.slice(0, 255)
    }

    try {
      setSubmitting(true)
      await onSubmit(finalMessage, evidence)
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
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
              <AlertTriangle className="size-5 shrink-0" />
              <DialogTitle>Gửi cảnh báo người dùng</DialogTitle>
            </div>
            <DialogDescription>
              Lý do sẽ được lưu vào lịch sử xử phạt, nhật ký Audit và gửi thông báo trực tiếp đến
              người dùng.
            </DialogDescription>
          </DialogHeader>

          {/* Thông tin đối tượng nhận cảnh báo */}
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

          <FieldGroup>
            <SanctionReasonPresetSelect
              selectedPreset={selectedPreset}
              onPresetChange={setSelectedPreset}
              disabled={submitting}
            />

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="warn-message">
                  {isOther ? 'Nội dung cảnh báo (bắt buộc)' : 'Ghi chú / chi tiết bổ sung (tuỳ chọn)'}
                </FieldLabel>
                <span className="text-[11px] text-muted-foreground">
                  {currentMessage.length}/255
                </span>
              </div>
              <Textarea
                id="warn-message"
                rows={3}
                placeholder={
                  isOther
                    ? 'Nhập nội dung cảnh báo gửi đến người dùng...'
                    : 'Nhập thêm chi tiết nếu cần (không bắt buộc)...'
                }
                maxLength={255}
                {...register('message')}
                disabled={submitting}
              />
              {errors.message && <FieldError>{errors.message.message}</FieldError>}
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
            <Button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 text-white"
              disabled={submitting}
            >
              {submitting && <Spinner className="size-4 mr-2" />}
              Gửi cảnh báo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
