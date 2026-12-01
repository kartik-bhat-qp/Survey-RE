'use client';

import type { CollectionMode } from '@field-ranger/types/models';

import styles from './TypeChip.module.css';

interface TypeChipProps {
  mode: CollectionMode;
}

export function TypeChip({ mode }: TypeChipProps) {
  const label = mode === 'OPEN' ? 'Open' : 'Assigned';
  const tone = mode === 'OPEN' ? styles.open : styles.assigned;
  return <span className={`${styles.chip} ${tone}`}>{label}</span>;
}