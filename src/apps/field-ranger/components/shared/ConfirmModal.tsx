'use client';

import {
  WuButton,
  WuModal,
  WuModalClose,
  WuModalContent,
  WuModalFooter,
  WuModalHeader,
} from '@field-ranger/lib/wick';

interface ConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <WuModal open={open} onOpenChange={onOpenChange} variant="action" size="sm">
      <WuModalHeader>{title}</WuModalHeader>
      <WuModalContent>
        <p style={{ fontSize: 14, color: 'var(--fr-gray-600)' }}>{description}</p>
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', gap: 8 }}>
        <WuModalClose variant="outline">Cancel</WuModalClose>
        <WuButton
          variant={destructive ? 'outline' : 'primary'}
          color={destructive ? 'error' : undefined}
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </WuButton>
      </WuModalFooter>
    </WuModal>
  );
}