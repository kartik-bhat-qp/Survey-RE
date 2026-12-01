'use client';

import type { AgentStatus } from '@field-ranger/types/models';

import styles from './AgentStatusBadge.module.css';

const LABELS: Record<AgentStatus, string> = {
  ACTIVE: 'Active',
  INVITED: 'Invited',
  DEACTIVATED: 'Deactivated',
};

interface AgentStatusBadgeProps {
  status: AgentStatus;
}

export function AgentStatusBadge({ status }: AgentStatusBadgeProps) {
  const tone =
    status === 'ACTIVE'
      ? styles.active
      : status === 'INVITED'
        ? styles.invited
        : styles.deactivated;

  return <span className={`${styles.badge} ${tone}`}>{LABELS[status]}</span>;
}