'use client';

import { useWickUILib } from '@/components/ui/useWickUILib';
import type { AgentStatus } from '@field-ranger/types/models';

const LABELS: Record<AgentStatus, string> = {
  ACTIVE: 'Active',
  INVITED: 'Invited',
  DEACTIVATED: 'Deactivated',
};

/** WickUI WuChip colors: success | warning | danger */
function statusChipColor(
  status: AgentStatus,
): 'success' | 'warning' | 'danger' | undefined {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'INVITED':
      return 'warning';
    case 'DEACTIVATED':
      return undefined;
    default:
      return undefined;
  }
}

interface AgentStatusBadgeProps {
  status: AgentStatus;
}

export function AgentStatusBadge({ status }: AgentStatusBadgeProps) {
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
