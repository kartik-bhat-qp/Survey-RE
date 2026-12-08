'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

import styles from './EmptyState.module.css';

const WuHeading = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuHeading })),
  { ssr: false },
);
const WuSubtext = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSubtext })),
  { ssr: false },
);

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.wrap}>
      <WuHeading size="sm" className={styles.title}>
        {title}
      </WuHeading>
      {description ? (
        <WuSubtext size="md" className={styles.description}>
          {description}
        </WuSubtext>
      ) : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
