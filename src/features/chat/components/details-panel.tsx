import type { ReactNode } from 'react'
import { Ban, BellOff, Flag, Trash2, Volume2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { userById } from '../mocks/mock-chat'
import type { Conversation } from '../types/chat'
import { cn } from '@/lib/utils'
import { ChatAvatar } from './chat-avatar'

type Props = {
  conversation: Conversation
  currentUserId?: string
  asSheet: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onMute: () => void
  onBlock: () => void
  onDelete: () => void
}

function Action({
  icon,
  children,
  onClick,
  destructive,
}: {
  icon: ReactNode
  children: ReactNode
  onClick: () => void
  destructive?: boolean
}) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className={cn('h-10 justify-start gap-3 px-2', destructive && 'text-destructive')}
    >
      {icon}
      {children}
    </Button>
  )
}

function DetailsBody({
  conversation,
  currentUserId,
  onMute,
  onBlock,
  onDelete,
}: Omit<Props, 'asSheet' | 'open' | 'onOpenChange'>) {
  const memberById = new Map((conversation.members ?? []).map((m) => [m.id, m]))
  const isGroup = conversation.kind === 'group'

  return (
    <>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Thành viên
      </h4>
      <div className="mt-3 flex flex-col gap-3">
        {conversation.memberIds.map((id) => {
          const isTestEnv = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test'
          const user = isTestEnv ? userById(id) : null
          const member = memberById.get(id)
          const isSelf = id === 'me' || (Boolean(currentUserId) && id === currentUserId)
          const isLockedPartner = Boolean((conversation.partnerLocked && !isSelf) || member?.isLocked)
          const resolvedMemberName =
            member?.fullName && member.fullName !== 'Member' ? member.fullName : undefined
          const memberName = isLockedPartner
            ? 'Người dùng Nearby'
            : isSelf
              ? resolvedMemberName || user?.name || 'Bạn'
              : resolvedMemberName ||
                user?.name ||
                (!isGroup ? conversation.name : undefined) ||
                'Thành viên'
          const memberUsername = isLockedPartner ? '' : user?.username || ''
          const memberAvatarUrl = isLockedPartner
            ? undefined
            : (member?.avatarUrl ??
              (!isSelf && !isGroup ? (conversation.avatarUrl ?? undefined) : undefined))

          return (
            <div key={id} className="flex items-center gap-3">
              <ChatAvatar
                id={id}
                name={memberName}
                avatarUrl={memberAvatarUrl}
                empty={isLockedPartner}
                small
              />
              <div>
                <p className="text-sm font-medium">{memberName}</p>
                {memberUsername && <p className="text-xs text-muted-foreground">{memberUsername}</p>}
              </div>
            </div>
          )
        })}
      </div>

      <Separator className="my-6" />

      <div className="flex flex-col gap-1">
        <Action onClick={onMute} icon={conversation.muted ? <Volume2 /> : <BellOff />}>
          {conversation.muted ? 'Bật thông báo' : 'Tắt thông báo'}
        </Action>
        <Action onClick={onBlock} icon={<Ban />}>
          {conversation.blocked ? 'Bỏ chặn cuộc trò chuyện' : 'Chặn cuộc trò chuyện'}
        </Action>
        <Action onClick={onDelete} icon={<Trash2 />} destructive>
          Xóa cuộc trò chuyện
        </Action>
      </div>
    </>
  )
}

export function DetailsPanel({ asSheet, open, onOpenChange, ...body }: Props) {
  if (asSheet) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="data-[side=right]:w-full">
          <SheetHeader>
            <SheetTitle>Chi tiết cuộc trò chuyện</SheetTitle>
            <SheetDescription>{body.conversation.name}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <DetailsBody {...body} />
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  if (!open) return null
  return (
    <aside className="w-[280px] shrink-0 overflow-y-auto border-l border-border bg-card p-5">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-semibold">Chi tiết cuộc trò chuyện</h3>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Đóng chi tiết"
          onClick={() => onOpenChange(false)}
        >
          <X />
        </Button>
      </div>
      <DetailsBody {...body} />
    </aside>
  )
}
