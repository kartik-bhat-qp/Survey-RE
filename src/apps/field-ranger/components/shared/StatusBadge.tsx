'use client';

import { useWickUILib } from '@/components/ui/useWickUILib';
import type { ProjectStatus } from '@field-ranger/types/models';

const LABELS: Record<ProjectStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  COMPLETED: 'Completed',
};

/** WickUI WuChip colors: success | warning | danger */
function statusChipColor(
  status: ProjectStatus,
): 'success' | 'warning' | 'danger' | undefined {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'DRAFT':
      return 'warning';
    case 'PAUSED':
      return 'danger';
    case 'COMPLETED':
      return undefined;
    default:
      return undefined;
  }
}

interface StatusBadgeProps {
  status: ProjectStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const wick = useWickUILib();
  const label = LABELS[status];
  const color = statusChipColor(status);

  if (!wick) {
    return <span>{label}</span>;
  }

  const { WuChip } = wick;
  return (
    <WuChip size="md" color={color} variant={color ? 'primary' : 'secondary'}>
      {label}
    </WuChip>
  );
}
