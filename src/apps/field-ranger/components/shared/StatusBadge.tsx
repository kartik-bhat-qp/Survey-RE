'use client';

import type { ProjectStatus } from '@field-ranger/types/models';

import styles from './StatusBadge.module.css';

const LABELS: Record<ProjectStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  COMPLETED: 'Completed',
};

interface StatusBadgeProps {
  status: ProjectStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const tone =
    status === 'DRAFT'
      ? styles.draft
      : status === 'ACTIVE'
        ? styles.active
        : status === 'PAUSED'
          ? styles.paused
          : styles.completed;

  return <span className={`${styles.badge} ${tone}`}>{LABELS[status]}</span>;
}