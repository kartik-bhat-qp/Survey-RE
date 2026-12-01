'use client';

import type { QcStage } from '@field-ranger/types/models';

import styles from './QcStageChip.module.css';

const LABELS: Record<QcStage, string> = {
  QUEUED: 'Queued',
  CHECKING: 'Checking',
  CLEARED: 'Cleared',
  FLAGGED: 'Flagged',
  CALLING: 'Calling',
  CALL_DONE: 'Call complete',
  CALL_FAILED: 'Call failed',
  VERDICT_READY: 'Verdict ready',
  DECIDED: 'Decided',
  ERROR: 'Error',
};

const toneClass: Record<QcStage, string> = {
  QUEUED: styles.queued,
  CHECKING: styles.checking,
  CLEARED: styles.cleared,
  FLAGGED: styles.flagged,
  CALLING: styles.calling,
  CALL_DONE: styles.callDone,
  CALL_FAILED: styles.callFailed,
  VERDICT_READY: styles.verdictReady,
  DECIDED: styles.decided,
  ERROR: styles.error,
};

interface QcStageChipProps {
  stage: QcStage;
}

export function QcStageChip({ stage }: QcStageChipProps) {
  return <span className={`${styles.chip} ${toneClass[stage]}`}>{LABELS[stage]}</span>;
}