'use client';

import type { ReactNode } from 'react';

import styles from './MetaPill.module.css';

interface MetaPillProps {
  children: ReactNode;
}

export function MetaPill({ children }: MetaPillProps) {
  return <span className={styles.pill}>{children}</span>;
}