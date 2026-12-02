'use client';

import { useWickUILib } from '@/components/ui/useWickUILib';
import type { CollectionMode } from '@field-ranger/types/models';

interface TypeChipProps {
  mode: CollectionMode;
}

export function TypeChip({ mode }: TypeChipProps) {
  const wick = useWickUILib();
  const label = mode === 'OPEN' ? 'Open' : 'Assigned';

  if (!wick) {
    return <span>{label}</span>;
  }

  const { WuChip } = wick;
  return (
    <WuChip size="md" variant="secondary">
      {label}
    </WuChip>
  );
}
