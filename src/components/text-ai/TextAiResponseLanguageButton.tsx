'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import styles from './TextAiDashboardToolbar.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => module.WuButton),
  { ssr: false }
);

export interface TextAiResponseLanguageButtonProps {
  outputLanguage?: string;
  showTranslation: boolean;
  onToggle: () => void;
}

export function useTextAiResponseLanguage(outputLanguage?: string) {
  const [canSwitchLanguage, setCanSwitchLanguage] = useState(false);
  // A dashboard with a configured output language opens in that language.
  const [showTranslation, setShowTranslation] = useState(Boolean(outputLanguage));

  const buttonProps: TextAiResponseLanguageButtonProps | undefined = canSwitchLanguage
    ? { outputLanguage, showTranslation, onToggle: () => setShowTranslation(previous => !previous) }
    : undefined;

  return { buttonProps, showOriginalResponses: !showTranslation, setCanSwitchLanguage };
}

export function TextAiResponseLanguageButton({ outputLanguage, showTranslation, onToggle }: TextAiResponseLanguageButtonProps) {
  const translationLabel = outputLanguage ? `Show ${outputLanguage} translations` : 'Show translated responses';
  const originalLabel = outputLanguage ? 'Show original English responses' : 'Show original responses';
  return (
    <WuButton
      type="button"
      className={styles.iconButton}
      variant="iconOnly"
      size="sm"
      aria-label={translationLabel}
      aria-pressed={showTranslation}
      title={showTranslation ? originalLabel : translationLabel}
      onClick={onToggle}
      Icon={<span className="wm-translate" aria-hidden />}
    />
  );
}
