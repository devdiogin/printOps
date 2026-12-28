import { AlertDialog as Alert, Dialog, DropdownMenu as Menu } from 'radix-ui'
import type { ReactNode } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { Button } from './button'
export function Dropdown({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className="dropdown">
          {children}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
export const Item = Menu.Item
type ModalProps = { title: string; children: ReactNode; close: () => void; busy?: boolean }
export function Modal({
  title,
  children,
  close,
  busy,
  sheet,
  className,
  description,
  returnFocus,
}: ModalProps & {
  sheet?: boolean
  className?: string
  description?: string
  returnFocus?: React.RefObject<HTMLButtonElement | null>
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={['modal', sheet && 'sheet', className].filter(Boolean).join(' ')}
          {...(!description && { 'aria-describedby': undefined })}
          onCloseAutoFocus={
            returnFocus
              ? (event) => {
                  event.preventDefault()
                  returnFocus.current?.focus()
                }
              : undefined
          }
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-muted text-[13px] mt-1">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" title="Fechar" disabled={busy}>
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function ConfirmDialog({
  title,
  children,
  close,
  busy,
  confirm,
  danger,
  confirmLabel = title,
  confirmClassName,
}: ModalProps & {
  confirm: () => void
  danger?: boolean
  confirmLabel?: string
  confirmClassName?: string
}) {
  return (
    <Alert.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <Alert.Portal>
        <Alert.Overlay className="overlay" />
        <Alert.Content className="modal">
          <Alert.Title>{title}</Alert.Title>
          <Alert.Description className="my-4 text-muted">{children}</Alert.Description>
          <div className="actions justify-end">
            <Alert.Cancel asChild>
              <Button variant="outline" disabled={busy}>
                Cancelar
              </Button>
            </Alert.Cancel>
            <Button
              variant={danger ? 'destructive' : 'default'}
              className={confirmClassName}
              disabled={busy}
              onClick={confirm}
            >
              {busy && <LoaderCircle className="animate-spin" />}
              {confirmLabel}
            </Button>
          </div>
        </Alert.Content>
      </Alert.Portal>
    </Alert.Root>
  )
}
