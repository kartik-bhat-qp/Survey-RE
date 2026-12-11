'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import styles from './TextAiDashboardToolbar.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => module.WuButton),
  { ssr: false }
);

export interface TextAiResponseLanguageButtonProps {
  showTranslation: boolean;
  onToggle: () => void;
}

export function useTextAiResponseLanguage(outputLanguage?: string) {
  const [canSwitchLanguage, setCanSwitchLanguage] = useState(false);
  // A dashboard with a configured output language opens in that language.
  const [showTranslation, setShowTranslation] = useState(Boolean(outputLanguage));

  const buttonProps: TextAiResponseLanguageButtonProps | undefined = canSwitchLanguage
    ? { showTranslation, onToggle: () => setShowTranslation(previous => !previous) }
    : undefined;

  return { buttonProps, showOriginalResponses: !showTranslation, setCanSwitchLanguage };
}

export function TextAiResponseLanguageButton({ showTranslation, onToggle }: TextAiResponseLanguageButtonProps) {
  const actionLabel = showTranslation
    ? 'Click to view responses in their original language'
    : 'Click to view translated responses';
  return (
    <WuButton
      type="button"
      className={styles.iconButton}
      variant="iconOnly"
      size="sm"
      aria-label={actionLabel}
      aria-pressed={showTranslation}
      title={actionLabel}
      onClick={onToggle}
      Icon={<span className="wm-translate" aria-hidden />}
    />
  );
}
