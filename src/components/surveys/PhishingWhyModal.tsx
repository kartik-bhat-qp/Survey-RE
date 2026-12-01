'use client';

import { useWickUILib } from '@/components/ui/useWickUILib';
import {
  PHISHING_SEE_WHY_BODY,
  PHISHING_SEE_WHY_CHAT_LABEL,
  PHISHING_SEE_WHY_FLAG_BLURB,
  PHISHING_SEE_WHY_TITLE,
} from '@/data/mock-phishing-publish-hold';

interface PhishingWhyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatSupport: () => void;
}

export function PhishingWhyModal({ open, onOpenChange, onChatSupport }: PhishingWhyModalProps) {
  const wick = useWickUILib();

  if (!open || !wick) return null;

  const {
    WuModal,
    WuModalHeader,
    WuModalContent,
    WuModalFooter,
    WuButton,
  } = wick;

  return (
    <WuModal open onOpenChange={onOpenChange} variant="action" size="md">
      <WuModalHeader>{PHISHING_SEE_WHY_TITLE}</WuModalHeader>
      <WuModalContent>
        <div className="flex flex-col gap-3 py-1">
          <p className="text-sm leading-relaxed text-gray-700">{PHISHING_SEE_WHY_BODY}</p>
          <p className="text-sm leading-relaxed text-gray-600">{PHISHING_SEE_WHY_FLAG_BLURB}</p>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuButton
          color="primary"
          onClick={() => {
            onOpenChange(false);
            onChatSupport();
          }}
        >
          {PHISHING_SEE_WHY_CHAT_LABEL}
        </WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
