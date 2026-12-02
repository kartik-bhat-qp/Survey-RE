'use client';

import type { ReactNode } from 'react';

import { useWickUILib } from '@/components/ui/useWickUILib';

interface MetaPillProps {
  children: ReactNode;
  /** WickUI chip color — matches StatusBadge / Active chip sizing. */
  color?: 'success' | 'warning' | 'danger';
}

export function MetaPill({ children, color }: MetaPillProps) {
  const wick = useWickUILib();

  if (!wick) {
    return <span>{children}</span>;
  }

  const { WuChip } = wick;
  return (
    <WuChip size="md" color={color} variant={color ? 'primary' : 'secondary'}>
      {children}
    </WuChip>
  );
}
